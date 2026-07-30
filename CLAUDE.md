# CBD Banking App — prototype

Plain HTML/CSS/JS prototype of a banking app home screen, built from Figma.
No build step, no framework, no dependencies.

- `index.html` — markup for all versions (one page)
- `style.css` — V1 is the base; `.v2` / `.v3` layers at the bottom restyle it
- `app.js` — version toggle, balance glow, promo carousel, card carousel,
  collapsing header + snap, skeleton blocks
- `assets/` — every image/icon downloaded locally (Figma asset URLs expire in ~7 days)

## Running it

Preview with the `banking-app` entry in `../.claude/launch.json` (port 5533,
`autoPort` so a second session falls back to a free port).
Use `preview_start`, never Bash — dev servers must go through the Browser pane.

## Figma

File: https://www.figma.com/design/DK72cKElndXXQnrkRgrXxV/CBD
Page **FINAL SCREENS 2 › Section 1**:

| Frame | Node |
|---|---|
| HOMEPAGE V1 | `72:1881` |
| HOMEPAGE V1 SCROLLED | `84:17` (named "HOMEPAGE V1" too — tell them apart by x) |
| HOMEPAGE V2 | `72:1332` |
| HOMEPAGE V2 SCROLLED | `72:1475` |
| HOMEPAGE V3 | `72:1607` |
| HOMEPAGE V3 SCROLLED | `72:1748` |

The unscrolled frames sit at x=263, the scrolled ones at x=739/753.

Older frames referenced in earlier sessions (12:785, 66:4074, …) have been
deleted — always re-check node IDs before trusting them.

### Reading the design correctly

**`get_design_context` flattens gradient paints into a single solid hex.** Most
strokes in this file are gradients, so the generated code is misleading. Read
the real paints first:

```js
// via use_figma
const n = await figma.getNodeByIdAsync('72:1332');
n.strokes; n.fills;   // → GRADIENT_LINEAR stops + opacity
```

Established facts:
- Every stroke is the **same white vertical gradient** — solid at the top and
  bottom edges, fully transparent through the middle — differing only in paint
  opacity: `1.0` credit card, `0.8` utility buttons, `0.6` pill + icon circles,
  `0.5` promo banner + cards panel. Pay Balance uses a `#cbff9f` gradient at `0.6`.
- Glass fills are 2-stop gradients at 10% opacity: grey→white in V1,
  black→grey in V2/V3.

CSS borders can't hold a gradient, so elements keep a **transparent border for
geometry** and paint the stroke as a masked `::after` ring (`.grad-stroke` +
`--stroke-o`). Custom properties inherit — always set `--stroke-w` / `--stroke-o`
explicitly, or a parent's value leaks into nested buttons.

## The three versions

> **The toggle labels no longer match the internal names.** Slots 1 and 3 were
> swapped in the UI only, via `DESIGN_FOR_SLOT` in app.js. The CSS layers, the
> class names and the Figma frames all keep their original meaning.
>
> | Toggle button | `<body>` class | Design | Figma |
> |---|---|---|---|
> | Version 1 | `v3` | full-screen gradient | `72:1607` |
> | Version 2 | `v2` | gradient block + grey panel | `72:1332` |
> | Version 3 | *(none — base CSS)* | dark navy + digit glow | `72:1881` |
>
> Everything below this box uses the **internal** names, so "V1" means the
> dark navy design even though the app labels it Version 3. If that gets
> confusing, the fix is to renumber the CSS properly rather than to edit the
> map. The app boots into slot 1, so `setVersion('1')` runs at the end of app.js.

Toggle at bottom-right swaps a `v2` / `v3` class on `<body>`; V1 is the base CSS.

- **V1** — dark navy block; digit-coloured balance glow; debug balance slider
  (top-left, 10,000–99,999) drives the glow. Glass fills are `#0d0d0d`→`#545454`
  at 30%, except the icon circles which use `#0d0d0d`→`#4e4e4e` at 30% on a
  146.42° axis and have **no** backdrop blur (v2/v3 keep black→grey at 10% and
  the blur). The header block (`72:1884`) carries a 2px rule on its bottom
  edge: a **horizontal** gradient, `#466165` solid from 32%–68% and fading to
  transparent at both ends. It's an `::after` overlay, not a border, so it
  stays inside the 68px header height the way Figma aligns the stroke.
