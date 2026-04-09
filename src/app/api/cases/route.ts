import { NextRequest, NextResponse } from 'next/server';
import { getAuthFromRequest } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { caseFormSchema, buildSearchString, generateCaseNo } from '@/lib/validations';

// GET - List cases with pagination, filters, search
export async function GET(request: NextRequest) {
  const auth = await getAuthFromRequest(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const url = new URL(request.url);
  const page = parseInt(url.searchParams.get('page') || '1');
  const limit = parseInt(url.searchParams.get('limit') || '20');
  const search = url.searchParams.get('search')?.trim().toLowerCase() || '';
  const statusFilter = url.searchParams.get('status') || '';
  const requestTypeFilter = url.searchParams.get('requestType') || '';
  const dateFrom = url.searchParams.get('dateFrom') || '';
  const dateTo = url.searchParams.get('dateTo') || '';
  const sortBy = url.searchParams.get('sortBy') || 'createdAt';
  const sortDir = url.searchParams.get('sortDir') === 'asc' ? 'asc' : 'desc';

  const where: any = {};

  if (search) {
    where.searchString = { contains: search.replace(/\s+/g, ' ') };
  }
  if (statusFilter) {
    where.status = { code: statusFilter };
  }
  if (requestTypeFilter) {
    where.requestTypes = { some: { requestType: { code: requestTypeFilter } } };
  }
  if (dateFrom || dateTo) {
    where.dateOfReceipt = {};
    if (dateFrom) where.dateOfReceipt.gte = new Date(dateFrom);
    if (dateTo) where.dateOfReceipt.lte = new Date(dateTo + 'T23:59:59Z');
  }

  const [total, cases] = await Promise.all([
    prisma.iepfCase.count({ where }),
    prisma.iepfCase.findMany({
      where,
      include: { status: true, requestTypes: { include: { requestType: true } }, createdBy: { select: { firstName: true, lastName: true } } },
      orderBy: { [sortBy]: sortDir },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  return NextResponse.json({
    cases: cases.map(c => ({
      id: c.id, caseNo: c.caseNo, serialNo: c.serialNo,
      shareholderName: [c.shareholderFirstName, c.shareholderMiddleName, c.shareholderLastName].filter(Boolean).join(' '),
      claimantName: c.claimantName, folioNo: c.folioNo, srnFormIepf5: c.srnFormIepf5, numberOfShares: c.numberOfShares,
      status: { code: c.status.code, name: c.status.displayName, color: c.status.color },
      requestTypes: c.requestTypes.map(rt => ({ code: rt.requestType.code, name: rt.requestType.displayName })),
      dateOfReceipt: c.dateOfReceipt, createdAt: c.createdAt, updatedAt: c.updatedAt,
      createdBy: `${c.createdBy.firstName} ${c.createdBy.lastName}`,
    })),
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
}

// POST - Create new case
export async function POST(request: NextRequest) {
  const auth = await getAuthFromRequest(request);
  if (!auth || !auth.permissions.includes('case.create')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = caseFormSchema.safeParse(body);
    if (!parsed.success) {
      console.error('Validation errors:', JSON.stringify(parsed.error.flatten().fieldErrors));
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const data = parsed.data;
    const searchString = buildSearchString(data);
    const caseNo = await generateCaseNo(prisma);

    // Duplicate check
    const duplicates: string[] = [];
    if (data.srnFormIepf5) {
      const existingSrn = await prisma.iepfCase.findFirst({ where: { srnFormIepf5: data.srnFormIepf5 } });
      if (existingSrn) duplicates.push(`SRN "${data.srnFormIepf5}" already exists in case ${existingSrn.caseNo}`);
    }
    const existingFolioClaimant = await prisma.iepfCase.findFirst({
      where: { folioNo: data.folioNo, claimantName: data.claimantName },
    });
    if (existingFolioClaimant) duplicates.push(`Folio + Claimant combination exists in case ${existingFolioClaimant.caseNo}`);

    if (duplicates.length > 0 && !data.duplicateOverride) {
      return NextResponse.json({ error: 'Duplicate detected', duplicates, requireOverride: true }, { status: 409 });
    }

    const defaultStatus = await prisma.masterStatus.findUnique({ where: { code: 'RECEIVED' } });
    if (!defaultStatus) return NextResponse.json({ error: 'Default status not found' }, { status: 500 });

    // Auto-generate serialNo
    const lastCase = await prisma.iepfCase.findFirst({ orderBy: { serialNo: 'desc' } });
    const nextSerialNo = (lastCase?.serialNo || 0) + 1;

    const created = await prisma.iepfCase.create({
      data: {
        caseNo, serialNo: nextSerialNo,
        shareholderFirstName: data.shareholderFirstName,
        shareholderMiddleName: data.shareholderMiddleName || null,
        shareholderLastName: data.shareholderLastName,
        joint1FirstName: data.joint1FirstName || null,
        joint1MiddleName: data.joint1MiddleName || null,
        joint1LastName: data.joint1LastName || null,
        joint2FirstName: data.joint2FirstName || null,
        joint2MiddleName: data.joint2MiddleName || null,
        joint2LastName: data.joint2LastName || null,
        folioNo: data.folioNo,
        numberOfShares: data.numberOfShares,
        dateOfReceipt: new Date(data.dateOfReceipt),
        claimantName: data.claimantName,
        claimantEmail: data.claimantEmail || null,
        claimantMobile: data.claimantMobile || null,
        claimantAddress: data.claimantAddress || null,
        srnFormIepf5: data.srnFormIepf5 || null,
        searchString,
        statusId: defaultStatus.id,
        createdById: auth.userId,
        duplicateOverride: data.duplicateOverride || false,
        duplicateOverrideReason: data.duplicateOverrideReason || null,
      },
    });

    // Create request type links
    for (const rtId of data.requestTypeIds) {
      await prisma.caseRequestType.create({ data: { caseId: created.id, requestTypeId: rtId } });
    }

    // Initial status history
    await prisma.statusHistory.create({ data: { caseId: created.id, newStatusId: defaultStatus.id, changedById: auth.userId, remarks: 'Case created' } });

    // Audit log
    await prisma.auditLog.create({
      data: { action: 'CASE_CREATED', module: 'case', caseId: created.id, userId: auth.userId, newValue: JSON.stringify({ caseNo }), details: `Case ${caseNo} created` },
    });

    if (data.duplicateOverride) {
      await prisma.auditLog.create({
        data: { action: 'DUPLICATE_OVERRIDE', module: 'case', caseId: created.id, userId: auth.userId, details: `Override reason: ${data.duplicateOverrideReason}` },
      });
    }

    return NextResponse.json({ id: created.id, caseNo: created.caseNo }, { status: 201 });
  } catch (error: any) {
    console.error('Create case error:', error?.message || error);
    return NextResponse.json({ error: error?.message || 'Internal server error' }, { status: 500 });
  }
}
