import { NextRequest, NextResponse } from 'next/server';
import { getAuthFromRequest } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const auth = await getAuthFromRequest(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [totalCases, statuses, requestTypes, recentCases] = await Promise.all([
    prisma.iepfCase.count(),
    prisma.masterStatus.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' }, include: { _count: { select: { cases: true } } } }),
    prisma.masterRequestType.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' }, include: { _count: { select: { caseRequestTypes: true } } } }),
    prisma.iepfCase.findMany({ take: 10, orderBy: { createdAt: 'desc' }, include: { status: true, requestTypes: { include: { requestType: true } } } }),
  ]);

  const openCount = statuses.filter(s => !s.isFinal).reduce((sum, s) => sum + s._count.cases, 0);
  const closedCount = statuses.filter(s => s.isFinal).reduce((sum, s) => sum + s._count.cases, 0);

  const weekStart = new Date(); weekStart.setDate(weekStart.getDate() - weekStart.getDay()); weekStart.setHours(0,0,0,0);
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0,0,0,0);
  const [thisWeekCount, thisMonthCount] = await Promise.all([
    prisma.iepfCase.count({ where: { createdAt: { gte: weekStart } } }),
    prisma.iepfCase.count({ where: { createdAt: { gte: monthStart } } }),
  ]);

  return NextResponse.json({
    totalCases, openCount, closedCount, thisWeekCount, thisMonthCount,
    statusBreakdown: statuses.map(s => ({ code: s.code, name: s.displayName, color: s.color, count: s._count.cases })),
    requestTypeBreakdown: requestTypes.map(rt => ({ code: rt.code, name: rt.displayName, count: rt._count.caseRequestTypes })),
    recentCases: recentCases.map(c => ({
      id: c.id, caseNo: c.caseNo, serialNo: c.serialNo,
      shareholderName: [c.shareholderFirstName, c.shareholderMiddleName, c.shareholderLastName].filter(Boolean).join(' '),
      claimantName: c.claimantName, folioNo: c.folioNo,
      status: { code: c.status.code, name: c.status.displayName, color: c.status.color },
      requestTypes: c.requestTypes.map(rt => rt.requestType.displayName),
      createdAt: c.createdAt, dateOfReceipt: c.dateOfReceipt,
    })),
  });
}
