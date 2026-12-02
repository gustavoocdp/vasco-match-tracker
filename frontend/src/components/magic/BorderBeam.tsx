import { useId } from 'react';

interface BorderBeamProps {
  colorFrom?: string;
  colorTo?: string;
  radiusPx?: number;
  durationSec?: number;
}

/**
 * Perimeter-accurate animated light beam travelling smoothly around any card
 * regardless of aspect ratio, using SVG pathLength=100 + stroke-dashoffset.
 */
export function BorderBeam({
  colorFrom = '#D4AF37',
  colorTo = '#FFF3C4',
  radiusPx = 12,
  durationSec = 5.5
}: BorderBeamProps) {
  const gradId = useId();

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-20 overflow-visible"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={colorFrom} stopOpacity="0.15" />
          <stop offset="50%" stopColor={colorFrom} stopOpacity="0.9" />
          <stop offset="100%" stopColor={colorTo} stopOpacity="1" />
        </linearGradient>
      </defs>
      <rect
        x="0.75"
        y="0.75"
        width="calc(100% - 1.5px)"
        height="calc(100% - 1.5px)"
        rx={radiusPx}
        ry={radiusPx}
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth="1.5"
        strokeLinecap="round"
        pathLength={100}
        strokeDasharray="16 84"
        style={{
          animation: `magic-beam-dash ${durationSec}s linear infinite`
        }}
      />
    </svg>
  );
}
