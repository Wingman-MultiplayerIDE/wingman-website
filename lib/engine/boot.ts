// Idempotent client boot. Any client component may call it first thing in an effect; the first
// caller wins. Order: GL counter (before any context exists) → one clock → smooth scroll →
// the shell's scroll-driven systems (ground palette, depth layers).
import { startClock } from './clock';
import { installGLCounter } from './gl-count';
import { initScroll, stopScroll } from './scroll';
import { initGround } from './palette';
import { initLayers } from './layers';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let booted = false;
export function bootEngine() {
  if (booted) return;
  booted = true;
  installGLCounter();
  startClock();
  initScroll();
  initGround();
  initLayers();
  // Anything measured on refresh (ground stops, depth layers, star seats, pins) must follow the
  // page when its height changes after load: fonts, images, a section switching layout. One
  // debounced refresh on the clock, never from a scroll event.
  let lastH = 0;
  let pending: gsap.core.Tween | null = null;
  new ResizeObserver(() => {
    const h = document.documentElement.scrollHeight;
    if (Math.abs(h - lastH) < 2) return;
    lastH = h;
    pending?.kill();
    pending = gsap.delayedCall(0.15, () => ScrollTrigger.refresh());
  }).observe(document.body);
  // QA handle: Playwright reads each section's real start/end to shoot progress 0 / 0.5 / 1.
  (window as unknown as { __wmST?: typeof ScrollTrigger }).__wmST = ScrollTrigger;
  // The press (loader) owns the first seconds; it restarts scroll when it hands off.
  if (!document.documentElement.classList.contains('no-loader')) stopScroll();
}
