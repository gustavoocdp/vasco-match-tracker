import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';

interface AnimatedDialogProps {
  open: boolean;
  onClose?: () => void;
  children: ReactNode;
  overlayClassName?: string;
  contentClassName?: string;
  alignTop?: boolean;
}

/**
 * Animated modal dialog with spring scale entrance and blurred backdrop,
 * inspired by Animate UI's Dialog primitive.
 */
export function AnimatedDialog({
  open,
  onClose,
  children,
  overlayClassName = 'bg-black/60 backdrop-blur-sm p-3 sm:p-4',
  contentClassName = 'w-full flex justify-center',
  alignTop = false
}: AnimatedDialogProps) {
  useEffect(() => {
    if (!open || !onClose) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          onClick={(e) => {
            if (e.target === e.currentTarget && onClose) {
              onClose();
            }
          }}
          className={`fixed inset-0 z-50 flex justify-center overflow-y-auto ${
            alignTop ? 'items-start pt-8 sm:pt-14' : 'items-center'
          } ${overlayClassName}`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className={contentClassName}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
