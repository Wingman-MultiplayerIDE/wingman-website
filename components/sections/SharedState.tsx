'use client';
// 03 SHARED LIVE STATE · topographic. The ridge photograph is shown as a photograph; its luminance
// is also a heightfield, and contour lines flow over it, ringing out from the star (the contour
// centre). Pinned and scrubbed: one progress value drives the contour flow AND the four panels,
// so they always advance together. Drawn on the HeroStage (no context of its own).
import { useRef, useState } from 'react';
import { useSectionProgress } from '@/lib/engine/section';
import { useStageView } from '@/lib/engine/use-stage-view';
import { star } from '@/lib/engine/star';
import { photoSrc, sharedState as c } from '@/lib/content';

const fragment = /* glsl */ `
uniform sampler2D uTex; uniform vec2 uTexSize;
uniform float uProg; uniform vec2 uCentre, uNudge;
void main() {
  vec2 uv = st();
  float boxA = uRect.z / uRect.w;
  vec2 q = uv - uNudge / uRect.zw;
  vec2 tuv = coverUv(q, boxA, uTexSize);
  vec3 photo = texture(uTex, tuv).rgb;
  // a heavy mip level = a smooth heightfield from the photo's luminance
  float h = luma(textureLod(uTex, tuv, 6.0).rgb);
  h += 0.035 * sin(q.x * 6.0 + uTime * 0.25) * cos(q.y * 5.0 - uTime * 0.2);
  // the lines ring out from the star
  float ring = length((q - uCentre) * vec2(boxA, 1.0));
  float n = h * 25.6 + ring * 7.0 - uProg * 6.0 - uTime * 0.05;
  float f = fract(n);
  float d = min(f, 1.0 - f);
  float line = 1.0 - smoothstep(0.0, fwidth(n) * 1.25, d);
  float major = step(3.5, mod(floor(n + 0.5), 4.0));
  vec3 graphite = vec3(0.192, 0.184, 0.176);
  vec3 bone = vec3(0.965, 0.89, 0.835);
  vec3 apricot = vec3(0.89, 0.541, 0.373);
  // the photograph, toned into the section's inks: graphite shadows, apricot mids, bone highlights
  float l = smoothstep(0.08, 0.85, luma(photo));
  vec3 toned = l < 0.55 ? mix(graphite * 0.82, apricot * 0.78, l / 0.55) : mix(apricot * 0.78, bone * 0.86, (l - 0.55) / 0.45);
  vec3 bg = mix(graphite, toned, 0.72);
  bg = mix(bg, graphite, 0.62 * smoothstep(0.85, 0.05, uv.x + uv.y * 0.55));
  bg = mix(bg, graphite, 0.35 * smoothstep(0.45, 1.0, uv.y));
  vec3 col = mix(bg, mix(bone * 0.92, apricot, major), line * mix(0.5, 0.95, major));
  col += (hash12(gl_FragCoord.xy + floor(uTime * 12.0)) - 0.5) * 0.02;
  fragColor = vec4(col, 1.0) * uAlpha;
}`;

export function SharedState() {
  const section = useRef<HTMLElement>(null);
  const prog = useRef(0);
  const [beat, setBeat] = useState(0); // 0..3
  useSectionProgress(section, {
    pin: true,
    end: '+=200%',
    still: 1,
    onUpdate: (p) => {
      prog.current = p;
      const b = Math.min(3, Math.floor(p * 4.0001));
      setBeat((cur) => (cur === b ? cur : b));
      section.current?.style.setProperty('--p', p.toFixed(4));
    },
  });
  useStageView(section, {
    id: 'state',
    full: true,
    fragment,
    textures: { uTex: photoSrc('ridge', 1280) },
    uniforms: { uProg: { value: 0 }, uCentre: { value: [0.62, 0.4] } },
    frame: (u, { rect }) => {
      u.uProg.value = prog.current;
      u.uCentre.value = [(star.x - rect.x) / rect.w, (star.y - rect.y) / rect.h];
    },
  });

  return (
    <div className="pin-wrap" data-palette="state">
      <section ref={section} className="s03" data-sec aria-labelledby="s03-title">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="s03__still" src="/stills/s03-contours.webp" alt="" width={1440} height={900} loading="lazy" decoding="async" />
        <span className="s03__star" data-star aria-hidden="true" />
        <div className="s03__inner">
          <div className="s03__copy" data-depth="type">
            <h2 id="s03-title" className="s03__title">
              {c.title}
            </h2>
            <p className="s03__body">{c.body}</p>
          </div>
          <div className="s03__panels" data-depth="marks" role="group" aria-label={`${c.note}: plan, diff, terminal and preview advancing together`}>
            <p className="s03__note">{c.note}</p>
            <article className="pane pane--plan">
              <h3 className="pane__h">plan</h3>
              <ol className="pane__list">
                {c.plan.map((s, i) => (
                  <li key={s} className={i < beat ? 'is-done' : i === beat ? 'is-now' : ''}>
                    <span aria-hidden="true">{i < beat ? '■' : i === beat ? '▸' : '□'}</span> {s}
                  </li>
                ))}
              </ol>
            </article>
            <article className="pane pane--diff">
              <h3 className="pane__h">
                diff <span className="pane__file">src/lib/date.ts</span>
              </h3>
              <pre className="pane__code">
                {c.diff.slice(0, Math.max(1, beat + 1)).map((l) => (
                  <span key={l.s} className={l.t === '+' ? 'add' : l.t === '-' ? 'del' : ''}>
                    {l.t} {l.s}
                    {'\n'}
                  </span>
                ))}
              </pre>
            </article>
            <article className="pane pane--term">
              <h3 className="pane__h">terminal</h3>
              <pre className="pane__code">{c.terminal.slice(0, beat + 1).join('\n')}</pre>
            </article>
            <article className="pane pane--prev">
              <h3 className="pane__h">preview</h3>
              <p className={`pane__status ${c.preview[beat] === 'ready' ? 'is-ready' : ''}`}>
                <span aria-hidden="true" className="pane__dot" /> {c.preview[beat]}
              </p>
              <div className="pane__bar" aria-hidden="true">
                <i style={{ transform: `scaleX(calc(var(--p, 0)))` }} />
              </div>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}
