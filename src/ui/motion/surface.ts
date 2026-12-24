/**
 * Headings come up from their own reflection: each letter starts upside down under the line it
 * will stand on and turns up onto it, one after another, the way a wave would lift them. The page
 * ships plain text; the letters are split here, for the eye only, and assistive technology keeps
 * reading the whole word.
 */

const split = (heading: HTMLElement): void => {
  const text = heading.textContent.trim().replace(/\s+/g, ' ');
  const shown = document.createElement('span');
  shown.setAttribute('aria-hidden', 'true');
  let index = 0;
  for (const [position, word] of text.split(' ').entries()) {
    if (position > 0) shown.append(' ');
    const group = document.createElement('span');
    group.className = 'surface-word';
    for (const letter of Array.from(word)) {
      const glyph = document.createElement('span');
      glyph.className = 'surface-letter';
      glyph.style.setProperty('--i', String(index));
      glyph.textContent = letter;
      group.append(glyph);
      index += 1;
    }
    shown.append(group);
  }
  heading.setAttribute('aria-label', text);
  heading.replaceChildren(shown);
};

export const mountSurface = (): void => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const rise = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.surface = 'up';
        rise.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -14% 0px' },
  );
  for (const heading of document.querySelectorAll<HTMLElement>('[data-surface]')) {
    // What is already on the screen stays as it is: nothing the visitor is reading may vanish.
    if (heading.getBoundingClientRect().top < innerHeight) continue;
    split(heading);
    heading.dataset.surface = 'under';
    rise.observe(heading);
  }
};
