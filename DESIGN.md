# Wingman site · OVERPRINT

Planning record for the marketing site rebuild (started 7 Nov 2026). Product truth lives in `PRODUCT.md` and `CLAUDE.md` §1–§2. This file owns the visual world. Style tile: `.scratch/site/style-tile.html` (screenshot `style-tile-full.png`).

---

## 1. Concept Card (/awwwards Phase 1)

The concept was pinned by the owner's brief, so Phase 1's three-way comparison is skipped. The card below records it.

```
Idea:        Wingman is a print run: you, your team and the agent are each one ink pass on the
             same live session, and the work only exists where the passes line up.
Metaphor:    The risograph press. Every colour is a separate drum, a separate hand; the image
             appears only in register.
Signature:   REGISTRATION. Layers arrive off-register (C/M/Y offset, tilted, glitched) and snap
             into register exactly when the copy explains people and the agent lining up on one
             session. Recipes: loader exit (DriftWall flat → Flip → C/M/Y snap), hero step change
             (RGB offset 6→0 px on DitherVeil), manifesto overprint (misregistration closes on
             scroll), route change (page splits into C/M/Y offsets and snaps back).
Emotion:     First 3 s: a wall of ten posters drifting, then a press "clunk" as they lock flat
             into one sharp frame. Curious, then certain.
Motion verb: "register": plates slide on their pins and stop dead. Offset → 0 with a short,
             heavy deceleration and no bounce.
Screenshot:  Hero frame: "SAME ROOM. SAME RUN." in Big Shoulders 900 over a Floyd-dithered wave,
             a Vermilion-rimmed circle showing the real colour photo under the pointer.
```

