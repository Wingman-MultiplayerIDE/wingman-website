'use client';
// One ScrollTrigger per section: maps scroll to progress 0→1 and hands it to the section's
// uniforms/timelines. Scroll drives time; nothing fires straight from scroll events.
import { useEffect, type RefObject } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { bootEngine } from './boot';
import { prefersReducedMotion } from './clock';

type Opts = {
  pin?: boolean;
  /** scroll length while pinned (e.g. '+=200%'); default: the section's own height */
  end?: string;
  start?: string;
  /** progress used under reduced motion (the composed static state) */
  still?: number;
  onUpdate: (p: number, st?: ScrollTrigger) => void;
  /** after every refresh (layout known): rebuild anything measured, e.g. a Flip handoff */
  onRefresh?: (st: ScrollTrigger) => void;
};

export function useSectionProgress(ref: RefObject<HTMLElement | null>, opts: Opts) {
  useEffect(() => {
    bootEngine();
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      opts.onUpdate(opts.still ?? 1);
      return;
    }
    const st = ScrollTrigger.create({
      trigger: el,
      start: opts.start ?? (opts.pin ? 'top top' : 'top bottom'),
      end: opts.end ?? (opts.pin ? '+=200%' : 'bottom top'),
      pin: opts.pin ?? false,
      invalidateOnRefresh: true,
      onUpdate: (s) => opts.onUpdate(s.progress, s),
      onRefresh: (s) => {
        opts.onRefresh?.(s);
        opts.onUpdate(s.progress, s);
      },
    });
    return () => st.kill();
    // options are static per section
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref]);
}
