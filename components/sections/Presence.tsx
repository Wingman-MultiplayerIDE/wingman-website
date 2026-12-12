'use client';
// 06 PRESENCE · Direction G, fisheye/optical. A typographic tunnel: seven concentric rings of
// "you · them · the agent" in Unbounded, each ring stretched to its full circumference
// (textLength → extreme width) with radius growing geometrically, so the type bends into a
// fisheye around one strong centre. Rings counter-rotate with scroll and drift at rest.
// StringTune magnetic leans the tunnel and the presence chips toward the pointer. No WebGL.
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { useSectionProgress } from '@/lib/engine/section';
import { prefersReducedMotion } from '@/lib/engine/clock';
import { presence as c } from '@/lib/content';

const RINGS = Array.from({ length: 7 }, (_, k) => {
  const r = 70 * Math.pow(1.36, k);
  return { r, size: r * 0.17, weight: 200 + k * 115, opacity: 0.22 + (k / 6) * 0.7, reps: k < 2 ? 1 : k < 4 ? 2 : 3 };
});

export function Presence() {
  const section = useRef<HTMLElement>(null);
  const rings = useRef<(HTMLDivElement | null)[]>([]);
  const scrollTurn = useRef(0);

  useSectionProgress(section, {
    still: 0.5,
    onUpdate: (p) => {
      scrollTurn.current = p;
    },
  });

  // Idle drift + scroll turn, on the one clock, only while on screen.
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(section.current!);
    const tick = (t: number) => {
      if (!visible) return;
      rings.current.forEach((g, k) => {
        if (!g) return;
        const dir = k % 2 ? -1 : 1;
        const deg = dir * (scrollTurn.current * (40 - k * 4) + t * (2.2 - k * 0.22));
        g.style.transform = `rotate(${deg.toFixed(2)}deg)`;
      });
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      io.disconnect();
    };
  }, []);

  return (
    <section ref={section} className="s06" data-sec data-palette="presence" aria-labelledby="s06-title">
      <div className="s06__tunnel" string="magnetic" suppressHydrationWarning string-strength="0.06" string-radius="900" aria-hidden="true">
        {/* one composited layer per ring: rotating a layer never re-rasterises its text */}
        {RINGS.map(({ r, size, weight, opacity, reps }, k) => (
          <div
            key={k}
            className="s06__layer"
            ref={(n) => {
              rings.current[k] = n;
            }}
          >
            <svg viewBox="0 0 1000 1000" className="s06__svg" focusable="false">
              <defs>
                <path id={`ring-${k}`} d={`M ${500 - r},500 a ${r},${r} 0 1,1 ${2 * r},0 a ${r},${r} 0 1,1 ${-2 * r},0`} fill="none" />
              </defs>
              <text className="s06__ring" style={{ fontSize: size, fontWeight: weight, opacity }}>
                <textPath href={`#ring-${k}`} textLength={2 * Math.PI * r - size * 0.4} lengthAdjust="spacingAndGlyphs">
                  {c.ring.repeat(reps)}
                </textPath>
              </text>
            </svg>
          </div>
        ))}
      </div>
      <div className="s06__centre" data-depth="type">
        {/* the tunnel centre: the travelling star sits here */}
        <span className="s06__dot" data-star aria-hidden="true" />
        <h2 id="s06-title" className="s06__title">
          {c.title}
        </h2>
        <p className="s06__body">{c.body}</p>
      </div>
      <ul className="s06__chips" data-depth="marks" aria-label="Who is in this illustrative session">
        {c.chips.map((ch, i) => (
          <li key={ch.who} className={`chip chip--${i}`} string="magnetic" suppressHydrationWarning string-strength="0.25" string-radius="260">
            <span className="chip__who">{ch.who}</span>
            <span className="chip__what">{ch.what}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
