'use client';
// 04 REDIRECT · CRT/analog signal. A post pass on the static-TV photo: barrel distortion,
// scanlines, RGB split, amber/blue phosphor. A signal line crosses the screen with the star at its
// head; at the midpoint the signal tears at the star (the tear point) and carries on in a new
// direction, its place kept. The last stretch of the pin is the handoff: the signal line turns
// level and becomes the next section's horizon (GSAP Flip). Drawn on the HeroStage.
import { useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useSectionProgress } from '@/lib/engine/section';
import { useStageView } from '@/lib/engine/use-stage-view';
import { fitAtLanding } from '@/lib/engine/handoff';
import { photoSrc, redirect as c } from '@/lib/content';

const MAIN = 2; // viewports of scrubbed signal
const EXIT = 0.6; // viewports of handoff
const TURN = -7; // degrees: the new direction
const SIGNAL_Y = 0.46; // height of the signal line in the section

const fragment = /* glsl */ `
uniform sampler2D uA, uB; uniform vec2 uASize, uBSize;
uniform float uProg, uTearY; uniform vec2 uNudge;
vec2 barrel(vec2 uv, float k) { vec2 c = uv - 0.5; return 0.5 + c * (1.0 + k * dot(c, c)); }
vec3 sampleMix(vec2 uv, float m, float boxA) {
  return mix(texture(uA, coverUv(uv, boxA, uASize)).rgb, texture(uB, coverUv(uv, boxA, uBSize)).rgb, m);
}
void main() {
  float boxA = uRect.z / uRect.w;
  vec2 uv = barrel(st() - uNudge / uRect.zw, 0.22);
  float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  // the tear: a spike centred on the midpoint of the run, at the height of the signal line
  float tear = exp(-pow((uProg - 0.5) / 0.045, 2.0));
  // continuous roll that changes direction at the tear (no reset)
  float roll = uProg < 0.5 ? uProg : 1.0 - uProg;
  float y0 = uv.y;
  uv.y = fract(uv.y + roll * 0.9 + uTime * 0.004);
  float band = smoothstep(0.08, 0.0, abs(y0 - mix(fract(uTime * 0.37), uTearY, tear))) * (0.15 + tear);
  uv.x += band * 0.05 * sin(uTime * 40.0) + tear * 0.08 * sin(uv.y * 90.0 + uTime * 25.0);
  float m = smoothstep(0.47, 0.53, uProg);
  float split = 0.0025 + tear * 0.03;
  float r = luma(sampleMix(uv + vec2(split, 0.0), m, boxA));
  float g = luma(sampleMix(uv, m, boxA));
  float b = luma(sampleMix(uv - vec2(split, 0.0), m, boxA));
  vec3 ink = vec3(0.071, 0.067, 0.075);
  vec3 col = mix(ink, vec3(0.0, 0.47, 0.75), smoothstep(0.0, 0.42, g));
  col = mix(col, vec3(1.0, 0.424, 0.184), smoothstep(0.42, 0.95, g));
  col.r += (r - g) * 0.9; col.b += (b - g) * 0.9;
  col *= 0.8 + 0.2 * step(0.5, fract(gl_FragCoord.y / 3.0));
  col += (hash12(gl_FragCoord.xy * 0.5 + uTime * 60.0) - 0.5) * (0.06 + tear * 0.25);
  vec2 v = st() - 0.5; col *= 1.0 - dot(v, v) * 1.1;
  fragColor = vec4(mix(ink, col, inside), 1.0) * uAlpha;
}`;

export function Redirect() {
  const section = useRef<HTMLElement>(null);
  const lineB = useRef<HTMLElement>(null);
  const prog = useRef(0);
  const flip = useRef<gsap.core.Tween | null>(null);
  const landed = useRef(false);
  const [after, setAfter] = useState(false);

  useSectionProgress(section, {
    pin: true,
    end: `+=${(MAIN + EXIT) * 100}%`,
    still: 0.25,
    onRefresh: (st) => {
      const horizon = document.querySelector<HTMLElement>('[data-horizon]');
      flip.current?.kill();
      flip.current = null;
      if (!horizon || !lineB.current || !section.current) return;
      flip.current = fitAtLanding(lineB.current, horizon, section.current, st.end, { x: 0, y: 0, rotation: TURN, transformOrigin: '0% 50%' });
    },
    onUpdate: (raw, st) => {
      const el = section.current;
      if (!el) return;
      const p = st ? Math.min(1, (raw * (MAIN + EXIT)) / MAIN) : raw;
      const q = st ? gsap.utils.clamp(0, 1, (raw * (MAIN + EXIT) - MAIN) / EXIT) : 0;
      prog.current = p;
      setAfter((cur) => (cur === p > 0.5 ? cur : p > 0.5));
      el.style.setProperty('--p', p.toFixed(4));
      el.style.setProperty('--tear', Math.exp(-(((p - 0.5) / 0.05) ** 2)).toFixed(3));
      // the head of the signal: along the original direction, then along the new one
      const w = el.offsetWidth;
      const d = Math.max(0, p - 0.5) * w;
      const rad = (TURN * Math.PI) / 180;
      el.style.setProperty('--a', Math.min(1, p / 0.5).toFixed(4));
      el.style.setProperty('--b', Math.max(0, (p - 0.5) / 0.5).toFixed(4));
      el.style.setProperty('--hx', `${(Math.min(p, 0.5) * w + d * Math.cos(rad)).toFixed(1)}px`);
      el.style.setProperty('--hy', `${(d * Math.sin(rad)).toFixed(1)}px`);
      flip.current?.progress(q);
      const now = q >= 1;
      if (now !== landed.current) {
        landed.current = now;
        document.documentElement.classList.toggle('sig-landed', now); // the horizon takes over
      }
    },
  });
  useStageView(section, {
    id: 'redirect',
    full: true,
    fragment,
    textures: { uA: photoSrc('crt-static', 1280), uB: photoSrc('light-trails', 1280) },
    uniforms: { uProg: { value: 0 }, uTearY: { value: SIGNAL_Y } },
    frame: (u) => {
      u.uProg.value = prog.current;
    },
  });

  return (
    <div className="pin-wrap" data-palette="redirect">
      <section ref={section} className="s04" data-sec aria-labelledby="s04-title" style={{ '--sy': `${SIGNAL_Y * 100}%` } as React.CSSProperties}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="s04__still" src="/stills/s04-crt.webp" alt="" width={1440} height={900} loading="lazy" decoding="async" />
        <div className="s04__signal" data-depth="marks" aria-hidden="true">
          <i className="s04__sig s04__sig--a" />
          <i ref={lineB} className="s04__sig s04__sig--b">
            <i />
          </i>
          <span className="s04__seat" data-star />
        </div>
        <div className="s04__copy">
          <h2 id="s04-title" className="s04__title" data-depth="type">
            <span className="s04__line">Change course</span>{' '}
            <span className="s04__line s04__line--tear">without starting over.</span>
          </h2>
          <p className="s04__body" data-depth="sub">
            {c.body}
          </p>
          <p className="s04__meter" data-depth="sub" aria-hidden="true">
            <span>run</span>
            <span className="s04__track">
              <i />
            </span>
            <span className="s04__dir">{after ? 'new direction · place kept' : 'original direction'}</span>
          </p>
        </div>
      </section>
    </div>
  );
}
