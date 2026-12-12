'use client';
// /soon · the launch page, cinematic and nearly wordless: one landscape photograph (printed, like
// the hero: a fine dither on the HeroStage) with a slow scroll- and pointer-driven push-in, light
// grain, the star, the headline set huge, one line of sub-copy, the email form stub, then the
// pre-register perks, and the sign-up form, which posts to /api/early-access (docs/early-access.md).
// The countdown shows only when NEXT_PUBLIC_LAUNCH_DATE is set: a date is never invented here.
import { useEffect, useId, useRef, useState } from 'react';
import { bootEngine } from '@/lib/engine/boot';
import { prefersReducedMotion } from '@/lib/engine/clock';
import { useStageView } from '@/lib/engine/use-stage-view';
import { photoSrc, soon as c } from '@/lib/content';

const fragment = /* glsl */ `
uniform sampler2D uTex, tNoise; uniform vec2 uTexSize;
uniform float uPush, uCell, uLod; uniform vec2 uNudge;
void main() {
  vec2 size = uRect.zw;
  float boxA = size.x / size.y;
  vec2 frag = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 cell = floor(frag / uCell);
  vec2 pc = ((cell + 0.5) * uCell - uRect.xy) / size;
  // the push-in: slow, driven by scroll and nudged by the pointer
  float s = 1.04 + 0.14 * uPush;
  vec2 q = (pc - 0.5) / s + 0.5 - uNudge * 2.0 / size;
  vec3 c = textureLod(uTex, coverUv(q, boxA, uTexSize), uLod).rgb;
  float t = (texelFetch(tNoise, ivec2(mod(cell, 64.0)), 0).r * 255.0 + 0.5) / 256.0;
  float l = pow(clamp((luma(c) - 0.5) * 1.15 + 0.5, 0.0, 1.0), 1.6);
  vec3 ink = vec3(0.071, 0.067, 0.075);
  vec3 paper = vec3(0.89, 0.541, 0.373);
  vec3 col = mix(ink, paper, step(t, l));
  vec2 uv = st();
  col = mix(col, ink, 0.8 * smoothstep(0.3, 1.0, uv.y) + 0.45 * smoothstep(0.18, 0.0, uv.y));
  col += (hash12(gl_FragCoord.xy + floor(uTime * 12.0)) - 0.5) * 0.035;   // light grain
  fragColor = vec4(col, 1.0) * uAlpha;
}`;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TEAM_SIZES = ['Just me', '2–5', '6–20', '21+'] as const;
type State = 'idle' | 'sending' | 'done' | 'already' | keyof typeof c.errors;

function Countdown({ to }: { to: number }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    // the clock exists only on the client (no server-rendered time that could mismatch)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  if (now === null) return null;
  const left = Math.max(0, to - now);
  const parts: [number, string][] = [
    [Math.floor(left / 864e5), 'days'],
    [Math.floor(left / 36e5) % 24, 'hours'],
    [Math.floor(left / 6e4) % 60, 'min'],
    [Math.floor(left / 1e3) % 60, 'sec'],
  ];
  return (
    <p className="soon__count" role="timer" aria-label="Time until launch" data-depth="marks">
      {parts.map(([v, l]) => (
        <span key={l}>
          <b>{String(v).padStart(2, '0')}</b> {l}
        </span>
      ))}
    </p>
  );
}

