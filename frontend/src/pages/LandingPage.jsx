import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/client';
import {
  CheckCircle, Calendar, Camera, TrendingUp, FileText, Layers,
  Settings, HelpCircle, ChevronDown, ArrowRight, Lock, Users, Shield, GraduationCap,
  CreditCard, RefreshCw, Zap, Server, Globe, Menu, X as CloseIcon
} from 'lucide-react';
import ProductChatbot from '../components/ProductChatbot';
import Interactive3DCanvas from '../components/Interactive3DCanvas';


export default function LandingPage() {
  const navigate = useNavigate();
  const lastTenant = localStorage.getItem('tenant_slug') || 'demo';

  const [isWorkspaceModalOpen, setIsWorkspaceModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [inputSlug, setInputSlug] = useState(() => {
    const stored = localStorage.getItem('tenant_slug');
    return stored && stored !== 'demo' && !stored.startsWith('demo_') ? stored : '';
  });

  const [loadingDemo, setLoadingDemo] = useState(false);

  // Custom Plan Inquiry States & Handler
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [customFormData, setCustomFormData] = useState({
    name: '',
    email: '',
    contact_number: '',
    institution_name: '',
    students_count: 500,
    requirements: ''
  });
  const [submittingCustom, setSubmittingCustom] = useState(false);

  // Support Request States & Handler
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [supportFormData, setSupportFormData] = useState({
    name: '',
    email: '',
    workspace_slug: '',
    subject: '',
    message: ''
  });
  const [submittingSupport, setSubmittingSupport] = useState(false);

  const handleCustomSubmit = async (e) => {
    e.preventDefault();
    if (!customFormData.name.trim() || !customFormData.email.trim() || !customFormData.contact_number.trim() || !customFormData.institution_name.trim()) {
      toast.error('Please fill in all required fields.');
      return;
    }
    setSubmittingCustom(true);
    const loadToast = toast.loading('Submitting your custom plan inquiry...');
    try {
      await api.post('/saas/custom-request', {
        name: customFormData.name.trim(),
        email: customFormData.email.trim(),
        contact_number: customFormData.contact_number.trim(),
        institution_name: customFormData.institution_name.trim(),
        students_count: parseInt(customFormData.students_count) || 100,
        requirements: customFormData.requirements.trim() || ''
      });
      toast.success('Thank you! Our sales team will contact you shortly.', { id: loadToast });
      setIsCustomModalOpen(false);
      setCustomFormData({
        name: '',
        email: '',
        contact_number: '',
        institution_name: '',
        students_count: 500,
        requirements: ''
      });
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to submit inquiry. Please try again.', { id: loadToast });
    } finally {
      setSubmittingCustom(false);
    }
  };
  const handleSupportSubmit = async (e) => {
    e.preventDefault();
    if (!supportFormData.name.trim() || !supportFormData.email.trim() || !supportFormData.subject.trim() || !supportFormData.message.trim()) {
      toast.error('Please fill in all required fields.');
      return;
    }
    setSubmittingSupport(true);
    const loadToast = toast.loading('Submitting your support request...');
    try {
      await api.post('/saas/support-ticket', {
        name: supportFormData.name.trim(),
        email: supportFormData.email.trim(),
        workspace_slug: supportFormData.workspace_slug.trim() || null,
        subject: supportFormData.subject.trim(),
        message: supportFormData.message.trim()
      });
      toast.success('Your support request has been registered! Our team will contact you.', { id: loadToast });
      setIsSupportModalOpen(false);
      setSupportFormData({
        name: '',
        email: '',
        workspace_slug: '',
        subject: '',
        message: ''
      });
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to submit support request.', { id: loadToast });
    } finally {
      setSubmittingSupport(false);
    }
  };

  useEffect(() => {
    const slug = localStorage.getItem('tenant_slug');
    const token = localStorage.getItem('access_token');
    if (slug && slug.startsWith('demo_') && !token) {
      api.post(`/saas/tenant/${slug}/delete`).catch(() => { });
      localStorage.removeItem('tenant_slug');
      localStorage.removeItem('demo_session_token');
    }
  }, []);

  const handleStartDemo = async () => {
    if (loadingDemo) return;
    setLoadingDemo(true);
    const loadToast = toast.loading('Preparing your private demo workspace...');
    try {
      const res = await api.post('/saas/tenant/demo/create-session');
      toast.success('Workspace ready! Redirecting...', { id: loadToast });
      localStorage.setItem('tenant_slug', res.data.slug);
      localStorage.setItem('demo_session_token', res.data.session_token);
      navigate(`/t/${res.data.slug}/login`);
    } catch (e) {
      toast.error('Failed to prepare demo workspace. Please try again.', { id: loadToast });
    } finally {
      setLoadingDemo(false);
    }
  };

  const handleWorkspaceSubmit = (e) => {
    e.preventDefault();
    if (!inputSlug.trim()) {
      toast.error('Please enter a college slug.');
      return;
    }
    const cleanSlug = inputSlug.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    setIsWorkspaceModalOpen(false);
    navigate(`/t/${cleanSlug}/login`);
  };

  // State for interactive features tab
  const [activeTab, setActiveTab] = useState('admin');

  // State for FAQ accordion
  const [openFaq, setOpenFaq] = useState(null);

  // State for Interactive Live Simulator Showcase
  const [simulatorTab, setSimulatorTab] = useState('scanner');
  const [traineeIndex, setTraineeIndex] = useState(0);
  const [simulatorLogs, setSimulatorLogs] = useState([
    'System initialization successful...',
    'Isolated database schema [tenant_demo] connected.',
    'Ready for facial login requests.'
  ]);

  const simulatorTrainees = [
    { name: 'Dr. Sarah Jenkins', role: 'Staff - Physics', match: 99.8, status: 'Verified' },
    { name: 'Alex Rivera', role: 'Staff - IT Department', match: 99.2, status: 'Verified' },
    { name: 'Prof. Marcus Vance', role: 'Faculty - Math', match: 99.5, status: 'Verified' },
    { name: 'Emily Zhang', role: 'Trainee - HR', match: 98.9, status: 'Verified' }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setTraineeIndex((prev) => {
        const nextIdx = (prev + 1) % simulatorTrainees.length;
        const nextTrainee = simulatorTrainees[nextIdx];

        const timestamp = new Date().toLocaleTimeString();
        const newLog = `[${timestamp}] SUCCESS: Face match for ${nextTrainee.name} - Match ${nextTrainee.match}%`;

        setSimulatorLogs((logs) => {
          const newLogs = [...logs, newLog];
          if (newLogs.length > 8) {
            return newLogs.slice(newLogs.length - 8);
          }
          return newLogs;
        });

        return nextIdx;
      });
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  // Intersection Observer for scroll reveal animations
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -40px 0px' }
    );

    const elements = document.querySelectorAll('.r, .r-l, .r-r');
    elements.forEach((el) => observer.observe(el));

    return () => {
      elements.forEach((el) => observer.unobserve(el));
    };
  }, [activeTab, simulatorTab]);

  // Track mouse coordinates to feed CSS variables for ambient glow
  useEffect(() => {
    const handleMouseMove = (e) => {
      document.documentElement.style.setProperty('--mouse-x', `${e.clientX}px`);
      document.documentElement.style.setProperty('--mouse-y', `${e.clientY}px`);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);



  // Mouse-following 3D tilt calculation
  const dashboardRef = React.useRef(null);
  const [dashboardTilt, setDashboardTilt] = useState({});
  const handleDashboardMouseMove = (e) => {
    if (!dashboardRef.current) return;
    const rect = dashboardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    const rotX = -(y / (rect.height / 2)) * 12; // tilt limit 12deg
    const rotY = (x / (rect.width / 2)) * 12;
    setDashboardTilt({
      transform: `perspective(1000px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale(1.025)`,
      transition: 'transform 0.1s ease-out'
    });
  };
  const handleDashboardMouseLeave = () => {
    setDashboardTilt({
      transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)',
      transition: 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)'
    });
  };

  const handleCardMouseMove = (e) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    const rotX = -(y / (rect.height / 2)) * 10; // Max 10 degrees tilt for cards
    const rotY = (x / (rect.width / 2)) * 10;
    
    // Check if there is an active translation from dragging (to preserve offset coordinates)
    const currentTransform = card.style.transform || '';
    const translateMatch = currentTransform.match(/translate\([^)]+\)/);
    const translateStr = translateMatch ? `${translateMatch[0]} ` : '';
    
    card.style.transform = `${translateStr}perspective(1000px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale3d(1.015, 1.015, 1.015)`;
    card.style.transition = 'transform 0.08s ease-out';
  };

  const handleCardMouseLeave = (e) => {
    const card = e.currentTarget;
    const currentTransform = card.style.transform || '';
    const translateMatch = currentTransform.match(/translate\([^)]+\)/);
    const translateStr = translateMatch ? `${translateMatch[0]} ` : '';
    
    card.style.transform = `${translateStr}perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
    card.style.transition = 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)';
  };

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  // Carousel images for Hero Section
  const carouselImages = [
    { src: '/attendly_hero_slider_1.png', alt: 'Attendly Command Dashboard' },
    { src: '/attendly_hero_slider_2.png', alt: 'Teacher Face Attendance check-in' },
    { src: '/attendly_hero_slider_3.png', alt: 'Defaulter Sheets & Subject Analytics' },
    { src: '/attendly_hero_slider_4.png', alt: 'Leave Workflow approvals' },
    { src: '/attendly_hero_slider_5.png', alt: 'Departmental HOD Manager panel' }
  ];

  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % carouselImages.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  // Draggable Setup Steps Cards State
  const [cardPositions, setCardPositions] = useState([
    { x: 0, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: 0 }
  ]);
  const [activeDragIdx, setActiveDragIdx] = useState(null);
  const [dragOrigin, setDragOrigin] = useState({ x: 0, y: 0 });

  const onStartDrag = (e, idx) => {
    if (window.innerWidth < 768) return;
    e.preventDefault();
    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);
    setActiveDragIdx(idx);
    setDragOrigin({
      x: clientX - cardPositions[idx].x,
      y: clientY - cardPositions[idx].y
    });
  };

  const onDragMove = (e) => {
    if (activeDragIdx === null) return;
    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);
    const nextPos = [...cardPositions];
    nextPos[activeDragIdx] = {
      x: clientX - dragOrigin.x,
      y: clientY - dragOrigin.y
    };
    setCardPositions(nextPos);
  };

  const onEndDrag = () => {
    setActiveDragIdx(null);
  };

  const resetCard = (idx) => {
    const nextPos = [...cardPositions];
    nextPos[idx] = { x: 0, y: 0 };
    setCardPositions(nextPos);
  };

  const tabsData = {
    admin: {
      role: 'System Administrator',
      icon: Settings,
      color: 'bg-orange-500/10 text-orange-600 border-orange-500/20',
      title: 'Institutional Control & Global Settings',
      description: 'Configure the entire system for your institution. Control rules, brandings, and oversee general directory stats.',
      bullets: [
        'Organize multiple departments and academic branches dynamically.',
        'Upload custom college logo and login background cover.',
        'Manage global holiday schedules and broadcast alerts.',
        'Review audit activity logs to track account updates.'
      ],
      image: '/admin_dashboard_preview.png'
    },
    hod: {
      role: 'Manager / HOD',
      icon: Shield,
      color: 'bg-orange-500/10 text-orange-600 border-orange-500/20',
      title: 'Departmental Supervision & Approval workflows',
      description: 'Empower department heads to oversee classes, assign teachers, verify staff face clock-ins, and authorize leaves.',
      bullets: [
        'Create class divisions and define academic schedules.',
        'Assign qualified teachers to specific curriculum subjects.',
        'Verify leaves applied for by faculty and staff.',
        'Clock-in staff daily using local face recognition scanner.'
      ],
      image: '/hod_dashboard_preview.png'
    },
    teacher: {
      role: 'Educator / Teacher',
      icon: Camera,
      color: 'bg-orange-500/10 text-orange-600 border-orange-500/20',
      title: 'Frictionless Attendance Marking & Analytics',
      description: 'Educators mark student attendance in seconds using manual grid lists, register daily work records, and export sheets instantly.',
      bullets: [
        'Select classes and subjects to mark roll-calls manually.',
        'Clock in daily using the secure biometric face scanner.',
        'Register personal leaves and review private academic metrics.',
        'Generate and export printable ReportLab PDFs and raw CSV lists.'
      ],
      image: '/teacher_dashboard_preview.png'
    },
    student: {
      role: 'Learner / Student',
      icon: GraduationCap,
      color: 'bg-orange-500/10 text-orange-600 border-orange-500/20',
      title: 'Personalized Calendar Tracker & Alerts',
      description: 'Students log in to check their overall percentage, review calendar charts, receive notices, and apply for leaves.',
      bullets: [
        'Review attendance stats with custom subject-wise progression bars.',
        'Check personal attendance calendar (Green present vs. Red absent days).',
        'Submit digital leave applications with start/end date and descriptions.',
        'Receive instant announcements and notification alerts.'
      ],
      image: '/student_dashboard_preview.png'
    }
  };

  const activeTabData = tabsData[activeTab];

  const faqData = [
    {
      q: 'How is student and staff data kept secure?',
      a: 'Attendly isolates each college’s data into a dedicated, logically separate PostgreSQL schema. This means your student registers, teacher assignments, and attendance logs are never combined or queried alongside other colleges\' records, ensuring strict privacy.'
    },
    {
      q: 'Does the facial recognition require expensive camera gear?',
      a: 'Not at all! Attendly’s face recognition is used exclusively for teacher and staff daily check-ins. It runs inside standard modern web browsers (Chrome, Edge, Safari) utilizing the device’s local webcam or phone front camera. No external hardware installation is required.'
    },
    {
      q: 'Can we import large quantities of student data at once?',
      a: 'Yes, both Admins and HODs can perform bulk imports. Simply copy and paste comma-separated values (CSV) directly into the import modal to provision hundreds of student and teacher accounts in seconds.'
    },
    {
      q: 'Is it easy to update custom logos and background covers?',
      a: 'Absolutely! As an Admin, you can navigate to System Settings, click "Choose Photo" or "Choose Background", select any image from your computer, crop it inline if needed, and apply it. It updates your portal\'s branding instantly.'
    }
  ];

  return (
    <div className="min-h-screen bg-transparent text-slate-800 font-sans selection:bg-orange-500 selection:text-white overflow-x-hidden relative">
      {/* Living Environment: Mouse Follower Glow & Mesh Background */}
      <div className="cursor-glow"></div>
      <div className="mesh-bg"></div>
      <div className="orb orb1"></div>
      <div className="orb orb2"></div>
      <div className="orb orb3"></div>

      {/* Floating Orange and Amber Particles */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {[...Array(25)].map((_, i) => {
          const size = Math.random() * 20 + 8;
          const left = Math.random() * 100;
          const delay = Math.random() * -20;
          const duration = Math.random() * 20 + 15;
          const isAmber = Math.random() > 0.5;
          return (
            <div
              key={i}
              className="floating-bubble"
              style={{
                width: `${size}px`,
                height: `${size}px`,
                left: `${left}%`,
                animationDelay: `${delay}s`,
                animationDuration: `${duration}s`,
                background: isAmber
                  ? 'radial-gradient(circle, rgba(245,158,11,0.22) 0%, transparent 70%)'
                  : 'radial-gradient(circle, rgba(234,88,12,0.18) 0%, transparent 70%)',
                filter: 'blur(1px)'
              }}
            />
          );
        })}
      </div>

      {/* Dynamic Ambient Glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-orange-200/20 blur-[130px] animate-pulse"></div>
        <div className="absolute bottom-[20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-amber-100/20 blur-[150px] animate-pulse" style={{ animationDuration: '9s' }}></div>
      </div>

      {/* Header / Navbar */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-white/70 border-b border-slate-200/60 px-6 py-2.5 transition-all shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/collavio_favicon.svg" alt="Attendly Logo" className="h-7 w-auto object-contain" />
            <span className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center select-none font-sans">
              Att
              <img src="/collavio_favicon.svg" alt="e" className="h-4 w-auto mx-0.5 inline-block align-middle transform -rotate-12" />
              ndly
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-50 border border-orange-100 text-[10px] font-bold text-orange-600 uppercase tracking-wider ml-1">
              A Collavio Product
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600">
            <a href="#how-it-works" className="hover:text-orange-600 transition-colors">How it Works</a>
            <a href="#portals" className="hover:text-orange-600 transition-colors">Workspace Portals</a>
            <a href="#features" className="hover:text-orange-600 transition-colors">Features</a>
            <a href="#pricing" className="hover:text-orange-600 transition-colors">Pricing</a>
            <a href="#faq" className="hover:text-orange-600 transition-colors">FAQ</a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsWorkspaceModalOpen(true)}
              className="hidden sm:inline-block text-sm font-bold text-slate-700 hover:text-orange-600 px-4 py-2 transition-all focus:outline-none"
            >
              Sign In
            </button>
            <button
              onClick={() => navigate('/signup')}
              className="hidden sm:inline-block px-5 py-2.5 rounded-full bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm shadow-md shadow-orange-600/20 active:scale-95 transition-all"
            >
              Register College
            </button>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-slate-600 hover:text-orange-600 transition-colors focus:outline-none"
              aria-label="Toggle mobile menu"
            >
              {mobileMenuOpen ? <CloseIcon size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile menu dropdown drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden absolute top-[57px] left-0 right-0 bg-white/95 backdrop-blur-xl border-b border-slate-200/80 px-6 py-4 flex flex-col gap-4 shadow-xl z-50 animate-scaleUp text-left">
            <a 
              href="#how-it-works" 
              onClick={() => setMobileMenuOpen(false)}
              className="text-sm font-bold text-slate-700 hover:text-orange-600 transition-colors py-1.5"
            >
              How it Works
            </a>
            <a 
              href="#portals" 
              onClick={() => setMobileMenuOpen(false)}
              className="text-sm font-bold text-slate-700 hover:text-orange-600 transition-colors py-1.5"
            >
              Workspace Portals
            </a>
            <a 
              href="#features" 
              onClick={() => setMobileMenuOpen(false)}
              className="text-sm font-bold text-slate-700 hover:text-orange-600 transition-colors py-1.5"
            >
              Features
            </a>
            <a 
              href="#pricing" 
              onClick={() => setMobileMenuOpen(false)}
              className="text-sm font-bold text-slate-700 hover:text-orange-600 transition-colors py-1.5"
            >
              Pricing
            </a>
            <a 
              href="#faq" 
              onClick={() => setMobileMenuOpen(false)}
              className="text-sm font-bold text-slate-700 hover:text-orange-600 transition-colors py-1.5"
            >
              FAQ
            </a>

            <div className="border-t border-slate-100 pt-4 flex gap-4 mt-2">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsWorkspaceModalOpen(true);
                }}
                className="flex-1 text-center py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-all"
              >
                Sign In
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/signup');
                }}
                className="flex-1 text-center py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-bold transition-all shadow-md shadow-orange-600/10"
              >
                Register
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Wrapper */}
      <div className="relative overflow-hidden w-full">
        {/* Interactive 3D Canvas Background */}
        <Interactive3DCanvas />

        {/* Floating 3D Geometries */}
        <div className="absolute top-1/4 left-10 pointer-events-none hidden xl:block select-none animate-spin-3d">
          <svg viewBox="0 0 100 100" className="w-16 h-16 opacity-30 filter drop-shadow-[0_0_12px_rgba(249,115,22,0.5)]">
            <line x1="20" y1="20" x2="80" y2="20" stroke="url(#amberGrad)" strokeWidth="1.5" />
            <line x1="80" y1="20" x2="80" y2="80" stroke="url(#amberGrad)" strokeWidth="1.5" />
            <line x1="80" y1="80" x2="20" y2="80" stroke="url(#amberGrad)" strokeWidth="1.5" />
            <line x1="20" y1="80" x2="20" y2="20" stroke="url(#amberGrad)" strokeWidth="1.5" />
            <line x1="40" y1="40" x2="100" y2="40" stroke="url(#amberGrad)" strokeWidth="1.5" strokeDasharray="3 3" />
            <line x1="100" y1="40" x2="100" y2="100" stroke="url(#amberGrad)" strokeWidth="1.5" strokeDasharray="3 3" />
            <line x1="100" y1="100" x2="40" y2="100" stroke="url(#amberGrad)" strokeWidth="1.5" strokeDasharray="3 3" />
            <line x1="40" y1="100" x2="40" y2="40" stroke="url(#amberGrad)" strokeWidth="1.5" strokeDasharray="3 3" />
            <line x1="20" y1="20" x2="40" y2="40" stroke="url(#amberGrad)" strokeWidth="1.5" />
            <line x1="80" y1="20" x2="100" y2="40" stroke="url(#amberGrad)" strokeWidth="1.5" />
            <line x1="80" y1="80" x2="100" y2="100" stroke="url(#amberGrad)" strokeWidth="1.5" />
            <line x1="20" y1="80" x2="40" y2="100" stroke="url(#amberGrad)" strokeWidth="1.5" />
            <defs>
              <linearGradient id="amberGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#f97316" />
                <stop offset="100%" stopColor="#fbbf24" />
              </linearGradient>
            </defs>
          </svg>
        </div>
        <div className="absolute bottom-1/4 right-10 pointer-events-none hidden xl:block select-none animate-spin-3d-reverse">
          <svg viewBox="0 0 100 100" className="w-20 h-20 opacity-30 filter drop-shadow-[0_0_12px_rgba(251,146,60,0.5)]">
            <polygon points="50,15 90,50 50,85 10,50" fill="none" stroke="url(#orangeGrad)" strokeWidth="1.5" />
            <line x1="50" y1="15" x2="50" y2="85" stroke="url(#orangeGrad)" strokeWidth="1" strokeDasharray="2 2" />
            <line x1="10" y1="50" x2="90" y2="50" stroke="url(#orangeGrad)" strokeWidth="1.5" />
            <line x1="50" y1="15" x2="50" y2="50" stroke="url(#orangeGrad)" strokeWidth="1.5" />
            <line x1="50" y1="85" x2="50" y2="50" stroke="url(#orangeGrad)" strokeWidth="1.5" />
            <defs>
              <linearGradient id="orangeGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ea580c" />
                <stop offset="100%" stopColor="#f97316" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Hero Section */}
        <section className="relative z-10 px-6 pt-8 pb-16 md:pt-12 md:pb-24 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left Column: Headlines & Actions */}
        <div className="lg:col-span-7 space-y-8 text-left r-l">
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/70 backdrop-blur-xl border border-orange-500/25 text-orange-700 text-xs font-extrabold tracking-wider shadow-sm hover:border-orange-500/50 transition-all select-none">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-500 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-600"></span>
            </span>
            <span>MULTI-TENANT CAMPUS PLATFORM</span>
            <span className="text-[10px] bg-orange-500/10 text-orange-600 px-2 py-0.5 rounded-full font-bold">NEW V3</span>
          </div>

          <h1 className="text-4xl sm:text-7xl lg:text-[62px] font-black tracking-tight leading-[1.05] text-slate-900 select-none">
            Academic attendance,<br className="hidden lg:inline" />{' '}
            <span className="bg-gradient-to-r from-orange-600 via-amber-500 to-orange-500 bg-clip-text text-transparent animate-text-gradient animate-fadeInUp" style={{ WebkitBackgroundClip: 'text', backgroundSize: '200% auto' }}>
              reinvented for scale.
            </span>
          </h1>

          <p className="text-lg text-slate-600 max-w-xl leading-relaxed">
            Attendly is a modern cloud system built for colleges and schools.
            Empower your faculty with daily biometric face check-ins, dynamic spreadsheets, leave workflows, and automated defaulter sheets in one dynamic workspace.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              onClick={() => navigate('/signup')}
              className="px-8 py-4 rounded-full bg-gradient-to-r from-orange-600 to-amber-500 hover:shadow-[0_12px_35px_rgba(234,88,12,0.35)] active:scale-95 hover:scale-105 transition-all text-white font-extrabold text-base flex items-center gap-2 group animate-pulseGlow"
            >
              Start Free Trial <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={handleStartDemo}
              disabled={loadingDemo}
              className="px-8 py-4 rounded-full bg-white/70 backdrop-blur-xl border border-slate-200 text-slate-700 font-bold text-base active:scale-95 hover:shadow-[0_12px_30px_rgba(0,0,0,0.05)] hover:bg-white transition-all disabled:opacity-50"
            >
              {loadingDemo ? 'Preparing...' : 'Demo Workspace'}
            </button>
          </div>
        </div>

        {/* Right Column: Floating 3D Dashboard Showcase */}
        <div 
          className="lg:col-span-5 relative r-r flex justify-center items-center"
          ref={dashboardRef}
          onMouseMove={handleDashboardMouseMove}
          onMouseLeave={handleDashboardMouseLeave}
          style={dashboardTilt}
        >
          {/* Ambient Glow behind dashboard */}
          <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-orange-500 to-amber-300 opacity-25 blur-3xl z-0 pointer-events-none"></div>

          {/* Main Dashboard Panel */}
          <div className="relative border border-slate-200/80 bg-white/70 backdrop-blur-xl rounded-3xl p-6 z-10 shadow-2xl w-full max-w-[480px] min-h-[380px] flex flex-col justify-between transition-all duration-300 select-none">
            {/* Header / Top bar */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-red-500/80"></span>
                <span className="h-3 w-3 rounded-full bg-yellow-500/80"></span>
                <span className="h-3 w-3 rounded-full bg-green-500/80"></span>
              </div>
              <div className="bg-slate-50 border border-slate-200/60 rounded px-3 py-0.5 text-[10px] text-slate-500 font-mono flex items-center gap-1.5 font-bold">
                <span className="h-1.5 w-1.5 rounded-full bg-orange-500 animate-pulse"></span>
                <span>mitcoe.attendly.com</span>
              </div>
              <div className="w-8"></div>
            </div>

            {/* Quick Metrics grid */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-white/90 border border-slate-200/50 rounded-2xl p-3.5 shadow-sm space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Present Today</span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl font-black text-slate-800">1,984</span>
                  <span className="text-[10px] text-emerald-500 font-bold font-mono">▲ 4.2%</span>
                </div>
              </div>
              <div className="bg-white/90 border border-slate-200/50 rounded-2xl p-3.5 shadow-sm space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Defaulters</span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl font-black text-orange-600">32</span>
                  <span className="text-[10px] text-orange-400 font-bold font-mono">▼ 1.5%</span>
                </div>
              </div>
            </div>

            {/* SVG Interactive Line Chart */}
            <div className="bg-white/95 border border-slate-200/50 rounded-2xl p-4 shadow-sm mb-4 space-y-2 relative overflow-hidden">
              <span className="text-[10px] text-slate-400 font-bold uppercase block text-left">Attendance Trend (30 Days)</span>
              <div className="h-20 w-full flex items-end">
                {/* SVG Animated Sparkline */}
                <svg className="w-full h-full" viewBox="0 0 100 30" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="chartGlow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ea580c" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="#ea580c" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0,25 Q15,10 30,18 T60,5 T90,12 T100,8 L100,30 L0,30 Z"
                    fill="url(#chartGlow)"
                  />
                  <path
                    d="M0,25 Q15,10 30,18 T60,5 T90,12 T100,8"
                    fill="none"
                    stroke="#ea580c"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    className="animate-pulse"
                  />
                </svg>
              </div>
            </div>

            {/* Simulated Logs feed inside dashboard */}
            <div className="space-y-2 text-left font-mono">
              <div className="flex items-center justify-between text-[9px] text-slate-400 font-bold border-b border-slate-100 pb-1">
                <span>SYSTEM LOGS FEED</span>
                <span className="text-orange-500 font-black animate-pulse">LIVE SYNC</span>
              </div>
              <div className="space-y-1 text-[10px] text-slate-500 leading-tight">
                <div className="flex gap-1.5 items-center">
                  <span className="text-emerald-500 font-bold">✓</span>
                  <span>Face scan verified - Dr. Sarah (Physics)</span>
                </div>
                <div className="flex gap-1.5 items-center">
                  <span className="text-emerald-500 font-bold">✓</span>
                  <span>PDF Defaulter list compiled successfully</span>
                </div>
                <div className="flex gap-1.5 items-center">
                  <span className="text-orange-500 font-bold">!</span>
                  <span>Isolated schema [mit_coe_db] audit passed</span>
                </div>
              </div>
            </div>
          </div>

          {/* Layer 1: Floating glass check-in notification badge (Top Left) */}
          <div className="absolute top-12 -left-8 bg-white/85 backdrop-blur-xl border border-slate-200/60 rounded-2xl p-3 shadow-lg hidden sm:flex items-center gap-2.5 z-20 animate-float pointer-events-none select-none max-w-[200px]">
            <div className="h-7 w-7 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-600 flex-shrink-0 text-sm">
              ✅
            </div>
            <div className="text-left leading-none">
              <div className="text-[10px] font-black text-slate-900">Attendance Logged</div>
              <span className="text-[8px] font-semibold text-slate-400">Class MCA Sem IV</span>
            </div>
          </div>

          {/* Layer 2: Floating Low Attendance Alert (Bottom Right) */}
          <div className="absolute -bottom-6 -right-4 bg-white/85 backdrop-blur-xl border border-slate-200/60 rounded-2xl p-3 shadow-lg hidden sm:flex items-center gap-2.5 z-20 animate-float pointer-events-none select-none max-w-[210px]" style={{ animationDelay: '-2s' }}>
            <div className="h-7 w-7 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-600 flex-shrink-0 text-sm">
              ⚠️
            </div>
            <div className="text-left leading-none">
              <div className="text-[10px] font-black text-slate-900">Defaulters Flagged</div>
              <span className="text-[8px] font-semibold text-slate-400">3 students alert sent</span>
            </div>
          </div>

          {/* Layer 3: Floating Uptime metrics badge (Top Right) */}
          <div className="absolute -top-6 -right-6 bg-slate-900/90 text-white rounded-2xl p-3 shadow-xl hidden sm:flex items-center gap-2.5 z-20 animate-float pointer-events-none select-none" style={{ animationDelay: '-1s' }}>
            <div className="h-6 w-6 rounded-lg bg-orange-500 flex items-center justify-center text-white text-xs font-bold">
              ✦
            </div>
            <div className="text-left leading-none">
              <div className="text-[9px] font-black uppercase text-orange-400">Core Schema</div>
              <span className="text-[8px] font-bold text-slate-300">ISOLATED VAULT</span>
            </div>
          </div>
        </div>
      </section>
      </div>


      {/* Infinite Features Marquee */}
      <section className="bg-white border-y border-slate-200/60 py-6 overflow-hidden select-none relative z-20">
        <div className="w-full flex">
          <div className="flex animate-scrollMarquee whitespace-nowrap gap-16 text-slate-400 text-xs font-black uppercase tracking-widest items-center">
            <span className="flex items-center gap-2 text-slate-900">✦ SCHEMA ISOLATED DATABASE</span>
            <span className="flex items-center gap-2 text-orange-600">✦ STAFF BIOMETRIC LOGINS</span>
            <span className="flex items-center gap-2 text-slate-900">✦ REPORTLAB PDF EXPORTS</span>
            <span className="flex items-center gap-2 text-orange-600">✦ UNLIMITED STUDENTS & STAFF</span>
            <span className="flex items-center gap-2 text-slate-900">✦ DEPARTMENTS & HOD WORKFLOWS</span>
            <span className="flex items-center gap-2 text-orange-600">✦ LEAVE APPROVAL SYSTEM</span>
            <span className="flex items-center gap-2 text-slate-900">✦ DETAILED ATTENDANCE CALENDARS</span>

            {/* Repeated set for seamless marquee scroll loop */}
            <span className="flex items-center gap-2 text-slate-900">✦ SCHEMA ISOLATED DATABASE</span>
            <span className="flex items-center gap-2 text-orange-600">✦ STAFF BIOMETRIC LOGINS</span>
            <span className="flex items-center gap-2 text-slate-900">✦ REPORTLAB PDF EXPORTS</span>
            <span className="flex items-center gap-2 text-orange-600">✦ UNLIMITED STUDENTS & STAFF</span>
            <span className="flex items-center gap-2 text-slate-900">✦ DEPARTMENTS & HOD WORKFLOWS</span>
            <span className="flex items-center gap-2 text-orange-600">✦ LEAVE APPROVAL SYSTEM</span>
            <span className="flex items-center gap-2 text-slate-900">✦ DETAILED ATTENDANCE CALENDARS</span>
          </div>
        </div>
      </section>

      {/* Step-by-Step Setup Flow */}
      <section id="how-it-works" className="relative z-10 py-6 bg-white border-y border-slate-200/60 px-6">
        <div className="max-w-7xl mx-auto space-y-5">
          <div className="text-center space-y-4 max-w-2xl mx-auto r">
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900">
              Deploy Your Campus Portal in minutes
            </h2>
            <p className="text-slate-600 font-medium">
              Setup is completely automated. Four simple steps to transition your institution to smart tracking.
            </p>
            <p className="text-xs text-orange-600 font-bold bg-orange-50 inline-block px-3 py-1 rounded-full border border-orange-100 animate-pulse">
              Interactive: Drag any card to move it around! Double click to reset.
            </p>
          </div>

          <div
            className="grid grid-cols-1 md:grid-cols-4 gap-8 relative select-none"
            onMouseMove={onDragMove}
            onMouseUp={onEndDrag}
            onMouseLeave={onEndDrag}
            onTouchMove={onDragMove}
            onTouchEnd={onEndDrag}
          >
            {/* Responsive Animated Connecting Path laser */}
            <div className="absolute top-12 left-6 right-6 h-1 hidden md:block z-0 pointer-events-none">
              <svg className="w-full h-2 overflow-visible" fill="none">
                <line
                  x1="5%"
                  y1="50%"
                  x2="95%"
                  y2="50%"
                  stroke="url(#timelineGradient)"
                  strokeWidth="2"
                  strokeDasharray="6, 6"
                />
                <line
                  x1="5%"
                  y1="50%"
                  x2="95%"
                  y2="50%"
                  stroke="#ea580c"
                  strokeWidth="2.5"
                  strokeDasharray="30 200"
                  strokeDashoffset="0"
                  style={{ animation: 'marquee 8s linear infinite' }}
                />
                <defs>
                  <linearGradient id="timelineGradient" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#ea580c" stopOpacity="0.3" />
                    <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0.3" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            {/* Step 1 */}
            <div className="r z-10">
              <div
                className="card-premium rounded-3xl p-6 shadow-md hover:shadow-lg transition-shadow duration-300 text-left relative cursor-grab active:cursor-grabbing flex flex-col gap-4 min-h-[220px] shine-sweep"
                style={{
                  transform: `translate(${cardPositions[0].x}px, ${cardPositions[0].y}px)`,
                  zIndex: activeDragIdx === 0 ? 50 : 10,
                  transition: activeDragIdx === 0 ? 'none' : 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
                }}
                onMouseDown={(e) => onStartDrag(e, 0)}
                onTouchStart={(e) => onStartDrag(e, 0)}
                onMouseMove={handleCardMouseMove}
                onMouseLeave={handleCardMouseLeave}
                onDoubleClick={() => resetCard(0)}
                title="Drag me! Double click to reset."
              >
                <div className="h-10 w-10 rounded-xl bg-orange-600 text-white font-black text-lg flex items-center justify-center shadow-md shadow-orange-600/10">
                  1
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-slate-900">Sign Up</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Register your institution with custom subpaths. Instant backend database schema partition begins automatically.
                  </p>
                </div>
              </div>
            </div>

            {/* Step 2 */}
            <div className="r z-10">
              <div
                className="card-premium rounded-3xl p-6 shadow-md hover:shadow-lg transition-shadow duration-300 text-left relative cursor-grab active:cursor-grabbing flex flex-col gap-4 min-h-[220px] shine-sweep"
                style={{
                  transform: `translate(${cardPositions[1].x}px, ${cardPositions[1].y}px)`,
                  zIndex: activeDragIdx === 1 ? 50 : 10,
                  transition: activeDragIdx === 1 ? 'none' : 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
                }}
                onMouseDown={(e) => onStartDrag(e, 1)}
                onTouchStart={(e) => onStartDrag(e, 1)}
                onMouseMove={handleCardMouseMove}
                onMouseLeave={handleCardMouseLeave}
                onDoubleClick={() => resetCard(1)}
                title="Drag me! Double click to reset."
              >
                <div className="h-10 w-10 rounded-xl bg-orange-500 text-white font-black text-lg flex items-center justify-center shadow-md shadow-orange-500/10">
                  2
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-slate-900">Setup Roles</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Log in as Admin, create department heads (HODs) and teachers. Customize your college logo and page backgrounds.
                  </p>
                </div>
              </div>
            </div>

            {/* Step 3 */}
            <div className="r z-10">
              <div
                className="card-premium rounded-3xl p-6 shadow-md hover:shadow-lg transition-shadow duration-300 text-left relative cursor-grab active:cursor-grabbing flex flex-col gap-4 min-h-[220px] shine-sweep"
                style={{
                  transform: `translate(${cardPositions[2].x}px, ${cardPositions[2].y}px)`,
                  zIndex: activeDragIdx === 2 ? 50 : 10,
                  transition: activeDragIdx === 2 ? 'none' : 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
                }}
                onMouseDown={(e) => onStartDrag(e, 2)}
                onTouchStart={(e) => onStartDrag(e, 2)}
                onMouseMove={handleCardMouseMove}
                onMouseLeave={handleCardMouseLeave}
                onDoubleClick={() => resetCard(2)}
                title="Drag me! Double click to reset."
              >
                <div className="h-10 w-10 rounded-xl bg-amber-500 text-white font-black text-lg flex items-center justify-center shadow-md shadow-amber-500/10">
                  3
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-slate-900">Bulk Import</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    HODs import classes, curriculum lists, and students in bulk via simple copy-paste grids.
                  </p>
                </div>
              </div>
            </div>

            {/* Step 4 */}
            <div className="r z-10">
              <div
                className="card-premium rounded-3xl p-6 shadow-md hover:shadow-lg transition-shadow duration-300 text-left relative cursor-grab active:cursor-grabbing flex flex-col gap-4 min-h-[220px] shine-sweep"
                style={{
                  transform: `translate(${cardPositions[3].x}px, ${cardPositions[3].y}px)`,
                  zIndex: activeDragIdx === 3 ? 50 : 10,
                  transition: activeDragIdx === 3 ? 'none' : 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
                }}
                onMouseDown={(e) => onStartDrag(e, 3)}
                onTouchStart={(e) => onStartDrag(e, 3)}
                onMouseMove={handleCardMouseMove}
                onMouseLeave={handleCardMouseLeave}
                onDoubleClick={() => resetCard(3)}
                title="Drag me! Double click to reset."
              >
                <div className="h-10 w-10 rounded-xl bg-emerald-500 text-white font-black text-lg flex items-center justify-center shadow-md shadow-emerald-500/10">
                  4
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-slate-900">Mark & Track</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Teachers mark attendance in seconds. System auto-calculates percentages, alerts low attendance, and outputs reports.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic Tabbed Portals Section */}
      <section id="portals" className="relative z-10 py-8 max-w-7xl mx-auto px-6">
        <div className="space-y-5">
          <div className="text-center space-y-4 max-w-2xl mx-auto r">
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900">
              Structured Roles for Absolute Clarity
            </h2>
            <p className="text-slate-600 font-medium">
              Click through the tabs below to explore the custom dashboard panels and feature lists available to each user role.
            </p>
          </div>

          {/* Interactive tabs bar */}
          <div className="flex flex-wrap justify-center gap-3 border-b border-slate-200 pb-3 r">
            {Object.keys(tabsData).map((key) => {
              const tab = tabsData[key];
              const Icon = tab.icon;
              return (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`flex items-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-bold transition-all duration-300 active:scale-95 ${activeTab === key
                      ? 'bg-orange-600 text-white shadow-md shadow-orange-600/15 scale-105 border border-orange-500'
                      : 'bg-white/80 hover:bg-slate-50 text-slate-600 border border-slate-200/80 backdrop-blur-sm'
                    }`}
                >
                  <Icon size={16} />
                  <span className="capitalize">{key} Portal</span>
                </button>
              );
            })}
          </div>

          {/* Interactive display area */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center card-premium rounded-3xl p-5 sm:p-8 lg:p-12 shadow-lg r">
            {/* Left Column (Text description) */}
            <div key={activeTab} className="lg:col-span-6 space-y-6 text-left animate-fadeInUp">
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${activeTabData.color}`}>
                {activeTabData.role}
              </span>
              <h3 className="text-2xl lg:text-3xl font-extrabold text-slate-900 leading-tight">
                {activeTabData.title}
              </h3>
              <p className="text-slate-600 text-sm lg:text-base leading-relaxed">
                {activeTabData.description}
              </p>

              <ul className="space-y-3.5 pt-2">
                {activeTabData.bullets.map((bullet, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-slate-700">
                    <CheckCircle size={16} className="text-orange-500 mt-0.5 flex-shrink-0" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right Column (Illustrative image) */}
            <div key={activeTab + '-img'} className="lg:col-span-6 relative animate-fadeInUp">
              <div className="absolute -inset-1 rounded-2xl bg-orange-100/50 opacity-40 blur-xl z-0"></div>
              <div className="relative border border-slate-100 bg-slate-50 rounded-2xl p-2 z-10 shadow-inner overflow-hidden max-h-[360px] flex items-center justify-center">
                <img
                  src={activeTabData.image}
                  alt={activeTabData.title}
                  className="w-full h-auto object-contain rounded-lg animate-float"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Live Showcase Simulator Section */}
      <section id="simulator-showcase" className="relative z-10 py-8 bg-slate-50 border-t border-slate-200/60 px-6">
        <div className="max-w-7xl mx-auto space-y-5">
          <div className="text-center space-y-4 max-w-2xl mx-auto r">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-100 border border-orange-200 text-orange-700 text-xs font-black uppercase tracking-wider select-none">
              Interactive System Showcase
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 leading-tight">
              Realtime Operation Stream
            </h2>
            <p className="text-slate-600 font-medium">
              See Attendly's core backend sync engine and neural facial biometric check-in running in simulated real-time.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left side controller cards */}
            <div className="lg:col-span-5 space-y-4 text-left r-l">
              {[
                {
                  id: 'scanner',
                  title: 'Biometric Scanner',
                  badge: 'Direct Match Engine',
                  desc: 'Run neural-network facial scanning inside the browser. Trainees register roll calls in milliseconds.',
                  icon: Camera,
                  color: 'text-orange-600 bg-orange-50 border-orange-100'
                },
                {
                  id: 'logs',
                  title: 'Live Activity Audit Logs',
                  badge: 'Realtime Server Feed',
                  desc: 'Track system activity as it happens. Every check-in, tenant log, and security update is streamed.',
                  icon: Server,
                  color: 'text-blue-600 bg-blue-50 border-blue-100'
                },
                {
                  id: 'sync',
                  title: 'Offline Sync Engine',
                  badge: 'Network Fault-Tolerance',
                  desc: 'Local browser storage logs scan events during offline states and pushes queue once network connects.',
                  icon: RefreshCw,
                  color: 'text-emerald-600 bg-emerald-50 border-emerald-100'
                },
                {
                  id: 'security',
                  title: 'Isolated Schema Vault',
                  badge: 'Multi-Tenant Security',
                  desc: 'Every college maintains its own database schema partition. Complete isolated data safety.',
                  icon: Shield,
                  color: 'text-purple-600 bg-purple-50 border-purple-100'
                }
              ].map((item) => {
                const Icon = item.icon;
                const isSelected = simulatorTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setSimulatorTab(item.id)}
                    className={`w-full p-5 rounded-3xl text-left border transition-all duration-300 flex items-start gap-4 hover:-translate-y-1 hover:shadow-lg ${isSelected
                        ? 'bg-white border-orange-500 shadow-md shadow-orange-500/5 ring-1 ring-orange-500/10'
                        : 'bg-white/50 border-slate-200/60 hover:bg-white'
                      }`}
                  >
                    <div className={`p-3 rounded-2xl border flex-shrink-0 ${item.color}`}>
                      <Icon size={20} className={isSelected && item.id === 'sync' ? 'animate-spin' : ''} />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-900">{item.title}</span>
                        <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-500 border border-slate-200/60">
                          {item.badge}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 font-medium leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right side live interactive dashboard frame mockup */}
            <div className="lg:col-span-7 relative r-r">
              <div className="absolute -inset-2 rounded-3xl bg-gradient-to-tr from-orange-500 to-amber-400 opacity-20 blur-3xl z-0"></div>

              {/* Browser frame */}
              <div
                className="relative bg-slate-950 border border-slate-800 rounded-3xl shadow-2xl z-10 w-full overflow-hidden flex flex-col font-mono text-left lg:aspect-[16/10] min-h-[340px] md:min-h-[380px] lg:min-h-0"
                onMouseMove={handleCardMouseMove}
                onMouseLeave={handleCardMouseLeave}
              >
                {/* Header bar */}
                <div className="bg-slate-900 px-4 py-3.5 border-b border-slate-800 flex items-center justify-between select-none">
                  <div className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-red-500/80"></span>
                    <span className="h-3 w-3 rounded-full bg-yellow-500/80"></span>
                    <span className="h-3 w-3 rounded-full bg-green-500/80"></span>
                  </div>
                  <div className="bg-slate-950 px-4 py-1 rounded-md text-[10px] text-slate-500 border border-slate-800/80 flex items-center gap-2.5 font-bold">
                    <span className="h-1.5 w-1.5 rounded-full bg-orange-500 animate-ping"></span>
                    <span>app.attendly.com/t/mit-coe/simulator</span>
                  </div>
                  <div className="w-12"></div>
                </div>

                {/* Simulated views inside browser window */}
                <div className="p-6 flex-grow flex flex-col justify-between relative bg-slate-950 bg-gridMove text-white">

                  {/* View 1: Biometric Face Scanner */}
                  {simulatorTab === 'scanner' && (
                    <div className="flex-grow flex flex-col md:flex-row gap-6 items-center justify-center animate-scaleUp">
                      {/* Webcam viewport */}
                      <div className="relative h-44 w-44 rounded-2xl border-2 border-orange-500/40 overflow-hidden bg-slate-900 flex items-center justify-center shadow-lg shadow-orange-500/5 group">
                        {/* Grid lines */}
                        <div className="absolute inset-0 bg-transparent animate-gridMove"></div>
                        <div className="absolute inset-2 border border-slate-700/20 rounded-lg pointer-events-none"></div>

                        {/* Custom Animated Silhouette */}
                        <div className="relative h-28 w-28 text-orange-500/25 flex items-center justify-center z-10 transition-all scale-105">
                          <Users size={96} className="text-orange-500/20" />
                          <div className="absolute inset-0 border border-orange-500/35 rounded-full animate-pulse"></div>
                          {/* Face lock box */}
                          <div className="absolute top-2 left-2 right-2 bottom-2 border-2 border-dashed border-orange-500/70 rounded-2xl animate-pulse flex items-center justify-center">
                            <span className="absolute -top-1 -left-1 w-3 h-3 border-t-2 border-l-2 border-orange-500"></span>
                            <span className="absolute -top-1 -right-1 w-3 h-3 border-t-2 border-r-2 border-orange-500"></span>
                            <span className="absolute -bottom-1 -left-1 w-3 h-3 border-b-2 border-l-2 border-orange-500"></span>
                            <span className="absolute -bottom-1 -right-1 w-3 h-3 border-b-2 border-r-2 border-orange-500"></span>
                          </div>
                        </div>

                        {/* Bounding target grids */}
                        <div className="absolute inset-x-8 top-1/2 h-0.5 bg-orange-500/30 pointer-events-none"></div>
                        <div className="absolute inset-y-8 left-1/2 w-0.5 bg-orange-500/30 pointer-events-none"></div>

                        {/* Scanner Laser Bar */}
                        <div className="absolute left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-orange-500 to-transparent shadow-[0_0_15px_rgba(249,115,22,0.8)] animate-laserSweep z-20"></div>

                        {/* Tracking Dot indicators */}
                        <div className="absolute top-[20%] left-[30%] h-1.5 w-1.5 rounded-full bg-orange-400 animate-ping"></div>
                        <div className="absolute bottom-[25%] right-[25%] h-1.5 w-1.5 rounded-full bg-orange-400 animate-ping" style={{ animationDelay: '0.5s' }}></div>
                        <div className="absolute top-[40%] right-[30%] h-1.5 w-1.5 rounded-full bg-orange-400 animate-ping" style={{ animationDelay: '0.9s' }}></div>
                      </div>

                      {/* Details output */}
                      <div className="space-y-4 text-left font-mono">
                        <div className="space-y-1.5">
                          <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Active Device: Trainee WebCam</div>
                          <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Status: <span className="text-orange-500 animate-pulse font-black">Neural Scanning...</span></div>
                        </div>

                        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 min-w-[220px] shadow-inner space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            <span className="text-xs font-bold text-slate-400">Match Verification</span>
                          </div>
                          <div>
                            <div className="text-sm font-black text-white">{simulatorTrainees[traineeIndex].name}</div>
                            <div className="text-[10px] text-slate-400 font-semibold">{simulatorTrainees[traineeIndex].role}</div>
                          </div>
                          <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-[10px]">
                            <span className="text-slate-500 font-bold">Accuracy Match:</span>
                            <span className="text-emerald-500 font-black">{simulatorTrainees[traineeIndex].match}%</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* View 2: Live Activity Audit Logs */}
                  {simulatorTab === 'logs' && (
                    <div className="flex-grow flex flex-col justify-between animate-scaleUp">
                      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex-grow font-mono text-xs overflow-y-auto max-h-[220px] custom-scrollbar text-slate-300 space-y-1.5">
                        {simulatorLogs.map((log, idx) => {
                          const isSuccess = log.includes('SUCCESS');
                          return (
                            <div key={idx} className="flex gap-2 items-start">
                              <span className="text-orange-500 select-none font-bold">&gt;</span>
                              <span className={isSuccess ? 'text-emerald-400 font-semibold' : ''}>
                                {isSuccess && <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 mr-2 animate-pulse"></span>}
                                {log}
                              </span>
                            </div>
                          );
                        })}
                        <div className="flex gap-2 items-center">
                          <span className="text-orange-500 select-none font-bold">&gt;</span>
                          <span className="h-4 w-2 bg-orange-500 animate-terminalBlink"></span>
                        </div>
                      </div>
                      <div className="pt-3 text-[10px] text-slate-500 font-semibold text-left">
                        Realtime superadmin audit tracking channel is active.
                      </div>
                    </div>
                  )}

                  {/* View 3: Offline Sync Engine */}
                  {simulatorTab === 'sync' && (
                    <div className="flex-grow flex flex-col justify-center items-center gap-6 animate-scaleUp">
                      <div className="flex items-center gap-8 justify-center w-full">
                        {/* Device Node */}
                        <div className="flex flex-col items-center gap-2">
                          <div className="h-16 w-16 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-center relative shadow-md">
                            <Users size={24} className="text-slate-400" />
                            <span className="absolute -top-1 -right-1 bg-yellow-500 text-slate-950 font-black text-[9px] px-1.5 py-0.5 rounded-full select-none animate-pulse">4 Queue</span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-bold">Local Device</span>
                        </div>

                        {/* Connecting Line Sync Animation */}
                        <div className="relative flex-grow max-w-[120px] h-1 bg-slate-800 rounded">
                          <div className="absolute inset-0 bg-gradient-to-r from-yellow-500 via-emerald-500 to-orange-500 rounded animate-pulse"></div>
                          {/* Sync dot */}
                          <div className="absolute top-1/2 left-0 h-2 w-2 bg-emerald-400 rounded-full transform -translate-y-1/2 shadow-[0_0_10px_#10b981] animate-ping" style={{ animationDuration: '2s' }}></div>
                        </div>

                        {/* Superadmin Cloud Node */}
                        <div className="flex flex-col items-center gap-2">
                          <div className="h-16 w-16 bg-orange-600/10 border border-orange-500/20 rounded-2xl flex items-center justify-center relative shadow-lg shadow-orange-500/5">
                            <Server size={24} className="text-orange-500 animate-pulse" />
                            <span className="absolute -top-1 -right-1 bg-emerald-500 text-white font-black text-[9px] px-1.5 py-0.5 rounded-full select-none">Sync OK</span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-bold">SaaS Backend</span>
                        </div>
                      </div>

                      <div className="bg-slate-900 border border-slate-800 rounded-2xl px-5 py-3 text-xs leading-relaxed max-w-sm text-center">
                        <span className="font-extrabold text-orange-500">Auto-Recovery Active:</span> Connection restored. Synchronizing 4 records from queue to Cloud Postgres DB.
                      </div>
                    </div>
                  )}

                  {/* View 4: Isolated Schema Vault */}
                  {simulatorTab === 'security' && (
                    <div className="flex-grow flex flex-col justify-center items-center gap-6 animate-scaleUp">
                      <div className="grid grid-cols-3 gap-3 sm:gap-6 max-w-md w-full">
                        {[
                          { name: 'MIT College', schema: 'mit_coe_db', lock: true, color: 'text-orange-500 border-orange-500/20' },
                          { name: 'Stanford Acad', schema: 'stanford_db', lock: true, color: 'text-emerald-500 border-emerald-500/20' },
                          { name: 'Delhi Univ', schema: 'delhi_db', lock: true, color: 'text-blue-500 border-blue-500/20' }
                        ].map((sch, idx) => (
                          <div key={idx} className={`bg-slate-900/80 border rounded-2xl p-2 sm:p-4 text-center space-y-3 relative overflow-hidden ${sch.color}`}>
                            <div className="flex justify-center">
                              <Lock size={20} className="animate-pulse" />
                            </div>
                            <div>
                              <div className="text-[10px] font-black text-white">{sch.name}</div>
                              <div className="text-[8px] text-slate-500 font-bold uppercase tracking-wider font-mono pt-0.5">{sch.schema}</div>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="bg-slate-900 border border-slate-800 rounded-2xl px-5 py-3 text-xs leading-relaxed max-w-sm text-center">
                        <span className="font-extrabold text-emerald-500">Logical Firewalls:</span> Shared hardware, absolute data segregation. Zero leakage between organization schemas.
                      </div>
                    </div>
                  )}

                  {/* Simulator footer statistics overlay */}
                  <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-500 font-bold uppercase tracking-wider select-none">
                    <div className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                      <span>Connection: Secured SSL</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span>Server Ping: 14ms</span>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic FAQ Accordions */}
      <section id="faq" className="relative z-10 py-8 bg-white border-t border-slate-200/60 px-6">
        <div className="max-w-4xl mx-auto space-y-5">
          <div className="text-center space-y-4 max-w-2xl mx-auto r">
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900">
              Frequently Asked Questions
            </h2>
            <p className="text-slate-600 font-medium">
              Have doubts? Find quick answers regarding security, daily staff face check-ins, and deployment details.
            </p>
          </div>

          <div className="space-y-4">
            {faqData.map((faq, index) => (
              <div
                key={index}
                className="card-premium border border-slate-200/70 rounded-2xl overflow-hidden transition-all duration-300 r"
              >
                <button
                  onClick={() => toggleFaq(index)}
                  className="w-full px-6 py-5 flex items-center justify-between text-left font-bold text-slate-900 hover:text-orange-600 transition-colors text-base"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    size={18}
                    className={`text-slate-400 transition-transform duration-300 ${openFaq === index ? 'transform rotate-180 text-orange-500' : ''
                      }`}
                  />
                </button>
                <div
                  className={`px-6 overflow-hidden transition-all duration-300 ease-in-out ${openFaq === index ? 'pb-6 max-h-40 opacity-100' : 'max-h-0 opacity-0'
                    }`}
                >
                  <p className="text-sm text-slate-600 leading-relaxed border-t border-slate-200/50 pt-4">
                    {faq.a}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="relative z-10 py-8 max-w-7xl mx-auto px-6">
        <div className="space-y-5">
          <div className="text-center space-y-4 max-w-2xl mx-auto r">
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900">
              Flexible SaaS Pricing
            </h2>
            <p className="text-slate-600 font-medium">
              Choose the perfect fit for your institution's size. Setup takes less than 2 minutes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
            {/* Starter Plan */}
            <div
              className="card-premium p-6 sm:p-8 rounded-3xl shadow-md flex flex-col justify-between transition-all duration-300 text-left r shine-sweep"
              onMouseMove={handleCardMouseMove}
              onMouseLeave={handleCardMouseLeave}
            >
              <div>
                <h4 className="text-slate-400 font-bold text-xs uppercase tracking-wider mb-2">Starter / Trial</h4>
                <div className="flex items-baseline gap-2 mb-6">
                  <span className="text-4xl font-black text-slate-900">$0</span>
                  <span className="text-slate-400 text-sm font-semibold">/ month</span>
                </div>
                <p className="text-xs text-slate-600 mb-6 leading-relaxed">
                  Best for testing, small departments, or colleges evaluating face attendance tracking.
                </p>
                <ul className="space-y-4 text-xs text-slate-700 mb-8 font-medium">
                  <li className="flex items-center gap-2">✓ Up to 100 Students</li>
                  <li className="flex items-center gap-2">✓ 1 HOD + 5 Teachers</li>
                  <li className="flex items-center gap-2">✓ Staff face recognition logins</li>
                  <li className="flex items-center gap-2">✓ Standard PDF exports</li>
                </ul>
              </div>
              <button
                onClick={() => navigate('/signup?plan=starter')}
                className="w-full py-3.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm transition-all hover:scale-[1.02] active:scale-98 animate-pulseGlow"
              >
                Sign Up Free
              </button>
            </div>

            {/* Institution Pro (Recommended) */}
            <div className="relative flex flex-col h-full r">
              <div className="absolute top-0 right-6 transform -translate-y-1/2 bg-orange-600 text-white px-3 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider select-none animate-pulse z-20">
                Recommended
              </div>
              <div
                className="card-premium p-6 sm:p-8 rounded-3xl border-2 border-orange-500 shadow-xl flex flex-col justify-between flex-grow text-left shine-sweep"
                onMouseMove={handleCardMouseMove}
                onMouseLeave={handleCardMouseLeave}
              >
                <div>
                  <h4 className="text-orange-600 font-bold text-xs uppercase tracking-wider mb-2">Pro Monthly</h4>
                  <div className="flex items-baseline gap-2 mb-6">
                    <span className="text-4xl font-black text-slate-900">$99</span>
                    <span className="text-slate-400 text-sm font-semibold">/ month</span>
                  </div>
                  <p className="text-xs text-slate-600 mb-6 leading-relaxed">
                    Engineered to scale for entire schools, colleges, and full academic institutes.
                  </p>
                  <ul className="space-y-4 text-xs text-slate-700 mb-8 font-medium">
                    <li className="flex items-center gap-2 text-orange-600 font-bold">✓ Unlimited Students & staff</li>
                    <li className="flex items-center gap-2">✓ Unlimited HODs & Departments</li>
                    <li className="flex items-center gap-2">✓ Custom Branding & Logos</li>
                    <li className="flex items-center gap-2">✓ Custom backgrounds</li>
                  </ul>
                </div>
                <button
                  onClick={() => navigate('/signup?plan=pro&duration=monthly')}
                  className="w-full py-3.5 rounded-full bg-gradient-to-r from-orange-600 to-amber-500 hover:shadow-[0_12px_35px_rgba(234,88,12,0.25)] hover:scale-105 active:scale-95 transition-all text-white font-extrabold text-sm animate-pulseGlow"
                >
                  Deploy Now
                </button>
              </div>
            </div>

            {/* Pro Yearly */}
            <div className="relative flex flex-col h-full r">
              <div className="absolute top-0 right-6 transform -translate-y-1/2 bg-emerald-600 text-white px-3 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider select-none animate-pulse z-20">
                Best Value
              </div>
              <div
                className="card-premium p-6 sm:p-8 rounded-3xl border-2 border-emerald-500 shadow-xl flex flex-col justify-between flex-grow text-left shine-sweep"
                onMouseMove={handleCardMouseMove}
                onMouseLeave={handleCardMouseLeave}
              >
                <div>
                  <h4 className="text-emerald-600 font-bold text-xs uppercase tracking-wider mb-2">Pro Yearly</h4>
                  <div className="flex items-baseline gap-2 mb-6">
                    <span className="text-4xl font-black text-slate-900">$499</span>
                    <span className="text-slate-400 text-sm font-semibold">/ year</span>
                  </div>
                  <p className="text-xs text-slate-600 mb-6 leading-relaxed">
                    Get full access to all premium features at a highly discounted rate (saves ~58%).
                  </p>
                  <ul className="space-y-4 text-xs text-slate-700 mb-8 font-medium">
                    <li className="flex items-center gap-2 text-emerald-600 font-bold">✓ Save $689 over monthly</li>
                    <li className="flex items-center gap-2">✓ Unlimited Students & staff</li>
                    <li className="flex items-center gap-2">✓ Unlimited HODs & Departments</li>
                    <li className="flex items-center gap-2">✓ Custom Branding & Logos</li>
                  </ul>
                </div>
                <button
                  onClick={() => navigate('/signup?plan=pro&duration=yearly')}
                  className="w-full py-3.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 hover:shadow-[0_12px_35px_rgba(16,185,129,0.25)] hover:scale-105 active:scale-95 transition-all text-white font-extrabold text-sm animate-pulseGlow"
                >
                  Deploy Yearly
                </button>
              </div>
            </div>

            {/* Enterprise Plan */}
            <div
              className="card-premium p-6 sm:p-8 rounded-3xl shadow-md flex flex-col justify-between transition-all duration-300 text-left r shine-sweep"
              onMouseMove={handleCardMouseMove}
              onMouseLeave={handleCardMouseLeave}
            >
              <div>
                <h4 className="text-slate-400 font-bold text-xs uppercase tracking-wider mb-2">University Custom</h4>
                <div className="flex items-baseline gap-2 mb-6">
                  <span className="text-3xl font-black text-slate-900">Custom</span>
                </div>
                <p className="text-xs text-slate-600 mb-6 leading-relaxed">
                  Tailored integration support, active custom domains, and dedicated database clusters.
                </p>
                <ul className="space-y-4 text-xs text-slate-700 mb-8 font-medium">
                  <li className="flex items-center gap-2">✓ Multiple campus networks</li>
                  <li className="flex items-center gap-2">✓ Dedicated AWS/PgSQL instance</li>
                  <li className="flex items-center gap-2">✓ SSO Integration support</li>
                  <li className="flex items-center gap-2">✓ 24/7 SLA Guarantee</li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => setIsCustomModalOpen(true)}
                className="w-full py-3.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm transition-all block text-center hover:scale-[1.02] active:scale-98"
              >
                Contact Sales
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="relative z-10 py-8 bg-slate-50 border-t border-slate-200/60 px-6">
        <div className="max-w-7xl mx-auto space-y-5">
          <div className="text-center space-y-4 max-w-2xl mx-auto r">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-100 border border-orange-200 text-orange-700 text-xs font-black uppercase tracking-wider">
              Core Capabilities
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900">
              Packed with Powerful Features
            </h2>
            <p className="text-slate-600 font-medium leading-relaxed">
              Everything you need to automate attendance, analyze schedules, and export reports for your institution.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Feature 1: Biometric Face Scanner */}
            <div
              className="card-premium rounded-3xl p-8 shadow-sm transition-all duration-300 text-left flex flex-col justify-between min-h-[250px] r shine-sweep"
              onMouseMove={handleCardMouseMove}
              onMouseLeave={handleCardMouseLeave}
            >
              <div className="space-y-4">
                <div className="h-12 w-12 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-orange-600 flex items-center justify-center shadow-sm w-fit">
                  <Camera size={22} />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-slate-900">Staff Biometric Check-In</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Allows educators and departmental staff to clock in daily using secure local browser face recognition. Secure matching runs directly via webcams with zero external hardware setup.
                  </p>
                </div>
              </div>
            </div>

            {/* Feature 2: Defaulter Sheets & Analytics */}
            <div
              className="card-premium rounded-3xl p-8 shadow-sm transition-all duration-300 text-left flex flex-col justify-between min-h-[250px] r shine-sweep"
              onMouseMove={handleCardMouseMove}
              onMouseLeave={handleCardMouseLeave}
            >
              <div className="space-y-4">
                <div className="h-12 w-12 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-orange-600 flex items-center justify-center shadow-sm w-fit">
                  <TrendingUp size={22} />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-slate-900">Defaulter Sheets & Alerts</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Instantly identify and flag low-attendance students falling below your target threshold (default 75%) with automated alert flags and 30-day graphs.
                  </p>
                </div>
              </div>
            </div>

            {/* Feature 3: Branded PDF Exports */}
            <div
              className="card-premium rounded-3xl p-8 shadow-sm transition-all duration-300 text-left flex flex-col justify-between min-h-[250px] r shine-sweep"
              onMouseMove={handleCardMouseMove}
              onMouseLeave={handleCardMouseLeave}
            >
              <div className="space-y-4">
                <div className="h-12 w-12 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-orange-600 flex items-center justify-center shadow-sm w-fit">
                  <FileText size={22} />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-slate-900">Branded PDF & CSV Exports</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Generate elegant, print-ready PDFs (leveraging ReportLab styles) and raw CSV spreadsheets of daily or semester registers for effortless record-keeping.
                  </p>
                </div>
              </div>
            </div>

            {/* Feature 4: Role-Based Portals */}
            <div
              className="card-premium rounded-3xl p-8 shadow-sm transition-all duration-300 text-left flex flex-col justify-between min-h-[250px] r shine-sweep"
              onMouseMove={handleCardMouseMove}
              onMouseLeave={handleCardMouseLeave}
            >
              <div className="space-y-4">
                <div className="h-12 w-12 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-orange-600 flex items-center justify-center shadow-sm w-fit">
                  <Users size={22} />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-slate-900">Role-Based Portals</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Clean, dedicated dashboards tailored specifically for Admins (global settings), HODs (managers), Teachers (mark roll-calls), and Students (track percentages).
                  </p>
                </div>
              </div>
            </div>

            {/* Feature 5: Timetable Manager */}
            <div
              className="card-premium rounded-3xl p-8 shadow-sm transition-all duration-300 text-left flex flex-col justify-between min-h-[250px] r shine-sweep"
              onMouseMove={handleCardMouseMove}
              onMouseLeave={handleCardMouseLeave}
            >
              <div className="space-y-4">
                <div className="h-12 w-12 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-orange-600 flex items-center justify-center shadow-sm w-fit">
                  <Calendar size={22} />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-slate-900">Timetable & Schedule Grid</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Establish department weekly routines on a visual scheduler grid. Daily classes are highlighted automatically on teacher and student logs.
                  </p>
                </div>
              </div>
            </div>

            {/* Feature 6: Leave Approval Workflow */}
            <div
              className="card-premium rounded-3xl p-8 shadow-sm transition-all duration-300 text-left flex flex-col justify-between min-h-[250px] r shine-sweep"
              onMouseMove={handleCardMouseMove}
              onMouseLeave={handleCardMouseLeave}
            >
              <div className="space-y-4">
                <div className="h-12 w-12 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-orange-600 flex items-center justify-center shadow-sm w-fit">
                  <CheckCircle size={22} />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-slate-900">Leave Approval Workflow</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Allow faculty and students to submit digital leaves with date range specifications, which automatically route to HOD and Admin panels for quick review and authorization.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Bottom Banner */}
      <section className="relative z-10 py-6 px-6 max-w-7xl mx-auto r">
        <div className="bg-gradient-to-r from-orange-600 via-amber-500 to-orange-600 animate-text-gradient rounded-3xl p-10 md:p-16 text-center text-white space-y-6 shadow-2xl relative overflow-hidden" style={{ backgroundSize: '200% auto' }}>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,_var(--tw-gradient-stops))] from-white/25 via-transparent to-transparent pointer-events-none"></div>
          <h2 className="text-3xl md:text-5xl font-black relative z-10 tracking-tight leading-tight select-none">
            Ready to upgrade your institute's attendance?
          </h2>
          <p className="text-sm md:text-base text-orange-50/90 max-w-lg mx-auto relative z-10 leading-relaxed font-semibold">
            Sign up today and get access to custom branding, daily staff face check-ins, and complete schema-isolated databases.
          </p>
          <div className="pt-4 relative z-10">
            <button
              onClick={() => navigate('/signup')}
              className="px-10 py-4.5 rounded-full bg-white hover:bg-orange-50 text-orange-600 font-extrabold shadow-lg hover:shadow-white/10 active:scale-95 hover:scale-105 transition-all text-base select-none animate-pulseGlow"
            >
              Get Started for Free
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="contact" className="relative z-10 border-t border-slate-200 bg-white px-6 pt-16 pb-8 text-slate-500 text-sm">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
          {/* Brand Column */}
          <div className="space-y-4 text-left">
            <div className="flex items-center gap-2">
              <img src="/collavio_favicon.svg" alt="Logo" className="h-6 w-auto object-contain" />
              <span className="font-extrabold text-slate-900 flex items-center text-lg">
                Att
                <img src="/collavio_favicon.svg" alt="e" className="h-3.5 w-auto mx-0.5 inline-block align-middle transform -rotate-12" />
                ndly
              </span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              State-of-the-art multi-tenant attendance SaaS. Automated database schema provisioning, real-time facial recognition, and secure campus workflows.
            </p>
            <div className="flex flex-col gap-2">
              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-50 border border-orange-100 text-[10px] font-bold text-orange-600 uppercase tracking-wider">
                  A Collavio Product
                </span>
              </div>
              <a
                href="https://www.linkedin.com/company/collavio"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-orange-600 hover:text-orange-700 transition-colors inline-flex items-center gap-1.5"
              >
                Connect on LinkedIn &rarr;
              </a>
            </div>
          </div>

          {/* Careers Column */}
          <div className="space-y-3 text-left">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Careers</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              We're looking for passionate developers and sales champions. Join our team to build next-generation campus software.
            </p>
            <div className="flex flex-col gap-1 text-xs">
              <span className="font-bold text-slate-800">We are hiring!</span>
              <a
                href="https://shakham.com/careers/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-orange-600 hover:text-orange-700 transition-colors font-semibold"
              >
                shakham.com/careers/ &rarr;
              </a>
            </div>
          </div>

          {/* Contact Column */}
          <div className="space-y-3 text-left">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Contact Us</h4>
            <ul className="space-y-2 text-xs text-slate-500">
              <li className="flex items-center gap-2">
                <span className="font-semibold text-slate-800">Email:</span>
                <a href="mailto:contact-us@shakham.com" className="text-orange-600 hover:text-orange-700 transition-colors">contact-us@shakham.com</a>
              </li>
              <li className="flex items-center gap-2">
                <span className="font-semibold text-slate-800">Helpline:</span> +91 8010055425
              </li>
              <li className="text-[11px] text-slate-400 mt-1.5 leading-normal">
                402, Shriram Krupa Apts, Neelkamal Society, Ganesh Nagar, Karve Nagar, Pune
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Footer Row */}
        <div className="max-w-7xl mx-auto border-t border-slate-100 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div>
            &copy; {new Date().getFullYear()} Attendly. All rights reserved. Built in partnership with Collavio.
          </div>
          <div className="flex gap-6">
            <button onClick={() => setIsSupportModalOpen(true)} className="text-orange-600 hover:text-orange-700 font-extrabold transition-colors">Contact Support 🛠️</button>
            <button onClick={() => toast.error('Privacy policy is not configured for the demo.', { duration: 3000 })} className="hover:text-slate-800 transition-colors">Privacy Policy</button>
            <button onClick={() => toast.error('Terms of Service are not configured for the demo.', { duration: 3000 })} className="hover:text-slate-800 transition-colors">Terms of Service</button>
          </div>
        </div>
      </footer>

      {/* Workspace Finder Modal */}
      {isWorkspaceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white/90 backdrop-blur-xl border border-white/40 rounded-3xl p-6 md:p-8 shadow-2xl max-w-md w-full text-left relative">
            <button
              onClick={() => setIsWorkspaceModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-lg hover:bg-slate-100 font-bold"
              aria-label="Close modal"
            >
              ✕
            </button>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Find Your Workspace</h3>
            <p className="text-slate-500 text-xs mb-6 leading-relaxed">
              Enter your college's unique subpath to go to its login portal.
            </p>
            <form onSubmit={handleWorkspaceSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">College Subpath / Slug</label>
                <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-500/10 transition-all">
                  <span className="text-slate-400 font-mono text-sm select-none">/t/</span>
                  <input
                    type="text"
                    value={inputSlug}
                    onChange={(e) => setInputSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                    placeholder="college-slug"
                    className="w-full bg-transparent border-none outline-none text-slate-950 font-medium text-sm ml-1"
                    autoFocus
                    required
                  />
                  <span className="text-slate-400 font-mono text-sm select-none">/login</span>
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="submit"
                  className="w-full bg-orange-600 hover:bg-orange-700 py-3 rounded-xl text-white font-extrabold transition-all text-sm shadow-md shadow-orange-600/10 active:scale-98"
                >
                  Go to Portal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsWorkspaceModalOpen(false);
                    handleStartDemo();
                  }}
                  disabled={loadingDemo}
                  className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 py-3 rounded-xl text-slate-700 font-bold transition-all text-sm active:scale-98 disabled:opacity-50"
                >
                  {loadingDemo ? 'Preparing Demo...' : 'Explore Demo Workspace'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Custom Plan inquiry Modal */}
      {isCustomModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white/90 backdrop-blur-xl border border-white/40 rounded-3xl p-5 md:p-6 shadow-2xl max-w-sm w-full text-left relative animate-scaleUp">
            <button
              onClick={() => {
                if (!submittingCustom) setIsCustomModalOpen(false);
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-lg hover:bg-slate-100 font-bold"
              aria-label="Close modal"
              disabled={submittingCustom}
            >
              ✕
            </button>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Request Custom Plan</h3>
            <p className="text-slate-500 text-xs mb-4 leading-relaxed">
              Tell us about your campus scale and custom requirements to receive a personalized quote.
            </p>
            <form onSubmit={handleCustomSubmit} className="space-y-3">
              {/* Contact Name */}
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">Contact Name *</label>
                <input
                  type="text"
                  value={customFormData.name}
                  onChange={(e) => setCustomFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Dr. Jane Doe"
                  className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-orange-500 text-slate-950 font-medium"
                  required
                  disabled={submittingCustom}
                />
              </div>

              {/* Email Address */}
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">Official Email Address *</label>
                <input
                  type="email"
                  value={customFormData.email}
                  onChange={(e) => setCustomFormData(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="e.g. dean@university.edu"
                  className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-orange-500 text-slate-950 font-medium"
                  required
                  disabled={submittingCustom}
                />
              </div>

              {/* Contact Number */}
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">Contact Number *</label>
                <input
                  type="tel"
                  value={customFormData.contact_number}
                  onChange={(e) => setCustomFormData(prev => ({ ...prev, contact_number: e.target.value }))}
                  placeholder="e.g. +91 98765 43210"
                  className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-orange-500 text-slate-950 font-medium"
                  required
                  disabled={submittingCustom}
                />
              </div>

              {/* College Name */}
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">Institution / College Name *</label>
                <input
                  type="text"
                  value={customFormData.institution_name}
                  onChange={(e) => setCustomFormData(prev => ({ ...prev, institution_name: e.target.value }))}
                  placeholder="e.g. Stanford University"
                  className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-orange-500 text-slate-950 font-medium"
                  required
                  disabled={submittingCustom}
                />
              </div>

              {/* Students Select */}
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">Estimated Students Count *</label>
                <select
                  value={customFormData.students_count}
                  onChange={(e) => setCustomFormData(prev => ({ ...prev, students_count: parseInt(e.target.value) }))}
                  className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-orange-500 text-slate-950 font-medium"
                  required
                  disabled={submittingCustom}
                >
                  <option value={200}>Under 500 students</option>
                  <option value={1000}>500 - 2,000 students</option>
                  <option value={5000}>2,000 - 10,000 students</option>
                  <option value={15000}>10,000+ students</option>
                </select>
              </div>

              {/* Requirements text area */}
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">Requirements & Integrations</label>
                <textarea
                  value={customFormData.requirements}
                  onChange={(e) => setCustomFormData(prev => ({ ...prev, requirements: e.target.value }))}
                  placeholder="e.g. SSO, dedicated hosting, or custom domains..."
                  rows={2}
                  className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-orange-500 text-slate-950 font-medium resize-none"
                  disabled={submittingCustom}
                />
              </div>

              <div className="flex flex-col gap-2 pt-1.5">
                <button
                  type="submit"
                  disabled={submittingCustom}
                  className="w-full bg-orange-600 hover:bg-orange-700 py-2.5 rounded-xl text-white font-extrabold transition-all text-sm shadow-md shadow-orange-600/10 active:scale-98 disabled:opacity-50"
                >
                  {submittingCustom ? 'Submitting Details...' : 'Submit Requirements Inquiry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Support Request Modal */}
      {isSupportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white/90 backdrop-blur-xl border border-white/40 rounded-3xl p-5 md:p-6 shadow-2xl max-w-sm w-full text-left relative animate-scaleUp">
            <button
              onClick={() => {
                if (!submittingSupport) setIsSupportModalOpen(false);
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-lg hover:bg-slate-100 font-bold"
              aria-label="Close modal"
              disabled={submittingSupport}
            >
              ✕
            </button>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Contact Support</h3>
            <p className="text-slate-500 text-xs mb-4 leading-relaxed">
              Facing issues with your portal? Submit a support request to our helpdesk.
            </p>
            <form onSubmit={handleSupportSubmit} className="space-y-3">
              {/* Name */}
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">Your Name *</label>
                <input
                  type="text"
                  value={supportFormData.name}
                  onChange={(e) => setSupportFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. John Smith"
                  className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-orange-500 text-slate-950 font-medium"
                  required
                  disabled={submittingSupport}
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">Email Address *</label>
                <input
                  type="email"
                  value={supportFormData.email}
                  onChange={(e) => setSupportFormData(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="e.g. support-user@mail.com"
                  className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-orange-500 text-slate-950 font-medium"
                  required
                  disabled={submittingSupport}
                />
              </div>

              {/* Workspace Slug */}
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">Workspace Slug (Optional)</label>
                <input
                  type="text"
                  value={supportFormData.workspace_slug}
                  onChange={(e) => setSupportFormData(prev => ({ ...prev, workspace_slug: e.target.value }))}
                  placeholder="e.g. mitcoe"
                  className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-orange-500 text-slate-950 font-medium"
                  disabled={submittingSupport}
                />
              </div>

              {/* Subject */}
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">Subject *</label>
                <input
                  type="text"
                  value={supportFormData.subject}
                  onChange={(e) => setSupportFormData(prev => ({ ...prev, subject: e.target.value }))}
                  placeholder="e.g. Unable to register face scanner"
                  className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-orange-500 text-slate-950 font-medium"
                  required
                  disabled={submittingSupport}
                />
              </div>

              {/* Message */}
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">Message Description *</label>
                <textarea
                  value={supportFormData.message}
                  onChange={(e) => setSupportFormData(prev => ({ ...prev, message: e.target.value }))}
                  placeholder="Explain the issue you are experiencing..."
                  rows={2}
                  className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-orange-500 text-slate-950 font-medium resize-none"
                  required
                  disabled={submittingSupport}
                />
              </div>

              <div className="flex flex-col gap-2 pt-1.5">
                <button
                  type="submit"
                  disabled={submittingSupport}
                  className="w-full bg-orange-600 hover:bg-orange-700 py-2.5 rounded-xl text-white font-extrabold transition-all text-sm shadow-md shadow-orange-600/10 active:scale-98 disabled:opacity-50"
                >
                  {submittingSupport ? 'Submitting request...' : 'Submit Support Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating Helpdesk Widget */}
      <div className="fixed bottom-6 left-6 sm:left-auto sm:right-24 z-50 animate-bounce select-none" style={{ animationDuration: '3s' }}>
        <button
          onClick={() => setIsSupportModalOpen(true)}
          className="flex items-center gap-2 bg-[#0f172a] hover:bg-orange-600 text-white font-extrabold text-xs px-4 py-3 rounded-full shadow-[0_12px_30px_rgba(15,23,42,0.35)] hover:shadow-orange-600/30 transition-all border border-orange-500/20 active:scale-95 group"
        >
          <HelpCircle size={15} className="text-orange-500 group-hover:text-white group-hover:rotate-12 transition-all" />
          <span>Helpdesk Support</span>
        </button>
      </div>

      {/* Floating Product AI Chatbot Widget */}
      <ProductChatbot />
    </div>
  );
}
