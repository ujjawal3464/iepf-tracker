'use client';
import { useState, useEffect } from 'react';

export default function SettingsPage() {
  const [requestTypes, setRequestTypes] = useState<any[]>([]);
  const [statuses, setStatuses] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/masters/request-types').then(r => r.json()).then(setRequestTypes);
    fetch('/api/masters/statuses').then(r => r.json()).then(setStatuses);
  }, []);

  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="page-title">Settings & Masters</h1>

      <div className="card p-5">
        <h2 className="section-title">Master Request Types</h2>
        <div className="space-y-2">
          {requestTypes.map((rt: any) => (
            <div key={rt.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-md">
              <span className="text-sm font-medium text-gray-900 flex-1">{rt.displayName}</span>
              <span className="text-xs text-gray-500 font-mono">{rt.code}</span>
              <span className={`px-2 py-0.5 text-xs rounded ${rt.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                {rt.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-3">Request types are configurable by admin. Add/edit functionality coming in a future update.</p>
      </div>

      <div className="card p-5">
        <h2 className="section-title">Master Statuses</h2>
        <div className="space-y-2">
          {statuses.map((s: any) => (
            <div key={s.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-md">
              <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }}></div>
              <span className="text-sm font-medium text-gray-900 flex-1">{s.displayName}</span>
              <span className="text-xs text-gray-500 font-mono">{s.code}</span>
              {s.isFinal && <span className="px-2 py-0.5 text-xs bg-gray-200 text-gray-600 rounded">Final</span>}
            </div>
          ))}
        </div>
      </div>

      <div className="card p-5">
        <h2 className="section-title">Application Configuration</h2>
        <div className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-2 py-2 border-b border-gray-100">
            <span className="text-gray-500">Address Max Length</span><span className="text-gray-900 font-medium">250 characters</span>
          </div>
          <div className="grid grid-cols-2 gap-2 py-2 border-b border-gray-100">
            <span className="text-gray-500">Mobile Number Length</span><span className="text-gray-900 font-medium">10 digits (India)</span>
          </div>
          <div className="grid grid-cols-2 gap-2 py-2 border-b border-gray-100">
            <span className="text-gray-500">Max File Upload Size</span><span className="text-gray-900 font-medium">10 MB</span>
          </div>
          <div className="grid grid-cols-2 gap-2 py-2 border-b border-gray-100">
            <span className="text-gray-500">Allowed File Types</span><span className="text-gray-900 font-medium">PDF, DOC, DOCX, JPG, PNG, XLSX</span>
          </div>
        </div>
      </div>
    </div>
  );
}
