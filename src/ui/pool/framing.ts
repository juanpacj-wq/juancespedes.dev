/**
 * Where a screen stands in the water. The gallery and the top of a case study frame it the same
 * way, so opening a case leaves the screen where it was. The stylesheets repeat these numbers for
 * the still version of the case (case-study-hero.css).
 */
export interface Framing {
  readonly tall: boolean;
  readonly camera: { readonly horizon: number; readonly lens: number; readonly base: number };
  /** The box a screen fits in, in screen heights. */
  readonly width: number;
  readonly height: number;
}

export const framing = (aspect: number): Framing => {
  const tall = aspect < 0.9;
  return tall
    ? { tall, camera: { horizon: 0.24, lens: 0.2, base: 0.44 }, width: aspect * 0.92, height: 0.36 }
    : {
        tall,
        camera: { horizon: 0.37, lens: 0.27, base: 0.64 },
        width: aspect * 0.62,
        height: 0.545,
      };
};

/** The largest size of a picture inside the box, with its own proportions. */
export const contain = (
  { width, height }: Framing,
  ratio: number,
): { readonly width: number; readonly height: number } => {
  const across = Math.min(width, height * ratio);
  return { width: across, height: across / ratio };
};
