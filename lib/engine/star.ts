// THE THROUGH-LINE. The four-point star from the logo is one fixed element that travels the whole
// page and takes a role in each section: pointer ring in the hero, a dot in the manifesto, the
// contour centre, the tear point in redirect, the horizon marker in handoff, the tunnel centre in
// presence… and it comes to rest in the footer logo. Each section marks its seat with [data-star]
// (the seat's own box gives position and size); between two seats the star flies, scrubbed by
// scroll. Runs on gsap.ticker; scroll events are never listened to.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { docTop } from './palette';
import { prefersReducedMotion } from './clock';
import { onPressReady } from './press';

type Pos = { x: number; y: number };
type Seat = { el: HTMLElement; top: number; bottom: number; ring: boolean; rot: number };
const sources = new Map<HTMLElement, () => Pos | null>();
let seats: Seat[] = [];
let node: HTMLElement | null = null;
let started = false;
let shown = false;
const BASE = 64; // px height of the star element at scale 1
const TRAVEL = 0.45; // half-width of a flight, in viewport heights, centred on the section boundary

/** current position/size of the star, in viewport px — sections read this (contour centre, tear point) */
export const star = { x: -100, y: -100, size: 0, on: false };

/** A seat whose position is computed (the hero's trail head) instead of taken from its box. */
export function setStarSource(el: HTMLElement, fn: () => Pos | null) {
  sources.set(el, fn);
  return () => {
    sources.delete(el);
  };
}

function measure() {
  seats = [...document.querySelectorAll<HTMLElement>('[data-star]')].map((el) => {
    const sec = (el.closest('[data-sec]') as HTMLElement) ?? el;
    const wrap = (sec.closest('.pin-wrap') as HTMLElement) ?? sec;
    const top = docTop(sec);
    return { el, top, bottom: top + wrap.offsetHeight, ring: el.hasAttribute('data-star-ring'), rot: Number(el.dataset.starRot ?? 0) };
  });
}

function seatState(s: Seat) {
  const r = s.el.getBoundingClientRect();
  const p = sources.get(s.el)?.();
  return { x: p ? p.x : r.left + r.width / 2, y: p ? p.y : r.top + r.height / 2, size: r.height || 24, ring: s.ring ? 1 : 0, rot: s.rot };
}

function tick() {
  if (!node || !seats.length) return;
  const vh = window.innerHeight;
  const mid = window.scrollY + vh * 0.5;
  // which seat owns the middle of the viewport, and how far into a flight to the next one
  let i = 0;
  while (i < seats.length - 1 && mid > (seats[i].bottom + seats[i + 1].top) / 2) i++;
  let a = seatState(seats[i]);
  const blend = (j: number, t: number) => {
    const b = seatState(seats[j]);
    const k = t * t * (3 - 2 * t);
    a = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, size: a.size + (b.size - a.size) * k, ring: a.ring + (b.ring - a.ring) * k, rot: a.rot + (b.rot - a.rot) * k };
  };
  if (i < seats.length - 1) {
    const edge = (seats[i].bottom + seats[i + 1].top) / 2;
    const t = (mid - (edge - TRAVEL * vh)) / (TRAVEL * vh);
    if (t > 0) blend(i + 1, Math.min(1, t) * 0.5); // first half of the flight
  }
  if (i > 0) {
    const edge = (seats[i - 1].bottom + seats[i].top) / 2;
    const t = (edge + TRAVEL * vh - mid) / (TRAVEL * vh);
    if (t > 0) blend(i - 1, Math.min(1, t) * 0.5); // second half, seen from the arriving side
  }
  star.x = a.x;
  star.y = a.y;
  star.size = a.size;
  node.style.transform = `translate3d(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${a.rot.toFixed(2)}deg) scale(${(a.size / BASE).toFixed(4)})`;
  node.style.setProperty('--ring', a.ring.toFixed(3));
}

export function initStar(el: HTMLElement) {
  node = el;
  if (started || prefersReducedMotion()) return;
  started = true;
  ScrollTrigger.addEventListener('refresh', measure);
  measure();
  gsap.ticker.add(tick);
  onPressReady(() => {
    if (shown) return;
    shown = true;
    star.on = true;
    document.documentElement.classList.add('star-live');
  });
}
export const remeasureStar = () => started && measure();
