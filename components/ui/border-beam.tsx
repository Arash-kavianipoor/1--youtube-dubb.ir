import React, { useId, useState } from 'react';
import { cn } from '@/lib/utils';

export interface BorderBeamProps {
  /**
   * Size/length of the beam. Can be 'sm', 'md', 'lg', or a percentage/number.
   * Default: 'md'
   */
  size?: 'sm' | 'md' | 'lg' | number;
  /**
   * Animation duration in seconds.
   * Default: 6
   */
  duration?: number;
  /**
   * Width of the glowing border stroke in pixels.
   * Default: 2
   */
  borderWidth?: number;
  /**
   * Anchor offset in percent (0 - 100).
   * Default: 90
   */
  anchor?: number;
  /**
   * Start color of beam gradient
   */
  colorFrom?: string;
  /**
   * End color of beam gradient
   */
  colorTo?: string;
  /**
   * Animation delay in seconds
   */
  delay?: number;
  /**
   * Color theme variant: 'colorful' (spectrum neon), 'default' (orange-purple), 'rainbow', or 'red'
   */
  colorVariant?: 'default' | 'colorful' | 'rainbow' | 'red' | 'monochrome';
  /**
   * If true, beam only displays when user hovers over the container.
   * Default: true
   */
  hoverOnly?: boolean;
  /**
   * Border radius in pixels (default 16 to match rounded-2xl)
   */
  borderRadius?: number;
  /**
   * Additional CSS classes
   */
  className?: string;
  /**
   * Optional container className when wrapping children
   */
  containerClassName?: string;
  /**
   * Optional wrapped children
   */
  children?: React.ReactNode;
}

export function BorderBeam({
  size = 'md',
  duration = 6,
  borderWidth = 2,
  anchor = 90,
  colorFrom = '#ffaa40',
  colorTo = '#9c40ff',
  delay = 0,
  colorVariant = 'colorful',
  hoverOnly = true,
  borderRadius = 16,
  className,
  containerClassName,
  children,
}: BorderBeamProps) {
  const uniqueId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradientId = `beam-grad-${uniqueId}`;
  const glowId = `beam-glow-${uniqueId}`;
  const [isSelfHovered, setIsSelfHovered] = useState(false);

  // Determine beam dash size (percentage of perimeter)
  let beamPercent = 25;
  if (typeof size === 'number') {
    beamPercent = Math.min(Math.max(size, 5), 80);
  } else if (size === 'sm') {
    beamPercent = 15;
  } else if (size === 'lg') {
    beamPercent = 38;
  }

  // Define gradient color stops based on colorVariant
  const renderGradientStops = () => {
    if (colorVariant === 'colorful') {
      return (
        <>
          <stop offset="0%" stopColor="#ff0055" stopOpacity="0" />
          <stop offset="15%" stopColor="#ef4444" stopOpacity="1" />
          <stop offset="30%" stopColor="#f59e0b" stopOpacity="1" />
          <stop offset="50%" stopColor="#10b981" stopOpacity="1" />
          <stop offset="70%" stopColor="#06b6d4" stopOpacity="1" />
          <stop offset="85%" stopColor="#8b5cf6" stopOpacity="1" />
          <stop offset="100%" stopColor="#ec4899" stopOpacity="0" />
        </>
      );
    }

    if (colorVariant === 'rainbow') {
      return (
        <>
          <stop offset="0%" stopColor="#ff0000" stopOpacity="0" />
          <stop offset="20%" stopColor="#ff7700" stopOpacity="1" />
          <stop offset="40%" stopColor="#ffff00" stopOpacity="1" />
          <stop offset="60%" stopColor="#00ff88" stopOpacity="1" />
          <stop offset="80%" stopColor="#00aaff" stopOpacity="1" />
          <stop offset="100%" stopColor="#bf00ff" stopOpacity="0" />
        </>
      );
    }

    if (colorVariant === 'red') {
      return (
        <>
          <stop offset="0%" stopColor="#ef4444" stopOpacity="0" />
          <stop offset="35%" stopColor="#dc2626" stopOpacity="1" />
          <stop offset="65%" stopColor="#f97316" stopOpacity="1" />
          <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
        </>
      );
    }

    // Default variant
    return (
      <>
        <stop offset="0%" stopColor={colorFrom} stopOpacity="0" />
        <stop offset="30%" stopColor={colorFrom} stopOpacity="1" />
        <stop offset="70%" stopColor={colorTo} stopOpacity="1" />
        <stop offset="100%" stopColor={colorTo} stopOpacity="0" />
      </>
    );
  };

  const overlayContent = (
    <div
      className={cn(
        'pointer-events-none absolute inset-0 z-20 rounded-[inherit] overflow-hidden transition-opacity duration-300',
        hoverOnly ? 'opacity-0 group-hover:opacity-100' : 'opacity-100',
        isSelfHovered && 'opacity-100',
        className
      )}
      style={{ borderRadius }}
      aria-hidden="true"
    >
      <svg
        className="w-full h-full absolute inset-0 overflow-visible"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            {renderGradientStops()}
          </linearGradient>

          <filter id={glowId} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect
          x={borderWidth / 2}
          y={borderWidth / 2}
          rx={Math.max(borderRadius - borderWidth / 2, 2)}
          ry={Math.max(borderRadius - borderWidth / 2, 2)}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={borderWidth}
          strokeLinecap="round"
          pathLength={100}
          filter={`url(#${glowId})`}
          style={{
            width: `calc(100% - ${borderWidth}px)`,
            height: `calc(100% - ${borderWidth}px)`,
            strokeDasharray: `${beamPercent} ${100 - beamPercent}`,
            animation: `border-beam-dash ${duration}s linear infinite`,
            animationDelay: `-${delay}s`,
          }}
        />
      </svg>
    </div>
  );

  if (children) {
    return (
      <div
        className={cn('relative group w-full', containerClassName)}
        onMouseEnter={() => setIsSelfHovered(true)}
        onMouseLeave={() => setIsSelfHovered(false)}
      >
        {children}
        {overlayContent}
      </div>
    );
  }

  return overlayContent;
}

export default BorderBeam;
