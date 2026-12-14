'use client';
// صورة الشاعر في طفولته، شعارًا للديوان: دائرة بإطار رفيع، وحلقة ذهبية تُرسم عند الظهور
import { motion, useReducedMotion } from 'motion/react';

type Props = { size?: number; animated?: boolean; className?: string; alt?: string };

export default function PoetPhoto({ size = 36, animated = false, className = '', alt = '' }: Props) {
  const reduce = useReducedMotion();
  const anim = animated && !reduce;
  const ring = size >= 56;
  const pad = ring ? Math.round(size * 0.07) : 0;
  return (
    <span className={`relative inline-grid shrink-0 place-items-center ${className}`} style={{ width: size, height: size }}>
      {ring && (
        <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100" aria-hidden>
          <motion.circle
            cx="50" cy="50" r="48.5" fill="none" stroke="var(--gold)" strokeWidth={1.4} strokeLinecap="round"
            initial={anim ? { pathLength: 0, opacity: 0 } : false}
            animate={{ pathLength: 1, opacity: 0.85 }}
            transition={{ duration: 1.4, delay: 0.25, ease: [0.65, 0, 0.35, 1] }}
          />
        </svg>
      )}
      <motion.span
        className="block overflow-hidden rounded-full bg-sand/40 ring-1 ring-line"
        style={{ width: size - pad * 2, height: size - pad * 2 }}
        initial={anim ? { opacity: 0, scale: 0.92 } : false}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/poet.jpg" alt={alt} width={size} height={size} decoding="async" draggable={false} className="size-full object-cover" />
      </motion.span>
    </span>
  );
}
