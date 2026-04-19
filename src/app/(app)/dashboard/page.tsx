'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { formatDate } from '@/lib/utils';

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dashboard').then(r => r.json()).then(setData).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-gray-500">Loading dashboard...</div>;
  if (!data) return <div className="text-red-500">Failed to load dashboard</div>;

  const summaryCards = [
    { label: 'Total Cases', value: data.totalCases, color: 'bg-blue-500', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
    { label: 'Open Cases', value: data.openCount, color: 'bg-amber-500', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
    { label: 'Shares Released by IEPF', value: data.closedCount, color: 'bg-emerald-500', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
    { label: 'This Week', value: data.thisWeekCount, color: 'bg-violet-500', icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' },
    { label: 'This Month', value: data.thisMonthCount, color: 'bg-rose-500', icon: 'M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="page-title">Dashboard</h1>
        <Link href="/cases/new" className="btn-primary">+ New Case</Link>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {summaryCards.map(card => (
          <div key={card.label} className="card p-4">
            <div className="flex items-center gap-3">
              <div className={`${card.color} p-2 rounded-lg`}>
                <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={card.icon} /></svg>
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{card.value}</p>
                <p className="text-xs text-gray-500">{card.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Status Breakdown & Request Type Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="section-title">Cases by Status</h2>
          <div className="space-y-3">
            {data.statusBreakdown.map((s: any) => (
              <div key={s.code} className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }}></div>
                <span className="text-sm text-gray-700 flex-1">{s.name}</span>
                <span className="text-sm font-semibold text-gray-900">{s.count}</span>
                <div className="w-24 bg-gray-100 rounded-full h-2">
                  <div className="h-2 rounded-full" style={{ backgroundColor: s.color, width: `${data.totalCases ? (s.count / data.totalCases * 100) : 0}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-5">
          <h2 className="section-title">Cases by Request Type</h2>
          <div className="space-y-3">
            {data.requestTypeBreakdown.map((rt: any) => {
              const colors = ['#3B82F6','#F59E0B','#10B981','#EF4444','#8B5CF6','#6B7280'];
              const idx = data.requestTypeBreakdown.indexOf(rt);
              return (
                <div key={rt.code} className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: colors[idx % colors.length] }}></div>
                  <span className="text-sm text-gray-700 flex-1">{rt.name}</span>
                  <span className="text-sm font-semibold text-gray-900">{rt.count}</span>
                  <div className="w-24 bg-gray-100 rounded-full h-2">
                    <div className="h-2 rounded-full" style={{ backgroundColor: colors[idx % colors.length], width: `${data.totalCases ? (rt.count / data.totalCases * 100) : 0}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Cases */}
      <div className="card">
        <div className="p-5 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-800">Recent Cases</h2>
          <Link href="/cases" className="text-sm text-brand-500 hover:text-brand-600 font-medium">View All →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Case No.</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Date</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Shareholder</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Claimant</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Folio</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Request Type</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.recentCases.map((c: any) => (
                <tr key={c.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => window.location.href = `/cases/${c.id}`}>
                  <td className="px-4 py-3 font-medium text-brand-500">{c.caseNo}</td>
                  <td className="px-4 py-3 text-gray-600">{formatDate(c.dateOfReceipt)}</td>
                  <td className="px-4 py-3 text-gray-900">{c.shareholderName}</td>
                  <td className="px-4 py-3 text-gray-600">{c.claimantName}</td>
                  <td className="px-4 py-3 text-gray-600">{c.folioNo}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {c.requestTypes.map((rt: string) => (
                        <span key={rt} className="px-2 py-0.5 text-xs bg-gray-100 text-gray-700 rounded">{rt}</span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 text-xs font-medium rounded-full border" style={{ backgroundColor: c.status.color + '20', color: c.status.color, borderColor: c.status.color + '40' }}>
                      {c.status.name}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
