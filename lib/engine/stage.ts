// HERO STAGE. One persistent WebGL context (OGL) for the whole visit: a fixed, full-viewport
// canvas that sits on the ground, under the page. The hero's photographs, the section treatments
// (contours, CRT pass, infrared channel swap) and the footer's ink fields are all "views" drawn
// into it, each in its own rectangle. Programs are compiled and textures decoded + uploaded ahead
// of time (loader, then idle prewarm), so nothing creates a context, decodes an image or uploads a
// texture while it is on screen. It only draws while a view is visible, and stops when none is.
import { gsap } from 'gsap';
import { Renderer, Program, Mesh, Triangle, Texture } from 'ogl';
import { isMobile, prefersReducedMotion } from './clock';

export type Rect = { x: number; y: number; w: number; h: number; /** draw only inside this box (viewport px) */ clip?: { x: number; y: number; w: number; h: number } };
export type Uniforms = Record<string, { value: unknown }>;
export type StageView = {
  id: string;
  z: number;
  mesh: Mesh;
  uniforms: Uniforms;
  /** where to draw, in CSS px of the viewport; null = not on screen */
  rect: () => Rect | null;
  /** update uniforms for this frame; return true to keep the stage animating */
  frame?: (t: number, dt: number, rect: Rect) => boolean | void;
  /** extra passes before the main draw (e.g. the hero's pointer-trail mask) */
  pre?: (rect: Rect) => void;
  ready: boolean;
};
export type StageTexture = { texture: Texture; size: [number, number]; ready: Promise<void>; loaded: boolean };

const vertex = /* glsl */ `#version 300 es
in vec2 position;
in vec2 uv;
out vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position, 0.0, 1.0); }
`;

/** Shared fragment header. Coordinates: vUv is the view's own rectangle, origin bottom-left;
 *  `st()` gives the same with a top-left origin. Views write premultiplied colour. */
