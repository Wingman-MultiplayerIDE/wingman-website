import localFont from 'next/font/local';

// Self-hosted. Switzer + Boska: ITF Free Font License v2.0 (Fontshare). Others: SIL OFL 1.1.
export const switzer = localFont({
  src: [
    { path: './fonts/switzer-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/switzer-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/switzer-600-normal.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-switzer',
  display: 'swap',
});

export const boska = localFont({
  src: [
    { path: './fonts/boska-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/boska-400-italic.woff2', weight: '400', style: 'italic' },
    { path: './fonts/boska-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-boska',
  display: 'swap',
  preload: false,
});

export const bigShoulders = localFont({
  src: [{ path: './fonts/bigshoulders-var.woff2', weight: '100 900', style: 'normal' }],
  variable: '--font-bigshoulders',
  // 'block': the hero headline is the LCP element; painting it in a narrower fallback and then
  // re-rendering it at handoff (SplitText) would log a second, later LCP entry.
  display: 'block',
});

export const unbounded = localFont({
  src: [{ path: './fonts/unbounded-200_900-normal.woff2', weight: '200 900', style: 'normal' }],
  variable: '--font-unbounded',
  display: 'swap',
  preload: false,
});

export const silkscreen = localFont({
  src: [
    { path: './fonts/silkscreen-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/silkscreen-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-silkscreen',
  display: 'swap',
  preload: false,
});

export const jetbrains = localFont({
  src: [{ path: './fonts/jetbrainsmono-var.woff2', weight: '100 800', style: 'normal' }],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const fontVars = [switzer, boska, bigShoulders, unbounded, silkscreen, jetbrains].map((f) => f.variable).join(' ');
