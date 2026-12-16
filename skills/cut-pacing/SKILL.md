---
name: cut-pacing
description: Cut a raw (uncut) talking-head recording against its script with natural pacing measured on his own edits (sentence pauses ~0.31 s, varied, never over 0.6 s; retakes, false starts and repeats out; the voice never sped up), reviewed before the full cut, or check the pacing of any finished video. Take list approval, then one 45 s stretch cut three ways (house pacing recommended, tight, relaxed), he picks, then the full cut and a pacing report. Use when someone says "/cut-pacing", asks to cut / rough cut raw footage, remove retakes or pauses, fix pacing ("too fast", "too slow", "pauses too long"), or check a video's pacing; and when /new-video reaches Step 1a.
---

# /cut-pacing

Raw recording in, a cut timed like his own edits out. Locate the repo first (`git rev-parse --show-toplevel` inside it,
otherwise `cd "$(dirname "$(readlink -f ~/.claude/skills/cut-pacing)")/../.."`) and `cd` there before any command.

**Read [references/pacing.md](references/pacing.md)** (what natural pacing is for him, in numbers, and why) and
[../new-video/references/step-1a-rough-cut.md](../new-video/references/step-1a-rough-cut.md) (the take matching) before the
first question.

## Invocation dispatch

```
/cut-pacing <slug> <raw file> [<script>]   cut a raw recording (inside a project)
/cut-pacing --check <video>                pacing report of any video (finished edits included); nothing is cut
```

## Steps (cutting)

1. **Ask first**: the raw file, the script (or cut without one), and the pacing to start from (**house**, his edits,
   recommended; tight; relaxed).
2. `npm run rough-cut -- --project <slug> --raw <file> --script <file>`: islands, voiced spans, take list. Show
   `source/takes.md` ("Needs your eye" first: speech errors with what was heard, reworded lines). Takes are chosen on the verbatim reading, whisper only places and spells (step-1a). Apply his overrides to `source/edit.json`. **Gate: take list approved.**
   Duplicate or garbled takes left in here read as long pauses later, so this gate comes first.
3. `npm run rough-cut -- --project <slug> --stage review [--at m:ss]`: one stretch cut three ways into
   `renders/pace/review/` (1-house-RECOMMENDED, 2-tight, 3-relaxed + pacing.png; path on the clipboard). Show the table,
   then the recommended video first.
4. He picks: `npm run rough-cut -- --project <slug> --pace house|tight|relaxed`, or a note:
   `--pace house --note "a bit faster"` (scales his pauses, never the voice). Re-run the review if he wants to hear it.
5. `npm run rough-cut -- --project <slug> --stage cut` → `aroll.mp4` + `vo.wav`. Before planning it takes out repeats inside
   the kept takes (a stretch said twice 0.15 s apart, the end of a take said again by the next: "repeats:" in the log)
   and refuses a trim that cuts into his voice; it ends with the verify (every segment transcribed alone, every join
   read). The verify must read clean before he sees the cut: fix what it lists (edit.json keep/trim/cut), cut again.
   The cut also reads every island verbatim (scripts/verbatim.py, needs the align venv; "verbatim:" in the log): sure
   restarts come out on their own, voice edges sit on the words so a breath never pads a pause, and an edge inside a word
   is refused. Plan and check without writing anything: `--stage cut --dry`.
   **Every review note he gives becomes a label** in `source/review-notes.json` (raw seconds; see the file's `_about`),
   then `npm run cut-eval -- --project <slug> --fixture`: a note the checks miss is a detector to fix (renderer/disfluency.js,
   thresholds in assets/pace/house.json `verbatim`), not only an edit to make.
   When he approves the cut: `npm run rough-cut -- --project <slug> --approve` deletes the pacing review clips and any
   copies of earlier cuts (his approval of the step is the approval to delete its review).
6. `npm run pace -- --project <slug>` (after `npm run transcribe`): the report must read IN BAND; transcribe the new vo.wav
   and diff it against the script for clipped words at joins before the preview.

## Checking any video

`npm run pace -- --file <video>` (whisper + forced alignment, cached) or `--project <slug>`: words per minute, sentence and
mid-sentence pauses, long gaps, run-ons, uniform pauses, each against his band, in plain words.

Never speed up or slow down the voice: pacing is only ever the silence between words.
