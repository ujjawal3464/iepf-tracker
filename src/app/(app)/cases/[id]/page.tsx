'use client';
import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { formatDate, formatDateTime, getStatusBadgeClass } from '@/lib/utils';

const DOC_CATEGORIES = [
  { value: 'IEPF_FORM_5', label: 'Form IEPF 5' },
  { value: 'EVR', label: 'EVR (E-Verification Report)' },
  { value: 'CHALLAN_EVR', label: 'Challan EVR' },
  { value: 'INDEMNITY_BOND', label: 'Indemnity Bond' },
  { value: 'AFFIDAVIT', label: 'Affidavit' },
  { value: 'ID_PROOF', label: 'ID Proof (Aadhaar / PAN / Passport)' },
  { value: 'ADDRESS_PROOF', label: 'Address Proof' },
  { value: 'DEATH_CERTIFICATE', label: 'Death Certificate' },
  { value: 'SUCCESSION_CERT', label: 'Succession Certificate / Legal Heir' },
  { value: 'SHARE_CERTIFICATE', label: 'Share Certificate (Original / Duplicate)' },
  { value: 'NOC_LETTER', label: 'NOC / No Objection Letter' },
  { value: 'BOARD_RESOLUTION', label: 'Board Resolution' },
  { value: 'COMMUNICATION', label: 'Communication Copy' },
  { value: 'INTERNAL_NOTE', label: 'Internal Note' },
  { value: 'GENERAL', label: 'Other / General' },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function getFileIcon(mimeType: string): string {
  if (mimeType.includes('pdf')) return '📄';
  if (mimeType.includes('image')) return '🖼️';
  if (mimeType.includes('word') || mimeType.includes('document')) return '📝';
  if (mimeType.includes('sheet') || mimeType.includes('excel')) return '📊';
  return '📎';
}

export default function CaseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [statuses, setStatuses] = useState<any[]>([]);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [newStatusId, setNewStatusId] = useState('');
  const [statusRemarks, setStatusRemarks] = useState('');
  const [remarkText, setRemarkText] = useState('');
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'history' | 'remarks' | 'attachments'>('details');

  // Upload state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadCategory, setUploadCategory] = useState('GENERAL');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
const [showDeleteCase, setShowDeleteCase] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchCase = () => {
    fetch(`/api/cases/${params.id}`).then(r => r.json()).then(d => { setData(d); setLoading(false); });
  };

  useEffect(() => {
    fetchCase();
    fetch('/api/masters/statuses').then(r => r.json()).then(setStatuses);
  }, [params.id]);

  const handleStatusChange = async () => {
    if (!newStatusId || !statusRemarks.trim()) return alert('Status and remarks are required');
    setSaving(true);
    await fetch(`/api/cases/${params.id}/status`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newStatusId, remarks: statusRemarks }),
    });
    setShowStatusModal(false); setNewStatusId(''); setStatusRemarks('');
    setSaving(false); fetchCase();
  };

  const handleAddRemark = async () => {
    if (!remarkText.trim()) return;
    setSaving(true);
    await fetch(`/api/cases/${params.id}/remarks`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ remark: remarkText }),
    });
    setRemarkText(''); setSaving(false); fetchCase();
  };

  // ─── UPLOAD HANDLER ─────────────────────────────────────
  const handleUpload = async () => {
    if (!uploadFile) return;
    setUploading(true);
    setUploadError('');

    const formData = new FormData();
    formData.append('file', uploadFile);
    formData.append('category', uploadCategory);

    try {
      const res = await fetch(`/api/cases/${params.id}/attachments`, {
        method: 'POST',
        body: formData,
      });
      const result = await res.json();

      if (!res.ok) {
        setUploadError(result.error || 'Upload failed');
        setUploading(false);
        return;
      }

      // Success — close modal, refresh
      setShowUploadModal(false);
      setUploadFile(null);
      setUploadCategory('GENERAL');
      if (fileInputRef.current) fileInputRef.current.value = '';
      fetchCase();
    } catch {
      setUploadError('Network error during upload');
    } finally {
      setUploading(false);
    }
  };

  // ─── DOWNLOAD HANDLER ───────────────────────────────────
  const handleDownload = async (attachmentId: string, originalName: string) => {
    const res = await fetch(`/api/cases/${params.id}/attachments/download?attachmentId=${attachmentId}`);
    if (!res.ok) { alert('Download failed'); return; }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = originalName; a.click();
    URL.revokeObjectURL(url);
  };

  // ─── DELETE HANDLER ─────────────────────────────────────
  const handleDeleteAttachment = async (attachmentId: string) => {
    const res = await fetch(`/api/cases/${params.id}/attachments?attachmentId=${attachmentId}`, { method: 'DELETE' });
    if (res.ok) { setDeleteConfirm(null); fetchCase(); }
    else { alert('Delete failed'); }
  };

  const handleExportSingle = () => {
    if (!data) return;
    const lines = [
      `Case No.: ${data.caseNo}`,
      `SRN: ${data.srnFormIepf5 || '-'}`,
      `Folio: ${data.folioNo}`,
      `Shareholder: ${[data.shareholderFirstName, data.shareholderMiddleName, data.shareholderLastName].filter(Boolean).join(' ')}`,
      `Claimant: ${data.claimantName}`,
      `Shares: ${data.numberOfShares}`,
      `Date of Receipt: ${formatDate(data.dateOfReceipt)}`,
      `Status: ${data.status.name}`,
      `Request Types: ${data.requestTypes.map((r:any) => r.name).join(', ')}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `${data.caseNo}.txt`; a.click();
  };

  if (loading) return <div className="text-gray-500">Loading...</div>;
  if (!data) return <div className="text-red-500">Case not found</div>;

  const DetailRow = ({ label, value }: { label: string; value: any }) => (
    <div className="grid grid-cols-3 gap-2 py-2 border-b border-gray-100">
      <dt className="text-sm text-gray-500">{label}</dt>
      <dd className="text-sm text-gray-900 col-span-2 font-medium">{value || '—'}</dd>
    </div>
  );

  const shareholderName = [data.shareholderFirstName, data.shareholderMiddleName, data.shareholderLastName].filter(Boolean).join(' ');
  const joint1 = [data.joint1FirstName, data.joint1MiddleName, data.joint1LastName].filter(Boolean).join(' ');
  const joint2 = [data.joint2FirstName, data.joint2MiddleName, data.joint2LastName].filter(Boolean).join(' ');

  return (
    <div className="max-w-5xl space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="page-title">{data.caseNo}</h1>
            <span className="px-3 py-1 text-sm font-medium rounded-full border"
              style={{ backgroundColor: data.status.color + '20', color: data.status.color, borderColor: data.status.color + '40' }}>
              {data.status.name}
            </span>
          </div>
          <p className="text-sm text-gray-500">S.No. {data.serialNo} · Created by {data.createdBy} on {formatDateTime(data.createdAt)}</p>
        </div>
        <div className="flex gap-2 no-print">
          <button onClick={() => setShowStatusModal(true)} className="btn-primary text-sm">Change Status</button>
          <Link href={`/cases/${params.id}/edit`} className="btn-secondary text-sm">Edit</Link>
          <button onClick={() => window.print()} className="btn-secondary text-sm">Print</button>
          <button onClick={handleExportSingle} className="btn-secondary text-sm">Export</button>
<button onClick={() => setShowDeleteCase(true)} className="btn-danger text-sm">Delete</button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 no-print">
        <div className="flex gap-6">
          {(['details', 'history', 'remarks', 'attachments'] as const).map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`py-2 text-sm font-medium border-b-2 transition-colors capitalize ${
                activeTab === tab ? 'border-brand-500 text-brand-600' : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}>
              {tab} {tab === 'history' && `(${data.statusHistory.length})`}{tab === 'remarks' && `(${data.remarks.length})`}{tab === 'attachments' && `(${data.attachments.length})`}
            </button>
          ))}
        </div>
      </div>

      {/* Details Tab */}
      {activeTab === 'details' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-5">
            <h3 className="section-title">Shareholder Details</h3>
            <dl>
              <DetailRow label="Shareholder Name" value={shareholderName} />
              {joint1 && <DetailRow label="Joint Shareholder I" value={joint1} />}
              {joint2 && <DetailRow label="Joint Shareholder II" value={joint2} />}
            </dl>
          </div>
          <div className="card p-5">
            <h3 className="section-title">Account / Folio Details</h3>
            <dl>
              <DetailRow label="Folio / Demat No." value={data.folioNo} />
              <DetailRow label="Number of Shares" value={data.numberOfShares?.toLocaleString()} />
              <DetailRow label="Date of Receipt" value={formatDate(data.dateOfReceipt)} />
            </dl>
          </div>
          <div className="card p-5">
            <h3 className="section-title">Claimant Details</h3>
            <dl>
              <DetailRow label="Claimant Name" value={data.claimantName} />
              <DetailRow label="Email" value={data.claimantEmail} />
              <DetailRow label="Mobile" value={data.claimantMobile} />
              <DetailRow label="Address" value={data.claimantAddress} />
            </dl>
          </div>
          <div className="card p-5">
            <h3 className="section-title">Request Details</h3>
            <dl>
              <DetailRow label="SRN (IEPF 5)" value={data.srnFormIepf5} />
              <DetailRow label="Request Type(s)" value={
                <div className="flex flex-wrap gap-1">
                  {data.requestTypes.map((rt: any) => <span key={rt.code} className="px-2 py-0.5 text-xs bg-gray-100 text-gray-700 rounded">{rt.name}</span>)}
                </div>
              } />
              <DetailRow label="Status" value={data.status.name} />
              {data.assignedTo && <DetailRow label="Assigned To" value={data.assignedTo} />}
            </dl>
          </div>
        </div>
      )}

      {/* History Tab */}
      {activeTab === 'history' && (
        <div className="card">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-gray-500">Date & Time</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500">Status</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500">Changed By</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.statusHistory.map((sh: any) => (
                  <tr key={sh.id}>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{formatDateTime(sh.changedAt)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 text-xs font-medium rounded ${getStatusBadgeClass(sh.statusCode)}`}>{sh.status}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{sh.changedBy}</td>
                    <td className="px-4 py-3 text-gray-600">{sh.remarks || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Remarks Tab */}
      {activeTab === 'remarks' && (
        <div className="space-y-4">
          <div className="card p-4 no-print">
            <div className="flex gap-3">
              <input type="text" value={remarkText} onChange={e => setRemarkText(e.target.value)}
                className="input-field flex-1" placeholder="Add a remark..." onKeyDown={e => e.key === 'Enter' && handleAddRemark()} />
              <button onClick={handleAddRemark} disabled={saving || !remarkText.trim()} className="btn-primary text-sm">Add</button>
            </div>
          </div>
          <div className="card divide-y divide-gray-100">
            {data.remarks.length === 0 ? (
              <p className="px-4 py-6 text-center text-gray-400 text-sm">No remarks yet</p>
            ) : data.remarks.map((r: any) => (
              <div key={r.id} className="px-4 py-3">
                <p className="text-sm text-gray-900">{r.remark}</p>
                <p className="text-xs text-gray-400 mt-1">{r.user} · {formatDateTime(r.createdAt)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ══════════════ ATTACHMENTS TAB ══════════════ */}
      {activeTab === 'attachments' && (
        <div className="space-y-4">
          {/* Upload button */}
          <div className="flex justify-between items-center no-print">
            <p className="text-sm text-gray-500">{data.attachments.length} document(s) attached</p>
            <button onClick={() => setShowUploadModal(true)} className="btn-primary text-sm">
              <svg className="w-4 h-4 mr-1.5 inline" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
              Upload Document
            </button>
          </div>

          {/* Attachments list */}
          {data.attachments.length === 0 ? (
            <div className="card p-8 text-center">
              <svg className="w-12 h-12 text-gray-300 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              <p className="text-gray-400 text-sm mb-1">No documents uploaded yet</p>
              <p className="text-gray-400 text-xs">Upload Form IEPF 5, EVR, Challan, ID proofs, and other supporting documents.</p>
            </div>
          ) : (
            <div className="card overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-gray-500 w-8"></th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500">Document Name</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500">Category</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500">Size</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500">Uploaded By</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500">Date</th>
                    <th className="px-4 py-3 text-right font-medium text-gray-500 no-print">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.attachments.map((a: any) => {
                    const catLabel = DOC_CATEGORIES.find(c => c.value === a.category)?.label || a.category;
                    return (
                      <tr key={a.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-lg">{getFileIcon(a.mimeType)}</td>
                        <td className="px-4 py-3">
                          <button onClick={() => handleDownload(a.id, a.originalName)}
                            className="text-brand-500 hover:text-brand-700 font-medium hover:underline text-left">
                            {a.originalName}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 text-xs bg-slate-100 text-slate-700 rounded font-medium">{catLabel}</span>
                        </td>
                        <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{formatFileSize(a.fileSize)}</td>
                        <td className="px-4 py-3 text-gray-600">{a.uploadedBy}</td>
                        <td className="px-4 py-3 text-gray-500 whitespace-nowrap text-xs">{formatDateTime(a.uploadedAt)}</td>
                        <td className="px-4 py-3 text-right no-print">
                          <div className="flex items-center justify-end gap-2">
                            <button onClick={() => handleDownload(a.id, a.originalName)}
                              className="text-xs text-brand-500 hover:text-brand-700 font-medium">Download</button>
                            {deleteConfirm === a.id ? (
                              <span className="flex items-center gap-1">
                                <button onClick={() => handleDeleteAttachment(a.id)} className="text-xs text-red-600 font-medium">Confirm</button>
                                <button onClick={() => setDeleteConfirm(null)} className="text-xs text-gray-400">Cancel</button>
                              </span>
                            ) : (
                              <button onClick={() => setDeleteConfirm(a.id)} className="text-xs text-red-400 hover:text-red-600">Delete</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ══════════════ UPLOAD MODAL ══════════════ */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 no-print">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">Upload Document</h3>
            <p className="text-sm text-gray-500 mb-5">Attach supporting documents to case {data.caseNo}</p>

            {uploadError && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm mb-4">{uploadError}</div>
            )}

            <div className="space-y-4">
              {/* Category */}
              <div>
                <label className="label-field">Document Category <span className="text-red-500">*</span></label>
                <select value={uploadCategory} onChange={e => setUploadCategory(e.target.value)} className="input-field">
                  {DOC_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>

              {/* File picker */}
              <div>
                <label className="label-field">Select File <span className="text-red-500">*</span></label>
                <input ref={fileInputRef} type="file" onChange={e => { setUploadFile(e.target.files?.[0] || null); setUploadError(''); }}
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.xlsx,.xls"
                  className="block w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border file:border-gray-300 file:text-sm file:font-medium file:bg-white file:text-gray-700 hover:file:bg-gray-50 file:cursor-pointer" />
                <p className="text-xs text-gray-400 mt-1.5">Allowed: PDF, DOC, DOCX, JPG, PNG, XLSX · Max 10 MB</p>
              </div>

              {/* Selected file preview */}
              {uploadFile && (
                <div className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-100 rounded-md">
                  <span className="text-lg">{getFileIcon(uploadFile.type)}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{uploadFile.name}</p>
                    <p className="text-xs text-gray-500">{formatFileSize(uploadFile.size)}</p>
                  </div>
                  <button onClick={() => { setUploadFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                    className="text-gray-400 hover:text-gray-600">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2 justify-end pt-2">
                <button onClick={() => { setShowUploadModal(false); setUploadFile(null); setUploadError(''); setUploadCategory('GENERAL'); }}
                  className="btn-secondary text-sm">Cancel</button>
                <button onClick={handleUpload} disabled={uploading || !uploadFile} className="btn-primary text-sm">
                  {uploading ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                      Uploading...
                    </span>
                  ) : 'Upload Document'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Status Change Modal */}
      {showStatusModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 no-print">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Change Status</h3>
            <p className="text-sm text-gray-500 mb-3">Current status: <strong>{data.status.name}</strong></p>
            <div className="space-y-4">
              <div>
                <label className="label-field">New Status <span className="text-red-500">*</span></label>
                <select value={newStatusId} onChange={e => setNewStatusId(e.target.value)} className="input-field">
                  <option value="">Select status...</option>
                  {statuses.filter(s => s.id !== data.status.id).map((s: any) => (
                    <option key={s.id} value={s.id}>{s.displayName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-field">Remarks <span className="text-red-500">*</span></label>
                <textarea value={statusRemarks} onChange={e => setStatusRemarks(e.target.value)}
                  className="input-field" rows={3} placeholder="Reason for status change..." />
              </div>
              <div className="flex gap-2 justify-end">
                <button onClick={() => setShowStatusModal(false)} className="btn-secondary text-sm">Cancel</button>
                <button onClick={handleStatusChange} disabled={saving} className="btn-primary text-sm">
                  {saving ? 'Saving...' : 'Update Status'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
{/* Delete Case Confirmation */}
      {showDeleteCase && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 no-print">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-semibold text-red-600 mb-2">Delete Case</h3>
            <p className="text-sm text-gray-600 mb-1">Are you sure you want to delete case <strong>{data.caseNo}</strong>?</p>
            <p className="text-sm text-red-500 mb-4">This action cannot be undone. All attachments, remarks, and history will be permanently removed.</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setShowDeleteCase(false)} className="btn-secondary text-sm">Cancel</button>
              <button disabled={deleting} onClick={async () => {
                setDeleting(true);
                const res = await fetch(`/api/cases/${params.id}`, { method: 'DELETE' });
                if (res.ok) { router.push('/cases'); }
                else { const d = await res.json(); alert(d.error || 'Delete failed'); setDeleting(false); }
              }} className="btn-danger text-sm">
                {deleting ? 'Deleting...' : 'Yes, Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
