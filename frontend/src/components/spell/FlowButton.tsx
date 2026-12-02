import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface FlowButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

/**
 * Action button with animated flowing dashed border on hover,
 * inspired by Spell UI's Flow Button.
 */
export function FlowButton({
  children,
  className = '',
  ...props
}: FlowButtonProps) {
  return (
    <button
      {...props}
      className={`group relative inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold text-zinc-100 bg-zinc-900/95 border border-dashed border-[#D4AF37]/50 hover:border-[#D4AF37] hover:bg-zinc-800/90 transition-all duration-200 cursor-pointer overflow-hidden ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background:
            'linear-gradient(90deg, rgba(212,175,55,0.12), rgba(255,243,196,0.08), rgba(212,175,55,0.12))',
          backgroundSize: '200% 100%',
          animation: 'spell-shimmer 2.2s linear infinite'
        }}
      />
      <span className="relative z-10 inline-flex items-center gap-1.5">
        {children}
      </span>
    </button>
  );
}
