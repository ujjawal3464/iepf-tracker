'use client';
import { LOGO_SRC } from '@/components/Logo';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Login failed'); return; }
      localStorage.setItem('user', JSON.stringify(data.user));
      router.push('/dashboard');
    } catch { setError('Network error'); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200">
      <div className="w-full max-w-md">
        <div className="card p-8">
          <div className="text-center mb-8">
           <img src={LOGO_SRC} alt="IEPF Tracker" className="h-12 object-contain mb-4 mx-auto" />
            <h1 className="text-2xl font-bold text-gray-900">IEPF Tracker</h1>
            <p className="text-sm text-gray-500 mt-1">Internal Case Management System</p>
            <p className="text-xs text-amber-700 bg-amber-50 inline-block px-2 py-0.5 rounded mt-3">Public demo with sample data. Resets on every restart.</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">{error}</div>}
            <div>
              <label className="label-field">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="input-field" placeholder="admin@company.com" required />
            </div>
            <div>
              <label className="label-field">Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="input-field" placeholder="Enter password" required />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
          <div className="mt-6 p-4 bg-slate-50 rounded-md">
            <p className="text-xs font-medium text-gray-500 mb-2">Demo Credentials:</p>
            <div className="text-xs text-gray-600 space-y-1">
              <p><span className="font-medium">Admin:</span> admin@company.com / Admin@123</p>
              <p><span className="font-medium">Maker:</span> maker@company.com / Maker@123</p>
              <p><span className="font-medium">Checker:</span> checker@company.com / Checker@123</p>
              <p><span className="font-medium">Viewer:</span> viewer@company.com / Viewer@123</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
