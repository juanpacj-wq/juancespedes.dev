import { describe, expect, it } from 'vitest';

import { contain, framing } from '../../../src/ui/pool/framing';
import { nameLines, nameSizes, widthOf } from '../../../src/ui/project/name-lines';

describe('the name of a project on the water', () => {
  it('keeps every word, in order, in at most three lines', () => {
    const name = 'Budget execution by contract and area';
    const lines = nameLines(name);
    expect(lines.join(' ')).toBe(name);
    expect(lines.length).toBeLessThanOrEqual(3);
  });

  it('leaves a single word on a single line', () => {
    expect(nameLines('Telemetry')).toEqual(['Telemetry']);
  });

  it('breaks where the letters can be largest', () => {
    const name = 'Portal corporativo';
    const lines = nameLines(name);
    expect(lines).toEqual(['Portal', 'corporativo']);
    expect(Math.max(...lines.map(widthOf))).toBeLessThan(widthOf(name));
  });

  it('gives a longer name a smaller size', () => {
    const wide = (name: string) => Number(/--wide:([\d.]+)/.exec(nameSizes(name))?.[1]);
    expect(wide('Portal corporativo')).toBeLessThan(wide('Portal'));
  });
});

describe('the frame of a screen in the water', () => {
  it.each([
    ['a wide screen', 1.78],
    ['a phone', 0.46],
  ])('fits any screenshot without stretching it on %s', (_name, aspect) => {
    const frame = framing(aspect);
    for (const ratio of [0.6, 1.6, 1.78, 2.4]) {
      const { width, height } = contain(frame, ratio);
      expect(width / height).toBeCloseTo(ratio, 3);
    }
  });
});
