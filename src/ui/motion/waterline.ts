/**
 * The line of the water: the edge between two sections. It is a row of springs that scrolling and
 * the pointer set in motion, drawn as one SVG path. It moves only while it is on the screen, and
 * it settles by itself; without JavaScript or motion it is a still wave.
 */

const POINTS = 28;
const LEVEL = 58;

interface Spring {
  height: number;
  speed: number;
}

const pathOf = (heights: readonly number[], closed: boolean): string => {
  const step = 1000 / (heights.length - 1);
  let path = `M0 ${(heights[0] ?? LEVEL).toFixed(2)}`;
  for (let i = 1; i < heights.length; i += 1) {
    const x = step * (i - 1);
    const from = heights[i - 1] ?? LEVEL;
    const to = heights[i] ?? LEVEL;
    path += `C${(x + step / 2).toFixed(1)} ${from.toFixed(2)} ${(x + step / 2).toFixed(1)} ${to.toFixed(2)} ${(x + step).toFixed(1)} ${to.toFixed(2)}`;
  }
  return closed ? `${path}V101H0Z` : path;
};

const mountLine = (svg: SVGSVGElement): void => {
  const body = svg.querySelector<SVGPathElement>('[data-water-body]');
  const crest = svg.querySelector<SVGPathElement>('[data-water-crest]');
  if (!body) return;
  const springs: Spring[] = Array.from({ length: POINTS }, () => ({ height: 0, speed: 0 }));
  let frame = 0;
  let lastScroll = scrollY;
  let lastTime = 0;
  const phase = Math.random() * 10;

  const tick = (now: number): void => {
    frame = requestAnimationFrame(tick);
    const elapsed = Math.min(3, lastTime ? (now - lastTime) / 16.7 : 1);
    lastTime = now;
    // Scrolling tilts the water: a fast scroll lifts it in the middle and it slaps back.
    const push = Math.max(-60, Math.min(60, scrollY - lastScroll));
    lastScroll = scrollY;
    if (Math.abs(push) > 1) {
      const at = Math.floor((0.5 + 0.42 * Math.sin(now / 700 + phase)) * (POINTS - 1));
      const spring = springs[at];
      if (spring) spring.speed -= push * 0.06;
    }
    for (let round = 0; round < 2; round += 1) {
      springs.forEach((spring, i) => {
        const left = springs[i - 1]?.height ?? spring.height;
        const right = springs[i + 1]?.height ?? spring.height;
        spring.speed +=
          (left + right - 2 * spring.height) * 0.16 * elapsed - spring.height * 0.012 * elapsed;
        spring.speed *= 0.985;
      });
      for (const spring of springs) {
        spring.height = Math.max(-42, Math.min(34, spring.height + spring.speed * 0.5 * elapsed));
      }
    }
    const t = now / 1000 + phase;
    const heights = springs.map(
      (spring, i) =>
        LEVEL + spring.height + Math.sin(i * 0.62 + t * 0.9) * 5 + Math.sin(i * 0.27 - t * 0.6) * 7,
    );
    body.setAttribute('d', pathOf(heights, true));
    crest?.setAttribute('d', pathOf(heights, false));
  };

  new IntersectionObserver((entries) => {
    const seen = entries.at(-1)?.isIntersecting ?? false;
    cancelAnimationFrame(frame);
    lastTime = 0;
    lastScroll = scrollY;
    if (seen) frame = requestAnimationFrame(tick);
  }).observe(svg);

  let lastY: number | null = null;
  svg.addEventListener('pointermove', (event) => {
    const box = svg.getBoundingClientRect();
    const spring = springs[Math.round(((event.clientX - box.left) / box.width) * (POINTS - 1))];
    if (spring && lastY !== null) {
      spring.speed += Math.max(-6, Math.min(6, (event.clientY - lastY) * 0.35));
    }
    lastY = event.clientY;
  });
  svg.addEventListener('pointerleave', () => {
    lastY = null;
  });
};

export const mountWaterlines = (): void => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const svg of document.querySelectorAll<SVGSVGElement>('[data-waterline]')) mountLine(svg);
};
