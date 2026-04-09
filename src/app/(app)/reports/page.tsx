'use client';
import { useState, useEffect } from 'react';
import { formatDate } from '@/lib/utils';

export default function ReportsPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [statuses, setStatuses] = useState<any[]>([]);
  const [requestTypes, setRequestTypes] = useState<any[]>([]);
  const [filters, setFilters] = useState({ status: '', requestType: '', dateFrom: '', dateTo: '', search: '' });

  useEffect(() => {
    fetch('/api/masters/statuses').then(r => r.json()).then(setStatuses);
    fetch('/api/masters/request-types').then(r => r.json()).then(setRequestTypes);
  }, []);

  const generateReport = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.requestType) params.set('requestType', filters.requestType);
    if (filters.dateFrom) params.set('dateFrom', filters.dateFrom);
    if (filters.dateTo) params.set('dateTo', filters.dateTo);
    if (filters.search) params.set('search', filters.search);
    const res = await fetch(`/api/cases/export?${params}`);
    const data = await res.json();
    setRows(data.rows || []);
    setLoading(false);
  };

  const exportCSV = () => {
    if (!rows.length) return;
    const headers = Object.keys(rows[0]);
    const csv = [headers.join(','), ...rows.map(r => headers.map(h => `"${(r[h] ?? '').toString().replace(/"/g,'""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `iepf-report-${new Date().toISOString().split('T')[0]}.csv`; a.click();
  };

  return (
    <div className="space-y-6">
      <h1 className="page-title">Reports</h1>

      <div className="card p-5 no-print">
        <h2 className="section-title">Report Filters</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <div>
            <label className="label-field">Status</label>
            <select value={filters.status} onChange={e => setFilters(p => ({...p, status: e.target.value}))} className="input-field">
              <option value="">All</option>
              {statuses.map((s:any) => <option key={s.code} value={s.code}>{s.displayName}</option>)}
            </select>
          </div>
          <div>
            <label className="label-field">Request Type</label>
            <select value={filters.requestType} onChange={e => setFilters(p => ({...p, requestType: e.target.value}))} className="input-field">
              <option value="">All</option>
              {requestTypes.map((rt:any) => <option key={rt.code} value={rt.code}>{rt.displayName}</option>)}
            </select>
          </div>
          <div>
            <label className="label-field">From Date</label>
            <input type="date" value={filters.dateFrom} onChange={e => setFilters(p => ({...p, dateFrom: e.target.value}))} className="input-field" />
          </div>
          <div>
            <label className="label-field">To Date</label>
            <input type="date" value={filters.dateTo} onChange={e => setFilters(p => ({...p, dateTo: e.target.value}))} className="input-field" />
          </div>
          <div>
            <label className="label-field">Search (SRN/Folio)</label>
            <input type="text" value={filters.search} onChange={e => setFilters(p => ({...p, search: e.target.value}))} className="input-field" placeholder="SRN or Folio..." />
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          <button onClick={generateReport} disabled={loading} className="btn-primary text-sm">{loading ? 'Generating...' : 'Generate Report'}</button>
          {rows.length > 0 && <>
            <button onClick={exportCSV} className="btn-secondary text-sm">Export CSV</button>
            <button onClick={() => window.print()} className="btn-secondary text-sm">Print</button>
          </>}
        </div>
      </div>

      {rows.length > 0 && (
        <div className="card">
          <div className="p-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-800">IEPF Case Report — {rows.length} record(s)</h2>
            <p className="text-xs text-gray-400">Generated on {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 w-12">S.No.</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">Date</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">SRN</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">Folio/Demat</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">Shareholder</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">Claimant</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">Shares</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">Request Type</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((r: any) => (
                  <tr key={r['S.No.']} className="hover:bg-gray-50">
                    <td className="px-3 py-2 text-gray-500">{r['S.No.']}</td>
                    <td className="px-3 py-2 text-gray-600">{r['Date']}</td>
                    <td className="px-3 py-2 text-gray-600 font-mono text-xs">{r['SRN'] || '-'}</td>
                    <td className="px-3 py-2 text-gray-600 font-mono text-xs">{r['Folio/Demat No.']}</td>
                    <td className="px-3 py-2 text-gray-900">{r['Shareholder Name']}</td>
                    <td className="px-3 py-2 text-gray-600">{r['Claimant Name']}</td>
                    <td className="px-3 py-2 text-gray-600 text-right">{r['No. of Shares']}</td>
                    <td className="px-3 py-2 text-gray-600">{r['Request Type']}</td>
                    <td className="px-3 py-2 text-gray-700 font-medium">{r['Status']}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
