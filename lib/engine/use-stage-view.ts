'use client';
// A section's media on the HeroStage. The program is compiled, its textures decoded + uploaded and
// one warm-up frame drawn by the prewarm queue (idle time, well before the section enters); from
// then on the view draws whenever its section is on screen, fading in/out across boundaries.
import { useEffect, type RefObject } from 'react';
import { stage, type Rect, type Uniforms, type StageTexture } from './stage';
import { prewarm } from './prewarm';
import { DEPTH, getSec, pointer, presence, type Sec } from './layers';

type Cfg = {
  id: string;
  z?: number;
  fragment: string;
  uniforms?: Uniforms;
  /** uniform name → url; each also gets <name>Size */
  textures?: Record<string, string>;
  /** true: the whole viewport while the section is up (pinned, full-bleed). false: the anchor's own box */
  full?: boolean;
  fade?: { fadeIn?: boolean; fadeOut?: boolean };
  /** a custom rectangle (viewport px), overriding full/anchor; null = not drawn */
  rect?: () => Rect | null;
  frame?: (u: Uniforms, ctx: { t: number; dt: number; rect: Rect; sec: Sec }) => void;
};

export function useStageView(anchor: RefObject<HTMLElement | null>, cfg: Cfg) {
  useEffect(() => {
    const el = anchor.current;
    const secEl = el?.closest<HTMLElement>('[data-sec]');
    if (!el || !secEl || !stage.ok) return;
    let alive = true;
    const off = prewarm(`${cfg.id}: shader + textures`, secEl, async () => {
      const u: Uniforms = { uNudge: { value: [0, 0] }, ...(cfg.uniforms ?? {}) };
      const tex: [string, StageTexture][] = Object.entries(cfg.textures ?? {}).map(([name, url]) => [name, stage.texture(url)]);
      tex.forEach(([name, t]) => {
        u[name] = { value: t.texture };
        u[`${name}Size`] = { value: t.size };
      });
      await Promise.all(tex.map(([, t]) => t.ready));
      if (!alive) return;
      tex.forEach(([name, t]) => (u[`${name}Size`].value = t.size));
      const mesh = stage.program(cfg.fragment, u);
      let alpha = 0;
      const view = stage.add({
        id: cfg.id,
        z: cfg.z ?? 1,
        mesh,
        uniforms: u,
        rect: () => {
          const s = getSec(secEl);
          alpha = presence(s, cfg.fade ?? { fadeIn: false, fadeOut: false });
          if (alpha <= 0.002) return null;
          if (cfg.rect) return cfg.rect();
          if (cfg.full) {
            // a fixed scene seen through the section: the media stays put while the section edge reveals it
            const vh = stage.renderer.height;
            const top = Math.max(0, s!.yt), bot = Math.min(vh, s!.yb);
            return bot - top < 1 ? null : { x: 0, y: 0, w: window.innerWidth, h: vh, clip: { x: 0, y: top, w: window.innerWidth, h: bot - top } };
          }
          const r = el.getBoundingClientRect();
          return { x: r.left, y: r.top, w: r.width, h: r.height };
        },
        frame: (t, dt, rect) => {
          const s = getSec(secEl)!;
          const dpr = stage.renderer.dpr;
          u.uAlpha.value = alpha;
          // media is the slowest layer: a small pointer nudge and a slow drift across the pass
          u.uNudge.value = [pointer.nx * DEPTH.media.amp * dpr, (pointer.ny * DEPTH.media.amp + (0.5 - s.p) * DEPTH.media.rate * rect.h) * dpr];
          cfg.frame?.(u, { t, dt, rect, sec: s });
          return true;
        },
      });
      stage.warm(view);
    });
    return () => {
      alive = false;
      off();
      stage.remove(cfg.id);
    };
    // the config is static per section
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor]);
}
