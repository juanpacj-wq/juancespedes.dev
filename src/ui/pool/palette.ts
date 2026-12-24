import { cssColor, type Palette } from './pool';

/** The colours of a pool, read from the design tokens its stylesheet assigns to it. */
export const poolPalette = (element: Element): Palette => ({
  ground: cssColor(element, '--pool-ground'),
  tint: cssColor(element, '--pool-tint'),
  ink: cssColor(element, '--pool-ink'),
  code: cssColor(element, '--pool-code'),
  glint: cssColor(element, '--pool-glint'),
  shallow: cssColor(element, '--pool-shallow'),
  shadow: cssColor(element, '--pool-shadow'),
});
