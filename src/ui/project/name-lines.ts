/**
 * How large a project's name can be, known when the page is built: the name fills the width of
 * the screen in one line, or in the few lines that let it be the largest on a phone. Measured from
 * the font's own widths, so the type has its size before the font arrives and nothing moves later.
 */

/** The widths of the display face at weight 500, in ems, by group of letters. */
const WIDTHS: readonly (readonly [string, number])[] = [
  ['ijlíI ', 0.22],
  ['ft', 0.31],
  ['rJ-', 0.38],
  ['ksxz', 0.51],
  ['BKPRSTEFL', 0.6],
  ['ACDHNV', 0.66],
  ['GO', 0.71],
  ['wM', 0.8],
  ['m', 0.85],
];
const OTHER = 0.56;
/** The names are set with this letter spacing. */
const SPACING = -0.06;
const LEADING = 0.86;
/** The box the name fits in on a phone, in units of its width. */
const TALL_HEIGHT = 0.62;

/** The width of a line, in ems. */
export const widthOf = (line: string): number =>
  Array.from(line).reduce(
    (sum, letter) =>
      sum + (WIDTHS.find(([letters]) => letters.includes(letter))?.[1] ?? OTHER) + SPACING,
    0,
  );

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

const widest = (lines: readonly string[]): number => Math.max(...lines.map(widthOf));

/** The lines of a name on a tall screen. */
export const nameLines = (name: string, most = 3): readonly string[] => {
  const words = name.split(/\s+/).filter(Boolean);
  let best = { size: 0, lines: [name] };
  for (let count = 1; count <= Math.min(most, words.length); count += 1) {
    for (const lines of ways(words, count)) {
      const size = Math.min(1 / widest(lines), TALL_HEIGHT / (count * LEADING));
      if (size > best.size * 1.04) best = { size, lines };
    }
  }
  return best.lines;
};

/** The font sizes that make the name as wide as the screen, as custom properties, in vw. */
export const nameSizes = (name: string): string => {
  const size = (width: number) => (100 / width).toFixed(2);
  return `--wide:${size(widthOf(name))};--tall:${size(widest(nameLines(name)))}`;
};
