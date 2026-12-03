import type { ReactNode } from 'react';

interface ShimmerTextProps {
  children: ReactNode;
  className?: string;
}

/**
 * Quiet tonal highlight text (replaces animated gradient shimmer).
 */
export function ShimmerText({ children, className = '' }: ShimmerTextProps) {
  return (
    <span className={`inline-block text-[#C49B26] dark:text-[#D4AF37] ${className}`}>
      {children}
    </span>
  );
}
