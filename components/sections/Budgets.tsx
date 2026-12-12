'use client';
// 07 BUDGETS · Direction B, dither / 8-bit pixel brutalism. Paper Shaders ImageDithering prints
// the pylon in Cobalt + Riso Yellow (8×8 Bayer). Two Silkscreen meters (turn ceiling, token
// ceiling) climb with scroll, hit their ceiling and stop visibly. StringTune impulse lets the
// pointer knock the blocks; they settle back. Values are illustrative.
import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { prewarm } from '@/lib/engine/prewarm';
import { prefersReducedMotion } from '@/lib/engine/clock';
import { useSectionProgress } from '@/lib/engine/section';
import { budgets as c, photoSrc } from '@/lib/content';

const ImageDithering = dynamic(() => import('@paper-design/shaders-react').then((m) => m.ImageDithering), { ssr: false });

const BLOCKS = 20;

function Meter({ label, value, max, unit }: { label: string; value: number; max: number; unit: string }) {
  const filled = Math.round((value / max) * BLOCKS);
  const capped = value >= max;
  return (
    <div className={`meter ${capped ? 'is-capped' : ''}`}>
      <div className="meter__head">
        <span className="meter__label">{label}</span>
        <output className="meter__value">
          {String(value).padStart(String(max).length, '0')}
          {unit} / {max}
          {unit}
        </output>
      </div>
      <div className="meter__bar" aria-hidden="true">
        {Array.from({ length: BLOCKS }, (_, i) => (
          <i
            key={i}
            className={i < filled ? 'is-on' : ''}
            string="impulse" suppressHydrationWarning
            string-position-strength="0.35"
            string-position-tension="0.12"
            string-position-friction="0.14"
            string-rotation-strength="0.2"
            string-rotation-tension="0.1"
            string-rotation-friction="0.12"
            string-continuous-push="false"
          />
        ))}
      </div>
    </div>
  );
}

export function Budgets() {
  const section = useRef<HTMLElement>(null);
  const [p, setP] = useState(0);
  // The page's second (and last) WebGL context: Paper's dither canvas. It is created by the
  // prewarm queue, in idle time and well before the section enters (never while on screen), draws
  // once (speed 0, nothing animates) and is kept for the rest of the visit.
  const [gl, setGl] = useState(false);
  useEffect(() => {
    if (prefersReducedMotion() || !section.current) return;
    return prewarm('budgets: dither canvas (2nd context)', section.current, async () => {
      const img = new Image();
      img.src = photoSrc('pylon', 1280);
      await img.decode().catch(() => {});
      setGl(true);
      await new Promise((r) => setTimeout(r, 400)); // Paper compiles + draws its single frame
    });
  }, []);
  useSectionProgress(section, {
    start: 'top 75%',
    end: 'bottom 60%',
    still: 1,
    onUpdate: (v) => setP(Math.round(v * 200) / 200),
  });
  const turns = Math.min(c.turns, Math.round((p / 0.7) * c.turns));
  const tokens = Math.min(c.tokens, Math.round((p / 0.85) * c.tokens));
  const stopped = turns >= c.turns || tokens >= c.tokens;

  return (
    <section ref={section} className="s07" data-sec data-palette="budgets" aria-labelledby="s07-title">
      <div className="s07__copy">
        <h2 id="s07-title" className="s07__title" data-depth="type">
          {c.title}
        </h2>
        <p className="s07__body">{c.body}</p>
        <div className="s07__meters" data-depth="marks">
          {/* the ceiling: the travelling star marks it */}
          <span className="s07__seat" data-star aria-hidden="true" />
          <Meter label="turn ceiling" value={turns} max={c.turns} unit="" />
          <Meter label="token ceiling" value={tokens} max={c.tokens} unit="k" />
          <p className={`s07__status ${stopped ? 'is-stopped' : ''}`} role="status">
            {stopped ? 'run stopped at its ceiling' : 'run in progress'}
          </p>
          <p className="s07__note">{c.note}</p>
        </div>
      </div>
      <figure className="s07__print" data-depth="media">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="s07__still"
          src="/stills/s07-dither.webp"
          alt="A steel electricity pylon against the sky."
          width={720}
          height={960}
          loading="lazy"
          decoding="async"
        />
        {gl && (
          <ImageDithering
            className="s07__gl"
            image={photoSrc('pylon', 1280)}
            fit="cover"
            speed={0}
            colorBack="#303B92"
            colorFront="#FFE800"
            colorHighlight="#FFE800"
            type="8x8"
            size={3}
            colorSteps={2}
            minPixelRatio={1}
            maxPixelCount={1400 * 1400}
          />
        )}
      </figure>
    </section>
  );
}
