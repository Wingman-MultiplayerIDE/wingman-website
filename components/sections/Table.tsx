'use client';
// 09 SIX THINGS ON THE TABLE · the horizontal section (same GSAP mechanic: a sticky stage whose
// track is translated by scroll progress on the one clock). Six large plates, one per thing that
// is actually in a Wingman session. Each plate holds a real photograph, drawn on the HeroStage and
// animated in the site's own verb: the photo arrives as offset colour separations that snap into
// register as its plate reaches the middle of the screen, and keeps a faint breath at rest.
// Plates drift against the track at their own rates, so the row has depth. Copy: CLAUDE.md facts
// only (§3.2, §4 Layers 1–3). No product screenshots exist, so none are drawn.
import { useEffect, useRef, useState } from 'react';
import { HorizontalScrollGallery } from '@/components/ui/horizontal-scroll-gallery';
import { isMobile, prefersReducedMotion } from '@/lib/engine/clock';
import { useStageView } from '@/lib/engine/use-stage-view';
import { photoSrc, table as c } from '@/lib/content';

const fragment = /* glsl */ `
uniform sampler2D uTex; uniform vec2 uTexSize;
uniform float uMis; uniform vec2 uNudge;
void main() {
  vec2 uv = st();
  float boxA = uRect.z / uRect.w;
  // off register: three separations slide apart; in register: one clean photograph
  float m = uMis;
  float s = 1.0 + 0.08 * m;
  vec2 q = (uv - 0.5) / s + 0.5 - uNudge / uRect.zw;
  vec2 dr = vec2(-0.030, 0.012) * m, dg = vec2(0.022, -0.018) * m, db = vec2(0.008, 0.026) * m;
  float r = texture(uTex, coverUv(q + dr, boxA, uTexSize)).r;
  float g = texture(uTex, coverUv(q + dg, boxA, uTexSize)).g;
  float b = texture(uTex, coverUv(q + db, boxA, uTexSize)).b;
  vec3 col = vec3(r, g, b);
  // the separations print on paper: where they part, the paper shows through a little
  col = mix(col, vec3(0.976, 0.886, 0.765), 0.18 * m);
  col += (hash12(gl_FragCoord.xy + floor(uTime * 12.0)) - 0.5) * 0.03;
  fragColor = vec4(col, 1.0) * uAlpha;
}`;

type Thing = (typeof c.things)[number];

function Plate({ t, i }: { t: Thing; i: number }) {
  const bed = useRef<HTMLDivElement>(null);
  useStageView(bed, {
    id: `table-${i}`,
    fragment,
    textures: { uTex: photoSrc(t.photo, 1280) },
    uniforms: { uMis: { value: 1 } },
    frame: (u, { t: time, rect }) => {
      // distance of the plate's centre from the middle of the screen, 0 … 1
      const d = Math.min(1, Math.abs(rect.x + rect.w / 2 - window.innerWidth / 2) / (window.innerWidth * 0.55));
      const k = Math.max(0, Math.min(1, (d - 0.12) / 0.7));
      const register = k * k * (3 - 2 * k);
      u.uMis.value = register + 0.05 * (0.5 + 0.5 * Math.sin(time * 0.8 + i * 1.7)); // the breath
    },
  });
  return (
    <article className={`thing thing--${t.kind}`} style={{ '--drift': `${[-28, 22, -14, 30, -20, 16][i]}px` } as React.CSSProperties}>
      <div ref={bed} className="thing__bed">
        {/* the photograph itself: what shows without motion or WebGL; the stage draws over it */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="thing__img" src={photoSrc(t.photo, 640)} srcSet={`${photoSrc(t.photo, 640)} 640w, ${photoSrc(t.photo, 1280)} 1280w`} sizes="(max-width: 767px) 78vw, 30vw" alt={t.alt} width={640} height={800} loading="lazy" decoding="async" />
      </div>
      <p className="thing__no" aria-hidden="true">
        {String(i + 1).padStart(2, '0')}
      </p>
      <h3 className="thing__title">{t.title}</h3>
      <p className="thing__text">{t.text}</p>
    </article>
  );
}

export function Table() {
  const section = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<'pan' | 'row'>('pan');
  useEffect(() => {
    // the layout depends on the viewport and motion preference, known only on the client
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(isMobile() || prefersReducedMotion() ? 'row' : 'pan');
  }, []);
  // plates drift against the track at their own small rates (set as a CSS variable the plates read)
  const drift = (p: number) => section.current?.style.setProperty('--tp', p.toFixed(4));

  const intro = (
    <div className="s09__intro" data-depth="type">
      <h2 id="s09-title" className="s09__title">
        {c.title}
      </h2>
      <p className="s09__body">{c.body}</p>
      <span className="s09__seat" data-star aria-hidden="true" />
    </div>
  );
  const things = c.things.map((t, i) => <Plate key={`${mode}-${t.kind}`} t={t} i={i} />);

  return (
    <section ref={section} className={`s09 s09--${mode}`} data-sec data-palette="table" aria-labelledby="s09-title" style={{ '--tp': 0 } as React.CSSProperties}>
      {mode === 'pan' ? (
        <HorizontalScrollGallery scrollHeight="380vh" onProgress={drift} className="s09__pan">
          {intro}
          {things}
          <div className="s09__end" aria-hidden="true" />
        </HorizontalScrollGallery>
      ) : (
        <>
          {intro}
          <div className="s09__row" tabIndex={0} role="region" aria-label="Six things, scroll sideways">
            {things}
          </div>
        </>
      )}
    </section>
  );
}
