# Natural pacing: what it is for him, in numbers

Measured 2026-11-21. Pacing here is only the silence between words; the voice is never sped up or slowed down.

## His band (assets/pace/house.json)

He picked the middle of his own CapCut edits as the reference: *Every backend technology explained with a click*,
*Frontend technologies with a click*, *Mobile frameworks 2026*, *php2shell*. 46 min, 7,761 force-aligned words:

| | his reference edits |
|---|---|
| words per minute (whole video) | 169 (band 160-195) |
| pause between sentences | median 0.31 s; 10% under 0.15 s, 90% under 0.44 s, longest ~0.59 s |
| pause inside a sentence (where he left one) | median 0.16 s, 90% under 0.34 s |
| all word gaps inside sentences | median 0.08 s |
| gaps over 0.6 s | under 1% |

What reads as natural is the **spread**, not one number: his sentence pauses run from ~0.15 to ~0.45 s. One fixed gap on
every join reads mechanical.

## How the other cuts compare (same measurement)

| video | sentence pause median | over 0.6 s | wpm | verdict |
|---|---|---|---|---|
| his reference edits (4) | 0.27-0.35 s | 0.1-0.2% | 167-171 | in band |
| DNS resolution, AI can clone apps (his) | 0.19-0.27 s | 0.1% | 196-198 | fast / tight |
| React to Solid (his) | 0.43 s | 0.7% | 162 | slow |
| kafka-vs-rabbitmq (old rough cut) | 0.63 s | 8.7% | 149 | slow, long gaps |
| reverse-proxy (old rough cut) | 0.51 s | 5.1% | 155 | slow, long gaps |
| undo-git (old rough cut, 0.12-0.2 s joins) | 0.22 s | 0% | 193 | tight |
| undo-git, same approved takes, house pacing | 0.32 s | under 1.5% | 192 | in band |

Raw recordings (prompter reading, retakes left in) pause 0.38-0.50 s at the median with 20-27% of pauses over 1 s.

## How the cut gets there (renderer/roughcut.js planPaced)

1. **Voiced spans.** An island's edges from -38 dB silence detection keep breath and lip noise that read as pauses (the
   second undo-git review). Each island is reduced to where the voice is (> -32 dB core, extended while > -42 dB, runs
   closer than 0.2 s merged); a quiet stretch of 0.2 s or more inside an island is a real pause and becomes a join.
2. **Join kinds** from the script: the take reaches the end of its script line → sentence; the next take opens a new
   section → section; otherwise mid-sentence. (Whisper's punctuation is not used between takes: it puts a period on every
   fragment.)
3. **His spread, by rank.** All natural pauses of one kind in the recording are ranked; each gets his pause at the same rank
   (shortest raw pause → his shortest, longest → his longest). Mid-sentence hesitations map onto the upper half of his
   within-sentence gaps (most of his are closed to 0.08-0.12 s). A join over a cut-out retake gets his typical pause
   (0.1 s mid-sentence, 0.31 s sentence, 0.48 s section).
4. **Never longer than the raw silence**: the cut only removes.
5. **Edge calibration.** His numbers are gaps between force-aligned word edges; voice edges reach ~0.05 s further each side
   as the voice fades into the room, so each planned pause is his minus `edgeBias` 0.1 s. Without it undo-git measured
   0.41 s against a planned 0.31 s.
6. **Continuity** (house.continuity, 2026-11-21). He liked house's rhythm but heard relaxed as more continuous: house cut the
   picture ~33 times a minute and trimmed nearly every natural pause by a sliver, so the head jumped every 1-2 s. A natural
   pause already inside his band (word-edge length up to 0.44 s mid / 0.59 s sentence, times the variant scale) now stays
   whole, with no cut, when trimming it would save under minTrim 0.35 s. Pieces left touching become one shot, across
   islands too. undo-git: 32.9 → 27.3 cuts a minute, median shot 1.6 → 2.2 s, sentence median still 0.31 s. Cuts over
   a cut-out retake cannot go (12 of the 19 in the review stretch).
7. **Room tone through every join**: a 30 ms equal-power crossfade centred on the cut (house.xfade, spliceVoice) instead
   of an 8 ms fade to silence each side. The level dip at a join went from 27 dB to 12 dB (median), so the cut stops
   sounding like a cut. Hand-cut projects (no `pace`) keep the old fades.
8. Variants: tight = his pauses x0.75, relaxed = x1.3; notes ("a bit faster") scale them further.
9. **Hard cuts, placed by the audio** (2026-11-22, localhost). He holds his posture in the pause at a retake. On the
   review he compared a hard cut, a 0.2 s morph cut and a 0.2 s dissolve on the worst join and kept the hard cut. Then
   audio-placed cuts against cuts moved onto his holds (matchCuts: frames either side matched in 64x36 grey, 6 or 14 of
   17 cuts moved, jump median 4.2-4.5 → 2.9-3.0, pauses up to 0.5 s) and kept the audio-placed ones. matchCuts stays
   opt-in (`edit.json match: true`). The camera framing does not drift (ORB on the wall, scale 1.000): jumps are posture.

