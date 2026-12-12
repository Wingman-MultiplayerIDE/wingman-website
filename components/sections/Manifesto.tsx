'use client';
// 02 MANIFESTO · riso. Flat spot-ink overprint: three text plates that start off-register and
// close as you scroll, and two flat ink blocks around the plate. The plate is the hero's last
// print, arriving from the hero (GSAP Flip) and staying live here: still dithered, still lifting
// under the pointer. The one halftone is a large graphic shape beside the plate.
import { useEffect, useRef } from 'react';
import { useSectionProgress } from '@/lib/engine/section';
import { awaitReady } from '@/lib/engine/press';
import { decodeImg } from '@/lib/engine/prewarm';
import { heroPrints, manifesto } from '@/lib/content';

const last = heroPrints[heroPrints.length - 1];

export function Manifesto() {
  const section = useRef<HTMLElement>(null);
  const img = useRef<HTMLImageElement>(null);
  useSectionProgress(section, {
    start: 'top 70%',
    end: 'center 45%',
    still: 1,
    // quantised: the plates re-register in 2% steps, so the blended layers repaint ~50 times, not every frame
    onUpdate: (p) => section.current?.style.setProperty('--mis', (Math.round((1 - p) * 50) / 50).toFixed(2)),
  });
  // the first below-fold section's media is part of "ready": decoded before the loader leaves
  useEffect(() => {
    awaitReady('first below-fold media (manifesto plate)', decodeImg(img.current));
  }, []);

  return (
    <section ref={section} className="s02" data-sec data-palette="manifesto" aria-labelledby="s02-title" style={{ '--mis': 1 } as React.CSSProperties}>
      <h2 id="s02-title" className="sr-only">
        {manifesto.label}
      </h2>
      <div className="s02__print">
        <i className="s02__ink s02__ink--m" data-depth="media" aria-hidden="true" />
        <i className="s02__halftone" data-depth="marks" aria-hidden="true" />
        <figure className="s02__plate" data-hero-plate>
          {/* pre-rendered print: shown when motion is reduced or WebGL is unavailable; otherwise the
              stage draws the live print in this box */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={img} src="/stills/hero-5-noise.webp" alt={last.alt} width={1440} height={900} decoding="async" />
        </figure>
        <i className="s02__ink s02__ink--y" data-depth="media" data-rate="-0.03" data-amp="5.5" aria-hidden="true" />
        <span className="s02__dot" data-star aria-hidden="true" />
      </div>
      <div className="s02__text" data-depth="type">
        <p className="s02__plate-t s02__plate-t--y" aria-hidden="true" string="split" string-split="word" suppressHydrationWarning>
          {manifesto.text}
        </p>
        <p className="s02__plate-t s02__plate-t--m" aria-hidden="true" string="split" string-split="word" suppressHydrationWarning>
          {manifesto.text}
        </p>
        <p className="s02__key">{manifesto.text}</p>
      </div>
    </section>
  );
}
