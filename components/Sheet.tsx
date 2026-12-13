'use client';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { X } from './icons';

type Props = { open: boolean; title: string; onClose: () => void; children: React.ReactNode; wide?: boolean };

// نافذة منبثقة ناعمة (تصعد من الأسفل على الجوال)
export default function Sheet({ open, title, onClose, children, wide }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCloseRef.current();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    setTimeout(() => closeRef.current?.focus(), 50);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          <motion.div
            className="absolute inset-0 bg-[#0f141a]/45 backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
            className={`relative max-h-[92vh] w-full overflow-auto rounded-t-3xl bg-surface p-6 shadow-soft sm:rounded-3xl ${wide ? 'sm:max-w-xl' : 'sm:max-w-md'}`}
          >
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold">{title}</h3>
              <button ref={closeRef} type="button" onClick={onClose} aria-label="إغلاق" className="grid size-9 place-items-center rounded-full bg-bg-2 text-ink-2 transition-colors hover:bg-line">
                <X width={17} height={17} />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
