import type { Pool } from './pool';

export interface Hand {
  /** Where the pointer is on the stage, 0 to 1 each way; it rests where it left. */
  x: number;
  y: number;
  /** A mouse is over the stage (a finger only passes). */
  over: boolean;
}

/** Lets the pointer touch the water: a stroke leaves a wake, a press drops a stone. */
export const attachPointer = (pool: Pool, stage: HTMLElement): Hand => {
  const hand: Hand = { x: 0.5, y: 0.3, over: false };
  let last: { x: number; y: number } | null = null;
  const at = (event: PointerEvent): { x: number; y: number; box: DOMRect } => {
    const box = stage.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top, box };
  };
  stage.addEventListener(
    'pointermove',
    (event) => {
      const { x, y, box } = at(event);
      if (last) {
        // A fast stroke is a line of small pushes, not a few far apart.
        const length = Math.hypot(x - last.x, y - last.y);
        const pushes = Math.min(6, Math.ceil(length / 14));
        for (let i = 1; i <= pushes; i += 1) {
          pool.drop({
            x: last.x + ((x - last.x) * i) / pushes,
            y: last.y + ((y - last.y) * i) / pushes,
            radius: 0.013,
            force: -0.012 * Math.min(1, length / 30),
          });
        }
      }
      last = { x, y };
      hand.x = x / box.width;
      hand.y = y / box.height;
      hand.over = event.pointerType === 'mouse';
    },
    { passive: true },
  );
  stage.addEventListener('pointerleave', () => {
    last = null;
    hand.over = false;
  });
  stage.addEventListener('pointerdown', (event) => {
    const { x, y } = at(event);
    pool.drop({ x, y, radius: 0.026, force: -0.1 });
  });
  return hand;
};

/** Runs the pool only while its stage is on the screen and the tab is the one being looked at. */
export const runWhileSeen = (pool: Pool, stage: HTMLElement): void => {
  let seen = false;
  const sync = (): void => {
    if (seen && !document.hidden) pool.start();
    else pool.stop();
  };
  new IntersectionObserver((entries) => {
    seen = entries.at(-1)?.isIntersecting ?? false;
    sync();
  }).observe(stage);
  document.addEventListener('visibilitychange', sync);
};

export const clamp = (value: number, min = 0, max = 1): number =>
  Math.min(max, Math.max(min, value));

export const smooth = (from: number, to: number, value: number): number => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
