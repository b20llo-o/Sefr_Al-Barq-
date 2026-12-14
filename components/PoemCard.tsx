'use client';
import Link from 'next/link';
import { motion } from 'motion/react';
import { num, poemSummary } from '@/lib/poem';
import type { PoemSummary } from '@/lib/types';
import { Chat, Heart } from './icons';

export default function PoemCard({ poem, index }: { poem: PoemSummary; index?: number }) {
  return (
    <motion.div whileHover={{ y: -4 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }} className="h-full">
      <Link
        href={`/poem/${poem.id}`}
        className="group relative flex h-full flex-col rounded-2xl border border-line bg-surface p-6 transition-[box-shadow,border-color] duration-300 hover:border-sage/60 hover:shadow-soft"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <h3 className="text-[1.3rem] font-bold leading-snug transition-colors group-hover:text-sage-deep">{poem.title}</h3>
          {index != null && <span className="mt-1 font-poem text-sm text-muted/70">{num(index)}</span>}
        </div>
        <p className="mb-5 flex-1 text-[0.98rem] leading-8 text-ink-2">{poemSummary(poem)}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.8rem] text-muted">
          {poem.theme && <span className="rounded-full bg-sage-soft px-2.5 py-0.5 font-medium text-sage-deep">{poem.theme}</span>}
          <span className="ms-auto flex items-center gap-3">
            <span className="flex items-center gap-1"><Heart width={15} height={15} />{num(poem.likes)}</span>
            <span className="flex items-center gap-1"><Chat width={15} height={15} />{num(poem.comments)}</span>
          </span>
        </div>
      </Link>
    </motion.div>
  );
}
