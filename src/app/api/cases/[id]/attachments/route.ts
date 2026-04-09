import { NextRequest, NextResponse } from 'next/server';
import { getAuthFromRequest } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { writeFile, mkdir, readFile, unlink } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

const UPLOAD_DIR = path.join(process.cwd(), 'uploads');
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg', 'image/jpg', 'image/png',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];
const ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'xlsx', 'xls'];

// GET - List attachments for a case
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await getAuthFromRequest(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const attachments = await prisma.attachment.findMany({
    where: { caseId: params.id },
    include: { uploadedBy: { select: { firstName: true, lastName: true } } },
    orderBy: { uploadedAt: 'desc' },
  });

  return NextResponse.json(attachments.map(a => ({
    id: a.id, fileName: a.fileName, originalName: a.originalName,
    fileSize: a.fileSize, mimeType: a.mimeType, category: a.category,
    uploadedBy: `${a.uploadedBy.firstName} ${a.uploadedBy.lastName}`,
    uploadedAt: a.uploadedAt,
  })));
}

// POST - Upload attachment
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await getAuthFromRequest(request);
  if (!auth || (!auth.permissions.includes('case.upload') && !auth.permissions.includes('case.edit') && auth.role !== 'ADMIN')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  try {
    // Verify case exists
    const caseRecord = await prisma.iepfCase.findUnique({ where: { id: params.id } });
    if (!caseRecord) return NextResponse.json({ error: 'Case not found' }, { status: 404 });

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const category = (formData.get('category') as string) || 'GENERAL';

    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: `File too large. Maximum size is ${MAX_FILE_SIZE / 1024 / 1024}MB` }, { status: 400 });
    }

    // Validate file extension
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return NextResponse.json({ error: `File type .${ext} not allowed. Allowed: ${ALLOWED_EXTENSIONS.join(', ')}` }, { status: 400 });
    }

    // Create upload directory: uploads/<caseId>/
    const caseDir = path.join(UPLOAD_DIR, params.id);
    if (!existsSync(caseDir)) {
      await mkdir(caseDir, { recursive: true });
    }

    // Generate unique filename
    const timestamp = Date.now();
    const safeOrigName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storedName = `${timestamp}_${safeOrigName}`;
    const filePath = path.join(caseDir, storedName);

    // Write file to disk
    const bytes = await file.arrayBuffer();
    await writeFile(filePath, Buffer.from(bytes));

    // Save record in DB
    const attachment = await prisma.attachment.create({
      data: {
        caseId: params.id,
        fileName: storedName,
        originalName: file.name,
        fileSize: file.size,
        mimeType: file.type || 'application/octet-stream',
        category,
        uploadedById: auth.userId,
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        action: 'ATTACHMENT_UPLOADED', module: 'case', caseId: params.id, userId: auth.userId,
        details: `Uploaded ${file.name} (${category}) to case ${caseRecord.caseNo}`,
      },
    });

    return NextResponse.json({
      id: attachment.id, fileName: storedName, originalName: file.name,
      fileSize: file.size, category,
    }, { status: 201 });

  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}

// DELETE - Remove attachment
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await getAuthFromRequest(request);
  if (!auth || (auth.role !== 'ADMIN' && !auth.permissions.includes('case.edit_all'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  try {
    const url = new URL(request.url);
    const attachmentId = url.searchParams.get('attachmentId');
    if (!attachmentId) return NextResponse.json({ error: 'attachmentId required' }, { status: 400 });

    const attachment = await prisma.attachment.findUnique({ where: { id: attachmentId } });
    if (!attachment || attachment.caseId !== params.id) {
      return NextResponse.json({ error: 'Attachment not found' }, { status: 404 });
    }

    // Delete file from disk
    const filePath = path.join(UPLOAD_DIR, params.id, attachment.fileName);
    if (existsSync(filePath)) {
      await unlink(filePath);
    }

    // Delete DB record
    await prisma.attachment.delete({ where: { id: attachmentId } });

    // Audit log
    await prisma.auditLog.create({
      data: {
        action: 'ATTACHMENT_DELETED', module: 'case', caseId: params.id, userId: auth.userId,
        details: `Deleted attachment ${attachment.originalName}`,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete attachment error:', error);
    return NextResponse.json({ error: 'Delete failed' }, { status: 500 });
  }
}
