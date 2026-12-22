# Zingified MVP Spec

A classroom web app run by the **Teacher** alone and shown on a projector or classroom TV. It has six **Tools**, each always run against the currently selected **Class**. Students never operate it.

- **Vocabulary:** [`GLOSSARY.md`](../GLOSSARY.md) (Teacher, Class, Roster, Student, Tool, Hook, Point, Leaderboard, Backup, Class file).
- **Look and feel:** [`docs/design-system.md`](design-system.md).
- **Source of truth:** each section links the ticket that decided it and the throwaway prototype branch to use as the reference. When this doc and a prototype disagree, this doc wins. For anything this doc leaves out, follow the prototype.

## Platform

From [Which frontend tech stack should Zingified use?](https://github.com/JayOverFlow/Zingified/issues/3). Research is on [`research/tech-stack`](https://github.com/JayOverFlow/Zingified/blob/research/tech-stack/docs/research/tech-stack.md).

- **Stack:** React + Vite + TypeScript + Tailwind CSS v4, with Motion (`motion/react`) for animation and the native Web Audio API for sound.
- **Hosting:** a static SPA on **Cloudflare Pages** (Netlify Free as the fallback). Co-teachers open the same deployed URL.
- **Data:** local-first, kept in the Teacher's browser. No accounts and no backend.
- **Layout:** desktop and projector only.

## Data model and storage

From [What is the local-first data model, and how do export/import work?](https://github.com/JayOverFlow/Zingified/issues/5) and [How should Mystery Zoom images be stored and included in Backups?](https://github.com/JayOverFlow/Zingified/issues/13).

### Ownership

- A **Student** belongs to exactly one **Class**. The same child in two Classes is two Students.
- **Hooks** are a Teacher-wide library, playable in any Class.
- **Global settings (`AppSettings`):** mute, last-selected Class, the last-backup timestamp, and custom Hook Subjects (extending the 8 Philippine K-12 default Subjects: `Filipino`, `English`, `Mathematics`, `Science`, `Araling Panlipunan`, `MAPEH`, `Values Education`, `TLE`).
- A **Class** is just a name.

### Records

- **Students:** a name plus a built-in avatar id. Teachers cannot upload avatars.
- **Points:** an append-only `pointAwards` list per Class since the last reset, each entry `{ studentId, amount, at }`.
  - The Leaderboard total is the sum of the list.
  - **Undo last** removes the last entry.
  - A **reset clears the list.** There is no term archive; export a Backup first to keep the history.
- **Attendance:** for each Class and date, one record listing **exceptions only**, as `{ [studentId]: 'late' | 'absent' }`. An unmarked Student is Present. Records are kept indefinitely.
- **Tool slots:** each Tool owns one slot per Class. The shapes are given in each Tool's section below.
- **Deleting** a Student or Class is permanent after confirmation and removes their records.

### Browser storage

- **One document:** a single versioned JSON document under one `localStorage` key, autosaved on every change. It carries a `schemaVersion`, and older versions are migrated on load.
- **Tab sync:** a `storage` event from another tab reloads the state, so two tabs never silently overwrite each other.
- **Persistence and backup nudge:** the app calls `navigator.storage.persist()` and shows a "last backed up N days ago" nudge after **7 days**.
- **Save failure:** if a save fails (quota exceeded), the app shows a **blocking** warning telling the Teacher to export a Backup now. It never fails silently.
- **Uploaded images:** stored in **IndexedDB** (raw API, no dependency) in one object store, `images`, keyed by `imageId` (UUID), with the `Blob` as the value. The localStorage document stays text-only.

### Export and import (`.zingified.json`)

One file format with the fields `app`, `schemaVersion`, `exportedAt`, and a payload. It has two scopes:

- **Backup:** everything (all Classes, Hooks, settings, and uploaded images embedded as `images: { [imageId]: "data:image/webp;base64,…" }`). There is no size cap. Importing a Backup **replaces everything** after a confirmation. The import runs in two phases:
  1. Validate the JSON shape, the schema version, and that every image decodes.
  2. Write the image Blobs, then swap the localStorage document.

  Any failure aborts the import and leaves current data untouched.
- **Class file:** one Class with its Roster, attendance, Point awards, and Tool data. It carries no Hooks and therefore no images. Importing one **always adds a new Class** with fresh ids. If the name clashes, ` (2)` is appended.

General rules:

- There is no merging and no sync.
- Older files are migrated on import.
- Newer files are refused with "Update Zingified to open this file".
- Invalid files are rejected with a clear message.

## Cross-Tool behavior

From [Which Cross-Tool flows belong in the MVP?](https://github.com/JayOverFlow/Zingified/issues/14).

- **Point rules:** Points are awarded by the Teacher by hand in one tap. They are never negative and never automatic.
- **One Point-award pipeline.** Every award goes through the same path: Name Picker Winner Spotlight, Group Maker `Crown Final Winner`, the Lesson Hooks Award Points modal, the Leaderboard Teacher Deck, and the Roster `+1` stamp. The path is:
  1. Append to the Class's `pointAwards`.
  2. Play a tiered chime.
  3. Show the bottom-right **Celebration Toast** (`+N · Name`, Undo + Close, no totals or rank).
  4. Offer the same **Undo last** (the toast's Undo or the on-screen Undo pill).
- **Attendance is live across Tools.** When a Student is marked Absent mid-lesson:
  - Name Picker drops them from the live pool.
  - Group Maker keeps dealt teams as they are but greys the Student out and excludes them from `Crown Final Winner`.
  - The Hooks Award Points modal hides them.

  Marking the Student Present or Late reverses this. Nothing reshuffles automatically.
- **Mini-Timer Pill is global.** There is one app-wide countdown. The Pill persists across Tool and Class switches, rings wherever the Teacher is, and sits above full-stage overlays (Hooks Theater, Top 5 Stage). It is not persisted, so a reload loses it.
- **Keyboard shortcuts:** only `M` (mute), `Space` (primary action of the active Tool or dialog, except Group Maker which is button-only), and `Esc` (close a dialog or overlay). Every other action is an on-screen button.
- **Sound:** sound is part of the experience, behind a global mute.

**Out of MVP:**

- launching Name Picker from inside Hooks
- Group Maker teams feeding Hooks or the Leaderboard
- launching a Timer from inside Group Maker or Hooks
- converting group scores into Points automatically

## Tools

### Roster & Attendance

Decided in [How should Roster & Attendance look and behave?](https://github.com/JayOverFlow/Zingified/issues/6). Prototype: [`prototype/roster-attendance`](https://github.com/JayOverFlow/Zingified/blob/prototype/roster-attendance/src/prototype/VariantD.tsx) (`VariantD`, commit `a30868c`).

- **Statuses:** **Present** (the default, unmarked), **Late**, and **Absent**. The **Here** count is `Present + Late`, shown as `X/Y HERE`.
- **Modes:** a top-bar **Classroom | Manage Roster** toggle.
  - In Classroom mode, every Add, Edit, and Delete control is hidden.
  - Manage Roster mode reveals **Add Student** (a CTA plus a dashed grid card) and **Edit / Delete**. These open a `<dialog>` with the name input, the avatar picker, and a two-step permanent delete.
- **Hero summary card:**
  - the oversized `X/Y HERE` count and the status counts
  - an **Absentees-only** switch, which hides Late and makes every control two-state Present/Absent
  - **All Present**, which resets the day
  - a **Roll Call** CTA
- **Find and view controls:**
  - search (`Find Student…`)
  - status filter pills
  - sort: `A–Z`, `Exceptions First`, or `Most Points`
  - a **Grid | Rows** switcher:
    - **Grid:** sticker cards. Tap a card to cycle `Present → Late → Absent` (or `Present ↔ Absent` in Absentees-only mode). Each card has a Points badge and a `+1` stamp.
    - **Rows:** horizontal rows with direct `Present | Late | Absent` segmented pills, a Points badge, and a `+1` stamp.
- **Undo +1:** a header button that removes the latest Point award.
- **Roll Call:** a `<dialog>` flashcard showing one Student at a time, with a progress bar and `+1 Point`, `Present`, `Late` (hidden in Absentees-only mode), `Absent`, and `Previous` buttons. It ends with a summary. `Space` marks the Student Present and advances.
- **Slot:** `{ viewMode: 'grid' | 'rows', absenteesOnly: boolean, sort: 'name' | 'status' | 'points' }`.

### Name Picker

Decided in [Which Name Picker skins and fairness rules should be in the MVP?](https://github.com/JayOverFlow/Zingified/issues/7). Prototype: [`prototype/name-picker`](https://github.com/JayOverFlow/Zingified/blob/prototype/name-picker/src/prototype/VariantD.tsx) (`VariantD`, commit `0c51408`).

- **Six skins ship:**
  1. **Slot Machine** (the initial default): a 3-row drum (`PREV` / `PAYLINE` winner / `NEXT`) with a decelerating roll and a pullable lever.
  2. **Spin Wheel:** the remaining unpicked Students, with a bouncing peg flapper.
  3. **Mystery Card Flip:** 6 numbered 3D cards, shuffled automatically or picked by the class (`#1–#6`).
  4. **Gacha Capsule:** crank, tumble, drop, and pop-open reveal.
  5. **Horse Race:** 6 lanes with lead changes and a photo finish.
  6. **Claw Machine:** glide, drop, grab, and hoist.
- **Navigation:**
  - The Tool lands on the **6-skin grid**. Each card has one **`Open Stage`** button.
  - A per-Class **Set Default** star marks the Class's default skin.
  - Inside a Stage, the only navigation is **`← All 6 Skins`**.
- **Stage layout:**
  - **Left:** the Hero Stage card (skin title, tagline, tags, and the machine).
  - **Right:** **Fairness Rules**, then the **Live Pool**:
    - **Up Next**, with 1-click benching
    - **Picked This Round**, with `↺` return-to-pool
    - **Skipped** (Absent and Benched chips)
    - the **Session Pick Log**
- **Fairness rules:**
  - **No repeats** until every eligible Student has been picked. The pool then wraps automatically to `Round N+1`. A manual **New Round** resets it.
  - **Absent Students are skipped automatically.** Late Students stay eligible.
  - **Skip** counts the Student as picked by default. This is toggleable to return them to the pool instead.
  - Teachers can bench a Student for one session and return Students to the pool by hand.
- **Winner Spotlight:** a `<dialog>` with an oversized avatar and the Student's name, plus **`Nailed it +2`**, **`Good try +1`**, **`Skip`**, **`Pick Next`** (`Space`), and a header `Undo +N`. It does **not** show the Student's current Points total.
- **Slot:** `{ defaultSkin, fairNoRepeat, skipAbsent, skipCountsAsPicked, pickedIds, excludedIds, roundNumber }`.

### Group Maker

Decided in [How should Group Maker look and behave?](https://github.com/JayOverFlow/Zingified/issues/8) and [Group Maker overhaul: Modes, The Boat Is Sinking, Plinko Drop, Projector Focus, and Crown confetti](https://github.com/JayOverFlow/Zingified/issues/49).

- **Two-step Mode workflow:**
  - Lands on a **3-Mode grid** (**Card Deal**, **The Boat Is Sinking**, and **Plinko Drop**), each with a per-Class **`Set Default`** star and **`Open Stage`**.
  - Inside a stage, **`← All 3 Modes`** returns to the grid while preserving current teams, group scores, Student locks, captains, keep-apart pairs, rules, and saved presets. Returning from another Tool opens the 3-Mode grid with existing stage state preserved.
- **Three Modes** (all animate the exact balanced output of `dealTeams`, respecting locks, keep-apart pairs, and balanced remainders, with an inline `Skip` button and `prefers-reduced-motion` static fallback):
  1. **Card Deal** (initial default): central deck deals cards into surrounding team zones.
  2. **The Boat Is Sinking:** choppy cobalt waves scramble every eligible Student aboard color-coded lifeboats (`GROUP YOURSELVES INTO N!` / `N LIFEBOATS!`) with zero eliminations and locked Students pre-seated.
  3. **Plinko Drop:** staggered wave of Students drops down an arcade pegboard into colored team bins with locked Students pre-seated.
- **Deal Setup command strip** (at the top of any stage, hidden in **Projector Focus**):
  - a `By # of Teams` / `By Team Size` split toggle (distinct from **Mode**)
  - a `- / +` stepper with a live remainder-balance preview
  - a team-name theme (`Wild Animals`, `Space Crew`, `Snack Squad`, or `Numbered`), plus **`Reroll All`**
  - an **Animation Duration** (`2s–10s`) control (`Fast 2s`, `Normal 4s`, `Suspense 6s`, `Drama 9s` presets plus `-` / slider / `+`), persisted per Class across reloads
  - a button-only primary CTA (e.g., `Shuffle & Deal` / `Re-Deal (Keep N Locked)` / `Skip`). There is **no `Space` keyboard shortcut** in Group Maker so accidental keypresses never reshuffle teams.
- **Projector Focus:**
  - Header toggle shown only while inside a **Mode** stage (hidden on the 3-Mode grid) and automatically turned off when returning to the grid or switching Tools.
  - Hides Deal Setup, `Saved` & `Rules` header buttons, and per-card editing chrome (rename, per-team reroll, swap, lock toggles, captain reassign) while expanding the stage and Teams Grid for back-row readability.
  - Preserves live `+N`/`-1` group scoring, `Crown Final Winner`, and a compact header `Shuffle & Deal` (or `Skip` while animating) button alongside `Exit Focus`.
- **Team headers & Groups Grid:**
  - inline rename and per-team name reroll (when Focus is off)
  - full width and readable from the back row, with **no per-Student `+1`**
  - **click-to-swap:** click a Student to pick them up, then click another Student or `+ Move here`. Uses a View Transition where supported.
  - a **Lock** toggle on each Student keeps them in their team across re-deals
- **Scoring has two stages:**
  - **Group score:** a live per-team `group pts` counter with a `LEAD` badge on the highest score above 0, and a one-tap `+N` (step `+1`/`+2`/`+3`/`+5`, chosen on the command strip). The command strip also has `-1` undo and `Reset Scores`. Group scores never become Points automatically.
  - **`Crown Final Winner`:** in each team's footer. It opens a `<dialog>` showing the team's score, its present members, and **`+1` / `+2` / `+3` / `+5` Each** buttons. Opening the dialog plays a completion fanfare (when unmuted) and fires a geometric, **zero-yellow** confetti burst; confirming `+N Each` awards one Point per present member via the shared Point-award pipeline (preserving Undo) and fires a second stage-wide geometric, zero-yellow confetti burst over the Teams Grid. Both bursts respect `prefers-reduced-motion`.
- **Modals** (there is no side rail):
  - **`Rules`** (header, hidden in Projector Focus): `Skip Absent Students` (on by default; Late Students stay eligible), `Pick Team Captain`, and `Keep-Apart Pairs`.
  - **`Saved`** (header, hidden in Projector Focus): save, load, and delete grouping presets for the Class.
  - **`Absent & Bench`** (command-strip pill): the Absent list, with bench and return controls.
- **Slot:** `{ defaultMode, animationDurationSec, mode, teamCount, teamSize, nameTheme, skipAbsent, pickCaptains, excludedIds, lockedByTeam, keepApartPairs, teams: [{ id, name, colorIndex, memberIds, captainId, score }], savedPresets }`.

### Timer

Decided in [How should Timer look and behave?](https://github.com/JayOverFlow/Zingified/issues/9). Prototype: [`prototype/timer`](https://github.com/JayOverFlow/Zingified/blob/prototype/timer/src/prototype/VariantD.tsx) (`VariantD`, commit `77da41b`).

- **Big Countdown Stage:** one monumental card with an inline-editable **Activity Prompt** and a status badge: `READY` / `RUNNING` / `PAUSED` / `WRAPPING UP` / `FINAL 10s` / `TIME'S UP!`.
- **Flip + Fuse:**
  - split-flap `MM : SS` digits with compositor-only flips
  - a full-width draining **Fuse Bar** with a burning spark tip
  - a hatch and color shift at `< 25%` (warning) and at `< 10%` or the final 10 seconds (danger)
- **Controls:** `Start / Pause` (`Space`), the nudges `-30s` / `+30s` / `+1m`, and Projector Focus. There is no Reset button.
- **Time's Up!:**
  - plays the chosen alarm with a bounded stage shake (reduced motion respected, no flashing)
  - swaps the controls for a high-contrast bar with `Ring Again` and `+1 min Extra`
- **Presets:** chips for `1 min`, `3 min`, `5 min`, `10 min`, and a dashed `+ Custom`.
- **Timer Settings:** a `<dialog>` with an exact `MM:SS` duration, an alarm choice (`Bell` / `Arcade` / `Chime`, with preview), and a `Final 10-second ticks` switch.
- **Mini-Timer Pill:** appears when the Teacher leaves the Timer while a countdown is running or ringing. See Cross-Tool behavior.
- **Out of MVP:**
  - Clock Dial and the 10-Block Tank
  - the side Teacher deck
  - a named preset manager
  - Overtime Count-Up
  - multi-phase routines
  - a Count-Up Stopwatch
- **Slot:** `{ durationSec, activityLabel, alarmSound, finalTicks }`. The active countdown lives only in memory.

### Leaderboard

Decided in [How should the Leaderboard and Point awarding look and feel?](https://github.com/JayOverFlow/Zingified/issues/10). Prototype: [`prototype/leaderboard`](https://github.com/JayOverFlow/Zingified/blob/prototype/leaderboard/src/prototype/VariantD.tsx) (`VariantD` + `Top5StageDialog.tsx`, commit `edc75f4`).

- **Race Board** (the left stage):
  - proportional horizontal **Race Bars** scaled to the leader, with tabular totals and standard competition ranks (`#1`, `T2`, `#4`…)
  - spring layout reordering, so overtakes happen live (reduced motion respected)
  - a scope toggle: **`Top 5`** (the default) or **`All (N)`**
  - `#1` in cobalt, other bars with color-block accents
- **Teacher Deck** (the right column, hidden in Projector Focus):
  - **A–Z Quick-Award Pad:** a fixed alphabetical Roster with a search filter and a `+1` / `+2` / `+3` / `+5` selector.
  - **Recent Point Log:** shows the award list, with **`Undo last`**.
  - **Term Reset** card.
- **Award moment:**
  - an inline track surge (`+N!` pop and a `▲ UP X` overtake badge) plus the Celebration Toast
  - tiered chimes: `+1` pop, `+2` rising triad, team fanfare, rank-up sparkle
- **Top 5 Stage:** a full-stage `<dialog>` with a stepped podium (`#4 · #2 · #1 · #3 · #5`). Totals are teased while names are sealed.
  - **`Reveal Top 5`** (`Space`) reveals `#5 → #1` one at a time, each with a confetti burst and a rising fanfare. `#1` gets the champion fanfare and extra confetti.
  - There are also **`Reveal All`** and **`Replay`** buttons.
- **Reset:** a `<dialog>` with focus on **Cancel**. It:
  - summarizes what will be cleared
  - states that there is no term archive
  - offers a 1-click **`Export Backup (.zingified.json)`** before clearing
  - accepts an optional new Term label

  A reset can happen each term or on demand.
- **Out of MVP:**
  - a static Top-3 podium as the main view
  - a class milestone goal and Whole Class `+1`
  - an `A–Z (No Ranks)` mode
  - Hide Board (hiding the board from the projector), in any form
- **Slot:** `{ termLabel, lastResetAt }`. Standings are derived from `pointAwards`.

### Lesson Hooks

Decided in [How should Lesson Hooks be authored and played?](https://github.com/JayOverFlow/Zingified/issues/11) and [How should Mystery Zoom images be stored and included in Backups?](https://github.com/JayOverFlow/Zingified/issues/13). Prototype: [`prototype/lesson-hooks`](https://github.com/JayOverFlow/Zingified/blob/prototype/lesson-hooks/src/prototype/VariantA.tsx) (`VariantA` + `HookVisuals.tsx`, commit `abd1ecb`).

- **Four formats:**
  - **Mystery Zoom:** `<canvas>` zoom-out and/or pixelation over 3–5 steps (`Zoom + Pixelate`, `Zoom Only`, or `Pixelate Only`), with a clickable focal point. The image is a built-in scene or a local upload. Shape: `image: { kind: "scene", sceneId } | { kind: "upload", imageId }`, plus `zoomMode`, `focalX`, and `focalY`.
  - **Emoji Rebus:** 2–6 emoji tiles shown `One-by-one` or `All-at-once`, from a curated 48-emoji bank or custom entry, with an optional bonus hint.
  - **Clue Drop:** 2–5 clues ordered vague → obvious, with keyboard-accessible reordering.
  - **Odd One Out / Would You Rather:**
    - Odd One Out has 4 tiles with click-to-eliminate. On Reveal, the highlighted odd tile and `whyNote` sit behind the `Show Hook` toggle so the pure Lesson Title poster stays clean by default.
    - Would You Rather has 2 split debate cards with a 1-tap tally.
- **Image uploads** (Mystery Zoom):
  - **Limits:** any `image/*` up to **25 MB**. Animated GIFs use their first frame.
  - **Processing:** downscaled to a **≤1920px** long edge and encoded as **WebP q≈0.82** (JPEG fallback).
  - **Each Hook owns its image.** Duplicate copies the Blob, Delete removes it, and replacing the image removes the old Blob. Unreferenced Blobs are swept on app load.
  - **Storage full:** if the write fails, the Hook is not saved, a blocking "Storage full — export a Backup and delete unused Hooks" warning appears, and the draft stays open.
  - **Missing image:** the card shows an "Image missing" hatched badge, the Theater falls back to a built-in scene, and Edit asks for a re-upload.
- **Hooks Hub** (the Teacher-wide library):
  - a searchable card grid, filterable by format (`All` + 4 format chips with counts), with a Subject badge, the step count, and a spoiler-free preview. Lesson Titles are always visible; there is no Spoiler Shield.
  - per-card `Play Hook`, `Edit`, `Duplicate`, and `Delete`
- **Authoring** (a 3-step `<dialog>` wizard with `aria-current="step"` and focus moved to each step's heading):
  1. **Format:** format radio cards, the Subject (8 Philippine K-12 defaults plus custom Subjects), a spoiler-free card label, and `Fill starter example`.
  2. **Teaser Content:** the editor for the chosen format.
  3. **Secret Reveal:** the required Lesson Title, an optional 1-line intro, a preview, and `Save to Library` / `Save & Play Now`.
- **Play:**
  - a **Full-Stage Theater** with circular progress pips and a reveal sparkle pip. `Space` advances; Back, `Reveal`, and Exit are buttons (`Esc` also exits).
  - a **"Guess the Lesson!"** suspense beat followed by a brief drumroll beat before the Reveal (respecting `prefers-reduced-motion`)
  - the **Reveal:** geometric confetti, a stamp-slam Lesson Title card, the optional intro, a fanfare, and a `Show Hook` toggle that holds the clues in place—including Odd One Out tiles and `whyNote`—keeping the pure Lesson Title poster clean by default
- **Award Points modal** (opened from the Reveal transport bar):
  - a native `<dialog>` that keeps the Roster hidden until the Teacher searches by name
  - searches the active Class's present and Late Students (hiding Absent live) with `+1` / `+2` / `+3` buttons and no totals shown
  - a scrollable footer listing awards given this round, kept in sync with Celebration Toast **Undo**

## Out of scope

- Building and deploying the production app (a separate effort).
- Student accounts, devices operated by Students, cloud sync, and Rosters shared between Teachers.
- Phone layout.
- Negative Points or deductions.
- Other classroom Tools (noise meter, seating chart, …).
- Leaderboard Hide Board, Hooks Spoiler Shield, and Timer Reset (removed when this spec was written).

## Open questions

These are still undecided on the map (Wayfinder: Zingified classroom tool MVP, under **Not yet specified**). Resolve them before building the affected areas.

- **Sound design:** the overall sound style and palette, where the assets come from and their licensing, and the default volume. The moments that make sound are fixed above (award chime tiers, deal sounds, Timer alarms and ticks, reveal fanfares); the sounds themselves are not.
- **Accessibility on projectors:** contrast on washed-out projectors, reduced-motion fallbacks for each heavy animation, and color-blind-safe state colors.
- **First run and onboarding:** empty states, creating the first Class, pasting a Roster from a spreadsheet, and sample data.
- **Co-teacher hand-off:** whether to use a custom domain, and the co-teacher's first-run path (where import lives and what they see). The Class file format itself is decided above.
