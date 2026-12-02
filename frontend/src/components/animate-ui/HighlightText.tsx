import { motion } from 'motion/react';
import type { ReactNode } from 'react';

interface HighlightTextProps {
  children: ReactNode;
  className?: string;
}

/**
 * Sliding highlight marker behind text inspired by Animate UI's Highlight Text.
 */
export function HighlightText({ children, className = '' }: HighlightTextProps) {
  return (
    <span className={`relative inline-block px-1 ${className}`}>
      <motion.span
        aria-hidden="true"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: '0% 50%' }}
        className="absolute inset-0 rounded bg-[#D4AF37]/15 border border-[#D4AF37]/25"
      />
      <span className="relative z-10">{children}</span>
    </span>
  );
}
