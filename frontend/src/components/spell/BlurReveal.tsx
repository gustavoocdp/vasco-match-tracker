import type { ReactNode } from 'react';

interface BlurRevealProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * Smooth blur-to-sharp entrance animation inspired by Spell UI's Blur Reveal.
 */
export function BlurReveal({
  children,
  className = '',
  delayMs = 0
}: BlurRevealProps) {
  return (
    <div
      className={`animate-[spell-blur-reveal_0.45s_cubic-bezier(0.16,1,0.3,1)_both] ${className}`}
      style={delayMs > 0 ? { animationDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
}
