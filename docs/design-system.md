# Design system

Live reference: [`/design-system`](https://juancespedes.dev/design-system) (not indexed).
Decisions: [ADR 0006](adr/0006-tailwind-on-design-tokens.md) and
[ADR 0009](adr/0009-theming-and-design-tokens.md), with one theme since
[ADR 0032](adr/0032-dark-only.md) and depths since [ADR 0035](adr/0035-still-water.md).

## Direction

Still water ([ADR 0035](adr/0035-still-water.md)): the site is one pool seen from different depths.
Narcissus stayed on the surface; the work is what lies under it. The night above the water is the
dark ground of Caravaggio's painting with cream ink and one candle-ochre accent; the shallows are
light through water; the bank is the paper of a seventeenth-century flower plate; the layers between
them go from the light to the bottom.

One grotesk, Overused Grotesk ([ADR 0030](adr/0030-overused-grotesk.md)), sets everything; Fragment
Mono ([ADR 0031](adr/0031-fragment-mono.md)) is for code, the logo and shortcuts. Content reaches the
edges. Each fact appears once per page. No cards, eyebrow labels or decorative figures: hierarchy
comes from size, depth and room.

## Depths

A section says how deep it is and every token below it follows:

```html
<section class="depth" data-depth="shallow">...</section>
```

| Depth      | Where                                                                                 |
| ---------- | ------------------------------------------------------------------------------------- |
| `night`    | First screens, the gallery, services, the solution and the architecture (`:root` too) |
| `shallow`  | The statement, the results, a case in brief                                           |
| `1` to `6` | The layers of the stack and of the decisions of a case; `5` is the footer             |
| `bank`     | About, contact, notes, legal pages: everything meant for long reading                 |

`Waterline` (`src/ui/motion`) is the edge between two depths: a wave that stirs as it crosses the
screen. It is the first child of the section below it.

## Tokens

All values live in `src/ui/styles/global.css`.

| Group   | Tokens (Tailwind utilities)                                                                                                                                    |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Surface | `canvas`, `surface`, `surface-raised`, `frame`, `line`, `line-strong`                                                                                          |
| Text    | `ink` (primary), `muted` (secondary), `subtle` (tertiary, still AA)                                                                                            |
| Accent  | `accent` (fills), `accent-ink` (accent text, links and focus), `on-accent` (text on accent fills)                                                              |
| Status  | `success` (verdigris)                                                                                                                                          |
| Water   | `water-tint`, `shallow`, `deep`, `glint`: what the engine paints with                                                                                          |
| Type    | `font-display`; `text-giant`, `text-display`, `text-heading`, `text-quote`, `text-title`, `text-price`, `text-lead`, `text-body`, `text-small`, `text-eyebrow` |
| Motion  | `ease-out`, `ease-in-out`, `ease-water`                                                                                                                        |

Sizes are fluid (`clamp()`), so type scales between phone and desktop without breakpoints.

## The water (`src/ui/pool`)

`Pool` is a small WebGL2 engine: a height field for the waves, planes that stand in the water with
their reflection, and letters the surface carries. Three scenes use it: `hero.ts`, `gallery.ts` and
`case.ts` (project pages and the 404). Its colours come from the tokens (`palette.ts`).

- A page is complete without it. `canDrawWater()` (`support.ts`) says whether this visit gets it:
  motion is welcome and a graphics card draws it.
- It loads after the `load` event and stops when it is off screen (`runWhileSeen`).
- `framing.ts` holds where a screen stands, for the gallery and the case alike, so opening a project
  leaves its screen where it was. `case-study-hero.css` repeats those numbers for the still page.

## Gestures

| Gesture          | Use                                                                                           |
| ---------------- | --------------------------------------------------------------------------------------------- |
| `.giant`         | The title of a section, with `data-surface`: its letters rise from their reflection           |
| `.ink-word`      | A sentence that fills with ink as it is read (the statement, the hook of a case)              |
| `StandingFigure` | A figure that rises to its line and leaves its reflection; needs one `StillWater` on the page |
| `.water-button`  | The one action of a section; it fills from below                                              |
| `.line-link`     | A link whose line redraws                                                                     |
| `Narcissi`       | The flowers on the bank and their bulbs in the footer (`src/ui/art`)                          |

Primitives (`src/ui/primitives`): `TextLink`, an underlined link with its external arrow and
screen-reader note, and `Portrait`, the photo of the about section once it exists.

Case studies (`src/ui/project`): `CaseChapter` is a chapter with its depth; `ArchitectureDiagram`
draws layers, nodes and flows as text and `case-study-motion.ts` adds the wires and the step-by-step
walk. No starting state lowers text contrast ([ADR 0021](adr/0021-case-study-redesign.md)).

Site chrome (`src/ui/chrome`): the header takes the depth of the section under it, leaves while the
page is read down and comes back on the way up; on phones its links live in a sheet. Page layout:
`src/ui/layouts/BaseLayout.astro` (meta, skip link, header, footer).

Motion switches off with `prefers-reduced-motion`; the states stay.

## Rules

- Never write a raw color or an arbitrary design value; `pnpm lint` fails if you do.
- Interface text goes through `src/ui/i18n/dictionary.ts`; English is type-checked against
  Spanish.
- Components receive data as props. They never import use cases or adapters.
