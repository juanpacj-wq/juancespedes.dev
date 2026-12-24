/**
 * Something fixed on the screen takes the depth of whatever passes under it, so it always reads:
 * the header at the top, the chapters of a case at the bottom. `line` is where on the screen the
 * thing is.
 */
export const followDepth = (fixed: HTMLElement, line: () => number): void => {
  const places = [
    ...document.querySelectorAll<HTMLElement>('main [data-depth], footer[data-depth]'),
  ];
  if (places.length === 0) return;
  let frame = 0;
  const read = (): void => {
    frame = 0;
    const at = line();
    // The last one that contains the line is the innermost.
    const under = places.findLast((place) => {
      const box = place.getBoundingClientRect();
      return place !== fixed && box.top <= at && box.bottom > at;
    });
    const depth = under?.dataset.depth ?? 'night';
    if (fixed.dataset.depth !== depth) fixed.dataset.depth = depth;
  };
  const ask = (): void => {
    if (!frame) frame = requestAnimationFrame(read);
  };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask, { passive: true });
  // A scene can change depth without scrolling (the first screen, when the camera goes under).
  addEventListener('depth:change', ask);
  read();
};
