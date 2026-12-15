"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, type MotionValue } from "motion/react";
import { Rotate3d } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";

const MODEL_URL = "/models/racket-v2.glb";
/** Rendered from the scene's first frame, so the swap to the live model is seamless. */
export const RACKET_POSTER = "/models/racket-poster.webp";

type Conn = { saveData?: boolean; effectiveType?: string };

const ease = [0.16, 1, 0.3, 1] as const;

/**
 * The 3D racket of the hero: a still image first, the interactive model once it has loaded.
 * `parallax` moves and turns the racket while the page scrolls; the hint stays level.
 */
export function RacketModel({ parallax }: { parallax: { y: MotionValue<string>; rotate: MotionValue<number> } }) {
  const { d } = useI18n();
  const reduce = useReducedMotion() ?? false;
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [hint, setHint] = useState(true);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    // Keep the still image on data-saving or very slow connections.
    const conn = (navigator as Navigator & { connection?: Conn }).connection;
    if (conn?.saveData || /(^|-)2g$/.test(conn?.effectiveType ?? "")) return;
    let cancelled = false;
    let unmount: (() => void) | undefined;
    const start = async () => {
      const scene = await import("./racket-scene");
      if (cancelled || !scene.webglAvailable()) return;
      try {
        unmount = scene.mountRacket(el, {
          url: MODEL_URL,
          reduceMotion: reduce,
          onReady: () => !cancelled && setReady(true),
          onError: (e) => console.warn("[racket] 3D model not shown:", e),
          onInteract: () => setHint(false),
        });
      } catch (e) {
        console.warn("[racket] 3D model not shown:", e);
      }
    };
    // Start after the page is idle so the model never competes with the first paint.
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    const id = w.requestIdleCallback ? w.requestIdleCallback(start, { timeout: 2000 }) : window.setTimeout(start, 400);
    return () => {
      cancelled = true;
      if (w.cancelIdleCallback) w.cancelIdleCallback(id);
      else window.clearTimeout(id);
      unmount?.();
    };
  }, [reduce]);

  return (
    <div className="absolute inset-0">
      {/* Below lg the racket ends above the row with the hint and the "find my racket" link. */}
      <motion.div style={parallax} className="absolute inset-x-0 bottom-14 top-0 lg:bottom-0">
        <motion.div
          className="absolute inset-0"
          initial={reduce ? false : { opacity: 0, y: 60, rotate: 8 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ duration: 1.6, delay: 0.35, ease }}
        >
          <div ref={host} role="img" aria-label={d.home.modelAlt} tabIndex={ready ? 0 : -1} className="absolute inset-0 rounded-[14px] outline-none focus-visible:ring-2 focus-visible:ring-optic/70">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={RACKET_POSTER}
              alt=""
              aria-hidden
              fetchPriority="high"
              draggable={false}
              className={`pointer-events-none absolute inset-0 h-full w-full select-none object-contain transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-100"}`}
            />
          </div>
        </motion.div>
      </motion.div>
      {ready && hint && (
        <motion.span
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.6 }}
          className="pointer-events-none absolute bottom-1.5 left-[var(--gutter)] flex items-center gap-2 whitespace-nowrap rounded-full border border-chalk/15 bg-court-950/55 px-3.5 py-1.5 text-xs text-chalk/80 backdrop-blur-md lg:left-0"
        >
          <Rotate3d className="h-3.5 w-3.5 text-optic" strokeWidth={1.75} />
          {/* Phones: no room for the sentence next to the "find my racket" link. */}
          <span className="lg:hidden" aria-hidden>360°</span>
          <span className="hidden lg:inline">{d.home.modelHint}</span>
        </motion.span>
      )}
    </div>
  );
}
