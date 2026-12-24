import { contain, framing } from './framing';
import { loadImage } from './gl';
import { poolPalette } from './palette';
import { attachPointer, clamp, runWhileSeen, smooth } from './pointer';
import { Pool, type Plane } from './pool';
import { fitLines, writeLines } from './letters';

/**
 * The projects as a flooded gallery: every screen stands in the same dark water, one behind the
 * other, and scrolling walks the camera along them. The one in front has its name lying on the
 * water; when the camera reaches it, it goes under and the next one is there.
 *
 * The markup is a list of links with their screenshots (GallerySection.astro). That list is what
 * a phone without a graphics card, reduced motion and no JavaScript get; here it becomes the
 * index of the gallery, and it stays the way in for the keyboard and for screen readers.
 */

/** Distance between two screens, and the extra step from one area of work to the next. */
const STEP = 1.3;
const AREA_STEP = 0.9;
/** How far each screen stands to the right of the one before it: closer on a narrow screen, where
 * the next one would wait out of sight. */
const ASIDE = { wide: 1.16, tall: 0.5 };
/** The part of the scroll of each project where the camera rests on it. */
const HOLD = 0.36;

interface Stop {
  readonly item: HTMLElement;
  readonly link: HTMLAnchorElement;
  readonly area: string;
  readonly name: string;
  readonly source: string;
  readonly ratio: number;
  readonly plane: Plane;
  asked: boolean;
  lit: number;
}

