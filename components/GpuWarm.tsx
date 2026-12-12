'use client';
// GPU text warm-up. Chrome rasterises text on the GPU, and the first time a page draws text in a
// new way (glyphs stretched along an SVG path, rotated or skewed glyphs, text inside an SVG mask,
// very large glyphs) Skia compiles a shader for it. On some GPUs that compile blocks the
// compositor for most of a second, mid-scroll, wherever such text first appears (traced as one
// AtlasTextOp of ~0.9 s on the GPU main thread). This draws one sample of each mode the site uses,
// in a 24 px box at 1% opacity, while the loader is up (or for the first moments of a visit that
// skips it), then removes itself. Nothing here is readable or focusable.
import { useEffect, useState } from 'react';
import { onPressReady } from '@/lib/engine/press';
import { prefersReducedMotion } from '@/lib/engine/clock';

/** [font size px, weight, opacity] spanning the presence tunnel's rings */
const RING_SAMPLES: [number, number, number][] = [
  [20, 200, 0.3],
  [48, 545, 0.6],
  [109, 890, 0.9],
];

export function GpuWarm() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (prefersReducedMotion()) {
      // nothing under reduced motion draws text in these modes; known only on the client
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOn(false);
      return;
    }
    let id = 0;
    const off = onPressReady(() => {
      id = window.setTimeout(() => setOn(false), 1500);
    });
    return () => {
      off();
      window.clearTimeout(id);
    };
  }, []);
  if (!on) return null;
  return (
    <div className="gpu-warm" aria-hidden="true">
      {/* the presence tunnel: glyphs along a large arc, stretched, at the tunnel's on-screen sizes
          (17–109 px), weights (200–890) and partial opacity; only a sliver passes through the box */}
      <svg width="24" height="24" viewBox="0 0 24 24" focusable="false">
        <defs>
          <path id="gw-arc" d="M -300,40 A 420,420 0 0 1 500,40" />
        </defs>
        {RING_SAMPLES.map(([size, weight, op]) => (
          <text key={size} style={{ font: `${weight} ${size}px var(--f-wide)`, opacity: op }}>
            <textPath href="#gw-arc" startOffset={300 - size * 0.3} textLength={size * 9} lengthAdjust="spacingAndGlyphs">
              them · the
            </textPath>
          </text>
        ))}
      </svg>
      <svg viewBox="0 0 100 100" focusable="false">
        <defs>
          <path id="gw-ring" d="M 10,50 a 40,40 0 1,1 80,0 a 40,40 0 1,1 -80,0" />
          <mask id="gw-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
            <rect width="100" height="100" fill="#fff" />
            <text x="2" y="70" fill="#000" style={{ font: 'italic 400 64px var(--f-serif)' }}>
              chair.
            </text>
          </mask>
        </defs>
        <text style={{ font: '800 14px var(--f-wide)' }}>
          <textPath href="#gw-ring" textLength={240} lengthAdjust="spacingAndGlyphs">
            you · them · the agent ·
          </textPath>
        </text>
        {/* the footer window: text inside an SVG mask */}
        <rect width="100" height="100" fill="#f9e2c3" mask="url(#gw-mask)" />
      </svg>
      {/* hero intro (rotated characters), redirect tear (skew), plate scale, large glyphs, shadows */}
      <span style={{ rotate: '7deg', font: '900 40px var(--f-cond)' }}>SAME</span>
      <span style={{ transform: 'skewX(-11deg)', font: '800 40px var(--f-cond)', textShadow: '-3px 0 #0078bf, 3px 0 #ff6c2f' }}>over</span>
      <span style={{ scale: '1.37', font: 'italic 400 40px var(--f-serif)' }}>Pull</span>
      <span style={{ font: 'italic 400 320px var(--f-serif)' }}>c</span>
      <span style={{ rotate: '-3deg', font: '700 30px var(--f-pixel)' }}>RUN</span>
    </div>
  );
}
