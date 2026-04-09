import { NextRequest, NextResponse } from 'next/server';
import { getAuthFromRequest } from '@/lib/auth';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';

// GET single user
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await getAuthFromRequest(request);
  if (!auth || !auth.permissions.includes('user.manage')) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const user = await prisma.user.findUnique({
    where: { id: params.id },
    include: { role: true, department: true },
  });
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  return NextResponse.json({
    id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName,
    isActive: user.isActive, roleId: user.roleId, departmentId: user.departmentId,
    role: user.role.displayName, department: user.department?.name || null,
  });
}

// PUT - Update user details
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await getAuthFromRequest(request);
  if (!auth || !auth.permissions.includes('user.manage')) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  try {
    const body = await request.json();
    const { firstName, lastName, email, roleId, departmentId, isActive } = body;

    if (!firstName || !lastName || !email || !roleId) {
      return NextResponse.json({ error: 'First name, last name, email, and role are required' }, { status: 400 });
    }

    // Check email uniqueness (excluding current user)
    const existingEmail = await prisma.user.findFirst({ where: { email, NOT: { id: params.id } } });
    if (existingEmail) return NextResponse.json({ error: 'Email already in use by another user' }, { status: 409 });

    const oldUser = await prisma.user.findUnique({ where: { id: params.id } });
    if (!oldUser) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    await prisma.user.update({
      where: { id: params.id },
      data: {
        firstName, lastName, email, roleId,
        departmentId: departmentId || null,
        isActive: isActive !== undefined ? isActive : oldUser.isActive,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: 'USER_EDITED', module: 'user', userId: auth.userId,
        oldValue: JSON.stringify({ email: oldUser.email, firstName: oldUser.firstName, lastName: oldUser.lastName, roleId: oldUser.roleId }),
        newValue: JSON.stringify({ email, firstName, lastName, roleId }),
        details: `User ${email} updated`,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Update user error:', error);
    return NextResponse.json({ error: error?.message || 'Update failed' }, { status: 500 });
  }
}

// PATCH - Reset password or toggle active
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await getAuthFromRequest(request);
  if (!auth || !auth.permissions.includes('user.manage')) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  try {
    const body = await request.json();

    // Reset password
    if (body.newPassword) {
      if (body.newPassword.length < 6) return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
      const hash = await bcrypt.hash(body.newPassword, 10);
      await prisma.user.update({ where: { id: params.id }, data: { passwordHash: hash } });

      await prisma.auditLog.create({
        data: { action: 'PASSWORD_RESET', module: 'user', userId: auth.userId, details: `Password reset for user ${params.id}` },
      });

      return NextResponse.json({ success: true, message: 'Password reset successfully' });
    }

    // Toggle active status
    if (body.toggleActive !== undefined) {
      const user = await prisma.user.findUnique({ where: { id: params.id } });
      if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

      await prisma.user.update({ where: { id: params.id }, data: { isActive: !user.isActive } });

      await prisma.auditLog.create({
        data: {
          action: user.isActive ? 'USER_DEACTIVATED' : 'USER_ACTIVATED', module: 'user', userId: auth.userId,
          details: `User ${user.email} ${user.isActive ? 'deactivated' : 'activated'}`,
        },
      });

      return NextResponse.json({ success: true, isActive: !user.isActive });
    }

    return NextResponse.json({ error: 'No action specified' }, { status: 400 });
  } catch (error: any) {
    console.error('Patch user error:', error);
    return NextResponse.json({ error: error?.message || 'Operation failed' }, { status: 500 });
  }
}
