import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Lock, User } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Redirect if already authenticated
    const token = localStorage.getItem('superadmin_token');
    if (token) {
      navigate('/dashboard');
    }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      return toast.error('Please enter both username and password.');
    }

    setLoading(true);
    const loadToast = toast.loading('Signing in to SaaS CRM...');
    try {
      const res = await api.post('/saas-superadmin/login', {
        username: username.trim(),
        password: password
      });
      
      toast.success('Access granted! Opening CRM dashboard...', { id: loadToast });
      localStorage.setItem('superadmin_token', res.data.access_token);
      localStorage.setItem('superadmin_username', res.data.username);
      
      setTimeout(() => {
        navigate('/dashboard');
      }, 1000);
    } catch (err) {
      const errMsg = err.response?.data?.detail || 'Authentication failed. Incorrect credentials.';
      toast.error(errMsg, { id: loadToast });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex items-center justify-center p-6 relative font-sans overflow-x-hidden selection:bg-orange-500 selection:text-white">
      {/* Background radial effects */}
      <div className="absolute top-[10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-orange-500/5 blur-[130px] pointer-events-none"></div>
      <div className="absolute bottom-[10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-500/5 blur-[130px] pointer-events-none"></div>

      <div className="w-full max-w-md relative z-10">
        {/* Brand header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 justify-center mb-2">
            <img src="/collavio_favicon.svg" alt="Logo" className="h-9 w-auto object-contain" />
            <span className="text-3xl font-extrabold tracking-tight text-slate-900 flex items-center font-sans">
              Att
              <img src="/collavio_favicon.svg" alt="e" className="h-6 w-auto mx-0.5 inline-block align-middle transform -rotate-12" />
              ndly
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-[10px] font-bold text-orange-600 uppercase tracking-wider mb-2">
            SaaS CRM Console
          </div>
          <p className="text-slate-500 text-sm max-w-xs mx-auto">Access workspace statistics, adjust plan tiers, and manage database isolation keys.</p>
        </div>

        {/* Login form card */}
        <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-xl shadow-slate-200/50">
          <h2 className="text-xl font-extrabold mb-6 text-slate-900 text-left border-b border-slate-100 pb-3 flex items-center gap-2">
            <span>🔑</span> System Administrator Sign In
          </h2>
          
          <form onSubmit={handleSubmit} className="space-y-5 text-left">
            {/* Username */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Username <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus-within:border-orange-500 focus-within:bg-white transition-all">
                <User size={16} className="text-slate-400 mr-2.5" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="superadmin"
                  className="w-full bg-transparent border-none outline-none text-slate-900 text-sm"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus-within:border-orange-500 focus-within:bg-white transition-all">
                <Lock size={16} className="text-slate-400 mr-2.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-transparent border-none outline-none text-slate-900 text-sm"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Login trigger */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-extrabold hover:shadow-lg hover:shadow-orange-600/10 active:scale-[0.98] transition-all disabled:opacity-55 shadow-md flex items-center justify-center gap-2 text-sm mt-6"
            >
              {loading ? 'Verifying system credentials...' : 'Enter System Control'}
            </button>
          </form>
        </div>

        <p className="mt-8 text-slate-400 text-[11px] font-medium text-center">&copy; {new Date().getFullYear()} Attendly SaaS Products. All rights reserved.</p>
      </div>
    </div>
  );
}