export function Soon({ launchDate }: { launchDate: string | null }) {
  const id = useId();
  const section = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const thanks = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State>('idle');
  const busy = state === 'sending';
  // the confirmation replaces the (taller) form: bring it into view and give it focus
  useEffect(() => {
    if (state !== 'done' && state !== 'already') return;
    thanks.current?.focus({ preventScroll: true });
    thanks.current?.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [state]);
  const error = state in c.errors ? c.errors[state as keyof typeof c.errors] : '';
  const to = launchDate ? Date.parse(launchDate) : NaN;

  useEffect(() => bootEngine(), []);
  useStageView(section, {
    id: 'soon',
    full: true,
    fragment,
    textures: { uTex: photoSrc('ridge', 1280), tNoise: '/brand/blue-noise-64.png' },
    uniforms: { uPush: { value: 0 }, uCell: { value: 2 }, uLod: { value: 1 } },
    frame: (u, { sec, t }) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // scroll pushes in; a slow breath keeps it alive at rest
      u.uPush.value = Math.min(1, Math.max(0, (sec.p - 0.33) * 3)) + 0.06 * Math.sin(t * 0.25);
      u.uCell.value = Math.max(2, Math.round(2 * dpr));
      u.uLod.value = 1.2;
    },
  });

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    const email = String(form.get('email') ?? '').trim();
    if (!EMAIL.test(email)) {
      setState('invalid_email');
      input.current?.focus();
      return;
    }
    setState('sending');
    try {
      const res = await fetch('/api/early-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, team: form.get('team'), first: form.get('first'), website: form.get('website'), source: 'soon' }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; already?: boolean; code?: string };
      if (data.ok) setState(data.already ? 'already' : 'done');
      else setState(data.code === 'invalid_email' || data.code === 'rate_limited' ? data.code : 'failed');
    } catch {
      setState('failed');
    }
  };

  return (
    <section ref={section} className="soon" data-sec data-palette="soon" aria-labelledby="soon-title">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="soon__still" src={photoSrc('ridge', 1280)} alt="" width={1280} height={469} decoding="async" />
      <span className="soon__star" data-star aria-hidden="true" />
      <div className="soon__inner">
        {Number.isFinite(to) && <Countdown to={to} />}
        <h1 id="soon-title" className="soon__title" data-depth="type">
          <span>The room</span> <span>opens soon.</span>
        </h1>
        <div className="soon__side" data-depth="sub">
          {state === 'done' || state === 'already' ? (
            <div ref={thanks} className="soon__thanks" role="status" tabIndex={-1}>
              <p className="soon__thanks-h">{state === 'done' ? c.thanks : c.already}</p>
              <p>{state === 'done' ? c.thanksBody : c.alreadyBody}</p>
            </div>
          ) : (
            <>
              <p className="soon__body">{c.body}</p>
              <div className="soon__perks">
                <p className="soon__perks-h">{c.perksTitle}</p>
                <ul>
                  {c.perks.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
              <form className="soon__form" noValidate onSubmit={onSubmit} aria-describedby={error ? `${id}-err` : `${id}-consent`}>
                <label htmlFor={`${id}-email`} className="soon__label">
                  {c.emailLabel}
                </label>
                <input
                  ref={input}
                  id={`${id}-email`}
                  className="soon__input"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="name@company.com"
                  required
                  aria-invalid={state === 'invalid_email'}
                  onInput={() => error && setState('idle')}
                />
                <div className="soon__pair">
                  <div>
                    <label htmlFor={`${id}-team`} className="soon__label">
                      {c.teamLabel}
                    </label>
                    <select id={`${id}-team`} name="team" className="soon__input" defaultValue="">
                      <option value="">{c.teamAny}</option>
                      {TEAM_SIZES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor={`${id}-first`} className="soon__label">
                      {c.firstLabel}
                    </label>
                    <input id={`${id}-first`} name="first" className="soon__input" type="text" maxLength={280} placeholder={c.firstPlaceholder} />
                  </div>
                </div>
                {/* for bots only: people never see or fill this field */}
                <div className="soon__hp" aria-hidden="true">
                  <label htmlFor={`${id}-website`}>Website</label>
                  <input id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
                </div>
                <button type="submit" className="btn soon__submit" disabled={busy} aria-busy={busy}>
                  <span className="btn__plate" aria-hidden="true" />
                  <span className="btn__label">{busy ? c.sending : c.submit}</span>
                </button>
                <p id={`${id}-err`} className="soon__error" aria-live="polite">
                  {error}
                </p>
                <p id={`${id}-consent`} className="soon__consent">
                  {c.consent}
                </p>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
