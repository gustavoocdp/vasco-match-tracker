import { useEffect, useRef } from 'react';

interface MaltaGlyphBackgroundProps {
  isDark?: boolean;
}

/**
 * Draws the Vasco da Gama Cross Pattée (Cruz Pátea / Cruz de Malta)
 * with flat outer ends and concave curved sides matching the club emblem.
 */
function drawVascoCross(ctx: CanvasRenderingContext2D, r: number) {
  const tip = r * 0.82;
  const ctrl = r * 0.30;

  ctx.beginPath();
  // Top arm (left to right)
  ctx.moveTo(-tip, -r);
  ctx.lineTo(tip, -r);
  // Top-right concave curve to Right arm top
  ctx.quadraticCurveTo(ctrl, -ctrl, r, -tip);
  // Right arm (top to bottom)
  ctx.lineTo(r, tip);
  // Bottom-right concave curve to Bottom arm right
  ctx.quadraticCurveTo(ctrl, ctrl, tip, r);
  // Bottom arm (right to left)
  ctx.lineTo(-tip, r);
  // Bottom-left concave curve to Left arm bottom
  ctx.quadraticCurveTo(-ctrl, ctrl, -r, tip);
  // Left arm (bottom to top)
  ctx.lineTo(-r, -tip);
  // Top-left concave curve back to Top arm left
  ctx.quadraticCurveTo(-ctrl, -ctrl, -tip, -r);
  ctx.closePath();
  ctx.fill();
}

/**
 * Interactive Vasco Cross glyph grid background inspired by Animate UI's Glyph Background.
 */
export function MaltaGlyphBackground({ isDark = true }: MaltaGlyphBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const spacing = 54;
    const baseRadius = 8.5;
    const influenceRadius = 190;

    let width = 0;
    let height = 0;
    let rafId = 0;
    const mouse = { x: -9999, y: -9999, active: false };

    function resize() {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function handleMouseMove(e: MouseEvent) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    }

    function handleMouseLeave() {
      mouse.active = false;
    }

    function render(timeMs: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      const t = timeMs * 0.0014;
      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = col * spacing + (row % 2 === 1 ? spacing * 0.5 : 0);
          const y = row * spacing;

          const wave = Math.sin(t + col * 0.35 + row * 0.35) * 0.5 + 0.5;
          let proximity = 0;

          if (mouse.active) {
            const dx = x - mouse.x;
            const dy = y - mouse.y;
            const dist = Math.hypot(dx, dy);
            if (dist < influenceRadius) {
              proximity = 1 - dist / influenceRadius;
              proximity = proximity * proximity;
            }
          }

          const radius = baseRadius + wave * 1.1 + proximity * 4.5;
          const rotation = proximity * 0.35 + (wave - 0.5) * 0.08;

          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rotation);

          if (proximity > 0.05) {
            const alpha = (isDark ? 0.10 : 0.12) + proximity * (isDark ? 0.42 : 0.36);
            ctx.fillStyle = `rgba(200, 16, 46, ${alpha.toFixed(3)})`;
          } else {
            const baseAlpha = (isDark ? 0.045 : 0.055) + wave * (isDark ? 0.035 : 0.03);
            ctx.fillStyle = `rgba(200, 16, 46, ${baseAlpha.toFixed(3)})`;
          }

          drawVascoCross(ctx, radius);
          ctx.restore();
        }
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(render);
      }
    }

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);

    if (prefersReduced) {
      render(0);
    } else {
      rafId = window.requestAnimationFrame(render);
    }

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isDark]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
