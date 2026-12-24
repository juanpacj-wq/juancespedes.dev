#!/usr/bin/env node
// Generates one Open Graph card per page and language into public/og/ (git-ignored), before the
// Astro build. Paths match ogImagePath() in src/ui/i18n/routes.ts. Text comes from the same
// sources as the pages: the interface dictionary and each project's frontmatter.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
import { parse as parseYaml } from 'yaml';

import { dictionaryFor } from '../src/ui/i18n/dictionary.ts';
import { cardSvg, oneLine, standing } from './lib/og-card.mjs';

const ROOT = process.cwd();
const OUT = join(ROOT, 'public', 'og');
const PROJECTS = join(ROOT, 'content', 'projects');
const NOTES = join(ROOT, 'content', 'notes');
const LOCALES = /** @type {const} */ (['es', 'en']);

// Overused Grotesk ships as static TTFs in scripts/assets/fonts (OFL): resvg reads TrueType, and
// the site carries only web fonts.
const TEXT_DIR = join(ROOT, 'scripts', 'assets', 'fonts');
const fontFiles = [
  join(TEXT_DIR, 'OverusedGrotesk-Roman.ttf'),
  join(TEXT_DIR, 'OverusedGrotesk-SemiBold.ttf'),
];

/** @param {string} path */
const frontmatter = (path) => {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(path, 'utf8'));
  if (!match?.[1]) throw new Error(`${path} has no frontmatter`);
  return parseYaml(match[1]);
};

/** @param {string} relativePath @param {Parameters<typeof cardSvg>[0]} card */
const write = (relativePath, card) => {
  const png = new Resvg(cardSvg(card), {
    font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'Overused Grotesk' },
  })
    .render()
    .asPng();
  const path = join(OUT, relativePath);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, png);
};

/** @param {string} dir */
const folders = (dir) => readdirSync(dir).filter((name) => statSync(join(dir, name)).isDirectory());
const slugs = folders(PROJECTS);
const noteSlugs = folders(NOTES);
const SITE = 'juancespedes.dev';
let count = 0;

/** @param {string} path @param {number} [height] */
const stand = async (path, height) => {
  const { width = 1, height: tall = 1 } = await sharp(path).metadata();
  const size = standing(width / tall, height);
  const data = await sharp(path)
    .resize(size.width * 2, size.height * 2, { fit: 'fill' })
    .png()
    .toBuffer();
  return { data, ...size };
};

const ART = join(ROOT, 'src', 'assets', 'art');
const painting = await stand(join(ART, 'narcissus-surface-1200.webp'), 376);
const flower = await stand(join(ART, 'narcissi-b-up.webp'));

/** The screen of a project: the picture its page and the gallery show. @param {string} slug */
const screenOf = (slug) => {
  const dir = join(ROOT, 'src', 'assets', 'projects', slug);
  const file = ['cover.webp', 'card.webp'].map((name) => join(dir, name)).find(existsSync);
  return file ? stand(file) : flower;
};
const screens = new Map(
  await Promise.all(slugs.map(async (slug) => /** @type {const} */ ([slug, await screenOf(slug)]))),
);

for (const locale of LOCALES) {
  const t = dictionaryFor(locale);

  write(`${locale}/home.png`, {
    name: t.profile.name,
    caption: t.profile.role.replaceAll(' · ', ', '),
    site: SITE,
    picture: painting,
    center: 720,
  });
  for (const [page, name] of /** @type {const} */ ([
    ['privacy', t.footer.privacy],
    ['now', t.now.title],
    ['notes', t.notes.title],
  ])) {
    write(`${locale}/${page}.png`, {
      name,
      caption: t.profile.name,
      site: SITE,
      picture: flower,
      center: 880,
    });
  }
  count += 4;

  for (const slug of noteSlugs) {
    const note = frontmatter(join(NOTES, slug, `${locale}.mdx`));
    if (note.status !== 'published') continue;
    write(`${locale}/notes/${slug}.png`, {
      name: t.notes.title,
      caption: oneLine(note.title, 82),
      site: SITE,
      picture: flower,
      center: 880,
    });
    count += 1;
  }

  for (const slug of slugs) {
    const project = frontmatter(join(PROJECTS, slug, `${locale}.mdx`));
    if (project.status !== 'published') continue;
    write(`${locale}/projects/${slug}.png`, {
      name: project.name,
      caption: oneLine(project.title, 82),
      site: SITE,
      picture: screens.get(slug) ?? flower,
    });
    count += 1;
  }
}

console.log(`og: ${String(count)} cards written to public/og/`);
