import { NextRequest, NextResponse } from 'next/server';
import { getAuthFromRequest } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const auth = await getAuthFromRequest(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const url = new URL(request.url);
  const search = url.searchParams.get('search')?.trim().toLowerCase() || '';
  const statusFilter = url.searchParams.get('status') || '';
  const requestTypeFilter = url.searchParams.get('requestType') || '';
  const dateFrom = url.searchParams.get('dateFrom') || '';
  const dateTo = url.searchParams.get('dateTo') || '';

  const where: any = {};
  if (search) where.searchString = { contains: search };
  if (statusFilter) where.status = { code: statusFilter };
  if (requestTypeFilter) where.requestTypes = { some: { requestType: { code: requestTypeFilter } } };
  if (dateFrom || dateTo) {
    where.dateOfReceipt = {};
    if (dateFrom) where.dateOfReceipt.gte = new Date(dateFrom);
    if (dateTo) where.dateOfReceipt.lte = new Date(dateTo + 'T23:59:59Z');
  }

  const cases = await prisma.iepfCase.findMany({
    where,
    include: { status: true, requestTypes: { include: { requestType: true } } },
    orderBy: { serialNo: 'asc' },
  });

  // Return as JSON for client-side CSV/Excel generation
  const rows = cases.map((c, idx) => ({
    'S.No.': idx + 1,
    'Case No.': c.caseNo,
    'Date': c.dateOfReceipt.toISOString().split('T')[0],
    'SRN': c.srnFormIepf5 || '',
    'Folio/Demat No.': c.folioNo,
    'Shareholder Name': [c.shareholderFirstName, c.shareholderMiddleName, c.shareholderLastName].filter(Boolean).join(' '),
    'Claimant Name': c.claimantName,
    'No. of Shares': c.numberOfShares,
    'Request Type': c.requestTypes.map(rt => rt.requestType.displayName).join(', '),
    'Status': c.status.displayName,
  }));

  await prisma.auditLog.create({
    data: { action: 'EXPORT_RUN', module: 'report', userId: auth.userId, details: `Exported ${rows.length} cases` },
  });

  return NextResponse.json({ rows });
}
