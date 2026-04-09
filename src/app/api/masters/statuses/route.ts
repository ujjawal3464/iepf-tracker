import { NextRequest, NextResponse } from 'next/server';
import { getAuthFromRequest } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const auth = await getAuthFromRequest(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const statuses = await prisma.masterStatus.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } });
  return NextResponse.json(statuses);
}
