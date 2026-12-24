import type { Pool } from './pool';

/** Letters lying on the water: they are drawn once on a canvas, and the pool moves them. */

export interface Line {
  readonly text: string;
  readonly x: number;
  /** The baseline. */
  readonly y: number;
  readonly size: number;
}

interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

const LEADING = 0.86;

const ways = (words: readonly string[], lines: number): string[][] => {
  if (lines === 1) return [[words.join(' ')]];
  return words
    .slice(0, words.length - lines + 1)
    .flatMap((_, index) =>
      ways(words.slice(index + 1), lines - 1).map((rest) => [
        words.slice(0, index + 1).join(' '),
        ...rest,
      ]),
    );
};

/**
 * Breaks a name into the lines that let it be the largest inside the box, so a short name is
 * enormous and a long one still fits.
 */
export const fitLines = (
  text: string,
  box: Box,
  font: CSSStyleDeclaration,
  most: number,
): readonly Line[] => {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return [];
  context.font = `${font.fontWeight} 100px ${font.fontFamily}`;
  context.letterSpacing = '-6px';
  const words = text.split(' ');
  let best: { size: number; lines: string[] } = { size: 0, lines: [text] };
  for (let count = 1; count <= Math.min(most, words.length); count += 1) {
    for (const lines of ways(words, count)) {
      const widest = Math.max(...lines.map((line) => context.measureText(line).width));
      const size = Math.min((box.width / widest) * 100, box.height / (count * LEADING));
      if (size > best.size * 1.04) best = { size, lines };
    }
  }
  return best.lines.map((line, index) => ({
    text: line,
    x: box.left,
    y: box.top + best.size * (0.74 + LEADING * index),
    size: best.size,
  }));
};

export const writeLines = (
  pool: Pool,
  lines: readonly Line[],
  font: { readonly fontWeight: string; readonly fontFamily: string },
): void => {
  const { width, height, scale } = pool.size;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.scale(scale, scale);
  context.fillStyle = 'white';
  for (const line of lines) {
    context.font = `${font.fontWeight} ${String(line.size)}px ${font.fontFamily}`;
    context.letterSpacing = `${String(-0.06 * line.size)}px`;
    context.fillText(line.text, line.x, line.y);
  }
  pool.write(canvas);
};

/** The lines of a heading of the page, measured where the page shows them. */
export const linesOf = (stage: HTMLElement, elements: readonly HTMLElement[]): readonly Line[] => {
  const context = document.createElement('canvas').getContext('2d');
  const box = stage.getBoundingClientRect();
  return elements.map((element) => {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    const size = parseFloat(style.fontSize);
    if (context) context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const measured = context?.measureText('x');
    // The line box centres the font's own box; the baseline follows from its ascent.
    const ascent = measured?.fontBoundingBoxAscent ?? size;
    const descent = measured?.fontBoundingBoxDescent ?? 0;
    return {
      text: element.textContent.trim(),
      x: rect.left - box.left,
      y: rect.top - box.top + (rect.height + ascent - descent) / 2,
      size,
    };
  });
};
