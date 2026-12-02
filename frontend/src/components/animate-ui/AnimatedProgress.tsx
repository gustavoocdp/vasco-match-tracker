import { motion } from 'motion/react';

interface AnimatedProgressProps {
  value: number;
  className?: string;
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
      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      className={`h-full ${className}`}
    />
  );
}
