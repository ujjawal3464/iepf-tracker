import { NextRequest, NextResponse } from 'next/server';
import { getAuthFromRequest } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await getAuthFromRequest(request);
  if (!auth || !auth.permissions.includes('case.change_status')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  const { newStatusId, remarks } = await request.json();
  if (!newStatusId || !remarks) return NextResponse.json({ error: 'Status and remarks required' }, { status: 400 });

  const existing = await prisma.iepfCase.findUnique({ where: { id: params.id }, include: { status: true } });
  if (!existing) return NextResponse.json({ error: 'Case not found' }, { status: 404 });

  const newStatus = await prisma.masterStatus.findUnique({ where: { id: newStatusId } });
  if (!newStatus) return NextResponse.json({ error: 'Invalid status' }, { status: 400 });

  await prisma.iepfCase.update({ where: { id: params.id }, data: { statusId: newStatusId } });

  await prisma.statusHistory.create({
    data: { caseId: params.id, oldStatusId: existing.statusId, newStatusId, remarks, changedById: auth.userId },
  });

  await prisma.auditLog.create({
    data: {
      action: 'STATUS_CHANGED', module: 'case', caseId: params.id, userId: auth.userId,
      oldValue: JSON.stringify({ status: existing.status.code }),
      newValue: JSON.stringify({ status: newStatus.code }),
      details: `Status changed from ${existing.status.displayName} to ${newStatus.displayName}. Remarks: ${remarks}`,
    },
  });

  return NextResponse.json({ success: true });
}
