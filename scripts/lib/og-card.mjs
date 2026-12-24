// The card a link to the site shows when it is shared: the scene of the site in one picture. A
// screen (or the painting, or the flower) stands in dark water with its reflection, and the name
// lies on it (ADR 0035). Colours mirror the night tokens in src/ui/styles/global.css.
import { widthOf } from '../../src/ui/project/name-lines.ts';

const WIDTH = 1200;
const HEIGHT = 630;
const MARGIN = 40;
/** Where the water starts. */
const SURFACE = 392;
const NIGHT = '#070808';
const INK = '#f1ede4';
const MUTED = '#b5b5ad';

/** @param {string} text */
const escape = (text) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/** Cuts a sentence to one line of the card. @param {string} text @param {number} most */
export const oneLine = (text, most) => {
  if (text.length <= most) return text;
  const cut = text.slice(0, most - 3);
  return `${cut.slice(0, cut.lastIndexOf(' '))}...`;
};

/**
 * @param {object} card
 * @param {string} card.name The largest text: it takes the width of the card.
 * @param {string} card.caption
 * @param {string} card.site
 * @param {{ data: Buffer, width: number, height: number }} card.picture A PNG with its size on the card.
 * @param {number} [card.center] Where the middle of the picture stands, from the left.
 */
export const cardSvg = ({ name, caption, site, picture, center = WIDTH / 2 }) => {
  // The semibold cut is a little wider than the weight the widths were measured at.
  const size = Math.min((WIDTH - MARGIN * 2) / (widthOf(name) * 1.035), 190);
  const left = center - picture.width / 2;
  const image = `<image href="data:image/png;base64,${picture.data.toString('base64')}" x="${String(left)}" y="${String(SURFACE - picture.height)}" width="${String(picture.width)}" height="${String(picture.height)}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(WIDTH)}" height="${String(HEIGHT)}" viewBox="0 0 ${String(WIDTH)} ${String(HEIGHT)}">
  <defs>
    <linearGradient id="fade" x1="0" y1="${String(SURFACE)}" x2="0" y2="${String(HEIGHT)}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.42"/>
      <stop offset="0.9" stop-color="#ffffff" stop-opacity="0.04"/>
    </linearGradient>
    <mask id="water"><rect x="0" y="${String(SURFACE)}" width="${String(WIDTH)}" height="${String(HEIGHT - SURFACE)}" fill="url(#fade)"/></mask>
  </defs>
  <rect width="100%" height="100%" fill="${NIGHT}"/>
  ${image}
  <g mask="url(#water)"><g transform="translate(0 ${String(SURFACE * 2)}) scale(1 -1)">${image}</g></g>
  <text x="${String(MARGIN - size * 0.05)}" y="${String(SURFACE + 34 + size * 0.74)}" font-family="Overused Grotesk" font-weight="600" font-size="${size.toFixed(1)}" letter-spacing="${(size * -0.06).toFixed(2)}" fill="${INK}">${escape(name)}</text>
  <text x="${String(MARGIN)}" y="${String(HEIGHT - 30)}" font-family="Overused Grotesk" font-size="21" fill="${INK}">${escape(caption)}</text>
  <text x="${String(WIDTH - MARGIN)}" y="${String(HEIGHT - 30)}" text-anchor="end" font-family="Overused Grotesk" font-size="21" fill="${MUTED}">${escape(site)}</text>
</svg>`;
};

/** The size a picture takes on the card, standing on the water. @param {number} ratio */
export const standing = (ratio, height = SURFACE - 34, width = 760) => {
  const across = Math.min(width, height * ratio);
  return { width: Math.round(across), height: Math.round(across / ratio) };
};
