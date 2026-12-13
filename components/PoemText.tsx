'use client';
import { motion, useReducedMotion } from 'motion/react';
import { isAmudi, parsePoem } from '@/lib/poem';

type Props = {
  body: string;
  form?: string;
  selected?: Set<number>;
  onToggle?: (i: number) => void;
  animate?: boolean;
  className?: string;
};

// يرسم القصيدة: مقاطع ← أبيات ← صدر وعجز، مع ظهور متتابع ناعم
export default function PoemText({ body, form, selected, onToggle, animate = true, className = '' }: Props) {
  const reduce = useReducedMotion();
  const stanzas = parsePoem(body, form);
  const amudi = form !== 'free' && isAmudi(stanzas);
  let idx = 0;
  return (
    <div className={`poem ${amudi ? 'amudi' : 'free'} ${className}`}>
      {stanzas.map((s, si) => (
        <div className="stanza" key={si}>
          {s.map((v) => {
            const i = idx++;
            const interactive = !!onToggle;
            return (
              <motion.div
                key={i}
                data-i={i}
                className={`verse ${v.b ? '' : 'single'} ${interactive ? 'interactive' : ''} ${selected?.has(i) ? 'sel' : ''}`}
                initial={animate && !reduce ? { opacity: 0, y: 12, filter: 'blur(4px)' } : false}
                whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                viewport={{ once: true, margin: '-20px' }}
                transition={{ duration: 0.7, delay: Math.min(i, 8) * 0.06, ease: [0.22, 1, 0.36, 1] }}
                onClick={
                  interactive
                    ? () => {
                        if (window.getSelection && String(window.getSelection()).length > 0) return;
                        onToggle!(i);
                      }
                    : undefined
                }
                onKeyDown={
                  interactive
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onToggle!(i);
                        }
                      }
                    : undefined
                }
                tabIndex={interactive ? 0 : undefined}
                role={interactive ? 'button' : undefined}
                aria-pressed={interactive ? !!selected?.has(i) : undefined}
              >
                <span className="h h1">{v.a}</span>
                {v.b && <span className="h h2">{v.b}</span>}
              </motion.div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
