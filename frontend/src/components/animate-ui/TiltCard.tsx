import type { ReactNode } from 'react';

interface TiltCardProps {
  children: ReactNode;
  className?: string;
}

/**
 * Static container wrapper (replaces 3D cursor tilt for calmer UI).
 */
export function TiltCard({ children, className = '' }: TiltCardProps) {
  return <div className={className}>{children}</div>;
}
