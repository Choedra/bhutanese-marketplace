/**
 * Settings for the Druk (Thunder Dragon) floating beside the home page headline. It shows on
 * desktop only: below `minWidthPx` it is not shown or downloaded at all.
 */
export const DRUK = {
  image: "/brand/druk.webp",

  /** The dragon only shows on windows at least this wide. */
  minWidthPx: 900,

  /** Dragon width as a fraction of the window width, capped in pixels. */
  size: { width: 0.24, maxPx: 360 },

  /**
   * Where it floats: x across the whole window width, y down the hero section (0 = top,
   * 1 = bottom). It sits beside the headline, on the right.
   */
  position: { x: 0.79, y: 0.3 },

  /** How long it takes to fade in, in milliseconds. */
  fadeInMs: 1000,

  /** How far it drifts up and down as it floats, in pixels. */
  floatPx: 7,

  /** The gentle ripple that runs through the body, from head to tail. */
  ripple: {
    slices: 48,
    /** Height of the ripple as a fraction of the dragon's height. */
    amount: 0.014,
    /** Body lengths per wave, and how fast it travels (radians per second). */
    wavelength: 0.9,
    speed: 3.4,
  },

  /** The odd golden spark drifting off the tail. Set `enabled: false` to turn them off. */
  sparks: { enabled: true, perSecond: 4, lifeMs: 1500 },

  /** Every so often a golden light sweeps along the scales, tail to head. */
  shimmer: { enabled: true, firstAfterMs: 2500, everyMs: 9000, durationMs: 2000, color: "#e8920c" },

  /** The dragon leans slightly towards the mouse. */
  follow: { strength: 0.05, maxPx: 40, easing: 1.6 },

  /** Flag colours for the glow and the sparks. */
  colors: { saffron: "#f8b52b", orange: "#ee6f2d", white: "#ffffff" },
} as const;
