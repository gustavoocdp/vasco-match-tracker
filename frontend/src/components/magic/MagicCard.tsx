import type { ReactNode } from 'react';

interface MagicCardProps {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
  beam?: ReactNode;
}

/**
 * Clean tonal surface wrapper for Bento cards.
 * Keeps props compatible while avoiding cursor-tracking spotlight glare.
 */
export function MagicCard({
  children,
  className = '',
  beam
}: MagicCardProps) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      {beam}
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
