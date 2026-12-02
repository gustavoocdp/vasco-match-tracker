import { useRef, type ReactNode } from 'react';

interface MagicCardProps {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
  beam?: ReactNode;
}

/**
 * Cursor-reactive spotlight card inspired by Magic UI's Magic Card.
 * Updates CSS custom properties directly on the DOM node for 60fps hover performance.
 */
export function MagicCard({
  children,
  className = '',
  spotlightColor = 'rgba(212, 175, 55, 0.09)',
  beam
}: MagicCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      className={`group/magic relative overflow-hidden ${className}`}
    >
      {beam}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 group-hover/magic:opacity-100 transition-opacity duration-300"
        style={{
          background: `radial-gradient(240px circle at var(--mx, 50%) var(--my, 50%), ${spotlightColor}, transparent 75%)`
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
