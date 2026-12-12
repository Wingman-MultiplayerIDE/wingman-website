'use client';
// /soon · the launch page, cinematic and nearly wordless: one landscape photograph (printed, like
// the hero: a fine dither on the HeroStage) with a slow scroll- and pointer-driven push-in, light
// grain, the star, the headline set huge, one line of sub-copy, the pre-register perks, and the
// waitlist form. The form posts to /api/waitlist (DESIGN.md, Waitlist); with JavaScript off it posts
// natively and the server answers with a 303 to /soon/<state>, which draws this page in that state.
// The countdown shows only when NEXT_PUBLIC_LAUNCH_DATE is set: a date is never invented here.
import { useEffect, useId, useRef, useState } from 'react';
import { MIN_FILL_MS, TEAM_SIZES, waitlistFields, type WaitlistField, type WaitlistResponse } from '@/lib/waitlist/schema';
import { Turnstile, type TurnstileHandle } from '@/components/Turnstile';
import { bootEngine } from '@/lib/engine/boot';
import { prefersReducedMotion } from '@/lib/engine/clock';
import { useStageView } from '@/lib/engine/use-stage-view';
import { photoSrc, site, soon as c } from '@/lib/content';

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

/** What the form is showing. `invalid` always comes with the field it is about. */
export type SoonPhase = 'idle' | 'sending' | 'joined' | 'already' | 'invalid' | 'slow_down' | 'error';
const FIELDS: WaitlistField[] = ['email', 'team_size', 'build_first'];
const isField = (f: unknown): f is WaitlistField => FIELDS.includes(f as WaitlistField);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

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

