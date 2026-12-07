import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  X,
  Users,
  Clock,
  CheckCircle2,
  AlertCircle,
  Search,
  RefreshCw,
  Trash2,
  Calendar,
  KeyRound,
  FileText,
  UserCheck,
  UserX,
  PlusCircle,
  HelpCircle,
  LogOut,
  Ban,
  Shield,
  Activity,
  Unlock,
  AlertTriangle,
  Globe,
  Radio,
  Receipt,
  Database,
  CreditCard,
  Check,
  Download,
  FileEdit,
  MessageSquare,
  Cloud,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { AdminManagedUser, CloudflareD1Health } from '../types/auth.ts';
import { InfoTooltip } from './Tooltip.tsx';
import { ApiDiagnosticsPanel } from './ApiDiagnosticsPanel.tsx';

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({ isOpen, onClose }) => {
  const {
    currentUser,
    adminUsers,
    isLoadingAdminUsers,
    fetchAdminUsers,
    approveUser,
    rejectUser,
    deleteUserFromAdmin,
    blockedIps,
    securityLogs,
    isLoadingSecurity,
    fetchSecurityData,
    manuallyBlockIp,
    unblockIp,
    clearSecurityLogs,
    adminInvoices,
    fetchAdminInvoices,
    verifyInvoice,
    rejectInvoice,
    updateUserAdminNotes,
    updateInvoiceAdminNotes,
    d1Config,
    fetchD1Health,
    downloadD1Backup,
    logout,
  } = useAuth();

  // Tabs: 'users', 'invoices', 'security', or 'diagnostics'
  const [activeTab, setActiveTab] = useState<'users' | 'invoices' | 'security' | 'diagnostics'>('users');

  // Cloudflare D1 Health & Backup states
  const [d1Health, setD1Health] = useState<CloudflareD1Health | null>(null);
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);

  // Invoices tab states
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [invoiceFilterStatus, setInvoiceFilterStatus] = useState<'all' | 'pending' | 'verified' | 'rejected'>('all');
  const [isProcessingInvoiceId, setIsProcessingInvoiceId] = useState<string | null>(null);
  const [editingInvoiceNotesId, setEditingInvoiceNotesId] = useState<string | null>(null);
  const [tempInvoiceNotes, setTempInvoiceNotes] = useState('');

  // Users tab states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'expired'>('all');
  const [selectedMonthsMap, setSelectedMonthsMap] = useState<Record<string, number>>({});
  const [actionMessage, setActionMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [isProcessingId, setIsProcessingId] = useState<string | null>(null);
  const [editingUserNotesId, setEditingUserNotesId] = useState<string | null>(null);
  const [tempUserNotes, setTempUserNotes] = useState('');

  // Security tab states
  const [newBlockIp, setNewBlockIp] = useState('');
  const [newBlockReason, setNewBlockReason] = useState('');
  const [isAddingIp, setIsAddingIp] = useState(false);
  const [securitySearch, setSecuritySearch] = useState('');

  // Close modal when pressing Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Fetch data when opened
  useEffect(() => {
    if (isOpen) {
      fetchAdminUsers();
      fetchSecurityData();
      fetchAdminInvoices();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setActionMessage({ text, type });
    setTimeout(() => setActionMessage(null), 4000);
  };

  const handleVerifyInvoice = async (
    invoiceId: string,
    invoiceNumber: string,
    months: number,
    userEmail?: string
  ) => {
    setIsProcessingInvoiceId(invoiceId);
    const res = await verifyInvoice(invoiceId);
    setIsProcessingInvoiceId(null);
    if (res.success) {
      showFeedback(`فاکتور ${invoiceNumber} با موفقیت تایید شد و اشتراک کاربر (${userEmail || ''}) به مدت ${months} ماه تمدید گردید.`);
    } else {
      showFeedback(res.error || 'خطا در تایید فاکتور', 'error');
    }
  };

  const handleRejectInvoice = async (invoiceId: string, invoiceNumber: string) => {
    if (!confirm(`آیا از رد فاکتور شماره ${invoiceNumber} اطمینان دارید؟`)) return;
    setIsProcessingInvoiceId(invoiceId);
    const res = await rejectInvoice(invoiceId);
    setIsProcessingInvoiceId(null);
    if (res.success) {
      showFeedback(`فاکتور شماره ${invoiceNumber} رد شد.`);
    } else {
      showFeedback(res.error || 'خطا در رد فاکتور', 'error');
    }
  };

  const handleCheckD1Health = async () => {
    setIsCheckingHealth(true);
    const health = await fetchD1Health();
    setIsCheckingHealth(false);
    if (health) {
      setD1Health(health);
      showFeedback(`ارتباط با سرور ابری پایدار و متصل است (پینگ: ${health.latencyMs} میلی‌ثانیه).`);
    } else {
      showFeedback('خطا در بررسی سلامت سرور ابری', 'error');
    }
  };

  const handleDownloadBackup = async () => {
    showFeedback('در حال دانلود نسخه پشتیبان کامل اطلاعات سامانه...');
    await downloadD1Backup();
  };

  const handleSaveUserNotes = async (userId: string) => {
    const res = await updateUserAdminNotes(userId, tempUserNotes);
    if (res.success) {
      setEditingUserNotesId(null);
      showFeedback('یادداشت مدیر در خصوص کاربر با موفقیت ذخیره شد.');
    } else {
      showFeedback(res.error || 'خطا در ثبت یادداشت', 'error');
    }
  };

  const handleSaveInvoiceNotes = async (invoiceId: string) => {
    const res = await updateInvoiceAdminNotes(invoiceId, tempInvoiceNotes);
    if (res.success) {
      setEditingInvoiceNotesId(null);
      showFeedback('یادداشت فاکتور با موفقیت ذخیره شد.');
    } else {
      showFeedback(res.error || 'خطا در ثبت یادداشت', 'error');
    }
  };

  const handleSetMonths = (userId: string, months: number) => {
    setSelectedMonthsMap((prev) => ({ ...prev, [userId]: months }));
  };

  const handleApprove = async (user: AdminManagedUser) => {
    const months = selectedMonthsMap[user.id] || 1;
    setIsProcessingId(user.id);
    const res = await approveUser(user.id, months);
    setIsProcessingId(null);
    if (res.success) {
      showFeedback(`دسترسی کاربر ${user.email} به مدت ${months} ماه با موفقیت تایید و فعال شد.`);
    } else {
      showFeedback(res.error || 'خطا در تایید کاربر', 'error');
    }
  };

  const handleReject = async (user: AdminManagedUser) => {
    if (!confirm(`آیا از تعلیق یا لغو دسترسی کاربر ${user.email} اطمینان دارید؟`)) return;
    setIsProcessingId(user.id);
    const res = await rejectUser(user.id);
    setIsProcessingId(null);
    if (res.success) {
      showFeedback(`دسترسی کاربر ${user.email} لغو گردید.`);
    } else {
      showFeedback(res.error || 'خطا در لغو دسترسی کاربر', 'error');
    }
  };

  const handleDelete = async (user: AdminManagedUser) => {
    if (!confirm(`آیا از حذف کامل حساب کاربر ${user.email} و اطلاعات آن اطمینان دارید؟ این عملیات غیرقابل بازگشت است.`)) {
      return;
    }
    setIsProcessingId(user.id);
    const res = await deleteUserFromAdmin(user.id);
    setIsProcessingId(null);
    if (res.success) {
      showFeedback(`کاربر ${user.email} با موفقیت حذف شد.`);
    } else {
      showFeedback(res.error || 'خطا در حذف کاربر', 'error');
    }
  };

  const handleAddManualBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBlockIp.trim()) return;
    setIsAddingIp(true);
    const res = await manuallyBlockIp(newBlockIp.trim(), newBlockReason.trim() || 'مسدودسازی دستی توسط مدیر');
    setIsAddingIp(false);
    if (res.success) {
      setNewBlockIp('');
      setNewBlockReason('');
      showFeedback(`آدرس آی‌پی ${newBlockIp} با موفقیت بلاک شد.`);
    } else {
      showFeedback(res.error || 'خطا در مسدودسازی آی‌پی', 'error');
    }
  };

  const handleUnblock = async (ip: string) => {
    if (!confirm(`آیا از رفع مسدودیت آی‌پی ${ip} مطمئن هستید؟`)) return;
    const res = await unblockIp(ip);
    if (res.success) {
      showFeedback(`آی‌پی ${ip} با موفقیت رفع مسدودیت شد.`);
    } else {
      showFeedback(res.error || 'خطا در رفع مسدودیت آی‌پی', 'error');
    }
  };

  const handleClearLogs = async () => {
    if (!confirm('آیا از پاک‌سازی تمامی گزارش‌های لاگ امنیتی اطمینان دارید؟')) return;
    const success = await clearSecurityLogs();
    if (success) {
      showFeedback('لاگ‌های امنیتی با موفقیت پاک شدند.');
    } else {
      showFeedback('خطا در پاک‌سازی لاگ‌ها', 'error');
    }
  };

  // Filter users
  const filteredUsers = adminUsers.filter((u) => {
    const matchesSearch =
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.name && u.name.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (filterStatus === 'pending') {
      return u.status === 'pending';
    }
    if (filterStatus === 'approved') {
      return u.status === 'approved' && !u.isExpired;
    }
    if (filterStatus === 'expired') {
      return u.isExpired;
    }
    return true;
  });

  // Filter security logs
  const filteredLogs = securityLogs.filter((log) => {
    if (!securitySearch) return true;
    const q = securitySearch.toLowerCase();
    return (
      log.ip.toLowerCase().includes(q) ||
      (log.details && log.details.toLowerCase().includes(q)) ||
      log.eventType.toLowerCase().includes(q)
    );
  });

  // Filter invoices
  const filteredInvoices = adminInvoices.filter((inv) => {
    const q = invoiceSearch.toLowerCase();
    const matchesSearch =
      inv.invoiceNumber.toLowerCase().includes(q) ||
      (inv.trackingCode && inv.trackingCode.toLowerCase().includes(q)) ||
      (inv.userEmail && inv.userEmail.toLowerCase().includes(q)) ||
      (inv.userName && inv.userName.toLowerCase().includes(q)) ||
      (inv.planName && inv.planName.toLowerCase().includes(q));

    if (!matchesSearch) return false;
    if (invoiceFilterStatus === 'pending') return inv.status === 'pending';
    if (invoiceFilterStatus === 'verified') return inv.status === 'verified';
    if (invoiceFilterStatus === 'rejected') return inv.status === 'rejected';
    return true;
  });

  const totalCount = adminUsers.length;
  const pendingCount = adminUsers.filter((u) => u.status === 'pending').length;
  const activeCount = adminUsers.filter((u) => u.status === 'approved' && !u.isExpired).length;
  const expiredCount = adminUsers.filter((u) => u.isExpired).length;
  const honeypotEventsCount = securityLogs.filter((l) => l.eventType === 'honeypot_trap').length;
  const pendingInvoicesCount = adminInvoices.filter((i) => i.status === 'pending').length;
  const verifiedInvoicesCount = adminInvoices.filter((i) => i.status === 'verified').length;
  const totalVerifiedRevenue = adminInvoices
    .filter((i) => i.status === 'verified')
    .reduce((sum, i) => sum + (i.amount || 0), 0);

  return (
    <div
      id="admin-panel-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-xs animate-in fade-in duration-200 cursor-pointer"
      dir="rtl"
    >
      <div
        id="admin-panel-modal-card"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-5xl bg-[#12141c] border border-neutral-700/80 rounded-2xl shadow-2xl shadow-black flex flex-col max-h-[92vh] overflow-hidden cursor-default"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-neutral-800 bg-[#171924] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-neutral-100">
                  داشبورد جامع مدیریت و امنیت دوبله یوتیوب
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-amber-950/70 border border-amber-800/80 text-amber-300 text-[11px] font-bold">
                  مدیریت ارشد (Arash)
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5">
                مدیریت کاربران، تایید اشتراک، ضد اتک هانی‌پات و مسدودسازی آی‌پی‌های مخرب
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCheckD1Health}
              disabled={isCheckingHealth}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-orange-800/80 bg-orange-950/40 hover:bg-orange-900/60 text-orange-300 text-xs font-bold cursor-pointer transition-colors"
              title="تست پینگ و سلامت سرور ابری"
            >
              <Activity className={`w-3.5 h-3.5 text-orange-400 ${isCheckingHealth ? 'animate-pulse' : ''}`} />
              <span className="hidden md:inline">پینگ سرور</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-blue-800/80 bg-blue-950/40 hover:bg-blue-900/60 text-blue-300 text-xs font-bold cursor-pointer transition-colors"
              title="دانلود فایل پشتیبان کامل دیتابیس (JSON)"
            >
              <Download className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden md:inline">بک‌آپ</span>
            </button>

            <button
              type="button"
              id="admin-header-logout-button"
              onClick={() => {
                logout();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-900/80 bg-red-950/40 hover:bg-red-900/60 text-red-300 text-xs font-bold cursor-pointer transition-colors"
              title="خروج از حساب مدیریت"
            >
              <LogOut className="w-3.5 h-3.5 text-red-400" />
              <span>خروج</span>
            </button>

            <button
              type="button"
              onClick={() => {
                fetchAdminUsers();
                fetchSecurityData();
              }}
              disabled={isLoadingAdminUsers || isLoadingSecurity}
              className="p-2 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 cursor-pointer transition-colors"
              title="بروزرسانی اطلاعات"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingAdminUsers || isLoadingSecurity ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Dashboard Navigation Tabs */}
        <div className="px-5 pt-3 pb-0 bg-[#151722] border-b border-neutral-800 flex items-center gap-3 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'users'
                ? 'border-amber-500 text-amber-400 bg-amber-500/10 rounded-t-lg'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>مدیریت کاربران و اشتراک</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-neutral-800 text-neutral-300 font-mono">
              {totalCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('invoices')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'invoices'
                ? 'border-blue-500 text-blue-400 bg-blue-500/10 rounded-t-lg'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>فاکتورها و پرداخت‌ها</span>
            {adminInvoices.length > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                  pendingInvoicesCount > 0
                    ? 'bg-amber-950 text-amber-300 border border-amber-800 animate-pulse'
                    : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                {adminInvoices.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('security')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'security'
                ? 'border-red-500 text-red-400 bg-red-500/10 rounded-t-lg'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            <span>امنیت، هانی‌پات و آی‌پی‌های بلاک‌شده</span>
            {blockedIps.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-red-950 border border-red-800 text-red-300 font-mono animate-pulse">
                {blockedIps.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('diagnostics')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'diagnostics'
                ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10 rounded-t-lg'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Activity className="w-4 h-4 text-emerald-400" />
            <span>پایش وضعیت و چرخش خودکار APIها</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-950 border border-emerald-800 text-emerald-300 font-mono">
              قانون ۱۵s
            </span>
          </button>

          {/* Cloud Status Badge */}
          <div className="mr-auto hidden sm:flex items-center gap-2 py-1 px-3 rounded-lg bg-neutral-900 border border-neutral-800 text-[11px] text-neutral-300 shrink-0">
            <Cloud className="w-3.5 h-3.5 text-emerald-400" />
            <span>سرویس ابری: <strong className="text-emerald-300">متصل و فعال</strong></span>
          </div>
        </div>

        {/* Feedback Message */}
        {actionMessage && (
          <div
            className={`px-5 py-2.5 text-xs flex items-center justify-between border-b ${
              actionMessage.type === 'success'
                ? 'bg-emerald-950/60 border-emerald-800 text-emerald-300'
                : 'bg-rose-950/60 border-rose-800 text-rose-300'
            }`}
          >
            <span>{actionMessage.text}</span>
            <button
              type="button"
              onClick={() => setActionMessage(null)}
              className="text-[11px] underline opacity-80 hover:opacity-100"
            >
              بستن
            </button>
          </div>
        )}

        {/* ======================= TAB 1: USERS MANAGEMENT ======================= */}
        {activeTab === 'users' && (
          <>
            {/* Statistics Bar */}
            <div className="px-5 py-3 border-b border-neutral-800/80 bg-[#141620] grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl border border-neutral-800 bg-[#181a26]">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-neutral-400">کل کاربران</span>
                  <Users className="w-4 h-4 text-neutral-400" />
                </div>
                <span className="text-lg font-bold font-mono text-neutral-100 mt-1 block">
                  {totalCount}
                </span>
              </div>

              <div className="p-3 rounded-xl border border-amber-900/60 bg-amber-950/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-amber-300">در انتظار تایید</span>
                  <Clock className="w-4 h-4 text-amber-400 animate-pulse" />
                </div>
                <span className="text-lg font-bold font-mono text-amber-300 mt-1 block">
                  {pendingCount}
                </span>
              </div>

              <div className="p-3 rounded-xl border border-emerald-900/60 bg-emerald-950/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-emerald-300">اشتراک فعال</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                </div>
                <span className="text-lg font-bold font-mono text-emerald-300 mt-1 block">
                  {activeCount}
                </span>
              </div>

              <div className="p-3 rounded-xl border border-rose-900/60 bg-rose-950/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-rose-300">منقضی شده</span>
                  <AlertCircle className="w-4 h-4 text-rose-400" />
                </div>
                <span className="text-lg font-bold font-mono text-rose-300 mt-1 block">
                  {expiredCount}
                </span>
              </div>
            </div>

            {/* Filter & Search Controls */}
            <div className="px-5 py-3 border-b border-neutral-800 bg-[#161824] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجو با ایمیل یا نام کاربر..."
                  className="w-full pl-3 pr-9 py-2 bg-[#0c0e14] border border-neutral-700/80 rounded-xl text-xs text-neutral-200 placeholder:text-neutral-500 focus:outline-hidden focus:border-amber-500 transition-colors"
                />
                <Search className="w-4 h-4 text-neutral-500 absolute right-3 top-2.5 pointer-events-none" />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto">
                {(
                  [
                    { key: 'all', label: 'همه', count: totalCount },
                    { key: 'pending', label: 'در انتظار', count: pendingCount },
                    { key: 'approved', label: 'فعال', count: activeCount },
                    { key: 'expired', label: 'منقضی', count: expiredCount },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setFilterStatus(f.key)}
                    className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-colors cursor-pointer shrink-0 ${
                      filterStatus === f.key
                        ? 'bg-neutral-700 text-white font-bold'
                        : 'bg-neutral-800/80 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
                    }`}
                  >
                    <span>{f.label}</span>
                    <span className="mr-1 text-[10px] opacity-75 font-mono">({f.count})</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Users List Container */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {isLoadingAdminUsers && adminUsers.length === 0 ? (
                <div className="text-center py-12 text-neutral-400 text-xs flex items-center justify-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
                  <span>در حال بارگذاری لیست کاربران از سرور...</span>
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="text-center py-12 text-neutral-500 text-xs border border-dashed border-neutral-800 rounded-2xl bg-[#0e1017]">
                  کاربری با این مشخصات یافت نشد.
                </div>
              ) : (
                filteredUsers.map((user) => {
                  const isProcessing = isProcessingId === user.id;
                  const currentMonths = selectedMonthsMap[user.id] || 1;
                  const isSelf = user.id === currentUser?.id || user.role === 'admin';

                  return (
                    <div
                      key={user.id}
                      className={`p-4 rounded-xl border transition-all ${
                        user.status === 'pending'
                          ? 'border-amber-900/60 bg-amber-950/10 hover:border-amber-700'
                          : user.isExpired
                          ? 'border-rose-900/60 bg-rose-950/10 hover:border-rose-700'
                          : 'border-neutral-800 bg-[#161824] hover:border-neutral-700'
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        {/* User Basic Info */}
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-neutral-100 font-mono" dir="ltr">
                              {user.email}
                            </span>

                            {user.name && (
                              <span className="text-xs text-neutral-300 font-medium">({user.name})</span>
                            )}

                            {user.role === 'admin' ? (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                                مدیر سیستم
                              </span>
                            ) : user.status === 'pending' ? (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-950/80 text-amber-300 border border-amber-800 font-bold flex items-center gap-1 animate-pulse">
                                <Clock className="w-3 h-3" />
                                <span>در انتظار بررسی و تایید</span>
                              </span>
                            ) : user.isExpired ? (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-rose-950/70 text-rose-300 border border-rose-800 font-bold">
                                اشتراک منقضی شده
                              </span>
                            ) : (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-950/70 text-emerald-300 border border-emerald-700 font-bold flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>اشتراک تایید شده ({user.approvedMonths || 1} ماهه)</span>
                              </span>
                            )}
                          </div>

                          {/* Expiration Details & Usage Stats */}
                          <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-400 pt-1">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-neutral-500" />
                              <span>عضویت: {new Date(user.createdAt).toLocaleDateString('fa-IR')}</span>
                            </span>

                            {user.expiresAt && (
                              <span
                                className={`inline-flex items-center gap-1 font-mono ${
                                  user.isExpired ? 'text-rose-400 font-bold' : 'text-emerald-400'
                                }`}
                              >
                                <Clock className="w-3.5 h-3.5" />
                                <span>
                                  {user.isExpired
                                    ? `منقضی در: ${new Date(user.expiresAt).toLocaleDateString('fa-IR')}`
                                    : `اعتبار تا: ${new Date(user.expiresAt).toLocaleDateString('fa-IR')} (${user.daysRemaining} روز باقیمانده)`}
                                </span>
                              </span>
                            )}

                            <span className="inline-flex items-center gap-1 bg-neutral-800/80 px-2 py-0.5 rounded-md text-[11px]">
                              <KeyRound className="w-3 h-3 text-red-400" />
                              <span>{user.keysCount || 0} کلید API ذخیره شده</span>
                            </span>

                            <span className="inline-flex items-center gap-1 bg-neutral-800/80 px-2 py-0.5 rounded-md text-[11px]">
                              <FileText className="w-3 h-3 text-blue-400" />
                              <span>{user.transCount || 0} ترجمه ثبت شده</span>
                            </span>
                          </div>
                        </div>

                        {/* Admin Action Controls: Month selector & Approval buttons */}
                        {!isSelf && (
                          <div className="shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-neutral-800">
                            {/* Month Selector Buttons */}
                            <div className="flex items-center gap-1 bg-neutral-900 p-1 rounded-lg border border-neutral-700/80">
                              <span className="text-[10px] text-neutral-400 px-1.5">مدت:</span>
                              {[1, 2, 3, 6, 12].map((m) => (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => handleSetMonths(user.id, m)}
                                  className={`px-2 py-1 text-[11px] rounded-md transition-colors cursor-pointer ${
                                    currentMonths === m
                                      ? 'bg-amber-600 text-white font-bold shadow-xs'
                                      : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
                                  }`}
                                >
                                  {m === 12 ? '۱ سال' : `${m} ماه`}
                                </button>
                              ))}
                            </div>

                            {/* Approve Button */}
                            <button
                              type="button"
                              onClick={() => handleApprove(user)}
                              disabled={isProcessing}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50 transition-colors"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>
                                {user.status === 'pending'
                                  ? `تایید (${currentMonths} ماه)`
                                  : `تمدید (${currentMonths} ماه)`}
                              </span>
                            </button>

                            {/* Reject / Revoke Button */}
                            {user.status === 'approved' && !user.isExpired && (
                              <button
                                type="button"
                                onClick={() => handleReject(user)}
                                disabled={isProcessing}
                                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-rose-300 text-xs cursor-pointer transition-colors"
                                title="لغو دسترسی کاربر"
                              >
                                <UserX className="w-3.5 h-3.5 text-rose-400" />
                                <span>تعلیق</span>
                              </button>
                            )}

                            {/* Delete User Button */}
                            <button
                              type="button"
                              onClick={() => handleDelete(user)}
                              disabled={isProcessing}
                              className="p-1.5 rounded-lg border border-neutral-800 text-neutral-500 hover:text-rose-400 hover:bg-rose-950/40 cursor-pointer transition-colors"
                              title="حذف کامل کاربر"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Admin Notes Section */}
                      <div className="mt-2.5 pt-2 border-t border-neutral-800/80 flex items-center justify-between text-xs text-neutral-400">
                        <div className="flex items-center gap-1.5 flex-1">
                          <MessageSquare className="w-3.5 h-3.5 text-amber-500/80 shrink-0" />
                          {editingUserNotesId === user.id ? (
                            <div className="flex items-center gap-2 flex-1">
                              <input
                                type="text"
                                value={tempUserNotes}
                                onChange={(e) => setTempUserNotes(e.target.value)}
                                placeholder="یادداشت مدیر در خصوص این کاربر..."
                                className="flex-1 px-2.5 py-1 rounded bg-[#0a0b10] border border-neutral-700 text-xs text-neutral-200 focus:outline-hidden focus:border-amber-500"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveUserNotes(user.id)}
                                className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 text-black font-bold text-[11px] cursor-pointer"
                              >
                                ذخیره
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingUserNotesId(null)}
                                className="px-2 py-1 text-neutral-400 hover:text-white text-[11px] cursor-pointer"
                              >
                                انصراف
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-neutral-300">
                              {user.adminNotes ? (
                                <>
                                  <strong className="text-amber-400">یادداشت مدیریت:</strong> {user.adminNotes}
                                </>
                              ) : (
                                <span className="text-neutral-500 italic">بدون یادداشت مدیریتی</span>
                              )}
                            </span>
                          )}
                        </div>

                        {editingUserNotesId !== user.id && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingUserNotesId(user.id);
                              setTempUserNotes(user.adminNotes || '');
                            }}
                            className="text-[11px] text-neutral-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <FileEdit className="w-3 h-3" />
                            <span>{user.adminNotes ? 'ویرایش یادداشت' : 'افزودن یادداشت'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {/* ======================= TAB 2: INVOICES & PAYMENTS (CLOUDFLARE D1) ======================= */}
        {activeTab === 'invoices' && (
          <div className="flex-1 overflow-y-auto flex flex-col">
            {/* Invoices Statistics Bar */}
            <div className="px-5 py-3 border-b border-neutral-800/80 bg-[#141620] grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl border border-neutral-800 bg-[#181a26]">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-neutral-400">کل فاکتورها</span>
                  <Receipt className="w-4 h-4 text-blue-400" />
                </div>
                <div className="text-xl font-bold font-mono text-neutral-100 mt-1">
                  {adminInvoices.length}
                </div>
              </div>

              <div className="p-3 rounded-xl border border-amber-900/60 bg-amber-950/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-amber-300">در انتظار تایید</span>
                  <Clock className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-xl font-bold font-mono text-amber-300 mt-1">
                  {pendingInvoicesCount}
                </div>
              </div>

              <div className="p-3 rounded-xl border border-emerald-900/60 bg-emerald-950/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-emerald-300">تایید شده</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-xl font-bold font-mono text-emerald-300 mt-1">
                  {verifiedInvoicesCount}
                </div>
              </div>

              <div className="p-3 rounded-xl border border-neutral-800 bg-[#181a26]">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-neutral-400">مجموع درآمد تایید شده</span>
                  <CreditCard className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-base font-bold font-mono text-emerald-300 mt-1 truncate">
                  {totalVerifiedRevenue.toLocaleString('fa-IR')} تومان
                </div>
              </div>
            </div>

            {/* Invoices Search & Filter Bar */}
            <div className="px-5 py-3 border-b border-neutral-800 bg-[#12141c] flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-neutral-400 absolute right-3 top-2.5" />
                <input
                  type="text"
                  value={invoiceSearch}
                  onChange={(e) => setInvoiceSearch(e.target.value)}
                  placeholder="جستجو در فاکتور، کد پیگیری یا کاربر..."
                  className="w-full pr-9 pl-3 py-1.5 rounded-lg bg-[#181a26] border border-neutral-700 text-xs text-neutral-200 placeholder:text-neutral-500 focus:outline-hidden focus:border-blue-500 transition-colors"
                />
              </div>

              <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setInvoiceFilterStatus('all')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    invoiceFilterStatus === 'all'
                      ? 'bg-blue-600 text-white font-bold'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  همه ({adminInvoices.length})
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceFilterStatus('pending')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    invoiceFilterStatus === 'pending'
                      ? 'bg-amber-600 text-white font-bold'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  در انتظار ({pendingInvoicesCount})
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceFilterStatus('verified')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    invoiceFilterStatus === 'verified'
                      ? 'bg-emerald-600 text-white font-bold'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  تایید شده ({verifiedInvoicesCount})
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceFilterStatus('rejected')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    invoiceFilterStatus === 'rejected'
                      ? 'bg-rose-600 text-white font-bold'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  رد شده
                </button>
              </div>
            </div>

            {/* Invoices List */}
            <div className="flex-1 p-5 space-y-3">
              {filteredInvoices.length === 0 ? (
                <div className="text-center py-12 text-neutral-400">
                  <Receipt className="w-12 h-12 mx-auto text-neutral-600 mb-3" />
                  <p className="text-sm font-semibold">هیچ فاکتور پرداختی یافت نشد</p>
                  <p className="text-xs text-neutral-500 mt-1">
                    فاکتورهای واریز کاربران از طریق سامانه در این بخش لیست خواهند شد.
                  </p>
                </div>
              ) : (
                filteredInvoices.map((inv) => {
                  const isProcessing = isProcessingInvoiceId === inv.id;
                  return (
                    <div
                      key={inv.id}
                      className="p-4 rounded-xl border border-neutral-800 bg-[#161824] hover:border-neutral-700 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-mono text-xs font-bold text-neutral-100 bg-neutral-900 px-2 py-0.5 rounded border border-neutral-700">
                            {inv.invoiceNumber}
                          </span>
                          <span className="text-xs font-bold text-blue-400">
                            {inv.planName}
                          </span>
                          <span className="text-xs font-mono font-bold text-amber-300 bg-amber-950/60 border border-amber-800/80 px-2 py-0.5 rounded">
                            {inv.amount ? inv.amount.toLocaleString('fa-IR') : '۰'} تومان
                          </span>

                          {inv.status === 'verified' ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300 bg-emerald-950/70 border border-emerald-800 px-2 py-0.5 rounded-full">
                              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                              تایید شده و فعال
                            </span>
                          ) : inv.status === 'rejected' ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-300 bg-rose-950/70 border border-rose-800 px-2 py-0.5 rounded-full">
                              رد شده
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 bg-amber-950/70 border border-amber-800 px-2 py-0.5 rounded-full">
                              <Clock className="w-3 h-3 text-amber-400" />
                              در انتظار بررسی مدیریت
                            </span>
                          )}
                        </div>

                        <div className="text-xs text-neutral-300 flex items-center gap-4 flex-wrap">
                          <span>
                            کاربر: <strong>{inv.userName || inv.userEmail}</strong>
                          </span>
                          <span className="text-neutral-400 font-mono text-[11px]">
                            ({inv.userEmail})
                          </span>
                          <span>
                            کد پیگیری بانکی:{' '}
                            <strong className="font-mono text-amber-400">
                              {inv.trackingCode || '—'}
                            </strong>
                          </span>
                          {inv.cardLastDigits && (
                            <span className="text-neutral-400">
                              (۴ رقم کارت: <strong className="font-mono">{inv.cardLastDigits}</strong>)
                            </span>
                          )}
                        </div>

                        {inv.description && (
                          <p className="text-[11px] text-neutral-400 bg-neutral-900/80 p-2 rounded-lg border border-neutral-800">
                            یادداشت کاربر: {inv.description}
                          </p>
                        )}

                        {/* Admin Notes for Invoice */}
                        <div className="flex items-center gap-1.5 pt-1 text-[11px] text-neutral-400">
                          <MessageSquare className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                          {editingInvoiceNotesId === inv.id ? (
                            <div className="flex items-center gap-2 flex-1">
                              <input
                                type="text"
                                value={tempInvoiceNotes}
                                onChange={(e) => setTempInvoiceNotes(e.target.value)}
                                placeholder="یادداشت مدیریت برای این فاکتور..."
                                className="flex-1 px-2.5 py-1 rounded bg-[#0a0b10] border border-neutral-700 text-xs text-neutral-200 focus:outline-hidden focus:border-blue-500"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveInvoiceNotes(inv.id)}
                                className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] cursor-pointer"
                              >
                                ذخیره
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingInvoiceNotesId(null)}
                                className="px-2 py-1 text-neutral-400 hover:text-white text-[11px] cursor-pointer"
                              >
                                انصراف
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between flex-1">
                              <span>
                                {inv.adminNotes ? (
                                  <>
                                    <strong className="text-blue-300">یادداشت مدیریت:</strong> {inv.adminNotes}
                                  </>
                                ) : (
                                  <span className="text-neutral-500 italic">بدون یادداشت مدیر</span>
                                )}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingInvoiceNotesId(inv.id);
                                  setTempInvoiceNotes(inv.adminNotes || '');
                                }}
                                className="text-[10px] text-neutral-400 hover:text-blue-300 flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <FileEdit className="w-3 h-3" />
                                <span>{inv.adminNotes ? 'ویرایش' : 'یادداشت'}</span>
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="text-[10px] text-neutral-500 flex items-center gap-3">
                          <span>تاریخ ثبت: {new Date(inv.createdAt).toLocaleString('fa-IR')}</span>
                          {inv.paidAt && <span>• تایید در: {new Date(inv.paidAt).toLocaleString('fa-IR')}</span>}
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-2 shrink-0">
                        {inv.status === 'pending' ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleVerifyInvoice(
                                  inv.id,
                                  inv.invoiceNumber,
                                  inv.durationMonths,
                                  inv.userEmail
                                )
                              }
                              disabled={isProcessing}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50 transition-colors"
                            >
                              <Check className="w-4 h-4" />
                              <span>
                                {isProcessing
                                  ? 'در حال تایید...'
                                  : `تایید و شارژ (${inv.durationMonths} ماه)`}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRejectInvoice(inv.id, inv.invoiceNumber)}
                              disabled={isProcessing}
                              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-rose-400 text-xs cursor-pointer transition-colors"
                            >
                              <span>رد فاکتور</span>
                            </button>
                          </>
                        ) : inv.status === 'verified' ? (
                          <div className="text-left">
                            <span className="text-[11px] text-emerald-400 bg-emerald-950/40 px-2 py-1 rounded border border-emerald-900/60 font-medium">
                              اعتبار کاربر شارژ گردید
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] text-neutral-500">فاکتور لغو شده</span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ======================= TAB 3: SECURITY & HONEYPOT & IP FIREWALL ======================= */}
        {activeTab === 'security' && (
          <div className="flex-1 overflow-y-auto p-5 space-y-6">
            {/* Security Top Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl border border-red-900/60 bg-red-950/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-red-300 font-semibold">آی‌پی‌های مسدودشده</span>
                  <Ban className="w-4 h-4 text-red-400" />
                </div>
                <div className="text-xl font-bold font-mono text-red-300 mt-1">
                  {blockedIps.length}
                </div>
                <p className="text-[10px] text-red-400/80 mt-1">
                  تمام درخواست‌های ورودی این آی‌پی‌ها در سطح سرور فیلتر می‌شوند.
                </p>
              </div>

              <div className="p-3.5 rounded-xl border border-amber-900/60 bg-amber-950/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-amber-300 font-semibold">تله‌های هانی‌پات فعال‌شده</span>
                  <Radio className="w-4 h-4 text-amber-400 animate-pulse" />
                </div>
                <div className="text-xl font-bold font-mono text-amber-300 mt-1">
                  {honeypotEventsCount}
                </div>
                <p className="text-[10px] text-amber-400/80 mt-1">
                  ربات‌هایی که فیلد نامرئی هانی‌پات را پر کرده و درجا بلاک شده‌اند.
                </p>
              </div>

              <div className="p-3.5 rounded-xl border border-neutral-800 bg-[#181a26]">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-neutral-300 font-semibold">کل رویدادهای ثبت‌شده</span>
                  <Activity className="w-4 h-4 text-neutral-400" />
                </div>
                <div className="text-xl font-bold font-mono text-neutral-100 mt-1">
                  {securityLogs.length}
                </div>
                <p className="text-[10px] text-neutral-400 mt-1">
                  ثبت تلاش‌های ورود به حساب مدیریت و هانی‌پات
                </p>
              </div>
            </div>

            {/* Manual IP Block Form */}
            <div className="p-4 rounded-xl border border-neutral-800 bg-[#161824]">
              <h4 className="text-xs font-bold text-neutral-200 flex items-center gap-2 mb-2.5">
                <Ban className="w-4 h-4 text-red-400" />
                <span>مسدودسازی دستی آدرس آی‌پی (IP Blacklist)</span>
              </h4>
              <form onSubmit={handleAddManualBlock} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  required
                  value={newBlockIp}
                  onChange={(e) => setNewBlockIp(e.target.value)}
                  placeholder="مثال: 185.220.101.5"
                  dir="ltr"
                  className="sm:w-1/3 px-3 py-2 bg-[#0c0e14] border border-neutral-700 rounded-xl text-xs text-neutral-200 placeholder:text-neutral-500 font-mono text-left focus:outline-hidden focus:border-red-500"
                />
                <input
                  type="text"
                  value={newBlockReason}
                  onChange={(e) => setNewBlockReason(e.target.value)}
                  placeholder="دلیل مسدودسازی (اختیاری: مثلاً حملات بروت‌فورس مکرر)"
                  className="flex-1 px-3 py-2 bg-[#0c0e14] border border-neutral-700 rounded-xl text-xs text-neutral-200 placeholder:text-neutral-500 focus:outline-hidden focus:border-red-500 text-right"
                />
                <button
                  type="submit"
                  disabled={isAddingIp}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shrink-0 transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>{isAddingIp ? 'در حال مسدودسازی...' : 'افزودن به لیست مسدود'}</span>
                </button>
              </form>
            </div>

            {/* Blocked IPs Table */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-neutral-200 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-400" />
                  <span>فهرست آی‌پی‌های مسدودشده در فایروال ({blockedIps.length})</span>
                </h4>
              </div>

              {blockedIps.length === 0 ? (
                <div className="text-center py-6 text-neutral-500 text-xs border border-neutral-800/80 rounded-xl bg-[#0d0f15]">
                  در حال حاضر هیچ آی‌پی مسدودشده‌ای در سامانه ثبت نشده است. سیستم امنیتی فعال و منتظر رهگیری است.
                </div>
              ) : (
                <div className="border border-neutral-800 rounded-xl overflow-hidden bg-[#161824]">
                  <div className="max-h-60 overflow-y-auto divide-y divide-neutral-800/80">
                    {blockedIps.map((b) => (
                      <div key={b.ip} className="p-3 flex items-center justify-between gap-3 text-xs">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-red-400 font-bold text-sm" dir="ltr">
                              {b.ip}
                            </span>
                            <span className="text-[10px] text-neutral-500 font-mono">
                              {new Date(b.blockedAt).toLocaleDateString('fa-IR')} - {new Date(b.blockedAt).toLocaleTimeString('fa-IR')}
                            </span>
                          </div>
                          <div className="text-neutral-400 text-[11px]">{b.reason}</div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleUnblock(b.ip)}
                          className="px-2.5 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-emerald-400 text-[11px] font-medium flex items-center gap-1 cursor-pointer transition-colors"
                          title="رفع انسداد این آی‌پی"
                        >
                          <Unlock className="w-3 h-3 text-emerald-400" />
                          <span>رفع انسداد</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Security Logs Table */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-neutral-200 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-amber-400" />
                  <span>گزارش زنده رویدادهای امنیتی (Audit Logs)</span>
                </h4>
                {securityLogs.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearLogs}
                    className="text-[11px] text-neutral-500 hover:text-red-400 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>پاک‌سازی لاگ‌ها</span>
                  </button>
                )}
              </div>

              {securityLogs.length === 0 ? (
                <div className="text-center py-6 text-neutral-500 text-xs border border-neutral-800/80 rounded-xl bg-[#0d0f15]">
                  هنوز هیچ رویداد امنیتی ثبت نشده است.
                </div>
              ) : (
                <div className="border border-neutral-800 rounded-xl overflow-hidden bg-[#161824]">
                  <div className="max-h-72 overflow-y-auto divide-y divide-neutral-800/80">
                    {filteredLogs.map((log) => {
                      const isTrap = log.eventType === 'honeypot_trap';
                      const isSuccess = log.eventType === 'admin_login_success';
                      const isFail = log.eventType === 'admin_login_failed';

                      return (
                        <div key={log.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  isTrap
                                    ? 'bg-red-950 border border-red-800 text-red-300'
                                    : isSuccess
                                    ? 'bg-emerald-950 border border-emerald-800 text-emerald-300'
                                    : isFail
                                    ? 'bg-amber-950 border border-amber-800 text-amber-300'
                                    : 'bg-neutral-800 text-neutral-300'
                                }`}
                              >
                                {isTrap
                                  ? 'تله هانی‌پات (حمله ربات)'
                                  : isSuccess
                                  ? 'ورود موفق مدیر'
                                  : isFail
                                  ? 'تلاش ناموفق مدیر'
                                  : log.eventType}
                              </span>

                              <span className="font-mono text-neutral-300 font-bold" dir="ltr">
                                IP: {log.ip}
                              </span>
                            </div>

                            <div className="text-neutral-300 text-[11px]">{log.details}</div>
                          </div>

                          <div className="text-[10px] text-neutral-500 font-mono shrink-0" dir="ltr">
                            {new Date(log.timestamp).toLocaleTimeString('fa-IR')}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================= TAB 4: AI TRANSLATION API DIAGNOSTICS & SWITCHING MONITOR ======================= */}
        {activeTab === 'diagnostics' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-[#0e1017]">
            <ApiDiagnosticsPanel
              currentUserId={currentUser?.id}
              currentUserEmail={currentUser?.email}
            />
          </div>
        )}

        {/* Footer */}
        <div className="px-5 py-3 border-t border-neutral-800 bg-[#171924] flex items-center justify-between text-xs text-neutral-400">
          <div className="flex items-center gap-2">
            <InfoTooltip text="سامانه فایروال داخلی دوبله یوتیوب، ربات‌ها را به وسیله هانی‌پات‌های نامرئی رهگیری کرده و بدون تاخیر آی‌پی مهاجم را در فایروال مسدود می‌کند." />
            <span>سیستم امنیتی ضد اتک و رهگیری خودکار هانی‌پات فعال است.</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              id="admin-footer-logout-button"
              onClick={() => {
                logout();
                onClose();
              }}
              className="px-3.5 py-1.5 rounded-lg border border-red-900/80 bg-red-950/40 hover:bg-red-900/60 text-red-300 text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5 text-red-400" />
              <span>خروج از حساب</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs cursor-pointer transition-colors"
            >
              بستن پنل
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
