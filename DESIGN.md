# BookKar — Poster-Artist Redesign · Build Log

## Human techniques I found (Phase 1 research)

**From the 6 poster references:**

1. **SweetTape / taped-poster** — tape is *structural*, not decoration: semi-transparent
   beige strips, slightly rotated, with **torn/jagged ends**, physically "holding" each card
   to the board; cards sit askew like pasted paper, never in a perfect grid.
2. **Ayzz / Instagram sticker-typography** — lettering treated as **die-cut stickers**:
   strong cut-out silhouette, thick outline, a white sticker border *under* the ink border.
3. **Risograph** — **deliberate misregistration**: each ink layer is offset 1–2px in one
   consistent direction, leaving a thin color fringe at the edges; flat spot inks, no
   gradients, coarse paper tooth showing through the ink layer.
4. **Zine cut-and-paste** — **broken grid** + "one spot color stops the chaos getting
   muddy": torn edges, marker scrawls, circled words, photocopy halftone grain, strict
   paper/ink palette + one accent.
5. **Screen-print gig poster** — ink sits ON the paper: scanned-texture overlays at low
   opacity in multiply over flat fills, visible halftone dots, and presses that physically
   compress (shadow shrinks to ~1px under a pressed button).
6. **Editorial magazine cover** — "type attack" + syncopated headlines: oversized condensed
   type that **overlaps the elements below it**, size alone carries hierarchy, subheads stay
   small and left-aligned.

**Software techniques → web mimics (CSS/SVG only, no image imports):**

- **Photoshop paper grain** → inline SVG `feTurbulence type=fractalNoise baseFrequency=0.7
  numOctaves=2` as a data-URI on a full-page `::after`, opacity ~0.06, `mix-blend-mode: multiply`.
- **Photoshop halftone dots** → `radial-gradient(circle, ink 1px, transparent 1.2px)` with
  **hard stops** (renders as flat dots, no visible gradient wash), tiled 8px, low opacity.
- **Photoshop distressed tape** → `clip-path: polygon(...)` jagged ends + the same
  feTurbulence noise layered *inside* the tape background.
- **Illustrator rough stroke / hand-drawn underline** → inline SVG `<path>` with wobbly
  cubic curves + `stroke-linecap="round"`, two passes (a double marker stroke), never a rect bar.
- **Illustrator sticker outline** → `box-shadow: 0 0 0 2.5px #fff, 0 0 0 4.5px #111` (white
  die-cut border under ink).
- **Procreate marker swipe** → thick lime SVG stroke path placed behind one word, slightly
  rotated, overshooting the text edges like a real highlighter.
- **InDesign grid break** → one headline word pulled down over the card grid (negative
  margin / translate), subheads left-aligned.
- **Figma intentional break** → deterministic "random" micro-rotations (−0.75° … +1°) on
  nth cards so nothing aligns perfectly.

## Applied to BookKar (Phase 2)

- Paper grain overlay (feTurbulence) page-wide; halftone dots on Deep Green hero,
  What-you-get, footer and salon color blocks.
- Hand-drawn SVG underline below WORK (4px gap, no overlap) + riso misprint
  (1.5px orange offset text-shadow) on display headlines.
- Handwritten Caveat note "lahore wali booking, asaan" rotated −4° in hero.
- Urdu line: own line, `dir="rtl"`, Noto Nastaliq Urdu, 14px, line-height 1.8, white on green.
- Tape: torn clip-path + grain; top edge of booking/pricing cards only, never covering badges.
- Sticker badges: die-cut (white outline + ink border), rotated −3°.
- Buttons: uneven 4/5px hard shadow; press = move down 2px+ and shadow shrinks to 1px.
- Cards: rough double-ink outline (marker variation), per-index −2°…+2° rotations.
- Hero collage: booking cards overlap the hero's bottom edge on desktop, stack with 12px
  gap on 375px; pricing cards overlap slightly on mobile; 32px bottom page padding.
- Zero gradients, zero blur/glassmorphism (nav + dialog backdrop-blur removed), flat print colors only.

## Phase 3 — App screens (Booking / Owner / Admin only, Landing locked)

- Booking: sticker service cards (torn tape top-left, ±2° rotation, die-cut CHECK sticker when picked),
  paper-tab date strip (today = deep green, selected = green + lime ring + check dot),
  printed-ticket slots (8px gap, micro-offsets, TAKEN = dashed SVG strike + label),
  torn-top receipt sticky bar, brand confirm buttons, torn-both receipt on success.
- Owner: paper-slip timeline (tape + tilt per slip), torn ticket stat minis, status stickers
  (pending lime / confirmed green / done grey / cancelled red struck), Done now opens the
  WhatsApp preview dialog like Confirm/Cancel, marker-highlighted prices in Services,
  paint-swatch accent picker, big-sticker closed-today toggle.
- Admin: torn ticket stats with halftone ink, paper-slip bookings overview, mobile salon
  slips with tape, sticker-card initial services in Add Salon.
- Readability: all low-opacity ink text in these screens raised to ≥ 60% ink; placeholders ≥ 50%.
- New primitives: `.torn-top`, `.torn-both` (clip-path jags), `.ticket-shadow`
  (drop-shadow follows the torn silhouette — hard, no blur), `TakenStrike` (inline SVG).

