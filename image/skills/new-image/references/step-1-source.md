# Step 1 — Read the source

## Ingest

| Input | Command |
|---|---|
| Video (`mp4 mov mkv webm avi m4v`) | `npm run ingest -- --project <slug> --input clip.mp4` |
| Audio (`wav m4a mp3 flac ogg aac opus`) | `npm run ingest -- --project <slug> --input take.m4a` |
| Pasted text | `npm run ingest -- --project <slug> --text "…"` |
| Text file / Markdown | `npm run ingest -- --project <slug> --input notes.md` |
| PDF | `npm run ingest -- --project <slug> --input paper.pdf` |
| Web page | `npm run ingest -- --project <slug> --url https://…` |

Video and audio run through ffmpeg (16 kHz mono) and then whisper.cpp, producing
`source/transcript.txt` (`(m:ss.s) sentence` per line) and `source/vo.json`. Everything else becomes
`source/source.md`.

Models: `tiny.en` (75 MB) · `base.en` (148 MB) · `small.en` (488 MB) · **`medium.en` (1.5 GB, default)** ·
`large-v3-turbo` (1.6 GB). The first run downloads into `assets/.cache/whisper/`. Use `--model base.en`
when the audio is clean and you want a fast draft; use the default when names and numbers matter.

Pass `--prompt "LifeTech Facts, EC2, EBS, NAT gateway"` to bias whisper toward the vocabulary you expect.
It measurably reduces mis-hearings of product names.

## Read the transcript back

Non-negotiable. Whisper mis-hears product names, numbers and acronyms, and a wrong name propagates into
every variant you render. Show the user the transcript (or the passages you plan to use), fix
`source/transcript.txt` directly, and only then write anything.

## The rubric

Answer these in your notes before proposing ideas. They are what separates a post from a summary.

1. **What is the claim?** The single sentence the source is actually arguing. If you cannot write it, the
   source has not given you a post.
2. **What is concrete?** Real numbers, real product names, real commands, real error messages. Social
   graphics live on specifics; the vague half is what gets cut.
3. **What does the audience already believe?** A post earns attention by correcting something, not by
   confirming it. "Stopping an EC2 instance stops the bill" is a better hook than "cloud costs add up".
4. **What is the count?** Lists work. Is this a 3, a 5 or a 10? The count drives which layout fits.
5. **What is the one thing to do?** Every post should leave the reader with an action, not a mood.
6. **What would stop a scroll?** The first four words of the headline. Write three candidates.
7. **What is the caveat?** The thing that goes in the callout — the exception, the gotcha, the "also check".
8. **What is out of scope?** What you are deliberately not covering, so the post stays one idea.

## Notes

- A long video usually yields several posts, not one long one. Set `--ideas 5` and mine it.
- If the source is thin, say so rather than padding. A thin source makes a thin post and it shows.
- Keep `source/` intact. `content.json` should always be traceable back to something that was said.
