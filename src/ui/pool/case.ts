import { contain, framing } from './framing';
import { linesOf, writeLines } from './letters';
import { poolPalette } from './palette';
import { attachPointer, clamp, runWhileSeen, smooth } from './pointer';
import { Pool, type Plane } from './pool';

/**
 * The top of a case study: the screen the visitor opened, still standing in the water of the
 * gallery, with the name of the project over its reflection. Reading on, it goes under and the
 * page comes over it.
 *
 * The page already shows the screenshot and the name (ProjectArticle.astro); this draws the same
 * picture over them with water that moves.
 */
export const mountCase = async (root: HTMLElement): Promise<void> => {
  const stage = root.querySelector<HTMLElement>('[data-case-stage]');
  const canvas = root.querySelector<HTMLCanvasElement>('[data-case-canvas]');
  const picture = root.querySelector<HTMLImageElement>('[data-case-screen] img');
  const name = [...root.querySelectorAll<HTMLElement>('[data-case-line]')];
  const [first] = name;
  if (!stage || !canvas || !picture || !first) return;

  const pool = Pool.mount(canvas, poolPalette(root));
  if (!pool) return;
  await Promise.all([picture.decode(), document.fonts.ready]);

  const plane: Plane = {
    picture: pool.upload(picture),
    relief: null,
    x: 0,
    z: 1,
    width: 1,
    height: 1,
    sink: 0,
    light: 1,
    deep: 0,
    soft: 0,
  };
  pool.planes.push(plane);
  // A screen meets the water in a line that catches the light; a plant does not.
  if (!('bare' in canvas.dataset)) pool.front = plane;
  pool.dim = 3.6;
  pool.mirrored = 0.62;
  pool.swell = 3.4;
  pool.grain = 0.035;

  const layout = (): void => {
    pool.resize();
    const frame = framing(pool.aspect);
    pool.camera = { ...pool.camera, ...frame.camera };
    Object.assign(plane, contain(frame, picture.naturalWidth / picture.naturalHeight));
    pool.fit();
    writeLines(pool, linesOf(stage, name), getComputedStyle(first));
  };
  layout();
  pool.onQuality = layout;
  new ResizeObserver(layout).observe(canvas);

  const hand = attachPointer(pool, stage);
  let look = 0;
  let gone = 0;
  let rain = 0.4;
  pool.onFrame = (_time, elapsed) => {
    const wanted = clamp(-root.getBoundingClientRect().top / innerHeight);
    gone += (wanted - gone) * (1 - Math.exp(-elapsed * 10));
    plane.sink = smooth(0.08, 0.9, gone);
    pool.contact = 1 - plane.sink;
    pool.inkOn = 1 - smooth(0.1, 0.55, gone);
    look += ((hand.x - 0.5) * 2 - look) * (1 - Math.exp(-elapsed * 4));
    pool.camera.x = look * 0.022;
    pool.camera.z = gone * 0.16;
    rain -= elapsed;
    if (rain < 0 && gone < 0.6) {
      rain = 4 + Math.random() * 4;
      pool.drop({
        x: canvas.clientWidth * (0.2 + Math.random() * 0.6),
        y: canvas.clientHeight * (pool.camera.base + 0.05 + Math.random() * 0.2),
        radius: 0.02,
        force: -0.09,
      });
    }
  };
  runWhileSeen(pool, stage);
  root.dataset.live = '';
};
