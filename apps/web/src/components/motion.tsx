"use client";

/* Thin framer-motion wrappers. Page code stays declarative — wrap a block in
   <Reveal> or numbers in <CountUp>, don't hand-roll variants everywhere. */

import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const springSmooth = { type: "spring" as const, stiffness: 100, damping: 20 };

export function FadeIn({
  children,
  delay = 0,
  y = 12,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduced ? { opacity: 1 } : { opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduced ? { duration: 0 } : { ...springSmooth, delay }}
    >
      {children}
    </motion.div>
  );
}

/** Fades/slides in the first time it scrolls into view. */
export function Reveal({
  children,
  delay = 0,
  y = 16,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const reduced = useReducedMotion();
  return (
    <motion.div
      ref={ref}
      className={className}
      initial={reduced ? { opacity: 1 } : { opacity: 0, y }}
      animate={inView ? { opacity: 1, y: 0 } : undefined}
      transition={reduced ? { duration: 0 } : { ...springSmooth, delay }}
    >
      {children}
    </motion.div>
  );
}

export function Stagger({
  children,
  className,
  gap = 0.08,
}: {
  children: React.ReactNode;
  className?: string;
  gap?: number;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-60px" }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: reduced ? 0 : gap } } }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
  y = 14,
}: {
  children: React.ReactNode;
  className?: string;
  y?: number;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      variants={{ hidden: reduced ? { opacity: 1 } : { opacity: 0, y }, show: { opacity: 1, y: 0 } }}
      transition={reduced ? { duration: 0 } : springSmooth}
    >
      {children}
    </motion.div>
  );
}

/** Animated count from 0 → value once it scrolls into view. */
export function CountUp({
  value,
  format,
  duration = 1.2,
  className,
}: {
  value: number;
  format?: (n: number) => string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (reduced) return;
    const controls = animate(0, value, {
      duration,
      ease: "easeOut",
      onUpdate: (v: number) => setDisplay(v),
    });
    return () => controls.stop();
  }, [inView, value, duration, reduced]);
  const fmt = format ?? ((n: number) => Math.round(n).toLocaleString("id-ID"));
  return (
    <span ref={ref} className={className}>
      {fmt(reduced && inView ? value : display)}
    </span>
  );
}
