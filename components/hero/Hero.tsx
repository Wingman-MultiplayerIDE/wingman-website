'use client';
// 01 HERO · "Same room. Same run." The prints from before (each photograph dithered in its own
// inks; the pointer lifts the print off the photograph), now on the persistent HeroStage. Pinned
// and scrubbed: scroll maps continuously onto the row of prints (no steps). Each pair is a real
// parallax (outgoing 0.6×, incoming 1.3×, type and marks on their own rates); the headline
// changes ink exactly along the moving edge. The last stretch of the pin is the handoff: the final
// print shrinks into the manifesto's framed plate (GSAP Flip) while the lines leave, and stays there.
import { useEffect, useRef } from 'react';
import { preload } from 'react-dom';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Flip } from 'gsap/Flip';
import { bootEngine } from '@/lib/engine/boot';
import { ease, prefersReducedMotion } from '@/lib/engine/clock';
import { awaitReady, onPressReady } from '@/lib/engine/press';
import { idle, stage } from '@/lib/engine/stage';
import { pointer } from '@/lib/engine/layers';
import { docTop } from '@/lib/engine/palette';
import { setStarSource } from '@/lib/engine/star';
import { hero, heroPrints, photoSrc } from '@/lib/content';
import { isMobile } from '@/lib/engine/clock';
import { PAIR_VH, createHeroView, type HeroState } from './hero-view';

const EXIT_VH = 0.9; // the handoff stretch at the end of the pin, in viewport heights
const N = heroPrints.length;

function Copy({ twin = false }: { twin?: boolean }) {
  const Title = twin ? 'p' : 'h1';
  return (
    <div className={`hero__copy ${twin ? 'hero__copy--b' : 'hero__copy--a'}`} aria-hidden={twin || undefined}>
      <div className="hero__title">
        {!twin &&
          [0, 1].map((k) => (
            <span key={k} className="hero__ghost" data-ghost aria-hidden="true">
              <span className="hero__line">{hero.headline[0]}</span>
              <span className="hero__line">{hero.headline[1]}</span>
            </span>
          ))}
        <Title className="hero__h1" id={twin ? undefined : 'hero-title'}>
          <span className="hero__line hero__line--1" data-depth="type" data-hero-line="1">
            {hero.headline[0]}
          </span>{' '}
          <span className="hero__line hero__line--2" data-depth="type" data-rate="0.075" data-amp="8.5" data-hero-line="2">
            {hero.headline[1]}
          </span>
        </Title>
      </div>
      <p className="hero__sub" data-depth="sub" data-hero-rest>
        {hero.sub}
      </p>
    </div>
  );
}

