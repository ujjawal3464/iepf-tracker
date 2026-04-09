'use client';
import { useState, useEffect, useCallback } from 'react';
import { formatDateTime } from '@/lib/utils';

export default function AuditLogPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 50, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [moduleFilter, setModuleFilter] = useState('');

  const fetchLogs = useCallback(async (page = 1) => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '50' });
    if (moduleFilter) params.set('module', moduleFilter);
    const res = await fetch(`/api/audit-logs?${params}`);
    const data = await res.json();
    setLogs(data.logs || []);
    setPagination(data.pagination || { total: 0, page: 1, limit: 50, totalPages: 0 });
    setLoading(false);
  }, [moduleFilter]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const actionLabels: Record<string, string> = {
    CASE_CREATED: 'Case Created', CASE_EDITED: 'Case Edited', STATUS_CHANGED: 'Status Changed',
    ATTACHMENT_UPLOADED: 'Attachment Uploaded', USER_LOGIN: 'User Login', EXPORT_RUN: 'Export Run',
    DUPLICATE_OVERRIDE: 'Duplicate Override', USER_CREATED: 'User Created',
  };

  const actionColors: Record<string, string> = {
    CASE_CREATED: 'bg-emerald-50 text-emerald-700', CASE_EDITED: 'bg-blue-50 text-blue-700',
    STATUS_CHANGED: 'bg-amber-50 text-amber-700', USER_LOGIN: 'bg-gray-100 text-gray-600',
    EXPORT_RUN: 'bg-violet-50 text-violet-700', DUPLICATE_OVERRIDE: 'bg-red-50 text-red-700',
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="page-title">Audit Log</h1>
        <select value={moduleFilter} onChange={e => setModuleFilter(e.target.value)} className="input-field w-40">
          <option value="">All Modules</option>
          <option value="case">Cases</option>
          <option value="auth">Auth</option>
          <option value="report">Reports</option>
          <option value="user">Users</option>
          <option value="master">Masters</option>
        </select>
      </div>

      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Timestamp</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Action</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Module</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Case</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">User</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">Loading...</td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No audit logs found</td></tr>
              ) : logs.map((l: any) => (
                <tr key={l.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2.5 text-gray-500 text-xs whitespace-nowrap">{formatDateTime(l.createdAt)}</td>
                  <td className="px-4 py-2.5">
                    <span className={`px-2 py-0.5 text-xs font-medium rounded ${actionColors[l.action] || 'bg-gray-100 text-gray-600'}`}>
                      {actionLabels[l.action] || l.action}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-gray-500 capitalize text-xs">{l.module}</td>
                  <td className="px-4 py-2.5 text-gray-600 font-mono text-xs">{l.caseNo !== '-' ? l.caseNo : '—'}</td>
                  <td className="px-4 py-2.5 text-gray-600">{l.user}</td>
                  <td className="px-4 py-2.5 text-gray-500 text-xs max-w-xs truncate">{l.details || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between bg-gray-50">
            <span className="text-sm text-gray-500">Page {pagination.page} of {pagination.totalPages} ({pagination.total} entries)</span>
            <div className="flex gap-1">
              <button disabled={pagination.page <= 1} onClick={() => fetchLogs(pagination.page - 1)} className="btn-secondary text-xs px-3 py-1">Prev</button>
              <button disabled={pagination.page >= pagination.totalPages} onClick={() => fetchLogs(pagination.page + 1)} className="btn-secondary text-xs px-3 py-1">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
