// ascii-magic-art (MIT) ships plain ESM without types; only the runtime pieces used in 08.
declare module 'ascii-magic-art/runtime/glyphs.js' {
  export const LOOKS: Record<string, { label: string; chars: string | null }>;
  export function ramp(chars: string): string[];
}
declare module 'ascii-magic-art/runtime/canvas.js' {
  type Frame = string | { text: string; color: string; palette?: Record<string, string> };
  export function renderTo(
    canvas: HTMLCanvasElement,
    frame: Frame,
    palette: Record<string, string>,
    opts: { width: number; height: number; bg?: string; ink?: string; fit?: 'contain' | 'cover'; margin?: number; look?: Record<string, unknown> },
  ): HTMLCanvasElement;
}
