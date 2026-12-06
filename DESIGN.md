# Design System: The Joker's Hunt (GUVoices × German Festival)

**Project:** `k7d3000/jokers-hunt` (`https://jokers-hunt.vercel.app`)  
**Brand Collaborators:** GUVoices Debate Club × German Club (German Festival — 8 Dec 2026)

---

## 1. Visual Theme & Atmosphere

*The Joker's Hunt* blends **editorial collegiate festival energy** with **tactile neo-brutalist playing-card craft**. Across both its digital app and physical printed materials (competition invites, proposals, event posters, and campus QR checkpoint signs), the aesthetic feels energetic, bold, theatrical, and unmistakably handcrafted:

- **Print & Festival Posters:** Anchored by blueprint graph-paper grids, punchy primary-tinted Cobalt Blue (`#146fa9`) and warm archival Cream (`#fffaf0`), sweeping German tricolor ribbons, red starburst stickers, four-point cream sparkles, and crisp playing-card silhouettes.
- **Digital Experience (Dark Mode Default):** Transitions the same playful editorial card world into a dramatic **Midnight Espionage Navy** (`#091827`) with subtle grid textures, ambient gold and rose glows, high-contrast typography, and crisp neo-brutalist borders.
- **Physical Print Legibility:** Regardless of dark or light digital theme, printable QR checkpoint posters always isolate the QR matrix inside a pure high-contrast white playing-card focal frame (`#ffffff` with `#131d2a` border) so mobile cameras lock onto the code instantaneously in campus hallways or outdoors.

---

## 2. Color Palette & Roles

### Core Brand & Festival Colors
- **Festival Blueprint Cobalt** (`#146fa9`) — Signature brand backdrop for official posters (`public/poster.webp`), primary digital light-mode hero grids, secondary action buttons, and blue suit accents (`♠` / `♣`).
- **Midnight Espionage Navy** (`#091827`) — Primary canvas for the default Dark Mode experience, venue broadcast leaderboard (`/admin/screen`), and organizer control room.
- **Deep Ink Slate** (`#131d2a`) — High-contrast primary typography on light surfaces, crisp neo-brutalist card borders, hard offset drop shadows, and QR code modules.
- **Archival Card Cream** (`#fffaf0` / `#fff7e4`) — Warm playing-card stock surface for printable posters, collector victory cards, light-mode containers, and primary light typography on dark/cobalt grounds.
- **Pure Scan White** (`#ffffff`) — Strictly reserved for the quiet-zone frame behind printable QR codes to guarantee maximum camera contrast.

### Accents & Festival Motifs
- **Joker Festival Gold** (`#ffd52f`) — High-energy primary call-to-action buttons, `#1` leader badges, checkpoint number pills, hard neo-brutalist card shadows, and the gold band of the German tricolor wave.
- **Club Debate Rose** (`#cf5a83` / `#b9446f`) — Secondary editorial accent for red playing-card suits (`♥` / `♦`), stage headings, inner ornamental borders, and ambient dark-mode glow.
- **Festival Starburst Crimson** (`#dc2e2a` / `#d62828`) — Reserved specifically for print/poster graphic punches: the multi-point starburst sticker and the crimson band of the German tricolor ribbon.
- **Muted Slate Steel** (`#5a6875` on light / `#9eb4ca` on dark) — Supporting subtitles, timestamps, helper copy, and secondary metadata.
- **Emerald Verified Green** (`#1e9a62` on light / `#5ee6a0` on dark) — Live connection pulse indicators, QR-verified banners, and finished-team time pills.

---

## 3. Typography Rules

- **Display / Headline Font:** `Archivo Black` (`var(--display)`), uppercase, tight negative tracking (`-0.03em` to `-0.04em`), heavy graphic presence. Used for mastheads (`THE JOKER'S HUNT.`, `GU VOICES`, `CHECKPOINT 01`), stage titles, and poster calls-to-action.
- **UI & Body Font:** `Archivo` (`var(--body)`), weights `600–900` for crisp labels, pills, instructions, and readable clues. Wide uppercase tracking (`+0.08em` to `+0.14em`) on micro-labels (`CLUE TO FIND THE QR CODE`, `CAN'T SCAN? BACKUP CODE`).
- **Playing-Card & Suit Flourishes:** Classical serif (`Georgia, serif`) reserved strictly for playing-card corner indices (`JOKER`, `Q`, `K`, `01`) and suit pips (`♠ ♥ ♦ ♣ ★`).
- **Numeric Discipline:** `font-variant-numeric: tabular-nums` on all timers, ranks, card progress counters, and backup codes (`TEST0001`).

---

## 4. Component Stylings

- **Playing-Card Focal Frames (Digital & Print):** Gently rounded playing-card corners (`8px–14px`), crisp ink border (`2px–3px solid #131d2a`), inner fine ornamental hairline border, and hard neo-brutalist offset shadow (`4px–8px` solid `#131d2a` or `#ffd52f` — never muddy blur shadows).
- **Buttons:** Sturdy pill or subtly rounded rectangles (`6px–8px`), crisp borders, uppercase bold labels, tactile micro-press feedback (`scale(0.96)`), and sliding directional arrow cues on hover.
- **Badges & Pills:** Full pill-shaped (`999px`) status chips for `CHECKPOINT 01`, `YOU`, `LIVE`, and `QR VERIFIED`.
- **Official Co-Brand Lockup (Print & Proposals):** Circular **GUVoices Debate Club** (`/debate-logo.png`) and **German Club** (`/german-logo.png`) emblems paired side-by-side inside white-rimmed badges in the upper-right header, echoing the official `GU VOICES · German Festival` event poster.
- **German Tricolor Wave Ribbon (Print & Proposals):** Three-band graphic wave (Deep Ink `#131d2a`, Festival Crimson `#d62828`, Festival Gold `#ffd52f`) sweeping behind the focal playing-card QR stage to tie physical checkpoints directly to the broader festival collateral.

---

## 5. Layout Principles & Print Guidelines

- **Grid Backdrop:** Subtle blueprint square grid (`39px–44px` spacing) unifies web views, invites, proposals, and printed checkpoint sheets.
- **Hierarchy on A4 Checkpoint Posters (`210mm × 297mm`):**
  1. **Masthead Zone:** Co-brand lockup (`THE JOKER'S HUNT · GU VOICES × GERMAN FESTIVAL`) + Debate Club & German Club emblems + Festival Starburst accent.
  2. **Focal Playing-Card QR Stage (~45% height):** Oversized high-contrast QR code inside a white playing-card frame with corner checkpoint index (`01 ♠`), gold checkpoint pill, and bold stage title.
  3. **Action Directive:** Short, scannable instruction (`SCAN TO UNLOCK YOUR NEXT CLUE` — zero clutter, readable from 2 meters away).
  4. **Backup Code Ticket Strip:** High-contrast monospace 4-character mixed backup code (`K7#Q` — letters, digits, and symbols) inside a clean dashed ticket stub, with no extra bottom date or location clutter.
- **Print Reliability:** Always enforce `print-color-adjust: exact; -webkit-print-color-adjust: exact;` on printable poster sheets, preserve a generous white quiet zone around every QR code, and avoid placing busy artwork behind the QR modules.
