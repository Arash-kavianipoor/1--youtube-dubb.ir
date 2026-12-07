import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { InfoTooltip } from './Tooltip.tsx';
import { BorderBeam } from '@/components/ui/border-beam';

interface CollapsibleSectionProps {
  id: string;
  title: string;
  subtitle?: string;
  tooltip?: string | React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  defaultOpen?: boolean;
  isOpen?: boolean;
  onToggle?: () => void;
  children: React.ReactNode;
  actionButton?: React.ReactNode;
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  id,
  title,
  subtitle,
  tooltip,
  icon,
  badge,
  defaultOpen = true,
  isOpen: controlledIsOpen,
  onToggle,
  children,
  actionButton,
}) => {
  const [internalIsOpen, setInternalIsOpen] = useState(defaultOpen);

  const isExpanded = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;

  const handleToggle = () => {
    if (onToggle) {
      onToggle();
    } else {
      setInternalIsOpen(!internalIsOpen);
    }
  };

  return (
    <section
      id={id}
      className="relative group bg-[#13151c] border border-neutral-800 rounded-2xl shadow-lg shadow-black/20 overflow-hidden transition-all duration-200"
    >
      <BorderBeam size="md" colorVariant="colorful" hoverOnly={true} borderRadius={16} />
      <div className="flex items-center justify-between p-4 sm:p-5 bg-[#171a23] border-b border-neutral-800/90">
        <div
          onClick={handleToggle}
          className="flex items-center gap-3 cursor-pointer select-none flex-1 text-right"
        >
          {icon && (
            <div className="w-9 h-9 rounded-xl bg-neutral-800/90 border border-neutral-700/60 text-neutral-200 flex items-center justify-center shrink-0">
              {icon}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-neutral-100 tracking-tight">
                {title}
              </h2>
              {badge}
              {tooltip && <InfoTooltip text={tooltip} />}
            </div>
            {subtitle && (
              <p className="text-xs text-neutral-400 mt-0.5 leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 mr-3">
          {actionButton}
          <button
            type="button"
            onClick={handleToggle}
            className="p-1.5 rounded-lg border border-neutral-700 bg-neutral-800/60 hover:bg-neutral-700 text-neutral-300 transition-colors cursor-pointer"
            title={isExpanded ? 'جمع کردن این بخش' : 'باز کردن این بخش'}
            aria-label={isExpanded ? 'جمع کردن این بخش' : 'باز کردن این بخش'}
          >
            {isExpanded ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {isExpanded && <div className="p-4 sm:p-5 bg-[#13151c]">{children}</div>}
    </section>
  );
};
