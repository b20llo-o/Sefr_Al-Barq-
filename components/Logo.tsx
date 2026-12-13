'use client';
import { motion, useReducedMotion } from 'motion/react';

// شعار الديوان: كتابٌ مفتوح (السِّفر) يشقّه برقٌ في موضع الكعب
export const LOGO_PATHS = {
  left: 'M32 21C26 16.5 17.5 15.5 9 17.5V47.5C17.5 45.5 26 46.5 32 51',
  right: 'M32 21C38 16.5 46.5 15.5 55 17.5V47.5C46.5 45.5 38 46.5 32 51',
  lines:
    'M14 26c4-.8 8-.6 12 .8M14 32c4-.8 8-.6 12 .8M14 38c3-.6 6-.5 9 .4M50 26c-4-.8-8-.6-12 .8M50 32c-4-.8-8-.6-12 .8M50 38c-3-.6-6-.5-9 .4',
  bolt: 'M37 5 25.6 33h7.1L28.6 59 41 28.6h-7.3L37 5Z',
};

type Props = { size?: number; animated?: boolean; className?: string; title?: string };

export function LogoMark({ size = 36, animated = false, className, title }: Props) {
  const reduce = useReducedMotion();
  const anim = animated && !reduce;
  const draw = (delay: number) =>
    anim
      ? {
          initial: { pathLength: 0, opacity: 0 },
          animate: { pathLength: 1, opacity: 1 },
          transition: { duration: 1.1, delay, ease: [0.65, 0, 0.35, 1] as const },
        }
      : {};
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <motion.path d={LOGO_PATHS.left} fill="var(--surface)" stroke="currentColor" strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round" {...draw(0)} />
      <motion.path d={LOGO_PATHS.right} fill="var(--surface)" stroke="currentColor" strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round" {...draw(0.1)} />
      <motion.path
        d={LOGO_PATHS.lines}
        stroke="currentColor"
        strokeOpacity={0.28}
        strokeWidth={1.6}
        strokeLinecap="round"
        {...(anim ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { delay: 0.9, duration: 0.6 } } : {})}
      />
      <motion.path
        d={LOGO_PATHS.bolt}
        fill="var(--gold)"
        stroke="var(--surface)"
        strokeWidth={1.6}
        strokeLinejoin="round"
        style={{ transformOrigin: '32px 32px' }}
        {...(anim
          ? {
              initial: { opacity: 0, scale: 0.6, y: -6 },
              animate: { opacity: [0, 1, 0.55, 1], scale: 1, y: 0 },
              transition: { delay: 1.05, duration: 0.7, ease: 'easeOut' },
            }
          : {})}
      />
    </svg>
  );
}

export function Logo({ size = 34, subtitle }: { size?: number; subtitle?: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark size={size} className="text-ink shrink-0" />
      <span className="leading-tight">
        <span className="block text-[1.18rem] font-bold tracking-tight">سِفرُ البرقاء</span>
        {subtitle && <span className="block text-[0.72rem] text-muted font-medium">{subtitle}</span>}
      </span>
    </span>
  );
}
