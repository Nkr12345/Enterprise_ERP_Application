import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

export default function Login() {
  const [form, setForm]       = useState({ identifier: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const { login }             = useAuthStore();
  const navigate              = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.identifier || !form.password) {
      toast.error('Please enter username and password');
      return;
    }
    setLoading(true);
    try {
      await login(form.identifier, form.password);
      toast.success('Login successful!');
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.error?.message || 'Login failed. Please try again.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" style={{ background: '#080F1E' }}>
      {/* Left — Brand */}
      <div className="hidden lg:flex flex-1 flex-col justify-center px-16 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5"
             style={{ backgroundImage: 'linear-gradient(rgba(200,168,75,0.3) 1px,transparent 1px),linear-gradient(90deg,rgba(200,168,75,0.3) 1px,transparent 1px)', backgroundSize:'60px 60px' }} />
        <div className="relative z-10">
          <div className="flex items-center gap-4 mb-16">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center font-serif text-2xl font-bold"
                 style={{ background: 'linear-gradient(135deg,#C8A84B,#E8C96B)', color: '#080F1E' }}>E</div>
            <div>
              <div className="text-white font-semibold text-lg">EnterpriseERP</div>
              <div className="text-xs tracking-widest" style={{ color: '#C8A84B' }}>BUSINESS MANAGEMENT</div>
            </div>
          </div>
          <h1 className="font-display text-5xl text-white leading-tight mb-6">
            Run your entire<br />business from<br />
            <em style={{ color: '#C8A84B' }}>one place.</em>
          </h1>
          <p className="text-white/50 text-base leading-relaxed mb-12 max-w-md">
            Complete billing, inventory, GST compliance, payments, and reporting — built for Indian enterprises.
          </p>
          <div className="grid grid-cols-3 gap-6">
            {[['69', 'Tables'], ['80+', 'Screens'], ['100%', 'GST Ready']].map(([v, l]) => (
              <div key={l} className="rounded-2xl p-4 text-center border border-white/8" style={{ background: 'rgba(255,255,255,0.04)' }}>
                <div className="font-display text-3xl mb-1" style={{ color: '#C8A84B' }}>{v}</div>
                <div className="text-white/50 text-xs">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right — Form */}
      <div className="w-full lg:w-[440px] flex flex-col justify-center px-8 lg:px-12 relative border-l border-white/6">
        <div className="absolute top-0 left-0 right-0 h-0.5" style={{ background: 'linear-gradient(90deg,transparent,#C8A84B,transparent)' }} />

        <div className="mb-10">
          <div className="text-xs tracking-widest font-semibold mb-2" style={{ color: '#C8A84B' }}>WELCOME BACK</div>
          <h2 className="font-display text-3xl text-white mb-2">Sign in to your account</h2>
          <p className="text-white/40 text-sm">Enter your credentials to access the dashboard</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-widest text-white/40 mb-2">
              Username / Email / Mobile
            </label>
            <input
              type="text"
              value={form.identifier}
              onChange={e => setForm(f => ({ ...f, identifier: e.target.value }))}
              placeholder="Enter your username"
              className="w-full px-4 py-3 rounded-xl text-white text-sm outline-none transition-all"
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
              onFocus={e => { e.target.style.borderColor = '#C8A84B'; e.target.style.background = 'rgba(200,168,75,0.08)'; }}
              onBlur={e  => { e.target.style.borderColor = 'rgba(255,255,255,0.1)'; e.target.style.background = 'rgba(255,255,255,0.05)'; }}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-widest text-white/40 mb-2">
              Password
            </label>
            <div className="relative">
              <input
                type={showPwd ? 'text' : 'password'}
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                placeholder="Enter your password"
                className="w-full px-4 py-3 pr-12 rounded-xl text-white text-sm outline-none transition-all"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
                onFocus={e => { e.target.style.borderColor = '#C8A84B'; e.target.style.background = 'rgba(200,168,75,0.08)'; }}
                onBlur={e  => { e.target.style.borderColor = 'rgba(255,255,255,0.1)'; e.target.style.background = 'rgba(255,255,255,0.05)'; }}
              />
              <button type="button" onClick={() => setShowPwd(p => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/70 transition-colors text-sm">
                {showPwd ? '🙈' : '👁'}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="w-4 h-4 accent-yellow-500" />
              <span className="text-white/40 text-sm">Remember me</span>
            </label>
            <button type="button" className="text-sm transition-opacity hover:opacity-70" style={{ color: '#C8A84B' }}>
              Forgot password?
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl font-bold text-sm uppercase tracking-widest transition-all"
            style={{ background: loading ? 'rgba(200,168,75,0.5)' : 'linear-gradient(135deg,#C8A84B,#E8C96B)', color: '#080F1E' }}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="inline-block w-4 h-4 border-2 border-navy-950/30 border-t-navy-950 rounded-full animate-spin" />
                Signing in...
              </span>
            ) : 'Sign In'}
          </button>
        </form>

        <div className="mt-10 pt-6 border-t border-white/6 text-center">
          <p className="text-white/20 text-xs">🔐 256-bit AES encrypted · ISO 27001 Compliant</p>
        </div>
      </div>
    </div>
  );
}
