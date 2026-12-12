'use client';
// 10 FOOTER · "Pull up a chair." Revealed from underneath: the page lifts off it like a curtain.
// The footer is full-viewport and held in place by a scrubbed transform inside its own clipped
// wrapper (no fixed layer composited down the whole page); the content inside is parallaxed. Its ground is a live shader on the HeroStage: three ink fields (Vermilion, Cobalt,
// Apricot) overprinted in multiply on grained paper, drifting off-register, pulled gently by the
// pointer, sliding into register when the pointer rests. A paper veil lies over it, and "chair."
// is a window cut through that veil with a real SVG mask (not a blend mode). The letters react to
// the pointer (StringTune impulse), the links are magnetic, and the star comes to rest in the logo.
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { bootEngine } from '@/lib/engine/boot';
import { prefersReducedMotion } from '@/lib/engine/clock';
import { useStageView } from '@/lib/engine/use-stage-view';
import { pointer } from '@/lib/engine/layers';
import { getLenis } from '@/lib/engine/scroll';
import { Logo } from '@/components/Logo';
import { LOGO_H, LOGO_W, STAR_BOX } from '@/lib/logo';
import { footer, site } from '@/lib/content';

const fragment = /* glsl */ `
uniform vec2 uPull;   // pointer pull, −1…1
uniform float uReg;   // 0 off-register … 1 in register
float fbm(vec2 p) { return 0.55 * vnoise(p) + 0.3 * vnoise(p * 2.03 + 7.1) + 0.15 * vnoise(p * 4.1 + 3.7); }
void main() {
  // fixed to the viewport, not to the revealed strip: the curtain uncovers a ground that is already there
  vec2 uv = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uRes;
  float asp = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * asp, uv.y) * 1.25 + vec2(uTime * 0.012, -uTime * 0.008);
  float off = (1.0 - uReg) * 0.11;
  // three separations of one image: each plate slips its own way, and they nest when registered
  vec2 oA = off * vec2(sin(uTime * 0.21), cos(uTime * 0.17)) + uPull * 0.030 * (1.0 - uReg);
  vec2 oV = off * vec2(cos(uTime * 0.19 + 2.0), sin(uTime * 0.23 + 1.0)) - uPull * 0.045 * (1.0 - uReg);
  vec2 oC = off * vec2(sin(uTime * 0.16 + 4.0), cos(uTime * 0.2 + 3.0)) + uPull * vec2(-0.02, 0.05) * (1.0 - uReg);
  float e = 1.5 / uRes.y;
  float apricot = smoothstep(0.455 - e, 0.455 + e, fbm(p + oA));
  float vermilion = smoothstep(0.535 - e, 0.535 + e, fbm(p + oV));
  float cobalt = smoothstep(0.61 - e, 0.61 + e, fbm(p + oC));
  vec3 paper = vec3(0.976, 0.886, 0.765);
  // a light apricot tint under everything, so every letter of the window always shows ink
  vec3 col = paper * mix(vec3(1.0), vec3(0.89, 0.541, 0.373), 0.55);
  col *= mix(vec3(1.0), vec3(0.89, 0.541, 0.373), apricot);   // multiply overprint
  col *= mix(vec3(1.0), vec3(0.749, 0.278, 0.208), vermilion);
  col *= mix(vec3(1.0), vec3(0.188, 0.231, 0.573), cobalt);
  // paper grain: fibres and speckle, multiplied in
  float grain = 0.965 + 0.05 * vnoise(gl_FragCoord.xy * vec2(0.9, 0.22)) + 0.045 * (hash12(gl_FragCoord.xy) - 0.5);
  fragColor = vec4(col * grain, 1.0) * uAlpha;
}`;

const LETTERS = [...'chair.'];
const LINKS = [
  { href: '/plans', label: 'Plans', next: true },
  { href: '/soon', label: 'Launch', next: true },
  { href: '#main', label: 'Back to top', next: false },
] as const;

