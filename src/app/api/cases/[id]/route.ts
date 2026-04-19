import { NextRequest, NextResponse } from 'next/server';
import { getAuthFromRequest } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { caseFormSchema, buildSearchString } from '@/lib/validations';

// GET single case with all details
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await getAuthFromRequest(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const c = await prisma.iepfCase.findUnique({
    where: { id: params.id },
    include: {
      status: true,
      requestTypes: { include: { requestType: true } },
      statusHistory: { include: { newStatus: true, changedBy: { select: { firstName: true, lastName: true } } }, orderBy: { changedAt: 'desc' } },
      attachments: { include: { uploadedBy: { select: { firstName: true, lastName: true } } }, orderBy: { uploadedAt: 'desc' } },
      remarks: { include: { user: { select: { firstName: true, lastName: true } } }, orderBy: { createdAt: 'desc' } },
      createdBy: { select: { firstName: true, lastName: true } },
      assignedTo: { select: { firstName: true, lastName: true } },
    },
  });

  if (!c) return NextResponse.json({ error: 'Case not found' }, { status: 404 });

  return NextResponse.json({
    id: c.id, caseNo: c.caseNo, serialNo: c.serialNo,
    shareholderFirstName: c.shareholderFirstName, shareholderMiddleName: c.shareholderMiddleName, shareholderLastName: c.shareholderLastName,
    joint1FirstName: c.joint1FirstName, joint1MiddleName: c.joint1MiddleName, joint1LastName: c.joint1LastName,
    joint2FirstName: c.joint2FirstName, joint2MiddleName: c.joint2MiddleName, joint2LastName: c.joint2LastName,
    folioNo: c.folioNo, numberOfShares: c.numberOfShares, dateOfReceipt: c.dateOfReceipt,
    claimantName: c.claimantName, claimantEmail: c.claimantEmail, claimantMobile: c.claimantMobile, claimantAddress: c.claimantAddress,
    srnFormIepf5: c.srnFormIepf5, searchString: c.searchString,
    status: { id: c.status.id, code: c.status.code, name: c.status.displayName, color: c.status.color },
    requestTypes: c.requestTypes.map(rt => ({ id: rt.requestType.id, code: rt.requestType.code, name: rt.requestType.displayName })),
    statusHistory: c.statusHistory.map(sh => ({ id: sh.id, status: sh.newStatus.displayName, statusCode: sh.newStatus.code, remarks: sh.remarks, changedBy: `${sh.changedBy.firstName} ${sh.changedBy.lastName}`, changedAt: sh.changedAt })),
    attachments: c.attachments.map(a => ({ id: a.id, fileName: a.fileName, originalName: a.originalName, fileSize: a.fileSize, mimeType: a.mimeType, category: a.category, uploadedBy: `${a.uploadedBy.firstName} ${a.uploadedBy.lastName}`, uploadedAt: a.uploadedAt })),
    remarks: c.remarks.map(r => ({ id: r.id, remark: r.remark, user: `${r.user.firstName} ${r.user.lastName}`, createdAt: r.createdAt })),
    createdBy: `${c.createdBy.firstName} ${c.createdBy.lastName}`,
    assignedTo: c.assignedTo ? `${c.assignedTo.firstName} ${c.assignedTo.lastName}` : null,
    createdAt: c.createdAt, updatedAt: c.updatedAt,
  });
}

// PUT update case
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await getAuthFromRequest(request);
  if (!auth || (!auth.permissions.includes('case.edit') && !auth.permissions.includes('case.edit_all'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  try {
    const existing = await prisma.iepfCase.findUnique({ where: { id: params.id }, include: { requestTypes: true } });
    if (!existing) return NextResponse.json({ error: 'Case not found' }, { status: 404 });

    const body = await request.json();
    const parsed = caseFormSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten().fieldErrors }, { status: 400 });

    const data = parsed.data;
    const searchString = buildSearchString(data);

    // Save old values for audit
    const oldValue = JSON.stringify({
      shareholderFirstName: existing.shareholderFirstName, shareholderLastName: existing.shareholderLastName,
      folioNo: existing.folioNo, claimantName: existing.claimantName, srnFormIepf5: existing.srnFormIepf5,
    });

    await prisma.iepfCase.update({
      where: { id: params.id },
      data: {
        shareholderFirstName: data.shareholderFirstName, shareholderMiddleName: data.shareholderMiddleName || null, shareholderLastName: data.shareholderLastName,
        joint1FirstName: data.joint1FirstName || null, joint1MiddleName: data.joint1MiddleName || null, joint1LastName: data.joint1LastName || null,
        joint2FirstName: data.joint2FirstName || null, joint2MiddleName: data.joint2MiddleName || null, joint2LastName: data.joint2LastName || null,
        folioNo: data.folioNo, numberOfShares: data.numberOfShares,
        dateOfReceipt: new Date(data.dateOfReceipt),
        claimantName: data.claimantName, claimantEmail: data.claimantEmail || null, claimantMobile: data.claimantMobile || null, claimantAddress: data.claimantAddress || null,
        srnFormIepf5: data.srnFormIepf5 || null, searchString,
      },
    });

    // Update request types
    await prisma.caseRequestType.deleteMany({ where: { caseId: params.id } });
    for (const rtId of data.requestTypeIds) {
      await prisma.caseRequestType.create({ data: { caseId: params.id, requestTypeId: rtId } });
    }

    await prisma.auditLog.create({
      data: { action: 'CASE_EDITED', module: 'case', caseId: params.id, userId: auth.userId, oldValue, newValue: JSON.stringify(data), details: `Case ${existing.caseNo} edited` },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update case error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE - Delete a case
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await getAuthFromRequest(request);
  if (!auth || (auth.role !== 'ADMIN' && !auth.permissions.includes('case.delete'))) {
    return NextResponse.json({ error: 'Unauthorized - Admin only' }, { status: 403 });
  }

  try {
    const existing = await prisma.iepfCase.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ error: 'Case not found' }, { status: 404 });

    await prisma.iepfCase.delete({ where: { id: params.id } });

    await prisma.auditLog.create({
      data: {
        action: 'CASE_DELETED', module: 'case', userId: auth.userId,
        oldValue: JSON.stringify({ caseNo: existing.caseNo, folioNo: existing.folioNo }),
        details: `Case ${existing.caseNo} deleted`,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Delete case error:', error);
    return NextResponse.json({ error: error?.message || 'Delete failed' }, { status: 500 });
  }
}
