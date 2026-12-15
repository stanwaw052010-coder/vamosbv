/**
 * A shared beat for the decorative animations (the 3D racket and the snow in the hero).
 *
 * Each draws at most `fps` times a second, and all of them on the same beat, so the browser renders
 * them together in one frame and has nothing to do in the frames in between. A timer waits for the
 * next beat (a requestAnimationFrame loop that skips frames would still wake the page on every
 * screen refresh), then the drawing itself runs in requestAnimationFrame as usual.
 *
 * Returns a function that cancels the pending frame.
 */
export function onNextBeat(fps: number, draw: FrameRequestCallback): () => void {
  const period = 1000 / fps;
  const wait = period - (performance.now() % period);
  let raf = 0;
  // Ask for the frame a little early, so it lands on the refresh closest to the beat.
  const timer = window.setTimeout(() => {
    raf = requestAnimationFrame(draw);
  }, Math.max(0, wait - 4));
  return () => {
    window.clearTimeout(timer);
    if (raf) cancelAnimationFrame(raf);
  };
}
