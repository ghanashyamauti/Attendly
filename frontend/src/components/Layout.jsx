import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

const getImageUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/uploads/')) {
    const base = api.defaults.baseURL || '';
    return `${base}${url}`;
  }
  return url;
};
import {
  LayoutDashboard, Users, BookOpen, ClipboardList, LogOut, Upload, Layers,
  FileText, Activity, ChevronRight, BarChart2, Bell, Calendar, GraduationCap,
  Settings, Shield, UserPlus, PenSquare, TrendingUp, Clock, Lock, Home, Menu, X,
  Camera
} from 'lucide-react';

const navConfig = {
  admin: [
    { to: '/admin/overview', icon: Home, label: 'Dashboard' },
    { to: '/admin/departments', icon: Layers, label: 'Departments' },
    { to: '/admin/hods', icon: Users, label: 'Managers' },
    { to: '/admin/teachers', icon: Shield, label: 'Teachers' },
    { to: '/admin/classes', icon: GraduationCap, label: 'Classes' },
    { to: '/admin/students', icon: Users, label: 'Students' },
    { to: '/admin/subjects', icon: BookOpen, label: 'Subjects' },
    {to: '/admin/leave-approvals', icon: ClipboardList, label: 'Leave Approvals' },
    { to: '/admin/staff-attendance', icon: Clock, label: 'Staff & Lectures' },
    { to: '/admin/reports', icon: ClipboardList, label: 'Reports' },
    { to: '/admin/analytics', icon: BarChart2, label: 'Analytics' },
    { to: '/admin/bulk-correction', icon: PenSquare, label: 'Bulk Correction' },
    { to: '/admin/holidays', icon: Calendar, label: 'Holidays' },
    { to: '/admin/notifications', icon: Bell, label: 'Notifications' },
    { to: '/admin/activity-logs', icon: Activity, label: 'Activity Logs' },
    { to: '/admin/settings', icon: Settings, label: 'Settings' },
  ],
  hod: [
    { to: '/hod/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/hod/analytics', icon: TrendingUp, label: 'Analytics' },
    { to: '/hod/face-attendance', icon: Camera, label: 'Face Attendance' },
    { to: '/hod/leave', icon: Calendar, label: 'Leave Application' },
    { to: '/hod/leave-approvals', icon: ClipboardList, label: 'Leave Approvals' },
    { to: '/hod/staff-attendance', icon: Clock, label: 'Staff & Lectures' },
    { to: '/hod/teachers', icon: Shield, label: 'Teachers' },
    { to: '/hod/students', icon: GraduationCap, label: 'Students' },
    { to: '/hod/subjects', icon: BookOpen, label: 'Subjects' },
    { to: '/hod/reports', icon: ClipboardList, label: 'Reports' },
    { to: '/hod/settings', icon: Settings, label: 'Settings' },
  ],
  teacher: [
    { to: '/teacher/select', icon: PenSquare, label: 'Mark Attendance' },
    { to: '/teacher/face-attendance', icon: Camera, label: 'Face Attendance' },
    { to: '/teacher/leave', icon: Calendar, label: 'Leave Application' },
    { to: '/teacher/report', icon: FileText, label: 'Report' },
    { to: '/teacher/performance', icon: TrendingUp, label: 'My Performance' },
    { to: '/teacher/settings', icon: Settings, label: 'Settings' },
  ],
  student: [
    { to: '/student/dashboard', icon: LayoutDashboard, label: 'My Attendance' },
    { to: '/student/calendar', icon: Calendar, label: 'Calendar' },
    { to: '/student/notifications', icon: Bell, label: 'Notifications' },
    { to: '/student/settings', icon: Settings, label: 'Settings' },
  ],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settings, setSettings] = useState(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const role = user?.role || 'student';
  const links = navConfig[role] || [];

  const [planTier, setPlanTier] = useState('starter');
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    api.get('/admin/public-settings').then(r => setSettings(r.data)).catch(() => { });
    
    const slug = localStorage.getItem('tenant_slug');
    if (slug) {
      api.get(`/saas/tenant/${slug}/status`)
        .then(r => {
          setPlanTier(r.data.plan_tier || 'starter');
          setAnnouncements(r.data.announcements || []);
        })
        .catch(() => {});
    }
  }, []);

  // Close sidebar on route change
  const location = useLocation();
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const roleColors = {
    admin: 'from-jspm-navy to-jspm-blue',
    hod: 'from-purple-900 to-purple-700',
    teacher: 'from-emerald-900 to-emerald-700',
    student: 'from-jspm-navy to-jspm-blue',
  };

  return (
    <div className="flex h-screen bg-jspm-bg overflow-hidden relative">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed md:relative z-40 h-full w-64 bg-gradient-to-b ${roleColors[role]} text-white flex flex-col shadow-2xl transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        {/* Logo */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            {settings?.logo_url ? (
              <img src={getImageUrl(settings.logo_url)} alt="Logo" className="w-12 h-12 rounded-lg object-contain bg-white p-1 shadow-sm" onError={(e) => { e.target.style.display = 'none'; }} />
            ) : (
              <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg">
                <span className="text-lg font-black text-white">{settings?.college_name ? settings.college_name.charAt(0) : 'A'}</span>
              </div>
            )}
            <div>
              <div className="text-white font-bold text-xs leading-tight">{settings?.college_name || "Attendio"}</div>
              <div className="text-white/50 text-[15px] capitalize leading-none scale-75 origin-left">{role === 'hod' ? 'Manager' : role} Portal</div>
              {role === 'admin' && (
                <div className="mt-1">
                  <span className={`inline-block px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-wide ${
                    planTier === 'pro' 
                      ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-500/20' 
                      : planTier === 'enterprise' 
                        ? 'bg-purple-500/30 text-purple-200 border border-purple-500/20'
                        : 'bg-orange-500/30 text-orange-200 border border-orange-500/20'
                  }`}>
                    Plan: {planTier}
                  </span>
                </div>
              )}
            </div>
          </div>
          <button className="md:hidden text-white/70" onClick={() => setSidebarOpen(false)}>
            <X size={18} />
          </button>
        </div>


        {/* Nav links */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {links.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group
                ${isActive
                  ? 'bg-white/20 text-white shadow-sm'
                  : 'text-white/65 hover:bg-white/10 hover:text-white'}`
              }
            >
              <Icon size={16} className="flex-shrink-0" />
              <span className="flex-1">{label}</span>
              <ChevronRight size={12} className="opacity-0 group-hover:opacity-60 transition-opacity" />
            </NavLink>
          ))}
        </nav>

        {/* User Info & Logout */}
        <div className="p-3 border-t border-white/10 space-y-2.5">
          <div className="flex items-center gap-2.5 px-0.5">
            {user?.extra?.profile_photo ? (
              <img
                src={getImageUrl(user.extra.profile_photo)}
                alt="Profile"
                className="w-8 h-8 rounded-full object-cover border border-white/20 animate-scaleUp"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white font-bold text-xs select-none animate-scaleUp">
                {user?.name?.[0]?.toUpperCase() || '?'}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-white text-xs font-semibold truncate leading-snug">{user?.name}</div>
              <div className="text-white/40 text-[10px] capitalize leading-none mt-0.5">{role === 'hod' ? 'Manager' : role}</div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2.5 w-full px-2.5 py-2 rounded-lg text-white/65 hover:bg-red-500/20 hover:text-red-300 transition-all text-xs font-medium"
          >
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Active announcements marquee banner */}
        {announcements && announcements.length > 0 && (
          <div className="bg-gradient-to-r from-orange-600 to-amber-500 text-white py-1.5 px-4 shadow-sm flex items-center gap-3 overflow-hidden select-none border-b border-orange-700/20 relative z-30">
            <div className="flex-shrink-0 flex items-center gap-1 text-[9px] font-black uppercase tracking-wider bg-orange-800/40 px-2 py-0.5 rounded border border-white/20">
              📢 Broadcast
            </div>
            <div className="flex-1 relative overflow-hidden h-5">
              <div className="absolute whitespace-nowrap animate-marquee flex gap-12 text-[11px] font-bold items-center py-0.5">
                {announcements.map((ann, idx) => (
                  <span key={ann.id || idx} className="inline-flex items-center gap-2">
                    <span className="font-extrabold text-amber-100">{ann.title}:</span>
                    <span className="text-white font-semibold">{ann.message}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
        {/* Top Header for mobile toggle */}
        {!(role === 'admin' || role === 'hod') ? (
          <header className="relative flex md:hidden h-16 bg-white border-b border-gray-100 items-center justify-between px-6 shadow-sm">
            <div className="flex items-center gap-4">
              <button className="md:hidden p-2 -ml-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg" onClick={() => setSidebarOpen(true)}>
                <Menu size={20} />
              </button>
              <div className="hidden sm:flex items-center gap-2 text-sm text-gray-500 font-medium">
                <span>{settings?.college_name || "Attendio"} Attendance</span>
              </div>
            </div>
          </header>
        ) : (
          <header className="relative flex md:hidden h-16 bg-white border-b border-gray-100 items-center px-6 shadow-sm">
            <button className="p-2 -ml-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg" onClick={() => setSidebarOpen(true)}>
              <Menu size={20} />
            </button>
          </header>
        )}

        <div className={`flex-1 overflow-y-auto overflow-x-hidden bg-jspm-bg main-content-area ${sidebarOpen ? 'max-md:overflow-hidden' : ''}`}>
          <div className="max-w-7xl mx-auto px-6 py-6">
            <Outlet />
          </div>
        </div>
      </main>
      {showLogoutConfirm && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-slate-100 animate-scaleUp">
            <h3 className="text-lg font-bold text-slate-900">Sign Out</h3>
            <p className="text-slate-600 text-sm mt-2">Are you sure you want to sign out of your account?</p>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 text-sm font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  const storedSlug = localStorage.getItem('tenant_slug');
                  setShowLogoutConfirm(false);
                  if (storedSlug === 'demo') {
                    localStorage.removeItem('tenant_slug');
                    try {
                      await api.post('/saas/tenant/demo/reset');
                    } catch (e) {
                      console.error("Failed to reset demo data:", e);
                    }
                    logout();
                    navigate('/login');
                  } else {
                    logout();
                    if (storedSlug) {
                      navigate(`/t/${storedSlug}/login`);
                    } else {
                      navigate('/login');
                    }
                  }
                }}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
