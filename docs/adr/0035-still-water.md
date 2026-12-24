# 0035. Still water: one pool seen from different depths

- Status: accepted
- Date: 2026-12-23
- Supersedes: [0020](0020-not-found-reflection.md) (the 404), [0023](0023-technology-logo-band.md)
  (the logo band on project pages), [0028](0028-pinned-project-stage.md) (the pinned stage)
- Amends: [0018](0018-chiaroscuro-redesign.md) (the hero), [0021](0021-case-study-redesign.md)
  (the look of the case study; its content and order stay), [0025](0025-business-impact-section.md),
  [0026](0026-stack-by-area.md), [0029](0029-wide-clean-layout.md), [0032](0032-dark-only.md) (one
  theme, now with depths), [0033](0033-work-by-area.md) (tabs become areas of one gallery)

## Context

The owner asked for a redesign as ambitious as the portfolios that win awards at the end of 2026,
that shows the projects better and keeps the idea of Narcissus. The sites that won that year have
one idea that can be named, a way through the projects that is a place and not a grid, a clicked
project that becomes the next page, one world of colour, and a plain route for whoever only wants
the facts. They no longer stand out for WebGL alone, scroll hijacking, replaced cursors or loading
screens with a percentage.

## Decision

**The idea.** Narcissus stayed on the surface; the work is what lies under it. The site is one pool
of still water, and every section says how deep it is.

- **Depths instead of themes.** `data-depth` on a section (`night`, `shallow`, `bank`, `1` to `6`)
  gives every colour token a new value, so the same components work at any depth. The contrast of
  each pair is a unit test at every depth. The header has no colour of its own: it takes the depth
  passing under it.
- **The first screen** is Caravaggio's Narcissus leaning over the owner's name, which lies on the
  water. The pointer moves the water; under the reflection there is code. Scrolling goes under.
  The assistant's sphere floats across from the introduction and sinks to its corner on the way
  down.
- **The projects** are a flooded gallery: every screen stands in the same dark water, one behind
  the other, and scrolling walks along them. The list that makes the gallery stays on screen as its
  index, and it is the whole section where the water cannot be drawn.
- **Opening a project** keeps the screen where it was: the gallery and the top of the case frame it
  with the same numbers (`src/ui/pool/framing.ts`) and a view transition carries it across. A case
  goes down one layer per engineering decision and ends with the next project coming up.
- **Results** stand in the water: each figure rises to its own line once and leaves a faint
  reflection under it, never anything behind it. **The stack** is
  layers from the light to the bottom, and narcissi grow on the bank by the contact form, with
  their bulbs in the footer. The **404** is the same water without Narcissus: in Ovid, those who
  looked for his body found a flower.
- **Our own small engine** (`src/ui/pool`): WebGL2, no library, about 13 kB. A height field for the
  waves, planes standing in the water with their reflection, letters drawn on a canvas and carried
  by the surface. three.js alone is more than ten times that.
- **The water is a second layer.** The page is finished without it: still picture, text and links
  are in the HTML. It loads after the `load` event, only where motion is welcome and a graphics
  card draws it (`canDrawWater`). Browsers that report a software renderer get the still page.
  It stops when it is off screen and lowers its resolution when frames take too long.
- **Scrolling is the browser's own.** Nothing intercepts the wheel; the gallery reads the position.
- **The pictures are in the public domain**: the painting, and a plate of the Gottorfer Codex for the
  flowers (`src/assets/art/README.md`).

## Alternatives

- **Generate the art with an image model.** Discarded: a real painting and a real botanical plate
  say more, cost nothing and can be credited.
- **three.js or OGL.** Discarded for weight; the scene needs planes, one surface and text.
- **The results as an echo**, two fainter copies trailing each figure. Built and discarded: the
  copies competed with the figure and made it tiring to read.
- **A video of water.** Discarded: it cannot answer the pointer or carry the projects.

## Consequences

- The JavaScript budget goes from 82 to 97 kB in total. Nothing of it runs before the page has
  loaded, and the compressed HTML of the home page went from 28 to 17 kB.
- Retired: the ASCII painting and its generator, the light switch, the rotating role, the tabs and
  the pinned stage, the contact rail, the local clock, the logo band, the figures that counted up
  and the primitives nothing used (`Badge`, `Button`, `Card`, `Container`, `Frame`, `Section`,
  `Stat`, `Tag`).
- A new section chooses a depth and gets its colours; a new depth is a block of tokens and a line in
  the contrast test.
- A project's `name` is now its largest text, so it has to be short. Its size is computed at build
  time from the widths of the typeface (`name-lines.ts`), so nothing moves when the font arrives.
- Test machines have no graphics card, so Chromium tests the still pages and the tests about the
  gallery ask for the water in software (`tests/support/water.ts`). WebKit does not say what draws,
  so it gets the water everywhere; a test about the still page asks for it.
