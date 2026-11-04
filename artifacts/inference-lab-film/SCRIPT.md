# Inference Lab — film script

## Director's treatment

- **Promise:** Show how an image becomes a useful prediction through a deliberate, observable inference path.
- **Identity:** Independent technical-film identity: deep ink, chalk, electric cobalt, and signal-lime; Space Grotesk for compressed display type, DM Sans for legibility, JetBrains Mono for system labels.
- **Hero:** A single image-payload tile, transformed through validation, bounded batching, model execution, and a readable prediction.
- **Motion:** Camera push-throughs along the data path; split-panel unfolds; vector traces and shape-matched handoffs.
- **Arc:** A curious single input expands into a precise system, gathers speed through the pipeline, then resolves to a calm, legible prediction and title.
- **Payoff:** The opening image tile returns as the final prediction frame, changed in meaning rather than simply repeated.
- **Format:** 16:9 landscape.

## Timeline

| Time | Focus | Motion | Composition | Handoff |
| --- | --- | --- | --- | --- |
| 00:00–00:05 | One image enters the system | Three stiff snaps collapse into an image tile; its frame opens into a payload window | Sparse cream field, oversized cobalt image tile left of center | Tile punches through into a stream of payload marks |
| 00:05–00:10 | A request becomes a validated job | Payload fragments assemble around `/v1/classify`, then resolve into a bounded queue | Dark ink field, narrow vertical payload ribbon feeding an ordered queue | Queue cell expands into a batch tensor |
| 00:10–00:15 | Images become a batch | Four image tiles fold into a 2×2 tensor; queue capacity is visibly bounded | Cobalt plane with a strong grid, camera above and slightly oblique | A tensor square rotates into a model aperture |
| 00:15–00:20 | The model produces ranked labels | Inference aperture opens; ranked predictions stack in, confidence bars draw to varied lengths | Chalk background, model ring on left, results column right | A leading class tile scales through frame, carrying lime into final field |
| 00:20–00:25 | The system, in one frame | Words arrive as a 3-beat burst; pipeline assembles behind the final lockup | Ink field with thin bright pipeline, large centered title then calm offset lockup | Last prediction tile contracts to the opener's image tile silhouette |

## Full shot script

### Shot 01 / 00:00–00:05 / 5.00s — “ONE IMAGE.”

**Purpose:** Make the input tangible and establish the premise before naming the system.

**Exact content:** The bottom-right mono label `INPUT / 01` is visible from the opening frame. `ONE` begins at 0.24s; `IMAGE.` follows at 0.59s. At 2.35s the label changes to `JPEG · PNG · WEBP`; at 3.05s it changes to `PAYLOAD / READY`. The words hold until the outgoing push begins at 4.25s.

