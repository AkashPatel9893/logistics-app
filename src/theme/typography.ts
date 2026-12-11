/**
 * The app's type scale, after Uber's Base typography 1.0. The classes live in global.css
 * (`text-heading-sm`, `text-label-md`, ...); this mirror gives code the sizes in points.
 *
 * - display: the largest, short branded moments.
 * - heading: titles and section headings.
 * - label: short, usually one-line UI text (rows, buttons, chips, prices).
 * - paragraph: text that can run to several lines; taller line height for reading.
 *
 * Use label-xs / paragraph-xs (12) sparingly, for tags and legal notes of at most 3 lines.
 */
export const TYPE_SCALE = {
  'display-lg': { size: 96, lineHeight: 112 },
  'display-md': { size: 52, lineHeight: 64 },
  'display-sm': { size: 44, lineHeight: 52 },
  'display-xs': { size: 36, lineHeight: 44 },
  'heading-xxl': { size: 40, lineHeight: 52 },
  'heading-xl': { size: 36, lineHeight: 44 },
  'heading-lg': { size: 32, lineHeight: 40 },
  'heading-md': { size: 28, lineHeight: 36 },
  'heading-sm': { size: 24, lineHeight: 32 },
  'heading-xs': { size: 20, lineHeight: 28 },
  'label-lg': { size: 18, lineHeight: 24 },
  'label-md': { size: 16, lineHeight: 20 },
  'label-sm': { size: 14, lineHeight: 18 },
  'label-xs': { size: 12, lineHeight: 16 },
  'paragraph-lg': { size: 18, lineHeight: 28 },
  'paragraph-md': { size: 16, lineHeight: 24 },
  'paragraph-sm': { size: 14, lineHeight: 20 },
  'paragraph-xs': { size: 12, lineHeight: 20 },
} as const;

export type TypeStyle = keyof typeof TYPE_SCALE;
