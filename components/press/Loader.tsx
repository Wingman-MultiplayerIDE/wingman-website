'use client';
// 00 LOADER · "the press". DriftWall of the ten wordmark posters + the logo (vector) + a counter
// that shows real progress (anime.js digit wheels on the GSAP clock). It stays up until the site
// is actually ready (lib/engine/press.ts: fonts, every hero texture decoded + uploaded, the stage
// shader compiled with a warm-up frame drawn, the first below-fold section's media decoded), for
// at least 2.5 s, and never past the 12 s wall-clock cap. Exit = registration: the wall rotates
// flat, the centre poster Flip-scales to cover the screen as three C/M/Y plates that snap into
// register, then lifts off the hero. Session-once.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { animate } from 'animejs';
import DriftWall from '@/components/DriftWall';
import { bootEngine } from '@/lib/engine/boot';
import { ease, isMobile } from '@/lib/engine/clock';
import { startScroll } from '@/lib/engine/scroll';
import { LOADER_DEADLINE_MS, LOADER_MIN_MS, SESSION_KEY, awaitReady, markPressReady, readiness } from '@/lib/engine/press';
import { posterSrc, posters } from '@/lib/content';
import { Logo } from '@/components/Logo';

const WALL = { tilt: 16, turn: -14 };
const EXIT_MS = 1100; // flat 350 → flip 450 (plates settle) → hand off at 850 → lift to 1100

// DriftWall deals items into columns round-robin (item i → column i % cols). Three rotated copies
// of the ten posters give every column a different run of posters instead of one repeated tile.
const itemsAt = (w: 300 | 600) =>
  [0, 3, 7].flatMap((shift) =>
    posters.map((_, i) => {
      const p = posters[(i + shift) % posters.length];
      return { image: posterSrc(p.slug, w), title: p.title as string, href: undefined };
    }),
  );
const TILE = { desk: { w: 220, h: 275 }, phone: { w: 150, h: 188 } };
/** Enough columns to fill the viewport edge to edge, plus margin for the tilt and turn. */
const columnsFor = (vw: number, tileW: number, min: number) => Math.max(min, Math.ceil((vw * 1.35) / (tileW + 18)) + 1);

