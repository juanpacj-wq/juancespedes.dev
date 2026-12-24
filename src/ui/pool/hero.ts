import { loadImage } from './gl';
import { attachPointer, clamp, runWhileSeen, smooth } from './pointer';
import { linesOf, writeLines } from './letters';
import { poolPalette } from './palette';
import { Pool } from './pool';

/**
 * The first screen: Caravaggio's Narcissus leans over water that is really there. The pointer
 * disturbs it, and where it was disturbed the reflection breaks into the code under it. Scrolling
 * lowers the camera into the water until the shallows fill the screen, and the next section
 * starts from that colour.
 *
 * The page is complete without this file: a still picture of the same scene and the name as text.
 */

const PAINTING_RATIO = 2000 / 1432;
/** Where Narcissus's face is in the painting, from its left side. */
const FACE = 0.31;

export const mountHero = async (root: HTMLElement): Promise<void> => {
  const stage = root.querySelector<HTMLElement>('[data-hero-stage]');
  const canvas = root.querySelector<HTMLCanvasElement>('[data-hero-canvas]');
  const fall = root.querySelector<HTMLElement>('[data-hero-drop]');
  const lines = [...root.querySelectorAll<HTMLElement>('[data-hero-line]')];
  if (!stage || !canvas) return;

  const pool = Pool.mount(canvas, poolPalette(root));
  if (!pool) return;
  const wide = canvas.clientWidth * Math.min(devicePixelRatio, 2) > 1300;
  const [surface, relief] = await Promise.all([
    loadImage((wide ? canvas.dataset.surface : canvas.dataset.surfaceSmall) ?? ''),
    loadImage(canvas.dataset.relief ?? ''),
    document.fonts.ready,
  ]);
  const plane = {
    picture: pool.upload(surface),
    relief: pool.upload(relief),
    x: 0,
    z: 1,
    width: 1,
    height: 1,
    sink: 0,
    light: 1,
    deep: 0.022,
    soft: 0.05,
  };
  pool.planes.push(plane);

  const layout = (): void => {
    pool.resize();
    const { aspect } = pool;
    const tall = aspect < 0.9;
    pool.camera = tall
      ? { horizon: 0.33, lens: 0.24, x: 0, z: 0, base: 0.57 }
      : { horizon: 0.38, lens: 0.25, x: 0, z: 0, base: 0.63 };
    plane.height = tall
      ? Math.min(0.5, (aspect * 1.34) / PAINTING_RATIO)
      : Math.min(0.66, aspect * 0.52);
    plane.width = plane.height * PAINTING_RATIO;
    plane.x = tall ? plane.width * 0.09 : Math.min(aspect * 0.12, (aspect - plane.width) / 2);
    pool.fit();
    const [first] = lines;
    if (first) writeLines(pool, linesOf(stage, lines), getComputedStyle(first));
  };
  pool.dim = 0.9;
  pool.mirrored = 0.9;
  pool.swell = 1.4;
  layout();
  pool.onQuality = layout;
  new ResizeObserver(layout).observe(canvas);

  const hand = attachPointer(pool, stage);
  let lamp = 0;

  /* ---------- The first drop ---------- */
  const late = getComputedStyle(root.querySelector('[data-hero-still]') ?? root).opacity !== '0';
  let opened = late ? 1 : 0;
  let openedAt = -1;
  pool.reveal = opened;
  const strike = (): void => {
    const [left, base, width] = pool.place(plane);
    const x = (left + width * FACE) / pool.aspect;
    const y = Math.min(0.95, base + 0.12);
    pool.revealFrom = [x * pool.aspect, y];
    const at = { x: x * canvas.clientWidth, y: y * canvas.clientHeight };
    const land = (): void => {
      pool.drop({ ...at, radius: 0.03, force: -0.3 });
      openedAt = 0;
      root.dataset.struck = '';
    };
    if (!fall) {
      land();
      return;
    }
    fall.style.left = `${String(at.x)}px`;
    const motion = fall.animate(
      [
        { translate: '-50% -12vh', opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { translate: `-50% ${String(at.y)}px`, opacity: 1 },
      ],
      { duration: 620, easing: 'cubic-bezier(0.55, 0, 1, 0.6)' },
    );
    motion.addEventListener('finish', land);
  };

  /* ---------- Every frame ---------- */
  let dive = 0;
  let look = { x: 0, y: 0 };
  let rain = 4;
  pool.onFrame = (_time, elapsed) => {
    const box = root.getBoundingClientRect();
    const span = Math.max(1, box.height - innerHeight);
    const wanted = clamp(-box.top / span);
    dive += (wanted - dive) * (1 - Math.exp(-elapsed * 11));
    pool.dive = smooth(0, 1, dive);
    pool.push = dive * 0.1;
    stage.style.setProperty('--dive', dive.toFixed(3));
    // Once the water has passed the top of the screen, what is over it is over the shallows.
    const depth = pool.dive > 0.88 ? 'shallow' : 'night';
    if (root.dataset.depth !== depth) {
      root.dataset.depth = depth;
      dispatchEvent(new Event('depth:change'));
    }
    if (openedAt >= 0 && opened < 1) {
      openedAt += elapsed;
      const t = clamp(openedAt / 2.1);
      opened = 1 - (1 - t) ** 2.2;
      pool.reveal = opened;
    }
    const ease = 1 - Math.exp(-elapsed * 4);
    look = {
      x: look.x + ((hand.x - 0.5) * 2 - look.x) * ease,
      y: look.y + ((hand.y - 0.5) * 2 - look.y) * ease,
    };
    pool.look = [look.x, look.y * 0.6];
    lamp += ((hand.over ? 1 : 0) - lamp) * ease;
    const [left, base, width, height] = pool.place(plane);
    pool.lamp = [
      (hand.x * pool.aspect - left) / width,
      (hand.y - (base - height)) / height,
      lamp * 0.85,
    ];
    // Left alone, the pool gets a drop now and then.
    rain -= elapsed;
    if (rain < 0 && dive < 0.5) {
      rain = 3.5 + Math.random() * 4;
      pool.drop({
        x: canvas.clientWidth * (0.12 + Math.random() * 0.76),
        y: canvas.clientHeight * (0.68 + Math.random() * 0.26),
        radius: 0.018,
        force: -0.05 - Math.random() * 0.04,
      });
    }
  };

  runWhileSeen(pool, stage);
  root.dataset.live = '';
  requestAnimationFrame(strike);
};
