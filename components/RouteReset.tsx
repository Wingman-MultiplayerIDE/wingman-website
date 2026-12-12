'use client';
// After a client-side route change: jump to the top (Lenis + native), then let every new
// ScrollTrigger measure the new page.
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getLenis } from '@/lib/engine/scroll';

export function RouteReset() {
  const path = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    getLenis()?.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
    gsap.delayedCall(0, () => ScrollTrigger.refresh()); // next tick of the one clock
  }, [path]);
  return null;
}
