export interface SmallStarSpec {
  /** Position along left-to-right baseline: 0 = left endpoint, 1 = right endpoint */
  t: number;
  /** Perpendicular offset: positive = screen-top (above line), negative = screen-bottom (below line) */
  n: number;
}

export interface ExtraSegmentSpec {
  from: [number, number];
  to: [number, number];
}

export interface GlyphSpec {
  char: string;
  isVowel: boolean;
  /** Whether the main baseline is single, double (V), or slashed (W) */
  baseline: 'single' | 'double' | 'slashed';
  /** Smallest in-between modifier stars (locked to the segment) */
  smallStars: SmallStarSpec[];
  /** Additional geometric constellation strokes (B, C, H, P, Q) */
  extraSegments?: ExtraSegmentSpec[];
  /** Short human-readable description for the alphabet legend */
  description: string;
}

export const ASTRONYMIC_ALPHABET: Record<string, GlyphSpec> = {
  A: {
    char: 'A',
    isVowel: true,
    baseline: 'single',
    smallStars: [],
    description: 'Plain line, no inner stars',
  },
  B: {
    char: 'B',
    isVowel: false,
    baseline: 'single',
    smallStars: [{ t: 0.5, n: 1.05 }],
    extraSegments: [
      { from: [0, 0], to: [0.5, 1.05] },
      { from: [0.5, 1.05], to: [1, 0] },
    ],
    description: 'Peaked triangle above',
  },
  C: {
    char: 'C',
    isVowel: false,
    baseline: 'single',
    smallStars: [{ t: 0.5, n: -1.05 }],
    extraSegments: [
      { from: [0, 0], to: [0.5, -1.05] },
      { from: [0.5, -1.05], to: [1, 0] },
    ],
    description: 'Inverted triangle below',
  },
  D: {
    char: 'D',
    isVowel: false,
    baseline: 'single',
    smallStars: [
      { t: 0.33, n: 0.56 },
      { t: 0.67, n: 0.56 },
      { t: 0.33, n: -0.56 },
      { t: 0.67, n: -0.56 },
    ],
    description: '2 stars above, 2 stars below',
  },
  E: {
    char: 'E',
    isVowel: true,
    baseline: 'single',
    smallStars: [{ t: 0.5, n: 0.56 }],
    description: '1 star above center',
  },
  F: {
    char: 'F',
    isVowel: false,
    baseline: 'single',
    smallStars: [
      { t: 0.67, n: 0.56 },
      { t: 0.33, n: -0.56 },
    ],
    description: '1 top-right, 1 bottom-left',
  },
  G: {
    char: 'G',
    isVowel: false,
    baseline: 'single',
    smallStars: [
      { t: 0.28, n: -0.56 },
      { t: 0.5, n: -0.56 },
      { t: 0.72, n: -0.56 },
    ],
    description: '3 stars below',
  },
  H: {
    char: 'H',
    isVowel: false,
    baseline: 'single',
    smallStars: [
      { t: 0.3, n: 0.96 },
      { t: 0.7, n: 0.96 },
    ],
    extraSegments: [
      { from: [0, 0], to: [0.3, 0.96] },
      { from: [0.3, 0.96], to: [0.7, 0.96] },
      { from: [0.7, 0.96], to: [1, 0] },
    ],
    description: 'Trapezoid arch above',
  },
  I: {
    char: 'I',
    isVowel: true,
    baseline: 'single',
    smallStars: [{ t: 0.5, n: -0.56 }],
    description: '1 star below center',
  },
  J: {
    char: 'J',
    isVowel: false,
    baseline: 'single',
    smallStars: [{ t: 0.28, n: -0.56 }],
    description: '1 star bottom-left',
  },
  K: {
    char: 'K',
    isVowel: false,
    baseline: 'single',
    smallStars: [
      { t: 0.33, n: 0.56 },
      { t: 0.67, n: 0.56 },
      { t: 0.67, n: -0.56 },
    ],
    description: '2 stars above, 1 bottom-right',
  },
  L: {
    char: 'L',
    isVowel: false,
    baseline: 'single',
    smallStars: [
      { t: 0.67, n: 0.56 },
      { t: 0.33, n: -0.56 },
      { t: 0.67, n: -0.56 },
    ],
    description: '1 top-right, 2 stars below',
  },
  M: {
    char: 'M',
    isVowel: false,
    baseline: 'single',
    smallStars: [
      { t: 0.33, n: 0.56 },
      { t: 0.67, n: 0.56 },
      { t: 0.5, n: -0.56 },
    ],
    description: '2 stars above, 1 bottom-center',
  },
  N: {
    char: 'N',
    isVowel: false,
    baseline: 'single',
    smallStars: [
      { t: 0.5, n: 0.56 },
      { t: 0.33, n: -0.56 },
      { t: 0.67, n: -0.56 },
    ],
    description: '1 top-center, 2 stars below',
  },
  O: {
    char: 'O',
    isVowel: true,
    baseline: 'single',
    smallStars: [
      { t: 0.33, n: 0.56 },
      { t: 0.67, n: 0.56 },
    ],
    description: '2 stars above',
  },
  P: {
    char: 'P',
    isVowel: false,
    baseline: 'single',
    smallStars: [
      { t: 0.5, n: 1.12 },
      { t: 0.5, n: 0.44 },
    ],
    extraSegments: [
      { from: [0, 0], to: [0.5, 1.12] },
      { from: [0.5, 1.12], to: [1, 0] },
    ],
    description: 'Triangle above with inner star',
  },
  Q: {
    char: 'Q',
    isVowel: false,
    baseline: 'single',
    smallStars: [
      { t: 0.5, n: -1.12 },
      { t: 0.5, n: -0.44 },
    ],
    extraSegments: [
      { from: [0, 0], to: [0.5, -1.12] },
      { from: [0.5, -1.12], to: [1, 0] },
    ],
    description: 'Triangle below with inner star',
  },
  R: {
    char: 'R',
    isVowel: false,
    baseline: 'single',
    smallStars: [
      { t: 0.5, n: 0.56 },
      { t: 0.5, n: -0.56 },
    ],
    description: '1 top-center, 1 bottom-center',
  },
  S: {
    char: 'S',
    isVowel: false,
    baseline: 'single',
    smallStars: [
      { t: 0.3, n: 0.56 },
      { t: 0.58, n: -0.56 },
      { t: 0.78, n: -0.56 },
    ],
    description: '1 top-left, 2 bottom-right',
  },
  T: {
    char: 'T',
    isVowel: false,
    baseline: 'single',
    smallStars: [
      { t: 0.33, n: 0.56 },
      { t: 0.67, n: -0.56 },
    ],
    description: '1 top-left, 1 bottom-right',
  },
  U: {
    char: 'U',
    isVowel: true,
    baseline: 'single',
    smallStars: [
      { t: 0.33, n: -0.56 },
      { t: 0.67, n: -0.56 },
    ],
    description: '2 stars below',
  },
  V: {
    char: 'V',
    isVowel: false,
    baseline: 'double',
    smallStars: [],
    description: 'Double parallel line',
  },
  W: {
    char: 'W',
    isVowel: false,
    baseline: 'slashed',
    smallStars: [],
    description: 'Line with double slash (//)',
  },
  X: {
    char: 'X',
    isVowel: false,
    baseline: 'single',
    smallStars: [
      { t: 0.36, n: 0.56 },
      { t: 0.64, n: 0.56 },
      { t: 0.28, n: -0.56 },
      { t: 0.5, n: -0.56 },
      { t: 0.72, n: -0.56 },
    ],
    description: '2 stars above, 3 stars below',
  },
  Y: {
    char: 'Y',
    isVowel: false,
    baseline: 'single',
    smallStars: [
      { t: 0.33, n: 0.56 },
      { t: 0.33, n: -0.56 },
      { t: 0.67, n: -0.56 },
    ],
    description: '1 top-left, 2 stars below (L & R)',
  },
  Z: {
    char: 'Z',
    isVowel: false,
    baseline: 'single',
    smallStars: [
      { t: 0.28, n: 0.56 },
      { t: 0.5, n: 0.56 },
      { t: 0.72, n: 0.56 },
    ],
    description: '3 stars above',
  },
};

export const VOWEL_CHARS = ['A', 'E', 'I', 'O', 'U'] as const;
export const CONSONANT_CHARS = [
  'B', 'C', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'M', 'N',
  'P', 'Q', 'R', 'S', 'T', 'V', 'W', 'X', 'Y', 'Z',
] as const;
