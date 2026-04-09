import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Departments
  const deptCS = await prisma.department.create({ data: { name: 'Company Secretarial', code: 'CS' } });
  const deptLegal = await prisma.department.create({ data: { name: 'Legal', code: 'LEGAL' } });
  const deptFinance = await prisma.department.create({ data: { name: 'Finance', code: 'FIN' } });

  // Roles
  const roleAdmin = await prisma.role.create({ data: { name: 'ADMIN', displayName: 'Administrator', description: 'Full system access' } });
  const roleMaker = await prisma.role.create({ data: { name: 'MAKER', displayName: 'Maker', description: 'Create and edit cases' } });
  const roleChecker = await prisma.role.create({ data: { name: 'CHECKER', displayName: 'Checker / Reviewer', description: 'Review and change status' } });
  const roleViewer = await prisma.role.create({ data: { name: 'VIEWER', displayName: 'Viewer', description: 'Read-only access' } });

  // Permissions
  const permDefs = [
    { code: 'case.create', description: 'Create new cases', module: 'case' },
    { code: 'case.edit', description: 'Edit cases', module: 'case' },
    { code: 'case.edit_all', description: 'Edit all cases', module: 'case' },
    { code: 'case.delete', description: 'Delete cases', module: 'case' },
    { code: 'case.view', description: 'View cases', module: 'case' },
    { code: 'case.change_status', description: 'Change case status', module: 'case' },
    { code: 'case.upload', description: 'Upload attachments', module: 'case' },
    { code: 'case.export', description: 'Export cases', module: 'report' },
    { code: 'report.view', description: 'View reports', module: 'report' },
    { code: 'report.export', description: 'Export reports', module: 'report' },
    { code: 'user.manage', description: 'Manage users', module: 'user' },
    { code: 'master.manage', description: 'Manage master data', module: 'master' },
    { code: 'audit.view', description: 'View audit logs', module: 'audit' },
    { code: 'dashboard.view', description: 'View dashboard', module: 'dashboard' },
  ];

  const perms: Record<string, any> = {};
  for (const p of permDefs) {
    perms[p.code] = await prisma.permission.create({ data: p });
  }

  // Admin = all perms
  for (const p of Object.values(perms)) {
    await prisma.rolePermission.create({ data: { roleId: roleAdmin.id, permissionId: p.id } });
  }
  // Maker
  for (const c of ['case.create','case.edit','case.view','case.upload','case.export','dashboard.view','report.view']) {
    await prisma.rolePermission.create({ data: { roleId: roleMaker.id, permissionId: perms[c].id } });
  }
  // Checker
  for (const c of ['case.view','case.edit','case.change_status','case.export','dashboard.view','report.view','report.export']) {
    await prisma.rolePermission.create({ data: { roleId: roleChecker.id, permissionId: perms[c].id } });
  }
  // Viewer
  for (const c of ['case.view','dashboard.view','report.view']) {
    await prisma.rolePermission.create({ data: { roleId: roleViewer.id, permissionId: perms[c].id } });
  }

  // Master Request Types
  const rtData = [
    { code: 'TRANSMISSION', displayName: 'Transmission', sortOrder: 1 },
    { code: 'DUPLICATE', displayName: 'Duplicate', sortOrder: 2 },
    { code: 'DELETION', displayName: 'Deletion of Name', sortOrder: 3 },
    { code: 'TRANSFER', displayName: 'Transfer', sortOrder: 4 },
    { code: 'OTHERS', displayName: 'Others', sortOrder: 5 },
    { code: 'GENERAL', displayName: 'General', sortOrder: 6 },
  ];
  for (const rt of rtData) { await prisma.masterRequestType.create({ data: rt }); }

  // Master Statuses
  const stData = [
    { code: 'RECEIVED', displayName: 'Received', color: '#3B82F6', sortOrder: 1, isFinal: false },
    { code: 'UNDER_REVIEW', displayName: 'Under Review', color: '#F59E0B', sortOrder: 2, isFinal: false },
    { code: 'PENDING_DOCS', displayName: 'Pending Documents', color: '#EF4444', sortOrder: 3, isFinal: false },
    { code: 'QUERY_RAISED', displayName: 'Query Raised', color: '#F97316', sortOrder: 4, isFinal: false },
    { code: 'IN_PROCESS', displayName: 'In Process', color: '#8B5CF6', sortOrder: 5, isFinal: false },
    { code: 'COMPLETED', displayName: 'Completed', color: '#10B981', sortOrder: 6, isFinal: true },
    { code: 'REJECTED', displayName: 'Rejected', color: '#DC2626', sortOrder: 7, isFinal: true },
    { code: 'CLOSED', displayName: 'Closed', color: '#6B7280', sortOrder: 8, isFinal: true },
  ];
  for (const s of stData) { await prisma.masterStatus.create({ data: s }); }

  // App Config
  const configs = [
    { key: 'address_max_length', value: '250', label: 'Max address length' },
    { key: 'mobile_length', value: '10', label: 'Mobile number length' },
    { key: 'max_file_size_mb', value: '10', label: 'Max file upload size (MB)' },
    { key: 'allowed_file_types', value: 'pdf,doc,docx,jpg,jpeg,png,xlsx,xls', label: 'Allowed file types' },
  ];
  for (const c of configs) { await prisma.appConfig.create({ data: c }); }

  // Users
  const hash = await bcrypt.hash('Admin@123', 10);
  const admin = await prisma.user.create({
    data: { email: 'admin@company.com', passwordHash: hash, firstName: 'System', lastName: 'Admin', roleId: roleAdmin.id, departmentId: deptCS.id },
  });
  await prisma.user.create({
    data: { email: 'maker@company.com', passwordHash: await bcrypt.hash('Maker@123', 10), firstName: 'Rahul', lastName: 'Sharma', roleId: roleMaker.id, departmentId: deptCS.id },
  });
  await prisma.user.create({
    data: { email: 'checker@company.com', passwordHash: await bcrypt.hash('Checker@123', 10), firstName: 'Priya', lastName: 'Patel', roleId: roleChecker.id, departmentId: deptCS.id },
  });
  await prisma.user.create({
    data: { email: 'viewer@company.com', passwordHash: await bcrypt.hash('Viewer@123', 10), firstName: 'Amit', lastName: 'Kumar', roleId: roleViewer.id, departmentId: deptFinance.id },
  });

  // Sample Cases
  const recvSt = await prisma.masterStatus.findUnique({ where: { code: 'RECEIVED' } });
  const urSt = await prisma.masterStatus.findUnique({ where: { code: 'UNDER_REVIEW' } });
  const compSt = await prisma.masterStatus.findUnique({ where: { code: 'COMPLETED' } });
  const ipSt = await prisma.masterStatus.findUnique({ where: { code: 'IN_PROCESS' } });
  const trRT = await prisma.masterRequestType.findUnique({ where: { code: 'TRANSMISSION' } });
  const dupRT = await prisma.masterRequestType.findUnique({ where: { code: 'DUPLICATE' } });
  const xferRT = await prisma.masterRequestType.findUnique({ where: { code: 'TRANSFER' } });
  const genRT = await prisma.masterRequestType.findUnique({ where: { code: 'GENERAL' } });

  if (admin && recvSt && urSt && compSt && ipSt && trRT && dupRT && xferRT && genRT) {
    const cases = [
      { sn:1, caseNo:'IEPF-202604-0001', shF:'Ramesh', shM:'Kumar', shL:'Gupta', folio:'ABC12345', shares:500, date:'2026-04-01', claimant:'Suresh Gupta', email:'suresh.gupta@email.com', mobile:'9876543210', addr:'123 MG Road, Delhi 110001', srn:'SRN00001234', stId:recvSt.id, rts:[trRT.id] },
      { sn:2, caseNo:'IEPF-202604-0002', shF:'Anita', shM:null, shL:'Desai', folio:'XYZ98765', shares:1200, date:'2026-04-02', claimant:'Anita Desai', email:'anita.d@email.com', mobile:'9123456789', addr:'456 Park Street, Mumbai 400001', srn:'SRN00005678', stId:urSt.id, rts:[dupRT.id, xferRT.id] },
      { sn:3, caseNo:'IEPF-202603-0003', shF:'Vikram', shM:null, shL:'Singh', folio:'DEF55555', shares:300, date:'2026-03-15', claimant:'Vikram Singh', email:'vikram.s@email.com', mobile:'9988776655', addr:'789 Civil Lines, Jaipur 302001', srn:'SRN00009999', stId:compSt.id, rts:[genRT.id] },
      { sn:4, caseNo:'IEPF-202603-0004', shF:'Lakshmi', shM:'Devi', shL:'Agarwal', folio:'GHI77777', shares:850, date:'2026-03-20', claimant:'Rajesh Agarwal', email:'rajesh.a@email.com', mobile:'9111222333', addr:'321 Ashok Nagar, Kolkata 700001', srn:'SRN00003333', stId:ipSt.id, rts:[trRT.id, dupRT.id] },
      { sn:5, caseNo:'IEPF-202604-0005', shF:'Mohammed', shM:null, shL:'Ali', folio:'JKL33333', shares:150, date:'2026-04-05', claimant:'Fatima Ali', email:null, mobile:'9444555666', addr:'567 Tank Bund, Hyderabad 500001', srn:'SRN00007777', stId:recvSt.id, rts:[xferRT.id] },
    ];

    for (const c of cases) {
      const ss = [c.folio, c.shF, c.shM, c.shL, c.claimant, c.srn].filter(Boolean).join(' ').toLowerCase().replace(/\s+/g,' ');
      const created = await prisma.iepfCase.create({
        data: {
          caseNo: c.caseNo, serialNo: c.sn, shareholderFirstName: c.shF, shareholderMiddleName: c.shM, shareholderLastName: c.shL,
          folioNo: c.folio, numberOfShares: c.shares, dateOfReceipt: new Date(c.date),
          claimantName: c.claimant, claimantEmail: c.email, claimantMobile: c.mobile, claimantAddress: c.addr,
          srnFormIepf5: c.srn, searchString: ss, statusId: c.stId, createdById: admin.id,
        },
      });
      for (const rtId of c.rts) {
        await prisma.caseRequestType.create({ data: { caseId: created.id, requestTypeId: rtId } });
      }
      await prisma.statusHistory.create({ data: { caseId: created.id, newStatusId: c.stId, changedById: admin.id, remarks: 'Initial creation' } });
      await prisma.auditLog.create({ data: { action: 'CASE_CREATED', module: 'case', caseId: created.id, userId: admin.id, details: `Case ${c.caseNo} created` } });
    }
  }

  console.log('✅ Seed complete!');
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
