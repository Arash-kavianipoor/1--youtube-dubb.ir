import React from 'react';
import { Loader2, ArrowRight, ShieldAlert, CheckCircle2, Clock } from 'lucide-react';
import { DubbingProcessLog, TargetLanguage } from '../types.ts';

interface DubbingProgressProps {
  isDubbing: boolean;
  currentStep: 'idle' | 'extracting' | 'translating' | 'synthesizing' | 'completed' | 'error';
  logs: DubbingProcessLog[];
  targetLanguage?: TargetLanguage;
}

export const DubbingProgress: React.FC<DubbingProgressProps> = ({
  isDubbing,
  currentStep,
  logs,
  targetLanguage,
}) => {
  if (!isDubbing && logs.length === 0) return null;

  const steps = [
    { key: 'extracting', label: '1. Extract Persian Speech', desc: 'APIs 1-3' },
    { key: 'translating', label: `2. Persian to ${targetLanguage?.nameEn || 'English'}`, desc: 'Contextual translation' },
    { key: 'synthesizing', label: `3. ${targetLanguage?.nameEn || 'English'} MP3 Voice`, desc: 'APIs 4-6 (TTS)' },
  ];

  return (
    <div className="bg-white border border-neutral-200 rounded-lg p-5 shadow-xs">
      <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
        <div className="flex items-center gap-2">
          {isDubbing ? (
            <Loader2 className="w-5 h-5 text-neutral-800 animate-spin" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          )}
          <h3 className="text-sm font-semibold text-neutral-900">
            {isDubbing ? 'Dubbing in Progress...' : 'Processing Pipeline Status'}
          </h3>
        </div>
        <span className="text-xs font-mono text-neutral-500">
          {logs.length} events logged
        </span>
      </div>

      {/* Progress step indicators */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
        {steps.map((step, idx) => {
          const isActive = currentStep === step.key;
          const isDone =
            currentStep === 'completed' ||
            (currentStep === 'synthesizing' && idx < 2) ||
            (currentStep === 'translating' && idx < 1);

          return (
            <div
              key={step.key}
              className={`p-3 rounded border text-xs flex items-center justify-between ${
                isActive
                  ? 'border-neutral-900 bg-neutral-900 text-white'
                  : isDone
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                  : 'border-neutral-200 bg-neutral-50 text-neutral-500'
              }`}
            >
              <div>
                <p className="font-semibold">{step.label}</p>
                <p
                  className={`text-[11px] ${
                    isActive ? 'text-neutral-300' : isDone ? 'text-emerald-700' : 'text-neutral-400'
                  }`}
                >
                  {step.desc}
                </p>
              </div>
              {isActive && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
            </div>
          );
        })}
      </div>

      {/* Real-time execution logs with rate-limit failover visibility */}
      <div className="mt-4">
        <p className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-2">
          Rate Limit & API Failover Logs
        </p>
        <div className="bg-neutral-900 text-neutral-200 font-mono text-xs rounded p-3 max-h-48 overflow-y-auto space-y-1.5">
          {logs.map((log, index) => (
            <div key={index} className="flex items-start gap-2 leading-relaxed">
              <span className="text-neutral-500 text-[10px] shrink-0 pt-0.5">
                [{log.timestamp}]
              </span>
              <span
                className={`text-[11px] ${
                  log.type === 'error'
                    ? 'text-rose-400 font-bold'
                    : log.type === 'warning'
                    ? 'text-amber-400 font-medium'
                    : log.type === 'success'
                    ? 'text-emerald-400'
                    : 'text-neutral-300'
                }`}
              >
                {log.type === 'warning' && '⚠️ '}
                {log.type === 'success' && '✓ '}
                {log.message}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
