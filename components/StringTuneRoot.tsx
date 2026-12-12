'use client';
// StringTune, owner-approved scope only: split (02 plates), magnetic (06 tunnel + chips, 10 links),
// impulse (07 counters). Scroll stays native/Lenis ('default' mode); ScrollTrigger owns progress.
// Known deviation (DESIGN.md §3): StringTune runs its own fixed-FPS loop; there is no external tick.
import { useEffect } from 'react';
import { onPressReady } from '@/lib/engine/press';
import { prefersReducedMotion } from '@/lib/engine/clock';

export function StringTuneRoot() {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let destroyed = false;
    let inst: { destroy: () => void } | null = null;
    // Wait for the page's own hydration signal (PageTransition), then load + idle: StringTune
    // writes string-id/string-inited attributes, which React must never see before it hydrates.
    const afterLoad = () =>
      new Promise<void>((res) => {
        const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(() => res(), { timeout: 800 }) : setTimeout(res, 200));
        const loaded = () => (document.readyState === 'complete' ? idle() : addEventListener('load', idle, { once: true }));
        if (document.documentElement.dataset.hydrated) loaded();
        else addEventListener('wm:hydrated', loaded, { once: true });
      });
    const off = onPressReady(async () => {
      await afterLoad(); // never split text React has not hydrated yet
      const mod = await import('@fiddle-digital/string-tune');
      if (destroyed) return;
      const st = mod.StringTune.getInstance();
      st.scrollDesktopMode = 'default';
      st.scrollMobileMode = 'default';
      st.use(mod.StringSplit);
      st.use(mod.StringMagnetic);
      st.use(mod.StringImpulse);
      st.start(60);
      inst = st;
    });
    return () => {
      destroyed = true;
      off();
      inst?.destroy();
    };
  }, []);
  return null;
}
