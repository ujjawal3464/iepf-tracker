'use client';
import CaseForm from '@/components/CaseForm';

export default function NewCasePage() {
  return (
    <div className="max-w-4xl">
      <h1 className="page-title mb-6">Create New IEPF Case</h1>
      <CaseForm mode="create" />
    </div>
  );
}
