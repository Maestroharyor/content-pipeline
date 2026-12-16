# Colour grading the A-roll (`npm run grade`)

Camera footage gets one measured grade, once, before the first preview. Screen recordings and slides are never graded.
The grade is a 33-point 3D LUT (`grade/grade.cube`) applied in one re-encode; the copy it writes (`<stem>-graded.mp4`)
is what `project.js → source` points at, the same way `npm run denoise` hands over `-clean.mp4`.

## The process (Step 1b)

1. **Ask first** (AskUserQuestion): grade this footage? Start from the **house grade** (`assets/grade/house.json`: look
   natural + temp -20 / tint +7 + skin saturation capped at 1.2x, his pick on 2026-11-21) or another look; any notes.
   In /new-video this is the first setup question, asked before raw-or-edited (user, 2026-11-22: "Always show the prompt
   for color grading first. Then cutting"). His pick also comes before the cut confirmation: review on the raw
   (`--review --input <raw>`), pick, then the take list and cut, then the full grade on the cut (`--input projects/<slug>/aroll.mp4`).
2. `npm run grade -- --project <slug> --review`: finds where he talks to the lens and cuts a 30 s clip (`--at m:ss`
   overrides; `--len` changes the length), then renders 8 variants on it into `renders/grade/review/`:
   1 house grade (RECOMMENDED), 2 natural temp 0, 3 natural temp -10, 4 neutral, 5 warm, 6 clean-bright, 7 cinematic,
   8 moody, plus `0-original.mp4`, `lens.png`, `all-looks.png`, `recommended-before-after.png`. Videos and PNGs only; the
   LUTs stay in `grade/variants/`. The output folder path goes to the clipboard.
   **Soft or hazy footage (a smudged lens: a veil over the picture, a glow round bright lights, soft hair and eyes)**:
   `--restore-review` appends 9-11 = the house grade + lens restore light / medium / strong (renderer/grade.js
   restoreGraph: a wide luma clarity pass takes the veil out, a small luma unsharp mask, the black point down a touch;
   chroma untouched) and `all-restore.png`. Recommend light or medium; strong halos edges and hardens skin shine. The
   picked level rides in the grade (`state.restore`, `--restore <level>`) and the full grade applies it in the same
   re-encode as the LUT. It recovers contrast and edge detail, not detail the smudge never let through
   (laravel-rust-go, 2026-12-12).
3. Show him `lens.png` first (eyes on the lens in every frame? otherwise re-run with `--at`), then the table, the grid,
   the recommended video first, then the others.
4. `--pick <n>` approves a variant. `--pick <n> --note "…"` re-renders that variant with the note on the clip (as
   `<n>-<name>-noteK.mp4`, approvable as `--pick <100n+K>`) without approving.
5. `npm run grade -- --project <slug>`: the full A-roll in the approved grade; it refuses without an approved pick, and
   refuses grade-changing flags after approval (re-review instead). `--force` skips the review. Set `source` to the
   graded copy, then `--approve` (logs it and adds the pair to the training list at half weight).
6. Order with the other footage steps: rough cut → **grade** → denoise (denoise copies the graded picture and swaps the
   audio: `aroll-graded.mp4` → `aroll-graded-clean.mp4`). Grading an `-clean` file keeps its clean audio.

**The lens finder** (`grade.py lens`) reads his eyes at 1 fps with MediaPipe (cached in `assets/.cache/gaze-rows/`). His
prompter sits beside the lens, so where the eyes point barely differs (lookDown 0.166 on the lens vs 0.162 reading on
localhost vs 0.0.0.0, where the trained gaze model found no lens contact at all). What differs is steadiness: reading
sweeps the iris along each line (iris spread 0.037 vs 0.016) and turns the head (yaw spread 3.3° vs 2.0°), and on the
lens his head sits up (pitch 8° vs 11°). Each 30 s window is scored on those, within the video; all six top windows
on that recording were confirmed on the lens by eye.

Colour notes in a review go to `--note` (e.g. "too blue", "face too saturated", "more contrast", "a touch warmer");
anything the phrase table does not understand is printed back, never guessed: say it another way or use `--set`.

**Skin saturation is capped** at 1.2x what the camera recorded (`skin_sat_max`), whatever the look does to the shirt and
the room: the uncapped natural lifted skin 1.6x (his CapCut Auto adjust / Color correction do the same) and he found
his face "kinda too saturated".

## What the tool measures, and why

Professional order of operations (Resolve/Premiere/Flame practice, consistent across sources): exposure and levels →
white balance → shot matching → skin check → creative look → finishing. A LUT is never applied to uncorrected footage.
The build follows that order: studio profile → white balance → skin onto its target → reference → look + notes →
guards.

- **White balance by a measured neutral, not grey-world.** ffmpeg's `grayworld` assumes the whole frame averages to grey;
  his studio (blue chair, blue LED strip, blue/white blinds) breaks that assumption. `colortemperature` at 5200 K left
  the wall lavender (postgres review 2). The tool finds the least chromatic bright surfaces away from his face and body
  (the white wall, the blinds' white slats) and adapts that white to the target with a Bradford chromatic adaptation
  (colour-science) in linear light.
- **The target white is his, not the textbook's.** The studio profile records where his approved grade leaves the wall:
  on the postgres re-grade (after "the aroll is too blueish") that is a* +0.3, b* −5.6, a slightly cool room, not a
  dead-white one. `--look neutral` drops the profile and aims at D65 (a* = b* = 0).
- **Skin on the vectorscope skin line, 123°** (the old NTSC "I" line: Blender, Boris FX, Kdenlive, Adobe all draw it
  there). Skin of every complexion sits on or a few degrees clockwise of it; hue is the check, never saturation or
  brightness, which vary by person. The tool measures cheek and nose-bridge pixels found with MediaPipe's face mesh
  (cap, beard and mic avoided) and rotates only skin-coloured hues toward the target. Guard: the final skin hue must sit
  within 6° of the line, or the build stops.
- **Face level is reported, not forced.** IRE targets such as "faces at 60-70" come from light-skin practice and would
  overexpose darker skin; the profile and the look decide exposure, and the guards stop clipping (> 2 points more
  highlight clipping, > 3 points more crushed black) and over-saturated skin (> 1.5×).
- **Rec.709, SDR.** YouTube passes BT.709 through untouched and converts anything else. The footage is decoded with
  the bt709 matrix explicitly (ffmpeg's default is bt601, a small hue shift on every colour) and re-tagged bt709 on the
  way out. HLG/PQ (HDR) input is refused rather than mislabelled (this ffmpeg has no zscale/libplacebo for tone mapping).

## What it learned from his edits (`npm run grade -- --learn`)

`assets/grade/pairs.json` lists his raw iPhone recordings next to his finished CapCut exports. Each sampled frame of the
export is found in the raw recording by its sound (the edit is cut; a retake with the same words is rejected by an
image-alignment check, ECC ≥ 0.97), warped onto it (the export is a 4K upscale), and a 17-point LUT is fitted to the
pixel pairs by least squares with a smoothness term; pixels that do not fit (slides, captions, misaligned edges) are
dropped and the fit repeats. Output: `assets/grade/profiles/studio.cube` + `.json` (per-pair fit error, his targets, and
the slider values of this tool's model that come closest).

What the survey of his recordings showed (8 frames each, 2026-11-21):

| | wall a*/b* | skin | saturation |
|---|---|---|---|
| raw iPhone recordings (all seven) | ≈ 0 / 0 | 120-123° | 0.03 |
| CapCut exports before the complaint | +3…+5 / −10…−14 | 112-117° | 0.07-0.09 |
| Postgres export, re-graded after "too blueish" | +0.2 / −5.4 | 117° | 0.075 |

His camera records neutral. The blue-magenta cast he asked to remove comes from his own CapCut preset (Temp −20, Tint
+7). So the older exports teach the profile his contrast and saturation curve, while only the re-graded Postgres export
sets the white-balance and skin targets (`"targets": true` in pairs.json).

CapCut's **Auto adjust** and **Color correction** are content-adaptive (AI) and cannot be reproduced exactly; the
profile approximates their average effect on his footage. The plain sliders can be captured exactly:
`--capcut-calibrate` writes a Hald CLUT test video, he applies the preset to it in CapCut with those two switched off,
exports, and `--capcut-import <export>` turns it into `assets/grade/profiles/capcut.cube`.

## The slider model

`--set`, the looks and the notes use CapCut's Adjust units (−100..100): temp (±100 ≈ ±120 mired, Bradford), tint,
saturation, vibrance (spares skin and already-saturated colour), exposure (±100 = ±2 stops), contrast (pivot near
mid grey), highlights, shadows, whites, blacks, brilliance, plus skin_hue (degrees) and split toning
(split_shadow_hue/amt, split_hi_hue/amt; vectorscope angles: teal ≈ 290, orange ≈ 140). These are this tool's own
curves, close in spirit to CapCut's but not CapCut's maths; the Hald capture is the exact route.

## Limits

- One grade per video. Drift is measured and reported, not keyframed.
- The neutral finder needs a white or grey surface somewhere in frame (his wall); a frame of only coloured surfaces
  makes the white balance unreliable, so check the sheet.
- ML grading research (e.g. ICCV 2025 "Video Color Grading via Look-Up Table Generation", reference → LUT) aims at the
  same output, a LUT; it was not used because its code release is unverified and his own pairs are better data.

## Sources

- Order of operations: [Noam Kroll](https://noamkroll.com/the-best-order-of-operations-for-color-grading-why-it-makes-all-the-difference/),
  [Adobe community: correction and matching best practice](https://community.adobe.com/questions-729/color-grading-basic-correction-and-matching-best-practice-1383521),
  [StudioBinder: grading vs correction](https://www.studiobinder.com/blog/color-grading-vs-color-correction-process/)
- Skin line: [Boris FX scope settings (123°)](https://cdn.borisfx.com/borisfx/Documentation/vegas/2026/en/content/topics/8-design/video_scope_settings.htm),
  [Blender scopes source](https://projects.blender.org/blender/blender/pulls/116798/commits/6767dc2b393bd039a21404033314916e97ec6159),
  [Kdenlive I/Q lines](https://docs.kdenlive.org/en/tips_and_tricks/scopes/vectorscope_i_and_q_lines.html),
  [Adobe: skin tones on the vectorscope](https://helpx.adobe.com/lightroom-classic/desktop/process-and-develop-photos/analyze-color-tones-using-vectorscope.html)
- ffmpeg: [grayworld](https://ayosec.github.io/ffmpeg-filters-docs/7.1/Filters/Video/grayworld.html),
  [applying LUTs with lut3d](https://www.jeffgeerling.com/blog/2026/apply-lut-color-grade-with-ffmpeg/),
  [white-balance LUTs thread](https://ffmpeg.org/pipermail/ffmpeg-user/2022-April/054731.html)
- Delivery: [YouTube HDR / colour standardisation](https://support.google.com/youtube/answer/7126552),
  [YouTube upload encoding settings](https://support.google.com/youtube/answer/1722171?hl=en),
  [HDR → SDR in ffmpeg](https://ffmpeg.org/pipermail/ffmpeg-user/2023-October/057044.html)
- Libraries: [colour-science](https://pypi.org/project/colour-science)
- Research: [Video Color Grading via LUT Generation (ICCV 2025)](https://arxiv.org/pdf/2508.00548),
  [colour and style transfer survey](https://arxiv.org/pdf/2204.13339)
