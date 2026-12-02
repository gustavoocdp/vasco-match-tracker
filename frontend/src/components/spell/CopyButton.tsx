import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
}

/**
 * Copy-to-clipboard button with smooth feedback transition, inspired by Spell UI's Copy Button.
 */
export function CopyButton({
  text,
  label = 'Copiar resumo',
  copiedLabel = 'Copiado!',
  className = ''
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in insecure contexts
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all duration-200 cursor-pointer ${
        copied
          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
          : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 hover:border-[#D4AF37]/50 text-zinc-200'
      } ${className}`}
    >
      {copied ? (
        <Check className="w-3.5 h-3.5 text-emerald-400 transition-transform duration-200 scale-110" />
      ) : (
        <Copy className="w-3.5 h-3.5 text-[#D4AF37]" />
      )}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}
