interface FallbackAvatarProps {
  name: string;
  className?: string;
}

const GRADIENTS = [
  'from-amber-500/80 via-yellow-600/70 to-zinc-900',
  'from-emerald-500/75 via-teal-700/70 to-zinc-900',
  'from-rose-500/75 via-red-800/70 to-zinc-900',
  'from-sky-500/75 via-indigo-800/70 to-zinc-900',
  'from-violet-500/75 via-purple-900/70 to-zinc-900'
];

function hashName(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

/**
 * Deterministic gradient avatar generated from a name string, inspired by Spell UI's Fallback Avatar.
 */
export function FallbackAvatar({ name, className = '' }: FallbackAvatarProps) {
  const iniciais = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const gradient = GRADIENTS[hashName(name) % GRADIENTS.length];

  return (
    <span
      aria-label={name}
      className={`w-full h-full flex items-center justify-center bg-gradient-to-br ${gradient} text-xs font-bold text-white select-none ${className}`}
    >
      {iniciais || '?'}
    </span>
  );
}
