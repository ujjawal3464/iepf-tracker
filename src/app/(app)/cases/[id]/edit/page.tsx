'use client';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import CaseForm from '@/components/CaseForm';

export default function EditCasePage() {
  const params = useParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/cases/${params.id}`).then(r => r.json()).then(d => { setData(d); setLoading(false); });
  }, [params.id]);

  if (loading) return <div className="text-gray-500">Loading...</div>;
  if (!data) return <div className="text-red-500">Case not found</div>;

  return (
    <div className="max-w-4xl">
      <h1 className="page-title mb-1">Edit Case: {data.caseNo}</h1>
      <p className="text-sm text-gray-500 mb-6">S.No. {data.serialNo}</p>
      <CaseForm mode="edit" caseId={data.id} initialData={data} />
    </div>
  );
}
