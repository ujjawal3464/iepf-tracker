'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { formatDate } from '@/lib/utils';

export default function CasesPage() {
  const [cases, setCases] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [rtFilter, setRtFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [statuses, setStatuses] = useState<any[]>([]);
  const [requestTypes, setRequestTypes] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/masters/statuses').then(r => r.json()).then(setStatuses);
    fetch('/api/masters/request-types').then(r => r.json()).then(setRequestTypes);
  }, []);

  const fetchCases = useCallback(async (page = 1) => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (search) params.set('search', search);
    if (statusFilter) params.set('status', statusFilter);
    if (rtFilter) params.set('requestType', rtFilter);
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (dateTo) params.set('dateTo', dateTo);
    const res = await fetch(`/api/cases?${params}`);
    const data = await res.json();
    setCases(data.cases || []);
    setPagination(data.pagination || { total: 0, page: 1, limit: 20, totalPages: 0 });
    setLoading(false);
  }, [search, statusFilter, rtFilter, dateFrom, dateTo]);

  useEffect(() => { fetchCases(); }, [fetchCases]);

  const handleExport = async () => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (statusFilter) params.set('status', statusFilter);
    if (rtFilter) params.set('requestType', rtFilter);
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (dateTo) params.set('dateTo', dateTo);
    const res = await fetch(`/api/cases/export?${params}`);
    const data = await res.json();
    if (!data.rows?.length) return alert('No data to export');
    const headers = Object.keys(data.rows[0]);
    const csv = [headers.join(','), ...data.rows.map((r: any) => headers.map(h => `"${(r[h] ?? '').toString().replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `iepf-cases-${new Date().toISOString().split('T')[0]}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="page-title">Cases</h1>
        <div className="flex gap-2">
          <button onClick={handleExport} className="btn-secondary text-sm">Export CSV</button>
          <Link href="/cases/new" className="btn-primary text-sm">+ New Case</Link>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="col-span-2">
            <input type="text" placeholder="Search by name, folio, SRN, claimant..." value={search} onChange={e => setSearch(e.target.value)}
              className="input-field" />
          </div>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="input-field">
            <option value="">All Statuses</option>
            {statuses.map((s: any) => <option key={s.code} value={s.code}>{s.displayName}</option>)}
          </select>
          <select value={rtFilter} onChange={e => setRtFilter(e.target.value)} className="input-field">
            <option value="">All Types</option>
            {requestTypes.map((rt: any) => <option key={rt.code} value={rt.code}>{rt.displayName}</option>)}
          </select>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="input-field" placeholder="From Date" />
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="input-field" placeholder="To Date" />
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-3 py-3 text-left font-medium text-gray-500 w-14">S.No.</th>
                <th className="px-3 py-3 text-left font-medium text-gray-500">Date</th>
                <th className="px-3 py-3 text-left font-medium text-gray-500">SRN</th>
                <th className="px-3 py-3 text-left font-medium text-gray-500">Folio / Demat</th>
                <th className="px-3 py-3 text-left font-medium text-gray-500">Shareholder</th>
                <th className="px-3 py-3 text-left font-medium text-gray-500">Claimant</th>
                <th className="px-3 py-3 text-left font-medium text-gray-500">Request Type</th>
                <th className="px-3 py-3 text-left font-medium text-gray-500">Status</th>
                <th className="px-3 py-3 text-left font-medium text-gray-500">Updated</th>
                <th className="px-3 py-3 text-left font-medium text-gray-500 w-20">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={10} className="px-4 py-8 text-center text-gray-400">Loading...</td></tr>
              ) : cases.length === 0 ? (
                <tr><td colSpan={10} className="px-4 py-8 text-center text-gray-400">No cases found</td></tr>
              ) : cases.map((c, idx) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-3 py-2.5 text-gray-500">{(pagination.page - 1) * pagination.limit + idx + 1}</td>
                  <td className="px-3 py-2.5 text-gray-600 whitespace-nowrap">{formatDate(c.dateOfReceipt)}</td>
                  <td className="px-3 py-2.5 text-gray-600 font-mono text-xs">{c.srnFormIepf5 || '-'}</td>
                  <td className="px-3 py-2.5 text-gray-600 font-mono text-xs">{c.folioNo}</td>
                  <td className="px-3 py-2.5 text-gray-900 font-medium">{c.shareholderName}</td>
                  <td className="px-3 py-2.5 text-gray-600">{c.claimantName}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap gap-1">
                      {c.requestTypes.map((rt: any) => <span key={rt.code} className="px-1.5 py-0.5 text-xs bg-gray-100 text-gray-600 rounded">{rt.name}</span>)}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="px-2 py-1 text-xs font-medium rounded-full border whitespace-nowrap"
                      style={{ backgroundColor: c.status.color + '20', color: c.status.color, borderColor: c.status.color + '40' }}>
                      {c.status.name}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-gray-500 text-xs whitespace-nowrap">{formatDate(c.updatedAt)}</td>
                  <td className="px-3 py-2.5">
                    <Link href={`/cases/${c.id}`} className="text-brand-500 hover:text-brand-600 text-xs font-medium">View</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between bg-gray-50">
            <span className="text-sm text-gray-500">Showing {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}</span>
            <div className="flex gap-1">
              <button disabled={pagination.page <= 1} onClick={() => fetchCases(pagination.page - 1)} className="btn-secondary text-xs px-3 py-1">Prev</button>
              <button disabled={pagination.page >= pagination.totalPages} onClick={() => fetchCases(pagination.page + 1)} className="btn-secondary text-xs px-3 py-1">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
