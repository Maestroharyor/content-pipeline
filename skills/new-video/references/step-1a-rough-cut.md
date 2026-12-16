# Step 1a: Rough cut (raw footage only)

When the user hands over a recording, always ask whether it is **raw** (retakes, false starts, stutters and long pauses
still in it) or **already edited**. Raw footage is cut against the script here, before transcription and storyboarding.
House rule: **never cut before the user has approved the take list.**

## 1. Get the script

Ask for the script: pasted, or a path. Accepted:

- **The usual LifeTech Facts layout**: a title, date and byline, a `YouTube script | …` line, then `[mm:ss] Section`
  markers, the spoken lines, `(ON SCREEN: …)` directions, code or diagram lines, and a `Review notes` block at the end.
  Everything before the first `[mm:ss]` marker and from `Review notes` on is ignored; directions are ignored; code,
  commands, diagrams and short `Label: …` sub-headings are **optional** (matched if spoken, never reported missing).
- Plain text or Markdown (headings or blank lines become sections when there are no `[mm:ss]` markers).
- Prompter exports: `.rtf`, `.docx`, `.doc`, `.odt`, `.html` are converted with macOS `textutil`.
- **No script**: `--no-script`. The transcript is its own reference: an island repeated by the next one is a retake. The verbatim reading still runs on every stage: repeats and dead air heard in the cut are fixed by the heard-back pass, and holds inside a take (a look at the lens the level reads as voice) are split out and paced like any pause (DIS.holdSplits, holdGap 0.4 s).

A pasted script: save it to `projects/<slug>/source/script.md` and pass that path. The script is copied into `source/`
either way. It may carry the user's name in a byline: it is only read, never shown on screen.

## 2. Islands and the take match

```bash
npm run rough-cut -- --project <slug> --raw <file> --script <file>    # or --no-script
```

1. **Islands**: the raw voice is split at silences (`-38 dB` for `0.18 s`, the threshold both hand cuts used). One
   whisper pass over the whole raw gives every island its words; islands whisper was unsure of (no words, or average
   confidence under 0.55) are re-transcribed alone. → `source/islands.json` (cached; `--force` redoes it).
   Every island is also read **verbatim** (scripts/verbatim.py, CTC, no language model: restarts and slips stay in) →
   `source/verbatim.json`, the same cache the cut and verify read. **The verbatim reading is the primary one** (user,
   2026-12-13: "use the other option as primary. There should be no repeats or speech errors"): whisper writes a fluffed
   take as clean text, so it could win the match.
