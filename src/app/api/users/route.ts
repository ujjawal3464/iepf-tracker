import { NextRequest, NextResponse } from 'next/server';
import { getAuthFromRequest } from '@/lib/auth';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';

export async function GET(request: NextRequest) {
  const auth = await getAuthFromRequest(request);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const users = await prisma.user.findMany({
    include: { role: true, department: true },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json(users.map(u => ({
    id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName,
    isActive: u.isActive, role: u.role.displayName, roleCode: u.role.name,
    department: u.department?.name || '-', createdAt: u.createdAt,
  })));
}

export async function POST(request: NextRequest) {
  const auth = await getAuthFromRequest(request);
  if (!auth || !auth.permissions.includes('user.manage')) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  const body = await request.json();
  const { email, password, firstName, lastName, roleId, departmentId } = body;
  if (!email || !password || !firstName || !lastName || !roleId) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return NextResponse.json({ error: 'Email already exists' }, { status: 409 });
  const hash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({ data: { email, passwordHash: hash, firstName, lastName, roleId, departmentId: departmentId || null } });
  await prisma.auditLog.create({ data: { action: 'USER_CREATED', module: 'user', userId: auth.userId, details: `Created user ${email}` } });
  return NextResponse.json({ id: user.id }, { status: 201 });
}
