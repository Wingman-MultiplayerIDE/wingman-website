// THE GROUND. One colour behind everything (html background = var(--ground)); no section paints
// its own full-bleed background. Each section names a palette with [data-palette]; over the
// boundary between two sections GSAP interpolates --ground / --ink / --accent, so colour flows
// instead of cutting. --ink is always Ink or Bone (Ink on light, Bone on dark): it flips quickly
// at the ground's mid-luminance so text never sits on a ground of its own tone.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export type Palette = { ground: string; ink: string; accent: string };
export const INK = '#121113';
export const BONE = '#F6E3D5';

export const palettes: Record<string, Palette> = {
  hero: { ground: '#121113', ink: BONE, accent: '#BF4735' },
  manifesto: { ground: '#F9E2C3', ink: INK, accent: '#FF48B0' },
  state: { ground: '#312F2D', ink: BONE, accent: '#E38A5F' },
  redirect: { ground: '#121113', ink: BONE, accent: '#FF6C2F' },
  handoff: { ground: '#F9E2C3', ink: INK, accent: '#7D302F' },
  presence: { ground: '#F6E3D5', ink: INK, accent: '#BF4735' },
  budgets: { ground: '#303B92', ink: BONE, accent: '#FFE800' },
  browser: { ground: '#F9E2C3', ink: INK, accent: '#BF4735' },
  table: { ground: '#F6E3D5', ink: INK, accent: '#303B92' },
  footer: { ground: '#F9E2C3', ink: INK, accent: '#BF4735' },
  soon: { ground: '#121113', ink: BONE, accent: '#E38A5F' },
  plans: { ground: '#F6E3D5', ink: INK, accent: '#BF4735' },
  lost: { ground: '#312F2D', ink: BONE, accent: '#BF4735' },
};

type Stop = { a: number; b: number; from: Palette; to: Palette; mix: Record<keyof Palette, (t: number) => string> };
let stops: Stop[] = [];
let first: Palette = palettes.hero;
const last = { ground: '', ink: '', accent: '' };
let st: ScrollTrigger | null = null;

/** Document top of an element; a pinned section is measured by its React-owned .pin-wrap. */
export const docTop = (el: Element) => (el.closest('.pin-wrap') ?? el).getBoundingClientRect().top + window.scrollY;

function put(p: { ground: string; ink: string; accent: string }) {
  const s = document.documentElement.style;
  (Object.keys(p) as (keyof Palette)[]).forEach((k) => {
    if (last[k] === p[k]) return;
    last[k] = p[k];
    s.setProperty(`--${k}`, p[k]);
  });
}

function build() {
  const els = [...document.querySelectorAll<HTMLElement>('[data-palette]')];
  const vh = window.innerHeight;
  stops = [];
  first = palettes[els[0]?.dataset.palette ?? 'hero'] ?? palettes.hero;
  let prev = first;
  let floor = 0;
  els.slice(1).forEach((el) => {
    const to = palettes[el.dataset.palette!];
    if (!to) return;
    const top = docTop(el);
    // the tween runs while the incoming section's top travels from 90% to 30% of the viewport
    const a = Math.max(floor, top - vh * 0.9);
    const b = Math.max(a + 1, top - vh * 0.3);
    floor = b;
    const from = prev;
    stops.push({
      a, b, from, to,
      mix: {
        ground: gsap.utils.interpolate(from.ground, to.ground),
        ink: gsap.utils.interpolate(from.ink, to.ink),
        accent: gsap.utils.interpolate(from.accent, to.accent),
      },
    });
    prev = to;
  });
  render(window.scrollY);
}

function render(y: number) {
  let cur: { ground: string; ink: string; accent: string } = first;
  for (const s of stops) {
    if (y <= s.a) break;
    if (y >= s.b) {
      cur = s.to;
      continue;
    }
    // 40 steps per change: each step restyles the whole page, so not every scroll frame
    const t = Math.round(((y - s.a) / (s.b - s.a)) * 40) / 40;
    const flip = gsap.utils.clamp(0, 1, (t - 0.42) / 0.16); // --ink crosses fast, mid-tween
    cur = { ground: s.mix.ground(t), ink: s.from.ink === s.to.ink ? s.to.ink : s.mix.ink(flip), accent: s.mix.accent(t) };
    break;
  }
  put(cur);
}

export function initGround() {
  if (st) return;
  st = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => render(self.scroll()) });
  ScrollTrigger.addEventListener('refresh', build);
  build();
}
/** Re-read the page's palettes (after a route change, before the next refresh lands). */
export const rebuildGround = () => build();
