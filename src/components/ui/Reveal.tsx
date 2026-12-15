"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

/**
 * Scroll-triggered reveal with a soft rise. Honors prefers-reduced-motion.
 *
 * A CSS transition of opacity and transform, started once when the block scrolls into view: the
 * browser runs it on the compositor, so a fast scroll past many of them costs the main thread nothing
 * (a JavaScript animation would update styles on every frame while each one plays).
 */
export function Reveal({ children, delay = 0, y = 24, className, as = "div" }: { children: React.ReactNode; delay?: number; y?: number; className?: string; as?: "div" | "section" | "li" | "article" }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || shown || reduce) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: "-10% 0px -5% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shown, reduce]);
  const style: React.CSSProperties | undefined = reduce
    ? undefined
    : shown
      ? { opacity: 1, transform: "none", transition: `opacity 0.9s ${EASE} ${delay}s, transform 0.9s ${EASE} ${delay}s` }
      : { opacity: 0, transform: `translateY(${y}px)` };
  const Tag = as as "div";
  return (
    <Tag ref={ref as React.Ref<HTMLDivElement>} className={className} style={style}>
      {children}
    </Tag>
  );
}

/** Headline that reveals word by word, masked from below. */
export function SplitWords({ text, className, delay = 0, stagger = 0.06, as = "span" }: { text: string; className?: string; delay?: number; stagger?: number; as?: "span" | "h1" | "h2" }) {
  const reduce = useReducedMotion();
  const Tag = as;
  const words = text.split(" ");
  return (
    <Tag className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden="true" className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span
            className="inline-block will-change-transform"
            initial={reduce ? false : { y: "105%" }}
            whileInView={{ y: "0%" }}
            viewport={{ once: true }}
            transition={{ duration: 1, delay: delay + i * stagger, ease: [0.16, 1, 0.3, 1] }}
          >
            {w}
            {i < words.length - 1 ? " " : ""}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}
