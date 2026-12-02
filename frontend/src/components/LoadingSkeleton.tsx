import { BarsSpinner } from './spell/BarsSpinner';

interface PartidasSkeletonProps {
  label?: string;
  count?: number;
}

/**
 * Skeleton loading grid for match cards paired with Spell UI's BarsSpinner.
 */
export function PartidasSkeleton({
  label = 'Carregando partidas...',
  count = 4
}: PartidasSkeletonProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-center gap-2.5 py-3 text-xs font-medium text-zinc-400">
        <BarsSpinner size={18} className="text-[#D4AF37]" />
        <span>{label}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {Array.from({ length: count }, (_, idx) => (
          <div
            key={idx}
            className="bg-[#141414] border border-zinc-800/90 border-l-4 border-l-zinc-700 rounded-2xl p-4 space-y-3 animate-pulse"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="h-3 w-28 rounded bg-zinc-800" />
              <div className="h-5 w-16 rounded-full bg-zinc-800" />
            </div>

            <div className="flex items-center justify-between gap-3 py-1">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-zinc-800" />
                <div className="h-4 w-28 rounded bg-zinc-800" />
              </div>
              <div className="h-6 w-14 rounded-lg bg-zinc-800" />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-zinc-800/70">
              <div className="h-3 w-32 rounded bg-zinc-800/80" />
              <div className="h-3 w-16 rounded bg-zinc-800/80" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Skeleton loading layout for the Statistics dashboard.
 */
export function StatsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-center gap-2.5 py-2 text-xs font-medium text-zinc-400">
        <BarsSpinner size={18} className="text-[#D4AF37]" />
        <span>Carregando estatísticas...</span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 animate-pulse">
        {Array.from({ length: 4 }, (_, idx) => (
          <div
            key={idx}
            className="bg-[#141414] border border-zinc-800/90 rounded-2xl p-4 space-y-2.5"
          >
            <div className="h-3 w-24 rounded bg-zinc-800" />
            <div className="h-7 w-16 rounded bg-zinc-800" />
            <div className="h-2.5 w-28 rounded bg-zinc-800/80" />
          </div>
        ))}
      </div>
    </div>
  );
}
