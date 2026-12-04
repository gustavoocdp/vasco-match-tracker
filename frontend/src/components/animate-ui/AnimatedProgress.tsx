import { motion } from 'motion/react';

interface AnimatedProgressProps {
  value: number;
  className?: string;
}

export interface SegmentedProgressSegment {
  value: number;
  className: string;
}

interface SegmentedProgressBarProps {
  segments: SegmentedProgressSegment[];
  className?: string;
  duration?: number;
}

/**
 * Animated progress bar fill inspired by Animate UI's Progress primitive.
 */
export function AnimatedProgress({
  value,
  className = 'bg-[#D4AF37]'
}: AnimatedProgressProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <motion.div
      initial={{ width: 0 }}
      animate={{ width: `${clamped}%` }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className={`h-full ${className}`}
    />
  );
}

/**
 * Smooth multi-segment progress bar (V/E/D, splits) synchronized with CountingNumber.
 */
export function SegmentedProgressBar({
  segments,
  className = 'h-1.5',
  duration = 0.35
}: SegmentedProgressBarProps) {
  return (
    <div className={`w-full rounded-full bg-zinc-800 overflow-hidden flex ${className}`}>
      {segments.map((seg, idx) => (
        <motion.div
          key={idx}
          initial={false}
          animate={{ width: `${Math.max(0, Math.min(100, seg.value))}%` }}
          transition={{ duration, ease: [0.16, 1, 0.3, 1] }}
          className={`h-full shrink-0 ${seg.className}`}
        />
      ))}
    </div>
  );
}