export function Soon({
  launchDate,
  turnstileSiteKey = null,
  initial = 'idle',
  initialField = null,
}: {
  launchDate: string | null;
  /** NEXT_PUBLIC_TURNSTILE_SITE_KEY; null = no bot check widget */
  turnstileSiteKey?: string | null;
  /** /soon/<state> pages (the no-JavaScript answers) draw the page in that state */
  initial?: SoonPhase;
  initialField?: WaitlistField | null;
}) {
  const id = useId();
  const section = useRef<HTMLElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const teamRef = useRef<HTMLSelectElement>(null);
  const firstRef = useRef<HTMLInputElement>(null);
  const thanks = useRef<HTMLDivElement>(null);
  const message = useRef<HTMLParagraphElement>(null);
  const turnstile = useRef<TurnstileHandle>(null);
  const sending = useRef(false); // blocks a second submit before React has re-rendered
  const [phase, setPhase] = useState<SoonPhase>(initial);
  const [field, setField] = useState<WaitlistField | null>(initial === 'invalid' ? (initialField ?? 'email') : null);
  // when the form appeared: set on the client only, so the server-rendered HTML stays the same
  const [startedAt, setStartedAt] = useState<number | null>(null);
  // focus moves (and the thank-you fades in) only after the visitor submitted here
  const [acted, setActed] = useState(false);
  const busy = phase === 'sending';
  const done = phase === 'joined' || phase === 'already';

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStartedAt(Date.now());
  }, []);

  // after a submit, focus goes where the answer is: the thank-you, the field to fix, or the message
  useEffect(() => {
    if (!acted) return;
    const smooth = prefersReducedMotion() ? 'auto' : 'smooth';
    if (done) {
      thanks.current?.focus({ preventScroll: true });
      thanks.current?.scrollIntoView({ block: 'center', behavior: smooth });
    } else if (phase === 'invalid' && field) {
      ({ email: emailRef, team_size: teamRef, build_first: firstRef })[field].current?.focus();
    } else if (phase === 'slow_down' || phase === 'error') {
      message.current?.focus({ preventScroll: true });
      message.current?.scrollIntoView({ block: 'nearest', behavior: smooth });
    }
  }, [phase, field, done, acted]);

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

  const show = (next: SoonPhase, f: WaitlistField | null = null) => {
    setActed(true);
    setField(f);
    setPhase(next);
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sending.current) return;
    const form = new FormData(e.currentTarget);
    const raw = { email: form.get('email'), team_size: form.get('team_size'), build_first: form.get('build_first') };
    const parsed = waitlistFields.safeParse(raw);
    if (!parsed.success) {
      const f = parsed.error.issues[0]?.path[0];
      show('invalid', isField(f) ? f : 'email');
      return;
    }
    sending.current = true;
    show('sending');
    let next: SoonPhase = 'error';
    let nextField: WaitlistField | null = null;
    try {
      // a person who fills the form in under MIN_FILL_MS (autofill + Enter) is held back, not dropped
      const started = startedAt ?? Date.now();
      const wait = started + MIN_FILL_MS - Date.now();
      if (wait > 0) await sleep(wait + 50);
      const token = turnstileSiteKey ? await turnstile.current?.token() : null;
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          ...parsed.data,
          website: form.get('website') ?? '',
          form_started_at: started,
          form_submitted_at: Date.now(),
          ...(token ? { turnstile_token: token } : {}),
        }),
      });
      // a 429 can come from the host's firewall too, with a body that is not ours
      const data = (await res.json().catch(() => null)) as WaitlistResponse | null;
      if (res.status === 429) next = 'slow_down';
      else if (res.ok && (data?.status === 'joined' || data?.status === 'already')) next = data.status;
      else if (data?.status === 'invalid' && isField(data.field)) {
        next = 'invalid';
        nextField = data.field;
      }
    } catch {
      next = 'error';
    }
    sending.current = false;
    // a Turnstile token works once: get a fresh one for the next try
    if (next !== 'joined' && next !== 'already') turnstile.current?.reset();
    show(next, nextField);
  };

  // typing again clears what the last answer said, never what was typed
  const onInput = () => {
    if (phase === 'invalid' || phase === 'slow_down' || phase === 'error') show('idle');
  };

  const errId = (f: WaitlistField) => `${id}-${f}-err`;
  const fieldError = (f: WaitlistField) => (phase === 'invalid' && field === f ? c.fieldErrors[f] : '');
  const invalid = (f: WaitlistField) => phase === 'invalid' && field === f;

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
          {done ? (
            <div ref={thanks} className={`soon__thanks${acted ? ' soon__thanks--in' : ''}`} role="status" tabIndex={-1}>
              <p className="soon__thanks-h">{c.thanks}</p>
              {phase === 'already' && <p className="soon__thanks-note">{c.already}</p>}
              <p>{c.thanksBody}</p>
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
              <form
                className="soon__form"
                method="post"
                action="/api/waitlist"
                noValidate
                onSubmit={onSubmit}
                onInput={onInput}
                aria-describedby={`${id}-consent`}
              >
                <label htmlFor={`${id}-email`} className="soon__label">
                  {c.emailLabel}
                </label>
                <input
                  ref={emailRef}
                  id={`${id}-email`}
                  className="soon__input"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="name@company.com"
                  maxLength={254}
                  required
                  aria-invalid={invalid('email')}
                  aria-describedby={errId('email')}
                />
                <p id={errId('email')} className="soon__field-err" aria-live="polite">
                  {fieldError('email')}
                </p>
                <div className="soon__pair">
                  <div>
                    <label htmlFor={`${id}-team`} className="soon__label">
                      {c.teamLabel}
                    </label>
                    <select
                      ref={teamRef}
                      id={`${id}-team`}
                      name="team_size"
                      className="soon__input"
                      defaultValue=""
                      aria-invalid={invalid('team_size')}
                      aria-describedby={errId('team_size')}
                    >
                      <option value="">{c.teamAny}</option>
                      {TEAM_SIZES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                    <p id={errId('team_size')} className="soon__field-err" aria-live="polite">
                      {fieldError('team_size')}
                    </p>
                  </div>
                  <div>
                    <label htmlFor={`${id}-first`} className="soon__label">
                      {c.firstLabel}
                    </label>
                    <input
                      ref={firstRef}
                      id={`${id}-first`}
                      name="build_first"
                      className="soon__input"
                      type="text"
                      maxLength={500}
                      placeholder={c.firstPlaceholder}
                      aria-invalid={invalid('build_first')}
                      aria-describedby={errId('build_first')}
                    />
                    <p id={errId('build_first')} className="soon__field-err" aria-live="polite">
                      {fieldError('build_first')}
                    </p>
                  </div>
                </div>
                {/* for bots only: off-screen, out of the tab order and hidden from assistive tech */}
                <div className="soon__hp" aria-hidden="true">
                  <label htmlFor={`${id}-website`}>Website</label>
                  <input id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
                </div>
                <input type="hidden" name="form_started_at" value={startedAt ?? ''} readOnly />
                {turnstileSiteKey && <Turnstile ref={turnstile} siteKey={turnstileSiteKey} />}
                <button type="submit" className="btn soon__submit" disabled={busy} aria-busy={busy}>
                  <span className="btn__plate" aria-hidden="true" />
                  <span className="btn__label">{busy ? c.sending : c.submit}</span>
                </button>
                <p ref={message} id={`${id}-msg`} className="soon__error" aria-live="polite" tabIndex={-1}>
                  {phase === 'slow_down' && c.slowDown}
                  {phase === 'error' && (
                    <>
                      {c.failed.before}
                      <a href={`mailto:${site.contact}`}>{c.failed.link}</a>
                      {c.failed.after}
                    </>
                  )}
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
