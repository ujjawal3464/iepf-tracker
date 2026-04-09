'use client';
import { useState, useEffect } from 'react';
import { formatDate } from '@/lib/utils';

type ModalMode = 'closed' | 'add' | 'edit' | 'resetPassword';

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [depts, setDepts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalMode, setModalMode] = useState<ModalMode>('closed');
  const [editUserId, setEditUserId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [form, setForm] = useState({
    email: '', password: '', firstName: '', lastName: '',
    roleId: '', departmentId: '', isActive: true,
  });
  const [newPassword, setNewPassword] = useState('');
  const [resetUserName, setResetUserName] = useState('');

  const fetchAll = async () => {
    setLoading(true);
    const [u, r, d] = await Promise.all([
      fetch('/api/users').then(r => r.json()),
      fetch('/api/masters/roles').then(r => r.json()),
      fetch('/api/masters/departments').then(r => r.json()),
    ]);
    setUsers(Array.isArray(u) ? u : []);
    setRoles(Array.isArray(r) ? r : []);
    setDepts(Array.isArray(d) ? d : []);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const resetForm = () => {
    setForm({ email: '', password: '', firstName: '', lastName: '', roleId: '', departmentId: '', isActive: true });
    setNewPassword('');
    setResetUserName('');
    setEditUserId(null);
    setError('');
  };

  const openAdd = () => { resetForm(); setModalMode('add'); };

  const openEdit = async (userId: string) => {
    resetForm();
    setEditUserId(userId);
    const res = await fetch(`/api/users/${userId}`);
    const data = await res.json();
    setForm({
      email: data.email || '', password: '',
      firstName: data.firstName || '', lastName: data.lastName || '',
      roleId: data.roleId || '', departmentId: data.departmentId || '',
      isActive: data.isActive,
    });
    setModalMode('edit');
  };

  const openResetPassword = (userId: string, userName: string) => {
    resetForm();
    setEditUserId(userId);
    setResetUserName(userName);
    setModalMode('resetPassword');
  };

  const handleAdd = async () => {
    setError('');
    if (!form.email || !form.password || !form.firstName || !form.lastName || !form.roleId) {
      setError('Please fill in all required fields'); return;
    }
    if (form.password.length < 6) { setError('Password must be at least 6 characters'); return; }
    setSaving(true);
    const res = await fetch('/api/users', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
    });
    const data = await res.json();
    if (res.ok) {
      setModalMode('closed'); resetForm(); fetchAll();
      setSuccessMsg('User created successfully'); setTimeout(() => setSuccessMsg(''), 3000);
    } else { setError(data.error || 'Failed to create user'); }
    setSaving(false);
  };

  const handleEdit = async () => {
    setError('');
    if (!form.email || !form.firstName || !form.lastName || !form.roleId) {
      setError('Please fill in all required fields'); return;
    }
    setSaving(true);
    const res = await fetch(`/api/users/${editUserId}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: form.email, firstName: form.firstName, lastName: form.lastName,
        roleId: form.roleId, departmentId: form.departmentId, isActive: form.isActive,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setModalMode('closed'); resetForm(); fetchAll();
      setSuccessMsg('User updated successfully'); setTimeout(() => setSuccessMsg(''), 3000);
    } else { setError(data.error || 'Failed to update user'); }
    setSaving(false);
  };

  const handleResetPassword = async () => {
    setError('');
    if (!newPassword) { setError('Enter a new password'); return; }
    if (newPassword.length < 6) { setError('Password must be at least 6 characters'); return; }
    setSaving(true);
    const res = await fetch(`/api/users/${editUserId}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newPassword }),
    });
    const data = await res.json();
    if (res.ok) {
      setModalMode('closed'); resetForm(); fetchAll();
      setSuccessMsg('Password reset successfully'); setTimeout(() => setSuccessMsg(''), 3000);
    } else { setError(data.error || 'Failed to reset password'); }
    setSaving(false);
  };

  const handleToggleActive = async (userId: string) => {
    const res = await fetch(`/api/users/${userId}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ toggleActive: true }),
    });
    if (res.ok) {
      fetchAll();
      setSuccessMsg('User status updated'); setTimeout(() => setSuccessMsg(''), 3000);
    }
  };

  const inp = (field: string, type = 'text') => ({
    type,
    value: (form as any)[field] || '',
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm(prev => ({ ...prev, [field]: e.target.value })),
    className: 'input-field',
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="page-title">User Management</h1>
        <button onClick={openAdd} className="btn-primary text-sm">+ Add User</button>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-md text-sm">{successMsg}</div>
      )}

      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Name</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Email</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Role</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Department</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Status</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Created</th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Loading...</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No users found</td></tr>
              ) : users.map((u: any) => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{u.firstName} {u.lastName}</td>
                  <td className="px-4 py-3 text-gray-600">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 text-xs bg-brand-50 text-brand-700 rounded font-medium">{u.role}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{u.department || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 text-xs rounded font-medium ${u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => openEdit(u.id)} className="text-xs text-brand-500 hover:text-brand-700 font-medium">Edit</button>
                      <button onClick={() => openResetPassword(u.id, `${u.firstName} ${u.lastName}`)} className="text-xs text-amber-600 hover:text-amber-700 font-medium">Reset Pwd</button>
                      <button onClick={() => handleToggleActive(u.id)}
                        className={`text-xs font-medium ${u.isActive ? 'text-red-400 hover:text-red-600' : 'text-emerald-500 hover:text-emerald-700'}`}>
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Permission Matrix */}
      <div className="card p-5">
        <h2 className="section-title">Role Permission Matrix</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Permission</th>
                <th className="px-3 py-2 text-center font-medium text-gray-600">Admin</th>
                <th className="px-3 py-2 text-center font-medium text-gray-600">Maker</th>
                <th className="px-3 py-2 text-center font-medium text-gray-600">Checker</th>
                <th className="px-3 py-2 text-center font-medium text-gray-600">Viewer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {[
                { label: 'Create Cases', admin: true, maker: true, checker: false, viewer: false },
                { label: 'Edit Cases', admin: true, maker: true, checker: true, viewer: false },
                { label: 'Change Status', admin: true, maker: false, checker: true, viewer: false },
                { label: 'Upload Attachments', admin: true, maker: true, checker: false, viewer: false },
                { label: 'View Cases', admin: true, maker: true, checker: true, viewer: true },
                { label: 'Export Reports', admin: true, maker: true, checker: true, viewer: false },
                { label: 'Manage Users', admin: true, maker: false, checker: false, viewer: false },
                { label: 'Manage Masters', admin: true, maker: false, checker: false, viewer: false },
                { label: 'View Audit Logs', admin: true, maker: false, checker: false, viewer: false },
              ].map(row => (
                <tr key={row.label}>
                  <td className="px-3 py-2 text-gray-700 font-medium">{row.label}</td>
                  {(['admin', 'maker', 'checker', 'viewer'] as const).map(role => (
                    <td key={role} className="px-3 py-2 text-center">
                      {row[role] ? <span className="text-emerald-600">✓</span> : <span className="text-gray-300">—</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT MODAL */}
      {(modalMode === 'add' || modalMode === 'edit') && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">
              {modalMode === 'add' ? 'Add New User' : 'Edit User'}
            </h3>
            <p className="text-sm text-gray-500 mb-5">
              {modalMode === 'add' ? 'Create a new user account' : 'Update user details'}
            </p>

            {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm mb-4">{error}</div>}

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label-field">First Name <span className="text-red-500">*</span></label>
                  <input {...inp('firstName')} maxLength={30} />
                </div>
                <div>
                  <label className="label-field">Last Name <span className="text-red-500">*</span></label>
                  <input {...inp('lastName')} maxLength={30} />
                </div>
              </div>
              <div>
                <label className="label-field">Email <span className="text-red-500">*</span></label>
                <input {...inp('email', 'email')} placeholder="user@company.com" />
              </div>
              {modalMode === 'add' && (
                <div>
                  <label className="label-field">Password <span className="text-red-500">*</span></label>
                  <input {...inp('password', 'password')} placeholder="Min 6 characters" />
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label-field">Role <span className="text-red-500">*</span></label>
                  <select value={form.roleId} onChange={e => setForm(prev => ({ ...prev, roleId: e.target.value }))} className="input-field">
                    <option value="">Select role...</option>
                    {roles.map((r: any) => <option key={r.id} value={r.id}>{r.displayName}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label-field">Department</label>
                  <select value={form.departmentId} onChange={e => setForm(prev => ({ ...prev, departmentId: e.target.value }))} className="input-field">
                    <option value="">Select department...</option>
                    {depts.map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
              </div>
              {modalMode === 'edit' && (
                <div className="flex items-center gap-3">
                  <label className="label-field mb-0">Active Status:</label>
                  <button type="button" onClick={() => setForm(prev => ({ ...prev, isActive: !prev.isActive }))}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.isActive ? 'bg-emerald-500' : 'bg-gray-300'}`}>
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${form.isActive ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                  <span className={`text-sm font-medium ${form.isActive ? 'text-emerald-700' : 'text-gray-500'}`}>
                    {form.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              )}
              <div className="flex gap-2 justify-end pt-2">
                <button onClick={() => { setModalMode('closed'); resetForm(); }} className="btn-secondary text-sm">Cancel</button>
                <button onClick={modalMode === 'add' ? handleAdd : handleEdit} disabled={saving} className="btn-primary text-sm">
                  {saving ? 'Saving...' : modalMode === 'add' ? 'Create User' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* RESET PASSWORD MODAL */}
      {modalMode === 'resetPassword' && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">Reset Password</h3>
            <p className="text-sm text-gray-500 mb-5">Set a new password for <strong>{resetUserName}</strong></p>

            {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm mb-4">{error}</div>}

            <div className="space-y-4">
              <div>
                <label className="label-field">New Password <span className="text-red-500">*</span></label>
                <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)}
                  className="input-field" placeholder="Min 6 characters" />
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <button onClick={() => { setModalMode('closed'); resetForm(); }} className="btn-secondary text-sm">Cancel</button>
                <button onClick={handleResetPassword} disabled={saving} className="btn-primary text-sm">
                  {saving ? 'Resetting...' : 'Reset Password'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
