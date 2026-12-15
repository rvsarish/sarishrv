/**
 * Canvas colour source — the single authority for colours drawn on Canvas
 * 2D surfaces (PrincipleCompass, PointerGlow).
 *
 * Canvas cannot read CSS custom properties at module scope, so these
 * literals mirror `src/styles/foundations.css`. The token-parity test
 * (palette.test.ts) resolves each token from the real stylesheet and fails
 * on drift, which keeps this file honest without runtime cost.
 */
export const palette = {
  /** --accent */
  amber: '#d9a441',
  /** --accent-bright */
  amberBright: '#edbd68',
  /** --text */
  cream: '#f2f0e9',
  /** --trace */
  trace: '#5fc7db',
  /** --live */
  live: '#83dca7',
  /** --muted-dim */
  mutedDim: '#8e9693',
  /** --ink on the --bg surface, with canvas-safe alpha backing. */
  hubBacking: 'rgba(5, 8, 9, 0.72)',
  /** Pure white for the pointer dot; intentionally not a design token. */
  white: '#ffffff',
} as const;

/** Token names in foundations.css each palette entry mirrors (parity-tested). */
export const paletteTokens = {
  amber: '--accent',
  amberBright: '--accent-bright',
  cream: '--text',
  trace: '--trace',
  live: '--live',
  mutedDim: '--muted-dim',
} as const;
