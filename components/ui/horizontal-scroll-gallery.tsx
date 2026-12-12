'use client';
// Horizontal Scroll Gallery by pulkitxm, from 21st.dev
// (https://21st.dev/@pulkitxm/components/horizontal-scroll-gallery), retrieved 7 Nov 2026.
// One adaptation for this site's one-clock engine (DESIGN.md §3): the original attached
// `update` to the window `scroll` event; here a ScrollTrigger on the GSAP clock calls the same
// `update`. Markup, sticky structure, props and maths are unchanged. `onProgress` is added so
// the section can drive its raking light from the same progress value.
import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { cn } from '@/lib/utils';

interface HorizontalScrollGalleryProps {
  children: React.ReactNode;
  className?: string;
  scroller?: React.RefObject<HTMLElement | null>;
  scrollHeight?: string;
  onProgress?: (p: number) => void;
}

export function HorizontalScrollGallery({ children, className, scroller, scrollHeight = '300%', onProgress }: HorizontalScrollGalleryProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [stickyHeight, setStickyHeight] = useState('100vh');
  const progressCb = useRef(onProgress);
  progressCb.current = onProgress;

  useEffect(() => {
    const container = scroller?.current;
    if (!container) {
      setStickyHeight('100vh');
      return;
    }
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setStickyHeight(`${entry.contentRect.height}px`);
    });
    ro.observe(container);
    setStickyHeight(`${container.clientHeight}px`);
    return () => ro.disconnect();
  }, [scroller]);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const track = trackRef.current;
    if (!(wrapper && track)) return;

    const getContainer = () => scroller?.current ?? null;

    const update = () => {
      const container = getContainer();
      const viewportTop = container ? container.getBoundingClientRect().top : 0;
      const viewportHeight = container ? container.clientHeight : window.innerHeight;
      const wrapperRect = wrapper.getBoundingClientRect();
      const scrollableRange = wrapperRect.height - viewportHeight;
      if (scrollableRange <= 0) return;
      const scrolled = viewportTop - wrapperRect.top;
      const progress = Math.max(0, Math.min(1, scrolled / scrollableRange));
      progressCb.current?.(progress);
      const trackWidth = track.scrollWidth;
      const maxOffset = trackWidth - (container?.clientWidth ?? window.innerWidth);
      if (maxOffset <= 0) return;
      track.style.transform = `translateX(-${progress * maxOffset}px)`;
    };

    // was: scrollTarget.addEventListener('scroll', update, { passive: true });
    const st = ScrollTrigger.create({ trigger: wrapper, start: 'top bottom', end: 'bottom top', onUpdate: update, onRefresh: update });
    const ro = new ResizeObserver(update);
    ro.observe(track);
    update();

    return () => {
      st.kill();
      ro.disconnect();
    };
  }, [scroller]);

  return (
    <div ref={wrapperRef} className={cn('relative w-full', className)} style={{ height: scrollHeight }}>
      <div className="sticky top-0 w-full overflow-hidden" style={{ height: stickyHeight }}>
        <div ref={trackRef} className="flex h-full w-max gap-4 will-change-transform">
          {children}
        </div>
      </div>
    </div>
  );
}

export default HorizontalScrollGallery;
