"use client";
import { useEffect, useRef } from "react";
import { onNextBeat } from "@/lib/frame-beat";

type Flake = { x: number; y: number; r: number; vy: number; sway: number; phase: number; alpha: number; ball: boolean; spin: number; angle: number; cell: number };

const FPS = 30;
const MAX_DPR = 1.5; // soft dots: more pixel density only costs fill rate
const CELL_STEP = 0.5; // flake sizes are drawn from pre-rendered dots in 0.5 px steps
const MAX_R = 4;
const SCROLL_PAUSE_MS = 220;
const SLOW_GAP_MS = 50; // median time between drawn frames above this (< 20 fps): thin the snow out

/**
 * New Year snow for a dark section: soft flakes and, now and then, a small tennis ball.
 * Canvas, no layout cost; drifts with the pointer; pauses off-screen, in hidden tabs and while the
 * page scrolls.
 *
 * Kept light: drawn at most 30 times a second on the beat it shares with the 3D racket
 * (lib/frame-beat.ts); every flake is a copy of a dot drawn once into a small sprite sheet (no path
 * per flake per frame); at most 1.5x pixel density. If frames still come too slowly, it halves the
 * number of flakes, then stops falling (the last frame stays).
 * The parent decides whether to render it (reduced motion, the visitor's own switch).
 */
export function Snowfall({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let w = 0;
    let h = 0;
    let flakes: Flake[] = [];
    let cancelNext: (() => void) | null = null;
    let visible = true;
    let stopped = false;
    let density = 1; // share of the flakes for this screen size; halved on a slow device
    let wind = 0;
    let windTarget = 0;
    let scrollPauseUntil = 0;
    let gaps: number[] = [];
    let lastDrawn = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

    // Sprite sheet: one crisp dot per size step, side by side.
    const cells = Math.round(MAX_R / CELL_STEP);
    const cellPx = Math.ceil((MAX_R * 2 + 2) * dpr);
    const sheet = document.createElement("canvas");
    sheet.width = cellPx * cells;
    sheet.height = cellPx;
    const sctx = sheet.getContext("2d");
    if (!sctx) return;
    sctx.fillStyle = "#f6f5ee";
    for (let i = 0; i < cells; i++) {
      sctx.beginPath();
      sctx.arc(i * cellPx + cellPx / 2, cellPx / 2, (i + 1) * CELL_STEP * dpr, 0, Math.PI * 2);
      sctx.fill();
    }
    const cellSize = cellPx / dpr; // in CSS pixels

    const make = (anywhere: boolean): Flake => {
      const ball = Math.random() < 0.022;
      const r = ball ? 5 + Math.random() * 2.5 : 0.8 + Math.random() ** 2 * 2.6;
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -10 - Math.random() * 40,
        r,
        vy: ball ? 1.1 + Math.random() * 0.5 : 0.25 + r * 0.32 + Math.random() * 0.25,
        sway: ball ? 0.25 : 0.3 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        alpha: ball ? 0.95 : 0.35 + Math.random() * 0.55,
        ball,
        spin: (Math.random() - 0.5) * 0.04,
        angle: Math.random() * Math.PI * 2,
        cell: Math.min(cells - 1, Math.max(0, Math.round(r / CELL_STEP) - 1)),
      };
    };

    const target = () => Math.round(Math.min(170, (w * h) / 8500) * density);
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = target();
      flakes = flakes.slice(0, n);
      while (flakes.length < n) flakes.push(make(true));
      if (stopped) draw(); // a resize clears the canvas: put the still frame back
    };

    const drawBall = (f: Flake) => {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.angle);
      ctx.globalAlpha = f.alpha;
      ctx.fillStyle = "#c2d14b";
      ctx.beginPath();
      ctx.arc(0, 0, f.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f6f5ee";
      ctx.lineWidth = Math.max(0.8, f.r * 0.18);
      ctx.beginPath();
      ctx.arc(-f.r * 1.05, 0, f.r * 0.75, -0.9, 0.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(f.r * 1.05, 0, f.r * 0.75, Math.PI - 0.9, Math.PI + 0.9);
      ctx.stroke();
      ctx.restore();
    };

    function draw() {
      ctx!.clearRect(0, 0, w, h);
      for (const f of flakes) {
        if (f.ball) drawBall(f);
        else {
          ctx!.globalAlpha = f.alpha;
          ctx!.drawImage(sheet, f.cell * cellPx, 0, cellPx, cellPx, f.x - cellSize / 2, f.y - cellSize / 2, cellSize, cellSize);
        }
      }
      ctx!.globalAlpha = 1;
    }

    /** Too slow for this device: fewer flakes first, then a still frame. */
    function checkSpeed(gap: number) {
      gaps.push(gap);
      if (gaps.length < 24) return;
      const sorted = gaps.sort((a, b) => a - b);
      const median = sorted[sorted.length >> 1];
      gaps = [];
      if (median <= SLOW_GAP_MS) return;
      if (density > 0.5) {
        density = 0.5;
        flakes = flakes.slice(0, target());
      } else {
        stopped = true;
      }
    }

    let last = performance.now();
    const tick = (now: number) => {
      cancelNext = null;
      if (stopped || !visible || document.hidden) return;
      if (now < scrollPauseUntil) {
        // Leave the frames to the scroll; look again once it has stopped.
        lastDrawn = 0;
        const timer = window.setTimeout(() => {
          cancelNext = null;
          start();
        }, scrollPauseUntil - now + 1);
        cancelNext = () => window.clearTimeout(timer);
        return;
      }
      const dt = Math.min(3, (now - last) / 16.7);
      last = now;
      if (lastDrawn) checkSpeed(now - lastDrawn);
      lastDrawn = now;
      wind += (windTarget - wind) * 0.02;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.phase += 0.012 * dt;
        f.y += f.vy * dt;
        f.x += (Math.sin(f.phase) * f.sway + wind * (0.4 + f.r * 0.25)) * dt;
        f.angle += f.spin * dt;
        if (f.y - f.r > h || f.x < -20 || f.x > w + 20) flakes[i] = make(false);
      }
      draw();
      cancelNext = onNextBeat(FPS, tick);
    };
    function start() {
      if (!cancelNext && !stopped && visible && !document.hidden) {
        last = performance.now();
        lastDrawn = 0;
        cancelNext = onNextBeat(FPS, tick);
      }
    }

    resize();
    start();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      start();
    });
    io.observe(canvas);
    const onVis = () => start();
    document.addEventListener("visibilitychange", onVis);
    const onScroll = () => {
      scrollPauseUntil = performance.now() + SCROLL_PAUSE_MS;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    // The pointer is the wind: flakes lean away from the side it is on.
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      windTarget = ((e.clientX / window.innerWidth) - 0.5) * -1.6;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelNext?.();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden />;
}
