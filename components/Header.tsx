'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, useMotionValueEvent, useScroll } from 'motion/react';
import { useState } from 'react';
import { LogoMark } from './Logo';
import ThemeToggle from './ThemeToggle';

const NAV = [
  { href: '/', label: 'الرئيسية', match: (p: string) => p === '/' },
  { href: '/diwan', label: 'الديوان', match: (p: string) => p.startsWith('/diwan') || p.startsWith('/poem') },
  { href: '/about', label: 'عن الشاعر', match: (p: string) => p.startsWith('/about') },
];

export default function Header() {
  const path = usePathname() || '/';
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 12));

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-500 ${
        scrolled ? 'border-b border-line/70 bg-bg/80 backdrop-blur-xl backdrop-saturate-150' : 'border-b border-transparent'
      }`}
    >
      <div className={`mx-auto flex max-w-6xl items-center justify-between px-5 transition-all duration-500 ${scrolled ? 'h-16' : 'h-20'}`}>
        <Link href="/" className="group flex items-center gap-2.5" aria-label="سِفرُ البرقاء — الرئيسية">
          <motion.span whileHover={{ rotate: -6, scale: 1.06 }} transition={{ type: 'spring', stiffness: 300, damping: 15 }} className="text-ink">
            <LogoMark size={36} />
          </motion.span>
          <span className="text-[1.12rem] font-bold tracking-tight sm:text-[1.2rem]">سِفرُ البرقاء</span>
        </Link>
        <nav className="flex items-center gap-0.5 sm:gap-1">
          {NAV.map((n) => {
            const on = n.match(path);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`relative isolate rounded-full px-2.5 py-1.5 text-[0.88rem] font-medium transition-colors sm:px-4 sm:text-[0.95rem] ${
                  on ? 'text-ink' : 'text-muted hover:text-ink'
                } ${n.href === '/' ? 'hidden sm:block' : ''}`}
              >
                {on && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 -z-10 rounded-full bg-sage-soft"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                {n.label}
              </Link>
            );
          })}
          <span className="mx-1 h-5 w-px bg-line" />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
