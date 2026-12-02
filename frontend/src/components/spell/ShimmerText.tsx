import type { ReactNode } from 'react';

interface ShimmerTextProps {
  children: ReactNode;
  className?: string;
}

/**
 * Animated shimmer highlight text inspired by Spell UI's Shimmer Text.
 */
export function ShimmerText({ children, className = '' }: ShimmerTextProps) {
  return (
    <span
      className={`inline-block bg-clip-text text-transparent bg-[length:220%_100%] animate-[spell-shimmer_3.2s_linear_infinite] ${className}`}
      style={{
        backgroundImage:
          'linear-gradient(110deg, #D4AF37 32%, #FFF3C4 50%, #D4AF37 68%)'
      }}
    >
      {children}
    </span>
  );
}