- **V2** — green→teal gradient block behind the status bar, header, balance and
  quick actions; light grey panel `#cfdcdf`. The gradient is the background of
  `.top-block-inner` itself, so it shrinks with the header — there is no
  separate overlay element to keep in sync.
- **V3** — that gradient across the whole screen; translucent black panel;
  white insight text.

Shared: quick actions Transfer/Services/Cards, the one-liner, promo carousel
(4 slides, 4s, widening-dot progress), 3 swipeable credit cards whose limit bar
animates 0→value.

The **account carousel** (`93:552` / `93:559`) is four dots under the pill —
a third child of `.balance-main`, so it picks up that block's gap (**20px in
v1, 16px in v2/v3**; that gap sets both balance→pill and pill→dots). Swipe the
balance block or tap a dot; balance, decimals and pill label crossfade while
the dots stay put. Each account keeps its own balance, and in v1 the debug
slider writes back to whichever is showing, so edits survive a swipe.

The crossfade is driven by an `.is-swapping` class on `.phone`, **not** by
animating `.balance-main` — `applyCollapse()` already owns that element's
opacity for the scroll collapse and the two would fight. The dots need no
hiding logic when collapsed: they fade out with the rest of the block.

The **one-liner** (`.insight-bar` → `.insight-btn`, Frame 48 / `103:2` /
`103:16` / `103:38`) is a free-standing full-width button between the header
and the promo — a sibling of `.promo-outer`, **not** inside the cards panel.
It's a real `<button>` for tap-target sizing, but decorative: no click handler.

The copy is now identical in all three frames — a change from an earlier
session where V2/V3 deliberately kept their own "23,180 … 4 days" figures. If
Figma ever re-diverges the copy per version, that's a deliberate design
decision to confirm, not an assumption to make. Note: the Figma text layer
reads "due in **the** 5 days"; the built copy drops the "the" — that's a typo
fix George requested, not drift. Don't "correct" it back to match Figma.

Fill/text are shared between the internal `v1` (dark navy) and `v2` designs:
`#d5e0e3` background, `#4f5e62` text, full-opacity white `grad-stroke
stroke-full` border. `v3` (translucent-black) overrides to `rgba(0,0,0,0.1)`
background, white text/icon/chevron, **and a reduced `--stroke-o: 0.5`** — the
only one of the three with a softened border, by request rather than by
re-reading Figma. The chevron is a new pair of assets (`chevron-mini.svg` /
`chevron-mini-white.svg`), not the 12px `chevron-right.svg` used elsewhere —
same stroke shape, scaled down, toggled the same way as `ico-v12`/`ico-v3`.

V1's **quick actions** put the label *inside* a 90px circle (`91:2`/`91:4`/
`91:8` are children of `icon-circle`). Rather than restructure the markup —
V2/V3 still want the label below a 75px circle — the label stays a sibling and
negative margins pull it up over the circle. `.action` is a fixed 90px so the
overlap doesn't add row height.

The frame spaces the three differently, so the margins are per-action:

| | icon top | label top | icon margin | label margin |
|---|---|---|---|---|
| Transfer / Cards | 23.5 | 51.5 | `-15px` | `-38.5px` |
| Services | 21.5 | 53.5 | `-19px` | `-36.5px` |

For a circle of height `h` with one flex-centred icon, `iconTop = h/2 - 14 +
M/2`, and `labelTop = h + L`. **`.action-label` must stay `position: relative`
with a `z-index`** — `.icon-circle` is positioned, so a static label paints
*underneath* its translucent fill and comes out grey instead of white.

**Removed:** the account boxes, View All button and pinning sheet are gone from
all versions — deleted, not hidden. Don't reintroduce them.

### Balance glow (V1 only)

One SVG mountain per digit, coloured by the Color Codes palette
(`0=#BBD139` … `9=#0472D6`), **left to right**. Two variants live in
`GLOW_VARIANTS` and crossfade on scroll:

| | node | shape | pitch | canvas |
|---|---|---|---|---|
| expanded | `72:1912` | 198.425 × 482.051, sharp apex | 49.643 | 517 × 602.051 |
| compact  | `84:49`   | 189.547 × 104, rounded apex   | 51.863 | 517 × 403 |

The pitches differ — don't assume one constant. Both are blurred at
`stdDeviation 30` and carry a `#11344C` fade from offset `0.197943` to
transparent at the base.

Two things to know:

- **Each path is written with its apex at x=0 and is symmetric about it.** That
  is what lets the shapes be laid out left to right in digit order: Figma
  mirrors the group horizontally, and mirroring a symmetric shape only reverses
  the order. Don't copy the raw exported path offsets — the export is in
  reverse digit order.
