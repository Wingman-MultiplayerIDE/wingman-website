// DEPTH. Every section ([data-sec]) carries at least three layers that move at different rates
// on scroll AND on the pointer: media slowest, display type mid, small marks fastest
// (pointer ≤ 12 px, a different amplitude per layer). DOM layers are marked [data-depth]; media
// drawn by the Stage reads the same numbers from here. Everything runs on gsap.ticker: scroll
// position is read once per tick, nothing listens to scroll events.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { docTop } from './palette';
import { prefersReducedMotion } from './clock';

/** rate = extra travel across one pass of the section, in viewport heights (negative lags behind
 *  the page: farther away). amp = pointer amplitude in px. */
export const DEPTH = {
  media: { rate: -0.06, amp: 4 },
  type: { rate: 0.05, amp: 7 },
  sub: { rate: 0.09, amp: 9.5 },
  marks: { rate: 0.14, amp: 12 },
} as const;
export type DepthName = keyof typeof DEPTH;

type Layer = { el: HTMLElement; rate: number; amp: number; last: string };
export type Sec = {
  el: HTMLElement;
  top: number;
  height: number;
  layers: Layer[];
  /** 0 → 1 while the section crosses the viewport (top at the bottom edge → bottom at the top edge) */
  p: number;
  /** viewport y of the section's top / bottom edge */
  yt: number;
  yb: number;
  visible: boolean;
};

const secs = new Map<HTMLElement, Sec>();
let started = false;
let vh = 1;

/** Smoothed pointer: nx/ny in −1…1 from the viewport centre; x/y in client px (raw). */
export const pointer = { nx: 0, ny: 0, tx: 0, ty: 0, x: -1, y: -1, inside: false, fine: false, moved: 0 };

function measure() {
  vh = window.innerHeight;
  const found = new Set<HTMLElement>();
  document.querySelectorAll<HTMLElement>('[data-sec]').forEach((el) => {
    found.add(el);
    const wrap = (el.closest('.pin-wrap') as HTMLElement) ?? el;
    const s: Sec = secs.get(el) ?? { el, top: 0, height: 1, layers: [], p: 0, yt: 0, yb: 0, visible: false };
    s.top = docTop(el);
    s.height = wrap.offsetHeight || 1;
    const known = new Map(s.layers.map((l) => [l.el, l]));
    s.layers = [...el.querySelectorAll<HTMLElement>('[data-depth]')].map((n) => {
      const d = DEPTH[(n.dataset.depth as DepthName) || 'type'] ?? DEPTH.type;
      const rate = n.dataset.rate ? Number(n.dataset.rate) : d.rate;
      const amp = Math.min(12, n.dataset.amp ? Number(n.dataset.amp) : d.amp);
      return known.get(n) ?? { el: n, rate, amp, last: '' };
    });
    secs.set(el, s);
  });
  [...secs.keys()].forEach((el) => !found.has(el) && secs.delete(el));
}

/** The page has hydrated (PageTransition sets it). Until then nothing here writes to the DOM: the
 *  shell boots before the page hydrates, and a style React did not render is a hydration mismatch. */
let hydrated = false;

function tick() {
  const y = window.scrollY;
  pointer.nx += (pointer.tx - pointer.nx) * 0.09;
  pointer.ny += (pointer.ty - pointer.ny) * 0.09;
  secs.forEach((s) => {
    s.yt = s.top - y;
    s.yb = s.yt + s.height;
    s.visible = s.yb > -vh * 0.25 && s.yt < vh * 1.25;
    if (!s.visible) return;
    s.p = gsap.utils.clamp(0, 1, (vh - s.yt) / (vh + s.height));
    if (!hydrated) return;
    for (const l of s.layers) {
      const tx = pointer.nx * l.amp;
      const ty = pointer.ny * l.amp + (0.5 - s.p) * l.rate * vh;
      const v = `${tx.toFixed(2)}px ${ty.toFixed(2)}px`;
      if (v === l.last) continue;
      l.last = v;
      l.el.style.translate = v;
    }
  });
}

export function initLayers() {
  if (started || prefersReducedMotion()) return;
  started = true;
  pointer.fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  window.addEventListener(
    'pointermove',
    (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.inside = true;
      pointer.moved = performance.now();
      if (e.pointerType !== 'mouse') return; // touch never drives the parallax
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    },
    { passive: true },
  );
  document.documentElement.addEventListener('pointerleave', () => {
    pointer.inside = false;
    pointer.tx = pointer.ty = 0;
  });
  ScrollTrigger.addEventListener('refresh', measure);
  measure();
  const onHydrated = () => {
    hydrated = true;
    measure();
  };
  if (document.documentElement.dataset.hydrated) onHydrated();
  else window.addEventListener('wm:hydrated', onHydrated, { once: true });
  gsap.ticker.add(tick);
  // QA handle: what the depth system believes about each section
  (window as unknown as { __wmSecs?: () => unknown }).__wmSecs = () => [...secs.values()].map((x) => ({ cls: x.el.className, top: Math.round(x.top), h: x.height, yt: Math.round(x.yt), vis: x.visible }));
}

export const remeasureLayers = () => started && measure();
export const getSec = (el: HTMLElement | null) => (el ? secs.get(el) : undefined);
export const viewportH = () => vh;

/** Media presence for a section's Stage view: fades in over the first 60% of a viewport of entry
 *  and out before the next section takes over. The exit starts 0.36 vh before the section's
 *  bottom edge reaches the viewport, so the next section's media enters when this one is 60% gone. */
export function presence(s: Sec | undefined, opts: { fadeIn?: boolean; fadeOut?: boolean } = {}) {
  if (!s || !s.visible) return 0;
  const span = vh * 0.6;
  const i = opts.fadeIn === false ? 1 : gsap.utils.clamp(0, 1, (vh - s.yt) / span);
  const o = opts.fadeOut === false ? 0 : gsap.utils.clamp(0, 1, (vh * 1.36 - s.yb) / span);
  return i * (1 - o);
}
