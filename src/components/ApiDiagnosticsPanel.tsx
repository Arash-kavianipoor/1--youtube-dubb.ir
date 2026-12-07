import React, { useState, useEffect } from 'react';
import {
  Activity,
  Cpu,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Clock,
  ArrowRightLeft,
  Zap,
  ShieldCheck,
  ShieldAlert,
  Server,
  KeyRound,
  Radio,
  Flame,
  Check,
  HelpCircle,
  Play,
  Layers,
} from 'lucide-react';
import { GeminiApiKeyConfig } from '../types.ts';

export interface ApiEndpointDiagnostic {
  slot: number;
  role: 'extract_translate' | 'tts';
  label: string;
  configured: boolean;
  model: string;
  status: 'healthy' | 'warning' | 'rate_limited' | 'burned' | 'timeout_risk' | 'unconfigured';
  statusMessage: string;
  latencyMs: number;
  quotaUsagePercent: number;
  quotaDetails: string;
  lastChecked: string;
  failoverPriority: number;
  switchRuleNotice: string;
}

export interface ApiDiagnosticsOverview {
  totalSlots: number;
  totalConfigured: number;
  healthyCount: number;
  rateLimitedCount: number;
  averageLatencyMs: number;
  activeExtractionSlot: number;
  activeTtsSlot: number;
  totalHandoversRecorded: number;
  strict15sRuleActive: boolean;
  timestamp: string;
}

export interface RecentHandoverEvent {
  id: string;
  fromApi: number;
  toApi: number;
  atSegmentId: number;
  reason: string;
  phase: 'extraction' | 'translation' | 'tts';
  timestamp: string;
}

interface ApiDiagnosticsPanelProps {
  currentUserId?: string;
  currentUserEmail?: string;
}

