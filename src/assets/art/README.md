# Art

Both works are in the public domain; the scans come from Wikimedia Commons. The originals stay out
of the repository.

- `narcissus-surface-2000.webp`, `narcissus-surface-1200.webp`: Caravaggio, _Narcissus_ (1597 to
  1599, Galleria Nazionale d'Arte Antica, Rome), cropped to the figure above the waterline. The
  water of the site draws the reflection. The small one is for phones and for the still page.
- `narcissus-relief.webp`: how near each part of the figure is, in grey, so the painting can lean
  with the pointer. Made from the painting with Depth Anything V2 Small (Apache 2.0) and then
  cleaned up. Same proportions as the painting (`tests/content/art.test.ts`).
- `narcissi-{a,b,c}-up.webp`, `narcissi-{a,b,c}-down.webp`: narcissi from the Gottorfer Codex, by
  Hans Simon Holtzbecker (about 1650, Statens Museum for Kunst, Copenhagen), cut out of the paper.
  `up` is the flower on the bank; `down`, its bulb and roots in the footer. Each pair has the same
  width, so the stem meets.

They are used by the first screen (`src/ui/pool/hero.ts`), the contact section and the footer
(`src/ui/art/Narcissi.astro`), the 404 and the cards for shared links (`scripts/generate-og.mjs`).
