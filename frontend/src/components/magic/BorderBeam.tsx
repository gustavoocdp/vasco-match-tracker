interface BorderBeamProps {
  colorFrom?: string;
  colorTo?: string;
  roundedClass?: string;
}

/**
 * Subtle animated light beam travelling around a card border,
 * inspired by Magic UI's Border Beam.
 */
export function BorderBeam({
  colorFrom = 'rgba(212, 175, 55, 0.75)',
  colorTo = 'rgba(255, 243, 196, 0.9)',
  roundedClass = 'rounded-xl'
}: BorderBeamProps) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 ${roundedClass} p-[1px] overflow-hidden`}
      style={{
        WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
        WebkitMaskComposite: 'xor',
        maskComposite: 'exclude'
      }}
    >
      <span
        className="absolute inset-[-100%] animate-[magic-border-spin_5.5s_linear_infinite]"
        style={{
          background: `conic-gradient(from 0deg, transparent 0deg 290deg, ${colorFrom} 330deg, ${colorTo} 345deg, transparent 360deg)`
        }}
      />
    </span>
  );
}