export const ApiDiagnosticsPanel: React.FC<ApiDiagnosticsPanelProps> = ({
  currentUserId,
  currentUserEmail,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [testingSlot, setTestingSlot] = useState<number | null>(null);
  const [overview, setOverview] = useState<ApiDiagnosticsOverview | null>(null);
  const [endpoints, setEndpoints] = useState<ApiEndpointDiagnostic[]>([]);
  const [systemReserve, setSystemReserve] = useState<ApiEndpointDiagnostic | null>(null);
  const [handovers, setHandovers] = useState<RecentHandoverEvent[]>([]);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Load configured keys from localStorage or session
  const getSavedApiKeys = (): GeminiApiKeyConfig[] => {
    try {
      const saved = localStorage.getItem('youtube_dubbing_gemini_api_keys');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {}
    return [];
  };

  const fetchDiagnostics = async (specificSlot?: number) => {
    if (specificSlot !== undefined) {
      setTestingSlot(specificSlot);
    } else {
      setIsLoading(true);
    }
    setFeedback(null);

    try {
      const savedKeys = getSavedApiKeys();
      const keysPayload = savedKeys.map((k) => ({
        slot: k.slot,
        role: k.role,
        key: k.key,
        model: k.selectedModel,
      }));

      const res = await fetch('/api/admin/api-diagnostics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(currentUserId ? { 'x-user-id': currentUserId, 'x-admin-id': currentUserId } : {}),
          ...(currentUserEmail ? { 'x-user-email': currentUserEmail } : {}),
        },
        body: JSON.stringify({
          keys: keysPayload,
          testSlot: specificSlot,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `خطای HTTP ${res.status}`);
      }

      const data = await res.json();
      if (data.success) {
        setOverview(data.overview);
        setEndpoints(data.endpoints || []);
        if (data.systemReserve) {
          setSystemReserve(data.systemReserve);
        }
        if (data.recentHandovers) {
          setHandovers(data.recentHandovers);
        }
        setFeedback('پایش و پینگ زنده تمامی اسلات‌ها با موفقیت بروزرسانی شد.');
      }
    } catch (err: any) {
      console.error('Error fetching diagnostics:', err);
      setFeedback(`خطا در ارزیابی وضعیت API: ${err.message}`);
    } finally {
      setIsLoading(false);
      setTestingSlot(null);
    }
  };

  // Initial load
  useEffect(() => {
    fetchDiagnostics();
  }, []);

  // Auto-refresh timer
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchDiagnostics();
    }, 15000);
    return () => clearInterval(interval);
  }, [autoRefresh]);

  const extractionEndpoints = endpoints.filter((e) => e.role === 'extract_translate');
  const ttsEndpoints = endpoints.filter((e) => e.role === 'tts');

  const getStatusBadge = (status: ApiEndpointDiagnostic['status']) => {
    switch (status) {
      case 'healthy':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-800">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span>سالم و آماده</span>
          </span>
        );
      case 'warning':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-950/80 text-amber-300 border border-amber-800">
            <AlertTriangle className="w-3 h-3 text-amber-400" />
            <span>تاخیر یا هشدار</span>
          </span>
        );
      case 'rate_limited':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-950/90 text-rose-300 border border-rose-800 animate-pulse">
            <Flame className="w-3 h-3 text-rose-400" />
            <span>اتمام سهمیه (۴۲۹)</span>
          </span>
        );
      case 'burned':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-950/90 text-red-300 border border-red-800">
            <ShieldAlert className="w-3 h-3 text-red-400" />
            <span>کلید نامعتبر / سوخته</span>
          </span>
        );
      case 'timeout_risk':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-orange-950/90 text-orange-300 border border-orange-800 animate-pulse">
            <Clock className="w-3 h-3 text-orange-400" />
            <span>نقض قانون ۱۵ ثانیه</span>
          </span>
        );
      case 'unconfigured':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-neutral-800/80 text-neutral-400 border border-neutral-700">
            <span>بدون کلید</span>
          </span>
        );
    }
  };

  const getLatencyColor = (latencyMs: number, status: string) => {
    if (status === 'unconfigured') return 'text-neutral-500';
    if (latencyMs === 0) return 'text-neutral-400';
    if (latencyMs < 1000) return 'text-emerald-400 font-bold';
    if (latencyMs < 5000) return 'text-amber-400 font-bold';
    return 'text-rose-400 font-bold';
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Top Controls & Header */}
      <div className="p-5 rounded-2xl border border-neutral-800 bg-[#141620] shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <span>داشبورد عیب‌یابی و پایش بلادرنگ APIهای هوش مصنوعی</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-950/90 border border-red-800 text-red-300 font-mono">
                  Live Diagnostics
                </span>
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                نظارت بلادرنگ بر تاخیر پاسخ، سهمیه مصرف، سوختن کلیدها و صحت عملکرد قانون سوئیچ خودکار ۱۵ ثانیه‌ای
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap w-full md:w-auto justify-end">
          <label className="flex items-center gap-2 text-xs text-neutral-300 bg-neutral-900/90 px-3 py-1.5 rounded-xl border border-neutral-800 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="accent-red-500 rounded"
            />
            <span>پایش خودکار (هر ۱۵ ثانیه)</span>
          </label>

          <button
            type="button"
            onClick={() => fetchDiagnostics()}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-md shadow-red-950/40 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{isLoading ? 'در حال اندازه‌گیری تاخیر...' : 'پینگ زنده تمامی اسلات‌ها'}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-neutral-900/90 border border-neutral-800 text-xs text-neutral-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-neutral-500 hover:text-neutral-300 text-xs px-1 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* KPI Overview Summary Cards */}
      {overview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-xl border border-neutral-800/90 bg-[#161822] space-y-1.5 shadow-sm">
            <div className="flex items-center justify-between text-neutral-400 text-xs">
              <span>وضعیت اسلات‌ها</span>
              <Cpu className="w-4 h-4 text-blue-400" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-white font-mono">
                {overview.totalConfigured}
              </span>
              <span className="text-xs text-neutral-400">از ۶ اسلات</span>
            </div>
            <div className="text-[11px] text-emerald-400 flex items-center gap-1 font-medium">
              <Check className="w-3 h-3" />
              <span>{overview.healthyCount} اسلات کاملاً سالم و پاسخ‌گو</span>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-neutral-800/90 bg-[#161822] space-y-1.5 shadow-sm">
            <div className="flex items-center justify-between text-neutral-400 text-xs">
              <span>میانگین تاخیر پاسخ (Latency)</span>
              <Clock className="w-4 h-4 text-amber-400" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className={`text-2xl font-black font-mono ${overview.averageLatencyMs > 5000 ? 'text-amber-400' : 'text-emerald-400'}`}>
                {overview.averageLatencyMs.toLocaleString('fa-IR')}
              </span>
              <span className="text-xs text-neutral-400">میلی‌ثانیه (ms)</span>
            </div>
            <div className="text-[11px] text-neutral-400 font-medium">
              هدف: پاسخ‌دهی زیر ۱۵,۰۰۰ میلی‌ثانیه
            </div>
          </div>

          <div className="p-4 rounded-xl border border-neutral-800/90 bg-[#161822] space-y-1.5 shadow-sm">
            <div className="flex items-center justify-between text-neutral-400 text-xs">
              <span>قانون مهلت ۱۵ ثانیه‌ای</span>
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-emerald-400 font-mono">
                ۱۵s Rule
              </span>
            </div>
            <div className="text-[11px] text-emerald-400/90 font-medium">
              فعال: سوئیچ بلادرنگ در صورت عدم پاسخ
            </div>
          </div>

          <div className="p-4 rounded-xl border border-neutral-800/90 bg-[#161822] space-y-1.5 shadow-sm">
            <div className="flex items-center justify-between text-neutral-400 text-xs">
              <span>انتقال‌های خودکار (Failovers)</span>
              <ArrowRightLeft className="w-4 h-4 text-purple-400" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-purple-300 font-mono">
                {overview.totalHandoversRecorded.toLocaleString('fa-IR')}
              </span>
              <span className="text-xs text-neutral-400">سوئیچ خودکار</span>
            </div>
            <div className="text-[11px] text-purple-400/90 font-medium">
              ثبت‌شده در لاگ پایش سوختن کلیدها
            </div>
          </div>
        </div>
      )}

      {/* Group A: Text Extraction & Translation Endpoints (Slots 1 to 3) */}
      <div className="p-5 rounded-2xl border border-neutral-800 bg-[#141620] space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-800/90 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse" />
            <h3 className="text-sm font-bold text-neutral-100">
              گروه پایپ‌لاین استخراج گفتار فارسی و ترجمه متن (اسلات‌های ۱ تا ۳)
            </h3>
            <span className="text-[11px] text-blue-400 bg-blue-950/70 border border-blue-800/60 px-2 py-0.5 rounded-md font-mono">
              Extract & Translate
            </span>
          </div>

          <div className="text-xs text-neutral-400 flex items-center gap-2">
            <span>مسیر سوئیچ خودکار:</span>
            <span className="font-mono text-neutral-300 font-bold bg-neutral-900 px-2 py-0.5 rounded border border-neutral-800">
              API 1 ➔ API 2 ➔ API 3
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {extractionEndpoints.map((item) => (
            <div
              key={item.slot}
              className={`p-4 rounded-xl border transition-all space-y-3 relative ${
                item.status === 'rate_limited' || item.status === 'burned'
                  ? 'border-rose-900/80 bg-rose-950/20'
                  : item.status === 'warning' || item.status === 'timeout_risk'
                  ? 'border-amber-900/80 bg-amber-950/20'
                  : item.configured
                  ? 'border-neutral-800/90 bg-[#181a26] hover:border-neutral-700'
                  : 'border-neutral-900 bg-[#12131a] opacity-60'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-white">
                      {item.label}
                    </span>
                    {item.slot === 1 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-950 border border-blue-800 text-blue-300 font-bold">
                        اصلی
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-neutral-400 font-mono mt-0.5 block">
                    مدل: {item.model}
                  </span>
                </div>
                {getStatusBadge(item.status)}
              </div>

              {/* Latency & Quota Stats */}
              <div className="p-2.5 rounded-lg bg-neutral-900/90 border border-neutral-800 space-y-2 text-xs font-mono">
                <div className="flex items-center justify-between">
                  <span className="text-neutral-400">تاخیر پاسخ (Latency):</span>
                  <span className={getLatencyColor(item.latencyMs, item.status)}>
                    {item.latencyMs > 0 ? `${item.latencyMs} ms` : '—'}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-neutral-400">سهمیه / ریسک سوختن:</span>
                    <span className="text-neutral-200">{item.quotaUsagePercent}٪</span>
                  </div>
                  <div className="w-full bg-neutral-800 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        item.quotaUsagePercent > 80
                          ? 'bg-rose-500'
                          : item.quotaUsagePercent > 40
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${item.quotaUsagePercent}%` }}
                    />
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-neutral-300 leading-relaxed font-sans">
                {item.statusMessage}
              </p>

              <div className="pt-2 border-t border-neutral-800/80 flex items-center justify-between text-[11px]">
                <span className="text-neutral-500 font-mono">
                  بررسی: {item.lastChecked}
                </span>

                <button
                  type="button"
                  onClick={() => fetchDiagnostics(item.slot)}
                  disabled={testingSlot === item.slot || isLoading}
                  className="inline-flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 disabled:opacity-50 cursor-pointer font-bold"
                >
                  <RefreshCw className={`w-3 h-3 ${testingSlot === item.slot ? 'animate-spin' : ''}`} />
                  <span>تست مجدد</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Group B: Voice Synthesis & Dubbing Endpoints (TTS Slots 4 to 6) */}
      <div className="p-5 rounded-2xl border border-neutral-800 bg-[#141620] space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-800/90 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
            <h3 className="text-sm font-bold text-neutral-100">
              گروه پایپ‌لاین سنتز و دوبله صوتی (TTS - اسلات‌های ۴ تا ۶)
            </h3>
            <span className="text-[11px] text-red-400 bg-red-950/70 border border-red-800/60 px-2 py-0.5 rounded-md font-mono">
              Voice Synthesis
            </span>
          </div>

          <div className="text-xs text-neutral-400 flex items-center gap-2">
            <span>مسیر سوئیچ خودکار:</span>
            <span className="font-mono text-neutral-300 font-bold bg-neutral-900 px-2 py-0.5 rounded border border-neutral-800">
              API 4 ➔ API 5 ➔ API 6
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ttsEndpoints.map((item) => (
            <div
              key={item.slot}
              className={`p-4 rounded-xl border transition-all space-y-3 relative ${
                item.status === 'rate_limited' || item.status === 'burned'
                  ? 'border-rose-900/80 bg-rose-950/20'
                  : item.status === 'warning' || item.status === 'timeout_risk'
                  ? 'border-amber-900/80 bg-amber-950/20'
                  : item.configured
                  ? 'border-neutral-800/90 bg-[#181a26] hover:border-neutral-700'
                  : 'border-neutral-900 bg-[#12131a] opacity-60'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-white">
                      {item.label}
                    </span>
                    {item.slot === 4 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-950 border border-red-800 text-red-300 font-bold">
                        صوت اصلی
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-neutral-400 font-mono mt-0.5 block">
                    مدل: {item.model}
                  </span>
                </div>
                {getStatusBadge(item.status)}
              </div>

              {/* Latency & Quota Stats */}
              <div className="p-2.5 rounded-lg bg-neutral-900/90 border border-neutral-800 space-y-2 text-xs font-mono">
                <div className="flex items-center justify-between">
                  <span className="text-neutral-400">تاخیر صوت (Latency):</span>
                  <span className={getLatencyColor(item.latencyMs, item.status)}>
                    {item.latencyMs > 0 ? `${item.latencyMs} ms` : '—'}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-neutral-400">سهمیه / ریـسک سوختن:</span>
                    <span className="text-neutral-200">{item.quotaUsagePercent}٪</span>
                  </div>
                  <div className="w-full bg-neutral-800 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        item.quotaUsagePercent > 80
                          ? 'bg-rose-500'
                          : item.quotaUsagePercent > 40
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${item.quotaUsagePercent}%` }}
                    />
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-neutral-300 leading-relaxed font-sans">
                {item.statusMessage}
              </p>

              <div className="pt-2 border-t border-neutral-800/80 flex items-center justify-between text-[11px]">
                <span className="text-neutral-500 font-mono">
                  بررسی: {item.lastChecked}
                </span>

                <button
                  type="button"
                  onClick={() => fetchDiagnostics(item.slot)}
                  disabled={testingSlot === item.slot || isLoading}
                  className="inline-flex items-center gap-1 text-xs text-red-400 hover:text-red-300 disabled:opacity-50 cursor-pointer font-bold"
                >
                  <RefreshCw className={`w-3 h-3 ${testingSlot === item.slot ? 'animate-spin' : ''}`} />
                  <span>تست مجدد</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live Switching & Automatic Handover Telemetry Stream */}
      <div className="p-5 rounded-2xl border border-neutral-800 bg-[#141620] space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-800/90 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-bold text-neutral-100">
              مانیتورینگ زنده چرخش خودکار و واگذاری کلیدها (Failover Handover Logs)
            </h3>
          </div>
          <span className="text-xs text-neutral-400">
            {handovers.length} رویداد ثبت شده
          </span>
        </div>

        {handovers.length === 0 ? (
          <div className="p-8 text-center rounded-xl bg-neutral-900/60 border border-neutral-800/80 text-neutral-400 space-y-2">
            <ShieldCheck className="w-8 h-8 text-emerald-400 mx-auto" />
            <p className="text-xs font-bold text-neutral-200">
              هیچ رویداد چرخش یا خطای قطعی در حافظه فعال ثبت نشده است
            </p>
            <p className="text-[11px] text-neutral-500 max-w-md mx-auto">
              کلیدهای اصلی با موفقیت پاسخ‌گو بوده‌اند. در صورت اتمام سهمیه (۴۲۹) یا تاخیر بیش از ۱۵ ثانیه، رویداد چرخش خودکار به همراه دلیل و مقصد بلادرنگ در این بخش نمایش داده خواهد شد.
            </p>
          </div>
        ) : (
          <div className="space-y-2 overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="text-[11px] text-neutral-400 border-b border-neutral-800 bg-neutral-900/80">
                <tr>
                  <th className="p-2.5">زمان</th>
                  <th className="p-2.5">مرحله</th>
                  <th className="p-2.5">کلید مبدا</th>
                  <th className="p-2.5">کلید مقصد (سوئیچ شده)</th>
                  <th className="p-2.5">علت واگذاری</th>
                  <th className="p-2.5">وضعیت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60 font-mono text-[11px]">
                {handovers.map((h) => (
                  <tr key={h.id} className="hover:bg-neutral-800/30">
                    <td className="p-2.5 text-neutral-400">{h.timestamp}</td>
                    <td className="p-2.5 font-sans">
                      {h.phase === 'extraction'
                        ? 'استخراج گفتار'
                        : h.phase === 'translation'
                        ? 'ترجمه قطعات'
                        : 'سنتز صدا (TTS)'}
                    </td>
                    <td className="p-2.5 text-rose-400 font-bold">API شماره {h.fromApi}</td>
                    <td className="p-2.5 text-emerald-400 font-bold">API شماره {h.toApi}</td>
                    <td className="p-2.5 font-sans text-neutral-300">{h.reason}</td>
                    <td className="p-2.5">
                      <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 text-[10px]">
                        ادامه بدون وقفه
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Explanatory Architecture Box for Admin */}
      <div className="p-4 rounded-xl border border-blue-900/60 bg-blue-950/20 text-xs text-neutral-300 space-y-2">
        <div className="flex items-center gap-2 text-blue-400 font-bold">
          <HelpCircle className="w-4 h-4" />
          <span>منطق معماری چرخش خودکار و قانون ۱۵ ثانیه‌ای دوبله یوتیوب</span>
        </div>
        <ul className="list-disc list-inside space-y-1 text-neutral-400 leading-relaxed text-[11px]">
          <li>
            <strong className="text-neutral-200">قانون مهلت ۱۵ ثانیه‌ای (Strict 15s Rule):</strong> اگر هر درخواست به هر اسلات API ظرف حداکثر ۱۵ ثانیه پاسخ معتبری ندهد، بدون معطلی فرآیند متوقف شده و به کلید بعدی در صف چرخش رجوع می‌گردد.
          </li>
          <li>
            <strong className="text-neutral-200">سوئیچ بلادرنگ سهمیه (429 Rate Limit):</strong> به محض دریافت خطای اتمام سهمیه یا خطای احراز هویت، سیستم هیچ مدل دیگری را روی همان کلید سوخته امتحان نمی‌کند و فوراً به اسلات پشتیبان بعدی واگذار می‌نماید.
          </li>
          <li>
            <strong className="text-neutral-200">انطباق ۱ به ۱ قطعات (Strict Source ID Coupling):</strong> تمامی قطعات ترجمه‌شده با شناسه یکتای قطعه صوتی منبع (<code className="text-blue-300">sourceSegmentId</code>) همگام‌سازی شده و در ردیف دقیقاً متناظر خود در DOM قرار می‌گیرند تا از هرگونه جابجایی یا تاخیر ۱ تا ۳ ترجمه‌ای جلوگیری شود.
          </li>
        </ul>
      </div>
    </div>
  );
};
