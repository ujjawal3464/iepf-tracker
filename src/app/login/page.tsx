'use client';
import { LOGO_SRC } from '@/components/Logo';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

// Public demo accounts (sample data only). One click signs in as that role.
const DEMO_ROLES = [
  { key: 'admin', label: 'Admin', hint: 'Everything, incl. users and audit log', email: 'admin@company.com', password: 'Admin@123' },
  { key: 'maker', label: 'Maker', hint: 'Creates and edits cases', email: 'maker@company.com', password: 'Maker@123' },
  { key: 'checker', label: 'Checker', hint: 'Reviews and changes status', email: 'checker@company.com', password: 'Checker@123' },
  { key: 'viewer', label: 'Viewer', hint: 'Read-only', email: 'viewer@company.com', password: 'Viewer@123' },
];

export default function LoginPage() {
  const [email, setEmail] = useState(DEMO_ROLES[0].email);
  const [password, setPassword] = useState(DEMO_ROLES[0].password);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState<string | null>(null);
  const router = useRouter();

  const signIn = async (em: string, pw: string, who: string) => {
    setError('');
    setLoading(who);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: em, password: pw }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Login failed'); return; }
      localStorage.setItem('user', JSON.stringify(data.user));
      router.push('/dashboard');
    } catch { setError('Network error'); } finally { setLoading(null); }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    signIn(email, password, 'form');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 px-4">
      <div className="w-full max-w-md">
        <div className="card p-8">
          <div className="text-center mb-6">
            <img src={LOGO_SRC} alt="IEPF Tracker" className="h-12 object-contain mb-4 mx-auto" />
            <h1 className="text-2xl font-bold text-gray-900">IEPF Tracker</h1>
            <p className="text-sm text-gray-500 mt-1">Internal Case Management System</p>
            <p className="text-xs text-amber-700 bg-amber-50 inline-block px-2 py-0.5 rounded mt-3">Public demo with sample data. Resets on every restart.</p>
          </div>

          <div className="mb-6">
            <p className="text-sm font-semibold text-gray-800 mb-1">Explore the demo in one click</p>
            <p className="text-xs text-gray-500 mb-3">Each role sees a different version of the app.</p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ROLES.map((r, i) => (
                <button
                  key={r.key}
                  type="button"
                  disabled={loading !== null}
                  onClick={() => signIn(r.email, r.password, r.key)}
                  className={`text-left rounded-md border px-3 py-2 transition-colors disabled:opacity-60 ${i === 0 ? 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700' : 'border-gray-300 bg-white text-gray-800 hover:border-blue-500 hover:bg-blue-50'}`}
                >
                  <span className="block text-sm font-semibold">{loading === r.key ? 'Signing in...' : `Explore as ${r.label}`}</span>
                  <span className={`block text-xs ${i === 0 ? 'text-blue-100' : 'text-gray-500'}`}>{r.hint}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 mb-5">
            <div className="h-px bg-gray-200 flex-1" />
            <span className="text-xs text-gray-400">or sign in manually</span>
            <div className="h-px bg-gray-200 flex-1" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">{error}</div>}
            <div>
              <label className="label-field">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="input-field" required />
            </div>
            <div>
              <label className="label-field">Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="input-field" required />
            </div>
            <button type="submit" disabled={loading !== null} className="btn-primary w-full py-2.5">
              {loading === 'form' ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
