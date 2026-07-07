import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/client';

export default function SignupPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    admin_name: '',
    admin_email: '',
    admin_password: '',
    plan_tier: searchParams.get('plan') || 'starter',
    plan_duration: searchParams.get('duration') || 'monthly',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'slug') {
      // Validate slug path: allow only alphanumeric characters and underscores/hyphens
      const sanitized = value.toLowerCase().replace(/[^a-z0-9_-]/g, '');
      setFormData((prev) => ({ ...prev, [name]: sanitized }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.slug || !formData.admin_name || !formData.admin_email || !formData.admin_password) {
      toast.error('Please fill in all fields.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.admin_email)) {
      toast.error('Please enter a valid admin email address.');
      return;
    }

    if (formData.admin_password.length < 6) {
      toast.error('Admin password must be at least 6 characters.');
      return;
    }

    setLoading(true);

    // Verify slug availability before proceeding (especially before payment checkout)
    const checkToast = toast.loading('Checking custom URL availability...');
    try {
      await api.get(`/saas/tenant/${formData.slug}/status`);
      // If 200 OK, the tenant exists and slug is taken
      toast.error('The custom URL slug is already taken. Please choose another one.', { id: checkToast });
      setLoading(false);
      return;
    } catch (err) {
      if (err.response && err.response.status === 404) {
        // Slug is available, dismiss loading toast and continue
        toast.dismiss(checkToast);
      } else {
        // Any other connection error
        toast.error('Error verifying custom URL availability. Please try again.', { id: checkToast });
        setLoading(false);
        return;
      }
    }

    let paymentId = null;

    if (formData.plan_tier === 'pro') {
      const loadToast = toast.loading('Initializing payment gateway...');
      try {
        // 1. Fetch Razorpay key ID
        const keyRes = await api.get('/saas/razorpay-key');
        const keyId = keyRes.data.key_id;

        // 2. Load script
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
          setLoading(false);
          return;
        }

        toast.dismiss(loadToast);

        // 3. Open Razorpay and wait for callback/dismiss
        await new Promise((resolve, reject) => {
          const options = {
            key: keyId,
            amount: formData.plan_duration === 'yearly' ? 49900 : 9900,
            currency: 'INR',
            name: 'Attendly',
            description: formData.plan_duration === 'yearly' ? 'Yearly Pro Workspace Setup' : 'Pro Workspace Setup',
            image: 'https://collavio.app/collavio_favicon.svg',
            handler: function (response) {
              paymentId = response.razorpay_payment_id;
              resolve();
            },
            prefill: {
              name: formData.admin_name,
              email: formData.admin_email,
            },
            theme: {
              color: '#ea580c'
            },
            modal: {
              ondismiss: function () {
                reject(new Error('Payment window closed by user.'));
              }
            }
          };

          const rzp = new window.Razorpay(options);
          rzp.open();
        });

      } catch (err) {
        toast.error(err.message || 'Payment initiation failed.');
        setLoading(false);
        return;
      }
    }

    // Now call backend to register/signup
    const signupToast = toast.loading(formData.plan_tier === 'pro' ? 'Verifying payment and setting up portal...' : 'Provisioning Schema...');
    try {
      const res = await api.post('/saas/signup', {
        name: formData.name,
        slug: formData.slug,
        admin_email: formData.admin_email,
        admin_name: formData.admin_name,
        admin_password: formData.admin_password,
        plan_tier: formData.plan_tier,
        plan_duration: formData.plan_duration,
        razorpay_payment_id: paymentId
      });

      toast.success(`Institute "${formData.name}" registered successfully!`, { id: signupToast });
      
      // Store slug as active tenant
      localStorage.setItem('tenant_slug', formData.slug);
      
      // Redirect to dynamic login page
      setTimeout(() => {
        navigate(`/t/${formData.slug}/login`);
      }, 1500);
    } catch (err) {
      const errMsg = err.response?.data?.detail || 'Registration failed. The slug may already be taken.';
      toast.error(errMsg, { id: signupToast });
    } finally {
      setLoading(false);
    }
  };

  // Build preview URL
  const host = window.location.host;
  const previewUrl = `${window.location.protocol}//${host}/t/${formData.slug || 'slug'}/login`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex items-center justify-center p-6 relative font-sans overflow-x-hidden">
      {/* Background radial effects */}
      <div className="absolute top-[10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-orange-100/40 blur-[130px] pointer-events-none"></div>
      <div className="absolute bottom-[10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-amber-50/40 blur-[130px] pointer-events-none"></div>

      <div className="w-full max-w-xl relative z-10">
        {/* Logo and title */}
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2 justify-center mb-2">
            <img src="/collavio_favicon.svg" alt="Attendly Logo" className="h-9 w-auto object-contain" />
            <span className="text-3xl font-extrabold tracking-tight text-slate-900 flex items-center font-sans">
              Att
              <img src="/collavio_favicon.svg" alt="e" className="h-6 w-auto mx-0.5 inline-block align-middle transform -rotate-12" />
              ndly
            </span>
          </Link>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-orange-50 border border-orange-100 text-[10px] font-bold text-orange-600 uppercase tracking-wider mb-2">
            A Collavio Product
          </div>
          <p className="text-slate-500 text-sm max-w-sm mx-auto">Register your college or university to deploy your isolated attendance instance.</p>
        </div>

        {/* Card wrapper */}
        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 md:p-8 shadow-xl">
          <h2 className="text-xl font-extrabold mb-5 text-slate-900 text-left border-b border-slate-100 pb-3">
            Institute Registration
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            {/* College Name */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                College/Institute Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. MIT College of Engineering"
                className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-950 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 transition-all text-sm font-medium"
                required
              />
            </div>

            {/* Pricing Plan Selector */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Choose Subscription Plan
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 'starter', duration: 'monthly', label: 'Starter', desc: 'Free / 100 students limit' },
                  { value: 'pro', duration: 'monthly', label: 'Pro Monthly', desc: '$99/mo / Unlimited' },
                  { value: 'pro', duration: 'yearly', label: 'Pro Yearly', desc: '$499/yr / 1 Yr Unlimited' }
                ].map(plan => {
                  const isActive = formData.plan_tier === plan.value && formData.plan_duration === plan.duration;
                  return (
                    <button
                      key={`${plan.value}_${plan.duration}`}
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, plan_tier: plan.value, plan_duration: plan.duration }))}
                      className={`p-2.5 rounded-xl border text-left flex flex-col justify-between transition-all ${
                        isActive
                          ? 'border-orange-500 bg-orange-500/5 ring-2 ring-orange-500/15'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300'
                      }`}
                    >
                      <span className={`text-[11px] font-extrabold ${isActive ? 'text-orange-600' : 'text-slate-900'}`}>
                        {plan.label}
                      </span>
                      <span className="text-[8px] text-slate-400 font-medium leading-tight mt-1">
                        {plan.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Subpath Slug */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Portal Custom URL Slug <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="slug"
                value={formData.slug}
                onChange={handleChange}
                placeholder="e.g. mitcoe"
                className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-950 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 transition-all font-mono text-sm font-medium"
                required
              />
              <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                Letters, numbers, dashes, and underscores only.
              </p>
              {/* Live Portal Preview */}
              <div className="mt-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200/60 flex flex-col gap-0.5 text-[11px] font-medium text-slate-500 overflow-hidden">
                <span className="text-slate-400 uppercase text-[9px] tracking-wider font-bold">Portal Access Link</span>
                <span className="truncate font-mono text-orange-600 select-all font-bold">{previewUrl}</span>
              </div>
            </div>

            <div className="border-t border-slate-100 my-4 pt-4">
              <h3 className="text-sm font-bold text-slate-800 mb-3">Initial Admin Credentials</h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Admin Name */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="admin_name"
                    value={formData.admin_name}
                    onChange={handleChange}
                    placeholder="Prof. Satish Patil"
                    className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-950 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 transition-all text-sm font-medium"
                    required
                  />
                </div>

                {/* Admin Email */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    name="admin_email"
                    value={formData.admin_email}
                    onChange={handleChange}
                    placeholder="admin@mitcoe.edu"
                    className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-950 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 transition-all text-sm font-medium"
                    required
                  />
                </div>
              </div>

              {/* Admin Password */}
              <div className="mt-3">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Admin Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  name="admin_password"
                  value={formData.admin_password}
                  onChange={handleChange}
                  placeholder="Min 6 characters"
                  className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-950 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 transition-all text-sm font-medium"
                  required
                />
              </div>
            </div>

            {/* Signup CTA */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold hover:shadow-lg hover:shadow-orange-600/15 active:scale-[0.98] transition-all disabled:opacity-55 shadow-md flex items-center justify-center gap-2 text-sm mt-3"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Provisioning Schema...
                </>
              ) : (
                'Register & Setup Portal'
              )}
            </button>
          </form>

          {/* Sign In Link */}
          <div className="mt-5 text-center text-sm text-slate-500 font-medium">
            Already registered?{' '}
            <Link to="/" className="text-orange-600 hover:text-orange-700 font-bold transition-colors">
              Go back home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