**Anchor (why this can't move to another brand):** Wingman's four pillars are all about several people and one agent agreeing on one state (shared state, redirect, handoff, presence). Registration is literally that: several passes agreeing on one image.

**Section ↔ pillar map**

| # | Section | Pillar / fact | Registration beat |
|---|---|---|---|
| 00 | Loader | (brand) | wall tilts flat, centre poster Flip-scales, C/M/Y snap into hero |
| 01 | Hero | the product in one line | each step change = RGB 6→0 px; headline chars arrive off-register and lock |
| 02 | Manifesto | the idea | spot inks overprint; offset closes with scroll |
| 03 | Shared live state | pillar 1 | four panels update on the same tick (one registered frame) |
| 04 | Redirect | pillar 2 | signal tears and changes direction without progress resetting |
| 05 | Handoff | pillar 3 | colour mapping passes from palette A to palette B without a cut |
| 06 | Presence | pillar 4 | tunnel words converge on one centre |
| 07 | Budgets | turn/token budgets (CLAUDE.md L1) | pixel counters fill to a hard ceiling and stop |
| 08 | Browser | in-browser (CLAUDE.md §3.1) | ASCII tab resolves into the real logo |
| 09 | Posters | brand | debossed plates line up on the paper |
| 10 | Footer | CTA | logo prints in one clean pass |

---

## 2. Art direction system (/awwwards Phase 2)

### Brand palette (sampled from the ten posters)

| Name | Hex | Role |
|---|---|---|
| Ink | #121113 | dark ground, text on light |
| Graphite | #312F2D | second dark ground, muted text on light |
| Bone | #F6E3D5 | logo cream, text on dark, light ground |
| Paper | #F9E2C3 | riso paper stock, light ground |
| Oxblood | #7D302F | deep accent, link underline on dark |
| Vermilion | #BF4735 | reveal rim, focus ring, the one live accent |
| Cobalt | #303B92 | field colour (07), duotone ink (01) |
| Lilac | #7E7BB5 | reserved (never as a glow on black) |
| Apricot | #E38A5F | contour lines (03), warm accent on dark |
| Mauve | #6D5B69 | captions on Paper (09) |

### Riso spot inks (verified against stencil.wiki via `riso-colors@1.0.1`)

| Ink | Hex | Z-type | Pantone |
|---|---|---|---|
| Fluorescent Pink | #FF48B0 | S-4287 | 806 U |
| Yellow | #FFE800 | S-4279 | Yellow U |
| Teal | #00838A | S-4269 | 321 U |
| Federal Blue | #3D5588 | S-4265 | 288 U |
| Orange (added for 04) | #FF6C2F | S-4283 | Orange 021 U |
| Blue (added for 04) | #0078BF | S-4257 | 3005 U |

All four of the brief's proposed hexes match the chart exactly. No adjustment needed.

### Per-section inks · type · technique

| # | Direction | Inks (2–3) | Typeface | Technique |
|---|---|---|---|---|
| 00 | — | Ink · Bone · Graphite | JetBrains Mono (counter) + Orbit logo PNG | DriftWall poster wall, grayscale, registration exit |
| 01 | A/B/C/E/G mix | per step: Ink/Bone · Cobalt/Paper · Graphite/Bone · Oxblood/Apricot · rgb; rim Vermilion | Big Shoulders Display 900 caps | DitherVeil: floyd · bayer · atkinson · lines · noise |
| 02 | A Riso | Fluorescent Pink · Yellow · Federal Blue on Paper | Boska 700 | spot-ink overprint + Paper `halftone-cmyk` / grain on wave photo |
| 03 | D Topographic | Graphite · Bone · Apricot | Switzer 600 + JetBrains Mono panels | three.js plane: luminance heightfield → animated contour lines |
| 04 | C CRT | Ink · Riso Orange · Riso Blue | Big Shoulders 800 lowercase | three.js post: scanlines, RGB split, barrel, horizontal tear |
| 05 | E Infrared | A: Oxblood/Teal → B: Apricot/Cobalt, on Paper | Boska italic + JetBrains Mono counter | three.js false-colour channel swap, palette lerp |
| 06 | G Fisheye | Bone · Ink · Vermilion | Unbounded 200–900, extreme width | DOM/CSS fisheye tunnel (no GL), StringTune magnetic |
| 07 | B Dither | Cobalt · Yellow | Silkscreen 400/700 | Paper `image-dithering` on pylon photo |
| 08 | ASCII | Paper · Ink · Vermilion | JetBrains Mono | ASCII Magic tab → Orbit logo (canvas 2D, no GL) |
| 09 | F Emboss | Paper · Graphite · Mauve | Switzer 600 blind + Boska italic | raking-light deboss (CSS normal-map lighting on Pexels paper photo; no extra GL) |
| 10 | — | Ink · Bone · Apricot | Boska 400 + italic | logo print, StringTune magnetic links |
| 404 | B | Graphite · Bone | Big Shoulders 900 | static Atkinson dither of the LRO Moon (pre-rendered) |

Every neighbouring pair changes at least three of: palette, type, technique, composition, subject, texture. No black + purple glow anywhere. Lilac is never used as a light source on Ink.

### Type

| Family | Weights | Role | Licence (page checked 7 Nov 2026) |
|---|---|---|---|
| Switzer | 400/500/600 | body, UI, 03 + 09 display | ITF Free Font License v2.0 (Fontshare "Closed Source"). Self-hosting via @font-face on own sites explicitly permitted; no redistribution of files, no derivative fonts |
| Boska | 400/700 + italic | editorial: 02, 05, 09 captions, 10 | ITF FFL v2.0, same terms |
| Big Shoulders Display | 600–900 | 01 hero, 04, 404 | SIL OFL 1.1 |
| Unbounded | 200–900 var | 06 tunnel | SIL OFL 1.1 |
| Silkscreen | 400/700 | 07 pixel counters | SIL OFL 1.1 (chosen over Pixelify Sans: crisper at 8 px multiples) |
| JetBrains Mono | 400/500 | annotations, counters, ASCII | SIL OFL 1.1 |

Files are self-hosted from `app/fonts/` via `next/font/local`. Big Shoulders and JetBrains Mono arrive as one variable file per weight; ship one file each.

Scale: `--t-mega clamp(4.5rem, 1rem + 15vw, 17rem)` · `--t-xl clamp(2.75rem, 1.4rem + 5vw, 6.5rem)` · `--t-l clamp(1.75rem, 1.3rem + 2vw, 3rem)` · `--t-m clamp(1.25rem, 1.1rem + .6vw, 1.625rem)` · `--t-body clamp(1rem, .95rem + .2vw, 1.125rem)` · `--t-s .875rem` · `--t-xs .75rem`. Display tracking runs -0.01 to -0.045em per family; Big Shoulders caps leading is 0.82.

### Grid, shape, motion

- 12 columns, gutter `clamp(16px, 2vw, 32px)`, outer margin = gutter. Three hanging lines (col 1, col 5, col 9) carry all text starts. On phones: 4 columns, 16 px margin.
- Radius: 0 everywhere (print stock is cut square). The one exception is the circular reveal in 01.
- Motion: one ease family. Registration snap = `expo.out`-like custom `"register"` (fast, heavy stop, no overshoot), 0.5–0.9 s. Drift = `none`/linear on the clock. Stagger 30–60 ms. Big plates move slower than small type.
- Hover treatment (one per role): primary CTA/nav = label splits into C/M/Y copies (aria-hidden) that slide 3 px apart and re-register; utility links = colour only; posters = colour returns (grayscale→colour) + 1-px deboss lift.
- Idle: hero DitherVeil `wander` keeps the reveal drifting; 03 contours flow slowly; posters wall drifts. All are on gsap.ticker and pause off-screen.

### Composition plan (layout families, each used once)

```
00 LOADER  full-bleed wall          01 HERO  scene (pinned 300vh)        02 MANIFESTO statement
┌───────────────────────┐           ┌───────────────────────┐            ┌───────────────────────┐
│ ▤ ▤ ▤ ▤ ▤  (tilted)    │           │LOGO              step 2/5│            │ ●(halftone wave)       │
│  ▤ ▤ [LOGO] ▤ ▤        │           │  ░░░░ dither ░░(◯)░░░   │            │ EACH PASS A HAND.      │
│ ▤ ▤ ▤ ▤ ▤      064%    │           │ SAME ROOM.              │            │ overprint, 8 cols →    │
└───────────────────────┘           │ SAME RUN.   sub (col 9) │            │          scroll closes │
                                     └───────────────────────┘            └───────────────────────┘
03 STATE  sticky narrative           04 REDIRECT full-bleed media          05 HANDOFF asymmetric pair
┌───────────────────────┐           ┌───────────────────────┐            ┌───────────────────────┐
│ contour field (GL)     │           │ ≡≡ CRT photo ≡≡≡≡≡≡≡≡ │            │[IR photo 7 cols] │ h2  │
│ h2 col1   ┌plan┐┌diff┐ │           │ change   ~~~tear~~~   │            │  A palette → B   │ctr  │
│           ┌term┐┌prev┐ │           │       course         │            │                  │body │
└───────────────────────┘           └───────────────────────┘            └───────────────────────┘
06 PRESENCE poster (centre)          07 BUDGETS data/facts                 08 BROWSER split frame
┌───────────────────────┐           ┌───────────────────────┐            ┌───────────────────────┐
│    t h e m            │           │ EVERY RUN HAS A        │            │ ┌ASCII tab──┐  h2      │
│   the agent  ●  chips  │           │ CEILING  [dither pylon]│            │ │ → logo     │  body    │
│      you              │           │ TURN [■■■□] TOKEN [■□] │            │ └───────────┘          │
└───────────────────────┘           └───────────────────────┘            └───────────────────────┘
09 POSTERS filmstrip (sequence)      10 FOOTER finale
┌───────────────────────┐           ┌───────────────────────┐
│ ▣ ▣ ▣ ▣ ▣ ▣ → (h-pan)   │           │ Pull up a chair.       │
│ debossed paper ground │           │ [Request early access] │
└───────────────────────┘           │ LOGO        colophon   │
                                     └───────────────────────┘
```

### Genericness test

- A generic model would put a purple-glow hero and three feature cards here. Instead: every pillar gets its own print process and layout family.
- A generic model would centre the wordmark with the orbit swoosh in every frame. Instead: the logo appears only in the loader, header, 08 and footer; the hero's poster is type plus dither.
- "Horizontal gallery as the only idea" is avoided because the gallery is section 09 of 11, and its content (ten posters) really is a sequence.

---

## 3. Engine rules

- Next.js App Router, TypeScript, Tailwind 4. One clock: Lenis `autoRaf:false`, driven by `gsap.ticker`. One ScrollTrigger per section maps progress 0→1 onto that section's uniforms and timelines.
- StringTune deviation: StringTune 1.2.7 runs its own fixed-FPS rAF loop and has no external-tick API (checked `dist/index.d.ts`: `start(fps)`, private `loop`). To limit the damage, it runs with `scrollDesktopMode/scrollMobileMode = 'disable'` (Lenis owns scroll) and is used only for `split`, `magnetic`, `impulse` and pointer `parallax`. Scroll progress always comes from ScrollTrigger, never StringTune `progress`. If its loop costs frames in QA, its modules get replaced with GSAP equivalents and this note gets updated.
- WebGL budget: at most 2 live contexts, only 1 animating. A GL manager mounts a section's canvas when it is within ±1 viewport and unmounts it after; unmounted sections show a pre-rendered still `<img>`. Paper Shaders components each own a context and count toward the budget. Context count is logged in dev.
- Reduced motion: no Lenis, no scrub, no GL, no trail, no loader; DitherVeil shows a static dither still; sections show stills + copy; route transitions crossfade.
- Mobile < 768 px: DriftWall 3 columns, DitherVeil `pixelSize 3`, no cursor trail, horizontal gallery becomes native scroll-snap.

---

## 4. Tools: where each one is used (or why not)

| Tool | Status (7 Nov 2026) | Use |
|---|---|---|
| /awwwards (juliobsz/skills) | installed `~/.claude/skills/awwwards` | the workflow, this card, `font.mjs`, `shoot.mjs`, `audit.mjs`, `og.mjs`, critic brief |
| /jury | installed | final blind score on the production build |
| taste-skill (`design-taste-frontend`) | installed | anti-slop review during the polish pass |
| impeccable 4.8.0 | installed (project), PRODUCT.md written | `npx impeccable detect src/` + critique/polish/audit passes; design hook active |
| gsap-skills (8) | installed | reference for ScrollTrigger, SplitText, Flip, plugins, React cleanup |
| React Bits MCP (shadcn) | connected; `@react-bits` registry in `components.json`; licence MIT + Commons Clause (checked LICENSE.md) | DriftWall-JS-CSS (00), DitherVeil-JS-CSS (01), ImageTrail-JS-CSS (cursor), added with `shadcn add`, internals untouched; 09 gallery candidate |
| 21st.dev MCP | connected after `API_KEY_21ST`; free tier: 2 component retrievals/day, AI generation off | owner rule: React Bits first; spend a 21st retrieval only if React Bits has nothing for the 09 gallery. Paper Shaders come from npm |
| Scrollhaus MCP | **skipped**: OAuth client registration rejected (HTTP 404). Owner made it optional | techniques taken from the brief §6; backfill if a working key arrives |
| Figma MCP | **dropped by owner** (Starter-plan call limit, View seat) | replaced by the HTML style tile |
| ASCII Magic | MIT library (github.com/kailashsr38/ascii-magic-art), not on npm under an obvious name; MCP not configured | 08: vendored from GitHub with its licence |
| gsap 3.15.1 | npm | ScrollTrigger (all sections), SplitText (01, 02), Flip (loader exit, route change), DrawSVG (orbit ellipse in footer), ScrambleText (03 panel text, 00 counter). MorphSVG: only if 08's ASCII→logo needs a vector morph, otherwise unused |
| lenis 1.3.27 | npm | smooth scroll on gsap.ticker |
| @fiddle-digital/string-tune 1.2.7 | npm; 9 tutorials read (`Wingman/site/public/String-Tune-Components/`) | split (02 words), magnetic (06 tunnel, 10 links), impulse (07 counters), parallax (pointer layers). Not used: progress (ScrollTrigger owns it), lazy (next/image), spotlight, position-tracker |
| animejs 4.5.0 | npm | on the one clock: `engine.useDefaultMainLoop = false` (v4 `Engine.wake()` skips its rAF when false) and `gsap.ticker.add(() => engine.update())` in `lib/engine/clock.ts`. Used for the loader's digit wheels (00) and the ASCII character choreography (08) |
| three 0.187 | npm | full-screen shader planes for 03, 04 and 05 only. No models, no meshes beyond a plane |
| ogl 1.0.11 | npm | DitherVeil's renderer |
| @paper-design/shaders-react 0.0.82 | npm, Apache-2.0 (NOTICE: "Powered by Paper Shaders", credited in /colophon) | `halftone-cmyk` + `paper-texture` (02), `image-dithering` (07) |
| Playwright 1.65 + axe-core 4.14 | npm, Chromium installed | QA screenshots, a11y |
| sharp | npm | WebP/AVIF photo derivatives |
| View Transitions | native in App Router | route change = re-registration; reduced motion = crossfade |

---

## 5. Milestone 00 + 01 decisions (7 Nov 2026)

**Photos (owner-approved).** Hero: 18 wave (floyd) · 09 fisheye night (bayer) · Moon (atkinson) · 05 peaks (lines) · 01 infrared tree (noise, rgb). 02: 19 cliff waves. 03: 04 ridge, lower 55%. 04: 11 static TV, and **13 light trails** as the plate revealed after the tear (the new direction). 05: 03 pines. 07: 16 pylon. 08: **12 CRT floral**, rendered as ASCII inside the tab before it resolves into the logo. 09: Pexels paper. 404: Moon. Never used: 08, 10, 14 (14 is banned), 15, 17. Derivatives: `public/photos/<slug>-{640,1280,2560}.{webp,avif}` (the Moon tops out at its native 1400 px, so it has no 2560 file). Credits: none on the site (see §8 Pages).

**Footer CTA** (superseded): the early footer form is gone; sign-ups happen on /soon (§9 Waitlist).

**Shader-only textures.** 05's ground comes from the infrared photo through the channel-swap shader, not a gradient. 04's scanlines and 07's pixel grid come from shaders, not CSS gradients.

**Loader (00).**
- Real progress tasks: fonts, logo, the hero's first still and photo, and the ten posters (300w on phones).
- Counter smoothing is time-based, so it moves at the same speed at any frame rate.
- Exit, with positions relative to the exit start: wall flat at 0–0.35 s, then Flip plus C/M/Y plates from 0.35 s, handoff at 0.85 s, lift ends at 1.1 s.
- The plates are channel-isolated copies of the centre poster (feColorMatrix), multiplied on white. They recombine into the exact original only in register.
- Portrait screens contain the poster, so its wordmark is never cropped. Landscape screens cover.
- Measured with production build and GPU: hidden at 2121–2135 ms on desktop and 2115–2139 ms on the phone.
- The 2.5 s cap is enforced twice: a JS guard (`setTimeout` from navigation start) and a CSS fail-safe. The head script adds `.press-capped` at 2250 ms, so the press lifts even if JS hydrates late. On a throttled phone (4× CPU, slow 4G), the press is at opacity 0 by 2501 ms, while JS hands off at 3.03 s.
- Session-once via `sessionStorage['wm-press']`; skipped under reduced motion.

**Hero (01).**
- DitherVeil mounts only after the handoff, so the loader runs with 0 WebGL contexts and the hero runs with exactly 1 on every step (`window.__wmGL()`).
- The pre-rendered dither still underneath is the LCP-safe, reduced-motion and no-JS view.
- Step swap = SVG channel-split filter, offset 6→0 px over 0.6 s on the GSAP clock, plus the headline's ghost plates.
- `rim` cut to 0.18, because 0.45 read as a glow.

**LCP.**
- The h1 paints under the press on a first visit and is hidden only on repeat visits, which skip the press.
- Big Shoulders uses `display: block`, because a narrower fallback followed by the SplitText re-render logged a second, later LCP.
- SplitText splits into `words,chars` so the browser never breaks a line mid-word.
- Measured LCP:
  - desktop: 84–116 ms
  - phone: about 200 ms
  - throttled phone: 1164 ms

**Deviations from the one-clock rule (props-only components).**
- DriftWall runs its own rAF. It lives only for the 2.1 s press, its tiles get `tabIndex -1` and `aria-hidden` from the wrapper, and it unmounts at handoff.
- DitherVeil runs its own rAF, but on demand: it sleeps when idle and pauses off-screen through its own IntersectionObserver.
- DitherVeil caps DPR at 2 internally (the brief says 1.5). Its cell size scales with DPR, so it looks right, but the cap can't be changed through props.
- StringTune: see §3.

**Loader revision (owner, 7 Nov 2026): "make it full page and give it more time to load".**
- Full page: the column count comes from the viewport, `ceil(vw × 1.35 / (tile + gap)) + 1`. That gives 11 at 1920, 9 at 1440 and 4 on a phone.
- The edge fade (`fade`) drops from 0.6 to 0.15, so the wall reaches the screen edges.
- Posters are dealt from three rotated copies, so every column runs a different sequence.
- More time: the counter floor is now 2.3 s. The exit finishes on its own at about 3.65 s (1920, 1440 and 390 all measured).
- The cap moves from 2.5 s to 4.0 s, enforced by the JS guard at 4000 ms and the CSS fail-safe at 3800 ms. On a throttled phone the press is gone by about 4.05 s.
- This overrides the brief's 2.5 s and /awwwards' 2.6 s guidance at the owner's request. LCP is unaffected, because the h1 still paints under the press.

---

## 6. Sections 02–10 build decisions (7 Nov 2026)

**WebGL budget manager** (`lib/engine/gl-budget.ts`).
- Every GL section (hero DitherVeil, 02 Paper halftone, 03/04/05 three.js planes, 07 Paper dithering) registers a slot.
- Every 4th tick, the two slots nearest the viewport (within 0.75 vh) stay mounted, and only the most-visible one animates.
- Unmounted sections show pre-rendered stills (`public/stills/s0*.webp`). Those stills are also the reduced-motion view.
- Measured: ≤2 live contexts on every frame of the section pass, and 0 under reduced motion.

**three.js** loads lazily (`next/dynamic`) only when a shader section mounts. `components/gl/glsl.ts` holds the three-free helpers.
- The textures keep raw sRGB values: `NoColorSpace` on input, and a raw `ShaderMaterial` with no output encoding.
- DPR is capped at 1.5.

**09 gallery component.** React Bits has no scroll-driven horizontal gallery: its CircularGallery is a WebGL drag/wheel carousel that fights Lenis. So one 21st.dev retrieval was spent on "Horizontal Scroll Gallery" by pulkitxm (sticky pin + track translate). The only change: its window `scroll` listener now runs from a ScrollTrigger on the GSAP clock; credit is in the file and in /colophon. That leaves 1 of today's 2 retrievals. The deboss and raking light are CSS trig driven by the gallery progress, so this section uses no WebGL.

**08 ASCII.** The open-source ASCII Magic package plays only its own pieces; image-to-ASCII is their separate paid editor. So the frames are generated from photo 12 and the logo alpha, then rendered with ASCII Magic's own `ramp()` (the "dense" glyph set, sorted by measured ink) and `renderTo()` on a 2D canvas, with no WebGL. anime.js staggers the per-cell flip from the centre of the grid, and ScrollTrigger seeks it.

**Cursor (React Bits ImageTrail).** The config: square corners, 4:5 posters, ±5° rotation and a slight drift, so it reads as prints laid on a press bed. It shows on desktop with a fine pointer only. The wrapper forwards window pointer moves to a `pointer-events:none` overlay, and the trail goes quiet over form fields, buttons and copy.

**Route change.** React `<ViewTransition default="register">`: the old page splits into teal, pink and yellow drop-shadow plates, and the new page snaps into register. Under reduced motion it's a crossfade. `RouteReset` resets Lenis and ScrollTrigger after navigation.

**Pinned sections** (hero, 03, 04) sit inside a React-owned `.pin-wrap`, so GSAP's pin-spacer never breaks React's `insertBefore`. This fixed a navigation error.

**Performance work.** Per-section scroll FPS was measured on a throttled phone (4× CPU) with `.scratch/site/probe-fps.mjs`:

| Section | Before | After |
|---|---|---|
| Hero | 19 fps | 47 fps |
| 02 | 11 fps | 60 fps |
| 03 to 10 | — | 46 to 60 fps |

| Fix | Why |
|---|---|
| Loader DriftWall unmounts at handoff | its rAF loop was outliving the press |
| 06 tunnel rings are separate composited layers | rotation no longer re-rasterises the SVG text |
| 02 key text and grain no longer use `mix-blend-mode`; `--mis` is quantised to 2% steps | large blended layers were repainting every frame |
| Hero uses 1280 textures | a 2560 upload plus mipmaps stalled every print swap |
| The live veil follows the print step after 300 ms of lingering | the still and the flash change instantly instead |
| JS 405 → 268 KB gz | three.js and ASCII Magic now lazy |
| Posters re-exported at q72; pines and two stills recompressed | page weight |

**StringTune** starts only after `load` + idle, so it never splits text React hasn't hydrated yet; that was React error #418. The 02 plates carry `suppressHydrationWarning`.

**Loader cap layers.** Three things enforce it:
- the JS guard at 4000 ms
- the head-script timer at 3800 ms (`.press-capped`, then `hidden`)
- a pure-CSS `press-cap` animation as the backstop for a busy main thread

**Known measurement notes.** `shoot.mjs` measures `mobile.loaderMs` only after the load event (about 7.5 s on slow 4G), not when the press visually lifts (about 4.05 s, from `probe-cap.mjs`). Its `mobile.scrollFps` samples the first 2.5 s after load, while the hero veil is still compiling. Page weight over a full scroll is about 4.2 MB, above the 3 MB target; that's mostly the 1280 photo textures and posters.

**Logo trace.** `public/brand/logo-trace.svg` (Bone) and `logo-trace-ink.svg` (Ink) were made with potrace from the cream-only mask. They are **not used anywhere until the owner approves** the side-by-side in `.scratch/site/logo-trace-vs-original.png`. Until then, the header shows the original PNG on a small Ink plate on every ground.

**Footer CTA** (superseded): sign-ups happen on /soon (§9 Waitlist).

**Hover treatments, one per role:**

| Element | Hover |
|---|---|
| Primary CTAs and logo link | colour plates slip and re-register (`reg-snap` / `reg-img`) |
| Header CTA | floods Bone |
| Footer submit | floods Apricot |
| Footer links | underline colour, magnetic |
| Posters | lift out of the deboss |

---

## 7. QA log (production build, :4400)

**Passes 1–4:** `shoot.mjs --crawl --nav` + `audit.mjs`, plus the section pass (`.scratch/site/sections/`, every section at progress 0 / 0.5 / 1 for desktop, phone, reduced desktop and reduced phone) and the per-section FPS probe.

**Blind critic #1 (awwwards brief): 7.05 overall** (Design 7.5, Usability 6, Creativity 7.5, Content 7.5). Its reading of the idea matched the Concept Card. Fixes applied from its list:

| Fix | Effect |
|---|---|
| Press only on `/` (head script) | /colophon and the 404 lose the delay |
| Phone hero veil rests while scrolling | throttled-phone scroll FPS 18 → 51 |
| Header steps aside on scroll-down; solid Ink logo plate | no more muddy plate over cream |
| AVIF posters in the gallery | lighter gallery |
| Footer wordmark loads eagerly via srcset | the gap on phone is gone |
| Hovers | stronger logo plate slip, flooding 404 button, ink-pass text links |
| Route change | press-pass wipe; header persists via `view-transition-name` |
| 04 tear offset capped on phones | headline no longer clips |
| Tighter paddings | fewer cream voids |
| Colophon | thumbnails, "NaN.xyz" |

**Kept on purpose:**
- The 4 s press length (owner's instruction).
- The three DOM copies of the manifesto sentence: two are `aria-hidden` plates, which are the overprint itself. The audit warns about them.
- DriftWall `img` tags without width/height (internal to the component, props only).

---

## 8. Corrective pass 2 (10–11 Dec 2026)

Owner brief: "Corrective pass 2". It supersedes earlier sections where they disagree. Mid-pass owner calls: keep the dithered prints in the hero and the photos changing on scroll ("don't make it a simple website… don't use plain images"), the footer must never cut text, and the cursor trail goes.

**Shell: one continuous scroll.**
- One ground: `html { background: var(--ground) }`. No section paints a full-bleed background. Each section names a palette (`data-palette`); `lib/engine/palette.ts` tweens `--ground / --ink / --accent` while the incoming section's top travels from 90% to 30% of the viewport. `--ink` flips at mid-tween so text never sits on its own tone. Text that lives on its own full-bleed media (03, 04) keeps a fixed Bone.
- Depth: `[data-depth]` layers (media / type / sub / marks) move at different rates on scroll and pointer (≤ 12 px), from one ticker (`lib/engine/layers.ts`). Nothing writes to page elements before the page has hydrated (`wm:hydrated`), which was a hydration mismatch.
- Overlap: section media on the stage are windows clipped by their own section box (no fades), so the next section's media is revealed by its edge while the previous one leaves. The manifesto overlaps the hero's last 0.9 viewport (only while the hero pin exists: `html.hero-pinned`).
- Handoffs (`lib/engine/handoff.ts`, GSAP Flip): the hero's last print flies into the manifesto plate and stays live there; the redirect's signal line turns level and becomes the handoff's horizon.
- The star (`lib/engine/star.ts`): the logo's four-point star is one fixed element with a seat per section (`[data-star]`), flying between seats on scroll: hero lift head (with ring), manifesto dot, contour centre, tear point, horizon, tunnel centre, ceiling, browser tab, table, at rest in the footer logo.
- One Lenis on `gsap.ticker`; a debounced `ScrollTrigger.refresh` follows any change of document height (it is what keeps every measurement true when a section changes layout after load).

**HeroStage** (`lib/engine/stage.ts`): one persistent OGL context, fixed under the page, drawing every section's media as views in their own rectangles (hero, 03, 04, 05, /soon, footer). Programs compile, textures decode (`createImageBitmap`) and upload in idle time, and each view draws a warm-up frame before it may appear. Software WebGL (SwiftShader / llvmpipe) draws at 0.6× resolution, upscaled with crisp pixels. Live contexts: the stage plus Paper's dither canvas in 07 (created ahead, off screen) = 2; animating = 1.

**Hero (variant A, kept).** The prints from before (Bayer, blue noise, line screen, RGB noise; GPU-only, no error diffusion), on the stage, scrubbed continuously: outgoing 1→1.15 and 0.6× drift, incoming 1.3× behind a noise/luminance edge; the print lifts to the photograph in a ≤ 11% band on that edge and in the pointer trail (radius 220 / 150 phone, linger 1.2 s, forked from React Bits DitherVeil). The headline is set twice and clipped along the edge. Photos: wave, fisheye city (Wennington, replaces #09), peaks, infrared tree; the Moon left the hero (it stays on the 404). Variant B was not built: variant A measures p95 16.7 ms with no long tasks (§9 below).

**Loader**: waits for real readiness (`awaitReady` in `lib/engine/press.ts`: fonts, dither map, each hero texture, stage shader + warm-up frame, the manifesto plate), at least 2.5 s, hard cap 12 s (JS guard; head-script and CSS backstops at 12 s). Hero textures are preloaded from the HTML. Wall posters are decoration and never waited for (300w below 1.5× density). This replaces the owner's earlier ~3.6 s / 4 s cap.

**GPU text warm-up** (`components/GpuWarm.tsx`): Chrome compiles a GPU text shader the first time a page draws stretched/rotated glyphs (the 06 tunnel), which blocked the compositor ~0.8 s mid-scroll (traced: one Skia `AtlasTextOp`). A 24 px, 1%-opacity sampler draws each text mode the site uses behind the loader, then unmounts.

**Logo**: the owner's single-path trace, split into body + star (`lib/logo.ts`, split once from the trace), inline in `currentColor`: header, loader, browser tab, footer. Favicon = the star. The haloed PNG is no longer used.

**Sections changed**: dither only in the hero edge + trail, Budgets and the 404 (plus the manifesto plate, which is the hero's print landing). 03 = toned contours (graphite → apricot → bone), 04 = CRT pass, 05 = infrared channel swap (A teal/oxblood → B cobalt/apricot) across a moving horizon. The poster gallery became "Six things on the table." (plan, editor, terminal, live preview, cloud sandbox, your choice of model; CLAUDE.md facts only; abstract print visuals, no fake UI). Posters remain only in the loader wall.

**Footer**: a curtain reveal without a fixed layer (scrubbed transform inside a clipped wrapper), ink fields on the stage under a paper veil at 0.86, "chair." cut through the veil with a real SVG mask whose letters follow their HTML twins (StringTune impulse); the mask is rewritten only when a letter moves. Title and logo are sized from the viewport so nothing is ever cut (verified at 360×640 to 1920×1080).

**Pages**: /colophon deleted; no credits page (owner, 11 Dec): one rights note under the footer index says the photos are Unsplash (free to use) and NASA (public domain), the type is free fonts, Wingman claims no rights in them, and gives `site.contact` for take-down or credit requests; /soon (dithered ridge push-in, the waitlist form (§9), countdown only if `NEXT_PUBLIC_LAUNCH_DATE` is set); /plans (four plates, no prices, only the recorded differences). Header CTA "Save a seat" → /soon. Cursor trail removed (owner, 11 Dec).

**Measured (production, :4400)**, on 11 Dec 2026 (the evidence files were cleared before the first push):
- Scroll trace, desktop 1440×900, constant 1400 px/s, tracing on, 5 runs: p95 16.7–16.8 ms, worst frame 33 ms, 0 long tasks. Throttled phone (4× CPU): p50 16.7, p95 50 ms.
- Loader: normal ~2.6 s (the 2.5 s minimum); Fast 3G: all ready 8.7 s, in at 9.1 s (not capped); one hero photo held back: capped, in at 11.9 s.
- CLS 0 on every page (phone, throttled); no overflow; 0 console errors; no hydration warnings (dev).
- Process labels: none in any rendered text, alt, aria-label or title.
- Contrast: whole-page axe reports 11 nodes on `/` because it measures every section against the hero's ground; axe run at each section's own scroll position: 0 violations (28 sections/pages checked).

### 8.1 Owner round (11 Dec 2026)

- **One call to action.** "Save a seat" lives only in the header (hidden on /soon itself). The plan plates and the footer no longer repeat it; the footer reaches /soon as "Launch".
- **Footer, restructured.** A ruled top line (name · tagline · ©), "Pull up a chair." centred, the logo centred in a size container (`container-type: size`, so it fills the height that is left and can never overflow), and the links as an even, numbered index on a bottom rule (2 × 2 on phones). The "chair." window and the travelling star's rest are unchanged.
- **Six things: real photographs.** Each plate draws its photograph on the stage and arrives as offset R/G/B separations that snap into register as the plate reaches the centre of the screen, with a faint breath at rest. The `<img>` underneath is the no-motion / no-WebGL view. Photos: fisheye night, CRT on floral, CRT static, light trails, the Moon, cliff waves.
- **Plans: three plates** (Free, Pro, Enterprise). Enterprise says "Everything in Pro" and "Talk to us"; nothing invented.
- **/soon collects sign-ups** into a Google Sheet through a webhook (§9 Waitlist). The page lists four pre-register perks; **they are launch promises for the owner to confirm** (`lib/content.ts`, TODO(owner)).

## 9. Waitlist (/soon sign-ups, 12 Dec 2026)

**Where sign-ups go.** The /soon form posts to `POST /api/waitlist`. The server checks it, then POSTs it as JSON to a **webhook**, `WAITLIST_WEBHOOK_URL`. The default receiver is a Google Apps Script web app that appends one row per email to a Google Sheet, and optionally emails the owner for each new sign-up. It needs no domain and no paid plan. The script is kept out of git, in `ops/waitlist-sheet.gs`.

What the webhook receives:

```json
{ "secret": "…", "email": "ada@company.com", "team_size": "6-20", "team": "6–20",
  "build_first": "…", "source": "soon", "submitted_at": "2026-12-12T10:00:00.000Z" }
```

- The email is trimmed and lowercased.
- `team_size` is `solo`, `2-5`, `6-20`, `21+` or empty, and `team` is its label.
- `build_first` is up to 500 characters.
- The secret also travels in an `X-Waitlist-Secret` header, for receivers that can read headers. Apps Script can't, which is why it is in the body as well.

**What the receiver must answer:**
- `2xx` with JSON `{"ok": true}` means saved.
- `{"ok": true, "already": true}` means the email was already on the list.
- `{"ok": false, "error": "bad_email"}` shows the email error.
- Anything else counts as a failure, including `bad_secret` and a 200 HTML page such as Google's sign-in page. The visitor sees the error state and the cause is logged. A sign-up is only reported as saved when the receiver says it saved it.

Any receiver that answers this way works. **n8n**, for example: a Webhook node (POST, Header Auth on `X-Waitlist-Secret`), then a Google Sheets "Append or update row" node keyed on Email, then a Respond to Webhook node returning `{"ok": true}`. Use the n8n workflow's production URL.

The launch email must go out through a tool that adds an unsubscribe link, to keep the page's "One click to leave the list" promise.

- `lib/waitlist/schema.ts`: the one schema, shared by the form and the server.
- `lib/waitlist/server.ts`: the route logic. It uses only `fetch` and Web APIs: no `fs`, no Node-only modules and no state kept between requests. If the site moves to Cloudflare Workers (`@opennextjs/cloudflare`), this code runs as it is.
- `app/api/waitlist/route.ts`: a thin wrapper around the route logic.
- `app/api/early-access/route.ts`: a temporary bridge for tabs opened before this release, which still post to the old path. It uses the same checks and the same store. **Delete it, and its `handleLegacyEarlyAccess`, one week after this release is live.**
- `app/soon/[state]/page.tsx`: with JavaScript off, the form posts natively and the server answers with a 303 redirect to `/soon/joined`, `/soon/already`, `/soon/invalid`, `/soon/slow-down` or `/soon/error`. Each is a prerendered page that is not indexed.

**Answers.** JSON in, JSON out.

| Status | Body | When |
|---|---|---|
| 200 | `{status:"joined"}` | a new sign-up |
| 200 | `{status:"already"}` | the receiver said the email is already on the list |
| 400 | `{status:"invalid", field}` | a field failed validation |
| 429 | `{status:"slow_down"}` | rate-limited, by the firewall rule below or by the receiver twice in a row |
| 500 | `{status:"error"}` | missing env var, receiver failure or a timeout |

Other refusals:
- any method other than POST: 405
- a content type other than JSON (or a form post): 415
- a body over 4 KB: 413

Every failure is logged with the prefix `[waitlist]` and the plain cause, for example `[waitlist] WAITLIST_WEBHOOK_URL is not set; this sign-up was NOT saved`. Search the Vercel logs for `[waitlist]`. Each call to the webhook or to Turnstile times out after 10 s, because Apps Script can take a few seconds on a cold start.

**Bot checks:**
- **Honeypot:** the `website` field, off-screen, hidden from screen readers and out of the tab order.
- **Timing:** a submit under 2 s after the form appeared counts as a bot. The browser holds back a person who is that fast instead of dropping them.
- **Firewall rate limit:** see setup step 4.
- **Turnstile:** optional.

A bot gets the normal "joined" answer, and nothing is stored.

**Env vars.** All are listed in `.env.example`. None of them is ever committed.

| Variable | Secret? | Notes |
|---|---|---|
| `WAITLIST_WEBHOOK_URL` | treat as secret, server only | the Apps Script web app URL ending in `/exec`; must be `https://` |
| `WAITLIST_WEBHOOK_SECRET` | yes, server only | must equal the script's `SECRET` property; never prefix it with `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | no, public by design | optional; set both Turnstile variables or neither |
| `TURNSTILE_SECRET_KEY` | yes, server only | optional |

### Setup

1. **Sheet.** Create a Google Sheet, for example "Wingman waitlist". The script adds a **Sign-ups** tab with the header row on the first sign-up.
2. **Script.** In the Sheet, open **Extensions → Apps Script**. Replace `Code.gs` with `ops/waitlist-sheet.gs` and save. In **Project Settings → Script properties**, add:
   - `SECRET`: a long random string, for example from `openssl rand -hex 32`.
   - `NOTIFY_EMAIL` (optional): an address that gets one email per new sign-up.
3. **Deploy.** Choose **Deploy → New deployment → Web app**, with **Execute as: Me** and **Who has access: Anyone**. Authorise it, then copy the **Web app URL** (it ends in `/exec`). Opening that URL in a browser should show `"The Wingman waitlist receiver is running."`. After any later edit to the script, go to **Deploy → Manage deployments → Edit → Version: New version**, so the same URL serves the new code.
4. **Rate limit.** In Vercel, go to **Project → Firewall → Configure → New rule**:
   - Name: `waitlist rate limit`
   - If: Request Path **starts with** `/api/` (this covers `/api/waitlist` and the temporary `/api/early-access`)
   - Then: **Rate Limit**, fixed window, **10 minutes**, **10 requests**, key **IP**, action **429**
   - Save and publish.

   The free plan allows one rate-limit rule per project. I recommend 10 rather than 5 because a whole team behind one office IP may sign up together. The form shows "Too many tries. Give it a few minutes." on a 429.
5. **Vercel env vars.** In **Project → Settings → Environment Variables**:
   - **Production:** `WAITLIST_WEBHOOK_URL` and `WAITLIST_WEBHOOK_SECRET`. Mark both **Sensitive**.
   - **Preview:** point these at a second Sheet with its own deployment and secret, or leave them unset. Unset, preview forms show the error state and log `[waitlist] WAITLIST_WEBHOOK_URL is not set`. Never point Preview at the production Sheet.
   - Redeploy after adding them: env vars apply to new deployments only.
6. **Turnstile (optional).** In Cloudflare, go to **Turnstile → Add widget**:
   - mode **Managed**
   - hostnames: the production domain, plus `vercel.app` if previews should work

   Put the site key in `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and the secret key in `TURNSTILE_SECRET_KEY`, for Production. For Preview, use Cloudflare's test keys: site `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`.

   The widget stays invisible unless Cloudflare needs a click. **Trade-off:** a person whose browser blocks challenges.cloudflare.com can't sign up while Turnstile is on, and neither can someone with JavaScript off. Keep it off unless bots get through the honeypot and the rate limit.

**Reading and exporting sign-ups.** Open the Sheet. To export, use **File → Download → Comma-separated values**.

**Tests.** Run `npm test` (vitest):
- `tests/waitlist-schema.test.ts` covers the shared schema.
- `tests/waitlist-route.test.ts` covers the route, with the webhook and Turnstile mocked at `fetch`.
