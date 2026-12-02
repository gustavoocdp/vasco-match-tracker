import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';

interface AnimatedTooltipProps {
  content: string;
  children: ReactNode;
}

/**
 * Instant animated tooltip using Motion's AnimatePresence,
 * inspired by Animate UI's Tooltip primitive.
 */
export function AnimatedTooltip({ content, children }: AnimatedTooltipProps) {
  const [open, setOpen] = useState(false);

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      <AnimatePresence>
        {open && (
          <motion.span
            initial={{ opacity: 0, y: 4, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 3, scale: 0.94 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            role="tooltip"
            className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-40 whitespace-nowrap rounded-lg bg-zinc-950/95 border border-[#D4AF37]/40 px-2.5 py-1 text-[11px] font-medium text-zinc-100 shadow-xl backdrop-blur-sm"
          >
            {content}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
