import type { CSSProperties } from 'react';

interface BarsSpinnerProps {
  size?: number;
  className?: string;
  color?: string;
}

const BARS = Array.from({ length: 12 }, (_, i) => i);

/**
 * Rotating bars loading indicator inspired by Spell UI's Bars Spinner.
 */
export function BarsSpinner({
  size = 20,
  className = '',
  color = 'currentColor'
}: BarsSpinnerProps) {
  return (
    <span
      role="status"
      aria-label="Carregando"
      className={`relative inline-block shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      {BARS.map((index) => {
        const style: CSSProperties = {
          position: 'absolute',
          left: '46%',
          top: '38%',
          width: '8%',
          height: '24%',
          borderRadius: '9999px',
          backgroundColor: color,
          transformOrigin: 'center 150%',
          transform: `rotate(${index * 30}deg) translateY(-130%)`,
          animation: 'spell-bars-fade 1s linear infinite',
          animationDelay: `${-((11 - index) * (1 / 12))}s`
        };

        return <span key={index} style={style} />;
      })}
    </span>
  );
}