**Composition:** 16:9, warm chalk field (#F0F0E8), faint drafting grid. Large cobalt tile at x=62%, y=50%, 29vmin square with an abstract white image panel (no literal photo); text column left at x=8%, y=25%. Lime registration corners and a fine dark-blue frame. Keep all copy within 6% safe inset.

**Artistic idea:** A plain square input is treated as a physical slide of data: its image aperture opens to expose the payload underneath.

**Timed choreography:** 0.08, 0.52 and 0.96s: the cobalt image tile hits three stiff spring snaps (stiffness 265), expanding to 1.06, rebounding to 0.985, then settling at 1.00. 0.24–1.03: `ONE / IMAGE.` enters in two separate masked strikes, second word 350ms after first. At 2.35s the inner image panel contracts to 0.78 scale. At 3.05s it expands and rotates 45° as five lime/chalk payload cells appear; the format label becomes `PAYLOAD / READY`. At 4.25s the tile pushes toward the lens to 2.75×, drifts centerward, and fades as the outgoing field scales and shifts.

**Transition contract:** The outgoing cobalt image tile pushes toward lens center while the scene itself scales and shifts. A persistent lime data point moves along the system path across the cut. The incoming request shot begins on ink and resolves from a slightly enlarged, rotated frame; no empty color field is exposed.

**Assets and technique:** No existing imagery required. CSS tile/aperture, deterministic vector payload cells, grid texture, masked type and clip-path panels.

**Sound intent:** Instrumental pulse; three hard accents at 0.08, 0.52 and 0.96s. The generated fallback bed contains measured downbeat accents at the 5-second scene boundaries.

### Shot 02 / 00:05–00:10 / 5.00s — “A REQUEST, BOUNDED.”

**Purpose:** Show that the endpoint turns an upload into validated, controlled work.

**Exact content:** `POST /v1/classify` appears at 5.14s. `X-API-Key` and `QUEUE LIMIT · 128` resolve at 5.65s. `VALIDATE` appears at 7.15s. `OVERFLOW → 429` arrives at 9.15s. The queue and its lime capacity edge remain visible until the outgoing push at 9.55s.

**Composition:** Ink field (#111923), off-center validator block at x=7%; endpoint and key labels sit upper-left, queue limit sits upper-right, and seven narrow queue cells occupy the middle-right. Five accepted cells glow lime and two outline the remaining capacity; overflow is coral.

**Artistic idea:** A request is reduced to a simple grid of checks, then repeated as seven discrete queue slots. The visible lime gate makes the system's finite boundary more memorable than another generic flow arrow.

**Timed choreography:** 5.14s: endpoint text slides into focus; 5.65s: the API-key token label and queue limit arrive. At 7.15s the validator's six cells scale in as one clear event. From 8.25s, five accepted slots enter in a 105ms stagger, with two empty outlined slots remaining at the limit. At 9.15s the coral overflow response lands. At 9.55s a lime square at lower-right scales toward the lens while the entire scene shifts upward and recedes.

**Transition contract:** The lower-right lime square and the persistent lime data point carry the cut. The square scales forward while the scene frame pulls back; Shot 03 resolves into the cobalt batch plane with four input cells already arriving.

**Assets and technique:** CSS/vector request ribbon, gate, queue and validation glyphs; masked endpoint type; split-panel unfold and restrained transform blur on the carrier only.

**Sound intent:** Pulse continues; strongest accent at the 10.0s boundary, smaller pulse at 9.5s. No VO/SFX requested.

### Shot 03 / 00:10–00:15 / 5.00s — “BATCH, NOT A BOTTLENECK.”

**Purpose:** Make batching legible as a bounded operation instead of a vague speed claim.

**Exact content:** The top-right dial reads `BATCH ≤ 8` from scene start. `WAIT ≤ 12 ms` appears at 10.45s. `ONE WORKER` appears at 11.10s. At 13.30s, `4 images → 1 tensor` appears. Content remains through the 14.25s tensor push.

**Composition:** Saturated cobalt plane; central 2×2 grid occupies ~47% of frame short-edge height. A fine lime path circles around four distinct abstract image tiles, then gathers into a single tensor slab. Small dark queue markers along lower edge; copy owns top-left and lower-right zones, never overlapping the batch.

**Artistic idea:** The four input tiles behave like pieces of a folding carton: independent squares hinge inward and become a single tensor plane, demonstrating aggregation through geometry.

**Timed choreography:** At 10.10, 10.40, 10.70 and 11.00s, the four image tiles land in a 2×2 arrangement with stiff spring impacts. The `WAIT ≤ 12 ms` read and fine rule arrive at 10.45s. At 11.10s the dial makes one 360° turn, `ONE WORKER` appears, and the eight-slot queue draws in. At 13.30s the four tiles hinge outward in paired directions and `4 images → 1 tensor` resolves. At 14.25s the batch plane rotates 12° toward camera and scales through the lens.

**Transition contract:** The tensor slab becomes the circular opening of the model aperture. Incoming scene shares cobalt as a single frame border while chalk replaces the field; a small radial aperture opens at center simultaneously with the slab push-through.

**Assets and technique:** Geometry and vector line work only. CSS 3D hinge transforms, segmented timer dial, bounded queue, camera wrapper and a radial clip reveal.

**Sound intent:** Main accent at 10.0s; secondary pulses at 12.0 and 14.5s. The 15.0s transition lands on the next measured onset.

### Shot 04 / 00:15–00:20 / 5.00s — “THE RANKED ANSWER.”

**Purpose:** Reveal that the system's output is ordered, concrete and interpretable.

**Exact content:** At 15.20s `RESNET-18` labels the model ring. At 16.00s `torch.inference_mode()` tracks beneath the ring. An `ILLUSTRATIVE OUTPUT` tag sits above five sample rows arriving from 16.55s: `tabby cat · 0.81`, `tiger cat · 0.12`, `Egyptian cat · 0.03`, `Persian cat · 0.02`, `other · 0.02`. These values demonstrate the response shape, not a measured benchmark or promised result. At 18.45s a small footer reads `CUDA when available · CPU otherwise`. All visible until the result tile pushes into the next scene.

**Composition:** Chalk background; cobalt model aperture on the left (large, 40vmin circle), with an animated abstract tensor entering at its center. Ranked output occupies a sharp right-hand column with four varied lime/cobalt bars; no real example image or fabricated real-world object, scores illustrative in this abstract visual. Device-selection footer sits inside the safe lower-right.

**Artistic idea:** A rotating tensor square fits through a round model aperture; the answer does not emerge as a single label but as a ranked stack with one unmistakable leader.

**Timed choreography:** The tensor mark arrives as the scene resolves from scale. Radial model ticks draw in through 15.5s; `RESNET-18` labels the ring at 15.28s. `torch.inference_mode()` traces from 15.85s. Sample rows arrive at 16.55, 16.95, 17.35, 17.75 and 18.15s; their confidence bars draw to varied lengths. The device note appears at 17.75s. At 18.45s, the top bar expands horizontally to 3.2× and turns lime while the remaining rows split vertically and disappear; the center tensor fades as a second depth cue.

**Transition contract:** First result bar is the carrier. The lime bar expands into the final ink field while a clipped split reveals the full pipeline diagram already laid out behind it. Transition combines scale push, vertical split, type shear; no solid-color tail.

**Assets and technique:** Vector model ring, abstract tensor, ranking bars, type mask and chart motion. No photography needed because no specific physical product is depicted.

**Sound intent:** Measured accent at 15.0s for the model reveal and a light pulse near 18.5s. No VO/SFX requested.

### Shot 05 / 00:20–00:25 / 5.00s — “FROM IMAGE TO INFERENCE.”

**Purpose:** Close on the complete, comprehensible journey and leave a memorable title.

**Exact content:** Three beats at 20.10/20.48/20.86s: `UPLOAD.` / `BATCH.` / `PREDICT.` At 21.70s `INFERENCE` appears, 22.15s `LAB` locks beneath it. At 22.85s supporting line: `A real-time image inference API + public demo.` At 23.25s footer `DEMO NOW. PROTECTED SERVICE NEXT.` appears as a qualified direction from the overview deck, not an invented launch claim. Lockup remains readable while the final move begins at 24.50s.

**Composition:** Ink field, luminous fine-line system path across horizontal center: image → API → bounded batch → model → ranked output. Lime fills only the final result; title centered left-of-path in an editorial 2-line lockup, generous negative space. Final title is much smaller in scale and more typographic than the opening hero tile.

**Artistic idea:** Every prior carrier reappears as a single coherent machine drawing, then collapses back into one outlined input tile—now implying the complete system rather than a lone upload.

**Timed choreography:** The outgoing lime bar and scene-scale shift hand into the ink field. `UPLOAD.`, `BATCH.`, and `PREDICT.` replace one another at 20.00, 20.48 and 20.86s in a stable 29vmin type stage. At 21.45s the system path draws across the frame and its nodes arrive in a 130ms stagger. `INFERENCE / LAB` resolves at 21.70s. The explanatory line appears at 22.85s; the footer locks at 23.25s. At 23.80s a small lime data point traverses the path. At 24.50s the title scene resolves to an outlined cobalt tile at the same x/y/size as Shot 01, with its lime point at the opening registration corner.

**Transition contract:** End tile matches Shot 01's opening tile in position and scale, but retains a lime data-point. On loop restart, that one dot becomes the opener's corner registration mark. This is a graphic match cut with a shape morph and a traveling pulse, rather than a generic fade.

**Assets and technique:** Vector pipeline, custom CSS type, persistent path choreography and a lime point. Title is plain typography, not a fabricated corporate logo.

**Sound intent:** Planned closing accents at 20.0, 21.5 and 24.5s; final bed should resolve cleanly into opening pulse. Onsets pending analysis.

## Variety review

The adjacent compositions change field, scale, central geometry and mechanic: image aperture on chalk → narrow request ribbon/queue on ink → hinged batch plane on cobalt → model aperture and ranked column on chalk → full system path and typographic lockup on ink. Each shot contains multiple meaningful post-entrance events, avoids an empty incoming field, and has a subject-led compound transition. Type scale uses 29vmin for the short-word burst and 8–10vmin for phrase display copy; body labels are reserved for technical detail. The final 15% of every shot contains an outgoing move.

## Audio spec

- **Runtime:** 25 s (5 scenes × 5,000 ms)
- **Music:** Ambient atmospheric electronic instrumental, ~120 BPM, tactile low pulse and restrained granular percussion, thoughtful research-lab mood; clear accents near 5, 10, 15, 20 and 24.5 seconds; resolved but loop-friendly ending. No vocals.
- **Voiceover/SFX:** None requested.
- **Playback file:** `bg_music.mp3`
- **Beat alignment:** `generateMusic` was attempted but unavailable because this run could not confirm paid-mode access. A locally synthesized instrumental fallback was created at the same 25-second runtime. RMS onset analysis found strong accents at 5.00, 10.00, 15.00 and 20.00 seconds; the scripted cuts remain aligned to those measured onsets.