export const mountGallery = (root: HTMLElement): boolean => {
  const stage = root.querySelector<HTMLElement>('[data-gallery-stage]');
  const canvas = root.querySelector<HTMLCanvasElement>('[data-gallery-canvas]');
  const door = root.querySelector<HTMLAnchorElement>('[data-gallery-door]');
  const caption = root.querySelector<HTMLElement>('[data-gallery-caption]');
  const items = [...root.querySelectorAll<HTMLElement>('[data-gallery-item]')];
  if (!stage || !canvas || !door || !caption || items.length === 0) return false;

  const pool = Pool.mount(canvas, poolPalette(root));
  if (!pool) return false;

  let area = '';
  let depth = 1 - STEP;
  const stops: Stop[] = items.flatMap((item) => {
    const link = item.querySelector('a');
    if (!link) return [];
    const own = item.dataset.area ?? '';
    depth += STEP + (area && own !== area ? AREA_STEP : 0);
    area = own;
    const plane: Plane = {
      picture: null,
      relief: null,
      x: 0,
      z: depth,
      width: 1,
      height: 1,
      sink: 0,
      light: 1,
      deep: 0,
      soft: 0,
    };
    pool.planes.push(plane);
    return [
      {
        item,
        link,
        area: own,
        name: item.dataset.name ?? '',
        source: item.dataset.picture ?? '',
        ratio: Number(item.dataset.ratio) || 1.6,
        plane,
        asked: false,
        lit: 0,
      },
    ];
  });
  const last = stops.length - 1;
  const areas = [...root.querySelectorAll<HTMLAnchorElement>('[data-gallery-area]')];

  /** Asks for a screenshot once; it lights up when it arrives. */
  const ask = (stop: Stop): void => {
    if (stop.asked || !stop.source) return;
    stop.asked = true;
    void loadImage(stop.source).then((image) => {
      stop.plane.picture = pool.upload(image);
    });
  };

  /* ---------- Where the scroll is ---------- */
  const span = (): number => Math.max(1, root.offsetHeight - innerHeight);
  const scrolled = (): number =>
    clamp(-root.getBoundingClientRect().top / span()) * Math.max(1, last);
  const settle = (raw: number): number => {
    const step = Math.min(Math.floor(raw), last);
    return step + smooth(HOLD, 1, raw - step);
  };
  const topOf = (index: number): number =>
    root.getBoundingClientRect().top +
    scrollY +
    (span() * (index + HOLD * 0.5)) / Math.max(1, last);
  const go = (index: number, behavior: ScrollBehavior): void => {
    scrollTo({ top: topOf(clamp(index, 0, last)), behavior });
  };

  /* ---------- The name on the water ---------- */
  let active = -1;
  let written = -1;
  let ink = 0;
  let tall = false;
  const write = (index: number): void => {
    const stop = stops[index];
    if (!stop) return;
    const { clientWidth: width, clientHeight: height } = canvas;
    const gutter = caption.offsetLeft;
    const box = {
      left: gutter,
      top: height * (pool.camera.base + (tall ? 0.05 : 0.045)),
      width: width - gutter * 2,
      height: height * (tall ? 0.27 : 0.205),
    };
    const font = getComputedStyle(caption);
    writeLines(pool, fitLines(stop.name, box, font, tall ? 3 : 2), font);
    written = index;
  };

  const mark = (index: number): void => {
    if (index === active) return;
    active = index;
    const stop = stops[index];
    if (!stop) return;
    for (const each of stops) {
      if (each === stop) each.link.setAttribute('aria-current', 'true');
      else each.link.removeAttribute('aria-current');
    }
    for (const each of areas) {
      each.toggleAttribute('data-current', each.dataset.galleryArea === stop.area);
    }
    door.href = stop.link.href;
    for (const line of caption.querySelectorAll<HTMLElement>('[data-of]')) {
      line.toggleAttribute('data-current', line.dataset.of === stop.item.dataset.slug);
    }
  };

  const layout = (): void => {
    pool.resize();
    const frame = framing(pool.aspect);
    tall = frame.tall;
    pool.camera = { ...pool.camera, ...frame.camera };
    pool.reach = 2.2;
    stops.forEach(({ plane, ratio }, index) => {
      plane.x = index * (tall ? ASIDE.tall : ASIDE.wide);
      Object.assign(plane, contain(frame, ratio));
    });
    pool.fit();
    if (active >= 0) write(active);
  };
  pool.dim = 3.6;
  pool.mirrored = 0.62;
  pool.swell = 3.4;
  pool.grain = 0.035;
  layout();
  pool.onQuality = layout;
  new ResizeObserver(layout).observe(canvas);

  const hand = attachPointer(pool, stage);

  /* ---------- Every frame ---------- */
  let shown = settle(scrolled());
  let look = { x: 0, y: 0 };
  let speed = 0;
  let wake = 0;
  mark(Math.round(shown));
  write(active);
  pool.onFrame = (_time, elapsed) => {
    const target = settle(scrolled());
    const before = shown;
    shown += (target - shown) * (1 - Math.exp(-elapsed * 7.5));
    speed = elapsed > 0 ? Math.abs(shown - before) / elapsed : 0;
    const step = Math.min(Math.floor(shown), last);
    const here = stops[step]?.plane;
    const next = stops[Math.min(step + 1, last)]?.plane;
    if (!here || !next) return;
    const t = shown - step;
    const ease = 1 - Math.exp(-elapsed * 4);
    look = {
      x: look.x + ((hand.x - 0.5) * 2 - look.x) * ease,
      y: look.y + ((hand.y - 0.5) * 2 - look.y) * ease,
    };
    pool.camera.x = here.x + (next.x - here.x) * t + look.x * 0.022;
    pool.camera.z = here.z + (next.z - here.z) * t - 1;

    const focus = Math.round(shown);
    mark(focus);
    stops.forEach((stop, index) => {
      const { plane } = stop;
      const away = plane.z - pool.camera.z;
      if (index >= step - 1 && index <= step + 4) ask(stop);
      // Past the camera it goes under; far away it is only a light on the water.
      plane.sink = away < 1 ? smooth(0.96, 0.5, away) * 1.02 : 0;
      // A screenshot that has just arrived lights up instead of appearing.
      stop.lit = plane.picture ? Math.min(1, stop.lit + elapsed * 2.2) : 0;
      plane.light = stop.lit * Math.exp(-Math.max(0, away - 1) * 0.62);
    });
    pool.front = stops[focus]?.plane ?? null;
    pool.contact = (pool.front?.light ?? 0) * (1 - (pool.front?.sink ?? 0));

    // The name leaves with its screen and the next one comes up once the camera slows down.
    const still = 1 - smooth(0.05, 0.3, Math.abs(shown - focus));
    const wanted = written === focus ? still : 0;
    ink += (wanted - ink) * (1 - Math.exp(-elapsed * (wanted > ink ? 5 : 12)));
    if (written !== focus && ink < 0.04) {
      write(focus);
      pool.drop({
        x: canvas.clientWidth * (0.2 + Math.random() * 0.4),
        y: canvas.clientHeight * (pool.camera.base + 0.13),
        radius: 0.03,
        force: -0.16,
      });
    }
    pool.inkOn = ink;
    stage.style.setProperty('--ink', ink.toFixed(3));

    // What moves through water leaves a wake at its base.
    wake -= elapsed;
    if (speed > 0.25 && wake < 0) {
      wake = 0.07;
      const front = pool.planes[focus];
      if (front) {
        const [left, base, width] = pool.place(front);
        pool.drop({
          x: (left + width * Math.random()) * canvas.clientHeight,
          y: Math.min(0.97, base + 0.015) * canvas.clientHeight,
          radius: 0.022,
          force: -0.03 * Math.min(1.6, speed),
        });
      }
    }

    // The door is the screen in front: a click on it opens the case.
    const front = stops[focus]?.plane;
    if (front) {
      const [left, base, width, height] = pool.place(front);
      const unit = canvas.clientHeight;
      door.style.transform = `translate(${(left * unit).toFixed(1)}px, ${((base - height) * unit).toFixed(1)}px)`;
      door.style.width = `${(width * unit).toFixed(1)}px`;
      door.style.height = `${(height * unit).toFixed(1)}px`;
    }
  };
  runWhileSeen(pool, stage);

  /* ---------- Ways to move besides the wheel ---------- */
  root.addEventListener('focusin', (event) => {
    const item = (event.target as Element).closest<HTMLElement>('[data-gallery-item]');
    const index = stops.findIndex((stop) => stop.item === item);
    if (index >= 0 && index !== active) go(index, 'smooth');
  });
  // In the gallery a name of the index walks there; the case opens from the screen or with Enter.
  for (const [index, stop] of stops.entries()) {
    stop.link.addEventListener('click', (event) => {
      if (event.detail === 0 || index === active || event.metaKey || event.ctrlKey) return;
      event.preventDefault();
      go(index, 'smooth');
    });
  }
  const firstOf = (id: string): number => stops.findIndex((stop) => stop.area === id);
  document.addEventListener('click', (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[data-work-goto]');
    if (link?.pathname !== location.pathname) return;
    const index = firstOf(link.hash.slice(1));
    if (index < 0) return;
    event.preventDefault();
    history.replaceState(null, '', link.hash);
    go(index, 'smooth');
  });
  const fromHash = (): void => {
    const index = firstOf(location.hash.slice(1));
    if (index >= 0) go(index, 'instant');
  };
  addEventListener('hashchange', fromHash);
  fromHash();

  // Leaving: the screenshot takes the place of the screen in the water, so the browser can carry it
  // to the top of the case (the view transition both pages declare).
  door.addEventListener('click', () => {
    const stop = stops[active];
    const picture = door.querySelector('img');
    if (!stop || !picture) return;
    picture.src = stop.source;
    picture.style.setProperty(
      'view-transition-name',
      `project-screen-${stop.item.dataset.slug ?? ''}`,
    );
    door.dataset.open = '';
  });
  return true;
};
