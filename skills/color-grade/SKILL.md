---
name: color-grade
description: Colour-grade a talking-head recording (the A-roll) the way he grades it, reviewed before anything is committed. Asks first (his house grade: natural + temp -20 / tint +7, or another look, any notes), finds a 30 s stretch where he talks to the lens, renders his house grade (recommended) and 7 alternatives on it, he picks one, and only then grades the whole recording into <stem>-graded.mp4. Use when someone says "/color-grade", asks to colour grade / color correct / fix the colours or the blue hue of footage, or when /new-video reaches Step 1b.
---

# /color-grade

Camera footage in, a graded copy out, approved on his face before the whole recording is touched. Locate the repo first
(`git rev-parse --show-toplevel` inside it, otherwise `cd "$(dirname "$(readlink -f ~/.claude/skills/color-grade)")/../.."`)
and `cd` there before any command.

**Read [../new-video/references/color-grading.md](../new-video/references/color-grading.md)** (the process, what is measured,
what was learned from his edits) and the colour lines of
[../new-video/references/house-rules.md](../new-video/references/house-rules.md) (Colour grade section) before the first
question; house-rules-log.md beside it is history, not read by default.

## Invocation dispatch

```
/color-grade                         (asks which project / file)
/color-grade <slug>                  (the project; its project.js source is the footage)
/color-grade <file.mp4>              (a loose recording: make a scratch project for it, source = the file)
```
Resuming: if `projects/<slug>/grade/grade.json` has a `review` and no `approved`, show the review again and continue at the
pick; with `approved` and no graded file, go straight to the full grade.

## Steps

1. **Ask first** (one AskUserQuestion call): grade this footage? Start from the **house grade** (natural, temp -20, tint +7,
   skin saturation capped; his pick, recommended) or another look (neutral, warm, clean-bright, cinematic, moody, a
   reference still/video), and any notes in his words. Screen recordings are never graded. Inside /new-video this
   question is already asked: it is the first setup question, before raw-or-edited; reuse that answer.
2. `npm run grade -- --project <slug> --review [--at m:ss] [--len 30]`. Show **`lens.png` first**: is he looking at the lens in
   every frame? If not, re-run with `--at`. Then the printed table (wall a*/b*, skin hue and saturation, face IRE, guards),
   `all-looks.png`, the recommended video (1) first, then the others. The folder holds only videos and PNGs; its path is
   on the clipboard. Never open Finder. When the footage is soft or hazy (a smudged lens), or he says so, also run
   `npm run grade -- --project <slug> --restore-review`: variants 9-11 add a lens restore (light / medium / strong,
   dehaze + luma sharpen) to the house grade, compared in `all-restore.png`. Recommend light or medium.
3. He picks: `npm run grade -- --project <slug> --pick <n>`. Notes on a variant ("a bit warmer", "face too saturated"):
   `--pick <n> --note "…"` re-renders it as `<n>-<name>-noteK.mp4` for another look; approve that one with its number.
4. `npm run grade -- --project <slug>`: the whole recording in the approved grade (refuses without a pick). Set
   `project.js → source` to the printed graded file with a comment naming the grade, then
   `npm run grade -- --project <slug> --approve`. That also deletes the review (renders/grade/review/, the lens clip and
   the variant LUTs): his approval of the grade is the approval to delete what led to it.
5. ffprobe the graded file (bt709, frame count = source, audio present) before saying it is done.

Order inside /new-video ("color grade confirmation first, then cut confirmation, then the full edits with animation"):
grade question → grade review on the raw (`--review --input <raw>`) and his **pick** → take list + pacing approved and the
cut (`/cut-pacing`, uncut footage only) → full grade on the cut (`npm run grade -- --project <slug> --input projects/<slug>/aroll.mp4`) →
denoise → storyboard, build, first preview.

**Gate:** he has picked a variant on the lens clip. Never grade a whole recording from stills, and never delete review
renders without his approval.
