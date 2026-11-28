# The Joker's Hunt — Agent & Project Handoff Notes

This file captures the project context, architecture, and locked-in UI/UX preferences so any Antigravity agent (desktop or cloud) can continue smoothly without undoing intentional design decisions.

## Project Overview
- **Repository:** `k7d3000/jokers-hunt` (public GitHub repo)
- **Live deployment:** `https://jokers-hunt.vercel.app` (auto-deploys from `main`)
- **Stack:** Next.js 15 (App Router), React, TypeScript, Supabase (PostgreSQL), Lucide icons, custom CSS (`src/app/globals.css`, `src/app/hunt.css`)
- **Organizer URLs (intentionally separate from the player header):**
  - Organizer portal & Control Room: `/admin`
  - Venue broadcast live leaderboard: `/admin/screen`

## Locked-In Design & UX Preferences (Do Not Undo)
1. **Default Theme — Dark Mode + Toggle Everywhere:**
   - The app defaults to **Dark Mode** (`data-theme="dark"` on `<html>` in `src/app/layout.tsx` and initial state `'dark'` in `src/app/page.tsx`, `src/app/admin/page.tsx`, and `src/components/LiveLeaderboard.tsx`).
   - Theme preference is shared and persisted in `localStorage` under `jh-theme`.
   - Players switch Light/Dark via the top-right **Settings** button; organizers have a **Light / Dark** toggle on `/admin` (login + dashboard) and `/admin/screen`.
   - Keep printed QR checkpoint posters black-on-white in both themes so they scan reliably.
2. **Main Menu Hero Deck:**
   - **No tagline paragraph** after `THE JOKER'S HUNT.` so the Joker and flanking Queen/King cards stay large and prominent.
   - **Joker animation:** 24/7 continuous gentle breathing/levitation float (NOT cursor-hover-triggered).
   - **Dashed orbit ring:** Strictly **clockwise 24/7 rotation**, **non-interactive** (never expands or tilts on hover).
   - **Card flip:** Clicking the Joker performs a smooth 3D flip animation to its back side.
   - **Reduced motion:** Do NOT add blanket `@media (prefers-reduced-motion: reduce)` rules that kill animations (the owner's OS has reduced motion enabled).
3. **Settings, Looping Spy Music & Sound Effects (`src/lib/sound.ts`):**
   - Top-right header has a **Settings** button (do NOT put an Organizer login button in the player header).
   - Settings modal controls: **Theme (Light / Dark)**, **Spy Mission Music (ON / OFF)**, and **Sound Effects (ON / OFF)** (`jh-theme`, `jh-music`, `jh-sfx`).
   - Audio uses pure Web Audio API (no external audio files or CSP changes): a looping 5/4 spy-thriller groove + subtle, non-annoying contextual UI SFX.
4. **Loading, Checkpoints & Celebrations:**
   - Full-screen loading uses the spinning 3D Joker card (`JokerLoader` in `src/components/HuntIntro.tsx`).
   - **No checkpoint verified popup overlay** — verifying a checkpoint transitions directly inline to the unlocked puzzle.
   - **Puzzle-solved celebration** stays lightweight, smooth (60fps GPU-only, **no `backdrop-filter: blur()`**), and readable (~3.4s with a Continue button).
   - **Victory screen** has confetti, lists the team name + crew member names, and downloads a 1080×1520 PNG victory card (`src/lib/victory-card.ts`) instead of printing.
5. **Player Leaderboard (`view === 'leaderboard'` in `src/app/page.tsx`):**
   - Clean summary bar (`Teams`, `Finished`, `Your Rank`).
   - Top 3 shown only in the Podium (no duplicate Top-3 rows in the list below; `#4+` shown in the paginated list).
   - **No repetitive `♠ ♥ ♦ ♣ ★` pip rows** and **no noisy bottom scatter/card pile** — progress uses clean progress bars + `X/Y` counts.
   - **No outer blue `outline`** on your own team's podium card — mark your team cleanly *inside* with the `YOU` pill badge.
   - Mobile list header uses `RANK · TEAM · CARDS · STATUS` with fixed column widths so labels never collide on narrow phones.

## Pre-Launch Testing Features (Remember Before Live Event)
- `ensureTestStages()` in `src/lib/server.ts` auto-seeds 5 sample stages when the `stages` table is empty. Replace these with real campus stages via `/admin` before launch.
- Organizer-gated universal test bypass code (`isAdminUniversalCode` in `src/lib/server.ts`, requires an active `joker_admin` session cookie) exists for quick organizer QA before launch — remove or disable before going live if desired.

## Key Files
- `src/app/page.tsx` — Main player app (home, register/rejoin, game dashboard, victory, player leaderboard).
- `src/components/HuntIntro.tsx` — `HuntHeader`, `HuntStory`, `HuntTabs`, `HuntDialog` (Rules, Cards, Settings), `JokerLoader`.
- `src/app/hunt.css` — All modern theme, animation, leaderboard, settings, and dark-mode styling.
- `src/lib/sound.ts` — Web Audio API engine (5/4 spy music loop + UI sound effects).
- `src/lib/victory-card.ts` — Canvas PNG victory card generator & download helper.
- `src/app/admin/page.tsx` — Organizer portal & Control Room (`/admin`).
- `src/components/LiveLeaderboard.tsx` — Venue broadcast display (`/admin/screen`).
- `src/lib/server.ts` — Supabase server helpers, session auth, stage seeding.

## Commands & Verification
```bash
npm install
npm run typecheck
npm run dev
```
If `.env.local` is not present locally, run production build verification with placeholder env vars:
```bash
SUPABASE_URL=https://example.supabase.co SUPABASE_SERVICE_ROLE_KEY=dummy SESSION_SECRET=dummy-secret-value-for-build-check-only npm run build
```
Always push verified changes to `origin/main` so Vercel auto-deploys.
