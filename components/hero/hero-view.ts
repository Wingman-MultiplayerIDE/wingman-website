// The hero's Stage view: the look from before, without the hitch. Every photograph is a print
// (an ordered dither in its own two inks, or RGB noise) and the pointer lifts the print off the
// photograph underneath. What changed is the mechanics: all textures live in one persistent
// context, and the prints change continuously with scroll instead of in steps. Between two prints
// the outgoing one scales 1.0 → 1.15 and drifts up at 0.6× scroll speed while the incoming one
// rises at 1.3× behind a soft noise/luminance-threshold edge; along that edge a narrow band
// (≤ 12% of the viewport height) lifts the print, so the photograph shows through as it passes.
// Patterns are GPU-only: 8×8 Bayer, a baked blue-noise map, an engraving line screen. Nothing here
// runs error diffusion (Floyd–Steinberg / Atkinson are CPU algorithms; blue noise stands in).
//
// Shader lineage: forked from React Bits' DitherVeil (https://reactbits.dev, MIT + Commons Clause):
// its thresholds, grade, ordered reveal with a rim colour, and the ping-pong pointer-trail mask.
import { RenderTarget, Texture, type Mesh } from 'ogl';
import { stage, type Rect, type StageTexture, type Uniforms } from '@/lib/engine/stage';

export const PAIR_VH = 0.875; // scroll per pair of prints, in viewport heights (the edge travels 1.3× that)
const BAND = 0.06; // band thickness as a fraction of the view height; with ±0.025 of edge wobble ≤ 0.11
const MASK_SCALE = 0.5;
const HOLD = 1.6;
export const PATTERN = { bayer: 0, noise: 1, lines: 2 } as const;

const maskFragment = /* glsl */ `
uniform sampler2D tPrev;
uniform vec2 uSize, uFrom, uTo;
uniform float uRadius, uSoftness, uStrength, uFade;
float strokeDistance(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float h = clamp(dot(p - a, ab) / max(dot(ab, ab), 0.0001), 0.0, 1.0);
  return length(p - a - ab * h);
}
void main() {
  vec2 p = st() * uSize;
  float trail = max(texture(tPrev, vUv).r - uFade, 0.0);
  float band = max(uRadius * uSoftness, 1.0) * ${HOLD.toFixed(1)};
  float d = strokeDistance(p, uFrom, uTo);
  trail = max(trail, clamp((uRadius - d) / band, 0.0, 1.0) * uStrength);
  fragColor = vec4(trail, 0.0, 0.0, 1.0);
}`;

