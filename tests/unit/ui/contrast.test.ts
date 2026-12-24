import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/*
 * Reads the color tokens straight from the stylesheet, so this test breaks the moment a token
 * change drops a text/background pair below WCAG 2.2 AA at any depth of the water (ADR 0035).
 */

const css = readFileSync(join(process.cwd(), 'src/ui/styles/global.css'), 'utf8');

const tokensOf = (block: string): [string, string][] =>
  [...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/gi)].flatMap(([, name, value]) =>
    name && value ? [[name, value] as [string, string]] : [],
  );

// The night is the first :root block; every other depth says only what it changes.
const night = new Map(tokensOf(/:root \{([^}]*)\}/.exec(css)?.[1] ?? ''));
const depths = new Map([['night', night]]);
for (const [, depth, block] of css.matchAll(/^\[data-depth='(\w+)'\] \{([^}]*)\}/gm)) {
  if (depth && block) depths.set(depth, new Map([...night, ...tokensOf(block)]));
}

const channel = (value: number): number => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.2126 * channel(r ?? 0) + 0.7152 * channel(g ?? 0) + 0.0722 * channel(b ?? 0);
};

const contrast = (a: string, b: string): number => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((high ?? 0) + 0.05) / ((low ?? 0) + 0.05);
};

const color = (depth: string, name: string): string => {
  const token = depths.get(depth)?.get(name);
  if (!token) throw new Error(`token --${name} not found at depth ${depth}`);
  return token;
};

type Pair = readonly [foreground: string, background: string, minimum: number];

/** 4.5 for text, 3 for non-text UI (WCAG 1.4.11). At every depth: */
const EVERYWHERE: readonly Pair[] = [
  ['ink', 'canvas', 4.5],
  ['canvas', 'ink', 4.5],
  ['muted', 'canvas', 4.5],
  ['accent-ink', 'canvas', 4.5],
];

/** Where panels, forms and notes live. */
const WITH_SURFACES: readonly Pair[] = [
  ['ink', 'surface', 4.5],
  ['ink', 'surface-raised', 4.5],
  ['ink', 'frame', 4.5],
  ['muted', 'surface', 4.5],
  ['muted', 'surface-raised', 4.5],
  ['subtle', 'canvas', 4.5],
  ['subtle', 'surface', 4.5],
  ['subtle', 'frame', 4.5],
  ['accent-ink', 'surface', 4.5],
  ['on-accent', 'accent', 4.5],
  ['success', 'surface-raised', 3],
  ['success', 'canvas', 3],
  ['success', 'surface', 3],
  ['line-strong', 'canvas', 1.3],
];

const CASES = [...depths.keys()].flatMap((depth) =>
  [...EVERYWHERE, ...(/^\d$/.test(depth) ? [] : WITH_SURFACES)].map(
    (pair) => [depth, ...pair] as const,
  ),
);

describe('color tokens', () => {
  it('reads every depth of the water', () => {
    expect(new Set(depths.keys())).toEqual(
      new Set(['night', 'shallow', 'bank', '1', '2', '3', '4', '5', '6']),
    );
    expect(css).not.toContain('light-dark(');
  });

  it.each(CASES)('at %s, %s on %s meets %d:1', (depth, foreground, background, minimum) => {
    const ratio = contrast(color(depth, foreground), color(depth, background));
    expect(ratio, `${foreground} on ${background}: ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(
      minimum,
    );
  });

  it('computes the reference ratios correctly', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 1);
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
  });
});
