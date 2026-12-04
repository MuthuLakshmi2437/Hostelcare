import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, Eye, EyeOff, ArrowRight, FileText, Zap, CheckCircle2, Loader2 } from 'lucide-react';
import Logo from '../components/Logo';
import { BRAND } from '../config/brand';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [imgError, setImgError] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(username, password);
      if (user.role === 'student') navigate('/student');
      else if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'staff') navigate('/staff');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid User ID or password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden flex flex-col justify-between bg-[#EAF2FF] text-[#0F1F4B]">
      {/* Background: Real Photo or Soft Sky Gradient Fallback */}
      {!imgError ? (
        <img
          src="/images/hostel-building.jpg"
          alt={BRAND.hostelName}
          onError={() => setImgError(true)}
          className="fixed inset-0 w-full h-full object-cover object-bottom pointer-events-none select-none z-0"
        />
      ) : (
        <div
          className="fixed inset-0 z-0 pointer-events-none"
          style={{
            background: 'linear-gradient(180deg, #EAF2FF 0%, #DBEAFE 55%, #BFDBFE 100%)',
          }}
        >
          <div className="absolute top-16 left-1/4 w-96 h-96 rounded-full bg-white/40 blur-3xl" />
          <div className="absolute bottom-20 right-1/4 w-80 h-80 rounded-full bg-blue-300/30 blur-3xl" />
        </div>
      )}

      {/* Very light left overlay so text stays crisp while building & sky remain vivid */}
      <div
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.15) 50%, rgba(255,255,255,0) 100%)',
        }}
      />

      {/* Corner Waves (SVG) */}
      <svg
        className="fixed top-0 right-0 w-64 sm:w-96 h-64 sm:h-96 pointer-events-none z-0"
        viewBox="0 0 400 400"
        fill="none"
      >
        <path
          d="M120 0 C220 40, 320 140, 400 260 L400 0 Z"
          fill="#1D4ED8"
          opacity="0.92"
        />
        <path
          d="M190 0 C270 50, 340 120, 400 200 L400 0 Z"
          fill="#2563EB"
          opacity="0.7"
        />
      </svg>

      <svg
        className="fixed bottom-0 left-0 w-44 sm:w-64 h-44 sm:h-64 pointer-events-none z-0"
        viewBox="0 0 260 260"
        fill="none"
      >
        <path
          d="M0 130 C60 150, 110 200, 140 260 L0 260 Z"
          fill="#1D4ED8"
          opacity="0.85"
        />
      </svg>

      <svg
        className="fixed bottom-0 right-0 w-40 sm:w-56 h-40 sm:h-56 pointer-events-none z-0"
        viewBox="0 0 240 240"
        fill="none"
      >
        <path
          d="M240 120 C180 150, 140 190, 110 240 L240 240 Z"
          fill="#2563EB"
          opacity="0.85"
        />
      </svg>

      {/* Top-left Hostel Chip */}
      <div className="relative z-10 pt-6 px-6 lg:pl-[220px]">
        <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/95 shadow-md border border-blue-100">
          <Logo size={28} />
          <span className="text-sm font-semibold text-[#0F1F4B]">{BRAND.hostelName}</span>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-6 py-8 max-w-7xl w-full mx-auto">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Hero Block (hidden on mobile) */}
          <div className="hidden md:flex lg:col-span-7 flex-col justify-between space-y-10">
            <div>
              <h1 className="text-5xl lg:text-7xl xl:text-8xl font-extrabold tracking-tight leading-none drop-shadow-xs">
                <span className="text-[#0F1F4B]">{BRAND.appNameLeft}</span>
                <span className="text-[#1D4ED8]">{BRAND.appNameRight}</span>
              </h1>
              <p className="mt-4 text-xl lg:text-2xl xl:text-[28px] font-normal text-[#0F1F4B] leading-snug max-w-xl">
                {BRAND.subtitle}
              </p>
              <div className="mt-4 inline-block">
                <p className="text-2xl lg:text-3xl font-bold text-[#1D4ED8]">{BRAND.tagline}</p>
                <svg className="w-44 h-3 mt-1" viewBox="0 0 180 12" fill="none">
                  <path
                    d="M2 9 Q90 1 178 7"
                    stroke="#1D4ED8"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>

            {/* 3 Frosted-Glass Feature Cards */}
            <div className="hidden lg:grid grid-cols-3 gap-4 max-w-2xl">
              <div className="bg-white/80 backdrop-blur-md rounded-2xl p-4 shadow-md border border-white/60">
                <FileText className="w-6 h-6 text-[#1D4ED8] mb-2" />
                <h3 className="text-sm font-bold text-[#0F1F4B]">Easy Registration</h3>
                <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                  Raise room &amp; facility issues with photos in seconds.
                </p>
              </div>
              <div className="bg-white/80 backdrop-blur-md rounded-2xl p-4 shadow-md border border-white/60">
                <Zap className="w-6 h-6 text-[#1D4ED8] mb-2" />
                <h3 className="text-sm font-bold text-[#0F1F4B]">Live Status Tracking</h3>
                <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                  Complaints assigned by the Warden, tracked step by step.
                </p>
              </div>
              <div className="bg-white/80 backdrop-blur-md rounded-2xl p-4 shadow-md border border-white/60">
                <CheckCircle2 className="w-6 h-6 text-[#1D4ED8] mb-2" />
                <h3 className="text-sm font-bold text-[#0F1F4B]">Transparent Resolution</h3>
                <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                  Warden-verified resolution and student feedback.
                </p>
              </div>
            </div>
          </div>

          {/* Right Login Card */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="w-full max-w-[480px] bg-white rounded-3xl shadow-2xl p-8 sm:p-10 border border-blue-50 animate-fade-up">
              <div className="flex flex-col items-center text-center mb-7">
                <Logo size={64} />
                <h2 className="mt-4 text-3xl font-extrabold tracking-tight">
                  <span className="text-[#0F1F4B]">{BRAND.appNameLeft}</span>
                  <span className="text-[#1D4ED8]">{BRAND.appNameRight}</span>
                </h2>
                <p className="text-sm font-semibold text-[#1D4ED8] mt-1">{BRAND.hostelName}</p>
                <p className="text-xs text-slate-500 mt-0.5">{BRAND.tagline}</p>
              </div>

              {error && (
                <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium text-center">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    User ID
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Roll Number or Staff/Warden ID"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50/60 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:bg-white transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-200 bg-slate-50/60 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:bg-white transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 mt-1.5">
                    Students: Date of Birth (DDMMYYYY)
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#0B57D0] to-[#1D4ED8] hover:from-[#0948B0] hover:to-[#1E40AF] text-white font-semibold text-sm shadow-lg shadow-blue-600/25 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Signing In...
                    </>
                  ) : (
                    <>
                      Sign In
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="relative z-10 py-4 text-center">
        <span className="inline-block px-4 py-1 rounded-full bg-white/75 backdrop-blur-sm text-xs font-medium text-[#0F1F4B] shadow-xs">
          {BRAND.footerText}
        </span>
      </footer>
    </div>
  );
}
