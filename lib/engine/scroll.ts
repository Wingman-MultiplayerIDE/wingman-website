// Lenis on the GSAP ticker; ScrollTrigger reads it. Reduced motion → native scroll, no Lenis.
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from './clock';

let lenis: Lenis | null = null;

export function initScroll() {
  if (lenis || prefersReducedMotion()) return;
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, touchMultiplier: 1.2, anchors: true, autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis?.raf(time * 1000));
}

export const stopScroll = () => lenis?.stop();
export const startScroll = () => lenis?.start();
export const getLenis = () => lenis;
