import { motion } from 'motion/react';
import type { ReactNode } from 'react';

export interface AnimatedTabItem<T extends string> {
  value: T;
  label: ReactNode;
  activeClassName?: string;
  pillClassName?: string;
}

interface AnimatedTabsProps<T extends string> {
  layoutId: string;
  items: AnimatedTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  buttonClassName?: string;
}

/**
 * Animated sliding pill tabs using Motion's layoutId,
 * inspired by Animate UI's Tabs primitive.
 */
export function AnimatedTabs<T extends string>({
  layoutId,
  items,
  value,
  onChange,
  className = '',
  buttonClassName = ''
}: AnimatedTabsProps<T>) {
  return (
    <div
      role="tablist"
      className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-zinc-900/90 border border-zinc-800/90 ${className}`}
    >
      {items.map((item) => {
        const isActive = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item.value)}
            className={`focus-gold relative px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${buttonClassName} ${
              isActive
                ? item.activeClassName ?? 'text-black'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className={`absolute inset-0 rounded-xl shadow-sm ${
                  item.pillClassName ?? 'bg-[#D4AF37]'
                }`}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
