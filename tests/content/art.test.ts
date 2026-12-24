import { join } from 'node:path';

import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

/*
 * The pictures the water is drawn with (src/assets/art/README.md). The engine lays the relief over
 * the painting and joins the flowers to their roots, so their proportions have to agree.
 */
const size = async (name: string) => {
  const { width, height } = await sharp(join(process.cwd(), 'src/assets/art', name)).metadata();
  return { width, height };
};

describe('the art of the site', () => {
  it('has a relief and a small copy with the proportions of the painting', async () => {
    const painting = await size('narcissus-surface-2000.webp');
    const ratio = painting.width / painting.height;
    for (const name of ['narcissus-surface-1200.webp', 'narcissus-relief.webp']) {
      const { width, height } = await size(name);
      expect(width / height, name).toBeCloseTo(ratio, 2);
    }
  });

  it.each(['a', 'b', 'c'])('has a bulb as wide as its flower (%s)', async (plant) => {
    const [up, down] = await Promise.all(
      ['up', 'down'].map((part) => size(`narcissi-${plant}-${part}.webp`)),
    );
    expect(down?.width).toBe(up?.width);
  });
});
