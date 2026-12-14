"use client";
import { useEffect, useRef } from "react";

type Flake = { x: number; y: number; r: number; vy: number; sway: number; phase: number; alpha: number; ball: boolean; spin: number; angle: number };

/**
 * New Year snow for a dark section: soft flakes and, now and then, a small tennis ball.
 * Canvas, no layout cost; drifts with the pointer; pauses off-screen and in hidden tabs.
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
    let raf = 0;
    let visible = true;
    let wind = 0;
    let windTarget = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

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
      };
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.min(170, Math.round((w * h) / 8500));
      flakes = flakes.length ? flakes.slice(0, target) : [];
      while (flakes.length < target) flakes.push(make(true));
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

    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(3, (now - last) / 16.7);
      last = now;
      wind += (windTarget - wind) * 0.02;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#f6f5ee";
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.phase += 0.012 * dt;
        f.y += f.vy * dt;
        f.x += (Math.sin(f.phase) * f.sway + wind * (0.4 + f.r * 0.25)) * dt;
        f.angle += f.spin * dt;
        if (f.y - f.r > h || f.x < -20 || f.x > w + 20) {
          flakes[i] = make(false);
          continue;
        }
        if (f.ball) drawBall(f);
        else {
          ctx.globalAlpha = f.alpha;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      raf = visible && !document.hidden ? requestAnimationFrame(tick) : 0;
    };
    const start = () => {
      if (!raf && visible && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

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
    // The pointer is the wind: flakes lean away from the side it is on.
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      windTarget = ((e.clientX / window.innerWidth) - 0.5) * -1.6;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden />;
}