2. **Match** (`renderer/roughcut.js`): each island is aligned to the script (Smith-Waterman, on sound keys for the
   verbatim words, on words for whisper's; the reading that places more of the take wins), then:
   - **clean take wins**: each take's speech errors are read (`DIS.takeErrors`): a run said twice (verbatim alone), and a
     misread, skipped or added word **only when both readings hear it at the same script word** (`DIS.heardErrors`; the CTC
     model reads his accent roughly, "kick" for click, "dis" for this: alone it flagged 433 of 1105 takes, nearly all
     spelling noise; an accent-aware fold, `loose()`, keeps homophones and th/d, h-drop out). A later take with more
     errors loses to an earlier one that says all of it ("speech error in retake …");
   - **speech error**: a kept take of 5+ script words with a 1-2 word slip and no cleaner take, flagged with what was said
     vs the script and the verbatim words; written to `edit.json` `errors`, and verify refuses the cut until each is
     retaken, swapped for another take in `keep`, or heard and added to `errorsOk`;
   - **reworded**: both readings off the script on more words (his own wording, or a take placed on the wrong line);
   - **last take wins**: an island whose script words a later island says again (≥ 60% overlap) is a retake, dropped;
   - **fluffed retake**: when the later take reads clearly worse (coverage 15+ points lower) and the earlier one is clean,
     the earlier one is kept and flagged `check` (the hand cuts did this: a clipped "door", a slurred line);
   - **false start**: a short island the next take restarts and runs past, dropped;
   - **cut off**: an island ending in `-` or `...` (abandoned mid-word or mid-thought), dropped;
   - **no speech**: `[BLANK_AUDIO]` and noise islands, dropped;
   - **mid-sentence fragments**: a short island between two kept takes that fills the script words between them is kept
     (his own pauses split sentences; whisper often mis-hears these one-word pieces);
   - **ad-lib**: an island matching no script line is kept if 4+ words, dropped if shorter, always flagged; a repeated
     ad-lib keeps only its last take;
   - **stutter**: repeated words at an island's start, kept and flagged (trim it in `edit.json` if wanted);
   - **incomplete**: a line whose kept islands together cover under 80% of its words; a whole earlier take, if one was
     dropped, is offered as the alternative;
   - **missing**: a required line no kept island covers.
3. Writes `source/edit.json` (the cut, editable) and **`source/takes.md`** (the approval sheet), then stops.

Measured against the two hand-cut videos (same islands, transcript as script): 90% (reverse-proxy-lb-gateway) and 89%
(kafka-vs-rabbitmq) of islands decided the same way; most differences are one-word fragments whisper mis-heard. That is
why the list is always reviewed.

## 3. The review (gate)

Show `takes.md`: the **Needs your eye** list first, then the table by script line (kept take with its raw time, dropped
takes and why), the ad-libs and the missing lines, and the cut length against the raw length. The user approves or
overrides by island number ("keep 131 instead of 132", "drop the ad-lib at 4:12"). Apply overrides in
`source/edit.json`:

- `keep`: the island numbers kept, in order;
- `trim`: `{ "<island>": { "a": <new start>, "b": <new end>, "room": <pause seconds> } }` to cut inside an island at a
  measured inner pause (a stutter, a mid-island restart);
- `sections`: islands that open a section (they get a fuller pause before them);
- `pace`: `house` (his edits' pause spread, recommended), `tight`, `relaxed` or a scale; `kinds`: each join's kind
  (mid / sentence / section) from the script; `joins`: hand overrides in seconds, per island. The numbers and how they
  are applied: [../../cut-pacing/references/pacing.md](../../cut-pacing/references/pacing.md). Old edit.json files
  without `pace` keep their fixed caps (`maxGap`, `minJoin`, `maxJoin`, `sectionGap`).

After the take list is approved and before the cut: `npm run rough-cut -- --project <slug> --stage review` (one stretch
cut house / tight / relaxed), he picks with `--pace`, then the cut, then `npm run pace` must read IN BAND.

Re-running the match overwrites these overrides, so it refuses without `--force`.

## 4. The cut

```bash
npm run rough-cut -- --project <slug> --stage cut [--audio-only]
```

Frame-exact on the 60 fps grid: every cut sits inside a pause, never padded, the voice spliced at 48 kHz with 8 ms fades
(800 samples a frame, so the voice matches the picture to the sample). Picture: `hevc_videotoolbox` 40 Mbps on macOS
(libx264 crf 16 elsewhere), in chunks of 40 spans, each chunk's frame count verified. Writes `aroll.mp4` + `vo.wav` +
`source/edl.json` (raw → cut time map). Audio-only recordings write `vo.wav` only.

Then Step 1: `npm run transcribe` on the cut, `npm run denoise` when the floor is high, and the rest of the flow.

## Fixing one take later

A take found wrong after the cut (a clipped word the user re-exports from his edit): splice it into `aroll.mp4` and the
voice at its EDL span instead of re-cutting everything. `projects/reverse-proxy-lb-gateway/source/splice-know.js` is the
pattern: frame-exact swap, the clip's audio padded to its picture length, words re-timed, everything after shifted, then
`npm run pauses` (if used), `npm run timeline`, the cues and `npm run sfx`.
