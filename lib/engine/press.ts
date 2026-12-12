// "The press": first-load state shared by the loader and the page. No DOM at import time.
// The loader does not run for a fixed time: components register what "ready" means here
// (fonts, every hero texture decoded + uploaded, the stage shader compiled with a warm-up frame
// drawn, the first below-fold section's media decoded) and the loader leaves when all of it is in.
type Fn = () => void;
let done = false;
const subs = new Set<Fn>();

/** Run fn once the loader has handed off (immediately if it already has). */
export function onPressReady(fn: Fn) {
  if (done) {
    fn();
    return () => {};
  }
  subs.add(fn);
  return () => {
    subs.delete(fn);
  };
}

export function markPressReady() {
  if (done) return;
  done = true;
  document.documentElement.classList.add('is-loaded');
  subs.forEach((f) => f());
  subs.clear();
}
export const pressIsReady = () => done;

// ── readiness ────────────────────────────────────────────────────────────────────────────────
type Task = { label: string; weight: number; done: boolean; ms: number | null };
const tasks: Task[] = [];
const listeners = new Set<Fn>();

/** Register one thing the loader must wait for. Rejections count as finished: the page enters
 *  with whatever is ready and the owner of the task keeps loading in idle time. */
export function awaitReady(label: string, p: Promise<unknown>, weight = 1) {
  const t: Task = { label, weight, done: false, ms: null };
  tasks.push(t);
  const fin = () => {
    t.done = true;
    t.ms = Math.round(performance.now());
    listeners.forEach((f) => f());
  };
  p.then(fin, fin);
  listeners.forEach((f) => f());
}
/** Real progress 0…1, weighted. */
export function readiness() {
  const total = tasks.reduce((s, t) => s + t.weight, 0);
  const got = tasks.reduce((s, t) => s + (t.done ? t.weight : 0), 0);
  return { value: total ? got / total : 0, all: tasks.length > 0 && tasks.every((t) => t.done), tasks };
}
export function onReadiness(fn: Fn) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export const SESSION_KEY = 'wm-press';
/** The loader is up for at least this long (the wall needs time to read)… */
export const LOADER_MIN_MS = 2500;
/** …and never past this wall-clock cap, measured from navigation start (performance.now() = 0).
 *  At the cap the page enters with whatever is ready and keeps loading in idle time. */
export const LOADER_DEADLINE_MS = 12000;
