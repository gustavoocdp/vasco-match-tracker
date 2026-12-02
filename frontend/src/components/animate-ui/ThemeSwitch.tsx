import { motion } from 'motion/react';
import { Moon, Sun } from 'lucide-react';

interface ThemeSwitchProps {
  isDark: boolean;
  onToggle: () => void;
}

/**
 * Animated theme toggle switch inspired by Animate UI's Switch primitive.
 */
export function ThemeSwitch({ isDark, onToggle }: ThemeSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      onClick={onToggle}
      title={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
      aria-label={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
      className="focus-gold inline-flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-[#D4AF37]/40 px-2.5 py-1.5 rounded-xl transition-colors cursor-pointer"
    >
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
          isDark ? 'bg-zinc-800 border border-zinc-700' : 'bg-[#D4AF37]/30 border border-[#D4AF37]/50'
        }`}
      >
        <motion.span
          layout
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          className={`flex h-3.5 w-3.5 items-center justify-center rounded-full shadow-sm ${
            isDark ? 'ml-0 bg-zinc-950 text-[#D4AF37]' : 'ml-auto bg-[#D4AF37] text-black'
          }`}
        >
          {isDark ? <Moon className="w-2.5 h-2.5" /> : <Sun className="w-2.5 h-2.5" />}
        </motion.span>
      </span>
      <span className="hidden sm:inline text-xs font-medium text-zinc-200">
        {isDark ? 'Escuro' : 'Claro'}
      </span>
    </button>
  );
}
