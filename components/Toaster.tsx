'use client';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

export function toast(message: string) {
  window.dispatchEvent(new CustomEvent('barq-toast', { detail: message }));
}

export default function Toaster() {
  const [msg, setMsg] = useState<{ id: number; text: string } | null>(null);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const on = (e: Event) => {
      setMsg({ id: Date.now(), text: (e as CustomEvent<string>).detail });
      clearTimeout(t);
      t = setTimeout(() => setMsg(null), 2600);
    };
    window.addEventListener('barq-toast', on);
    return () => window.removeEventListener('barq-toast', on);
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-5 z-[60] flex justify-center px-4" role="status" aria-live="polite">
      <AnimatePresence>
        {msg && (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="rounded-full bg-ink px-5 py-2.5 text-sm text-bg shadow-soft"
          >
            {msg.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
