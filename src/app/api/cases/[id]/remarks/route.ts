import { NextRequest, NextResponse } from 'next/server';
import { getAuthFromRequest } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await getAuthFromRequest(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { remark } = await request.json();
  if (!remark?.trim()) return NextResponse.json({ error: 'Remark required' }, { status: 400 });

  await prisma.caseRemark.create({ data: { caseId: params.id, remark: remark.trim(), userId: auth.userId } });

  return NextResponse.json({ success: true }, { status: 201 });
}
