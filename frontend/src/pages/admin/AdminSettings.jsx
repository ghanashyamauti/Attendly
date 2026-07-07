import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import api from '../../api/client';
import { Save, Building2, Upload, Settings } from 'lucide-react';
import toast from 'react-hot-toast';
import ImageCropperModal from '../../components/ImageCropperModal';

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

export default function AdminSettings() {
  const [form, setForm] = useState({
    college_name: '',
    college_short_name: '',
    college_address: '',
    logo_url: '',
    bg_url: '',
    attendance_threshold: 75,
    academic_year: ''
  });
  const [planTier, setPlanTier] = useState('starter');
  const [planDuration, setPlanDuration] = useState('monthly');
  const [planExpiresAt, setPlanExpiresAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isCropperOpen, setIsCropperOpen] = useState(false);
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [upgrading, setUpgrading] = useState(false);
  const [upgradeDuration, setUpgradeDuration] = useState('monthly');
  const handleUpgradeToPro = async () => {
    setUpgrading(true);
    const loadToast = toast.loading('Loading payment gateway...');
    try {
      // 1. Fetch Razorpay key ID
      const keyRes = await api.get('/saas/razorpay-key');
      const keyId = keyRes.data.key_id;

      // 2. Dynamically load script
      const scriptLoaded = await new Promise((resolve) => {
        if (window.Razorpay) {
          resolve(true);
          return;
        }
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
      });

      if (!scriptLoaded) {
        toast.error('Failed to load Razorpay SDK', { id: loadToast });
        setUpgrading(false);
        return;
      }

      toast.dismiss(loadToast);

      // 3. Open Razorpay checkout modal
      const options = {
        key: keyId,
        amount: upgradeDuration === 'yearly' ? 49900 : 9900,
        currency: 'INR',
        name: 'Attendly',
        description: upgradeDuration === 'yearly' ? 'Yearly Pro Workspace Upgrade' : 'Monthly Pro Workspace Upgrade',
        image: 'https://collavio.app/collavio_favicon.svg',
        handler: async function (response) {
          setUpgrading(true);
          const verifyToast = toast.loading('Verifying payment and upgrading plan...');
          try {
            const res = await api.post('/admin/upgrade-plan', {
              razorpay_payment_id: response.razorpay_payment_id,
              plan_duration: upgradeDuration
            });
            toast.success('Successfully upgraded to Pro Plan!', { id: verifyToast, icon: '🎉' });
            setPlanTier(res.data.plan_tier || 'pro');
            setIsUpgradeModalOpen(false);
            setTimeout(() => {
              window.location.reload();
            }, 1000);
          } catch (err) {
            toast.error(err.response?.data?.detail || 'Upgrade verification failed', { id: verifyToast });
          } finally {
            setUpgrading(false);
          }
        },
        prefill: {
          name: form.college_name || 'Admin',
          email: '',
        },
        theme: {
          color: '#ea580c'
        },
        modal: {
          ondismiss: function () {
            setUpgrading(false);
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();

    } catch (err) {
      toast.error('Failed to initialize payment gateway', { id: loadToast });
      setUpgrading(false);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
      setIsCropperOpen(true);
    }
  };

  const handleCroppedSave = async (croppedFile) => {
    setIsCropperOpen(false);
    const formData = new FormData();
    formData.append('file', croppedFile);

    const loadToast = toast.loading('Uploading logo...');
    try {
      const res = await api.post('/admin/upload-logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setForm(prev => ({ ...prev, logo_url: res.data.logo_url }));
      toast.success('Logo uploaded and applied!', { id: loadToast });
    } catch (err) {
      toast.error('Failed to upload logo', { id: loadToast });
    }
  };

  const handleBgFileChange = async (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const formData = new FormData();
      formData.append('file', file);

      const loadToast = toast.loading('Uploading background...');
      try {
        const res = await api.post('/admin/upload-background', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setForm(prev => ({ ...prev, bg_url: res.data.bg_url }));
        toast.success('Background image uploaded and applied!', { id: loadToast });
      } catch (err) {
        toast.error('Failed to upload background image', { id: loadToast });
      }
    }
  };

  useEffect(() => {
    const slug = localStorage.getItem('tenant_slug');
    const fetchPlan = slug
      ? api.get(`/saas/tenant/${slug}/status`).then(r => r.data)
      : Promise.resolve({ plan_tier: 'starter', plan_duration: 'monthly', plan_expires_at: null });

    Promise.all([api.get('/admin/settings'), fetchPlan])
      .then(([settingsRes, planData]) => {
        setForm({
          college_name: settingsRes.data.college_name || '',
          college_short_name: settingsRes.data.college_short_name || '',
          college_address: settingsRes.data.college_address || '',
          logo_url: settingsRes.data.logo_url || '',
          bg_url: settingsRes.data.bg_url || '',
          attendance_threshold: settingsRes.data.attendance_threshold || 75,
          academic_year: settingsRes.data.academic_year || ''
        });
        setPlanTier(planData.plan_tier || 'starter');
        setPlanDuration(planData.plan_duration || 'monthly');
        setPlanExpiresAt(planData.plan_expires_at || null);
        setLoading(false);
      })
      .catch(() => {
        toast.error('Failed to load settings');
        setLoading(false);
      });
  }, []);


  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/settings', form);
      toast.success('Settings updated successfully');
    } catch (err) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const showUpgradeButton = (() => {
    if (planTier === 'starter') return true;
    if (planTier === 'pro' && planDuration === 'yearly') {
      if (!planExpiresAt) return false;
      const expiry = new Date(planExpiresAt);
      const now = new Date();
      const diffDays = (expiry - now) / (1000 * 60 * 60 * 24);
      return diffDays <= 3;
    }
    return true;
  })();

  if (loading) return <div className="flex justify-center py-12"><div className="animate-spin w-8 h-8 border-4 border-jspm-blue border-t-transparent rounded-full" /></div>;

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-jspm-navy flex items-center gap-2.5">
            System Settings
            <span className={`px-2 py-0.5 text-[10px] font-extrabold uppercase rounded-full tracking-wider border ${planTier === 'pro'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : planTier === 'enterprise'
                ? 'bg-purple-50 text-purple-700 border-purple-200'
                : 'bg-orange-50 text-orange-700 border-orange-200'
              }`}>
              {planTier === 'pro'
                ? (planDuration === 'yearly' ? 'Pro Annually' : 'Pro Monthly')
                : planTier}
            </span>
          </h1>
          <p className="text-gray-500 text-sm">Configure college branding and global thresholds</p>
        </div>
      </div>

      {planTier === 'starter' && (
        <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm animate-fadeIn">
          <div className="text-left">
            <h4 className="text-sm font-extrabold text-orange-800 flex items-center gap-1.5">
              <span>🔒</span> Active Plan: Starter (Free Trial)
            </h4>
            <p className="text-xs text-orange-700 leading-relaxed mt-1">
              You are currently limited to 100 students, 5 teachers, 1 Manager, and default branding. Upgrade to Pro to customize logos, background covers, and scale to unlimited campus resources.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsUpgradeModalOpen(true)}
            className="px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-black transition-all whitespace-nowrap active:scale-95 shadow-md shadow-orange-600/10"
          >
            Upgrade to Pro
          </button>
        </div>
      )}

      {planTier !== 'starter' && (
        <div className="bg-emerald-50/50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm animate-fadeIn text-left">
          <div className="text-left">
            <h4 className="text-sm font-extrabold text-emerald-800 flex items-center gap-1.5">
              <span>🎉</span> Subscription Plan: <span className="capitalize">{planTier === 'pro' ? (planDuration === 'yearly' ? 'Pro Annually' : 'Pro Monthly') : planTier}</span>
            </h4>
            <div className="text-xs text-emerald-700 leading-relaxed mt-1 space-y-0.5">
              <div>
                <span className="font-bold text-emerald-900">Billing Cycle:</span>{' '}
                <span className="capitalize">{planDuration || 'monthly'}</span>
              </div>
              <div>
                <span className="font-bold text-emerald-900">Expires / Renews on:</span>{' '}
                <span className="font-mono font-bold text-emerald-950">
                  {planExpiresAt 
                    ? new Date(planExpiresAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
                    : 'Never (Lifetime / Unlimited)'}
                </span>
              </div>
            </div>
          </div>
          {showUpgradeButton && (
            <button
              type="button"
              onClick={() => setIsUpgradeModalOpen(true)}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black transition-all whitespace-nowrap active:scale-95 shadow-md shadow-emerald-600/10"
            >
              Upgrade / Switch Plan
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <form onSubmit={handleSave} className="card space-y-5">
            <div>
              <h2 className="text-lg font-bold text-jspm-navy flex items-center gap-2 mb-4">
                <Building2 size={18} /> College Branding
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Full College Name *</label>
                  <input type="text" required className="input" value={form.college_name} onChange={e => setForm({ ...form, college_name: e.target.value })} placeholder="e.g. RSCOE Pune" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Short Name</label>
                    <input type="text" className="input" value={form.college_short_name} onChange={e => setForm({ ...form, college_short_name: e.target.value })} placeholder="e.g. RSCOE" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Academic Year</label>
                    <input type="text" className="input" value={form.academic_year} onChange={e => setForm({ ...form, academic_year: e.target.value })} placeholder="e.g. 2024-25" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">College Address</label>
                  <input type="text" className="input" value={form.college_address} onChange={e => setForm({ ...form, college_address: e.target.value })} placeholder="e.g. Tathawade, Pune" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Institute Logo (Upload & Crop)</label>
                    <div className="flex items-center gap-3">
                      {planTier === 'starter' ? (
                        <button
                          type="button"
                          onClick={() => toast.error('Branding customization (logo/background) is only available on Pro and Enterprise plans. Please upgrade to Pro.', { icon: '🔒' })}
                          className="flex items-center gap-2 px-4 py-2 border border-orange-200 bg-orange-50/50 hover:bg-orange-50 text-orange-700 hover:text-orange-800 rounded-lg transition-all text-xs font-semibold shadow-sm w-full justify-center"
                        >
                          🔒 Customize Logo (Pro)
                        </button>
                      ) : (
                        <label className="flex items-center gap-2 px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 hover:text-slate-800 rounded-lg cursor-pointer transition-all text-xs font-semibold shadow-sm w-full justify-center">
                          <Upload size={14} />
                          Choose Photo
                          <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} onClick={(e) => { e.target.value = null; }} />
                        </label>
                      )}
                      {form.logo_url && (
                        <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-100 whitespace-nowrap">Logo Active</span>
                      )}
                    </div>
                    {form.logo_url && (
                      <div className="mt-2 relative rounded-lg overflow-hidden border border-slate-200 h-16 w-full flex items-center justify-center p-2 bg-slate-50">
                        <img src={getImageUrl(form.logo_url)} alt="Logo preview" className="h-full object-contain" />
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Login Background Image</label>
                    <div className="flex items-center gap-3">
                      {planTier === 'starter' ? (
                        <button
                          type="button"
                          onClick={() => toast.error('Branding customization (logo/background) is only available on Pro and Enterprise plans. Please upgrade to Pro.', { icon: '🔒' })}
                          className="flex items-center gap-2 px-4 py-2 border border-orange-200 bg-orange-50/50 hover:bg-orange-50 text-orange-700 hover:text-orange-800 rounded-lg transition-all text-xs font-semibold shadow-sm w-full justify-center"
                        >
                          🔒 Customize BG (Pro)
                        </button>
                      ) : (
                        <label className="flex items-center gap-2 px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 hover:text-slate-800 rounded-lg cursor-pointer transition-all text-xs font-semibold shadow-sm w-full justify-center">
                          <Upload size={14} />
                          Choose Background
                          <input type="file" accept="image/*" className="hidden" onChange={handleBgFileChange} onClick={(e) => { e.target.value = null; }} />
                        </label>
                      )}
                      {form.bg_url && (
                        <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-100 whitespace-nowrap">Background Active</span>
                      )}
                    </div>
                    {form.bg_url && (
                      <div className="mt-2 relative rounded-lg overflow-hidden border border-slate-200 h-16 w-full shadow-inner bg-slate-50">
                        <img src={getImageUrl(form.bg_url)} alt="Background preview" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>

            <div className="pt-4 border-t border-gray-100">
              <h2 className="text-lg font-bold text-jspm-navy flex items-center gap-2 mb-4">
                <Settings size={18} /> Global Rules
              </h2>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Minimum Attendance Threshold (%) <span className="text-red-500">*</span></label>
                <div className="flex items-center gap-3">
                  <input type="number" min="1" max="100" required className="input w-24 text-center font-bold" value={form.attendance_threshold} onChange={e => setForm({ ...form, attendance_threshold: parseInt(e.target.value) || 0 })} />
                  <span className="text-sm text-gray-500">Students below this percentage will be marked as defaulters.</span>
                </div>
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <button type="submit" disabled={saving} className="btn-primary px-8">
                <Save size={16} /> {saving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </form>

          {/* Change Password Section */}
          <div className="card mt-6">
            <h2 className="text-lg font-bold text-jspm-navy flex items-center gap-2 mb-4">
              <Lock size={18} /> Change Admin Password
            </h2>
            <AdminPasswordForm />
          </div>
        </div>

        {/* Live Preview */}
        <div className="space-y-4">
          <div>
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Portal Preview</h3>
            <p className="text-[11px] text-gray-500">Live preview of how the workspace login page looks</p>
          </div>
          <div
            className="card border-dashed border-2 text-center relative overflow-hidden flex flex-col items-center justify-between min-h-[480px] p-6 transition-all duration-300 shadow-md"
            style={form.bg_url ? {
              backgroundImage: `url(${getImageUrl(form.bg_url)})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            } : {
              backgroundImage: 'url(/login-bg.png?v=2)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            {/* Slate overlay similar to LoginPage */}
            {!form.bg_url && (
              <div className="absolute inset-0 bg-slate-50/75 z-0" />
            )}

            {/* Content Container */}
            <div className="relative z-10 w-full flex flex-col items-center my-auto">
              {/* Logo */}
              <div className="bg-white border border-slate-200 p-2 rounded-xl shadow-sm mb-3 flex items-center justify-center min-w-[50px] min-h-[50px]">
                {form.logo_url ? (
                  <img src={getImageUrl(form.logo_url)} alt="College Logo" className="h-10 object-contain max-w-[80px]" onError={(e) => { e.target.style.display = 'none'; }} />
                ) : (
                  <Building2 size={24} className="text-slate-400" />
                )}
              </div>

              {/* Title */}
              <h3 className="font-extrabold text-sm text-slate-900 leading-tight mb-1 max-w-[200px] truncate">
                {form.college_name || 'College Workspace'}
              </h3>
              {form.college_address && (
                <p className="text-[9px] text-slate-500 mb-3 truncate max-w-[180px]">{form.college_address}</p>
              )}

              {/* Mock Form Box */}
              <div className="w-full bg-white/90 backdrop-blur-sm border border-slate-200/80 rounded-2xl p-4 shadow-sm text-left space-y-3">
                <div className="flex justify-between items-center">
                  <div className="text-[10px] font-bold text-slate-900">Sign In</div>
                  <div className="text-[8px] text-orange-600 font-bold">SaaS Home &rarr;</div>
                </div>

                {/* Role Tabs */}
                <div className="grid grid-cols-4 gap-1">
                  {['Admin', 'Manager', 'Teacher', 'Student'].map((role, idx) => (
                    <div key={role} className={`py-1 rounded text-[7px] font-bold text-center border ${idx === 3 ? 'bg-orange-600 text-white border-orange-600' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                      {role}
                    </div>
                  ))}
                </div>

                {/* Input Fields */}
                <div className="space-y-1.5">
                  <div className="h-7 bg-slate-50 border border-slate-200 rounded px-2 flex items-center text-[8px] text-slate-400 font-medium">
                    Roll number
                  </div>
                  <div className="h-7 bg-slate-50 border border-slate-200 rounded px-2 flex items-center justify-between text-[8px] text-slate-400 font-medium">
                    <span>Password</span>
                    <span className="text-[9px]">👁</span>
                  </div>
                </div>

                {/* Sign In Button */}
                <div className="h-8 bg-orange-600 rounded-lg flex items-center justify-center text-[10px] text-white font-bold shadow-sm">
                  Sign In
                </div>
              </div>
            </div>

            {/* Footer info */}
            <div className="relative z-10 text-[9px] text-slate-400 font-medium mt-4">
              &copy; {new Date().getFullYear()} {form.college_short_name || 'Attendly'}. All rights reserved.
              {form.academic_year && <span className="block text-[8px] mt-0.5 text-slate-400">AY: {form.academic_year}</span>}
            </div>
          </div>
        </div>
      </div>

      <ImageCropperModal
        isOpen={isCropperOpen}
        onClose={() => setIsCropperOpen(false)}
        imageFile={selectedFile}
        cropWidth={200}
        cropHeight={200}
        isRound={false}
        onSave={handleCroppedSave}
      />

      {isUpgradeModalOpen && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white border border-slate-200/80 rounded-3xl p-6 md:p-8 shadow-2xl max-w-md w-full text-left relative animate-scaleUp">
            <button
              onClick={() => setIsUpgradeModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-lg hover:bg-slate-100 font-bold"
              aria-label="Close modal"
              disabled={upgrading}
            >
              ✕
            </button>
            <h3 className="text-xl font-bold text-slate-900 mb-2 flex items-center gap-2">
              <span className="text-orange-500 font-black">💳</span> Upgrade Workspace
            </h3>
            <p className="text-slate-500 text-xs mb-6 leading-relaxed">
              You are upgrading <strong>{form.college_name || 'your college workspace'}</strong> to the <strong>Institution Pro</strong> plan tier.
            </p>

            {/* Billing Cycle Selector */}
            <div className="mb-5">
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">
                Choose Billing Cycle
              </label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: 'monthly', label: 'Pro Monthly', price: '$99/mo' },
                  { value: 'yearly', label: 'Pro Yearly', price: '$499/yr' }
                ].map(cycle => (
                  <button
                    key={cycle.value}
                    type="button"
                    onClick={() => setUpgradeDuration(cycle.value)}
                    className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all ${
                      upgradeDuration === cycle.value
                        ? 'border-orange-500 bg-orange-500/5 ring-2 ring-orange-500/15'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300'
                    }`}
                  >
                    <span className={`text-[11px] font-black ${upgradeDuration === cycle.value ? 'text-orange-600' : 'text-slate-900'}`}>
                      {cycle.label}
                    </span>
                    <span className="text-[9px] text-slate-400 font-bold mt-1">
                      {cycle.price}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/60 text-xs space-y-3 mb-6">
              <div className="flex justify-between font-medium">
                <span className="text-slate-500">Selected Plan:</span>
                <span className="text-slate-800 font-bold">Institution Pro</span>
              </div>
              <div className="flex justify-between font-medium">
                <span className="text-slate-500">Billing Cycle:</span>
                <span className="text-slate-800 font-bold">{upgradeDuration === 'yearly' ? 'Yearly Plan' : 'Monthly Plan'}</span>
              </div>
              <div className="flex justify-between font-medium">
                <span className="text-slate-500">Price:</span>
                <span className="text-orange-600 font-extrabold">{upgradeDuration === 'yearly' ? '$499.00 / year' : '$99.00 / month'}</span>
              </div>
              <div className="border-t border-slate-200/60 pt-3 flex justify-between font-bold text-slate-800">
                <span>Total Due Now:</span>
                <span>{upgradeDuration === 'yearly' ? '$499.00' : '$99.00'}</span>
              </div>
            </div>

            <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 text-[11px] text-orange-700 font-semibold leading-relaxed mb-6">
              💳 <strong>Razorpay Sandbox:</strong> Pressing <strong>Pay & Upgrade Workspace</strong> opens the Razorpay test overlay. Your subscription updates instantly upon successful verification.
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleUpgradeToPro}
                disabled={upgrading}
                className="w-full bg-orange-600 hover:bg-orange-700 py-3 rounded-xl text-white font-extrabold transition-all text-sm shadow-md shadow-orange-600/10 active:scale-98 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {upgrading ? 'Processing Payment...' : 'Pay & Upgrade Workspace'}
              </button>
              <button
                type="button"
                onClick={() => setIsUpgradeModalOpen(false)}
                disabled={upgrading}
                className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 py-3 rounded-xl text-slate-700 font-bold transition-all text-sm active:scale-98 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

function AdminPasswordForm() {
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.new_password.length < 6) return toast.error('Password must be at least 6 characters');
    if (form.new_password !== form.confirm_password) return toast.error('Passwords do not match');
    setLoading(true);
    try {
      await api.post('/admin/change-password', form);
      toast.success('Password updated successfully');
      setForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to update password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
      <div className="grid grid-cols-1 gap-4">
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Current Password <span className="text-red-500">*</span></label>
          <input type="password" required className="input" value={form.current_password} onChange={e => setForm({ ...form, current_password: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">New Password <span className="text-red-500">*</span></label>
            <input type="password" required className="input" value={form.new_password} onChange={e => setForm({ ...form, new_password: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Confirm New Password <span className="text-red-500">*</span></label>
            <input type="password" required className="input" value={form.confirm_password} onChange={e => setForm({ ...form, confirm_password: e.target.value })} />
          </div>
        </div>
      </div>
      <div className="pt-2">
        <button type="submit" disabled={loading} className="btn-secondary w-full py-2">
          {loading ? 'Updating...' : 'Update Password'}
        </button>
      </div>
    </form>
  );
}

import { Lock } from 'lucide-react';
