import { useEffect, useState } from 'react';
import { animate } from 'motion/react';

interface CountingNumberProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  showPlus?: boolean;
  format?: (val: number) => string;
  duration?: number;
}

/**
 * Animated counting number using Motion's animate(),
 * inspired by Animate UI's CountingNumber primitive.
 */
export function CountingNumber({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  showPlus = false,
  format,
  duration = 0.28
}: CountingNumberProps) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const controls = animate(display, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setDisplay(latest)
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, duration]);

  if (format) {
    return <>{format(display)}</>;
  }

  const rounded =
    decimals > 0
      ? Number(display.toFixed(decimals))
      : Math.round(display);
  const plus = showPlus && rounded > 0 ? '+' : '';
  const text =
    decimals > 0 ? rounded.toFixed(decimals) : String(rounded);

  return (
    <>
      {prefix}
      {plus}
      {text}
      {suffix}
    </>
  );
}
