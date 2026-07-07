import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import toast from 'react-hot-toast';
import { Eye, EyeOff } from 'lucide-react';

const ROLES = [
  { value: 'admin', label: 'Admin' },
  { value: 'hod', label: 'Manager' },
  { value: 'teacher', label: 'Teacher' },
  { value: 'student', label: 'Student' },
];

const getImageUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/uploads/') || url.startsWith('uploads/')) {
    const base = api.defaults.baseURL || '';
    const cleanUrl = url.startsWith('/') ? url : `/${url}`;
    return `${base}${cleanUrl}`;
  }
  return url;
};

export default function LoginPage() {
  const navigate = useNavigate();
  const { tenantSlug } = useParams();
  const { login } = useAuth();
  
  const [role, setRole] = useState('student');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [tenantInfo, setTenantInfo] = useState(null);
  const [tenantError, setTenantError] = useState(null);
  const [stats, setStats] = useState(null);
  const [settings, setSettings] = useState(null);

  // 1. Tenant resolution and redirection check
  useEffect(() => {
    if (!tenantSlug) {
      const stored = localStorage.getItem('tenant_slug');
      if (stored && stored !== 'demo') {
        navigate(`/t/${stored}/login`, { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    }
  }, [tenantSlug, navigate]);

  // 2. Fetch custom college settings for the tenant slug
  useEffect(() => {
    if (tenantSlug) {
      localStorage.setItem('tenant_slug', tenantSlug);
      setLoading(true);
      api.get(`/saas/tenant/${tenantSlug}/status`)
        .then(r => {
          setTenantInfo(r.data);
          // Load public stats and settings scoped to the tenant
          api.get('/admin/public-stats').then(rs => setStats(rs.data)).catch(() => {});
          api.get('/admin/public-settings').then(rs => setSettings(rs.data)).catch(() => {});
          setTenantError(null);
        })
        .catch(err => {
          console.error(err);
          const status = err.response?.status;
          if (tenantSlug && tenantSlug.startsWith('demo_') && (status === 404 || status === 403)) {
            toast.error(status === 403 ? 'Access denied to this private demo workspace.' : 'Demo workspace has expired.');
            localStorage.removeItem('tenant_slug');
            localStorage.removeItem('demo_session_token');
            setTimeout(() => {
              navigate('/', { replace: true });
            }, 1500);
          } else {
            setTenantError(err.response?.data?.detail || 'Institute portal not found. Please verify the URL slug or register.');
          }
        })
        .finally(() => setLoading(false));
    }
  }, [tenantSlug]);

  // 3. Auto-prefill credentials for the 'demo' workspace
  useEffect(() => {
    if (tenantSlug === 'demo' || (tenantSlug && tenantSlug.startsWith('demo_'))) {
      const demoCreds = {
        admin: { u: 'admin@example.com', p: 'Admin@123' },
        hod: { u: '9764996844', p: 'Satish123' },
        teacher: { u: '9876543210', p: 'Teacher@123' },
        student: { u: '24MCA1A02', p: 'Test@123' }
      };
      const cred = demoCreds[role];
      if (cred) {
        setUsername(cred.u);
        setPassword(cred.p);
      }
    }
  }, [role, tenantSlug]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) { 
      toast.error('Enter username and password'); 
      return; 
    }

    const trimmedUsername = username.trim();
    if (role === 'admin') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedUsername)) {
        toast.error('Please enter a valid admin email address.');
        return;
      }
    } else if (role === 'hod' || role === 'teacher') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const phoneRegex = /^\d{10}$/;
      const isEmail = emailRegex.test(trimmedUsername);
      const isPhone = phoneRegex.test(trimmedUsername);
      if (!isEmail && !isPhone) {
        toast.error('Please enter a valid 10-digit mobile number or email address.');
        return;
      }
    } else if (role === 'student') {
      if (trimmedUsername.length < 3) {
        toast.error('Roll number must be at least 3 characters.');
        return;
      }
    }

    setLoading(true);
    try {
      const result = await login(role, trimmedUsername, password);
      if (result.success) {
        const routes = { 
          admin: '/admin/overview', 
          hod: '/hod/dashboard', 
          teacher: '/teacher/select', 
          student: '/student/dashboard' 
        };
        navigate(routes[role] || '/login');
      } else {
        toast.error(result.error || 'Invalid credentials');
      }
    } finally { 
      setLoading(false); 
    }
  };

  const placeholders = {
    admin: 'Email address',
    hod: 'Mobile number or Email',
    teacher: 'Mobile number or Email',
    student: 'Roll number',
  };

  if (tenantError) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-slate-800 font-sans">
        <div className="bg-white border border-slate-200 p-8 rounded-3xl shadow-xl max-w-md w-full text-center">
          <div className="text-orange-500 text-5xl mb-4 font-bold">⚠</div>
          <h2 className="text-xl font-bold mb-3 text-slate-900">Portal Error</h2>
          <p className="text-slate-500 text-sm mb-6 leading-relaxed">{tenantError}</p>
          <div className="flex gap-4">
            <button onClick={() => navigate('/')} className="flex-1 bg-slate-100 hover:bg-slate-200 py-3 rounded-xl text-slate-700 font-bold transition-all text-sm">
              Back to Home
            </button>
            <button onClick={() => navigate('/signup')} className="flex-1 bg-orange-600 hover:bg-orange-700 py-3 rounded-xl text-white font-bold transition-all text-sm">
              Sign Up
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden bg-slate-50 text-slate-800 font-sans">
      {/* Dynamic Background subtle overlay */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-orange-200/20 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-amber-100/20 blur-[140px] pointer-events-none"></div>
      
      <div className={`absolute inset-0 z-0 pointer-events-none ${tenantInfo?.bg_url ? 'opacity-100' : 'opacity-20'}`}>
        <img 
          src={tenantInfo?.bg_url ? getImageUrl(tenantInfo.bg_url) : "/login-bg.png?v=2"} 
          alt="" 
          className="w-full h-full object-cover" 
          onError={(e) => { e.target.src = "/login-bg.png?v=2"; }} 
        />
      </div>
      {!tenantInfo?.bg_url && (
        <div className="absolute inset-0 bg-slate-50/70 z-0 pointer-events-none" />
      )}

      <div className="relative z-10 w-full max-w-xl flex flex-col items-center">
        {/* Header / Logo */}
        <div className="flex flex-col items-center mb-6">
          <div className="bg-white border border-slate-200 p-3 rounded-2xl shadow-md mb-4 flex items-center justify-center">
            {settings?.logo_url ? (
              <img src={getImageUrl(settings.logo_url)} alt="Logo" className="h-14 object-contain max-w-[120px]" onError={(e) => { e.target.src = '/collavio_favicon.svg'; }} />
            ) : (
              <img src="/collavio_favicon.svg" alt="Attendly Logo" className="h-12 w-auto object-contain" />
            )}
          </div>
          <h1 className="text-2xl font-black text-slate-900 text-center tracking-tight">
            {tenantInfo?.college_name || 'Attendly Workspace'}
            <span className="block text-orange-600 text-xs font-bold tracking-wider uppercase mt-1">
              A Collavio Product
            </span>
          </h1>
        </div>

        {/* Login Form Container */}
        <div className="w-full bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-3xl p-6 md:p-8 shadow-xl">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-slate-900">Sign In</h2>
            <Link 
              to="/" 
              onClick={() => {
                const slug = localStorage.getItem('tenant_slug');
                localStorage.removeItem('tenant_slug');
                localStorage.removeItem('demo_session_token');
                if (slug && slug.startsWith('demo_')) {
                  api.post(`/saas/tenant/${slug}/delete`).catch(() => {});
                } else if (tenantSlug === 'demo') {
                  api.post('/saas/tenant/demo/reset').catch(() => {});
                }
              }}
              className="text-xs font-bold text-orange-600 hover:text-orange-700 transition-colors"
            >
              &larr; SaaS Home
            </Link>
          </div>

          {/* Role selector */}
          <div className="grid grid-cols-4 gap-2 mb-6">
            {ROLES.map(r => (
              <button key={r.value} onClick={() => setRole(r.value)}
                className={`py-2 rounded-xl text-xs font-bold transition-all ${role === r.value ? 'bg-orange-600 text-white shadow-md shadow-orange-600/10' : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100 hover:text-slate-900'}`}>
                {r.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <input
                  type={role === 'admin' ? 'email' : 'text'}
                  className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-4 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 text-slate-900 placeholder-slate-400 font-medium text-sm transition-colors"
                  placeholder={placeholders[role]}
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  autoComplete="username"
                  required
                />
              </div>
              <div className="flex-1 relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="w-full bg-white border border-slate-200 rounded-xl py-2.5 pl-4 pr-10 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 text-slate-900 placeholder-slate-400 font-medium text-sm transition-colors"
                  placeholder="Password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 transition-colors focus:outline-none"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {tenantSlug === 'demo' || (tenantSlug && tenantSlug.startsWith('demo_')) ? (
              <div className="bg-orange-50 border border-orange-100 rounded-xl p-3 text-[11px] text-orange-700 font-semibold leading-relaxed">
                🚀 <strong>Demo Workspace:</strong> Credentials for <span className="capitalize font-bold">{role}</span> are pre-filled. Press <strong>Sign In</strong> to check out the dashboard!
              </div>
            ) : (
              role === 'student' && (
                <p className="text-[11px] text-slate-500 font-medium">Default password: <span className="font-mono bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded text-orange-600 font-bold">Test@123</span></p>
              )
            )}

            <button type="submit" disabled={loading}
              className={`w-full py-3.5 mt-2 rounded-xl font-bold text-white text-base transition-all shadow-md bg-orange-600 hover:bg-orange-700 hover:shadow-orange-600/15 active:scale-[0.98] ${loading ? 'opacity-60 cursor-not-allowed' : ''}`}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* text links */}
          <div className="flex justify-center mt-5 text-xs text-slate-500 font-medium">
            {role === 'student' && (
              <button 
                type="button"
                onClick={() => toast.error('Please contact your Class Teacher or Manager to reset your password.', { icon: '🔑', duration: 4000 })}
                className="hover:text-orange-600 transition-colors underline decoration-slate-200"
              >
                Forgot password?
              </button>
            )}
          </div>
        </div>

        <p className="mt-6 text-slate-400 text-[11px] font-medium">&copy; {new Date().getFullYear()} {tenantInfo?.name || 'Attendly'}. All rights reserved.</p>
      </div>
    </div>
  );
}
