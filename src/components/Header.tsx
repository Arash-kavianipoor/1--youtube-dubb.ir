import React from 'react';
import {
  Youtube,
  Sparkles,
  User,
  LogIn,
  LogOut,
  LayoutDashboard,
  Cloud,
  ShieldCheck,
  Clock,
  Home,
  FileText,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

interface HeaderProps {
  hasDefaultKey?: boolean;
  onBack?: () => void;
  onOpenStartupWarning?: () => void;
  onOpenAuth?: () => void;
  onNavigateAdmin?: () => void;
  onNavigateUserDashboard?: () => void;
  onNavigateHistory?: () => void;
  onNavigateGuide?: () => void;
  onNavigateAuth?: () => void;
  onToggleDashboard?: () => void;
  isDashboardActive?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  hasDefaultKey,
  onBack,
  onOpenStartupWarning,
  onOpenAuth,
  onNavigateAdmin,
  onNavigateUserDashboard,
  onNavigateHistory,
  onNavigateGuide,
  onNavigateAuth,
  onToggleDashboard,
  isDashboardActive = false,
}) => {
  const { currentUser, isAdmin, logout } = useAuth();

  return (
    <header className="hidden lg:block w-full border-b border-neutral-800/80 bg-[#12141a]/95 backdrop-blur-md sticky top-0 z-30 shadow-md shadow-black/20">
      <div className="w-full px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          {/* Brand Logo */}
          <div
            id="youtube-brand-logo"
            className="w-12 h-10 sm:w-14 sm:h-11 rounded-xl overflow-hidden shadow-lg shadow-black/50 ring-1 ring-neutral-700/50 transition-transform duration-200 hover:scale-105 shrink-0 flex items-center justify-center bg-black p-0.5"
            title="لوگوی رسمی دوبله یوتیوب (youtube-dubb.ir)"
          >
            <img
              src="/logo.webp"
              alt="لوگوی رسمی دوبله یوتیوب | youtube-dubb.ir"
              className="w-full h-full object-contain rounded-lg"
              width="56"
              height="44"
              loading="eager"
            />
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-black text-white tracking-tight">دوبله یوتیوب</h1>
              <span className="text-[10px] sm:text-[11px] px-2.5 py-0.5 rounded-full bg-red-950/70 text-red-400 border border-red-800/70 font-bold flex items-center gap-1" dir="ltr">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
                youtube-dubb.ir
              </span>
            </div>
            <p className="text-[11px] text-neutral-400 font-medium hidden sm:block">
              استودیو تخصصی دوبله صدای فارسی به ۱۹ زبان با هوش مصنوعی
            </p>
          </div>
        </div>

        {/* Menu Actions */}
        <div className="flex items-center gap-2 text-xs text-neutral-300">
          {/* Guide Page Link */}
          {onNavigateGuide && (
            <button
              type="button"
              id="header-guide-nav-button"
              onClick={onNavigateGuide}
              className="px-3 py-1.5 rounded-xl border border-neutral-700 bg-[#181a24] hover:bg-neutral-800 text-neutral-200 hover:text-white transition-all cursor-pointer shadow-2xs flex items-center gap-1.5 text-xs font-medium"
              title="آموزش گام‌به‌گام دوبله یوتیوب"
            >
              <BookOpen className="w-3.5 h-3.5 text-red-400" />
              <span className="hidden sm:inline">راهنمای استفاده</span>
            </button>
          )}

          {/* History Page Link */}
          {onNavigateHistory && (
            <button
              type="button"
              id="header-history-nav-button"
              onClick={onNavigateHistory}
              className="px-3 py-1.5 rounded-xl border border-neutral-700 bg-[#181a24] hover:bg-neutral-800 text-neutral-200 hover:text-white transition-all cursor-pointer shadow-2xs flex items-center gap-1.5 text-xs font-medium"
              title="آرشیو و تاریخچه پروژه‌ها"
            >
              <FileText className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden sm:inline">آرشیو پروژه‌ها</span>
            </button>
          )}

          {/* Guidelines / Startup Warning */}
          {onOpenStartupWarning && (
            <div className="relative group">
              <button
                type="button"
                id="header-guidelines-warning-button"
                onClick={onOpenStartupWarning}
                className="p-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 transition-colors cursor-pointer shadow-2xs flex items-center justify-center"
                title="راهنما و توصیه‌های پایداری دوبله"
                aria-label="راهنمای پایداری"
              >
                <Sparkles className="w-4 h-4 text-amber-400" />
              </button>
              <div className="pointer-events-none absolute top-full mt-2 left-1/2 -translate-x-1/2 hidden group-hover:flex flex-col items-center z-50 whitespace-nowrap animate-in fade-in duration-150">
                <div className="w-2 h-2 -mb-1 rotate-45 bg-neutral-900 border-t border-l border-neutral-700" />
                <span className="px-2.5 py-1 rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-100 text-[11px] font-medium shadow-xl shadow-black/50">
                  راهنما و توصیه‌های پایداری دوبله
                </span>
              </div>
            </div>
          )}

          {/* Admin Panel Button if admin is logged in */}
          {isAdmin && onNavigateAdmin && (
            <div className="relative group">
              <button
                type="button"
                id="header-admin-panel-button"
                onClick={onNavigateAdmin}
                className="p-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white shadow-md shadow-amber-950/50 cursor-pointer transition-all flex items-center justify-center"
                title="صفحه مستقل پنل مدیریت سامانه"
                aria-label="پنل مدیریت سامانه"
              >
                <ShieldCheck className="w-4 h-4 text-white" />
              </button>
              <div className="pointer-events-none absolute top-full mt-2 left-1/2 -translate-x-1/2 hidden group-hover:flex flex-col items-center z-50 whitespace-nowrap animate-in fade-in duration-150">
                <div className="w-2 h-2 -mb-1 rotate-45 bg-neutral-900 border-t border-l border-neutral-700" />
                <span className="px-2.5 py-1 rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-100 text-[11px] font-medium shadow-xl shadow-black/50">
                  صفحه مستقل پنل مدیریت (Kaviani)
                </span>
              </div>
            </div>
          )}

          {/* User Authentication & Controls */}
          {currentUser ? (
            <div className="flex items-center gap-2">
              {/* History / Archive Standalone Page Button */}
              {onNavigateHistory && (
                <div className="relative group">
                  <button
                    type="button"
                    id="header-history-button"
                    onClick={onNavigateHistory}
                    className="p-2.5 rounded-xl border border-neutral-700 bg-[#181a24] hover:bg-neutral-800 text-neutral-200 transition-colors cursor-pointer shadow-2xs flex items-center justify-center"
                    title="آرشیو و تاریخچه پروژه‌ها"
                    aria-label="آرشیو پروژه‌ها"
                  >
                    <FileText className="w-4 h-4 text-blue-400" />
                  </button>
                  <div className="pointer-events-none absolute top-full mt-2 left-1/2 -translate-x-1/2 hidden group-hover:flex flex-col items-center z-50 whitespace-nowrap animate-in fade-in duration-150">
                    <div className="w-2 h-2 -mb-1 rotate-45 bg-neutral-900 border-t border-l border-neutral-700" />
                    <span className="px-2.5 py-1 rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-100 text-[11px] font-medium shadow-xl shadow-black/50">
                      صفحه مستقل آرشیو و پروژه‌ها
                    </span>
                  </div>
                </div>
              )}

              {/* User Profile Button (Navigates to Standalone /dashboard page) */}
              <div className="relative group">
                <button
                  type="button"
                  id="header-user-profile-badge"
                  onClick={onNavigateUserDashboard}
                  className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-neutral-900/90 hover:bg-neutral-800 border border-neutral-800 hover:border-neutral-700 text-neutral-300 shadow-2xs flex items-center gap-2 cursor-pointer transition-colors"
                  title="مشاهده صفحه مستقل داشبورد کاربری"
                  aria-label="داشبورد کاربری"
                >
                  {isAdmin ? (
                    <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                  ) : currentUser.status === 'pending' ? (
                    <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                  ) : (
                    <User className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                  <span className="text-xs font-bold text-neutral-200 hidden md:inline max-w-[120px] truncate">
                    {currentUser.name || currentUser.email.split('@')[0]}
                  </span>
                  {!isAdmin && currentUser.status === 'approved' && !currentUser.isExpired && currentUser.daysRemaining !== undefined && (
                    <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-800/80 hidden sm:inline">
                      {currentUser.daysRemaining} روز
                    </span>
                  )}
                </button>
                <div className="pointer-events-none absolute top-full mt-2 left-1/2 -translate-x-1/2 hidden group-hover:flex flex-col items-center z-50 whitespace-nowrap animate-in fade-in duration-150">
                  <div className="w-2 h-2 -mb-1 rotate-45 bg-neutral-900 border-t border-l border-neutral-700" />
                  <div className="px-3 py-2 rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-100 text-[11px] font-medium shadow-xl shadow-black/50 space-y-1 text-right">
                    <div className="font-bold text-neutral-200">
                      {isAdmin ? 'مدیریت سامانه' : currentUser.name || 'کاربر سامانه'}
                    </div>
                    <div className="text-[10px] text-neutral-400 font-mono" dir="ltr">
                      {currentUser.email}
                    </div>
                    <div className="text-[10px] text-blue-400 pt-1 border-t border-neutral-800">
                      برای ورود به صفحه مستقل داشبورد کاربری کلیک کنید
                    </div>
                  </div>
                </div>
              </div>

              {/* Logout Button (Icon with Tooltip) */}
              <div className="relative group">
                <button
                  type="button"
                  id="header-logout-button"
                  onClick={logout}
                  className="p-2.5 rounded-xl border border-red-900/80 bg-red-950/40 hover:bg-red-900/60 text-red-300 hover:text-red-100 transition-all cursor-pointer shadow-xs flex items-center justify-center shrink-0"
                  title="خروج از حساب کاربری"
                  aria-label="خروج از حساب کاربری"
                >
                  <LogOut className="w-4 h-4 text-red-400" />
                </button>
                <div className="pointer-events-none absolute top-full mt-2 left-0 hidden group-hover:flex flex-col items-center z-50 whitespace-nowrap animate-in fade-in duration-150">
                  <div className="w-2 h-2 -mb-1 rotate-45 bg-neutral-900 border-t border-l border-neutral-700" />
                  <span className="px-2.5 py-1 rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-100 text-[11px] font-medium shadow-xl shadow-black/50">
                    خروج از حساب کاربری
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* Login & Register Button (Navigates to Standalone /auth page) */
            <div className="relative group">
              <button
                type="button"
                id="header-auth-login-button"
                onClick={onNavigateAuth || onOpenAuth}
                className="py-1.5 px-3 rounded-xl bg-red-600 hover:bg-red-500 border border-red-500 text-white transition-colors cursor-pointer shadow-xs flex items-center gap-1.5 text-xs font-bold"
                title="صفحه مستقل ورود یا ثبت‌نام"
                aria-label="ورود یا ثبت‌نام"
              >
                <LogIn className="w-4 h-4" />
                <span className="hidden sm:inline">ورود / عضویت</span>
              </button>
              <div className="pointer-events-none absolute top-full mt-2 left-0 hidden group-hover:flex flex-col items-center z-50 whitespace-nowrap animate-in fade-in duration-150">
                <div className="w-2 h-2 -mb-1 rotate-45 bg-neutral-900 border-t border-l border-neutral-700" />
                <span className="px-2.5 py-1 rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-100 text-[11px] font-medium shadow-xl shadow-black/50">
                  صفحه مستقل ورود و ثبت‌نام یوتیوبرها
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
