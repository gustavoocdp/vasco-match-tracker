import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface AnimatedCarouselProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => ReactNode;
}

/**
 * Fluid momentum horizontal carousel with real-time center-focus scaling:
 * supports native trackpad/touch scrolling, mouse drag with inertia,
 * and smooth snap-to-center via arrows, dots, or clicking side cards.
 */
export function AnimatedCarousel<T>({
  items,
  renderItem
}: AnimatedCarouselProps<T>) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const draggingRef = useRef(false);
  const movedRef = useRef(false);
  const pointerDownRef = useRef(false);
  const startXRef = useRef(0);
  const startScrollLeftRef = useRef(0);
  const lastXRef = useRef(0);
  const lastTimeRef = useRef(0);
  const velocityRef = useRef(0);
  const momentumRafRef = useRef(0);

  const [activeIndex, setActiveIndex] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(0);

  const isDesktop = viewportWidth >= 768;
  const slideWidth =
    viewportWidth > 0
      ? isDesktop
        ? Math.min(430, Math.round(viewportWidth * 0.42))
        : Math.round(viewportWidth * 0.92)
      : 400;

  const sidePad = viewportWidth > 0 ? Math.max(0, (viewportWidth - slideWidth) / 2) : 0;

  const updateVisualScales = useCallback(() => {
    const container = scrollerRef.current;
    if (!container) return;

    const centerX = container.scrollLeft + container.clientWidth / 2;
    let closestIdx = 0;
    let closestDist = Infinity;

    itemRefs.current.forEach((el, idx) => {
      if (!el) return;
      const elCenter = el.offsetLeft + el.offsetWidth / 2;
      const dist = Math.abs(elCenter - centerX);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }

      const norm = Math.min(1, dist / (slideWidth * 0.9));
      const scale = 1 - norm * 0.11;
      const opacity = 1 - norm * 0.36;
      el.style.transform = `scale(${scale.toFixed(4)})`;
      el.style.opacity = opacity.toFixed(3);
    });

    setActiveIndex(closestIdx);
  }, [slideWidth]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    const handleResize = () => {
      setViewportWidth(el.clientWidth);
      window.requestAnimationFrame(updateVisualScales);
    };
    handleResize();

    const observer = new ResizeObserver(handleResize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [updateVisualScales]);

  useEffect(() => {
    updateVisualScales();
  }, [items.length, viewportWidth, updateVisualScales]);

  useEffect(() => {
    return () => {
      if (momentumRafRef.current) {
        window.cancelAnimationFrame(momentumRafRef.current);
      }
    };
  }, []);

  if (items.length === 0) return null;

  function scrollToIndex(index: number) {
    const container = scrollerRef.current;
    const clamped = Math.max(0, Math.min(items.length - 1, index));
    const target = itemRefs.current[clamped];
    if (!container || !target) return;

    if (momentumRafRef.current) {
      window.cancelAnimationFrame(momentumRafRef.current);
      momentumRafRef.current = 0;
    }

    const left = target.offsetLeft + target.offsetWidth / 2 - container.clientWidth / 2;
    container.scrollTo({ left, behavior: 'smooth' });
  }

  function startMomentum() {
    const container = scrollerRef.current;
    if (!container) return;

    const step = () => {
      if (Math.abs(velocityRef.current) < 0.35) {
        momentumRafRef.current = 0;
        return;
      }
      container.scrollLeft -= velocityRef.current;
      velocityRef.current *= 0.935;
      updateVisualScales();
      momentumRafRef.current = window.requestAnimationFrame(step);
    };

    momentumRafRef.current = window.requestAnimationFrame(step);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === 'touch') return;
    const container = scrollerRef.current;
    if (!container) return;

    if (momentumRafRef.current) {
      window.cancelAnimationFrame(momentumRafRef.current);
      momentumRafRef.current = 0;
    }

    pointerDownRef.current = true;
    draggingRef.current = true;
    movedRef.current = false;
    startXRef.current = e.clientX;
    startScrollLeftRef.current = container.scrollLeft;
    lastXRef.current = e.clientX;
    lastTimeRef.current = performance.now();
    velocityRef.current = 0;
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!pointerDownRef.current) return;
    const container = scrollerRef.current;
    if (!container) return;

    const dx = e.clientX - startXRef.current;
    if (Math.abs(dx) > 5) {
      movedRef.current = true;
    }
    container.scrollLeft = startScrollLeftRef.current - dx;

    const now = performance.now();
    const dt = Math.max(8, now - lastTimeRef.current);
    const instantVel = ((e.clientX - lastXRef.current) / dt) * 16;
    velocityRef.current = velocityRef.current * 0.4 + instantVel * 0.6;
    lastXRef.current = e.clientX;
    lastTimeRef.current = now;
  }

  function handlePointerUp() {
    if (!pointerDownRef.current) return;
    pointerDownRef.current = false;
    if (movedRef.current && Math.abs(velocityRef.current) > 1.2) {
      startMomentum();
    }
    window.setTimeout(() => {
      draggingRef.current = false;
      movedRef.current = false;
    }, 60);
  }

  const safeIndex = Math.min(activeIndex, items.length - 1);

  return (
    <div className="space-y-3">
      <div className="relative flex items-center">
        {items.length > 1 && (
          <button
            type="button"
            onClick={() => scrollToIndex(safeIndex - 1)}
            disabled={safeIndex === 0}
            aria-label="Anterior"
            className="focus-gold hidden sm:flex absolute left-1 z-20 p-1.5 rounded-full bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-300 hover:text-[#D4AF37] shadow-lg transition cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        <div
          ref={scrollerRef}
          onScroll={updateVisualScales}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="w-full overflow-x-auto py-2 cursor-grab active:cursor-grabbing select-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          <div
            className="flex items-center w-max"
            style={{
              paddingLeft: sidePad,
              paddingRight: sidePad,
              gap: 0
            }}
          >
            {items.map((item, idx) => {
              const isSelected = idx === safeIndex;
              return (
                <div
                  key={idx}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  style={{ width: slideWidth }}
                  onClickCapture={(e) => {
                    if (movedRef.current || draggingRef.current) {
                      if (movedRef.current) {
                        e.stopPropagation();
                        e.preventDefault();
                        return;
                      }
                    }
                    if (!isSelected) {
                      e.stopPropagation();
                      e.preventDefault();
                      scrollToIndex(idx);
                    }
                  }}
                  className={`shrink-0 will-change-transform transition-shadow ${
                    isSelected ? 'z-10' : 'cursor-pointer'
                  }`}
                >
                  {renderItem(item, idx)}
                </div>
              );
            })}
          </div>
        </div>

        {items.length > 1 && (
          <button
            type="button"
            onClick={() => scrollToIndex(safeIndex + 1)}
            disabled={safeIndex === items.length - 1}
            aria-label="Próximo"
            className="focus-gold hidden sm:flex absolute right-1 z-20 p-1.5 rounded-full bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-300 hover:text-[#D4AF37] shadow-lg transition cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {items.length > 1 && (
        <div className="flex flex-col items-center gap-1.5 pt-0.5">
          <div className="flex items-center justify-center gap-1.5 flex-wrap">
            {items.map((_, idx) => {
              const active = idx === safeIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  onClick={() => scrollToIndex(idx)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer shrink-0 ${
                    active
                      ? 'w-4 bg-[#D4AF37]'
                      : 'w-1.5 bg-zinc-700 hover:bg-zinc-500'
                  }`}
                />
              );
            })}
          </div>
          <span className="text-[11px] text-zinc-400 tabular-nums">
            Slide {safeIndex + 1} de {items.length}
          </span>
        </div>
      )}
    </div>
  );
}