export function Footer() {
  const wrap = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const reg = useRef(1);

  useStageView(wrap, {
    id: 'footer',
    z: 5,
    fragment,
    uniforms: { uPull: { value: [0, 0] }, uReg: { value: 1 } },
    fade: { fadeIn: false, fadeOut: false },
    // only the strip the curtain has uncovered
    rect: () => {
      const top = wrap.current!.getBoundingClientRect().top;
      const y = Math.max(0, top);
      const h = window.innerHeight - y;
      return h > 2 ? { x: 0, y, w: window.innerWidth, h } : null;
    },
    frame: (u, { dt }) => {
      // the window is real only once the ink fields have drawn: until then the letters print solid
      if (!foot.current?.classList.contains('s10--live')) foot.current?.classList.add('s10--live');
      // in register when the pointer rests; off-register while it moves
      const resting = performance.now() - pointer.moved > 700;
      reg.current += ((resting ? 1 : 0) - reg.current) * (1 - Math.exp(-dt / (resting ? 0.9 : 0.35)));
      u.uReg.value = reg.current;
      u.uPull.value = [pointer.nx, pointer.ny];
    },
  });

  useEffect(() => {
    bootEngine();
    const f = foot.current!;
    const s = svg.current!;
    const spans = [...f.querySelectorAll<HTMLElement>('.s10__ch')];
    const texts = [...s.querySelectorAll<SVGTextElement>('text')];
    const base = f.querySelector<HTMLElement>('.s10__baseline')!;
    // the window: one SVG <text> per letter, placed exactly on its (transparent) HTML twin.
    // Only written when something actually moved: every write re-rasterises the mask.
    let lastKey = '';
    const place = () => {
      const box = f.getBoundingClientRect();
      const y = (base.getBoundingClientRect().top - box.top).toFixed(1);
      const fs = getComputedStyle(spans[0]).fontSize;
      const xs = spans.map((sp) => (sp.getBoundingClientRect().left - box.left - Number(sp.style.getPropertyValue('--push-x') || 0)).toFixed(1));
      const key = `${box.width}x${box.height}|${y}|${fs}|${xs.join(',')}`;
      if (key === lastKey) return;
      lastKey = key;
      s.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
      texts.forEach((t, i) => {
        t.setAttribute('x', xs[i]);
        t.setAttribute('y', y);
        t.style.fontSize = fs;
      });
    };
    place();
    document.fonts.ready.then(place);
    ScrollTrigger.addEventListener('refresh', place);
    window.addEventListener('resize', place);

    // a focused footer link must be on screen: lift the curtain for keyboard users
    const onFocus = () => {
      const max = ScrollTrigger.maxScroll(window);
      if (window.scrollY >= max - 4) return;
      const lenis = getLenis();
      // at once: the focused link has to be visible the moment it takes focus
      if (lenis) lenis.scrollTo(max, { immediate: true, force: true });
      else window.scrollTo(0, max);
    };
    f.addEventListener('focusin', onFocus);
    if (prefersReducedMotion()) {
      return () => {
        f.removeEventListener('focusin', onFocus);
        ScrollTrigger.removeEventListener('refresh', place);
        window.removeEventListener('resize', place);
      };
    }

    // the curtain: while the wrapper rises into view, the footer is moved up by exactly as much, so
    // it stays put on screen and the page appears to lift off it; the content drifts a little more
    const st = { trigger: wrap.current, start: 'top bottom', end: 'top top', scrub: true } as const;
    const hold = gsap.fromTo(f, { yPercent: -100 }, { yPercent: 0, ease: 'none', scrollTrigger: st });
    const tween = gsap.fromTo(inner.current, { yPercent: -16 }, { yPercent: 0, ease: 'none', scrollTrigger: { ...st } });
    // the letters' impulse (StringTune writes it on the HTML letters) is mirrored onto the mask
    let visible = false;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) {
        lastKey = ''; // coming into view: place the window again, whatever happened while away
        place();
      }
    });
    io.observe(wrap.current!);
    const tick = () => {
      if (!visible) return;
      place();
      spans.forEach((sp, i) => {
        const st = texts[i].style;
        for (const k of ['--push-x', '--push-y', '--push-rotation']) {
          const v = sp.style.getPropertyValue(k);
          if (st.getPropertyValue(k) !== v) st.setProperty(k, v);
        }
      });
    };
    gsap.ticker.add(tick);
    return () => {
      f.removeEventListener('focusin', onFocus);
      ScrollTrigger.removeEventListener('refresh', place);
      window.removeEventListener('resize', place);
      gsap.ticker.remove(tick);
      io.disconnect();
      tween.scrollTrigger?.kill();
      tween.kill();
      hold.scrollTrigger?.kill();
      hold.kill();
    };
  }, []);

  return (
    <div ref={wrap} className="s10-wrap" data-sec data-palette="footer">
      <footer ref={foot} className="s10" id="footer">
        <svg ref={svg} className="s10__veil" aria-hidden="true" focusable="false" preserveAspectRatio="none">
          <defs>
            <mask id="s10-window" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
              <rect width="100%" height="100%" fill="#fff" />
              {LETTERS.map((l, i) => (
                <text key={i} className="s10__cut" fill="#000">
                  {l}
                </text>
              ))}
            </mask>
          </defs>
          <rect className="s10__sheet" width="100%" height="100%" mask="url(#s10-window)" />
        </svg>
        <div ref={inner} className="s10__inner">
          <h2 className="s10__title" data-depth="type" data-rate="-0.03">
            <span className="s10__lead">Pull up a </span>
            <span className="s10__chair">
              {LETTERS.map((l, i) => (
                <span
                  key={i}
                  className="s10__ch"
                  string="impulse"
                  suppressHydrationWarning
                  string-position-strength="0.5"
                  string-position-tension="0.1"
                  string-position-friction="0.13"
                  string-rotation-strength="0.25"
                  string-rotation-tension="0.1"
                  string-rotation-friction="0.12"
                  string-continuous-push="false"
                >
                  {l}
                </span>
              ))}
              <span className="s10__baseline" aria-hidden="true" />
            </span>
          </h2>
          {/* the logo takes exactly the height that is left (container units), centred */}
          <div className="s10__stage">
            <div className="s10__logo" data-depth="sub" data-rate="-0.045">
              <Logo star={false} title="Wingman" />
              {/* the star's seat: exactly where the logo's own star belongs */}
              <span
                className="s10__seat"
                data-star
                aria-hidden="true"
                style={{
                  left: `${((STAR_BOX.x + STAR_BOX.w / 2) / LOGO_W) * 100}%`,
                  top: `${((STAR_BOX.y + STAR_BOX.h / 2) / LOGO_H) * 100}%`,
                  height: `${(STAR_BOX.h / LOGO_H) * 100}%`,
                }}
              />
            </div>
          </div>
          <nav className="s10__index" aria-label="Footer">
            {LINKS.map((l, i) => {
              const inner = (
                <>
                  <span className="s10__no" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="s10__label">{l.label}</span>
                  <span className="s10__arrow" aria-hidden="true">
                    →
                  </span>
                </>
              );
              return l.next ? (
                <Link key={l.href} href={l.href} className="s10__link">
                  {inner}
                </Link>
              ) : (
                <a key={l.href} href={l.href} className="s10__link">
                  {inner}
                </a>
              );
            })}
          </nav>
          <p className="s10__notice">
            {footer.notice} <a href={`mailto:${site.contact}`}>{site.contact}</a>.
          </p>
        </div>
      </footer>
    </div>
  );
}