export const glslHead = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 fragColor;
uniform vec2 uRes;    // canvas size, device px
uniform vec4 uRect;   // this view: x, y (from the top), w, h in device px
uniform float uTime;
uniform float uAlpha;
vec2 st() { return vec2(vUv.x, 1.0 - vUv.y); }
vec2 px() { return st() * uRect.zw; }
/** cover-fit: uv (top-left origin) of a box with aspect boxA → texture coords of an image of size img */
vec2 coverUv(vec2 uv, float boxA, vec2 img) {
  float ia = img.x / max(img.y, 1.0);
  vec2 s = boxA > ia ? vec2(1.0, ia / boxA) : vec2(boxA / ia, 1.0);
  vec2 c = (uv - 0.5) * s + 0.5;
  return vec2(c.x, 1.0 - c.y);
}
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
}
/** 8×8 Bayer threshold for a dither cell (GPU-only ordered dither) */
float bayer(vec2 cell) {
  ivec2 p = ivec2(mod(cell, 8.0));
  int v = p.x ^ p.y;
  int m = ((v & 1) << 5) | ((p.y & 1) << 4) | ((v & 2) << 2) | ((p.y & 2) << 1) | ((v & 4) >> 1) | ((p.y & 4) >> 2);
  return (float(m) + 0.5) / 64.0;
}
`;

const idle = (fn: () => void) =>
  typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(fn, { timeout: 400 }) : globalThis.setTimeout(fn, 32);

class Stage {
  renderer!: Renderer;
  gl!: Renderer['gl'];
  geometry!: Triangle;
  ok = false;
  /** true while the last tick actually drew (the "1 animating" context) */
  drawing = false;
  private views: StageView[] = [];
  private textures = new Map<string, StageTexture>();
  private dirty = true;
  private cleared = false;
  private last = 0;
  private probe: HTMLElement | null = null;
  /** WebGL is rendered on the CPU (no GPU acceleration): draw at a reduced resolution */
  soft = false;

  /** Create the context once. Returns false when WebGL is unavailable or motion is reduced:
   *  the page then keeps its static photographs (the designed no-GL version). */
  init(host: HTMLElement) {
    if (this.ok) return true;
    if (prefersReducedMotion()) return false;
    try {
      this.renderer = new Renderer({ alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', dpr: 1 });
    } catch {
      return false;
    }
    this.gl = this.renderer.gl;
    if (!this.gl) return false;
    const c = this.gl.canvas as HTMLCanvasElement;
    c.setAttribute('aria-hidden', 'true');
    host.appendChild(c);
    this.probe = host;
    try {
      const dbg = this.gl.getExtension('WEBGL_debug_renderer_info');
      const name = String(dbg ? this.gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : this.gl.getParameter(this.gl.RENDERER));
      this.soft = /swiftshader|llvmpipe|software|basic render/i.test(name);
    } catch {}
    if (this.soft) {
      c.style.imageRendering = 'pixelated'; // the upscale keeps the dither crisp
      document.documentElement.classList.add('stage-soft');
    }
    this.geometry = new Triangle(this.gl);
    this.gl.clearColor(0, 0, 0, 0);
    this.ok = true;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    // a page that is really going away (not kept for Back) gives its context back at once
    window.addEventListener('pagehide', (e) => {
      if (!e.persisted) this.gl.getExtension('WEBGL_lose_context')?.loseContext();
    });
    gsap.ticker.add((t) => this.tick(t));
    document.documentElement.classList.add('stage-live');
    (window as unknown as { __wmStage?: unknown }).__wmStage = this;
    return true;
  }

  private resize() {
    // The host is 100vw × 100lvh: on phones it does not change when the URL bar collapses, so the
    // drawing buffer is never re-allocated mid-scroll.
    const w = this.probe!.clientWidth || window.innerWidth;
    const h = this.probe!.clientHeight || window.innerHeight;
    // ≤ ~2.6 MP of shader work per frame: on a 125–150 % Windows laptop that is the difference
    // between a smooth scroll and a busy GPU, and the prints look the same (cells are device px)
    const cap = Math.sqrt(2.6e6 / (w * h));
    const dpr = this.soft ? 0.6 : Math.min(window.devicePixelRatio || 1, isMobile() ? 1.5 : 1.25, Math.max(1, cap));
    if (w === this.renderer.width && h === this.renderer.height && dpr === this.renderer.dpr) return;
    this.renderer.dpr = dpr;
    this.renderer.setSize(w, h);
    this.dirty = true;
  }

  program(fragment: string, uniforms: Uniforms) {
    Object.assign(uniforms, {
      uRes: { value: [1, 1] },
      uRect: { value: [0, 0, 1, 1] },
      uTime: { value: 0 },
      uAlpha: { value: 1 },
    });
    const program = new Program(this.gl, { vertex, fragment: glslHead + fragment, uniforms, depthTest: false, depthWrite: false, transparent: true });
    program.setBlendFunc(this.gl.ONE, this.gl.ONE_MINUS_SRC_ALPHA);
    return new Mesh(this.gl, { geometry: this.geometry, program });
  }

  /** Decode off the main thread, then upload (with mipmaps) in an idle slot. Cached per URL. */
  texture(url: string): StageTexture {
    const hit = this.textures.get(url);
    if (hit) return hit;
    const gl = this.gl;
    const texture = new Texture(gl, { generateMipmaps: true, minFilter: gl.LINEAR_MIPMAP_LINEAR, magFilter: gl.LINEAR, flipY: false });
    const rec: StageTexture = { texture, size: [1, 1], loaded: false, ready: Promise.resolve() };
    rec.ready = (async () => {
      let source: ImageBitmap | HTMLImageElement;
      let flipY = false;
      try {
        const blob = await (await fetch(url)).blob();
        source = await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      } catch {
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
        await img.decode();
        source = img;
        flipY = true;
      }
      await new Promise<void>((res) =>
        idle(() => {
          texture.flipY = flipY;
          texture.image = source as unknown as HTMLImageElement;
          texture.update();
          rec.size = [source.width, source.height];
          rec.loaded = true;
          this.dirty = true;
          res();
        }),
      );
    })();
    this.textures.set(url, rec);
    return rec;
  }

  /** A 1×1 texture of one colour: what a view shows for a photo that has not arrived yet. */
  solid(rgb: [number, number, number]) {
    const gl = this.gl;
    return new Texture(gl, { image: new Uint8Array([rgb[0], rgb[1], rgb[2], 255]), width: 1, height: 1, generateMipmaps: false, minFilter: gl.NEAREST, magFilter: gl.NEAREST, flipY: false });
  }

  add(view: Omit<StageView, 'ready'>) {
    const v: StageView = { ...view, ready: false };
    this.views = [...this.views.filter((x) => x.id !== v.id), v].sort((a, b) => a.z - b.z);
    return v;
  }
  remove(id: string) {
    this.views = this.views.filter((v) => v.id !== id);
    this.dirty = true;
  }
  invalidate() {
    this.dirty = true;
  }

  /** Force the driver to finish compiling/linking: one real draw into a single pixel. After this
   *  the view may appear on screen without a first-use hitch. */
  warm(v: StageView) {
    const gl = this.gl;
    this.renderer.bindFramebuffer();
    gl.enable(gl.SCISSOR_TEST);
    gl.viewport(0, 0, 1, 1);
    gl.scissor(0, 0, 1, 1);
    this.renderer.state.viewport.width = null;
    v.uniforms.uAlpha.value = 0;
    v.mesh.draw();
    gl.disable(gl.SCISSOR_TEST);
    v.ready = true;
    this.dirty = true;
  }

  private tick(time: number) {
    if (!this.ok) return;
    const dt = Math.min(0.05, Math.max(0, time - this.last));
    this.last = time;
    const gl = this.gl;
    const dpr = this.renderer.dpr;
    const W = gl.canvas.width;
    const H = gl.canvas.height;
    const vw = this.renderer.width;
    const vhh = this.renderer.height;
    const live: [StageView, Rect][] = [];
    let animating = false;
    for (const v of this.views) {
      if (!v.ready) continue;
      const r = v.rect();
      if (!r || r.w < 1 || r.h < 1 || r.x >= vw || r.y >= vhh || r.x + r.w <= 0 || r.y + r.h <= 0) continue;
      if (v.frame?.(time, dt, r)) animating = true;
      live.push([v, r]);
    }
    if (!live.length) {
      this.drawing = false;
      if (!this.cleared) {
        this.renderer.bindFramebuffer();
        gl.viewport(0, 0, W, H);
        this.renderer.state.viewport.width = null;
        gl.clear(gl.COLOR_BUFFER_BIT);
        this.cleared = true;
      }
      return;
    }
    // rectangles follow scroll: any visible view redraws every tick it is on screen
    this.drawing = true;
    this.dirty = false;
    this.cleared = false;
    void animating;
    for (const [v, r] of live) v.pre?.(r);
    this.renderer.bindFramebuffer();
    gl.disable(gl.SCISSOR_TEST);
    gl.viewport(0, 0, W, H);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST);
    for (const [v, r] of live) {
      const x = Math.round(r.x * dpr);
      const y = Math.round(r.y * dpr);
      const w = Math.round(r.w * dpr);
      const h = Math.round(r.h * dpr);
      gl.viewport(x, H - y - h, w, h);
      const c = r.clip ?? r;
      const cx = Math.round(c.x * dpr), cy = Math.round(c.y * dpr), cw = Math.round(c.w * dpr), ch = Math.round(c.h * dpr);
      const sx0 = Math.max(0, cx, x), sx1 = Math.min(W, cx + cw, x + w);
      const sy0 = Math.max(0, H - cy - ch, H - y - h), sy1 = Math.min(H, H - cy, H - y);
      if (sx1 <= sx0 || sy1 <= sy0) continue;
      gl.scissor(sx0, sy0, sx1 - sx0, sy1 - sy0);
      v.uniforms.uRes.value = [W, H];
      v.uniforms.uRect.value = [x, y, w, h];
      v.uniforms.uTime.value = time;
      v.mesh.draw();
    }
    gl.disable(gl.SCISSOR_TEST);
    this.renderer.state.viewport.width = null;
  }
}

export const stage = new Stage();
export { idle };
