import React, { useState, useEffect } from 'react';
import {
  Mic,
  BookOpen,
  FileText,
  User,
  LogIn,
  LogOut,
  ShieldCheck,
  Sparkles,
  X,
  ChevronUp,
  Shield,
  Layers,
  ExternalLink,
  Clock,
  LayoutDashboard,
  PhoneCall,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { ViewMode } from '../App.tsx';

interface MobileFloatingMenuProps {
  currentView: ViewMode;
  onNavigate: (view: ViewMode) => void;
  onOpenStartupWarning?: () => void;
  onOpenAuth?: () => void;
}

export const MobileFloatingMenu: React.FC<MobileFloatingMenuProps> = ({
  currentView,
  onNavigate,
  onOpenStartupWarning,
  onOpenAuth,
}) => {
  const { currentUser, isAdmin, logout } = useAuth();
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);

  // Close more menu on Escape key
  useEffect(() => {
    if (!isMoreMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMoreMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMoreMenuOpen]);

  const handleTabClick = (view: ViewMode) => {
    setIsMoreMenuOpen(false);
    onNavigate(view);
  };

  const handleAccountClick = () => {
    setIsMoreMenuOpen(false);
    if (!currentUser) {
      onNavigate('auth');
    } else {
      onNavigate(isAdmin ? 'admin' : 'dashboard');
    }
  };

  return (
    <>
      {/* Slide-up Action Sheet / Bottom Drawer for "More" */}
      {isMoreMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end bg-black/70 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setIsMoreMenuOpen(false)}
          dir="rtl"
        >
          <div
            className="w-full max-w-lg mx-auto bg-[#141620] border-t border-neutral-700/80 rounded-t-3xl shadow-2xl p-5 pb-24 text-right space-y-4 animate-in slide-in-from-bottom duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Grab Handle */}
            <div className="w-12 h-1.5 bg-neutral-700 rounded-full mx-auto -mt-1 mb-2 opacity-80" />

            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-8 rounded-lg overflow-hidden ring-1 ring-neutral-700 bg-black p-0.5 flex items-center justify-center">
                  <img
                    src="/logo.webp"
                    alt="دوبله یوتیوب | youtube-dubb.ir"
                    className="w-full h-full object-contain"
                    width="40"
                    height="32"
                  />
                </div>
                <div>
                  <div className="text-sm font-black text-white flex items-center gap-1.5">
                    <span>دوبله یوتیوب</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-950/80 text-red-400 border border-red-800/80 font-bold" dir="ltr">
                      youtube-dubb.ir
                    </span>
                  </div>
                  <div className="text-[11px] text-neutral-400">امکانات و ابزارهای هوشمند سامانه</div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsMoreMenuOpen(false)}
                className="w-8 h-8 rounded-full bg-neutral-800/80 hover:bg-neutral-700 border border-neutral-700 text-neutral-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                title="بستن منو"
                aria-label="بستن منو"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* User Account Quick Card */}
            <div className="p-3.5 rounded-2xl bg-[#1a1c28] border border-neutral-800">
              {currentUser ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-neutral-800 border border-neutral-700 flex items-center justify-center shrink-0">
                        {isAdmin ? (
                          <ShieldCheck className="w-5 h-5 text-amber-400" />
                        ) : (
                          <User className="w-5 h-5 text-emerald-400" />
                        )}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-neutral-100">
                          {currentUser.name || currentUser.email.split('@')[0]}
                        </div>
                        <div className="text-[10px] text-neutral-400 font-mono" dir="ltr">
                          {currentUser.email}
                        </div>
                      </div>
                    </div>

                    {isAdmin ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-950/80 border border-amber-500 text-amber-300">
                        مدیر سامانه
                      </span>
                    ) : currentUser.status === 'approved' && !currentUser.isExpired && currentUser.daysRemaining !== undefined ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-500 text-emerald-300">
                        {currentUser.daysRemaining} روز اعتبار
                      </span>
                    ) : currentUser.status === 'pending' ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-950/80 border border-amber-600 text-amber-300">
                        در انتظار تایید
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-950/80 border border-rose-600 text-rose-300">
                        منقضی
                      </span>
                    )}
                  </div>

                  <div className="pt-2 border-t border-neutral-800 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleTabClick(isAdmin ? 'admin' : 'dashboard')}
                      className="flex-1 py-2 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <LayoutDashboard className="w-3.5 h-3.5 text-blue-400" />
                      <span>{isAdmin ? 'پنل مدیریت سامانه' : 'ورود به داشبورد کاربری'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setIsMoreMenuOpen(false);
                      }}
                      className="py-2 px-3 rounded-xl bg-red-950/40 hover:bg-red-900/60 border border-red-900/60 text-red-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      title="خروج از حساب"
                    >
                      <LogOut className="w-3.5 h-3.5 text-red-400" />
                      <span className="hidden sm:inline">خروج</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-neutral-200">حساب کاربری سامانه</div>
                    <div className="text-[11px] text-neutral-400 mt-0.5">
                      جهت ذخیره پروژه‌ها و تمدید اشتراک وارد شوید
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreMenuOpen(false);
                      if (onOpenAuth) onOpenAuth();
                    }}
                    className="py-2 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all shadow-md shadow-red-950/50 flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>ورود / عضویت</span>
                  </button>
                </div>
              )}
            </div>

            {/* Quick Actions List */}
            <div className="space-y-1.5 text-xs">
              {/* Stability & Guidelines Trigger */}
              {onOpenStartupWarning && (
                <button
                  type="button"
                  onClick={() => {
                    setIsMoreMenuOpen(false);
                    onOpenStartupWarning();
                  }}
                  className="w-full p-3 rounded-xl bg-neutral-900/70 hover:bg-neutral-800/80 border border-neutral-800 text-amber-200 flex items-center justify-between transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-neutral-200">راهنما و توصیه‌های پایداری دوبله</div>
                      <div className="text-[10px] text-neutral-400">پیشنهادات فنی برای بالاترین کیفیت و کمترین لگ</div>
                    </div>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-amber-950/80 text-amber-300 font-bold border border-amber-800/60">
                    مهم
                  </span>
                </button>
              )}

              {/* Admin Panel Direct Link (If Admin) */}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleTabClick('admin')}
                  className="w-full p-3 rounded-xl bg-neutral-900/70 hover:bg-neutral-800/80 border border-amber-900/40 text-neutral-200 flex items-center justify-between transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4 text-amber-400" />
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-amber-200">پنل مدیریت ارشد سامانه</div>
                      <div className="text-[10px] text-neutral-400">مانیتورینگ پایگاه داده، تایید اشتراک و فاکتورها</div>
                    </div>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-amber-950/80 text-amber-300 font-bold">
                    مدیریت
                  </span>
                </button>
              )}

              {/* Standalone Guide Page Link */}
              <button
                type="button"
                onClick={() => handleTabClick('guide')}
                className="w-full p-3 rounded-xl bg-neutral-900/70 hover:bg-neutral-800/80 border border-neutral-800 text-neutral-200 flex items-center justify-between transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-red-600/15 border border-red-500/30 flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4 text-red-400" />
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-neutral-200">راهنمای جامع گام‌به‌گام</div>
                    <div className="text-[10px] text-neutral-400">آموزش کامل دوبله و افزودن ترک صوتی یوتیوب</div>
                  </div>
                </div>
              </button>

              {/* Archive & Projects Link */}
              <button
                type="button"
                onClick={() => handleTabClick('history')}
                className="w-full p-3 rounded-xl bg-neutral-900/70 hover:bg-neutral-800/80 border border-neutral-800 text-neutral-200 flex items-center justify-between transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-blue-600/15 border border-blue-500/30 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4 text-blue-400" />
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-neutral-200">آرشیو و تاریخچه پروژه‌ها</div>
                    <div className="text-[10px] text-neutral-400">دسترسی به صوت‌ها و متون ترجمه‌شده قبلی</div>
                  </div>
                </div>
              </button>
            </div>

            {/* Footer inside drawer */}
            <div className="pt-2 text-center text-[10px] text-neutral-500 flex items-center justify-center gap-2">
              <span>© {new Date().getFullYear()} دوبله یوتیوب (youtube-dubb.ir)</span>
              <span>•</span>
              <a
                href="https://sorena-it.ir"
                target="_blank"
                rel="noopener noreferrer"
                className="text-neutral-400 hover:text-red-400 transition-colors underline underline-offset-2"
              >
                Sorena-IT
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Main Floating Bottom Navigation Dock (Pill Shape) */}
      <nav
        aria-label="منوی موبایل"
        dir="rtl"
        className="fixed bottom-3.5 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-sm sm:max-w-md lg:hidden"
      >
        <div className="bg-[#12141c]/92 backdrop-blur-2xl border border-neutral-700/60 shadow-[0_12px_36px_rgba(0,0,0,0.85)] rounded-full px-2 py-1.5 flex items-center justify-around gap-1 ring-1 ring-white/5">
          {/* TAB 1: Dubbing Studio (Home) */}
          <button
            type="button"
            onClick={() => handleTabClick('dubbing')}
            className={`flex-1 min-h-[46px] flex flex-col items-center justify-center rounded-full px-2 py-1 transition-all duration-200 cursor-pointer active:scale-95 ${
              currentView === 'dubbing'
                ? 'bg-red-500/15 text-red-400 font-bold border border-red-500/30 shadow-xs'
                : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/40'
            }`}
            title="استودیو دوبله صوتی"
          >
            <Mic className={`w-4 h-4 ${currentView === 'dubbing' ? 'text-red-400 stroke-[2.4]' : ''}`} />
            <span className="text-[10px] tracking-tight mt-0.5 leading-none">استودیو</span>
            {currentView === 'dubbing' && (
              <span className="w-1 h-1 rounded-full bg-red-400 mt-0.5 animate-pulse" />
            )}
          </button>

          {/* TAB 2: Guide */}
          <button
            type="button"
            onClick={() => handleTabClick('guide')}
            className={`flex-1 min-h-[46px] flex flex-col items-center justify-center rounded-full px-2 py-1 transition-all duration-200 cursor-pointer active:scale-95 ${
              currentView === 'guide'
                ? 'bg-red-500/15 text-red-400 font-bold border border-red-500/30 shadow-xs'
                : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/40'
            }`}
            title="راهنمای گام‌به‌گام"
          >
            <BookOpen className={`w-4 h-4 ${currentView === 'guide' ? 'text-red-400 stroke-[2.4]' : ''}`} />
            <span className="text-[10px] tracking-tight mt-0.5 leading-none">راهنما</span>
            {currentView === 'guide' && (
              <span className="w-1 h-1 rounded-full bg-red-400 mt-0.5 animate-pulse" />
            )}
          </button>

          {/* TAB 3: Projects History */}
          <button
            type="button"
            onClick={() => handleTabClick('history')}
            className={`flex-1 min-h-[46px] flex flex-col items-center justify-center rounded-full px-2 py-1 transition-all duration-200 cursor-pointer active:scale-95 ${
              currentView === 'history'
                ? 'bg-red-500/15 text-red-400 font-bold border border-red-500/30 shadow-xs'
                : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/40'
            }`}
            title="آرشیو پروژه‌ها"
          >
            <FileText className={`w-4 h-4 ${currentView === 'history' ? 'text-red-400 stroke-[2.4]' : ''}`} />
            <span className="text-[10px] tracking-tight mt-0.5 leading-none">پروژه‌ها</span>
            {currentView === 'history' && (
              <span className="w-1 h-1 rounded-full bg-red-400 mt-0.5 animate-pulse" />
            )}
          </button>

          {/* TAB 4: User Dashboard / Register & Login (Indexable page) */}
          <button
            type="button"
            onClick={handleAccountClick}
            className={`flex-1 min-h-[46px] flex flex-col items-center justify-center rounded-full px-2 py-1 transition-all duration-200 cursor-pointer active:scale-95 ${
              currentView === 'dashboard' || currentView === 'admin' || currentView === 'auth'
                ? 'bg-red-500/15 text-red-400 font-bold border border-red-500/30 shadow-xs'
                : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/40'
            }`}
            title={currentUser ? (isAdmin ? 'پنل مدیریت' : 'داشبورد کاربری') : 'ثبت نام و ورود (صفحه مستقل)'}
          >
            {currentUser ? (
              isAdmin ? (
                <ShieldCheck className="w-4 h-4 text-amber-400" />
              ) : (
                <User className={`w-4 h-4 ${currentView === 'dashboard' ? 'text-red-400' : 'text-emerald-400'}`} />
              )
            ) : (
              <LogIn className={`w-4 h-4 ${currentView === 'auth' ? 'text-red-400' : 'text-neutral-300'}`} />
            )}
            <span className="text-[10px] tracking-tight mt-0.5 leading-none truncate max-w-[55px]">
              {currentUser ? (isAdmin ? 'مدیریت' : 'داشبورد') : 'ثبت‌نام'}
            </span>
            {(currentView === 'dashboard' || currentView === 'admin' || currentView === 'auth') && (
              <span className="w-1 h-1 rounded-full bg-red-400 mt-0.5 animate-pulse" />
            )}
          </button>

          {/* TAB 5: More Options / Action Sheet Drawer */}
          <button
            type="button"
            onClick={() => setIsMoreMenuOpen(!isMoreMenuOpen)}
            className={`flex-1 min-h-[46px] flex flex-col items-center justify-center rounded-full px-2 py-1 transition-all duration-200 cursor-pointer active:scale-95 ${
              isMoreMenuOpen
                ? 'bg-neutral-800 text-white font-bold border border-neutral-600'
                : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/40'
            }`}
            title="منوی امکانات و گزینه‌ها"
            aria-expanded={isMoreMenuOpen}
          >
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span className="text-[10px] tracking-tight mt-0.5 leading-none">بیشتر</span>
          </button>
        </div>
      </nav>
    </>
  );
};
