import { openContext } from './gl';

let answer: boolean | null = null;

/**
 * Whether this visit gets the water: motion is welcome and a graphics card draws it. Asked once,
 * with a canvas that is thrown away, so a section can take its final height before its scene is
 * built and nothing moves later.
 */
export const canDrawWater = (): boolean => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (answer === null) {
    const gl = openContext(document.createElement('canvas'));
    answer = gl !== null;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return answer;
};
