'use client';
// 05 HANDOFF · infrared / channel swap. The infrared pines go through a channel-swap shader into
// person A's inks; a horizon crosses the frame (it arrives from the redirect's signal line) and
// above it the mapping is person B's: the reading hands over without a cut.
// Pinned and scrubbed; the star rides the horizon. Drawn on the HeroStage.
import { useRef, useState } from 'react';
import { useSectionProgress } from '@/lib/engine/section';
import { useStageView } from '@/lib/engine/use-stage-view';
import { handoff as c, photoSrc } from '@/lib/content';

const fragment = /* glsl */ `
uniform sampler2D uTex; uniform vec2 uTexSize;
uniform float uProg; uniform vec2 uNudge;
vec3 tone(vec3 base, float l) {
  vec3 dark = vec3(0.071, 0.067, 0.075), light = vec3(0.976, 0.886, 0.765);
  return l < 0.45 ? mix(dark, base, l / 0.45) : mix(base, light, (l - 0.45) / 0.55 * 0.85);
}
void main() {
  vec2 uv = st();
  float boxA = uRect.z / uRect.w;
  vec2 q = (uv - 0.5) / 1.06 + 0.5 - uNudge / uRect.zw;
  q += 0.002 * vec2(sin(q.y * 30.0 + uTime * 0.6), cos(q.x * 26.0 + uTime * 0.5));
  vec3 c = texture(uTex, coverUv(q, boxA, uTexSize)).rgb;
  // the channel swap: foliage is told from shadow by (red − blue) and mapped to each person's inks.
  // A: oxblood crowns on teal shadow. B: apricot crowns on cobalt shadow.
  float l = clamp((luma(c) - 0.08) / 0.6, 0.0, 1.0);
  float fol = clamp((c.r - c.b + 0.05) / 0.3, 0.0, 1.0);
  vec3 a = tone(mix(vec3(0.0, 0.514, 0.541), vec3(0.49, 0.188, 0.184), fol), l);
  vec3 b = tone(mix(vec3(0.188, 0.231, 0.573), vec3(0.89, 0.541, 0.373), fol), l);
  float horizon = uProg + 0.003 * sin(uv.x * 14.0 + uTime * 0.8);
  float k = smoothstep(horizon - 0.004, horizon + 0.004, uv.y);
  vec3 col = mix(b, a, k);
  col += (hash12(gl_FragCoord.xy + floor(uTime * 10.0)) - 0.5) * 0.03;
  fragColor = vec4(col, 1.0) * uAlpha;
}`;

const EVENTS_A = 412; // illustrative
export function Handoff() {
  const section = useRef<HTMLElement>(null);
  const figure = useRef<HTMLElement>(null);
  const prog = useRef(0);
  const [p, setP] = useState(0);
  useSectionProgress(section, {
    pin: true,
    start: 'center center',
    end: '+=100%',
    still: 0,
    onUpdate: (v) => {
      prog.current = v;
      section.current?.style.setProperty('--front', v.toFixed(4));
      setP(Math.round(v * 100) / 100);
    },
  });
  useStageView(figure, {
    id: 'handoff',
    fragment,
    textures: { uTex: photoSrc('infrared-pines', 1280) },
    uniforms: { uProg: { value: 0 } },
    frame: (u) => {
      u.uProg.value = prog.current;
    },
  });
  const holder = p < 0.5 ? 'A' : 'B';
  const events = EVENTS_A + Math.max(0, Math.round((p - 0.5) * 2 * 37));

  return (
    <div className="pin-wrap" data-palette="handoff">
      <section ref={section} className="s05" data-sec aria-labelledby="s05-title" style={{ '--front': 0 } as React.CSSProperties}>
        <figure ref={figure} className="s05__print">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="s05__still"
            src="/stills/s05-infrared-a.webp"
            alt="Infrared photograph of a pine forest from above: crimson crowns over blue-violet shadow."
            width={900}
            height={1125}
            loading="lazy"
            decoding="async"
          />
          <i className="s05__horizon" data-horizon aria-hidden="true">
            <span className="s05__seat" data-star />
          </i>
          <figcaption className="s05__legend" data-depth="marks" aria-hidden="true">
            <span className={`s05__who ${holder === 'A' ? 'is-on' : ''}`}>person A</span>
            <span className={`s05__who ${holder === 'B' ? 'is-on' : ''}`}>person B</span>
          </figcaption>
        </figure>
        <div className="s05__copy">
          <h2 id="s05-title" className="s05__title" data-depth="type">
            Leave mid-thought. <em>Someone else finishes the sentence.</em>
          </h2>
          <div data-depth="sub">
            <p className="s05__body">{c.body}</p>
            <dl className="s05__ledger" aria-label={`${c.note}`}>
              <div>
                <dt>session history</dt>
                <dd>{String(events).padStart(4, '0')} events</dd>
              </div>
              <div>
                <dt>held by</dt>
                <dd>person {holder}</dd>
              </div>
              <div>
                <dt>context</dt>
                <dd>{p < 0.5 ? 'live' : 'carried over, complete'}</dd>
              </div>
            </dl>
            <p className="s05__note">{c.note}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
