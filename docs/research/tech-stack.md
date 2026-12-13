# Frontend Tech Stack Research — Zingified

**Issue:** [#3 — Which frontend tech stack should Zingified use?](https://github.com/JayOverFlow/Zingified/issues/3)  
**Parent Map:** [#2 — Wayfinder: Zingified classroom tool MVP - design system & MVP spec](https://github.com/JayOverFlow/Zingified/issues/2)

---

## Recommendation

Adopt **React + Vite + TypeScript + Tailwind CSS v4 + Motion (`motion/react`) + `localStorage` (upgrading to IndexedDB only if binary assets are added) + native Web Audio API + Cloudflare Pages** (with Netlify Free as a secondary option).

This keeps the starting suggestion's core client-side stack intact while making two targeted refinements based on primary documentation:

1. **Start persistence on `localStorage`, not IndexedDB**, for MVP JSON state (**Classes**, **Rosters**, **Points**, text **Hooks**), using native `Blob` + `<input type="file">` for export/import—avoiding IndexedDB schema/async boilerplate until binary assets (audio/images) require it.
2. **Prefer Cloudflare Pages (or Netlify Free) over Vercel Hobby** for static hosting, because Vercel's Hobby Terms of Service strictly prohibit commercial or institutional use beyond personal non-commercial projects, whereas Cloudflare Pages Free offers unlimited static bandwidth and requests.

---

## Context & Constraints

- **Teacher-operated, projector-first SPA:** One **Teacher** runs Zingified on a laptop projected to the class; **Students** never operate it ([GLOSSARY.md](../../GLOSSARY.md)).
- **Shared state across six Tools:** Roster & Attendance, Name Picker, Group Maker, Timer, Leaderboard, and Lesson **Hooks** all read and mutate the active **Class**'s **Roster**, **Points**, and global mute state.
- **Heavy game-like animation & sound:** Slot reels, card dealing, flip digits, and sound effects with a global mute toggle.
- **Local-first, zero backend:** Data lives in the browser with file export/import for backups and co-teacher hand-off via a shared static URL.
- **Prototype → Spec workflow:** Throwaway `prototype/<name>` branches precede the final Design System (`docs/design-system.md`) and MVP (`docs/mvp-spec.md`) specs.

---

## Candidate Comparison

| Criterion | **React + Vite + TS + Tailwind + Motion** *(Recommended)* | **SvelteKit (`adapter-static`)** | **Astro (+ Islands)** |
| :--- | :--- | :--- | :--- |
| **App Model Fit** | Pure client-side SPA out of the box (`index.html` + `dist/`). Zero SSR/hydration mismatch with browser storage or `AudioContext`. | Meta-framework built for SSR/routing first; SPA mode requires disabling SSR (`export const ssr = false`) and configuring `@sveltejs/adapter-static` with a fallback (`200.html`). | Multi-page static HTML with isolated islands. Poor fit for a single-screen interactive app sharing live **Class**/**Roster**/**Point** state across **Tools**. |
| **Game-like Animation** | `motion/react` (MIT) covers `AnimatePresence` (card deal enter/exit), `layout`/`layoutId` (group/leaderboard reordering), `useAnimate` + `stagger` (slot reel / **Hook** timelines), springs, and `<MotionConfig reducedMotion="user">`. | Built-in `svelte/motion` (`Spring`, `Tween`), `svelte/transition`, and `svelte/animate` (`flip`) handle basic physics, enter/exit, and keyed list reordering natively, but multi-step imperative timelines (slot reels, choreographed deals) still require manual `rAF`/CSS or adding `motion`. | Astro provides View Transitions (`<ClientRouter />`) for page navigation, not UI animation. Game-like animation still requires mounting React or Svelte inside an island. |
| **Sound Playback** | Standard Web Audio API (`AudioContext` unlocked on first user gesture) + global mute flag. No React-specific friction. | Standard Web Audio API (`AudioContext` unlocked on first user gesture). Works identically. | Standard Web Audio API, but `AudioContext` and mute state must live outside islands (e.g., module/Nano Stores) to persist across **Tools**. |
| **Local-first & Export/Import** | Direct synchronous `localStorage` + `Blob` / `URL.createObjectURL` / `file.text()`. Zero SSR guards needed. | Works cleanly once `ssr = false` is set, though SvelteKit load hooks still require browser awareness if prerendering is ever enabled. | Island isolation blocks React/Svelte Context across **Tools**; requires external Nano Stores (`@nanostores/*`) or `CustomEvent`s, or one giant `client:only` island (which defeats Astro). |
| **Zero-Cost Static Deploy** | `npm run build` outputs static `dist/`. Auto-detected by Cloudflare Pages, Netlify, and Vercel. | `npm run build` with `adapter-static` outputs static `build/` directory. | `astro build` outputs static `dist/`, easy to deploy anywhere, with extra build/island complexity for zero gain here. |
| **Throwaway Prototype → Spec Fit** | `npm create vite@latest -- --template react-ts` + `@tailwindcss/vite` + `motion` gives a single-command, single-directory sandbox per `prototype/*` branch. | Fast to scaffold too, but SvelteKit directory conventions (`src/routes/+layout.js`, `+page.svelte`, adapter config) add ceremony for single-screen **Tool** prototypes. | Worst fit: splitting a **Tool** into `.astro` + island files + Nano Stores slows down throwaway prototyping. |

---

## Detailed Evaluation by Criterion (Primary Sources)

### 1. Game-like Animation (Slot Reels, Card Dealing, Flip Digits)

- **Motion for React (`motion/react`)** is MIT-licensed and free for personal and commercial use ([Motion Quick Start](https://motion.dev/docs/react-quick-start)). It provides the exact four primitives Zingified's six **Tools** need without mixing multiple animation libraries:
  - **`AnimatePresence`** (`mode="sync" | "wait" | "popLayout"`) animates elements out when unmounted—essential for Name Picker card dealing/discarding and **Hook** slide transitions ([Motion AnimatePresence](https://motion.dev/docs/react-animate-presence)).
  - **Layout animations (`layout` and `layoutId`)** automatically animate position/size changes across flexbox/grid updates—ideal for Group Maker shuffling **Students** into teams and Leaderboard rank shifts ([Motion Layout Animations](https://motion.dev/docs/react-layout-animations)).
  - **`useAnimate` + `stagger`** provides scoped imperative animation sequences for multi-beat slot-reel spins, countdown flip-digit pulses, and **Hook** reveals ([Motion `useAnimate`](https://motion.dev/docs/react-use-animate)).
  - **Spring physics & projector accessibility:** Default spring physics (`type: "spring"`) create tactile Neo-brutalist snaps, while wrapping the app in `<MotionConfig reducedMotion="user">` (or reading `useReducedMotion()`) globally respects `prefers-reduced-motion: reduce` ([Motion Accessibility / `useReducedMotion`](https://motion.dev/docs/react-use-reduced-motion)).
- **Why SvelteKit falls slightly short here:** Svelte 5 ships `Spring` and `Tween` classes in `svelte/motion`, `fade`/`fly`/`scale` in `svelte/transition`, and `animate:flip` in `svelte/animate` ([`svelte/motion`](https://svelte.dev/docs/svelte/svelte-motion), [`svelte/transition`](https://svelte.dev/docs/svelte/svelte-transition), [`svelte/animate`](https://svelte.dev/docs/svelte/svelte-animate)). Those are clean for list FLIPs and numeric tweens, but lack a built-in equivalent to `useAnimate` timelines or `layoutId` shared-element morphing across views.
- **Why Astro falls short here:** Astro's View Transitions (`<ClientRouter />`) target multi-page document navigation ([Astro View Transitions](https://docs.astro.build/en/guides/view-transitions/)). In-page slot reels and card dealing still depend on an embedded React or Svelte island anyway.

### 2. Sound Playback

- All three stacks run in the browser and share the same platform constraint: modern browsers block unmuted audio before a user gesture, starting a new `AudioContext` in the `"suspended"` state until `.resume()` is called inside a `click`, `touchstart`, or `keydown` handler ([MDN Autoplay Guide](https://developer.mozilla.org/en-US/docs/Web/Media/Autoplay_guide), [MDN Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)).
- In a **React + Vite SPA**, a single module-scoped `AudioContext` unlocked on the **Teacher**'s first click/keypress—paired with a global `muted` boolean in app state—covers short arcade/toy sound effects (slot ticks, card flips, timer chimes, point dings) with zero extra audio library dependencies.
- In **Astro**, splitting **Tools** into separate islands forces audio state and the mute toggle out into external stores or DOM events; in a single SPA, it stays in one place.

### 3. Local-First Persistence & File Export/Import

- **Browser storage (`localStorage` first, IndexedDB later if needed):**
  - `localStorage` stores string key-value pairs synchronously up to a strict ~5 MB per-origin limit ([MDN Web Storage API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API)). For MVP **Classes**, **Rosters** (names + SVG/preset avatar IDs), **Points**, and text **Hooks**, 5 MB holds orders of magnitude more JSON than one **Teacher** needs, with zero async initialization or schema migration code.
  - **IndexedDB** stores structured objects, `Blob`s, and `ArrayBuffer`s asynchronously against a much larger dynamic disk quota ([MDN IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)). Reserve IndexedDB for a future phase only if **Teachers** upload custom photos or audio files; regardless of backend, handle `QuotaExceededError` and optionally call `navigator.storage.persist()` to reduce browser eviction under disk pressure ([MDN Storage Quotas and Eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)).
- **File export/import:** Standard Web File APIs require zero packages—generate a JSON download via `new Blob([json], { type: "application/json" })` + `URL.createObjectURL(blob)` and read uploaded backups via `<input type="file">` + `await file.text()` ([MDN `File`](https://developer.mozilla.org/en-US/docs/Web/API/File), [MDN `Blob.text()`](https://developer.mozilla.org/en-US/docs/Web/API/Blob/text)).
- **Why Astro adds friction:** Astro islands are isolated across framework trees, so React/Svelte Context does not cross island boundaries; Astro's own docs recommend Nano Stores (`nanostores`) or `CustomEvent`s to share state between `client:only` islands ([Astro Islands Architecture](https://docs.astro.build/en/concepts/islands/), [Astro Sharing State](https://docs.astro.build/en/recipes/sharing-state/)). For a single-page classroom app, that is pure accidental complexity.

### 4. Zero-Cost Static Deploy for Co-Teachers

- **Vite (`vite build`)** bundles `index.html` and TypeScript/React assets into a pure static `dist/` folder with `vite preview` for local verification ([Vite Building for Production](https://vite.dev/guide/build), [Vite Deploying a Static Site](https://vite.dev/guide/static-deploy)).
- **Recommended primary host — Cloudflare Pages (Free):**
  - **Unlimited bandwidth and unlimited requests** for pure static assets, up to 20,000 files per site (25 MiB max per file), and 500 builds/month ([Cloudflare Pages Limits](https://developers.cloudflare.com/pages/platform/limits/)).
  - No non-commercial restriction blocking school or co-teacher distribution.
- **Secondary option — Netlify (Free plan):**
  - Uses a 300 credits/month pool (15 credits per production deploy, 20 credits per GB bandwidth—roughly 15 GB/month if spent on traffic—and 0 credits for Deploy Previews), hard-pausing sites if credits hit 0 ([Netlify Credit-based Pricing](https://docs.netlify.com/manage/accounts-and-billing/billing-for-credit-based-plans/how-credits-work/)). Fine for small co-teacher sharing, though tighter than Cloudflare Pages.
- **Caution on Vercel (Hobby plan):**
  - While Vercel auto-detects Vite static sites (100 GB Fast Data Transfer on Hobby), Vercel's Terms of Service state the Hobby plan is strictly for **personal, non-commercial use** ([Vercel Fair Use Guidelines](https://vercel.com/docs/limits/fair-use-guidelines), [Vercel Terms of Service](https://vercel.com/legal/terms)). If Zingified is ever used inside a school/district context or monetized later, Hobby would require upgrading to Pro. Choosing **Cloudflare Pages** avoids that cliff from day one.
- **SvelteKit comparison:** Requires adding `@sveltejs/adapter-static` and configuring `fallback: '200.html'` + `ssr = false` to produce an equivalent client-only static bundle ([SvelteKit `adapter-static`](https://svelte.dev/docs/kit/adapter-static), [SvelteKit Single-page apps](https://svelte.dev/docs/kit/single-page-apps)).

### 5. Fit for Throwaway Prototype → Spec Workflow

- **React + Vite + Tailwind CSS v4** starts cleanly from `npm create vite@latest -- --template react-ts` ([React — Build a React App from Scratch](https://react.dev/learn/build-a-react-app-from-scratch)) and `@tailwindcss/vite` with a single `@import "tailwindcss";` CSS entry ([Tailwind CSS v4 Vite Guide](https://tailwindcss.com/docs/installation/using-vite)).
- Neo-brutalist design tokens (thick black borders, hard offset shadows, warm cream/yellow surfaces) live directly in CSS `@theme` variables without extra config files, making throwaway `prototype/<name>` branches fast to spin up, demo on a projector, discard, and distill into `docs/design-system.md` and `docs/mvp-spec.md`.

---

## Summary Decision

Use **React + Vite + TypeScript + Tailwind CSS v4 + Motion (`motion/react`) + `localStorage` (JSON + File API export/import) + native Web Audio API**, deployed statically to **Cloudflare Pages** (or **Netlify Free**). Skip Astro (island isolation works against shared **Tool** state) and skip SvelteKit (SSR ceremony and weaker imperative timeline ergonomics for slot/card choreography).
