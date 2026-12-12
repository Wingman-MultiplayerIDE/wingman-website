// SHARED-ELEMENT HANDOFFS between sections, with GSAP Flip. A pinned section's element (the hero's
// last photograph, the redirect's signal line) is fitted onto an element of the next section that
// sits in the flow below. Flip.fit gives the geometry; because the destination scrolls while the
// source is pinned, the vertical offset is corrected to where the destination will be at the
// moment the pin ends. The returned tween is paused: the section scrubs it with its own progress.
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { docTop } from './palette';

export function fitAtLanding(el: HTMLElement, target: HTMLElement, pinned: HTMLElement, endScroll: number, from: gsap.TweenVars, ease = 'power2.inOut') {
  gsap.set(el, { clearProps: 'transform,width,height' });
  gsap.set(el, from);
  const v = Flip.fit(el, target, { getVars: true, scale: false }) as gsap.TweenVars;
  // now → landing: the destination will be at (docTop − endScroll); the pinned section at 0
  v.y = Number(v.y ?? 0) + (docTop(target) - endScroll - target.getBoundingClientRect().top) + pinned.getBoundingClientRect().top;
  return gsap.fromTo(el, from, { ...v, ease, duration: 1, paused: true, immediateRender: false });
}