const viewFragment = /* glsl */ `
uniform sampler2D tA, tB, tMask, tNoise;
uniform vec2 uSizeA, uSizeB;
uniform float uT;        // progress of the current pair, 0…1
uniform float uD;        // scroll distance of one pair, device px
uniform vec3 uInkA, uPaperA, uInkB, uPaperB, uRim;
uniform int uPatA, uPatB;        // 0 Bayer · 1 blue noise · 2 line screen
uniform float uRgbA, uRgbB;      // 1 = RGB print (each channel dithered), 0 = two inks
uniform float uLodA, uLodB;
uniform vec2 uNudge;     // pointer parallax for the media layer, device px
uniform float uCell;     // dither cell, device px
uniform float uSettle;   // 1 → 0 after the loader hands off: the first print eases into place
uniform float uPlate;    // 0 full-bleed hero, 1 the print is a framed plate (scrims off)
float threshold(int pat, vec2 cell) {
  if (pat == 1) return (texelFetch(tNoise, ivec2(mod(cell, 64.0)), 0).r * 255.0 + 0.5) / 256.0;
  if (pat == 2) {
    float f = (mod(cell.x + cell.y, 6.0) + 0.5) / 6.0;
    return clamp(abs(f * 2.0 - 1.0) + (bayer(cell) - 0.5) * (2.0 / 6.0), 0.0, 1.0);
  }
  return bayer(cell);
}
vec3 grade(vec3 c) { return pow(clamp((c - 0.5) * 1.15 + 0.5, 0.0, 1.0), vec3(1.6)); }
vec3 printOf(vec3 c, int pat, float rgb, vec3 ink, vec3 paper, vec2 cell) {
  vec3 toned = mix(grade(vec3(luma(c))), grade(c), rgb);
  return mix(ink, paper, step(vec3(threshold(pat, cell)), toned));
}
vec3 scrim(vec3 c, vec3 ink, vec2 uv) {
  // the same scrims as before: the print's own ink rising from the bottom under the type
  float g = smoothstep(0.34, 1.0, uv.y);
  c = mix(c, ink, (0.78 * g + 0.16 * g * g) * (1.0 - uPlate));
  return mix(c, ink, 0.5 * smoothstep(0.17, 0.0, uv.y) * (1.0 - uPlate));
}
void main() {
  vec2 size = uRect.zw;
  float boxA = size.x / size.y;
  vec2 frag = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 cell = floor(frag / uCell);
  vec2 pc = (cell + 0.5) * uCell - uRect.xy;   // the cell's centre, in view px: one sample per cell
  vec2 p = px();
  // outgoing: scale 1 → 1.15 about the centre, drift up at 0.6× scroll speed
  float sA = (1.0 + 0.15 * uT) * (1.0 + 0.05 * uSettle);
  vec2 dA = vec2(0.0, 0.6 * uT * uD) - uNudge;
  // incoming: rises at 1.3× scroll speed, at rest exactly in place
  float off = (1.0 - uT) * 1.3 * uD;
  vec2 dB = -vec2(0.0, off) - uNudge * 1.6;
  vec2 cA = coverUv(((pc + dA) / size - 0.5) / sA + 0.5, boxA, uSizeA);
  vec2 cB = coverUv((pc + dB) / size, boxA, uSizeB);
  vec3 a = textureLod(tA, cA, uLodA).rgb;
  vec3 b = textureLod(tB, cB, uLodB).rgb;
  // the moving edge: a straight line bent by slow noise and by the incoming photo's own luminance
  float edge = off - 0.07 * size.y;
  float wob = (vnoise(vec2(pc.x / size.y * 2.4, uT * 3.0)) - 0.5) * 0.035 + (luma(b) - 0.5) * 0.015;
  float k = clamp((pc.y - edge) / (${BAND.toFixed(3)} * size.y) - wob / ${BAND.toFixed(3)} + 0.5, 0.0, 1.0);
  float by = bayer(cell);
  float useB = step(by, k - 0.0001);
  vec2 uv = p / size;
  vec3 ink = mix(uInkA, uInkB, useB);
  vec3 print = useB > 0.5 ? printOf(b, uPatB, uRgbB, uInkB, uPaperB, cell) : printOf(a, uPatA, uRgbA, uInkA, uPaperA, cell);
  print = scrim(print, ink, uv);
  // the photograph underneath, sampled per pixel (smooth), under the same scrim
  vec3 pa = texture(tA, coverUv(((p + dA) / size - 0.5) / sA + 0.5, boxA, uSizeA)).rgb;
  vec3 pb = texture(tB, coverUv((p + dB) / size, boxA, uSizeB)).rgb;
  vec3 photo = scrim(mix(pa, pb, useB), ink, uv);
  // lift = where the print comes off: the pointer's trail, and a narrow band on the moving edge
  float band = smoothstep(0.0, 0.3, k) * (1.0 - smoothstep(0.7, 1.0, k));
  float trail = clamp(texture(tMask, vUv).r * ${HOLD.toFixed(1)}, 0.0, 1.0);
  float lift = max(trail, band * 0.999);
  float order = bayer(cell.yx + vec2(3.0, 7.0));
  float low = order * 0.82;
  vec3 col = mix(print, uRim, step(low, lift) * step(0.001, lift));
  col = mix(col, photo, step(low + 0.18, lift));
  fragColor = vec4(col, 1.0) * uAlpha;
}`;

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export type HeroPrintGL = { url: string; ink: string; paper: string; pattern: keyof typeof PATTERN; rgb: boolean };
export type HeroState = {
  /** position along the row of prints: 0 … prints−1 (scrubbed, continuous) */
  x: number;
  /** 0 full-bleed … 1 landed in the manifesto plate */
  plate: number;
  /** where the print is right now, in viewport px (null: off screen) */
  rect: () => Rect | null;
  alpha: number;
  settle: number;
  /** pointer in viewport px, and whether a fine pointer is over the print */
  pointer: { x: number; y: number; inside: boolean };
  /** where the lift is right now (the star rides here), viewport px */
  head: { x: number; y: number };
  nudge: { x: number; y: number };
  radius: number;
  linger: number;
};