- **The glows are children of `.top-block-inner`, not `.balance-hero`.** The
  dark block clips them, and the bars and panels above them are transparent so
  the glow shows through — putting a background back on `.status-bar`,
  `.app-header`, `.balance-hero` or `.quick-actions` hides it.

### Scrolled state (all three versions)

| | expanded → compact | collapse |
|---|---|---|
| V1 (`84:17`)  | 434 → **179** | 255px |
| V2 (`72:1475`) | 389 → **175** | 214px |
| V3 (`72:1748`) | 389 → **175** | 214px |

(the expanded figures grew when the account dots were added; all three are
measured at runtime, so nothing is hard-coded to them)

`.scroller` gets the frame's 859px height so there's something to scroll;
`applyCollapse()` maps scroll position onto a progress `p` and drives it:

- quick actions fade out as they lift, their wrapper's height going to 0 —
  along with the 16px gap above them in V1 (`qaGap`), which has to close too
- the tall centred balance crossfades with `.balance-compact` (balance left at
  20px, pill right) — the two opacities **overlap and sum to 1**, or the header
  goes blank at the midpoint
- V1 crossfades its two glows on the same curve
- releasing past 40% of the travel snaps closed, below it snaps open

Three things that will bite if you touch this:

- **`.top-block` reserves the expanded height; `.top-block-inner` is what
  shrinks.** If the flow height shrank too, content below would scroll up at
  double speed and never line up with the frame.
- **`.scroller` must not be a flex column** — as a flex item `.top-block` is
  allowed to shrink past its reserved height, which silently undoes the above.
- **`overflow-anchor: none`** on the scroller; otherwise Chrome's scroll
  anchoring fights the collapse and drags you back to the top.

The snap is a hand-rolled rAF tween, not `scrollTo({behavior:'smooth'})` —
resizing the header mid-flight aborts the native animation half-open.

Skeleton placeholders (`84:199` / `72:1599` / `72:1872`) sit below the cards,
tiled `SKELETON_GROUPS` times for scroll travel. The three-box row is wider than
the phone, so the third box is clipped at the edge — that's how the frame is
drawn. Fill is `#cfdcdf` in V1/V2, `rgba(255,255,255,0.2)` in V3.

Section gaps are **16px in V1, 17px in V2/V3** — that difference is in the
frames, not a mistake.

### Sizing

`fitPhone()` transform-scales the phone to fit, never up. Desktop fits the
viewport height. **Mobile fits the height left over after the slider and the
version toggle**, so the whole stack sits on one screen with a 12px margin top
and bottom, capped by the width so it can't overflow sideways. The phone keeps
its 397×859 proportions throughout. The resize handler ignores height-only
changes on mobile, so the phone doesn't jump as the browser chrome slides in
and out on scroll.

Two traps in here:

- **`fitPhone` must not reset `--phone-scale` to 1 before measuring.** It has
  no need to — `offsetWidth`/`offsetHeight` ignore transforms — and briefly
  unscaling the phone overflows the page, which moves `innerHeight` and
  `innerWidth` and silently corrupts the result.
- It runs **two passes**, because its own change to the layout can alter the
  viewport metrics the next measurement depends on.
- `MOBILE_MARGIN` / `MOBILE_GAP` in app.js must match the mobile `body`
  padding and gap in style.css.

The transform doesn't shrink the layout box, so `.phone` carries a negative
margin of `(scale - 1) × size / 2` on each axis to pull it back to its visual
size. Without it a scaled-down phone still reserves 397×859 and overflows
narrow screens.

Anything measuring with `getBoundingClientRect()` and applying the result as
layout px must divide by `--phone-scale` (`phoneScale()` returns it). Prefer
`offsetLeft`/`offsetHeight`, which are already unscaled. Pointer deltas are in
screen px and **do** need dividing — see `dragMove()`.

`.cc-track` is `position: relative` on purpose: the cards are measured with
`offsetLeft`, and a transformed element becomes its children's `offsetParent`,
so without an explicit one the reference frame would change depending on
whether a transform happened to be applied.

## Conventions

- Match the Figma frame exactly unless told otherwise; ask before inventing.
- Download assets locally rather than referencing Figma URLs.
- Verify changes in the Browser pane and share a screenshot; don't ask the user
  to check manually.
- State is in-memory only — a reload resets the slider and carousels.