export function Hero() {
  // Start the hero textures with the HTML, in parallel with the JS (the stage picks the 2560 set when
  // innerWidth × min(dpr, 1.5) > 1600, else 1280). Same-origin fetch() → as="fetch", anonymous.
  for (const p of heroPrints) {
    preload(photoSrc(p.slug, 2560, 'avif'), { as: 'fetch', crossOrigin: 'anonymous', media: '(min-width: 1601px), (min-width: 1067px) and (min-resolution: 1.5dppx)' });
    preload(photoSrc(p.slug, 1280, 'avif'), { as: 'fetch', crossOrigin: 'anonymous', media: 'not all and (min-width: 1601px), not all and (min-width: 1067px) and (min-resolution: 1.5dppx)' });
  }
  preload('/brand/blue-noise-64.png', { as: 'image' });
  const section = useRef<HTMLElement>(null);
  const flip = useRef<HTMLDivElement>(null);
  const anchor = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    bootEngine();
    const el = section.current!;
    if (prefersReducedMotion() || !stage.ok) return; // static hero: the first photograph + copy

    // ── stage view: every photo decoded + uploaded, shader compiled, one warm-up frame ─────────
    const ext = 'avif' as const;
    const wide = window.innerWidth * Math.min(window.devicePixelRatio || 1, 1.5) > 1600;
    const plate = document.querySelector<HTMLElement>('[data-hero-plate]');
    let landed = false;
    const state: HeroState = {
      x: 0, plate: 0, alpha: 1, settle: 1,
      // full-bleed while the hero is up; the Flip proxy during the handoff; the plate after it
      rect: () => {
        if (landed) {
          if (!plate) return null;
          const r = plate.getBoundingClientRect();
          return r.bottom < -40 || r.top > window.innerHeight + 40 ? null : { x: r.left, y: r.top, w: r.width, h: r.height };
        }
        if (state.plate > 0) {
          const r = flip.current!.getBoundingClientRect();
          return { x: r.left, y: r.top, w: r.width, h: r.height };
        }
        return { x: 0, y: 0, w: window.innerWidth, h: el.offsetHeight };
      },
      pointer: { x: 0, y: 0, inside: false },
      head: { x: window.innerWidth * 0.62, y: el.offsetHeight * 0.36 },
      nudge: { x: 0, y: 0 },
      radius: isMobile() ? 150 : 220,
      linger: 1.2,
    };
    const hv = createHeroView(
      heroPrints.map((p) => ({ url: photoSrc(p.slug, wide ? 2560 : 1280, ext), ink: p.ink, paper: p.paper, pattern: p.pattern, rgb: p.rgb })),
      state,
    );
    awaitReady('dither pattern map', hv.noiseReady);
    hv.textures.forEach((t, i) => awaitReady(`hero photo ${i + 1}/${N}`, t.ready, 2));
    const warmed = new Promise<void>((res) => idle(() => (hv.warm(), res())));
    awaitReady('hero stage shader + warm-up frame', warmed, 2);
    // the pre-rendered still steps aside only once the stage can really draw the first print
    Promise.all([hv.textures[0].ready, hv.noiseReady, warmed]).then(() => document.documentElement.classList.add('hero-live'));

    // ── scrubbed pin ───────────────────────────────────────────────────────────────────────────
    const root = document.documentElement;
    const lines1 = el.querySelectorAll('[data-hero-line="1"]');
    const lines2 = el.querySelectorAll('[data-hero-line="2"]');
    const rest = el.querySelectorAll('[data-hero-rest]');
    let pair = -1;
    let flipTween: gsap.core.Tween | null = null;
    const H = () => el.offsetHeight;

    // the lines leave at their own rates; all gone by 70% of the handoff
    const exitTl = gsap
      .timeline({ paused: true, defaults: { ease: 'power1.in' } })
      .to(lines1, { y: () => -H() * 1.05, duration: 0.62 }, 0)
      .to(lines2, { y: () => -H() * 0.7, duration: 0.7 }, 0)
      .to(rest, { y: () => -H() * 1.2, duration: 0.55 }, 0)
      .to(el.querySelectorAll('.hero__copy'), { autoAlpha: 0, duration: 0.2, ease: 'none' }, 0.55)
      .set({}, {}, 1);

    const buildFlip = (endScroll: number) => {
      flipTween?.kill();
      flipTween = null;
      const f = flip.current!;
      gsap.set(f, { clearProps: 'all' });
      if (!plate) return;
      // GSAP Flip gives the geometry that fits the full-bleed photo onto the plate; the plate is
      // in the flow below, so its vertical position is taken at the moment the pin ends.
      const v = Flip.fit(f, plate, { getVars: true, scale: false }) as gsap.TweenVars;
      v.y = docTop(plate) - endScroll;
      flipTween = gsap.fromTo(f, { x: 0, y: 0, width: window.innerWidth, height: H() }, { ...v, ease: 'power2.inOut', duration: 1, paused: true, immediateRender: false });
    };

    const update = (s: number) => {
      const h = H();
      const d = PAIR_VH * h;
      const x = gsap.utils.clamp(0, N - 1, s / d);
      const q = gsap.utils.clamp(0, 1, (s - (N - 1) * d) / (EXIT_VH * h));
      state.x = x;
      const i = Math.min(N - 2, Math.floor(x));
      const t = x - i;
      // the headline is set twice; the two copies are clipped along the moving edge
      el.style.setProperty('--edge', `${(((1 - t) * 1.3 * PAIR_VH - 0.07) * h).toFixed(1)}px`);
      if (i !== pair) {
        pair = i;
        el.style.setProperty('--ta', heroPrints[i].type);
        el.style.setProperty('--tb', heroPrints[i + 1].type);
      }
      state.plate = q;
      exitTl.progress(q);
      flipTween?.progress(q);
      const now = q >= 1;
      if (now !== landed) {
        landed = now;
        root.classList.toggle('hero-landed', landed); // the print now lives in the manifesto's plate
      }
    };

    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: () => `+=${((N - 1) * PAIR_VH + EXIT_VH) * H()}`,
      pin: true,
      invalidateOnRefresh: true,
      // the manifesto overlaps the handoff stretch only once this pin (and its spacing) exists
      onRefreshInit: () => root.classList.add('hero-pinned'),
      onUpdate: (self) => update(self.scroll() - self.start),
      onRefresh: (self) => {
        exitTl.invalidate();
        buildFlip(self.end);
        update(self.scroll() - self.start);
      },
    });

    // pointer → trail head + media nudge; the star rides the trail head while the hero is up
    const tick = () => {
      state.pointer.x = pointer.x;
      state.pointer.y = pointer.y;
      // over the full-bleed print, or over the plate once it has landed (never mid-flight)
      const r = landed ? plate?.getBoundingClientRect() : null;
      state.pointer.inside =
        pointer.fine && pointer.inside && (landed ? !!r && pointer.x > r.left && pointer.x < r.right && pointer.y > r.top && pointer.y < r.bottom : state.plate === 0 && pointer.y < H());
      const k = 1 - state.plate;
      state.nudge.x = pointer.nx * 4 * k;
      state.nudge.y = pointer.ny * 4 * k;
    };
    gsap.ticker.add(tick);
    // after landing the seat stays where the trail head was, scrolling away with the hero
    const seat = { x: 0, y: 0 };
    const offStar = setStarSource(anchor.current!, () => {
      if (landed) return { x: seat.x, y: seat.y - (window.scrollY - st.end) };
      seat.x = state.head.x;
      seat.y = state.head.y;
      return seat;
    });

    // ── intro: the first photo settles; characters arrive off-register and lock in ─────────────
    const h1 = el.querySelector<HTMLElement>('.hero__copy--a .hero__h1')!;
    const ghosts = el.querySelectorAll<HTMLElement>('[data-ghost]');
    let split: SplitText | null = null;
    const offReady = onPressReady(() => {
      gsap.to(state, { settle: 0, duration: 1.4, ease: ease.register });
      split = SplitText.create(h1, { type: 'words,chars', wordsClass: 'hero__word', charsClass: 'hero__char', aria: 'auto' });
      gsap
        .timeline({
          // back to plain text: the two copies of the headline must be pixel-identical for the edge split
          onComplete: () => {
            split?.revert();
            split = null;
          },
        })
        .set([...el.querySelectorAll('.hero__h1'), ...rest], { visibility: 'visible' })
        .from(split.chars, {
          x: () => gsap.utils.random(-18, 18),
          y: () => gsap.utils.random(-12, 12),
          rotate: () => gsap.utils.random(-4, 4),
          autoAlpha: 0,
          duration: 0.7,
          ease: ease.register,
          stagger: { each: 0.03, from: 'random' },
        })
        .fromTo(ghosts, { x: (i: number) => (i ? 9 : -10), y: (i: number) => (i ? -6 : 5), autoAlpha: 0.9 }, { x: 0, y: 0, autoAlpha: 0, duration: 0.8, ease: ease.register }, 0.15)
        .from(el.querySelectorAll('.hero__copy--a [data-hero-rest]'), { autoAlpha: 0, duration: 0.5, ease: ease.soft }, 0.35);
    });

    return () => {
      offReady();
      offStar();
      gsap.ticker.remove(tick);
      split?.revert();
      st.kill();
      exitTl.kill();
      flipTween?.kill();
      hv.dispose();
      root.classList.remove('hero-landed', 'hero-live', 'hero-pinned');
    };
  }, []);

  return (
    <div className="pin-wrap" data-palette="hero">
      <section ref={section} className="hero" data-sec aria-labelledby="hero-title">
        {/* The first print as a pre-rendered image: what paints under the loader, and the whole hero
            when motion is reduced or WebGL is unavailable. With the stage live it is hidden. */}
        <picture className="hero__still">
          <source media="(max-width: 767px)" srcSet="/stills/hero-1-floyd-m.webp" />
          <img src="/stills/hero-1-floyd.webp" alt={heroPrints[0].alt} width={1440} height={900} fetchPriority="high" decoding="async" />
        </picture>
        <div className="hero__scrim" aria-hidden="true" />
        <div ref={flip} className="hero__flip" aria-hidden="true" />
        <Copy />
        <Copy twin />
        <span ref={anchor} className="hero__star" data-star data-star-ring aria-hidden="true" />
        <p className="sr-only">
          {heroPrints.length} photographs follow as you scroll: {heroPrints.map((p) => p.alt).join(' ')}
        </p>
      </section>
    </div>
  );
}
