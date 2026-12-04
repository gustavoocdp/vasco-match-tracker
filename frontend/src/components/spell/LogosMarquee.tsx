import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

export interface MarqueeMatchSummary {
  id: number;
  data: string;
  placar: string;
  resultado: 'V' | 'E' | 'D' | '-';
  estadio: string;
}

export interface MarqueeItem {
  name: string;
  logo?: string | null;
  matches: MarqueeMatchSummary[];
}

interface LogosMarqueeProps {
  items: MarqueeItem[];
  onSelectItem?: (name: string) => void;
}

/**
 * Scrollable opponent crests strip sorted by match count,
 * with hover summary card and click-to-open match modal.
 */
export function LogosMarquee({ items, onSelectItem }: LogosMarqueeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const [hovered, setHovered] = useState<{
    item: MarqueeItem;
    leftPct: number;
  } | null>(null);

  const validItems = items
    .filter((item) => item.logo && item.matches.length > 0)
    .sort((a, b) => b.matches.length - a.matches.length);
  if (validItems.length < 3) {
    return null;
  }

  function cancelClose() {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }

  function scheduleClose() {
    cancelClose();
    closeTimerRef.current = window.setTimeout(() => {
      setHovered(null);
    }, 120);
  }

  function handleEnter(
    item: MarqueeItem,
    e: React.MouseEvent<HTMLDivElement>
  ) {
    cancelClose();
    const container = containerRef.current;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();
    const itemRect = e.currentTarget.getBoundingClientRect();
    const center = itemRect.left + itemRect.width / 2 - containerRect.left;
    const leftPct = Math.min(82, Math.max(18, (center / containerRect.width) * 100));
    setHovered({ item, leftPct });
  }

  return (
    <div ref={containerRef} className="relative space-y-2">
      <div className="flex items-center justify-between px-1">
        <span className="text-xs font-medium text-zinc-400">
          Adversários enfrentados ({validItems.length})
        </span>
      </div>
      <div className="py-2.5 px-2.5 border border-zinc-800/70 bg-zinc-950/40 rounded-xl">
        <div className="scrollbar-subtle flex items-center gap-2.5 overflow-x-auto pb-1.5">
          {validItems.map((item) => (
            <button
              key={item.name}
              type="button"
              onClick={() => {
                setHovered(null);
                onSelectItem?.(item.name);
              }}
              onMouseEnter={(e) => handleEnter(item, e as unknown as React.MouseEvent<HTMLDivElement>)}
              onMouseLeave={scheduleClose}
              className="flex items-center gap-2 shrink-0 px-3 py-1.5 rounded-lg bg-zinc-900/80 border border-zinc-800/90 hover:border-[#D4AF37]/50 transition-colors cursor-pointer"
            >
              {item.logo && (
                <img
                  src={item.logo}
                  alt={item.name}
                  className="w-5 h-5 object-contain shrink-0"
                />
              )}
              <span className="text-[11px] font-medium text-zinc-200 whitespace-nowrap">
                {item.name}
              </span>
              <span className="text-[10px] font-bold text-[#D4AF37] tabular-nums">
                {item.matches.length}
              </span>
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {hovered && (
          <motion.div
            key={hovered.item.name}
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            onMouseEnter={cancelClose}
            onMouseLeave={scheduleClose}
            className="absolute bottom-full mb-2.5 z-30 w-72 rounded-2xl bg-zinc-950/95 border border-[#D4AF37]/45 p-3.5 shadow-2xl backdrop-blur-md"
            style={{
              left: `${hovered.leftPct}%`,
              transform: 'translateX(-50%)'
            }}
          >
            <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-zinc-800">
              <div className="flex items-center gap-2 min-w-0">
                {hovered.item.logo && (
                  <img
                    src={hovered.item.logo}
                    alt={hovered.item.name}
                    className="w-5 h-5 object-contain shrink-0"
                  />
                )}
                <span className="text-xs font-bold text-white truncate">
                  {hovered.item.name}
                </span>
              </div>
              <span className="text-[10px] font-semibold text-zinc-400 shrink-0 tabular-nums">
                {hovered.item.matches.length}{' '}
                {hovered.item.matches.length === 1 ? 'jogo' : 'jogos'}
              </span>
            </div>

            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
              {hovered.item.matches.map((m) => {
                const badgeCls =
                  m.resultado === 'V'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : m.resultado === 'E'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : m.resultado === 'D'
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    : 'bg-zinc-800 text-zinc-300 border-zinc-700';
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-2 text-[11px]"
                  >
                    <span className="text-zinc-400 tabular-nums shrink-0">
                      {m.data}
                    </span>
                    <span className="text-zinc-300 truncate flex-1 text-center">
                      {m.estadio}
                    </span>
                    <span className="font-bold text-white tabular-nums shrink-0">
                      {m.placar}
                    </span>
                    <span
                      className={`w-4 h-4 rounded text-[9px] font-extrabold border flex items-center justify-center shrink-0 ${badgeCls}`}
                    >
                      {m.resultado}
                    </span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