const wanderAt = (t: number, w: number, h: number): [number, number] => [
  w * (0.5 + 0.33 * Math.sin(t * 0.53) + 0.08 * Math.sin(t * 1.31 + 0.6)),
  h * (0.42 + 0.24 * Math.sin(t * 0.71 + 1.1) + 0.07 * Math.cos(t * 1.57)),
];

export function createHeroView(prints: HeroPrintGL[], state: HeroState) {
  const gl = stage.gl;
  const tex: StageTexture[] = prints.map((p) => stage.texture(p.url));
  const blank = stage.solid([18, 17, 19]);
  // baked blue-noise threshold map (64×64, nearest, no mipmaps)
  const noise = new Texture(gl, { generateMipmaps: false, minFilter: gl.NEAREST, magFilter: gl.NEAREST, wrapS: gl.REPEAT, wrapT: gl.REPEAT, flipY: false });
  const noiseReady = (async () => {
    const img = new Image();
    img.src = '/brand/blue-noise-64.png';
    await img.decode();
    noise.image = img;
    noise.update();
  })();
  const float = stage.renderer.isWebgl2 && !!stage.renderer.getExtension('EXT_color_buffer_float');
  const makeMask = (w: number, h: number) =>
    new RenderTarget(gl, { width: w, height: h, depth: false, type: float ? (gl as WebGL2RenderingContext).HALF_FLOAT : gl.UNSIGNED_BYTE, internalFormat: float ? (gl as WebGL2RenderingContext).RGBA16F : gl.RGBA, minFilter: gl.LINEAR, magFilter: gl.LINEAR });
  let masks = [makeMask(2, 2), makeMask(2, 2)];

  const mu: Uniforms = {
    tPrev: { value: masks[0].texture },
    uSize: { value: [1, 1] },
    uFrom: { value: [0, 0] },
    uTo: { value: [0, 0] },
    uRadius: { value: 1 },
    uSoftness: { value: 0.6 },
    uStrength: { value: 0 },
    uFade: { value: 1 },
  };
  const vu: Uniforms = {
    tA: { value: blank }, tB: { value: blank }, tMask: { value: masks[0].texture }, tNoise: { value: noise },
    uSizeA: { value: [1, 1] }, uSizeB: { value: [1, 1] },
    uT: { value: 0 }, uD: { value: 1 },
    uInkA: { value: [0, 0, 0] }, uPaperA: { value: [1, 1, 1] }, uInkB: { value: [0, 0, 0] }, uPaperB: { value: [1, 1, 1] },
    uPatA: { value: 0 }, uPatB: { value: 0 }, uRgbA: { value: 0 }, uRgbB: { value: 0 }, uLodA: { value: 0 }, uLodB: { value: 0 },
    uRim: { value: rgb('#BF4735') },
    uNudge: { value: [0, 0] }, uCell: { value: 2 }, uSettle: { value: 0 }, uPlate: { value: 0 },
  };
  const maskMesh: Mesh = stage.program(maskFragment, mu);
  const viewMesh: Mesh = stage.program(viewFragment, vu);
  const inks = prints.map((p) => ({ ink: rgb(p.ink), paper: rgb(p.paper) }));

  let presence = 0;
  let drift = 0;
  let fresh = true;
  const brush = { x: 0, y: 0, px: 0, py: 0 };
  // mip level that matches one dither cell: one sample per cell must average the texels under it
  const lod = (t: StageTexture, r: Rect, cell: number, dpr: number) => {
    const s = Math.max((r.w * dpr) / t.size[0], (r.h * dpr) / t.size[1]); // cover scale, device px per texel
    return Math.log2(Math.max(cell / s, 1));
  };

  const view = stage.add({
    id: 'hero',
    z: 0,
    mesh: viewMesh,
    uniforms: vu,
    rect: () => state.rect(),
    frame: (t, dt, r) => {
      const n = prints.length;
      const i = Math.min(n - 2, Math.max(0, Math.floor(state.x)));
      const tt = Math.min(1, Math.max(0, state.x - i));
      const A = tex[i], B = tex[i + 1];
      const dpr = stage.renderer.dpr;
      const cell = Math.max(2, Math.round((r.w < 768 && state.plate < 0.5 ? 3 : 2) * dpr));
      vu.tA.value = A.loaded ? A.texture : blank;
      vu.tB.value = B.loaded ? B.texture : blank;
      vu.uSizeA.value = A.size;
      vu.uSizeB.value = B.size;
      vu.uLodA.value = lod(A, r, cell, dpr);
      vu.uLodB.value = lod(B, r, cell, dpr);
      vu.uT.value = tt;
      vu.uD.value = PAIR_VH * r.h * dpr;
      vu.uInkA.value = inks[i].ink; vu.uPaperA.value = inks[i].paper;
      vu.uInkB.value = inks[i + 1].ink; vu.uPaperB.value = inks[i + 1].paper;
      vu.uPatA.value = PATTERN[prints[i].pattern]; vu.uPatB.value = PATTERN[prints[i + 1].pattern];
      vu.uRgbA.value = prints[i].rgb ? 1 : 0; vu.uRgbB.value = prints[i + 1].rgb ? 1 : 0;
      vu.uNudge.value = [state.nudge.x * dpr, state.nudge.y * dpr];
      vu.uCell.value = cell;
      vu.uSettle.value = state.settle;
      vu.uPlate.value = state.plate;
      vu.uAlpha.value = state.alpha;

      // the lift follows the pointer while it is over the print, and wanders slowly otherwise
      let tx = state.pointer.x - r.x, ty = state.pointer.y - r.y;
      if (!state.pointer.inside) {
        drift = Math.min(1, drift + dt / 1.2);
        const [wx, wy] = wanderAt(t, r.w, r.h);
        const k = drift * drift * (3 - 2 * drift);
        tx = fresh ? wx : brush.x + (wx - brush.x) * k;
        ty = fresh ? wy : brush.y + (wy - brush.y) * k;
      } else drift = 0;
      presence += (1 - presence) * (1 - Math.exp(-dt / 0.16));
      if (fresh) {
        brush.x = brush.px = tx;
        brush.y = brush.py = ty;
        fresh = false;
      } else {
        const follow = 1 - Math.exp(-dt / (state.pointer.inside ? 0.035 : 0.3));
        brush.x += (tx - brush.x) * follow;
        brush.y += (ty - brush.y) * follow;
      }
      state.head.x = r.x + brush.x;
      state.head.y = r.y + brush.y;
      mu.uSize.value = [r.w, r.h];
      mu.uFrom.value = [brush.px, brush.py];
      mu.uTo.value = [brush.x, brush.y];
      mu.uRadius.value = Math.min(state.radius, r.w * 0.3) * (0.45 + 0.55 * presence);
      mu.uStrength.value = presence;
      mu.uFade.value = Math.max(dt / state.linger, float ? 0 : 1.5 / 255);
      return true;
    },
    pre: () => {
      // one mask size per viewport (the mask lives in the view's own 0…1 space, whatever its box)
      const mw = Math.max(2, Math.round(stage.renderer.width * MASK_SCALE));
      const mh = Math.max(2, Math.round(stage.renderer.height * MASK_SCALE));
      if (mw !== masks[0].width || mh !== masks[0].height) {
        masks.forEach((m) => {
          gl.deleteFramebuffer(m.buffer);
          gl.deleteTexture(m.texture.texture);
        });
        masks = [makeMask(mw, mh), makeMask(mw, mh)];
      }
      mu.tPrev.value = masks[0].texture;
      stage.renderer.render({ scene: maskMesh, target: masks[1] });
      masks.reverse();
      brush.px = brush.x;
      brush.py = brush.y;
      vu.tMask.value = masks[0].texture;
    },
  });

  return {
    view,
    textures: tex,
    noiseReady,
    /** compile both programs and draw one warm-up frame of each */
    warm() {
      stage.renderer.render({ scene: maskMesh, target: masks[1] });
      stage.warm(view);
    },
    dispose() {
      stage.remove('hero');
    },
  };
}
