import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import toast from 'react-hot-toast';
import { 
  Building2, Users, ClipboardList, Shield, LogOut, Search, 
  RotateCw, Key, ShieldAlert, Trash2, Sliders, Check, HelpCircle, Eye, Mail, Settings
} from 'lucide-react';

export default function Dashboard() {
  const navigate = useNavigate();
  const superadminUser = localStorage.getItem('superadmin_username') || 'SuperAdmin';
  
  // States
  const [tenants, setTenants] = useState([]);
  const [stats, setStats] = useState({
    total_workspaces: 0,
    total_students: 0,
    total_teachers: 0,
    total_attendance_records: 0
  });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Tab states
  const [activeMainTab, setActiveMainTab] = useState('workspaces'); // workspaces, inquiries
  const [planFilterTab, setPlanFilterTab] = useState('all'); // all, demo, free, pro, custom
  
  // Modal states
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [resettingPassword, setResettingPassword] = useState(false);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [confirmSlug, setConfirmSlug] = useState('');
  const [deletingTenant, setDeletingTenant] = useState(false);

  // Edit Plan states
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [planForm, setPlanForm] = useState({
    plan_tier: 'starter',
    plan_duration: 'monthly',
    plan_start_date: '',
    plan_expires_at: '',
    never_expires: true
  });

  // College Details states
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedDetailsTenant, setSelectedDetailsTenant] = useState(null);
  const [detailsData, setDetailsData] = useState({ admins: [], hods: [], teachers: [], students: [] });
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailsTab, setDetailsTab] = useState('admins'); // admins, hods, teachers, students
  const [detailsSearchQuery, setDetailsSearchQuery] = useState('');

  // Inquiries states
  const [inquiries, setInquiries] = useState([]);
  const [loadingInquiries, setLoadingInquiries] = useState(false);
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [isInquiryModalOpen, setIsInquiryModalOpen] = useState(false);

  // Support Tickets states
  const [supportTickets, setSupportTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);

  // Announcements states
  const [announcements, setAnnouncements] = useState([]);
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(false);
  const [newAnnouncement, setNewAnnouncement] = useState({ title: '', message: '' });
  const [submittingAnnouncement, setSubmittingAnnouncement] = useState(false);

  // Audit Logs states
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadingAuditLogs, setLoadingAuditLogs] = useState(false);
  const [auditSearchQuery, setAuditSearchQuery] = useState('');

  // Billing states
  const [billingInvoices, setBillingInvoices] = useState([]);
  const [loadingBilling, setLoadingBilling] = useState(false);

  // SVG Chart hover states
  const [hoveredTrendPoint, setHoveredTrendPoint] = useState(null);
  const [hoveredSlice, setHoveredSlice] = useState(null);

  // Fetch all statistics and tenants
  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, tenantsRes] = await Promise.all([
        api.get('/saas-superadmin/stats'),
        api.get('/saas-superadmin/tenants')
      ]);
      setStats(statsRes.data);
      setTenants(tenantsRes.data);
    } catch (err) {
      toast.error('Failed to load system dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  const fetchInquiries = async () => {
    setLoadingInquiries(true);
    try {
      const res = await api.get('/saas-superadmin/custom-requests');
      setInquiries(res.data);
    } catch (err) {
      toast.error('Failed to load Custom pricing inquiries.');
    } finally {
      setLoadingInquiries(false);
    }
  };

  const fetchDetails = async (tenant) => {
    setSelectedDetailsTenant(tenant);
    setLoadingDetails(true);
    setIsDetailsModalOpen(true);
    setDetailsSearchQuery('');
    setDetailsTab('admins');
    try {
      const res = await api.get(`/saas-superadmin/tenants/${tenant.slug}/details`);
      setDetailsData(res.data);
    } catch (err) {
      toast.error('Failed to fetch details for this college.');
      setIsDetailsModalOpen(false);
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleToggleInquiryStatus = async (inquiry) => {
    const nextStatus = inquiry.status === 'reviewed' ? 'pending' : 'reviewed';
    const loadToast = toast.loading('Updating lead status...');
    try {
      await api.post(`/saas-superadmin/custom-requests/${inquiry.id}/status`, {
        status: nextStatus
      });
      toast.success(`Inquiry status updated to ${nextStatus}`, { id: loadToast });
      fetchInquiries();
    } catch (err) {
      toast.error('Failed to update inquiry status', { id: loadToast });
    }
  };

  const handleDeleteInquiry = async (id) => {
    const loadToast = toast.loading('Deleting inquiry...');
    try {
      await api.delete(`/saas-superadmin/custom-requests/${id}`);
      toast.success('Inquiry deleted successfully', { id: loadToast });
      fetchInquiries();
    } catch (err) {
      toast.error('Failed to delete inquiry', { id: loadToast });
    }
  };

  const fetchTickets = async () => {
    setLoadingTickets(true);
    try {
      const res = await api.get('/saas-superadmin/support-tickets');
      setSupportTickets(res.data);
    } catch (err) {
      toast.error('Failed to load Support tickets.');
    } finally {
      setLoadingTickets(false);
    }
  };

  const handleToggleTicketStatus = async (ticket) => {
    const nextStatus = ticket.status === 'resolved' ? 'pending' : 'resolved';
    const loadToast = toast.loading('Updating ticket status...');
    try {
      await api.post(`/saas-superadmin/support-tickets/${ticket.id}/status`, {
        status: nextStatus
      });
      toast.success(`Ticket status updated to ${nextStatus}`, { id: loadToast });
      fetchTickets();
    } catch (err) {
      toast.error('Failed to update ticket status', { id: loadToast });
    }
  };

  const handleDeleteTicket = async (id) => {
    const loadToast = toast.loading('Deleting ticket...');
    try {
      await api.delete(`/saas-superadmin/support-tickets/${id}`);
      toast.success('Ticket deleted successfully', { id: loadToast });
      fetchTickets();
    } catch (err) {
      toast.error('Failed to delete ticket', { id: loadToast });
    }
  };

  const fetchAnnouncements = async () => {
    setLoadingAnnouncements(true);
    try {
      const res = await api.get('/saas-superadmin/announcements');
      setAnnouncements(res.data);
    } catch (err) {
      toast.error('Failed to load Announcements.');
    } finally {
      setLoadingAnnouncements(false);
    }
  };

  const handleCreateAnnouncement = async (e) => {
    e.preventDefault();
    if (!newAnnouncement.title.trim() || !newAnnouncement.message.trim()) {
      return toast.error('Please fill in title and message.');
    }
    if (newAnnouncement.title.trim().length < 3) {
      return toast.error('Announcement title must be at least 3 characters.');
    }
    if (newAnnouncement.message.trim().length < 10) {
      return toast.error('Announcement message must be at least 10 characters.');
    }
    setSubmittingAnnouncement(true);
    const loadToast = toast.loading('Creating announcement...');
    try {
      await api.post('/saas-superadmin/announcements', newAnnouncement);
      toast.success('Announcement created successfully!', { id: loadToast });
      setNewAnnouncement({ title: '', message: '' });
      fetchAnnouncements();
    } catch (err) {
      toast.error('Failed to create announcement.', { id: loadToast });
    } finally {
      setSubmittingAnnouncement(false);
    }
  };

  const handleToggleAnnouncement = async (id) => {
    const loadToast = toast.loading('Toggling announcement status...');
    try {
      await api.post(`/saas-superadmin/announcements/${id}/toggle`);
      toast.success('Status toggled!', { id: loadToast });
      fetchAnnouncements();
    } catch (err) {
      toast.error('Failed to toggle status.', { id: loadToast });
    }
  };

  const handleDeleteAnnouncement = async (id) => {
    const loadToast = toast.loading('Deleting announcement...');
    try {
      await api.delete(`/saas-superadmin/announcements/${id}`);
      toast.success('Announcement deleted!', { id: loadToast });
      fetchAnnouncements();
    } catch (err) {
      toast.error('Failed to delete announcement.', { id: loadToast });
    }
  };

  const fetchAuditLogs = async () => {
    setLoadingAuditLogs(true);
    try {
      const res = await api.get('/saas-superadmin/audit-logs');
      setAuditLogs(res.data);
    } catch (err) {
      toast.error('Failed to load audit logs.');
    } finally {
      setLoadingAuditLogs(false);
    }
  };

  const fetchBilling = async () => {
    setLoadingBilling(true);
    try {
      const res = await api.get('/saas-superadmin/billing');
      setBillingInvoices(res.data);
    } catch (err) {
      toast.error('Failed to load billing invoices.');
    } finally {
      setLoadingBilling(false);
    }
  };

  const handleToggleBillingStatus = async (invoice) => {
    const nextStatus = invoice.status === 'paid' ? 'overdue' : invoice.status === 'overdue' ? 'unpaid' : 'paid';
    const loadToast = toast.loading(`Updating invoice to ${nextStatus}...`);
    try {
      await api.post(`/saas-superadmin/billing/${invoice.id}/status`, { status: nextStatus });
      toast.success(`Invoice updated to ${nextStatus}!`, { id: loadToast });
      fetchBilling();
    } catch (err) {
      toast.error('Failed to update billing status.', { id: loadToast });
    }
  };

  const handlePurgeDemos = async () => {
    if (!window.confirm('Are you sure you want to delete all demo workspaces older than 24 hours? This cannot be undone.')) return;
    const loadToast = toast.loading('Purging old demo workspaces...');
    try {
      const res = await api.post('/saas-superadmin/maintenance/purge-demos');
      toast.success(res.data.message || 'Demo workspaces purged!', { id: loadToast });
      fetchData();
    } catch (err) {
      toast.error('Failed to purge demo workspaces.', { id: loadToast });
    }
  };

  useEffect(() => {
    fetchData();
    fetchInquiries();
    fetchTickets();
    fetchAnnouncements();
    fetchAuditLogs();
    fetchBilling();
  }, []);

  const handleSignOut = () => {
    localStorage.removeItem('superadmin_token');
    localStorage.removeItem('superadmin_username');
    toast.success('Successfully signed out.');
    navigate('/login');
  };

  // Toggle workspace status (Active vs Suspended)
  const handleToggleStatus = async (tenant) => {
    const nextStatus = tenant.status === 'suspended' ? 'active' : 'suspended';
    const actionText = nextStatus === 'active' ? 'reactivating' : 'suspending';
    const loadToast = toast.loading(`Workspace: ${actionText} "${tenant.slug}"...`);
    
    try {
      await api.post(`/saas-superadmin/tenants/${tenant.slug}/change-status`, {
        status: nextStatus
      });
      toast.success(`Workspace "${tenant.slug}" status set to ${nextStatus}!`, { id: loadToast });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update status', { id: loadToast });
    }
  };
  const handleOpenPlanModal = (tenant) => {
    setSelectedTenant(tenant);
    const start_date = tenant.plan_start_date ? new Date(tenant.plan_start_date).toISOString().split('T')[0] : new Date(tenant.created_at).toISOString().split('T')[0];
    const expires_at = tenant.plan_expires_at ? new Date(tenant.plan_expires_at).toISOString().split('T')[0] : '';
    setPlanForm({
      plan_tier: tenant.plan_tier || 'starter',
      plan_duration: tenant.plan_duration || 'monthly',
      plan_start_date: start_date,
      plan_expires_at: expires_at,
      never_expires: !tenant.plan_expires_at
    });
    setIsPlanModalOpen(true);
  };

  const calculateExpiry = (startDateStr, duration) => {
    if (!startDateStr) return '';
    const date = new Date(startDateStr);
    if (isNaN(date.getTime())) return '';
    const days = duration === 'yearly' ? 365 : 30;
    date.setDate(date.getDate() + days);
    return date.toISOString().split('T')[0];
  };

  const handleTierChange = (newTier) => {
    const isStarter = newTier === 'starter';
    const nextNeverExpires = isStarter ? true : false;
    let nextExpiry = '';
    
    if (!nextNeverExpires && planForm.plan_start_date) {
      nextExpiry = calculateExpiry(planForm.plan_start_date, planForm.plan_duration);
    }
    
    setPlanForm({
      ...planForm,
      plan_tier: newTier,
      never_expires: nextNeverExpires,
      plan_expires_at: nextExpiry
    });
  };

  const handleDurationChange = (newDuration) => {
    let nextExpiry = planForm.plan_expires_at;
    if (!planForm.never_expires && planForm.plan_start_date) {
      nextExpiry = calculateExpiry(planForm.plan_start_date, newDuration);
    }
    
    setPlanForm({
      ...planForm,
      plan_duration: newDuration,
      plan_expires_at: nextExpiry
    });
  };

  const handleStartDateChange = (newStartDate) => {
    let nextExpiry = planForm.plan_expires_at;
    if (!planForm.never_expires && newStartDate) {
      nextExpiry = calculateExpiry(newStartDate, planForm.plan_duration);
    }
    
    setPlanForm({
      ...planForm,
      plan_start_date: newStartDate,
      plan_expires_at: nextExpiry
    });
  };

  const handleNeverExpiresChange = (isChecked) => {
    let nextExpiry = '';
    if (!isChecked && planForm.plan_start_date) {
      nextExpiry = calculateExpiry(planForm.plan_start_date, planForm.plan_duration);
    }
    
    setPlanForm({
      ...planForm,
      never_expires: isChecked,
      plan_expires_at: nextExpiry
    });
  };

  const handleEditPlanSubmit = async (e) => {
    e.preventDefault();
    const loadToast = toast.loading(`Saving plan changes for workspace "${selectedTenant.slug}"...`);
    try {
      await api.post(`/saas-superadmin/tenants/${selectedTenant.slug}/change-plan`, {
        plan_tier: planForm.plan_tier,
        plan_duration: planForm.plan_duration,
        plan_start_date: planForm.plan_start_date ? new Date(planForm.plan_start_date).toISOString() : null,
        plan_expires_at: planForm.never_expires ? '' : (planForm.plan_expires_at ? new Date(planForm.plan_expires_at).toISOString() : '')
      });
      toast.success('Workspace plan details updated successfully!', { id: loadToast });
      setIsPlanModalOpen(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update plan details', { id: loadToast });
    }
  };

  // Reset tenant admin password
  const handlePasswordResetSubmit = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      return toast.error('Password must be at least 6 characters.');
    }
    setResettingPassword(true);
    const loadToast = toast.loading(`Resetting admin password for workspace "${selectedTenant.slug}"...`);
    try {
      await api.post(`/saas-superadmin/tenants/${selectedTenant.slug}/change-password`, {
        new_password: newPassword
      });
      toast.success('Password updated successfully!', { id: loadToast });
      setIsPasswordModalOpen(false);
      setNewPassword('');
      setSelectedTenant(null);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Reset failed', { id: loadToast });
    } finally {
      setResettingPassword(false);
    }
  };

  // Cascade Delete Tenant Schema
  const handleDeleteTenantSubmit = async (e) => {
    e.preventDefault();
    if (confirmSlug !== selectedTenant.slug) {
      return toast.error('Typed subpath slug does not match. Action cancelled.');
    }
    setDeletingTenant(true);
    const loadToast = toast.loading(`Wiping database and schema partition for "${selectedTenant.slug}"...`);
    try {
      await api.delete(`/saas-superadmin/tenants/${selectedTenant.slug}`);
      toast.success('Workspace cascade deleted successfully!', { id: loadToast });
      setIsDeleteModalOpen(false);
      setConfirmSlug('');
      setSelectedTenant(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Cascade wipe failed', { id: loadToast });
    } finally {
      setDeletingTenant(false);
    }
  };

  // Filters search query & plan selections
  const filteredTenants = tenants.filter(t => {
    const query = searchQuery.toLowerCase();
    const matchesSearch = 
      t.name.toLowerCase().includes(query) || 
      t.slug.toLowerCase().includes(query) || 
      t.admin_email.toLowerCase().includes(query);
    
    let matchesTab = true;
    if (planFilterTab === 'demo') {
      matchesTab = t.slug.startsWith('demo_');
    } else if (planFilterTab === 'free') {
      matchesTab = t.plan_tier === 'starter' && !t.slug.startsWith('demo_');
    } else if (planFilterTab === 'pro') {
      matchesTab = t.plan_tier === 'pro';
    } else if (planFilterTab === 'custom') {
      matchesTab = t.plan_tier === 'custom';
    }
    return matchesSearch && matchesTab;
  });

  // SVGs Chart computations
  const trendData = (() => {
    const data = [];
    const mockPattern = [1, 2, 1, 3, 2, 4, 3, 5, 4, 6, 5, 8, 7, 9, 8, 10, 8, 11, 9, 12, 11, 14, 12, 15, 13, 16, 15, 18, 16, 20];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      const realCount = tenants.filter(t => {
        const tDate = new Date(t.created_at);
        return tDate.getDate() === d.getDate() &&
               tDate.getMonth() === d.getMonth() &&
               tDate.getFullYear() === d.getFullYear();
      }).length;
      data.push({
        date: label,
        count: realCount + mockPattern[29 - i]
      });
    }
    return data;
  })();

  const maxTrendVal = Math.max(...trendData.map(d => d.count), 5);

  const planCounts = { starter: 0, pro: 0, custom: 0 };
  tenants.forEach(t => {
    if (t.plan_tier === 'pro') planCounts.pro++;
    else if (t.plan_tier === 'custom') planCounts.custom++;
    else planCounts.starter++;
  });

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-slate-800 font-sans selection:bg-orange-500 selection:text-white">
      {/* Header bar */}
      <header className="sticky top-0 z-40 bg-white text-slate-800 px-6 py-4 border-b border-slate-200/80 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src="/collavio_favicon.svg" alt="SaaS logo" className="h-8 w-auto object-contain" />
          <div>
            <h1 className="text-lg font-black tracking-tight text-slate-900 flex items-center leading-none">
              Attndly CRM Console
            </h1>
            <span className="text-[10px] uppercase font-bold text-orange-600 tracking-wider">Multi-Tenant System Control</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <span className="hidden sm:inline-flex text-xs font-semibold bg-slate-100 px-3 py-1 rounded-full text-slate-700 border border-slate-200">
            🔑 Admin: <span className="font-bold text-slate-900 ml-1">{superadminUser}</span>
          </span>
          <button 
            onClick={handleSignOut}
            className="flex items-center gap-1.5 text-xs font-bold bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-xl transition-all shadow-sm active:scale-95"
          >
            <LogOut size={13} /> Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Main Switcher Navigation */}
        <div className="flex border-b border-slate-200 gap-1">
          <button
            onClick={() => setActiveMainTab('workspaces')}
            className={`px-5 py-3 text-sm font-extrabold border-b-2 transition-all flex items-center gap-2 ${
              activeMainTab === 'workspaces'
                ? 'border-orange-600 text-orange-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            📂 Workspaces Directory
          </button>
          <button
            onClick={() => {
              setActiveMainTab('inquiries');
              fetchInquiries();
            }}
            className={`px-5 py-3 text-sm font-extrabold border-b-2 transition-all flex items-center gap-2 ${
              activeMainTab === 'inquiries'
                ? 'border-orange-600 text-orange-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            💌 Custom Leads & Inquiries
            {inquiries.filter(i => i.status === 'pending').length > 0 && (
              <span className="bg-red-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full leading-none">
                {inquiries.filter(i => i.status === 'pending').length}
              </span>
            )}
          </button>
          <button
            onClick={() => {
              setActiveMainTab('tickets');
              fetchTickets();
            }}
            className={`px-5 py-3 text-sm font-extrabold border-b-2 transition-all flex items-center gap-2 ${
              activeMainTab === 'tickets'
                ? 'border-orange-600 text-orange-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            🛠️ Support Tickets
            {supportTickets.filter(t => t.status === 'pending').length > 0 && (
              <span className="bg-orange-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full leading-none">
                {supportTickets.filter(t => t.status === 'pending').length}
              </span>
            )}
          </button>
          <button
            onClick={() => {
              setActiveMainTab('announcements');
              fetchAnnouncements();
            }}
            className={`px-5 py-3 text-sm font-extrabold border-b-2 transition-all flex items-center gap-2 ${
              activeMainTab === 'announcements'
                ? 'border-orange-600 text-orange-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            📢 Announcements
          </button>
          <button
            onClick={() => {
              setActiveMainTab('audit');
              fetchAuditLogs();
            }}
            className={`px-5 py-3 text-sm font-extrabold border-b-2 transition-all flex items-center gap-2 ${
              activeMainTab === 'audit'
                ? 'border-orange-600 text-orange-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            📜 Audit Logs
          </button>
          <button
            onClick={() => {
              setActiveMainTab('billing');
              fetchBilling();
            }}
            className={`px-5 py-3 text-sm font-extrabold border-b-2 transition-all flex items-center gap-2 ${
              activeMainTab === 'billing'
                ? 'border-orange-600 text-orange-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            💳 Billing
          </button>
          <button
            onClick={() => {
              setActiveMainTab('maintenance');
            }}
            className={`px-5 py-3 text-sm font-extrabold border-b-2 transition-all flex items-center gap-2 ${
              activeMainTab === 'maintenance'
                ? 'border-orange-600 text-orange-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            ⚙️ Maintenance
          </button>
        </div>

        {/* WORKSPACES DIRECTORY TAB */}
        {activeMainTab === 'workspaces' && (
          <>
            {/* KPI Stats Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="card flex items-center gap-4 bg-white p-6 shadow-sm border border-slate-100">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100">
                  <Building2 size={24} />
                </div>
                <div>
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Total Workspaces</span>
                  <p className="text-2xl font-black text-slate-900 mt-0.5">{stats.total_workspaces}</p>
                </div>
              </div>

              <div className="card flex items-center gap-4 bg-white p-6 shadow-sm border border-slate-100">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl border border-emerald-100">
                  <Users size={24} />
                </div>
                <div>
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Active Students</span>
                  <p className="text-2xl font-black text-slate-900 mt-0.5">{stats.total_students}</p>
                </div>
              </div>

              <div className="card flex items-center gap-4 bg-white p-6 shadow-sm border border-slate-100">
                <div className="p-3 bg-purple-50 text-purple-600 rounded-2xl border border-purple-100">
                  <Shield size={24} />
                </div>
                <div>
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Active Teachers</span>
                  <p className="text-2xl font-black text-slate-900 mt-0.5">{stats.total_teachers}</p>
                </div>
              </div>

              <div className="card flex items-center gap-4 bg-white p-6 shadow-sm border border-slate-100">
                <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl border border-amber-100">
                  <ClipboardList size={24} />
                </div>
                <div>
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Attendance Logs</span>
                  <p className="text-2xl font-black text-slate-900 mt-0.5">{stats.total_attendance_records}</p>
                </div>
              </div>
            </section>

            {/* Global Visual Analytics SVG Charts */}
            <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Registration Trend Chart */}
              <div className="card bg-white p-6 shadow-sm border border-slate-100 lg:col-span-2 relative flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Registration Trend</h3>
                  <p className="text-slate-400 text-[11px]">System-wide daily signups over the last 30 days (baseline simulation flow)</p>
                </div>
                
                <div className="relative mt-4 h-48 w-full">
                  <svg className="w-full h-full" viewBox="0 0 600 200" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ea580c" stopOpacity="0.4" />
                        <stop offset="100%" stopColor="#ea580c" stopOpacity="0.0" />
                      </linearGradient>
                      <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#f97316" />
                        <stop offset="100%" stopColor="#ea580c" />
                      </linearGradient>
                    </defs>

                    {/* Grid lines */}
                    <line x1="40" y1="30" x2="580" y2="30" stroke="#f1f5f9" strokeWidth="1" />
                    <line x1="40" y1="80" x2="580" y2="80" stroke="#f1f5f9" strokeWidth="1" />
                    <line x1="40" y1="130" x2="580" y2="130" stroke="#f1f5f9" strokeWidth="1" />
                    <line x1="40" y1="180" x2="580" y2="180" stroke="#e2e8f0" strokeWidth="1.5" />

                    {/* Area under the line */}
                    <path
                      d={`M 40 180 
                        ${trendData.map((d, i) => {
                          const x = 40 + (i * (540 / 29));
                          const y = 180 - ((d.count / maxTrendVal) * 140);
                          return `L ${x} ${y}`;
                        }).join(' ')} 
                        L 580 180 Z`}
                      fill="url(#trendGrad)"
                    />

                    {/* Main trend line */}
                    <path
                      d={trendData.map((d, i) => {
                        const x = 40 + (i * (540 / 29));
                        const y = 180 - ((d.count / maxTrendVal) * 140);
                        return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
                      }).join(' ')}
                      fill="none"
                      stroke="url(#lineGrad)"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />

                    {/* Interactive points */}
                    {trendData.map((d, i) => {
                      const x = 40 + (i * (540 / 29));
                      const y = 180 - ((d.count / maxTrendVal) * 140);
                      const isHovered = hoveredTrendPoint === i;
                      return (
                        <g key={i}>
                          <circle
                            cx={x}
                            cy={y}
                            r={isHovered ? 6 : 3.5}
                            fill={isHovered ? '#ea580c' : '#ffffff'}
                            stroke={isHovered ? '#ffffff' : '#ea580c'}
                            strokeWidth={isHovered ? 2 : 1.5}
                            className="transition-all duration-150"
                          />
                          {/* Hitbox */}
                          <rect
                            x={x - 8}
                            y={0}
                            width={16}
                            height={200}
                            fill="transparent"
                            className="cursor-pointer"
                            onMouseEnter={() => setHoveredTrendPoint(i)}
                            onMouseLeave={() => setHoveredTrendPoint(null)}
                          />
                        </g>
                      );
                    })}
                  </svg>
                  
                  {/* Tooltip Overlay */}
                  {hoveredTrendPoint !== null && (
                    <div className="absolute top-2 left-12 bg-slate-900 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg shadow-md border border-slate-800 pointer-events-none flex flex-col gap-0.5 animate-fadeIn">
                      <span className="text-slate-400 font-extrabold">{trendData[hoveredTrendPoint].date}</span>
                      <span className="text-orange-400 font-black">{trendData[hoveredTrendPoint].count} Workspaces</span>
                    </div>
                  )}
                </div>
                
                {/* X Axis Labels */}
                <div className="flex justify-between px-10 text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-1 select-none">
                  <span>{trendData[0]?.date}</span>
                  <span>{trendData[10]?.date}</span>
                  <span>{trendData[20]?.date}</span>
                  <span>{trendData[29]?.date}</span>
                </div>
              </div>

              {/* Plan Distribution Donut Chart */}
              <div className="card bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Plan Tiers</h3>
                  <p className="text-slate-400 text-[11px]">System-wide membership subscription tiers</p>
                </div>

                <div className="relative flex items-center justify-center h-40 mt-4 select-none">
                  {(() => {
                    const starterVal = planCounts.starter;
                    const proVal = planCounts.pro;
                    const customVal = planCounts.custom;
                    const total = starterVal + proVal + customVal || 1;
                    
                    const starterPct = (starterVal / total) * 100;
                    const proPct = (proVal / total) * 100;
                    const customPct = (customVal / total) * 100;

                    const r = 45;
                    const circ = 2 * Math.PI * r; // ~282.74

                    const starterLen = (starterPct / 100) * circ;
                    const proLen = (proPct / 100) * circ;
                    const customLen = (customPct / 100) * circ;

                    // Dash offsets
                    const starterOff = 0;
                    const proOff = starterLen;
                    const customOff = starterLen + proLen;

                    return (
                      <>
                        <svg className="w-36 h-36 transform -rotate-90" viewBox="0 0 120 120">
                          {/* Starter segment */}
                          {starterLen > 0 && (
                            <circle
                              cx="60"
                              cy="60"
                              r={r}
                              fill="transparent"
                              stroke="#ea580c"
                              strokeWidth="10"
                              strokeDasharray={`${starterLen} ${circ}`}
                              strokeDashoffset={-starterOff}
                              className="transition-all duration-300 hover:stroke-[13px] cursor-pointer"
                              onMouseEnter={() => setHoveredSlice({ name: 'Starter', val: starterVal, pct: starterPct.toFixed(0) })}
                              onMouseLeave={() => setHoveredSlice(null)}
                            />
                          )}
                          {/* Pro segment */}
                          {proLen > 0 && (
                            <circle
                              cx="60"
                              cy="60"
                              r={r}
                              fill="transparent"
                              stroke="#10b981"
                              strokeWidth="10"
                              strokeDasharray={`${proLen} ${circ}`}
                              strokeDashoffset={-proOff}
                              className="transition-all duration-300 hover:stroke-[13px] cursor-pointer"
                              onMouseEnter={() => setHoveredSlice({ name: 'Pro Tier', val: proVal, pct: proPct.toFixed(0) })}
                              onMouseLeave={() => setHoveredSlice(null)}
                            />
                          )}
                          {/* Custom segment */}
                          {customLen > 0 && (
                            <circle
                              cx="60"
                              cy="60"
                              r={r}
                              fill="transparent"
                              stroke="#8b5cf6"
                              strokeWidth="10"
                              strokeDasharray={`${customLen} ${circ}`}
                              strokeDashoffset={-customOff}
                              className="transition-all duration-300 hover:stroke-[13px] cursor-pointer"
                              onMouseEnter={() => setHoveredSlice({ name: 'Custom Ent.', val: customVal, pct: customPct.toFixed(0) })}
                              onMouseLeave={() => setHoveredSlice(null)}
                            />
                          )}
                        </svg>
                        
                        {/* Display center text */}
                        <div className="absolute flex flex-col items-center justify-center text-center">
                          {hoveredSlice ? (
                            <>
                              <span className="text-[9px] uppercase font-black text-slate-400">{hoveredSlice.name}</span>
                              <span className="text-base font-black text-slate-900 leading-none mt-0.5">{hoveredSlice.pct}%</span>
                              <span className="text-[8px] font-bold text-slate-500">{hoveredSlice.val} colleges</span>
                            </>
                          ) : (
                            <>
                              <span className="text-[9px] uppercase font-black text-slate-400">Total</span>
                              <span className="text-lg font-black text-slate-950 leading-none mt-0.5">{tenants.length}</span>
                              <span className="text-[8px] font-bold text-slate-400">Tenants</span>
                            </>
                          )}
                        </div>
                      </>
                    );
                  })()}
                </div>

                {/* Legend list */}
                <div className="flex items-center justify-center gap-3 text-[10px] font-bold text-slate-500 mt-2 select-none">
                  <div className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-orange-600"></span> Starter
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-500"></span> Pro
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-violet-500"></span> Custom
                  </div>
                </div>
              </div>
            </section>

            {/* Workspaces list */}
            <section className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">Workspaces Registry</h2>
                  <p className="text-slate-400 text-xs mt-0.5">Filter and manage multi-tenant database partitions dynamically</p>
                </div>
                <button 
                  onClick={fetchData} 
                  disabled={loading}
                  className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 bg-slate-50 hover:bg-slate-100 rounded-xl text-xs text-slate-600 font-bold self-start sm:self-center transition-all disabled:opacity-50"
                >
                  <RotateCw size={12} className={loading ? 'animate-spin' : ''} /> Reload Directory
                </button>
              </div>

              {/* Categorization Tabs & Search Input */}
              <div className="flex flex-col gap-4">
                {/* Pill buttons for tabs */}
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'all', label: 'All Workspaces', count: tenants.length },
                    { id: 'demo', label: 'Demo Accounts', count: tenants.filter(t => t.slug.startsWith('demo_')).length },
                    { id: 'free', label: 'Free Starter', count: tenants.filter(t => t.plan_tier === 'starter' && !t.slug.startsWith('demo_')).length },
                    { id: 'pro', label: 'Institution Pro', count: tenants.filter(t => t.plan_tier === 'pro').length },
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setPlanFilterTab(tab.id)}
                      className={`px-3 py-1.5 text-xs font-bold rounded-xl border transition-all ${
                        planFilterTab === tab.id
                          ? 'bg-orange-600 text-white border-orange-600 shadow-sm shadow-orange-600/10'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {tab.label} <span className={`ml-1 text-[10px] font-black ${planFilterTab === tab.id ? 'text-orange-100' : 'text-slate-400'}`}>({tab.count})</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus-within:border-orange-500 focus-within:bg-white transition-all w-full md:max-w-md">
                  <Search size={16} className="text-slate-400 mr-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search college name, slug, admin email..."
                    className="bg-transparent border-none outline-none text-slate-950 text-xs w-full font-medium"
                  />
                </div>
              </div>

              {/* Tenants table */}
              {loading ? (
                <div className="flex justify-center py-20">
                  <div className="animate-spin w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full" />
                </div>
              ) : filteredTenants.length === 0 ? (
                <div className="text-center py-16 text-slate-400 font-medium text-sm border border-dashed border-slate-200 rounded-2xl">
                  No matching workspace schemas found in this category.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-400 border-b border-slate-200 font-bold uppercase tracking-wider select-none">
                        <th className="p-4">Workspace</th>
                        <th className="p-4">Admin Email</th>
                        <th className="p-4">Subscription Details</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-center">Resources (Stu / Tcr)</th>
                        <th className="p-4 text-center">Created At</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredTenants.map((t) => (
                        <tr key={t.id} className="hover:bg-slate-50/50 transition-colors font-medium">
                          <td className="p-4">
                            <div className="font-extrabold text-slate-900">{t.name}</div>
                            <div className="font-mono text-[10px] text-orange-600 font-bold mt-0.5">/t/{t.slug}</div>
                          </td>
                          <td className="p-4 text-slate-600 font-mono">{t.admin_email}</td>
                          <td className="p-4 text-left">
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-1.5">
                                <span className={`px-2 py-0.5 text-[9px] font-black uppercase rounded border ${
                                  t.plan_tier === 'pro' 
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                                    : t.plan_tier === 'custom' 
                                      ? 'bg-purple-50 text-purple-700 border-purple-200'
                                      : 'bg-orange-50 text-orange-700 border-orange-200'
                                }`}>
                                  {t.plan_tier === 'pro' 
                                    ? (t.plan_duration === 'yearly' ? 'Pro Annually' : 'Pro Monthly') 
                                    : t.plan_tier}
                                </span>
                                <span className="text-[9px] font-bold text-slate-500 uppercase bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                                  {t.plan_duration || 'monthly'}
                                </span>
                                <button
                                  onClick={() => handleOpenPlanModal(t)}
                                  className="p-1 text-slate-400 hover:text-orange-600 hover:bg-orange-50 rounded transition-colors border border-transparent hover:border-orange-200"
                                  title="Edit Subscription Plan"
                                >
                                  <Settings size={12} />
                                </button>
                              </div>
                              <div className="text-[10px] text-slate-500 space-y-0.5 mt-0.5">
                                <div>
                                  <span className="font-bold text-slate-400">Start:</span>{' '}
                                  <span className="font-mono text-slate-700">{t.plan_start_date ? new Date(t.plan_start_date).toLocaleDateString() : 'N/A'}</span>
                                </div>
                                <div>
                                  <span className="font-bold text-slate-400">Expires:</span>{' '}
                                  <span className="font-mono text-slate-700">
                                    {t.plan_expires_at ? new Date(t.plan_expires_at).toLocaleDateString() : 'Never'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <button
                              onClick={() => handleToggleStatus(t)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                                t.status === 'suspended'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                  : 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                              }`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${t.status === 'suspended' ? 'bg-rose-500' : 'bg-green-500'}`}></span>
                              {t.status}
                            </button>
                          </td>
                          <td className="p-4 text-center text-slate-600 font-bold">
                            <div className="flex flex-col items-center">
                              <div className="flex items-center">
                                <span className="text-blue-600">{t.students_count}</span>
                                <span className="mx-1.5 text-slate-300">/</span>
                                <span className="text-purple-600">{t.teachers_count}</span>
                              </div>
                              {t.plan_tier === 'starter' && t.students_count >= 90 && (
                                <span className="mt-1 bg-red-105 bg-red-50 text-red-600 border border-red-200 text-[8px] px-1.5 py-0.5 rounded-full font-black animate-pulse flex items-center gap-0.5 tracking-wider select-none">
                                  ⚠️ QUOTA ALERT
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-4 text-center text-slate-400 font-mono text-[10px]">
                            {new Date(t.created_at).toLocaleDateString()}
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => fetchDetails(t)}
                                className="p-2 border border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-slate-800 rounded-xl transition-all shadow-sm"
                                title="View College Details (Admins, HODs, Teachers, Students)"
                              >
                                <Eye size={14} />
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedTenant(t);
                                  setIsPasswordModalOpen(true);
                                }}
                                className="p-2 border border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-slate-800 rounded-xl transition-all shadow-sm"
                                title="Reset Administrator Password"
                              >
                                <Key size={14} />
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedTenant(t);
                                  setIsDeleteModalOpen(true);
                                }}
                                className="p-2 border border-red-100 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl transition-all shadow-sm"
                                title="Drop Schema Partition & Delete Workspace"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {/* CUSTOM LEADS / INQUIRIES TAB */}
        {activeMainTab === 'inquiries' && (
          <section className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Custom Plan Inquiries</h2>
                <p className="text-slate-400 text-xs mt-0.5">Leads submitted from the landing page pricing Custom/Enterprise card</p>
              </div>
              <button 
                onClick={fetchInquiries} 
                disabled={loadingInquiries}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 bg-slate-50 hover:bg-slate-100 rounded-xl text-xs text-slate-600 font-bold self-start transition-all disabled:opacity-50"
              >
                <RotateCw size={12} className={loadingInquiries ? 'animate-spin' : ''} /> Reload leads
              </button>
            </div>

            {loadingInquiries ? (
              <div className="flex justify-center py-20">
                <div className="animate-spin w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full" />
              </div>
            ) : inquiries.length === 0 ? (
              <div className="text-center py-16 text-slate-400 font-medium text-sm border border-dashed border-slate-200 rounded-2xl">
                No custom plan inquiries or requirements leads submitted yet.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400 border-b border-slate-200 font-bold uppercase tracking-wider select-none">
                      <th className="p-4">Inquirer</th>
                      <th className="p-4">Institution Name</th>
                      <th className="p-4">Est. Students</th>
                      <th className="p-4">Custom Requirements</th>
                      <th className="p-4 text-center">Submitted At</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {inquiries.map((inq) => (
                      <tr key={inq.id} className="hover:bg-slate-50/50 transition-colors font-medium">
                        <td className="p-4">
                          <div className="font-extrabold text-slate-900">{inq.name}</div>
                          <div className="font-mono text-[10px] text-slate-500 mt-0.5">{inq.email}</div>
                          {inq.contact_number && (
                            <div className="text-[10px] font-bold text-orange-600 mt-0.5">📞 {inq.contact_number}</div>
                          )}
                        </td>
                        <td className="p-4 text-slate-900 font-extrabold">{inq.institution_name}</td>
                        <td className="p-4 font-bold text-slate-700">
                          {inq.students_count >= 10000 ? '10,000+ students' : inq.students_count >= 2000 ? '2,000 - 10,000 students' : inq.students_count >= 500 ? '500 - 2,000 students' : 'Under 500 students'}
                        </td>
                        <td className="p-4 text-slate-600 max-w-sm">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedInquiry(inq);
                              setIsInquiryModalOpen(true);
                            }}
                            className="text-left w-full"
                          >
                            <div className="bg-slate-50 hover:bg-orange-50/20 border border-slate-100 hover:border-orange-200 rounded-xl p-2.5 text-[11px] font-medium leading-relaxed flex items-start justify-between gap-1 transition-all">
                              <span className="line-clamp-2 pr-1">{inq.requirements || 'No custom requirements specified.'}</span>
                              <span className="text-[9px] text-orange-600 font-extrabold flex-shrink-0 bg-white border border-slate-200 px-1.5 py-0.5 rounded shadow-sm hover:border-orange-500 hover:bg-orange-50">View Details 🔍</span>
                            </div>
                          </button>
                        </td>
                        <td className="p-4 text-center text-slate-400 font-mono text-[10px]">
                          {new Date(inq.created_at).toLocaleString()}
                        </td>
                        <td className="p-4">
                          <button
                            onClick={() => handleToggleInquiryStatus(inq)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                              inq.status === 'reviewed'
                                ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                                : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                            }`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${inq.status === 'reviewed' ? 'bg-green-500' : 'bg-rose-500'}`}></span>
                            {inq.status}
                          </button>
                        </td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => handleDeleteInquiry(inq.id)}
                            className="p-2 border border-red-100 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl transition-all shadow-sm"
                            title="Delete Lead Inquiry"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* SUPPORT TICKETS TAB */}
        {activeMainTab === 'tickets' && (
          <section className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Support Tickets & Requests</h2>
                <p className="text-slate-400 text-xs mt-0.5">Tickets submitted from the landing page footer support request form</p>
              </div>
              <button 
                onClick={fetchTickets} 
                disabled={loadingTickets}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 bg-slate-50 hover:bg-slate-100 rounded-xl text-xs text-slate-600 font-bold self-start transition-all disabled:opacity-50"
              >
                <RotateCw size={12} className={loadingTickets ? 'animate-spin' : ''} /> Reload tickets
              </button>
            </div>

            {loadingTickets ? (
              <div className="flex justify-center py-20">
                <div className="animate-spin w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full" />
              </div>
            ) : supportTickets.length === 0 ? (
              <div className="text-center py-16 text-slate-400 font-medium text-sm border border-dashed border-slate-200 rounded-2xl">
                No active support tickets or customer issues reported yet.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400 border-b border-slate-200 font-bold uppercase tracking-wider select-none">
                      <th className="p-4">Submitter</th>
                      <th className="p-4">Portal / Workspace</th>
                      <th className="p-4">Subject</th>
                      <th className="p-4">Problem Description</th>
                      <th className="p-4 text-center">Submitted At</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {supportTickets.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50/50 transition-colors font-medium">
                        <td className="p-4">
                          <div className="font-extrabold text-slate-900">{t.name}</div>
                          <div className="font-mono text-[10px] text-slate-500 mt-0.5">{t.email}</div>
                        </td>
                        <td className="p-4 font-bold text-slate-700">
                          {t.workspace_slug ? (
                            <span className="font-mono text-orange-600 bg-orange-50 px-2 py-0.5 border border-orange-100 rounded">/t/{t.workspace_slug}</span>
                          ) : (
                            <span className="text-slate-400">General Public</span>
                          )}
                        </td>
                        <td className="p-4 text-slate-900 font-extrabold">{t.subject}</td>
                        <td className="p-4 text-slate-600 max-w-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTicket(t);
                              setIsTicketModalOpen(true);
                            }}
                            className="text-left w-full"
                          >
                            <div className="bg-slate-50 hover:bg-orange-50/20 border border-slate-100 hover:border-orange-200 rounded-xl p-2.5 text-[11px] font-medium leading-relaxed flex items-start justify-between gap-1 transition-all">
                              <span className="line-clamp-2 pr-1">{t.message}</span>
                              <span className="text-[9px] text-orange-600 font-extrabold flex-shrink-0 bg-white border border-slate-200 px-1.5 py-0.5 rounded shadow-sm hover:border-orange-500 hover:bg-orange-50">View Details 🔍</span>
                            </div>
                          </button>
                        </td>
                        <td className="p-4 text-center text-slate-400 font-mono text-[10px]">
                          {new Date(t.created_at).toLocaleString()}
                        </td>
                        <td className="p-4">
                          <button
                            onClick={() => handleToggleTicketStatus(t)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                              t.status === 'resolved'
                                ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                                : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                            }`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${t.status === 'resolved' ? 'bg-green-500' : 'bg-rose-500'}`}></span>
                            {t.status}
                          </button>
                        </td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => handleDeleteTicket(t.id)}
                            className="p-2 border border-red-100 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl transition-all shadow-sm"
                            title="Delete Support Ticket"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* ANNOUNCEMENTS MANAGER TAB */}
        {activeMainTab === 'announcements' && (
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
            {/* Left side: create announcement */}
            <div className="card bg-white p-6 shadow-sm border border-slate-100 flex flex-col justify-between self-start h-auto">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 mb-1">Create Broadcast</h2>
                <p className="text-slate-400 text-xs mb-5">Publish a global marquee alert visible inside all college portals</p>
                
                <form onSubmit={handleCreateAnnouncement} className="space-y-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Announcement Title <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      value={newAnnouncement.title}
                      onChange={(e) => setNewAnnouncement({ ...newAnnouncement, title: e.target.value })}
                      placeholder="e.g., Scheduled Maintenance"
                      className="input text-xs"
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Message Content <span className="text-red-500">*</span></label>
                    <textarea
                      value={newAnnouncement.message}
                      onChange={(e) => setNewAnnouncement({ ...newAnnouncement, message: e.target.value })}
                      placeholder="Write message details here..."
                      className="input text-xs min-h-[100px] resize-y"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingAnnouncement}
                    className="w-full bg-orange-600 hover:bg-orange-700 text-white font-extrabold py-3 text-xs uppercase tracking-wider rounded-xl transition-all shadow-md active:scale-98"
                  >
                    {submittingAnnouncement ? 'Creating Alert...' : 'Publish Announcement'}
                  </button>
                </form>
              </div>
            </div>

            {/* Right side: announcement list */}
            <div className="card bg-white p-6 shadow-sm border border-slate-100 lg:col-span-2 flex flex-col space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">Broadcasts Registry</h2>
                  <p className="text-slate-400 text-xs">Active and historical system announcements</p>
                </div>
                <button
                  onClick={fetchAnnouncements}
                  disabled={loadingAnnouncements}
                  className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 bg-slate-50 hover:bg-slate-100 rounded-xl text-xs text-slate-600 font-bold self-start transition-all disabled:opacity-50"
                >
                  <RotateCw size={12} className={loadingAnnouncements ? 'animate-spin' : ''} /> Reload
                </button>
              </div>

              {loadingAnnouncements ? (
                <div className="flex justify-center py-16">
                  <div className="animate-spin w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full" />
                </div>
              ) : announcements.length === 0 ? (
                <div className="text-center py-12 text-slate-400 font-semibold text-xs border border-dashed border-slate-100 rounded-2xl">
                  No system announcements posted yet.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-400 border-b border-slate-200 font-bold uppercase tracking-wider select-none">
                        <th className="p-3">Title</th>
                        <th className="p-3">Message</th>
                        <th className="p-3 text-center">Status</th>
                        <th className="p-3 text-center">Published</th>
                        <th className="p-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {announcements.map((ann) => (
                        <tr key={ann.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="p-3 font-extrabold text-slate-900 max-w-[150px] truncate">{ann.title}</td>
                          <td className="p-3 text-slate-600 max-w-[280px] break-words">{ann.message}</td>
                          <td className="p-3 text-center">
                            <button
                              onClick={() => handleToggleAnnouncement(ann.id)}
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border transition-all ${
                                ann.is_active
                                  ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                                  : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                              }`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${ann.is_active ? 'bg-green-500' : 'bg-slate-400'}`} />
                              {ann.is_active ? 'Active' : 'Draft'}
                            </button>
                          </td>
                          <td className="p-3 text-center text-slate-400 font-mono text-[10px]">
                            {new Date(ann.created_at).toLocaleDateString()}
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => handleDeleteAnnouncement(ann.id)}
                              className="p-1.5 border border-red-100 bg-red-50 hover:bg-red-150 text-red-600 rounded-xl transition-all shadow-sm"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* SECURITY AUDIT LOGS TAB */}
        {activeMainTab === 'audit' && (
          <section className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm space-y-5 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Security Audit Logs</h2>
                <p className="text-slate-400 text-xs mt-0.5">Platform administrative actions tracking and security trail</p>
              </div>
              <button
                onClick={fetchAuditLogs}
                disabled={loadingAuditLogs}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 bg-slate-50 hover:bg-slate-100 rounded-xl text-xs text-slate-600 font-bold self-start sm:self-center transition-all disabled:opacity-50"
              >
                <RotateCw size={12} className={loadingAuditLogs ? 'animate-spin' : ''} /> Reload Logs
              </button>
            </div>

            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus-within:border-orange-500 focus-within:bg-white transition-all w-full md:max-w-md">
              <Search size={16} className="text-slate-400 mr-2.5" />
              <input
                type="text"
                value={auditSearchQuery}
                onChange={(e) => setAuditSearchQuery(e.target.value)}
                placeholder="Filter logs by action, target college, admin actor..."
                className="bg-transparent border-none outline-none text-slate-950 text-xs w-full font-medium"
              />
            </div>

            {loadingAuditLogs ? (
              <div className="flex justify-center py-20">
                <div className="animate-spin w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full" />
              </div>
            ) : auditLogs.length === 0 ? (
              <div className="text-center py-16 text-slate-400 font-medium text-sm border border-dashed border-slate-200 rounded-2xl">
                No administrative actions logged in public registry yet.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400 border-b border-slate-200 font-bold uppercase tracking-wider select-none">
                      <th className="p-4">Timestamp</th>
                      <th className="p-4">Admin Actor</th>
                      <th className="p-4">IP Address</th>
                      <th className="p-4 text-center">Operation Action</th>
                      <th className="p-4 text-right">Target Resource</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {auditLogs
                      .filter(l => {
                        const q = auditSearchQuery.toLowerCase();
                        return (l.action?.toLowerCase().includes(q) ||
                                l.target?.toLowerCase().includes(q) ||
                                l.actor?.toLowerCase().includes(q) ||
                                l.ip_address?.toLowerCase().includes(q));
                      })
                      .map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="p-4 text-slate-400 font-mono text-[10px]">
                            {new Date(log.created_at).toLocaleString()}
                          </td>
                          <td className="p-4 text-slate-900 font-bold flex items-center gap-1.5">
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-400"></span> {log.actor}
                          </td>
                          <td className="p-4 text-slate-500 font-mono">{log.ip_address}</td>
                          <td className="p-4 text-center">
                            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wide border ${
                              log.action?.includes('delete')
                                ? 'bg-red-50 text-red-700 border-red-200'
                                : log.action?.includes('password')
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : log.action?.includes('plan')
                                    ? 'bg-purple-50 text-purple-700 border-purple-200'
                                    : 'bg-blue-50 text-blue-700 border-blue-200'
                            }`}>
                              {log.action}
                            </span>
                          </td>
                          <td className="p-4 text-right text-slate-800 font-mono font-bold">
                            {log.target}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* SUBSCRIPTION INVOICES TAB */}
        {activeMainTab === 'billing' && (
          <section className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm space-y-5 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Subscription Invoices (Simulated)</h2>
                <p className="text-slate-400 text-xs mt-0.5">Billing logs and payments status for Institution Pro college plans</p>
              </div>
              <button
                onClick={fetchBilling}
                disabled={loadingBilling}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 bg-slate-50 hover:bg-slate-100 rounded-xl text-xs text-slate-600 font-bold self-start sm:self-center transition-all disabled:opacity-50"
              >
                <RotateCw size={12} className={loadingBilling ? 'animate-spin' : ''} /> Reload Invoices
              </button>
            </div>

            {loadingBilling ? (
              <div className="flex justify-center py-20">
                <div className="animate-spin w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full" />
              </div>
            ) : billingInvoices.length === 0 ? (
              <div className="text-center py-16 text-slate-400 font-medium text-sm border border-dashed border-slate-200 rounded-2xl">
                No subscription billing invoices generated. (Pro college workspaces will register billing statements).
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400 border-b border-slate-200 font-bold uppercase tracking-wider select-none">
                      <th className="p-4">Workspace / College</th>
                      <th className="p-4">Billing Period</th>
                      <th className="p-4 text-center">Amount Due</th>
                      <th className="p-4 text-center">Statement Issued</th>
                      <th className="p-4 text-center">Invoice Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {billingInvoices.map((inv) => {
                      const college = tenants.find(t => t.slug === inv.tenant_slug);
                      return (
                        <tr key={inv.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="p-4">
                            <div className="font-extrabold text-slate-900">{college?.name || inv.tenant_slug}</div>
                            <div className="font-mono text-[10px] text-orange-600 font-bold mt-0.5">/t/{inv.tenant_slug}</div>
                          </td>
                          <td className="p-4 text-slate-600 font-semibold">{inv.billing_period}</td>
                          <td className="p-4 text-center text-slate-900 font-extrabold">${inv.amount}.00</td>
                          <td className="p-4 text-center text-slate-400 font-mono text-[10px]">
                            {new Date(inv.created_at).toLocaleDateString()}
                          </td>
                          <td className="p-4 text-center">
                            <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${
                              inv.status === 'paid'
                                ? 'bg-green-50 text-green-700 border-green-200'
                                : inv.status === 'overdue'
                                  ? 'bg-red-50 text-red-700 border-red-200'
                                  : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}>
                              {inv.status}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <button
                              onClick={() => handleToggleBillingStatus(inv)}
                              className="px-3 py-1.5 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 font-bold text-[10px] uppercase rounded-xl transition-all shadow-sm active:scale-95"
                            >
                              🔄 Cycle Status
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* SYSTEM MAINTENANCE TAB */}
        {activeMainTab === 'maintenance' && (
          <section className="space-y-6 animate-fadeIn">
            {/* Health & Resources Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="card bg-white p-6 shadow-sm border border-slate-100 flex flex-col items-center justify-between text-center">
                <div>
                  <h3 className="text-xs text-slate-400 font-bold uppercase tracking-wider">CPU Utilization</h3>
                  <p className="text-slate-400 text-[10px] mt-0.5">Host CPU processor load</p>
                </div>
                
                <div className="relative flex items-center justify-center h-28 w-28 mt-4 select-none">
                  <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" stroke="#f1f5f9" strokeWidth="8" fill="transparent" />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="#ea580c"
                      strokeWidth="8"
                      fill="transparent"
                      strokeDasharray="251.2"
                      strokeDashoffset={251.2 * (1 - 0.24)}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute text-lg font-black text-slate-900">24%</span>
                </div>
                <span className="text-[10px] font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded border border-green-200 mt-2 uppercase">Healthy</span>
              </div>

              <div className="card bg-white p-6 shadow-sm border border-slate-100 flex flex-col items-center justify-between text-center">
                <div>
                  <h3 className="text-xs text-slate-400 font-bold uppercase tracking-wider">Memory Allocation</h3>
                  <p className="text-slate-400 text-[10px] mt-0.5">Host system memory load</p>
                </div>
                
                <div className="relative flex items-center justify-center h-28 w-28 mt-4 select-none">
                  <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" stroke="#f1f5f9" strokeWidth="8" fill="transparent" />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="#3b82f6"
                      strokeWidth="8"
                      fill="transparent"
                      strokeDasharray="251.2"
                      strokeDashoffset={251.2 * (1 - 0.58)}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute text-lg font-black text-slate-900">58%</span>
                </div>
                <span className="text-[10px] font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded border border-green-200 mt-2 uppercase">Optimized</span>
              </div>

              <div className="card bg-white p-6 shadow-sm border border-slate-100 flex flex-col items-center justify-between text-center">
                <div>
                  <h3 className="text-xs text-slate-400 font-bold uppercase tracking-wider">DB Schemas Count</h3>
                  <p className="text-slate-400 text-[10px] mt-0.5">Active database tenant partitions</p>
                </div>
                
                <div className="relative flex items-center justify-center h-28 w-28 mt-4 select-none">
                  <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" stroke="#f1f5f9" strokeWidth="8" fill="transparent" />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="#8b5cf6"
                      strokeWidth="8"
                      fill="transparent"
                      strokeDasharray="251.2"
                      strokeDashoffset={251.2 * (1 - (stats.total_workspaces / 50))}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute text-lg font-black text-slate-900">{stats.total_workspaces}</span>
                </div>
                <span className="text-[10px] font-bold text-slate-600 bg-slate-50 px-2 py-0.5 rounded border border-slate-200 mt-2 uppercase">Limit: 50 max</span>
              </div>
            </div>

            {/* Database Cleaner Maintenance */}
            <div className="card bg-white border border-red-200 p-6 md:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <h3 className="text-lg font-extrabold text-red-600 flex items-center gap-2">
                  🛡️ Demo Cleaner Maintenance
                </h3>
                <p className="text-slate-500 text-xs leading-relaxed">
                  Temporary workspaces starting with the prefix <strong>demo_</strong> are automatically flagged for removal after 24 hours. Running this database cleaner drops old demo PostgreSQL schemas to reclaim space.
                </p>
              </div>
              <button
                onClick={handlePurgeDemos}
                className="px-6 py-3.5 bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md active:scale-95 flex-shrink-0"
              >
                🧹 Purge Old Demos
              </button>
            </div>
          </section>
        )}
      </main>

      {/* Password Reset Modal */}
      {isPasswordModalOpen && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white border border-slate-200/80 rounded-3xl p-6 md:p-8 shadow-2xl max-w-md w-full text-left relative animate-scaleUp">
            <button
              onClick={() => {
                setIsPasswordModalOpen(false);
                setNewPassword('');
                setSelectedTenant(null);
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-lg hover:bg-slate-100 font-bold"
              aria-label="Close modal"
              disabled={resettingPassword}
            >
              ✕
            </button>
            <h3 className="text-lg font-bold text-slate-900 mb-2 flex items-center gap-2">
              <Key size={18} className="text-orange-500" /> Force password update
            </h3>
            <p className="text-slate-500 text-xs mb-6 leading-relaxed">
              Reset password for the admin account in workspace: <strong>{selectedTenant?.name}</strong> (/t/{selectedTenant?.slug}).
            </p>

            <form onSubmit={handlePasswordResetSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">New Admin Password <span className="text-red-500">*</span></label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="input text-sm"
                  required
                  autoFocus
                  disabled={resettingPassword}
                />
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="submit"
                  disabled={resettingPassword}
                  className="w-full bg-[#1f4287] hover:bg-blue-800 py-3 rounded-xl text-white font-extrabold transition-all text-sm shadow-md active:scale-98 disabled:opacity-50"
                >
                  {resettingPassword ? 'Updating Hash...' : 'Update Password'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPasswordModalOpen(false);
                    setNewPassword('');
                    setSelectedTenant(null);
                  }}
                  disabled={resettingPassword}
                  className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 py-3 rounded-xl text-slate-700 font-bold transition-all text-sm active:scale-98"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Cascade Delete Modal */}
      {isDeleteModalOpen && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white border border-red-200 rounded-3xl p-6 md:p-8 shadow-2xl max-w-md w-full text-left relative animate-scaleUp">
            <button
              onClick={() => {
                setIsDeleteModalOpen(false);
                setConfirmSlug('');
                setSelectedTenant(null);
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-lg hover:bg-slate-100 font-bold"
              aria-label="Close modal"
              disabled={deletingTenant}
            >
              ✕
            </button>
            <h3 className="text-lg font-bold text-red-600 mb-2 flex items-center gap-2">
              <ShieldAlert size={18} /> Cascade delete schema!
            </h3>
            <p className="text-slate-500 text-xs mb-4 leading-relaxed">
              This will completely drop the PostgreSQL schema partition <strong>tenant_{selectedTenant?.slug}</strong> and remove all class records, students, and logs permanently.
            </p>

            <form onSubmit={handleDeleteTenantSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2 leading-relaxed">
                  Type the workspace slug <span className="font-mono bg-red-50 border border-red-100 text-red-600 px-1.5 py-0.5 rounded font-extrabold">{selectedTenant?.slug}</span> to confirm wipe:
                </label>
                <input
                  type="text"
                  value={confirmSlug}
                  onChange={(e) => setConfirmSlug(e.target.value)}
                  placeholder="type-slug-here"
                  className="input font-mono text-sm border-red-200 bg-red-50/20 text-red-700"
                  required
                  autoFocus
                  disabled={deletingTenant}
                />
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="submit"
                  disabled={deletingTenant}
                  className="w-full bg-red-600 hover:bg-red-700 py-3 rounded-xl text-white font-extrabold transition-all text-sm shadow-md active:scale-98 disabled:opacity-50"
                >
                  {deletingTenant ? 'Cascade Dropping Schema...' : 'Wipe Workspace Permanently'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsDeleteModalOpen(false);
                    setConfirmSlug('');
                    setSelectedTenant(null);
                  }}
                  disabled={deletingTenant}
                  className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 py-3 rounded-xl text-slate-700 font-bold transition-all text-sm active:scale-98"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Configure Plan Modal */}
      {isPlanModalOpen && selectedTenant && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white border border-slate-200/80 rounded-3xl p-6 md:p-8 shadow-2xl max-w-md w-full text-left relative animate-scaleUp">
            <button
              onClick={() => {
                setIsPlanModalOpen(false);
                setSelectedTenant(null);
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-lg hover:bg-slate-100 font-bold"
              aria-label="Close modal"
            >
              ✕
            </button>
            <h3 className="text-lg font-bold text-slate-900 mb-2 flex items-center gap-2">
              <Settings size={18} className="text-orange-500" /> Configure plan details
            </h3>
            <p className="text-slate-500 text-xs mb-6 leading-relaxed">
              Update billing and duration details for workspace: <strong>{selectedTenant?.name}</strong> (/t/{selectedTenant?.slug}).
            </p>

            <form onSubmit={handleEditPlanSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Plan Tier</label>
                <select
                  value={planForm.plan_tier}
                  onChange={(e) => handleTierChange(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-950 font-medium outline-none focus:border-orange-500 focus:bg-white transition-all cursor-pointer"
                >
                  <option value="starter">Free Starter</option>
                  <option value="pro">Institution Pro</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Billing Duration</label>
                <select
                  value={planForm.plan_duration}
                  onChange={(e) => handleDurationChange(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-950 font-medium outline-none focus:border-orange-500 focus:bg-white transition-all cursor-pointer"
                >
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Plan Start Date</label>
                <input
                  type="date"
                  value={planForm.plan_start_date}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-950 font-medium outline-none focus:border-orange-500 focus:bg-white transition-all cursor-pointer"
                  required
                />
              </div>

              <div className="flex items-center gap-2 py-1">
                <input
                  type="checkbox"
                  id="never_expires"
                  checked={planForm.never_expires}
                  onChange={(e) => handleNeverExpiresChange(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500 cursor-pointer"
                />
                <label htmlFor="never_expires" className="text-xs font-bold text-slate-700 select-none cursor-pointer">
                  Plan Never Expires
                </label>
              </div>

              {!planForm.never_expires && (
                <div className="animate-fadeIn">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Expiration Date</label>
                  <input
                    type="date"
                    value={planForm.plan_expires_at}
                    onChange={(e) => setPlanForm({ ...planForm, plan_expires_at: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-950 font-medium outline-none focus:border-orange-500 focus:bg-white transition-all cursor-pointer"
                    required={!planForm.never_expires}
                  />
                </div>
              )}

              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="submit"
                  className="w-full bg-[#1f4287] hover:bg-blue-800 py-3 rounded-xl text-white font-extrabold transition-all text-sm shadow-md active:scale-98"
                >
                  Save Plan Changes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlanModalOpen(false);
                    setSelectedTenant(null);
                  }}
                  className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 py-3 rounded-xl text-slate-700 font-bold transition-all text-sm active:scale-98"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Workspace Schema Details Modal */}
      {isDetailsModalOpen && selectedDetailsTenant && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-2xl max-w-5xl w-full text-left relative animate-scaleUp flex flex-col max-h-[85vh]">
            <button
              onClick={() => {
                setIsDetailsModalOpen(false);
                setSelectedDetailsTenant(null);
                setDetailsData({ admins: [], hods: [], teachers: [], students: [] });
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-lg hover:bg-slate-100 font-bold"
              aria-label="Close modal"
            >
              ✕
            </button>
            
            <div className="border-b border-slate-100 pb-4 mb-4">
              <span className="text-[10px] font-black uppercase text-orange-600 tracking-wider">Workspace Drill-down</span>
              <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                🏫 {selectedDetailsTenant.name} Details
              </h3>
              <p className="text-slate-400 text-xs mt-1">
                Active Schema: <span className="font-mono text-orange-600 font-bold">tenant_{selectedDetailsTenant.slug}</span> | Admin Contact: {selectedDetailsTenant.admin_email}
              </p>
            </div>

            {loadingDetails ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3 grow">
                <div className="animate-spin w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full" />
                <span className="text-xs text-slate-500 font-bold">Querying isolated schema tables...</span>
              </div>
            ) : (
              <div className="flex flex-col overflow-hidden grow">
                {/* Tabs switcher */}
                <div className="flex border-b border-slate-200 mb-4">
                  {[
                    { id: 'admins', label: 'Admins', count: detailsData.admins.length },
                    { id: 'hods', label: 'Managers (HODs)', count: detailsData.hods.length },
                    { id: 'teachers', label: 'Teachers', count: detailsData.teachers.length },
                    { id: 'students', label: 'Students', count: detailsData.students.length },
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setDetailsTab(tab.id);
                        setDetailsSearchQuery('');
                      }}
                      className={`px-4 py-2 text-xs font-bold border-b-2 transition-all ${
                        detailsTab === tab.id
                          ? 'border-orange-600 text-orange-600'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {tab.label} <span className="text-[10px] font-mono font-black text-slate-400">({tab.count})</span>
                    </button>
                  ))}
                </div>

                {/* Local search bar */}
                <div className="mb-4">
                  <input
                    type="text"
                    value={detailsSearchQuery}
                    onChange={(e) => setDetailsSearchQuery(e.target.value)}
                    placeholder={`Search ${detailsTab} by name or email...`}
                    className="w-full max-w-sm border border-slate-200 bg-slate-50 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-orange-500 text-slate-900 font-medium"
                  />
                </div>

                {/* Table Container */}
                <div className="overflow-y-auto border border-slate-100 rounded-2xl grow min-h-[250px]">
                  {/* admins view */}
                  {detailsTab === 'admins' && (
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-slate-50 text-slate-400 font-bold uppercase tracking-wider select-none border-b border-slate-100">
                        <tr>
                          <th className="p-3">ID</th>
                          <th className="p-3">Name</th>
                          <th className="p-3">Email Address</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium">
                        {detailsData.admins.filter(a => 
                          a.name.toLowerCase().includes(detailsSearchQuery.toLowerCase()) || 
                          a.email.toLowerCase().includes(detailsSearchQuery.toLowerCase())
                        ).length === 0 ? (
                          <tr>
                            <td colSpan={3} className="text-center py-10 text-slate-400 font-bold">No admins found.</td>
                          </tr>
                        ) : (
                          detailsData.admins.filter(a => 
                            a.name.toLowerCase().includes(detailsSearchQuery.toLowerCase()) || 
                            a.email.toLowerCase().includes(detailsSearchQuery.toLowerCase())
                          ).map(a => (
                            <tr key={a.id} className="hover:bg-slate-50/50">
                              <td className="p-3 font-mono">{a.id}</td>
                              <td className="p-3 text-slate-900 font-bold">{a.name}</td>
                              <td className="p-3 font-mono text-slate-600">{a.email}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  )}

                  {/* HODs view */}
                  {detailsTab === 'hods' && (
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-slate-50 text-slate-400 font-bold uppercase tracking-wider select-none border-b border-slate-100">
                        <tr>
                          <th className="p-3">ID</th>
                          <th className="p-3">Name</th>
                          <th className="p-3">Department</th>
                          <th className="p-3">Email Address</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium">
                        {detailsData.hods.filter(h => 
                          h.name.toLowerCase().includes(detailsSearchQuery.toLowerCase()) || 
                          h.email.toLowerCase().includes(detailsSearchQuery.toLowerCase()) ||
                          h.department?.toLowerCase().includes(detailsSearchQuery.toLowerCase())
                        ).length === 0 ? (
                          <tr>
                            <td colSpan={4} className="text-center py-10 text-slate-400 font-bold">No managers/HODs found.</td>
                          </tr>
                        ) : (
                          detailsData.hods.filter(h => 
                            h.name.toLowerCase().includes(detailsSearchQuery.toLowerCase()) || 
                            h.email.toLowerCase().includes(detailsSearchQuery.toLowerCase()) ||
                            h.department?.toLowerCase().includes(detailsSearchQuery.toLowerCase())
                          ).map(h => (
                            <tr key={h.id} className="hover:bg-slate-50/50">
                              <td className="p-3 font-mono">{h.id}</td>
                              <td className="p-3 text-slate-900 font-bold">{h.name}</td>
                              <td className="p-3"><span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px] uppercase border border-slate-200">{h.department}</span></td>
                              <td className="p-3 font-mono text-slate-600">{h.email}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  )}

                  {/* Teachers view */}
                  {detailsTab === 'teachers' && (
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-slate-50 text-slate-400 font-bold uppercase tracking-wider select-none border-b border-slate-100">
                        <tr>
                          <th className="p-3">ID</th>
                          <th className="p-3">Code</th>
                          <th className="p-3">Name</th>
                          <th className="p-3">Department</th>
                          <th className="p-3">Email Address</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium">
                        {detailsData.teachers.filter(t => 
                          t.name.toLowerCase().includes(detailsSearchQuery.toLowerCase()) || 
                          t.email.toLowerCase().includes(detailsSearchQuery.toLowerCase()) ||
                          t.department?.toLowerCase().includes(detailsSearchQuery.toLowerCase()) ||
                          t.teacher_code?.toLowerCase().includes(detailsSearchQuery.toLowerCase())
                        ).length === 0 ? (
                          <tr>
                            <td colSpan={5} className="text-center py-10 text-slate-400 font-bold">No teachers found.</td>
                          </tr>
                        ) : (
                          detailsData.teachers.filter(t => 
                            t.name.toLowerCase().includes(detailsSearchQuery.toLowerCase()) || 
                            t.email.toLowerCase().includes(detailsSearchQuery.toLowerCase()) ||
                            t.department?.toLowerCase().includes(detailsSearchQuery.toLowerCase()) ||
                            t.teacher_code?.toLowerCase().includes(detailsSearchQuery.toLowerCase())
                          ).map(t => (
                            <tr key={t.id} className="hover:bg-slate-50/50">
                              <td className="p-3 font-mono">{t.id}</td>
                              <td className="p-3 font-mono text-orange-600 font-bold">{t.teacher_code}</td>
                              <td className="p-3 text-slate-900 font-bold">{t.name}</td>
                              <td className="p-3"><span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px] uppercase border border-slate-200">{t.department}</span></td>
                              <td className="p-3 font-mono text-slate-600">{t.email}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  )}

                  {/* Students view */}
                  {detailsTab === 'students' && (
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-slate-50 text-slate-400 font-bold uppercase tracking-wider select-none border-b border-slate-100">
                        <tr>
                          <th className="p-3">ID</th>
                          <th className="p-3">Roll No</th>
                          <th className="p-3">Name</th>
                          <th className="p-3">Department</th>
                          <th className="p-3">Email Address</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium">
                        {detailsData.students.filter(s => 
                          s.name.toLowerCase().includes(detailsSearchQuery.toLowerCase()) || 
                          s.email.toLowerCase().includes(detailsSearchQuery.toLowerCase()) ||
                          s.department?.toLowerCase().includes(detailsSearchQuery.toLowerCase()) ||
                          s.roll_no?.toLowerCase().includes(detailsSearchQuery.toLowerCase())
                        ).length === 0 ? (
                          <tr>
                            <td colSpan={6} className="text-center py-10 text-slate-400 font-bold">No students found.</td>
                          </tr>
                        ) : (
                          detailsData.students.filter(s => 
                            s.name.toLowerCase().includes(detailsSearchQuery.toLowerCase()) || 
                            s.email.toLowerCase().includes(detailsSearchQuery.toLowerCase()) ||
                            s.department?.toLowerCase().includes(detailsSearchQuery.toLowerCase()) ||
                            s.roll_no?.toLowerCase().includes(detailsSearchQuery.toLowerCase())
                          ).map(s => (
                            <tr key={s.id} className="hover:bg-slate-50/50">
                              <td className="p-3 font-mono">{s.id}</td>
                              <td className="p-3 font-mono text-slate-900 font-bold">{s.roll_no}</td>
                              <td className="p-3 text-slate-900 font-bold">{s.name}</td>
                              <td className="p-3"><span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px] uppercase border border-slate-200">{s.department}</span></td>
                              <td className="p-3 font-mono text-slate-600">{s.email}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* Custom Inquiry Detail Modal */}
      {isInquiryModalOpen && selectedInquiry && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-2xl max-w-lg w-full text-left relative animate-scaleUp">
            <button
              onClick={() => {
                setIsInquiryModalOpen(false);
                setSelectedInquiry(null);
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-lg hover:bg-slate-100 font-bold"
              aria-label="Close modal"
            >
              ✕
            </button>
            
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-orange-50 border border-orange-100 text-[10px] font-bold text-orange-600 uppercase tracking-wider mb-2">
              Inquiry Details
            </div>
            
            <h3 className="text-xl font-extrabold text-slate-900 mb-1">
              {selectedInquiry.institution_name}
            </h3>
            <p className="text-slate-400 text-xs mb-6">
              Submitted on {new Date(selectedInquiry.created_at).toLocaleString()}
            </p>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Contact Person</span>
                <span className="text-sm font-extrabold text-slate-900">{selectedInquiry.name}</span>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Estimated Scale</span>
                <span className="text-sm font-extrabold text-slate-900">
                  {selectedInquiry.students_count >= 10000 ? '10,000+ students' : selectedInquiry.students_count >= 2000 ? '2,000 - 10,000 students' : selectedInquiry.students_count >= 500 ? '500 - 2,000 students' : 'Under 500 students'}
                </span>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Official Email</span>
                <a href={`mailto:${selectedInquiry.email}`} className="text-sm font-extrabold text-orange-600 hover:underline break-all">{selectedInquiry.email}</a>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Contact Number</span>
                <span className="text-sm font-extrabold text-slate-900">{selectedInquiry.contact_number || 'N/A'}</span>
              </div>
            </div>

            <div className="mb-6">
              <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Custom Requirements & Notes</span>
              <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-4 text-xs font-semibold text-slate-800 leading-relaxed whitespace-pre-wrap max-h-60 overflow-y-auto">
                {selectedInquiry.requirements || 'No custom integration requirements specified.'}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={async () => {
                  await handleToggleInquiryStatus(selectedInquiry);
                  setIsInquiryModalOpen(false);
                  setSelectedInquiry(null);
                }}
                className={`flex-1 py-3 rounded-xl font-extrabold text-xs uppercase tracking-wider transition-all border ${
                  selectedInquiry.status === 'reviewed'
                    ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                    : 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                }`}
              >
                Mark as {selectedInquiry.status === 'reviewed' ? 'Pending' : 'Reviewed'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsInquiryModalOpen(false);
                  setSelectedInquiry(null);
                }}
                className="px-6 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold py-3 rounded-xl text-xs uppercase tracking-wider transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
      {/* Support Ticket Detail Modal */}
      {isTicketModalOpen && selectedTicket && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-2xl max-w-lg w-full text-left relative animate-scaleUp">
            <button
              onClick={() => {
                setIsTicketModalOpen(false);
                setSelectedTicket(null);
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-lg hover:bg-slate-100 font-bold"
              aria-label="Close modal"
            >
              ✕
            </button>
            
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-orange-50 border border-orange-100 text-[10px] font-bold text-orange-600 uppercase tracking-wider mb-2">
              Support Ticket details
            </div>
            
            <h3 className="text-xl font-extrabold text-slate-900 mb-1">
              {selectedTicket.subject}
            </h3>
            <p className="text-slate-400 text-xs mb-6">
              Submitted on {new Date(selectedTicket.created_at).toLocaleString()}
            </p>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Submitter Name</span>
                <span className="text-sm font-extrabold text-slate-900">{selectedTicket.name}</span>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Workspace Slug</span>
                <span className="text-sm font-extrabold text-slate-900 font-mono">
                  {selectedTicket.workspace_slug ? `/t/${selectedTicket.workspace_slug}` : 'General Public'}
                </span>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl col-span-2">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Contact Email Address</span>
                <a href={`mailto:${selectedTicket.email}`} className="text-sm font-extrabold text-orange-600 hover:underline break-all">{selectedTicket.email}</a>
              </div>
            </div>

            <div className="mb-6">
              <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Problem Description & Details</span>
              <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-4 text-xs font-semibold text-slate-800 leading-relaxed whitespace-pre-wrap max-h-60 overflow-y-auto">
                {selectedTicket.message}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={async () => {
                  await handleToggleTicketStatus(selectedTicket);
                  setIsTicketModalOpen(false);
                  setSelectedTicket(null);
                }}
                className={`flex-1 py-3 rounded-xl font-extrabold text-xs uppercase tracking-wider transition-all border ${
                  selectedTicket.status === 'resolved'
                    ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                    : 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                }`}
              >
                Mark as {selectedTicket.status === 'resolved' ? 'Pending' : 'Resolved'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsTicketModalOpen(false);
                  setSelectedTicket(null);
                }}
                className="px-6 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold py-3 rounded-xl text-xs uppercase tracking-wider transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
