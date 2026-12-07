import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Info, HelpCircle } from 'lucide-react';

interface TooltipProps {
  content: string | React.ReactNode;
  children?: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  position = 'top',
  className = '',
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLSpanElement>(null);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    arrowLeft: number;
    actualPosition: 'top' | 'bottom';
  }>({
    top: 0,
    left: 0,
    arrowLeft: 0,
    actualPosition: position === 'bottom' ? 'bottom' : 'top',
  });

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const triggerRect = triggerRef.current.getBoundingClientRect();
    const tooltipEl = tooltipRef.current;

    // Use measured dimensions if available, or estimated
    const tooltipWidth = tooltipEl ? tooltipEl.offsetWidth : 240;
    const tooltipHeight = tooltipEl ? tooltipEl.offsetHeight : 44;

    const triggerCenterX = triggerRect.left + triggerRect.width / 2;
    const spacing = 8;

    let actualPos: 'top' | 'bottom' = position === 'bottom' ? 'bottom' : 'top';
    let top = 0;

    if (actualPos === 'top') {
      top = triggerRect.top - tooltipHeight - spacing;
      // If clipped above top of viewport, flip to bottom
      if (top < 8) {
        actualPos = 'bottom';
        top = triggerRect.bottom + spacing;
      }
    } else {
      top = triggerRect.bottom + spacing;
      // If clipped below bottom of viewport, flip to top
      if (top + tooltipHeight > window.innerHeight - 8) {
        actualPos = 'top';
        top = triggerRect.top - tooltipHeight - spacing;
      }
    }

    // Horizontal centering with screen boundary safety (never crop off-screen)
    let left = triggerCenterX - tooltipWidth / 2;
    const padding = 12;
    if (left < padding) {
      left = padding;
    } else if (left + tooltipWidth > window.innerWidth - padding) {
      left = window.innerWidth - tooltipWidth - padding;
    }

    // Relative arrow position pointing back to trigger center
    const arrowLeft = Math.max(12, Math.min(tooltipWidth - 12, triggerCenterX - left));

    setCoords({
      top: Math.round(top),
      left: Math.round(left),
      arrowLeft: Math.round(arrowLeft),
      actualPosition: actualPos,
    });
  };

  useEffect(() => {
    if (isVisible) {
      updatePosition();
      // Listen to scroll (in capture mode to detect scroll inside modal body) and resize
      const handleScrollOrResize = () => {
        updatePosition();
      };
      window.addEventListener('scroll', handleScrollOrResize, true);
      window.addEventListener('resize', handleScrollOrResize);

      return () => {
        window.removeEventListener('scroll', handleScrollOrResize, true);
        window.removeEventListener('resize', handleScrollOrResize);
      };
    }
  }, [isVisible]);

  return (
    <>
      <span
        ref={triggerRef}
        className={`relative inline-flex items-center ${className}`}
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
        onFocus={() => setIsVisible(true)}
        onBlur={() => setIsVisible(false)}
      >
        {children}
      </span>

      {isVisible &&
        typeof document !== 'undefined' &&
        createPortal(
          <span
            ref={tooltipRef}
            role="tooltip"
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              zIndex: 999,
            }}
            className="pointer-events-none w-max max-w-xs px-2.5 py-1.5 rounded-lg bg-neutral-900/98 border border-neutral-700/90 text-[11px] text-neutral-200 shadow-2xl shadow-black/80 leading-normal text-right transition-opacity duration-150 animate-in fade-in zoom-in-95"
            dir="rtl"
          >
            {content}
            <span
              className={`absolute border-4 ${
                coords.actualPosition === 'top'
                  ? 'top-full border-t-neutral-800 border-x-transparent border-b-transparent'
                  : 'bottom-full border-b-neutral-800 border-x-transparent border-t-transparent'
              }`}
              style={{ left: `${coords.arrowLeft}px`, transform: 'translateX(-50%)' }}
              aria-hidden="true"
            />
          </span>,
          document.body
        )}
    </>
  );
};

export const InfoTooltip: React.FC<{
  text: string | React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
}> = ({ text, position = 'top', className = '' }) => {
  return (
    <Tooltip content={text} position={position} className={className}>
      <span
        tabIndex={0}
        className="inline-flex items-center justify-center w-4 h-4 rounded-full text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/80 transition-colors cursor-help shrink-0"
        aria-label="اطلاعات بیشتر"
      >
        <Info className="w-3.5 h-3.5" />
      </span>
    </Tooltip>
  );
};
