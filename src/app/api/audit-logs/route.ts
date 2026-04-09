import { NextRequest, NextResponse } from 'next/server';
import { getAuthFromRequest } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const auth = await getAuthFromRequest(request);
  if (!auth || !auth.permissions.includes('audit.view')) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const url = new URL(request.url);
  const page = parseInt(url.searchParams.get('page') || '1');
  const limit = parseInt(url.searchParams.get('limit') || '50');
  const module = url.searchParams.get('module') || '';

  const where: any = {};
  if (module) where.module = module;

  const [total, logs] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where, include: { user: { select: { firstName: true, lastName: true, email: true } }, case: { select: { caseNo: true } } },
      orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit,
    }),
  ]);

  return NextResponse.json({
    logs: logs.map(l => ({
      id: l.id, action: l.action, module: l.module, caseNo: l.case?.caseNo || '-',
      user: `${l.user.firstName} ${l.user.lastName}`, details: l.details,
      oldValue: l.oldValue, newValue: l.newValue, createdAt: l.createdAt,
    })),
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
}
