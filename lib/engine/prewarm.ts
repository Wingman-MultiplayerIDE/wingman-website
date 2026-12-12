// PREWARM. After the loader hands off, every upcoming section gets its work done ahead of time,
// in idle time: img.decode(), shader compile + warm-up draw, texture upload, CPU sampling.
// The target is "finished at least 1.5 viewports before it enters"; tasks run nearest-first, one
// per idle slot, and keep going until the whole page is warm. Nothing waits to be on screen.
import { gsap } from 'gsap';
import { onPressReady } from './press';
import { docTop } from './palette';
import { idle } from './stage';

type Task = { label: string; el: Element; run: () => Promise<unknown> | void; state: 'wait' | 'run' | 'done'; lead?: number };
const tasks: Task[] = [];
let armed = false;
let open = false; // the loader has handed off
let busy = false;
let n = 0;
const dev = process.env.NODE_ENV !== 'production';

/** distance, in viewports, between the viewport's bottom edge and the element's top (≤ 0: on screen) */
const lead = (el: Element) => (docTop(el) - window.scrollY - window.innerHeight) / window.innerHeight;

function pump() {
  if (busy || !open) return;
  const next = tasks.filter((t) => t.state === 'wait').sort((a, b) => Math.abs(lead(a.el)) - Math.abs(lead(b.el)))[0];
  if (!next) return;
  busy = true;
  next.state = 'run';
  const go = async () => {
    try {
      await next.run();
    } catch {}
    next.state = 'done';
    next.lead = +lead(next.el).toFixed(2);
    log.push({ label: next.label, lead: next.lead, ms: Math.round(performance.now()) });
    if (dev) console.info(`[wingman] prewarmed ${next.label} · ${next.lead} viewports ahead${next.lead < 1.5 ? ' (late)' : ''}`);
    busy = false;
    pump();
  };
  // inside 1.5 viewports there is no time to wait for an idle slot
  if (lead(next.el) < 1.5) void go();
  else idle(() => void go());
}

const log: { label: string; lead: number; ms: number }[] = [];

function arm() {
  if (armed) return;
  armed = true;
  onPressReady(() => {
    open = true;
    (window as unknown as { __wmPrewarm?: unknown }).__wmPrewarm = log;
    pump();
    gsap.ticker.add(() => {
      if (++n % 30 === 0) pump();
    });
  });
}

/** Register work for the section that owns `el`. Returns an unregister function. */
export function prewarm(label: string, el: Element, run: () => Promise<unknown> | void) {
  const t: Task = { label, el, run, state: 'wait' };
  tasks.push(t);
  arm();
  pump();
  return () => {
    const i = tasks.indexOf(t);
    if (i >= 0) tasks.splice(i, 1);
  };
}

/** Decode a DOM image ahead of time (lazy images are switched to eager first). */
export async function decodeImg(img: HTMLImageElement | null) {
  if (!img) return;
  img.loading = 'eager';
  try {
    await img.decode();
  } catch {}
}