10. **Never inside a word** (2026-11-22, localhost: "You cut mid word. Don't ever do that."). Voice edges bridge dips up to
   0.08 s (a final "g" after a dip: "bug") and run on through the audible decay to -50 dB ("server" sounds at -47; a
   pause measured from -42 was 0.1 s heard). The cut and the review then check every segment edge against the voice and
   push any edge with voice within 60 ms outside it out to the fade. A trim or cut is a hard edge: the guard never moves
   past it into the words it removed, and a hand trim that sits in his voice with a quieter spot within 80 ms stops the
   cut with an error (localhost: the trim on "127.0.0.1" cut "dot one", the one on "google.com" clipped its "m"; both
   went out unnoticed while hand trims were skipped). The last word gets 0.8 s of room (house.finalTail).
11. **Long holds lose a third** (house.longPause): any pause over 0.35 s goes to two thirds, never under 0.3 s ("the pause
    after the sentences where I'm looking at the camera should be reduced by 1/3, intelligently where needed").
12. **Restarts out by ear** (house.restarts, scripts/echo.py): every island is transcribed alone (the one long whisper
    pass smears times, gives typing noise the words around it and drops repeats); a kept island with no words is noise;
    one whose opening sounds again at the start of the next (MFCC subsequence DTW, restarts 2.08-2.44, neighbours 2.42 and
    up) or whose words open the next is a false start, unless the script reads the two in a row.
13. **Repeats inside the kept takes** (rough-cut fixRepeats, run by --stage review and cut; his second review: "a tool a
    tool", "127.0.0. 127.0.0.3"). Two shapes restarts() cannot see. (a) Said twice inside one island, 0.15 s apart:
    whisper hears it ONCE even on the island alone, so only the ear finds it: each kept island is split into chunks at
    dips (below edge_db for 0.08 s), each chunk compared by echo with the speech after it, under 2.15 taken out dip to
    dip (repeat 1.94, next lowest 2.41). (b) The end of one take said again at the start of the next: the last words of
    a take against the next take's first (RC.tailRepeats; words timed inside the island only, the script consulted),
    located by ear (echo.py locate; whisper put the address 0.35 s early) and cut on the quietest 10 ms before it.
    Both are written to edit.json (trim, cut, logged in auto).
14. **Sentence ends whisper misreads** ("Day bug" heard as "debug"): a take that ends in sentence punctuation within
    three words of its script line end is a sentence join, so the next line gets a sentence pause, not a mid one.

## Checks

- `npm run pace` must read IN BAND on every cut. A video full of spoken numbers (IP addresses) reads TIGHT: the aligner
  cannot place "one two seven dot zero…" against the digits and measures those sentence ends as 0 s; check joins instead.
- Before handing a cut over: `--stage cut` ends with the verify (also `--stage verify` alone): every segment of the cut
  transcribed alone, every join read for words said twice, every segment checked for speech. It must read clean; whisper
  over the whole cut collapses "now, now" and "a tool, a tool" into one.
- Once he approves the cut: `npm run rough-cut -- --project <slug> --approve` deletes the pacing review clips
  (renders/pace/) and any copies of earlier cuts; `npm run grade -- --project <slug> --approve` deletes the grade
  review clips. His approval of a step is the approval to delete what led to it; nothing else is deleted.
- Long "pauses" of 1 s or more in a cut are nearly always take-list problems (a duplicated or garbled take the aligner cannot
  place), not pacing: fix the take list.
- Pauses per minute depend on sentence length (undo-git's short sentences give ~58/min at the right pacing), so they are
  shown but never judged.

## Outside research

- Presentations: ~0.38 s pauses within and ~0.98 s between sentences; listeners rated 0.6 s within and 0.6-1.2 s between
  as most natural ([Frontiers in Psychology 2022](https://www.frontiersin.org/articles/10.3389/fpsyg.2022.778018)). A
  half-second pause aided comprehension over none or a long one
  ([ScienceDaily 2015](https://www.sciencedaily.com/releases/2015/09/150930110555.htm)). His YouTube band is tighter than
  live speech, as video edits are.
- Turn-taking gaps in conversation are ~0.1-0.3 s, shorter at a faster speech rate
  ([Franich](https://par.nsf.gov//servlets/purl/10451410)).
- YouTube editors trim natural 0.5-1 s gaps to ~0.1-0.2 s, but warn that cutting every pause leaves no room for a point to
  land, and that over-editing tires viewers ([1of10](https://1of10.com/blog/what-is-a-jump-cut/),
  [No Film School](https://nofilmschool.com/why-your-edit-feels-off),
  [Subscribr](https://subscribr.ai/p/editing-talking-head-videos-engaging)).
- Engagement in MOOC videos was higher at 185-254 wpm than under 166 wpm (6.9 M sessions; correlational,
  [Delta State summary](https://www.deltastate.edu/fordctl/wp-content/uploads/sites/71/2019/09/Viewer-Retention-in-Videos.pdf));
  typical speech is ~150 wpm ([UCLA](https://newsroom.ucla.edu/releases/learning-while-speed-watching-class-videos)).
