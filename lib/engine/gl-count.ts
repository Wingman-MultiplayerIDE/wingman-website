// Counts live WebGL contexts (DESIGN.md §3 budget: ≤2 live, 1 animating). Installed before any
// context exists. Exposes window.__wmGL() (live) and window.__wmGLInfo() ({live, animating}) for
// Playwright QA; logs every change in dev.
type Ctx = WebGLRenderingContext | WebGL2RenderingContext;

export function installGLCounter() {
  if (typeof window === 'undefined' || (window as unknown as { __wmGL?: unknown }).__wmGL) return;
  const live = new Set<Ctx>();
  const orig = HTMLCanvasElement.prototype.getContext;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (HTMLCanvasElement.prototype as any).getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ctx = (orig as any).call(this, type, ...rest);
    if (ctx && (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl')) live.add(ctx as Ctx);
    return ctx;
  };
  let last = -1;
  const count = () => {
    let n = 0;
    live.forEach((c) => {
      if (c.isContextLost() || !(c.canvas as HTMLCanvasElement).isConnected) live.delete(c);
      else n++;
    });
    return n;
  };
  // Only the HeroStage animates (it draws while one of its views is on screen). The second
  // context, Paper's dither canvas in Budgets, renders a single frame (speed 0).
  const animating = () => ((window as unknown as { __wmStage?: { drawing: boolean } }).__wmStage?.drawing ? 1 : 0);
  const w = window as unknown as { __wmGL: () => number; __wmGLInfo: () => { live: number; animating: number } };
  w.__wmGL = count;
  w.__wmGLInfo = () => ({ live: count(), animating: animating() });
  if (process.env.NODE_ENV !== 'production') {
    let lastA = -1;
    setInterval(() => {
      const n = count();
      const a = animating();
      if (n !== last || a !== lastA) console.info(`[wingman] WebGL contexts: ${n} live (budget 2) · ${a} animating (budget 1)`);
      last = n;
      lastA = a;
    }, 1000);
  }
}
