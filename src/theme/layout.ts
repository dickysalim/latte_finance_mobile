export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

/** 12 for fields, buttons, notices and cards; full for search, chips and tabs; 8 for small marks. */
export const radius = {
  md: 8,
  lg: 12,
  /** Floating cards of Home and the lists behind it. */
  card: 20,
  /** The balance card. */
  hero: 28,
  full: 9999,
} as const;

export const shadows = {
  card: '0 1px 2px rgba(17, 24, 39, 0.05)',
  /** Under a list row, so it floats. No outline goes with it. */
  row: '0 3px 12px rgba(55, 31, 26, 0.11), 0 1px 3px rgba(55, 31, 26, 0.07)',
} as const;

export const motion = {
  fast: 150,
  /** Opening, closing and sliding. */
  quick: 180,
  base: 250,
  slow: 400,
} as const;

export const maxContentWidth = 440;
export const controlHeight = 48;
/** Anything pinned to the bottom of the screen sits this far above the bottom edge of the viewport. */
export const stickyBottom = 46;
