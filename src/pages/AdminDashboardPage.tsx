import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useSeo } from '../seo/useSeo.ts';
import { AdminManagedUser, CloudflareD1Health } from '../types/auth.ts';
import { ApiDiagnosticsPanel } from '../components/ApiDiagnosticsPanel.tsx';
import {
  ShieldCheck,
  ShieldAlert,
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
  LogOut,
  Ban,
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
  ArrowRight,
  Home,
  Lock,
  Cloud,
} from 'lucide-react';

interface AdminDashboardPageProps {
  onNavigateHome: () => void;
  onNavigateDubbing: () => void;
  onNavigateUserDashboard?: () => void;
  onNavigateHistory?: () => void;
  onOpenAdminLoginModal?: () => void;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  onNavigateHome,
  onNavigateDubbing,
  onNavigateUserDashboard,
  onNavigateHistory,
  onOpenAdminLoginModal,
}) => {
  useSeo({
    title: 'پنل مدیریت ارشد و مانیتورینگ سرویس ابری | دوبله یوتیوب (youtube-dubb.ir)',
    description: 'داشبورد جامع مدیریت ارشد دوبله یوتیوب، تایید فوری اشتراک‌ها و فاکتورها، نظارت بر امنیت و هانی‌پات و مانیتورینگ سرویس ابری اختصاصی.',
    path: '/admin',
    pageType: 'admin',
  });

  const {
    currentUser,
    isLoading,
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

  // Tabs: 'users' | 'invoices' | 'security' | 'health' | 'diagnostics'
  const [activeTab, setActiveTab] = useState<'users' | 'invoices' | 'security' | 'health' | 'diagnostics'>('users');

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

  // Fetch data on mount
  useEffect(() => {
    if (currentUser?.role === 'admin') {
      fetchAdminUsers();
      fetchSecurityData();
      fetchAdminInvoices();
      handleCheckD1Health();
    }
  }, [currentUser?.role]);

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setActionMessage({ text, type });
    setTimeout(() => setActionMessage(null), 4000);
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
      showFeedback(`دسترسی کاربر ${user.email} لغو و تعلیق شد.`);
    } else {
      showFeedback(res.error || 'خطا در تعلیق کاربر', 'error');
    }
  };

  const handleDelete = async (user: AdminManagedUser) => {
    if (
      !confirm(
        `هشدار! آیا از حذف کامل کاربر ${user.email} و تمامی کلیدها و ترجمه‌های مربوط به وی در سامانه اطمینان دارید؟ این عمل غیرقابل بازگشت است.`
      )
    ) {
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
      showFeedback(`فاکتور ${invoiceNumber} تایید و اشتراک کاربر (${userEmail || ''}) به مدت ${months} ماه فعال شد.`);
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
    if (filterStatus === 'pending') return u.status === 'pending';
    if (filterStatus === 'approved') return u.status === 'approved' && !u.isExpired;
    if (filterStatus === 'expired') return u.isExpired;
    return true;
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

  // Filter security logs
  const filteredLogs = securityLogs.filter((log) => {
    if (!securitySearch) return true;
    const q = securitySearch.toLowerCase();
    return (
      log.ip.toLowerCase().includes(q) ||
      (log.details && log.details.toLowerCase().includes(q)) ||
      log.type.toLowerCase().includes(q)
    );
  });

  const totalCount = adminUsers.length;
  const pendingCount = adminUsers.filter((u) => u.status === 'pending').length;
  const activeCount = adminUsers.filter((u) => u.status === 'approved' && !u.isExpired).length;
  const expiredCount = adminUsers.filter((u) => u.isExpired).length;
  const pendingInvoicesCount = adminInvoices.filter((i) => i.status === 'pending').length;
  const verifiedInvoicesCount = adminInvoices.filter((i) => i.status === 'verified').length;
  const totalVerifiedRevenue = adminInvoices
    .filter((i) => i.status === 'verified')
    .reduce((sum, i) => sum + (i.amount || 0), 0);

  // Security gate: If loading, show spinner; if not admin, show access denied / login prompt
  if (isLoading && (!currentUser || currentUser.role !== 'admin')) {
    return (
      <div className="min-h-screen bg-[#0c0d10] text-[#e6e8ec] flex flex-col items-center justify-center p-6" dir="rtl">
        <div className="w-10 h-10 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-xs text-neutral-400 font-medium">در حال تایید اعتبار دسترسی مدیریت ارشد...</p>
      </div>
    );
  }

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="min-h-screen bg-[#0c0d10] text-[#e6e8ec] flex flex-col" dir="rtl">
        <header className="hidden lg:flex border-b border-neutral-800 bg-[#12141a]/95 px-4 sm:px-8 py-3 items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onNavigateHome}
              className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors flex items-center gap-1.5 text-xs font-bold"
            >
              <Home className="w-4 h-4" />
              <span>خانه</span>
            </button>
            <h1 className="text-base font-black text-white">دوبله یوتیوب | پنل مدیریت ارشد</h1>
          </div>
          <button
            onClick={onNavigateDubbing}
            className="text-xs text-red-400 hover:text-red-300 font-bold transition-colors"
          >
            ورود به استودیو دوبله ←
          </button>
        </header>

        <div className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full p-8 rounded-2xl bg-[#12141c] border border-red-900/60 text-center space-y-4 shadow-2xl">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-red-950/60 border border-red-800 flex items-center justify-center text-red-400">
              <Lock className="w-8 h-8" />
            </div>
            <h2 className="text-lg font-bold text-white">دسترسی انحصاری به مدیریت ارشد (Kaviani)</h2>
            <p className="text-xs text-neutral-400 leading-relaxed">
              این صفحه به منظور امنیت اطلاعات پایگاه داده ابری تنها برای مدیر ارشد سامانه فعال می‌باشد. برای ورود با اطلاعات مدیر، روی دکمه زیر کلیک نمایید.
            </p>
            <div className="pt-2 flex flex-col gap-2">
              <button
                onClick={onOpenAdminLoginModal || onNavigateDubbing}
                className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-black font-bold text-xs transition-colors cursor-pointer shadow-md"
              >
                ورود به عنوان مدیر کل (Kaviani)
              </button>
              <button
                onClick={onNavigateHome}
                className="w-full py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs transition-colors cursor-pointer"
              >
                بازگشت به صفحه اصلی
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0c0d10] text-[#e6e8ec] flex flex-col" dir="rtl">
      {/* Top Standalone Page Header */}
      <header className="hidden lg:block border-b border-neutral-800 bg-[#141622] sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={onNavigateDubbing}
              className="p-2 rounded-xl bg-neutral-800/90 hover:bg-neutral-700 text-neutral-300 transition-colors flex items-center gap-1.5 text-xs font-bold"
              title="بازگشت به استودیو دوبله"
            >
              <ArrowRight className="w-4 h-4" />
              <span className="hidden sm:inline">استودیو دوبله</span>
            </button>

            <div>
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 flex items-center justify-center font-bold">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h1 className="text-base font-black text-white tracking-tight">
                  پنل مستقل مدیریت و امنیت دوبله یوتیوب
                </h1>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-950/80 border border-amber-800 text-amber-300 font-bold">
                  مدیریت ارشد (Arash)
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 hidden sm:block">
                تایید فوری کاربران، مانیتورینگ سرویس ابری و فایروال ضد حمله
              </p>
            </div>
          </div>

          {/* Action Tools Header */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleCheckD1Health}
              disabled={isCheckingHealth}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-orange-800/80 bg-orange-950/40 hover:bg-orange-900/60 text-orange-300 text-xs font-bold cursor-pointer transition-colors"
              title="تست پینگ و سلامت سرور ابری"
            >
              <Activity className={`w-3.5 h-3.5 text-orange-400 ${isCheckingHealth ? 'animate-pulse' : ''}`} />
              <span className="hidden md:inline">پینگ سرور</span>
            </button>

            <button
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-blue-800/80 bg-blue-950/40 hover:bg-blue-900/60 text-blue-300 text-xs font-bold cursor-pointer transition-colors"
              title="دانلود فایل پشتیبان کامل اطلاعات سامانه (JSON)"
            >
              <Download className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden md:inline">بک‌آپ اطلاعات</span>
            </button>

            <button
              onClick={() => {
                fetchAdminUsers();
                fetchSecurityData();
                fetchAdminInvoices();
              }}
              disabled={isLoadingAdminUsers || isLoadingSecurity}
              className="p-2 rounded-xl border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 cursor-pointer transition-colors"
              title="بروزرسانی داده‌ها"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingAdminUsers || isLoadingSecurity ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={onNavigateHome}
              className="p-2 rounded-xl border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white transition-colors"
              title="صفحه اصلی"
            >
              <Home className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                logout();
                onNavigateHome();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-900/80 bg-red-950/40 hover:bg-red-900/60 text-red-300 text-xs font-bold cursor-pointer transition-colors"
              title="خروج از حساب مدیریت"
            >
              <LogOut className="w-3.5 h-3.5 text-red-400" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Feedback Toast */}
      {actionMessage && (
        <div
          className={`px-5 py-2.5 text-xs flex items-center justify-between border-b ${
            actionMessage.type === 'success'
              ? 'bg-emerald-950/80 border-emerald-800 text-emerald-300'
              : 'bg-rose-950/80 border-rose-800 text-rose-300'
          }`}
        >
          <div className="max-w-7xl mx-auto w-full flex items-center justify-between">
            <span>{actionMessage.text}</span>
            <button
              onClick={() => setActionMessage(null)}
              className="text-[11px] underline opacity-80 hover:opacity-100 cursor-pointer"
            >
              بستن
            </button>
          </div>
        </div>
      )}

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Navigation Tabs Bar */}
        <nav className="flex items-center gap-2 border-b border-neutral-800 overflow-x-auto pb-0">
          <button
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'users'
                ? 'border-amber-500 text-amber-400 bg-amber-500/10 rounded-t-xl'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>مدیریت کاربران و اشتراک</span>
            <span className="px-2 py-0.5 rounded-full text-xs bg-neutral-800 text-neutral-300 font-mono">
              {totalCount}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('invoices')}
            className={`flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'invoices'
                ? 'border-blue-500 text-blue-400 bg-blue-500/10 rounded-t-xl'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>فاکتورها و پرداخت‌های ابری</span>
            {adminInvoices.length > 0 && (
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-mono ${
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
            onClick={() => setActiveTab('security')}
            className={`flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'security'
                ? 'border-red-500 text-red-400 bg-red-500/10 rounded-t-xl'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            <span>امنیت، هانی‌پات و آی‌پی‌ها</span>
            {blockedIps.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs bg-red-950 border border-red-800 text-red-300 font-mono animate-pulse">
                {blockedIps.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('health')}
            className={`flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'health'
                ? 'border-orange-500 text-orange-400 bg-orange-500/10 rounded-t-xl'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Cloud className="w-4 h-4" />
            <span>پایش سرویس ابری سامانه</span>
            {d1Health && (
              <span className="px-2 py-0.5 rounded-full text-xs bg-emerald-950 border border-emerald-800 text-emerald-300 font-mono">
                {d1Health.latencyMs}ms
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('diagnostics')}
            className={`flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'diagnostics'
                ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10 rounded-t-xl'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Activity className="w-4 h-4 text-emerald-400" />
            <span>پایش وضعیت و چرخش خودکار APIها</span>
            <span className="px-2 py-0.5 rounded-full text-xs bg-emerald-950 border border-emerald-800 text-emerald-300 font-mono">
              قانون ۱۵s
            </span>
          </button>

          {/* Cloud Info Indicator */}
          <div className="mr-auto hidden lg:flex items-center gap-2 py-1 px-3 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-neutral-300 shrink-0">
            <Cloud className="w-4 h-4 text-emerald-400" />
            <span>سرویس ابری: <strong className="text-emerald-300">متصل و فعال</strong></span>
          </div>
        </nav>

        {/* TAB 1: USERS */}
        {activeTab === 'users' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Stats Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl border border-neutral-800 bg-[#161824]">
                <span className="text-xs text-neutral-400 block">کل کاربران ثبت‌نامی</span>
                <span className="text-2xl font-bold font-mono text-white mt-1 block">{totalCount}</span>
              </div>
              <div className="p-4 rounded-2xl border border-amber-900/60 bg-amber-950/20">
                <span className="text-xs text-amber-300 block">در انتظار بررسی و تایید</span>
                <span className="text-2xl font-bold font-mono text-amber-300 mt-1 block">{pendingCount}</span>
              </div>
              <div className="p-4 rounded-2xl border border-emerald-900/60 bg-emerald-950/20">
                <span className="text-xs text-emerald-300 block">اشتراک فعال</span>
                <span className="text-2xl font-bold font-mono text-emerald-300 mt-1 block">{activeCount}</span>
              </div>
              <div className="p-4 rounded-2xl border border-rose-900/60 bg-rose-950/20">
                <span className="text-xs text-rose-300 block">منقضی شده</span>
                <span className="text-2xl font-bold font-mono text-rose-300 mt-1 block">{expiredCount}</span>
              </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="p-4 rounded-2xl border border-neutral-800 bg-[#141620] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-neutral-500 absolute right-3 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجو بر اساس ایمیل، نام یا شناسه کاربر..."
                  className="w-full pr-10 pl-3 py-2 bg-[#0c0e14] border border-neutral-700 rounded-xl text-xs text-white placeholder:text-neutral-500 focus:outline-hidden focus:border-amber-500"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto">
                {[
                  { key: 'all', label: 'همه', count: totalCount },
                  { key: 'pending', label: 'در انتظار', count: pendingCount },
                  { key: 'approved', label: 'فعال', count: activeCount },
                  { key: 'expired', label: 'منقضی', count: expiredCount },
                ].map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setFilterStatus(f.key as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                      filterStatus === f.key
                        ? 'bg-amber-600 text-black shadow-md'
                        : 'bg-neutral-800 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {f.label} ({f.count})
                  </button>
                ))}
              </div>
            </div>

            {/* Users List */}
            <div className="space-y-3">
              {filteredUsers.length === 0 ? (
                <div className="p-12 text-center text-xs text-neutral-400 border border-dashed border-neutral-800 rounded-2xl bg-[#0e1017]">
                  هیچ کاربری با این مشخصات یافت نشد.
                </div>
              ) : (
                filteredUsers.map((user) => {
                  const isProcessing = isProcessingId === user.id;
                  const currentMonths = selectedMonthsMap[user.id] || 1;
                  const isSelf = user.id === currentUser?.id || user.role === 'admin';

                  return (
                    <div
                      key={user.id}
                      className={`p-5 rounded-2xl border transition-all ${
                        user.status === 'pending'
                          ? 'border-amber-900/60 bg-amber-950/15'
                          : user.isExpired
                          ? 'border-rose-900/60 bg-rose-950/15'
                          : 'border-neutral-800 bg-[#161824]'
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-2 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-white font-mono" dir="ltr">
                              {user.email}
                            </span>
                            {user.name && <span className="text-xs text-neutral-300">({user.name})</span>}
                            {user.role === 'admin' ? (
                              <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                                مدیر سیستم
                              </span>
                            ) : user.status === 'pending' ? (
                              <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-800 font-bold flex items-center gap-1 animate-pulse">
                                <Clock className="w-3.5 h-3.5" />
                                <span>در انتظار بررسی مدیریت</span>
                              </span>
                            ) : user.isExpired ? (
                              <span className="text-xs px-2.5 py-0.5 rounded-full bg-rose-950 text-rose-300 border border-rose-800 font-bold">
                                منقضی شده
                              </span>
                            ) : (
                              <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700 font-bold flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>اشتراک فعال ({user.approvedMonths || 1} ماهه)</span>
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-400">
                            <span>عضویت: {new Date(user.createdAt).toLocaleDateString('fa-IR')}</span>
                            {user.expiresAt && (
                              <span className={user.isExpired ? 'text-rose-400 font-bold' : 'text-emerald-400'}>
                                {user.isExpired
                                  ? `منقضی در: ${new Date(user.expiresAt).toLocaleDateString('fa-IR')}`
                                  : `اعتبار تا: ${new Date(user.expiresAt).toLocaleDateString('fa-IR')} (${user.daysRemaining} روز باقی‌مانده)`}
                              </span>
                            )}
                            <span className="bg-neutral-900 px-2 py-0.5 rounded border border-neutral-800 text-[11px]">
                              {user.keysCount || 0} کلید API
                            </span>
                            <span className="bg-neutral-900 px-2 py-0.5 rounded border border-neutral-800 text-[11px]">
                              {user.transCount || 0} ترجمه
                            </span>
                          </div>
                        </div>

                        {/* Action buttons */}
                        {!isSelf && (
                          <div className="flex items-center gap-2 flex-wrap">
                            <div className="flex items-center gap-1 bg-neutral-900 p-1 rounded-xl border border-neutral-700">
                              {[1, 2, 3, 6, 12].map((m) => (
                                <button
                                  key={m}
                                  onClick={() => handleSetMonths(user.id, m)}
                                  className={`px-2.5 py-1 text-xs rounded-lg transition-colors cursor-pointer ${
                                    currentMonths === m
                                      ? 'bg-amber-600 text-black font-bold'
                                      : 'text-neutral-400 hover:text-white'
                                  }`}
                                >
                                  {m === 12 ? '۱ سال' : `${m} ماه`}
                                </button>
                              ))}
                            </div>

                            <button
                              onClick={() => handleApprove(user)}
                              disabled={isProcessing}
                              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md cursor-pointer transition-colors disabled:opacity-50 flex items-center gap-1.5"
                            >
                              <UserCheck className="w-4 h-4" />
                              <span>{user.status === 'pending' ? `تایید (${currentMonths} ماه)` : `تمدید (${currentMonths} ماه)`}</span>
                            </button>

                            {user.status === 'approved' && !user.isExpired && (
                              <button
                                onClick={() => handleReject(user)}
                                disabled={isProcessing}
                                className="px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-rose-400 text-xs transition-colors cursor-pointer"
                                title="لغو اشتراک"
                              >
                                <UserX className="w-4 h-4" />
                              </button>
                            )}

                            <button
                              onClick={() => handleDelete(user)}
                              disabled={isProcessing}
                              className="p-2 rounded-xl bg-neutral-800 hover:bg-rose-950/60 text-neutral-400 hover:text-rose-400 text-xs transition-colors cursor-pointer"
                              title="حذف کامل کاربر"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Admin Notes Section */}
                      <div className="mt-3 pt-3 border-t border-neutral-800/80 flex items-center justify-between text-xs text-neutral-400">
                        <div className="flex items-center gap-2 flex-1">
                          <MessageSquare className="w-4 h-4 text-amber-400 shrink-0" />
                          {editingUserNotesId === user.id ? (
                            <div className="flex items-center gap-2 flex-1 max-w-xl">
                              <input
                                type="text"
                                value={tempUserNotes}
                                onChange={(e) => setTempUserNotes(e.target.value)}
                                placeholder="یادداشت محرمانه مدیریت در خصوص این کاربر..."
                                className="flex-1 px-3 py-1.5 rounded-lg bg-[#0a0b10] border border-neutral-700 text-xs text-white focus:outline-hidden focus:border-amber-500"
                              />
                              <button
                                onClick={() => handleSaveUserNotes(user.id)}
                                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-black font-bold text-xs cursor-pointer"
                              >
                                ذخیره
                              </button>
                              <button
                                onClick={() => setEditingUserNotesId(null)}
                                className="px-2 py-1.5 text-neutral-400 hover:text-white text-xs cursor-pointer"
                              >
                                انصراف
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-neutral-300">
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
                            onClick={() => {
                              setEditingUserNotesId(user.id);
                              setTempUserNotes(user.adminNotes || '');
                            }}
                            className="text-xs text-neutral-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <FileEdit className="w-3.5 h-3.5" />
                            <span>{user.adminNotes ? 'ویرایش یادداشت' : 'افزودن یادداشت'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 2: INVOICES */}
        {activeTab === 'invoices' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Invoices Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl border border-neutral-800 bg-[#161824]">
                <span className="text-xs text-neutral-400 block">کل فاکتورها</span>
                <span className="text-2xl font-bold font-mono text-white mt-1 block">{adminInvoices.length}</span>
              </div>
              <div className="p-4 rounded-2xl border border-amber-900/60 bg-amber-950/20">
                <span className="text-xs text-amber-300 block">در انتظار بررسی</span>
                <span className="text-2xl font-bold font-mono text-amber-300 mt-1 block">{pendingInvoicesCount}</span>
              </div>
              <div className="p-4 rounded-2xl border border-emerald-900/60 bg-emerald-950/20">
                <span className="text-xs text-emerald-300 block">تایید شده</span>
                <span className="text-2xl font-bold font-mono text-emerald-300 mt-1 block">{verifiedInvoicesCount}</span>
              </div>
              <div className="p-4 rounded-2xl border border-neutral-800 bg-[#161824]">
                <span className="text-xs text-neutral-400 block">مجموع درآمد وصولی</span>
                <span className="text-lg font-bold font-mono text-emerald-300 mt-1 block truncate">
                  {totalVerifiedRevenue.toLocaleString('fa-IR')} تومان
                </span>
              </div>
            </div>

            {/* Filter and Search */}
            <div className="p-4 rounded-2xl border border-neutral-800 bg-[#141620] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-neutral-500 absolute right-3 top-3" />
                <input
                  type="text"
                  value={invoiceSearch}
                  onChange={(e) => setInvoiceSearch(e.target.value)}
                  placeholder="جستجو در فاکتور، کد پیگیری یا مشخصات کاربر..."
                  className="w-full pr-10 pl-3 py-2 bg-[#0c0e14] border border-neutral-700 rounded-xl text-xs text-white placeholder:text-neutral-500 focus:outline-hidden focus:border-blue-500"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto">
                <button
                  onClick={() => setInvoiceFilterStatus('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    invoiceFilterStatus === 'all' ? 'bg-blue-600 text-white' : 'bg-neutral-800 text-neutral-400'
                  }`}
                >
                  همه ({adminInvoices.length})
                </button>
                <button
                  onClick={() => setInvoiceFilterStatus('pending')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    invoiceFilterStatus === 'pending' ? 'bg-amber-600 text-black' : 'bg-neutral-800 text-neutral-400'
                  }`}
                >
                  در انتظار ({pendingInvoicesCount})
                </button>
                <button
                  onClick={() => setInvoiceFilterStatus('verified')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    invoiceFilterStatus === 'verified' ? 'bg-emerald-600 text-white' : 'bg-neutral-800 text-neutral-400'
                  }`}
                >
                  تایید شده ({verifiedInvoicesCount})
                </button>
              </div>
            </div>

            {/* Invoices List */}
            <div className="space-y-3">
              {filteredInvoices.length === 0 ? (
                <div className="p-12 text-center text-xs text-neutral-400 border border-dashed border-neutral-800 rounded-2xl bg-[#0e1017]">
                  هیچ فاکتور پرداختی یافت نشد.
                </div>
              ) : (
                filteredInvoices.map((inv) => {
                  const isProcessing = isProcessingInvoiceId === inv.id;
                  return (
                    <div
                      key={inv.id}
                      className="p-5 rounded-2xl border border-neutral-800 bg-[#161824] hover:border-neutral-700 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
                    >
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="font-mono font-bold text-white bg-neutral-900 px-2 py-0.5 rounded border border-neutral-700">
                            {inv.invoiceNumber}
                          </span>
                          <span className="font-bold text-blue-400">{inv.planName}</span>
                          <span className="font-bold text-amber-400 font-mono text-sm">
                            {inv.amount ? inv.amount.toLocaleString('fa-IR') : '۰'} تومان
                          </span>
                          {inv.status === 'verified' ? (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-950 border border-emerald-700 text-emerald-300">
                              تایید شده و فعال
                            </span>
                          ) : inv.status === 'rejected' ? (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-950 border border-rose-700 text-rose-300">
                              رد شده
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-950 border border-amber-700 text-amber-300">
                              در انتظار بررسی
                            </span>
                          )}
                        </div>

                        <div className="text-neutral-400 flex items-center gap-4 flex-wrap text-xs">
                          <span>کاربر: <strong className="text-white">{inv.userName || inv.userEmail}</strong></span>
                          <span>کد پیگیری بانکی: <strong className="font-mono text-amber-300">{inv.trackingCode || '—'}</strong></span>
                          {inv.cardLastDigits && <span>(کارت: <strong className="font-mono">{inv.cardLastDigits}</strong>)</span>}
                          <span>ثبت: {new Date(inv.createdAt).toLocaleString('fa-IR')}</span>
                        </div>

                        {inv.description && (
                          <p className="text-neutral-400 bg-neutral-900/90 p-2.5 rounded-xl border border-neutral-800 text-[11px]">
                            یادداشت کاربر: {inv.description}
                          </p>
                        )}

                        {/* Admin Notes for Invoice */}
                        <div className="flex items-center gap-2 pt-1 text-[11px]">
                          <MessageSquare className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                          {editingInvoiceNotesId === inv.id ? (
                            <div className="flex items-center gap-2 flex-1 max-w-xl">
                              <input
                                type="text"
                                value={tempInvoiceNotes}
                                onChange={(e) => setTempInvoiceNotes(e.target.value)}
                                placeholder="یادداشت مدیریت برای این فاکتور..."
                                className="flex-1 px-3 py-1 rounded-lg bg-[#0a0b10] border border-neutral-700 text-xs text-white focus:outline-hidden focus:border-blue-500"
                              />
                              <button
                                onClick={() => handleSaveInvoiceNotes(inv.id)}
                                className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs cursor-pointer"
                              >
                                ذخیره
                              </button>
                              <button
                                onClick={() => setEditingInvoiceNotesId(null)}
                                className="px-2 py-1 text-neutral-400 hover:text-white text-xs cursor-pointer"
                              >
                                انصراف
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between flex-1">
                              <span>
                                {inv.adminNotes ? (
                                  <>
                                    <strong className="text-blue-300">یادداشت مدیر:</strong> {inv.adminNotes}
                                  </>
                                ) : (
                                  <span className="text-neutral-500 italic">بدون یادداشت مدیر</span>
                                )}
                              </span>
                              <button
                                onClick={() => {
                                  setEditingInvoiceNotesId(inv.id);
                                  setTempInvoiceNotes(inv.adminNotes || '');
                                }}
                                className="text-neutral-400 hover:text-blue-300 flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <FileEdit className="w-3 h-3" />
                                <span>{inv.adminNotes ? 'ویرایش' : 'یادداشت'}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-2 shrink-0">
                        {inv.status === 'pending' ? (
                          <>
                            <button
                              onClick={() => handleVerifyInvoice(inv.id, inv.invoiceNumber, inv.durationMonths, inv.userEmail)}
                              disabled={isProcessing}
                              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-colors cursor-pointer flex items-center gap-1.5"
                            >
                              <Check className="w-4 h-4" />
                              <span>{isProcessing ? 'در حال تایید...' : `تایید و شارژ (${inv.durationMonths} ماه)`}</span>
                            </button>
                            <button
                              onClick={() => handleRejectInvoice(inv.id, inv.invoiceNumber)}
                              disabled={isProcessing}
                              className="px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-rose-400 text-xs transition-colors cursor-pointer"
                            >
                              رد فاکتور
                            </button>
                          </>
                        ) : inv.status === 'verified' ? (
                          <span className="px-3 py-1 rounded-lg bg-emerald-950/60 border border-emerald-800 text-emerald-400 text-xs font-bold">
                            اعتبار کاربر شارژ گردید
                          </span>
                        ) : (
                          <span className="text-neutral-500 text-xs">فاکتور لغو شده</span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 3: SECURITY */}
        {activeTab === 'security' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            {/* Security Overview Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-2xl border border-emerald-900/50 bg-[#141d1a] flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-950/80 border border-emerald-800/80 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <div className="text-xs font-bold text-emerald-300">Google reCAPTCHA v3</div>
                  <div className="text-[11px] text-neutral-400 mt-0.5">
                    موتور هوش مصنوعی ارزیابی رفتار کاربر: <span className="text-emerald-400 font-bold">فعال</span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-purple-900/50 bg-[#1b1526] flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-950/80 border border-purple-800/80 flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <div className="text-xs font-bold text-purple-300">سپر ضد بروت‌فورس (Brute-Force)</div>
                  <div className="text-[11px] text-neutral-400 mt-0.5">
                    محدودیت نرخ ورود: <span className="text-purple-300 font-bold">۵ خطا = ۱۵ دقیقه قفل</span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-rose-900/50 bg-[#211417] flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-950/80 border border-rose-800/80 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5 text-rose-400" />
                </div>
                <div>
                  <div className="text-xs font-bold text-rose-300">هانی‌پات و تله‌های پنهان ربات</div>
                  <div className="text-[11px] text-neutral-400 mt-0.5">
                    تله‌های فعال: <span className="text-rose-300 font-bold">۲ فیلد نامرئی + تحلیل تایمینگ</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Manual block form */}
            <form onSubmit={handleAddManualBlock} className="p-6 rounded-2xl border border-red-900/40 bg-[#161824] space-y-4 max-w-2xl">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Ban className="w-4 h-4 text-red-400" />
                مسدودسازی دستی آدرس آی‌پی (IP Firewall):
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">آدرس آی‌پی:</label>
                  <input
                    type="text"
                    value={newBlockIp}
                    onChange={(e) => setNewBlockIp(e.target.value)}
                    placeholder="مثال: 185.220.101.5"
                    dir="ltr"
                    required
                    className="w-full px-3.5 py-2 rounded-xl bg-[#0a0b10] border border-neutral-700 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">علت مسدودسازی:</label>
                  <input
                    type="text"
                    value={newBlockReason}
                    onChange={(e) => setNewBlockReason(e.target.value)}
                    placeholder="تلاش برای نفوذ / اسپم"
                    className="w-full px-3.5 py-2 rounded-xl bg-[#0a0b10] border border-neutral-700 text-xs text-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={isAddingIp || !newBlockIp.trim()}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs transition-colors cursor-pointer shadow-md"
              >
                {isAddingIp ? 'در حال مسدودسازی...' : 'مسدود کردن آی‌پی'}
              </button>
            </form>

            {/* Blocked IPs Table */}
            <div className="p-6 rounded-2xl border border-neutral-800 bg-[#141620] space-y-3">
              <h3 className="text-sm font-bold text-white">آی‌پی‌های مسدودشده ({blockedIps.length}):</h3>
              {blockedIps.length === 0 ? (
                <div className="p-8 text-center text-xs text-neutral-500">هیچ آدرس آی‌پی در لیست مسدودی وجود ندارد.</div>
              ) : (
                <div className="space-y-2">
                  {blockedIps.map((b) => (
                    <div key={b.ip} className="p-3.5 rounded-xl bg-[#0e1017] border border-neutral-800 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-mono text-red-300 font-bold">{b.ip}</span>
                        <span className="text-neutral-400 mr-3">علت: {b.reason}</span>
                      </div>
                      <button
                        onClick={() => handleUnblock(b.ip)}
                        className="px-3 py-1 rounded-lg bg-neutral-800 hover:bg-emerald-950 text-neutral-300 hover:text-emerald-300 text-xs transition-colors"
                      >
                        رفع مسدودیت
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Security Logs */}
            <div className="p-6 rounded-2xl border border-neutral-800 bg-[#12141c] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">لاگ‌های وقایع امنیتی و هانی‌پات:</h3>
                <button
                  onClick={handleClearLogs}
                  className="text-xs text-neutral-400 hover:text-rose-400 transition-colors"
                >
                  پاک‌سازی لاگ‌ها
                </button>
              </div>

              <div className="space-y-2 max-h-96 overflow-y-auto font-mono text-[11px]">
                {filteredLogs.map((log) => {
                  const isRecaptcha = log.type.includes('recaptcha');
                  const isHoneypot = log.type === 'honeypot_trap';
                  const isBruteForce = log.type === 'brute_force' || log.type === 'rate_limit_exceeded';
                  const isSuccess = log.type.includes('success');

                  const badgeClass = isHoneypot
                    ? 'bg-rose-950 text-rose-300 border-rose-800'
                    : isBruteForce
                    ? 'bg-purple-950 text-purple-300 border-purple-800'
                    : isRecaptcha
                    ? log.type === 'recaptcha_bot_blocked'
                      ? 'bg-red-950 text-red-300 border-red-800'
                      : 'bg-emerald-950 text-emerald-300 border-emerald-800'
                    : isSuccess
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                    : 'bg-amber-950 text-amber-300 border-amber-800';

                  return (
                    <div key={log.id} className="p-2.5 rounded-lg bg-[#0a0b10] border border-neutral-800/80 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded border font-mono font-bold ${badgeClass}`}>
                          {log.type}
                        </span>
                        <span className="text-neutral-300 font-mono text-xs">{log.ip}</span>
                        <span className="text-neutral-500">—</span>
                        <span className="text-neutral-300 text-xs font-sans">{log.details}</span>
                      </div>
                      <span className="text-neutral-500 text-[10px] shrink-0">{new Date(log.createdAt).toLocaleTimeString('fa-IR')}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: DATABASE HEALTH & D1 LATENCY */}
        {activeTab === 'health' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div className="p-6 rounded-2xl border border-neutral-800 bg-[#161824] space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Cloud className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-sm font-bold text-white">وضعیت اتصال و سلامت سرویس ابری:</h3>
                </div>
                <button
                  onClick={handleCheckD1Health}
                  disabled={isCheckingHealth}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-black font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-md"
                >
                  <Activity className={`w-4 h-4 ${isCheckingHealth ? 'animate-spin' : ''}`} />
                  <span>تست آنلاین پینگ سرور</span>
                </button>
              </div>

              {d1Health && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-neutral-800">
                  <div className="p-3.5 rounded-xl bg-[#0e1017] border border-neutral-800">
                    <span className="text-xs text-neutral-400 block">تاخیر پاسخگویی (Latency):</span>
                    <strong className="text-lg font-mono text-emerald-400 mt-1 block">{d1Health.latencyMs} میلی‌ثانیه</strong>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#0e1017] border border-neutral-800">
                    <span className="text-xs text-neutral-400 block">مرکز داده:</span>
                    <strong className="text-lg font-mono text-emerald-300 mt-1 block">سرور ابری مرکزی</strong>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#0e1017] border border-neutral-800">
                    <span className="text-xs text-neutral-400 block">وضعیت:</span>
                    <strong className="text-lg font-bold text-emerald-300 mt-1 block">پایدار و متصل</strong>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#0e1017] border border-neutral-800">
                    <span className="text-xs text-neutral-400 block">کل رکوردهای کاربران:</span>
                    <strong className="text-lg font-mono text-white mt-1 block">{d1Health.tables.users} کاربر</strong>
                  </div>
                </div>
              )}
            </div>

            {/* Tables Breakdown */}
            {d1Health && (
              <div className="p-6 rounded-2xl border border-neutral-800 bg-[#141620] space-y-3">
                <h3 className="text-sm font-bold text-white">آمار تفکیکی رکوردهای سامانه:</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#0e1017] border border-neutral-800 flex justify-between">
                    <span className="text-neutral-400">کاربران (users):</span>
                    <strong className="font-mono text-white">{d1Health.tables.users}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-[#0e1017] border border-neutral-800 flex justify-between">
                    <span className="text-neutral-400">کلیدهای API (api_keys):</span>
                    <strong className="font-mono text-white">{d1Health.tables.apiKeys}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-[#0e1017] border border-neutral-800 flex justify-between">
                    <span className="text-neutral-400">فاکتورها (invoices):</span>
                    <strong className="font-mono text-white">{d1Health.tables.invoices}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-[#0e1017] border border-neutral-800 flex justify-between">
                    <span className="text-neutral-400">ترجمه‌ها (translations):</span>
                    <strong className="font-mono text-white">{d1Health.tables.translations}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-[#0e1017] border border-neutral-800 flex justify-between">
                    <span className="text-neutral-400">آی‌پی‌های بلاک (blocked_ips):</span>
                    <strong className="font-mono text-white">{d1Health.tables.blockedIps}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-[#0e1017] border border-neutral-800 flex justify-between">
                    <span className="text-neutral-400">لاگ‌ها (security_logs):</span>
                    <strong className="font-mono text-white">{d1Health.tables.securityLogs}</strong>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: AI TRANSLATION API DIAGNOSTICS & SWITCHING MONITOR */}
        {activeTab === 'diagnostics' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <ApiDiagnosticsPanel
              currentUserId={currentUser?.id}
              currentUserEmail={currentUser?.email}
            />
          </div>
        )}
      </main>
    </div>
  );
};