export function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const wallWrap = useRef<HTMLDivElement>(null);
  const proxy = useRef<HTMLDivElement>(null);
  const digits = useRef<(HTMLSpanElement | null)[]>([]);
  const [run, setRun] = useState(false);
  const [wall, setWall] = useState(WALL);
  const [cols, setCols] = useState(5);
  const [items, setItems] = useState(() => itemsAt(300));
  const [isPhone, setIsPhone] = useState(false);
  const [plateSrc, setPlateSrc] = useState<string>(posterSrc(posters[0].slug, 600));

  // Decide before paint whether the press runs (the head script already hid it if not).
  useLayoutEffect(() => {
    bootEngine();
    const h = document.documentElement;
    if (h.classList.contains('no-loader')) {
      markPressReady();
      return;
    }
    const m = isMobile();
    // the layout of the wall is only known on the client, before first paint: one batched update
    /* eslint-disable react-hooks/set-state-in-effect */
    setCols(columnsFor(innerWidth, m ? TILE.phone.w : TILE.desk.w, m ? 3 : 5));
    setIsPhone(m);
    // tiles are 150–220 css px: 300w posters are enough below 1.5× density (a quarter of the bytes)
    if (!m && (window.devicePixelRatio || 1) >= 1.5) setItems(itemsAt(600));
    setRun(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  // DriftWall tiles are focusable buttons internally; in a short loader they must not take focus.
  useEffect(() => {
    if (!run || !wallWrap.current) return;
    const el = wallWrap.current;
    const mute = () =>
      el.querySelectorAll<HTMLElement>('[data-tile-id]').forEach((t) => {
        t.tabIndex = -1;
        t.setAttribute('aria-hidden', 'true');
      });
    mute();
    const mo = new MutationObserver(mute);
    mo.observe(el, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [run]);

  useEffect(() => {
    if (!run) return;
    const el = root.current!;
    document.documentElement.classList.add('press-js'); // the CSS cap stands down: JS owns the exit + the 12 s guard
    let finished = false;
    let exitTl: gsap.core.Timeline | null = null;
    const now = () => performance.now();

    const finish = () => {
      if (finished) return;
      finished = true;
      exitTl?.progress(1).kill();
      el.hidden = true; // React owns the node: hide, never remove
      setRun(false); // unmount DriftWall: its own rAF loop must not outlive the press
      try {
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch {}
      markPressReady();
      startScroll();
    };

    // Hard cap regardless of frame rate, shader compile or asset load.
    const guard = window.setTimeout(finish, Math.max(0, LOADER_DEADLINE_MS - now()));
    if (LOADER_DEADLINE_MS - now() < EXIT_MS + 300) {
      // Hydration ran late on a slow device: no theatre, just hand off.
      gsap.to(el, { autoAlpha: 0, duration: 0.2, onComplete: finish });
      return () => window.clearTimeout(guard);
    }

    // --- real progress -----------------------------------------------------------------------
    // The loader's own share is the fonts. The hero and the first below-fold section register
    // theirs in lib/engine/press (their effects have already run by now). The wall's posters are
    // decoration: they fill in as they arrive and are never waited for.
    awaitReady('fonts', document.fonts.ready);

    const shown = { v: 0 };
    let lastDigits = '';
    const setDigits = (v: number) => {
      const str = String(Math.round(v)).padStart(3, '0');
      if (str === lastDigits) return;
      [...str].forEach((d, i) => {
        if (lastDigits[i] === d) return;
        const col = digits.current[i];
        if (col) animate(col, { translateY: `${-Number(d) * 10}%`, duration: 260, ease: 'outExpo' });
      });
      lastDigits = str;
    };
    const start = now();
    const exitBy = LOADER_DEADLINE_MS - EXIT_MS - 80; // the cap: enter with whatever is ready

    let lastT = start;
    const tick = () => {
      const t = now();
      const dt = Math.max(0, t - lastT);
      lastT = t;
      const r = readiness();
      const capped = t >= exitBy;
      // real progress, never ahead of the 2.5 s minimum; 100 only when everything is in (or at the cap)
      const floor = Math.min(1, t / LOADER_MIN_MS);
      const goal = capped || (r.all && floor >= 1) ? 100 : Math.min(99, Math.min(r.value, floor) * 100);
      // time-based smoothing: same speed at 120 fps or 5 fps
      shown.v += (goal - shown.v) * (1 - Math.exp(-dt / 70));
      if (goal === 100 && shown.v > 99.4) shown.v = 100;
      setDigits(shown.v);
      if (shown.v === 100) {
        gsap.ticker.remove(tick);
        (window as unknown as { __wmLoader?: unknown }).__wmLoader = { exitAt: Math.round(t), capped, tasks: r.tasks.map((x) => ({ ...x })) };
        exit();
      }
    };
    gsap.ticker.add(tick);

    // --- exit: flat → Flip → C/M/Y snap → lift ------------------------------------------------
    function exit() {
      const centre = document
        .elementsFromPoint(innerWidth / 2, innerHeight / 2)
        .map((n) => n.closest('[data-tile-id]'))
        .find(Boolean) as HTMLElement | undefined;
      const img = centre?.querySelector('img');
      if (img) setPlateSrc(img.currentSrc || img.src);
      const p = proxy.current!;
      const plates = p.querySelectorAll<HTMLElement>('[data-plate]');
      const w = { ...WALL };

      exitTl = gsap.timeline({ onComplete: finish });
      exitTl
        .to(w, { tilt: 0, turn: 0, duration: 0.35, ease: ease.press, onUpdate: () => setWall({ ...w }) })
        .add(() => {
          // Re-measure the centre tile after the wall is flat, then Flip from it to a cover box.
          const r = (centre ?? el).getBoundingClientRect();
          const tw = Math.min(r.width, r.height * 0.8);
          gsap.set(p, { left: r.left + (r.width - tw) / 2, top: r.top, width: tw, height: tw * 1.25, autoAlpha: 1 });
          const state = Flip.getState(p);
          // Landscape: cover the screen. Portrait: contain, so the poster's wordmark is never cropped.
          const cw = innerHeight > innerWidth ? Math.min(innerWidth, innerHeight * 0.8) : Math.max(innerWidth, innerHeight * 0.8);
          gsap.set(p, { left: (innerWidth - cw) / 2, top: (innerHeight - cw * 1.25) / 2, width: cw, height: cw * 1.25 });
          Flip.from(state, { duration: 0.45, ease: ease.press, scale: true });
          gsap.fromTo(
            plates,
            { x: (i: number) => [-14, 10, 4][i], y: (i: number) => [8, -9, 12][i] },
            { x: 0, y: 0, duration: 0.45, ease: ease.register, delay: 0.12 },
          );
        })
        .to(wallWrap.current, { autoAlpha: 0, duration: 0.3, ease: ease.soft }, 0.35)
        .to(el.querySelectorAll('[data-loader-out]'), { autoAlpha: 0, y: -12, duration: 0.25, stagger: 0.04 }, 0.35)
        .add(() => markPressReady(), 0.85) // hero intro starts while the plates finish settling
        .to(el, { autoAlpha: 0, duration: 0.25, ease: ease.soft }, 0.85);
    }

    return () => {
      gsap.ticker.remove(tick);
      window.clearTimeout(guard);
      exitTl?.kill();
    };
  }, [run]);

  return (
    <div id="loader" ref={root} className="press" role="status" aria-live="off" suppressHydrationWarning>
      <span className="sr-only">Loading Wingman</span>
      <svg className="press__defs" aria-hidden="true" focusable="false">
        {/* Subtractive plates: C keeps red, M keeps green, Y keeps blue; multiplied on white they
            recombine into the original image only when perfectly in register. */}
        <filter id="plate-c" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="1 0 0 0 0  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0" />
        </filter>
        <filter id="plate-m" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0 0 0 0 1  0 1 0 0 0  0 0 0 0 1  0 0 0 1 0" />
        </filter>
        <filter id="plate-y" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 1 0 0  0 0 0 1 0" />
        </filter>
      </svg>
      <div className="press__wall" ref={wallWrap} aria-hidden="true">
        {run && (
          <DriftWall
            items={items}
            columns={cols}
            tileWidth={isPhone ? TILE.phone.w : TILE.desk.w}
            tileHeight={isPhone ? TILE.phone.h : TILE.desk.h}
            gap={18}
            radius={0}
            tilt={wall.tilt}
            turn={wall.turn}
            perspective={1100}
            depth={140}
            speed={46}
            variance={0.45}
            parallax={0.6}
            fade={0.15}
            dim={0.55}
            grayscale
            overlayColor="#121113"
            style={undefined}
          />
        )}
      </div>
      <div className="press__proxy" ref={proxy} aria-hidden="true">
        {(['c', 'm', 'y'] as const).map((k) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={k} data-plate={k} src={plateSrc} alt="" style={{ filter: `url(#plate-${k})` }} />
        ))}
      </div>
      <div className="press__mark" data-loader-out>
        <Logo title="Wingman" />
      </div>
      <div className="press__count" data-loader-out aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span className="press__digit" key={i}>
            <span
              className="press__wheel"
              ref={(n) => {
                digits.current[i] = n;
              }}
            >
              {'0123456789'.split('').map((d) => (
                <span key={d}>{d}</span>
              ))}
            </span>
          </span>
        ))}
        <span className="press__pct">%</span>
      </div>
    </div>
  );
}
