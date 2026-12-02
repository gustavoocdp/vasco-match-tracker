import { motion, useScroll, useSpring } from 'motion/react';

/**
 * Top reading/scroll progress bar using Motion's useScroll + useSpring,
 * inspired by Animate UI's Scroll Progress effect.
 */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 30,
    restDelta: 0.001
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="fixed top-0 left-0 right-0 h-[3px] z-50 bg-gradient-to-r from-[#C8102E] via-[#D4AF37] to-[#FFF3C4] pointer-events-none"
    />
  );
}
