'use client';
// 08 BROWSER · ASCII. A browser tab whose page is drawn in ASCII with ASCII Magic's runtime
// (MIT): `ramp()` sorts its "dense" glyph set by measured ink, `renderTo()` paints the frame on
// a 2D canvas (no WebGL). The tab first shows photo 12 (CRT TVs on a rug) as ASCII; as you
// scroll, cells flip to the Orbit logo in a centre-out stagger choreographed by anime.js
// (seeked by ScrollTrigger progress, ticked by the GSAP clock), cells mid-flip scramble in
// Vermilion, and the real logo prints over its ASCII twin at the end.
import { useEffect, useRef, useState } from 'react';
import { animate, stagger } from 'animejs';
import { useSectionProgress } from '@/lib/engine/section';
import { isMobile, prefersReducedMotion } from '@/lib/engine/clock';
import { prewarm } from '@/lib/engine/prewarm';
import { browser as c, photoSrc } from '@/lib/content';
import { Logo } from '@/components/Logo';
import { LOGO_BODY, LOGO_H, LOGO_STAR, LOGO_VIEWBOX, LOGO_W } from '@/lib/logo';

// the vector logo as an image the ASCII sampler can read (white on transparent)
const LOGO_SRC = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LOGO_VIEWBOX}" width="1440" height="${Math.round((1440 * LOGO_H) / LOGO_W)}"><path fill="#fff" fill-rule="evenodd" d="${LOGO_BODY}"/><path fill="#fff" d="${LOGO_STAR}"/></svg>`,
)}`;

const CELL_W = 0.602;
const PAL = { a: '#F6E3D5', v: '#BF4735' }; // Bone glyphs, Vermilion mid-flip, on an Ink page

function loadImg(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}

/** Sample an image into cols×rows densities (0..1 ink), cover or contain fit for a w:h box. */
function sample(img: HTMLImageElement, cols: number, rows: number, boxAspect: number, mode: 'photo' | 'logo') {
  const cv = document.createElement('canvas');
  cv.width = cols;
  cv.height = rows;
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  const ia = img.naturalWidth / img.naturalHeight;
  if (mode === 'photo') {
    // cover
    let sw = img.naturalWidth, sh = img.naturalHeight;
    if (ia > boxAspect) sw = sh * boxAspect;
    else sh = sw / boxAspect;
    ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, cols, rows);
  } else {
    // contain with margin, logo centred
    const m = 0.1, bw = cols * (1 - 2 * m);
    const bh = (bw / ia) * (boxAspect / (cols / rows));
    ctx.drawImage(img, cols * m, (rows - bh) / 2, bw, bh);
  }
  const d = ctx.getImageData(0, 0, cols, rows).data;
  const out = new Float32Array(cols * rows);
  let lo = 1, hi = 0;
  for (let i = 0; i < out.length; i++) {
    const l = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255;
    const a = d[i * 4 + 3] / 255;
    const v = mode === 'photo' ? l : l * a; // light glyphs on an Ink page: bright = more glyph
    out[i] = v;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  for (let i = 0; i < out.length; i++) out[i] = Math.pow((out[i] - lo) / Math.max(0.05, hi - lo), mode === 'logo' ? 0.8 : 1.15);
  return out;
}

export function Browser() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const draw = useRef<(p: number) => void>(() => {});
  const lastP = useRef(0);
  const [logoOn, setLogoOn] = useState(0);
  const [ready, setReady] = useState(false);

  useSectionProgress(section, {
    start: 'top 65%',
    end: 'bottom 70%',
    still: 1,
    onUpdate: (p) => {
      lastP.current = p;
      draw.current(p);
      setLogoOn(Math.max(0, Math.min(1, (p - 0.86) / 0.12)));
    },
  });

  useEffect(() => {
    const el = box.current!;
    let disposed = false;
    let built = false;
    const build = async () => {
      if (built) return;
      built = true;
      const mobile = isMobile();
      const COLS = mobile ? 52 : 104;
      const rect = el.getBoundingClientRect();
      const W = Math.max(280, Math.round(rect.width)), H = Math.max(200, Math.round(rect.height));
      const cw = W / COLS, ch = cw / CELL_W;
      const ROWS = Math.max(10, Math.floor(H / ch));
      const aspect = (COLS * cw) / (ROWS * ch);
      // ASCII Magic runtime (ascii-magic-art, MIT, © ASCII Magic), loaded only when the tab nears view
      const [photo, logo, { LOOKS, ramp }, { renderTo }] = await Promise.all([
        loadImg(photoSrc('crt-floral', 640)),
        loadImg(LOGO_SRC),
        import('ascii-magic-art/runtime/glyphs.js'),
        import('ascii-magic-art/runtime/canvas.js'),
      ]);
      if (disposed) return;
      const A = sample(photo, COLS, ROWS, aspect, 'photo');
      const B = sample(logo, COLS, ROWS, aspect, 'logo');
      const R: string[] = ramp(LOOKS.dense.chars as string);
      const n = R.length - 1;
      const glyph = (v: number) => (v < 0.04 ? ' ' : R[1 + Math.min(n - 1, Math.floor(v * n))]);
      const ga = Array.from(A, glyph);
      const gb = Array.from(B, glyph);
      // anime.js choreography: one value per cell, staggered from the centre of the grid.
      const cells = Array.from({ length: COLS * ROWS }, () => ({ t: 0 }));
      const anim = animate(cells, {
        t: [0, 1],
        duration: 500,
        ease: 'inOutQuad',
        delay: stagger(6, { grid: [COLS, ROWS], from: 'center' }),
        autoplay: false,
      });
      const total = anim.duration;
      const scramble = ' .:-=+*#%@';
      const cv = canvas.current!;
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      draw.current = (p: number) => {
        anim.seek(Math.min(1, p / 0.86) * total);
        let text = '', color = '';
        for (let r = 0; r < ROWS; r++) {
          for (let k = 0; k < COLS; k++) {
            const i = r * COLS + k, t = cells[i].t;
            if (t < 0.38) { text += ga[i]; color += 'a'; }
            else if (t > 0.62) { text += gb[i]; color += 'a'; }
            else { text += scramble[(i * 7 + Math.floor(t * 23)) % scramble.length]; color += 'v'; }
          }
          if (r < ROWS - 1) { text += '\n'; color += '\n'; }
        }
        renderTo(cv, { text, color, palette: PAL }, PAL, {
          width: Math.round(W * dpr), height: Math.round(H * dpr), bg: '#121113', ink: '#F6E3D5', fit: 'contain', margin: 0, look: { lift: false },
        });
      };
      draw.current(prefersReducedMotion() ? 1 : lastP.current);
      setReady(true);
    };
    // The sampling (CPU image processing) and both decodes run in the prewarm queue: idle time,
    // well before the tab enters. Reduced motion has no queue: build straight away.
    const off = prefersReducedMotion() ? (void build(), () => {}) : prewarm('browser: ASCII sampling', section.current!, build);
    return () => {
      disposed = true;
      off();
      draw.current = () => {};
    };
  }, []);

  return (
    <section ref={section} className="s08" data-sec data-palette="browser" aria-labelledby="s08-title">
      <div className="s08__copy">
        <h2 id="s08-title" className="s08__title" data-depth="type">
          Opens in a tab. <span>That’s the install.</span>
        </h2>
        <p className="s08__body" data-depth="sub">{c.body}</p>
      </div>
      <div className="s08__window" data-depth="media" aria-hidden="true">
        <div className="s08__chrome">
          <span className="s08__lights">
            <i />
            <i />
            <i />
          </span>
          <span className="s08__tab">
            <span className="s08__fav" data-star /> Wingman
          </span>
          <span className="s08__addr">
            <span className="s08__caret" />
          </span>
        </div>
        <div className="s08__page" ref={box}>
          <canvas ref={canvas} className={`s08__ascii ${ready ? 'is-ready' : ''}`} style={ready ? { opacity: 1 - logoOn * 0.7 } : undefined} />
          <div className="s08__logo" style={{ opacity: logoOn }}>
            <Logo />
          </div>
        </div>
      </div>
    </section>
  );
}
