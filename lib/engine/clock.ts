// ONE CLOCK. gsap.ticker drives: Lenis (scroll.ts), ScrollTrigger, anime.js (manual engine),
// and every shader uniform we own. No module-level DOM access (SSR-safe).
//
// Known exceptions, logged in DESIGN.md §3: React Bits DriftWall and StringTune each run their
// own requestAnimationFrame internally (props-only rule), so they are mounted only while needed. The hero no longer has one: its shader was forked onto the HeroStage (this clock).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Flip } from 'gsap/Flip';
import { engine as animeEngine } from 'animejs';

let started = false;

export function startClock() {
  if (started) return;
  started = true;
  gsap.registerPlugin(ScrollTrigger, SplitText, Flip);
  // anime.js v4: stop its own rAF (engine.wake() checks useDefaultMainLoop) and tick it from GSAP.
  animeEngine.useDefaultMainLoop = false;
  animeEngine.pauseOnDocumentHidden = false; // GSAP's ticker already throttles hidden tabs
  gsap.ticker.add(() => animeEngine.update());
  gsap.ticker.lagSmoothing(0);
}

/** The motion verb. Plates slide on their pins and stop dead: fast, heavy, no overshoot. */
export const ease = {
  register: 'expo.out',
  press: 'power4.inOut',
  soft: 'power3.out',
} as const;

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isFinePointer = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
export const isMobile = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;
