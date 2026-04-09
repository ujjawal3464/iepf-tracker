'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface CaseFormProps {
  initialData?: any;
  caseId?: string;
  mode: 'create' | 'edit';
}

export default function CaseForm({ initialData, caseId, mode }: CaseFormProps) {
  const router = useRouter();
  const [requestTypes, setRequestTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [duplicateWarning, setDuplicateWarning] = useState<string[] | null>(null);
  const [overrideReason, setOverrideReason] = useState('');

  const [form, setForm] = useState({
    shareholderFirstName: '', shareholderMiddleName: '', shareholderLastName: '',
    joint1FirstName: '', joint1MiddleName: '', joint1LastName: '',
    joint2FirstName: '', joint2MiddleName: '', joint2LastName: '',
    folioNo: '', numberOfShares: '',
    dateOfReceipt: new Date().toISOString().split('T')[0],
    claimantName: '', claimantEmail: '', claimantMobile: '', claimantAddress: '',
    srnFormIepf5: '',
    requestTypeIds: [] as string[],
  });

  useEffect(() => {
    fetch('/api/masters/request-types').then(r => r.json()).then(setRequestTypes);
  }, []);

  useEffect(() => {
    if (initialData) {
      setForm({
        shareholderFirstName: initialData.shareholderFirstName || '',
        shareholderMiddleName: initialData.shareholderMiddleName || '',
        shareholderLastName: initialData.shareholderLastName || '',
        joint1FirstName: initialData.joint1FirstName || '',
        joint1MiddleName: initialData.joint1MiddleName || '',
        joint1LastName: initialData.joint1LastName || '',
        joint2FirstName: initialData.joint2FirstName || '',
        joint2MiddleName: initialData.joint2MiddleName || '',
        joint2LastName: initialData.joint2LastName || '',
        folioNo: initialData.folioNo || '',
        numberOfShares: initialData.numberOfShares?.toString() || '',
        dateOfReceipt: initialData.dateOfReceipt ? new Date(initialData.dateOfReceipt).toISOString().split('T')[0] : '',
        claimantName: initialData.claimantName || '',
        claimantEmail: initialData.claimantEmail || '',
        claimantMobile: initialData.claimantMobile || '',
        claimantAddress: initialData.claimantAddress || '',
        srnFormIepf5: initialData.srnFormIepf5 || '',
        requestTypeIds: initialData.requestTypes?.map((rt: any) => rt.id) || [],
      });
    }
  }, [initialData]);

  const handleChange = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setErrors(prev => { const n = { ...prev }; delete n[field]; return n; });
  };

  const toggleRequestType = (id: string) => {
    setForm(prev => ({
      ...prev,
      requestTypeIds: prev.requestTypeIds.includes(id)
        ? prev.requestTypeIds.filter(r => r !== id)
        : [...prev.requestTypeIds, id],
    }));
    setErrors(prev => { const n = { ...prev }; delete n.requestTypeIds; return n; });
  };

  const handleSubmit = async (e: React.FormEvent, overrideDuplicate = false) => {
    e.preventDefault();
    setErrors({});
    setLoading(true);

    const payload = {
      ...form,
      numberOfShares: parseInt(form.numberOfShares) || 0,
      duplicateOverride: overrideDuplicate,
      duplicateOverrideReason: overrideDuplicate ? overrideReason : undefined,
    };

    try {
      const url = mode === 'create' ? '/api/cases' : `/api/cases/${caseId}`;
      const method = mode === 'create' ? 'POST' : 'PUT';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await res.json();

      if (res.status === 409 && data.requireOverride) {
        setDuplicateWarning(data.duplicates);
        setLoading(false);
        return;
      }

      if (!res.ok) {
        if (data.details) setErrors(data.details);
        else setErrors({ _form: [data.error || 'Failed to save. Please check your inputs and try again.'] });
        setLoading(false);
        return;
      }

      router.push(mode === 'create' ? `/cases/${data.id}` : `/cases/${caseId}`);
    } catch { alert('Network error'); } finally { setLoading(false); }
  };

  const inp = (field: string) => ({
    value: (form as any)[field] || '',
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => handleChange(field, e.target.value),
    className: `input-field ${errors[field] ? 'border-red-400 focus:border-red-500 focus:ring-red-500' : ''}`,
  });

  return (
    <form onSubmit={e => handleSubmit(e, false)} className="space-y-6">
      {/* Form-level error */}
      {errors._form && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
          {errors._form[0]}
        </div>
      )}

      {/* Duplicate Warning */}
      {duplicateWarning && (
        <div className="bg-amber-50 border border-amber-300 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-amber-800 mb-2">Duplicate Warning</h3>
          <ul className="text-sm text-amber-700 list-disc pl-5 mb-3">
            {duplicateWarning.map((d, i) => <li key={i}>{d}</li>)}
          </ul>
          <div className="space-y-2">
            <label className="label-field">Override Reason (required to proceed)</label>
            <textarea value={overrideReason} onChange={e => setOverrideReason(e.target.value)}
              className="input-field" rows={2} placeholder="Explain why this is not a duplicate..." />
            <div className="flex gap-2">
              <button type="button" onClick={e => handleSubmit(e as any, true)} disabled={!overrideReason.trim() || loading}
                className="btn-primary text-sm">Override & Save</button>
              <button type="button" onClick={() => setDuplicateWarning(null)} className="btn-secondary text-sm">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* A. Shareholder Details */}
      <div className="card p-5">
        <h2 className="section-title">A. Shareholder Details</h2>
        <div className="space-y-4">
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Primary Shareholder</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="label-field">First Name <span className="text-red-500 ml-0.5">*</span></label>
              <input type="text" {...inp('shareholderFirstName')} maxLength={30} />
              {errors.shareholderFirstName && <p className="text-xs text-red-500 mt-1">{errors.shareholderFirstName[0]}</p>}
            </div>
            <div>
              <label className="label-field">Middle Name</label>
              <input type="text" {...inp('shareholderMiddleName')} maxLength={30} />
            </div>
            <div>
              <label className="label-field">Last Name <span className="text-red-500 ml-0.5">*</span></label>
              <input type="text" {...inp('shareholderLastName')} maxLength={30} />
              {errors.shareholderLastName && <p className="text-xs text-red-500 mt-1">{errors.shareholderLastName[0]}</p>}
            </div>
          </div>
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wider pt-2">Joint Shareholder – I (Optional)</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="label-field">First Name</label>
              <input type="text" {...inp('joint1FirstName')} maxLength={30} />
            </div>
            <div>
              <label className="label-field">Middle Name</label>
              <input type="text" {...inp('joint1MiddleName')} maxLength={30} />
            </div>
            <div>
              <label className="label-field">Last Name</label>
              <input type="text" {...inp('joint1LastName')} maxLength={30} />
            </div>
          </div>
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wider pt-2">Joint Shareholder – II (Optional)</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="label-field">First Name</label>
              <input type="text" {...inp('joint2FirstName')} maxLength={30} />
            </div>
            <div>
              <label className="label-field">Middle Name</label>
              <input type="text" {...inp('joint2MiddleName')} maxLength={30} />
            </div>
            <div>
              <label className="label-field">Last Name</label>
              <input type="text" {...inp('joint2LastName')} maxLength={30} />
            </div>
          </div>
        </div>
      </div>

      {/* B. Account / Folio Details */}
      <div className="card p-5">
        <h2 className="section-title">B. Account / Folio Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="label-field">Folio No. / Demat Account No. <span className="text-red-500 ml-0.5">*</span></label>
            <input type="text" {...inp('folioNo')} maxLength={20} />
            {errors.folioNo && <p className="text-xs text-red-500 mt-1">{errors.folioNo[0]}</p>}
          </div>
          <div>
            <label className="label-field">Number of Shares <span className="text-red-500 ml-0.5">*</span></label>
            <input type="number" {...inp('numberOfShares')} />
            {errors.numberOfShares && <p className="text-xs text-red-500 mt-1">{errors.numberOfShares[0]}</p>}
          </div>
          <div>
            <label className="label-field">Date of Receipt of Request <span className="text-red-500 ml-0.5">*</span></label>
            <input type="date" {...inp('dateOfReceipt')} />
            {errors.dateOfReceipt && <p className="text-xs text-red-500 mt-1">{errors.dateOfReceipt[0]}</p>}
          </div>
        </div>
      </div>

      {/* C. Claimant Details */}
      <div className="card p-5">
        <h2 className="section-title">C. Claimant Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="label-field">Claimant Name <span className="text-red-500 ml-0.5">*</span></label>
            <input type="text" {...inp('claimantName')} maxLength={100} />
            {errors.claimantName && <p className="text-xs text-red-500 mt-1">{errors.claimantName[0]}</p>}
          </div>
          <div>
            <label className="label-field">Email</label>
            <input type="email" {...inp('claimantEmail')} />
            {errors.claimantEmail && <p className="text-xs text-red-500 mt-1">{errors.claimantEmail[0]}</p>}
          </div>
          <div>
            <label className="label-field">Mobile No.</label>
            <input type="text" {...inp('claimantMobile')} maxLength={15} placeholder="10-digit mobile" />
            {errors.claimantMobile && <p className="text-xs text-red-500 mt-1">{errors.claimantMobile[0]}</p>}
          </div>
          <div className="md:col-span-2">
            <label className="label-field">Address</label>
            <textarea value={form.claimantAddress} onChange={e => handleChange('claimantAddress', e.target.value)}
              className={`input-field ${errors.claimantAddress ? 'border-red-400' : ''}`} rows={2} maxLength={250} />
            {errors.claimantAddress && <p className="text-xs text-red-500 mt-1">{errors.claimantAddress[0]}</p>}
          </div>
        </div>
      </div>

      {/* D. Request Details */}
      <div className="card p-5">
        <h2 className="section-title">D. Request Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="label-field">SRN of Form IEPF 5</label>
            <input type="text" {...inp('srnFormIepf5')} maxLength={50} />
          </div>
          <div>
            <label className="label-field">Request Type(s) <span className="text-red-500">*</span></label>
            <div className="flex flex-wrap gap-2 mt-1">
              {requestTypes.map((rt: any) => (
                <button key={rt.id} type="button" onClick={() => toggleRequestType(rt.id)}
                  className={`px-3 py-1.5 text-sm rounded-md border transition-colors ${
                    form.requestTypeIds.includes(rt.id)
                      ? 'bg-brand-500 text-white border-brand-500'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-brand-400'
                  }`}>
                  {rt.displayName}
                </button>
              ))}
            </div>
            {errors.requestTypeIds && <p className="text-xs text-red-500 mt-1">{errors.requestTypeIds[0]}</p>}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 pt-2">
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Saving...' : mode === 'create' ? 'Create Case' : 'Update Case'}
        </button>
        <button type="button" onClick={() => router.back()} className="btn-secondary">Cancel</button>
      </div>
    </form>
  );
}
