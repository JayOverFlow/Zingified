# Zingified Design System

Tactile / Neo-brutalist, **Electric Cobalt A+C Hybrid**. Every Tool builds on this.

- **Reference prototype:** [`prototype/design-system`](https://github.com/JayOverFlow/Zingified/tree/prototype/design-system) → [`src/prototype/VariantD.tsx`](https://github.com/JayOverFlow/Zingified/blob/prototype/design-system/src/prototype/VariantD.tsx) (commit `0758835`). When this doc and the prototype disagree, this doc wins. For anything this doc leaves out, follow the prototype.
- **Decided in:** [What does the Zingified Tactile / Neo-brutalist design system look like?](https://github.com/JayOverFlow/Zingified/issues/4)
- **Visual references:** the `design reference/` folder: warm paper surfaces, thick black outlines, hard offset shadows, hand-drawn doodle avatars, color-block cards. The primary color is Electric Cobalt instead of yellow.
- **Vocabulary:** [`GLOSSARY.md`](../GLOSSARY.md).

## Principles

- **Projector first.** Big type that reads from the back row, high contrast, desktop layout. There is no phone layout.
- **Tactile.** Thick black outlines and hard offset shadows. Buttons press flat when clicked.
- **No yellow anywhere,** including confetti, accents, and warning states.
- **Color is never the only signal.** Every state color comes with an icon, a label, or a hatch pattern.
- **Motion respects `prefers-reduced-motion`.** Heavy effects (spring reordering, shakes, confetti, card deals) have a reduced or static fallback. Nothing flashes rapidly.

## Tokens

### Color

| Token | Value | Use |
| --- | --- | --- |
| `--brand-primary` | `#2563EB` | Primary CTAs, top utility header. White ink on it (5.2:1). |
| `--brand-on-dark` | `#60A5FA` | Active inverted rail keys and dark callouts, on `#111111` (8.3:1). |
| `--brand-tint` | `#EFF6FF` | Subtle blue highlight fill. |
| `--surface-canvas` | `#F7F5EE` | Warm paper backdrop and input fill. |
| `--surface-card` | `#FFFFFF` | Cards. |
| `--ink-black` | `#111111` | Text, borders, shadows. |
| `--state-success` | `#16A34A` | Present / success (always with a check icon). |
| `--state-warning` | `#C2410C` | Late / warning, burnt orange (always with a clock icon or hatch). |
| `--state-danger` | `#DC2626` | Absent / danger (always with an X icon and a dashed hatch). |

The `--state-warning` value comes from [How should Roster & Attendance look and behave?](https://github.com/JayOverFlow/Zingified/issues/6).

### Typography

- **Families:** `Space Grotesk` (700 / 600 / 500) for UI and `JetBrains Mono` with tabular numerals for every number that changes (timers, Points, counters).

| Role | Size |
| --- | --- |
| Stage Hero | 48–64px |
| Tool Heading | 30–36px |
| Card / Student Title | 20–24px |
| Teacher Body | 16–18px |
| Chip / Shortcut | 13–14px |

### Borders, radius, shadow

- **Structural borders** (shell, cards): `3px solid #111111`.
- **Control borders** (buttons, inputs, Student rows): `2px solid #111111`.
- **Radius:** `6px` on buttons.
- **Shadows:** hard, with no blur. `4px 4px 0 #111111` on cards and buttons, `3px` on Student rows. Active rail keys use a `#2563EB` offset shadow.
- **Hit targets:** at least 44px (`min-h-11`).

## App shell

From Variant C.

- **Icon rail (sidebar):** slim and collapsible, `84px` collapsed and `224px` expanded, with a `3px solid #111111` border. It holds one chunky tactile key per Tool. The active key is inverted: `#111111` fill, `#60A5FA` icon and text, `#2563EB` offset shadow. The global **Mute** button is pinned at the bottom (`M`). The rail is the only way to switch Tools.
- **Top utility header:** bold `#2563EB`, at least `72px` tall, with a `3px solid #111111` bottom rule. It holds:
  - the uppercase Tool heading
  - a chunky white **Class switcher** select
  - the attendance badge (`X/Y PRESENT`)
  - projector and state indicators
  - Tool-specific header buttons (for example Group Maker's stage-gated **Projector Focus** toggle, `Rules`, and `Saved`, or compact `Shuffle & Deal` / `Skip` and `Exit Focus` when Focus is active)
- **Floating layers:** the global **Mini-Timer Pill** and the **Celebration Toast** (see below) sit above everything, including full-stage overlays.

## Components

- **Buttons:** `2px` black border, `6px` radius, `4px 4px 0` hard shadow that collapses to flat on `:active`, 44px minimum height. A Primary button is cobalt with white ink. A Secondary button is white with black ink.
- **Color-block cards** (from Variant C): white card, `3px` black border, `4px 4px 0` hard shadow, a corner color-block accent square, and oversized `JetBrains Mono` numerals where the card shows a number.
- **Inputs:** an explicit `<label>`, a `2px` black border, `#F7F5EE` fill, and inline validation messages.
- **Toggles:** pill switches with `role="switch"`. The active track is `#111111` with a `#60A5FA` thumb.
- **Segmented pills:** for exclusive choices with no cycling ambiguity (for example `Present | Late | Absent`, `Grid | Rows`, `Top 5 | All`).
- **Status badges:** Present (green + check), Late (burnt orange + clock), Absent (red + X + dashed hatch).
- **Student card, horizontal row** (from Variant A): `2px` border with a `3px` hard shadow, a circular hand-drawn doodle SVG avatar, the bold Student name, a one-tap status control, a tabular Points counter, and a chunky cobalt `+1` stamp button. The prototype component is `DoodleAvatar`.
- **Student card, grid sticker:** the 2D sticker version used in Roster Grid view and in Group Maker team zones.
- **Avatars:** a built-in set of hand-drawn doodles, referenced by id. Teachers cannot upload avatars.
- **Dialogs:** always the native `<dialog>`, closed with `Esc`. A destructive dialog autofocuses **Cancel** and asks for a two-step confirmation when the action is permanent.
- **Celebration Toast:** bottom-right, `role="region"`, shows `+N · Name` with **Undo** and **Close**. It never shows totals or ranks. See the MVP spec's Point-award pipeline.
- **Mini-Timer Pill:** a floating dark `#111111` pill showing live `MM:SS`, a snippet of the activity prompt, a slim draining fuse bar, `Pause/Resume`, and `+1m`.
- **Hatch patterns:** diagonal hatching marks warning and danger states (Timer fuse, Absent badge), missing content ("Image missing"), and similar cases, so that state never depends on color alone.
- **Confetti:** geometric shapes, no yellow, safe under reduced motion.

## Keyboard

The complete MVP shortcut set, decided in [Which Cross-Tool flows belong in the MVP?](https://github.com/JayOverFlow/Zingified/issues/14). It supersedes the per-Tool shortcuts named in earlier prototype tickets.

| Key | Action |
| --- | --- |
| `M` | Global mute |
| `Space` | Primary action of the active Tool or open dialog (disabled in Group Maker, which is button-only) |
| `Esc` | Close any dialog or full-stage overlay (native) |

Everything else is an on-screen button.

## Open questions

These areas are still undecided on the map (Wayfinder: Zingified classroom tool MVP, under **Not yet specified**):

- **Sound design:** the overall sound style and palette (retro arcade? toy-like?), where the assets come from and their licensing, and the default volume. The tiers and moments are fixed in the MVP spec; the sounds themselves are not.
- **Accessibility on projectors:** contrast on washed-out projectors, reduced-motion fallbacks for each heavy animation, and checking that the state colors are color-blind safe beyond the icon and hatch pairing above.
- **Empty and first-run states:** the visual treatment of empty Classes, Rosters, and libraries. See the MVP spec's open questions.
