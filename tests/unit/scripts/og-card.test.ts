import { describe, expect, it } from 'vitest';

import { cardSvg, oneLine, standing } from '../../../scripts/lib/og-card.mjs';

const picture = { data: Buffer.from('screen'), width: 600, height: 340 };
const card = (name: string) =>
  cardSvg({ name, caption: 'R&D <tools>', site: 'juancespedes.dev', picture });
const sizeOf = (svg: string) =>
  Number(/font-weight="600" font-size="([\d.]+)"/.exec(svg)?.[1] ?? Number.NaN);

describe('Open Graph card', () => {
  it('is a 1200 x 630 SVG with its text escaped', () => {
    const svg = card('Telemetry');
    expect(svg).toContain('viewBox="0 0 1200 630"');
    expect(svg).toContain('R&amp;D &lt;tools&gt;');
    expect(svg).toContain('juancespedes.dev');
  });

  it('sets a long name smaller, so it stays inside the card', () => {
    const short = sizeOf(card('Telemetry'));
    const long = sizeOf(card('Budget execution by contract and area'));
    expect(long).toBeLessThan(short);
    expect(long).toBeGreaterThan(40);
  });

  it('stands the picture on the water, twice: itself and its reflection', () => {
    const svg = card('Telemetry');
    expect(svg.match(/<image /g)).toHaveLength(2);
    expect(svg).toContain('scale(1 -1)');
  });

  it('keeps the proportions of a picture, wide or tall', () => {
    for (const ratio of [0.5, 1.6, 2.4]) {
      const size = standing(ratio);
      expect(size.width / size.height).toBeCloseTo(ratio, 1);
      expect(size.width).toBeLessThanOrEqual(760);
    }
  });

  it('cuts a caption between words, only when it is too long', () => {
    expect(oneLine('one two three', 20)).toBe('one two three');
    expect(oneLine('one two three', 11)).toBe('one two...');
  });
});
