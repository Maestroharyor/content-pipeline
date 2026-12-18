---
name: voice
description: Read a script in his cloned voice (ElevenLabs Professional Voice Clone "Ayomide V2") and hand back a finished voiceover WAV, checked word for word against the script and paced like his own edits. Use when someone says "/voice", pastes a script and asks for audio / a voiceover / "read this in my voice", asks to generate speech or TTS with his voice, or hands over a reading made on the ElevenLabs website (an audio file, with or without its script) to check and trim to the house cut. Also the way to make a vo.wav for a /new-video project without recording.
---

# /voice

Script in, his cloned voice out. Locate the repo first (`git rev-parse --show-toplevel` inside it, otherwise
`cd "$(dirname "$(readlink -f ~/.claude/skills/voice)")/../.."`) and `cd` there before any command.

The engine is `npm run voice` (scripts/voice.js, pure parts in renderer/voice.js). Settings live in
`assets/voice/profile.json`: eleven_v4, clone strength / stability / similarity 0.75, picked on 2026-12-18 by measuring
takes against a real voiceover clip (pitch, timbre, pauses, misreads). Do not change them unless he asks; a change is a
new measured comparison, not a guess.

## Invocation dispatch

```
/voice                          ask for the script (pasted text or a file)
/voice <script file>            generate into ~/Downloads/voice/<script name>/
/voice <slug> <script file>     generate projects/<slug>/vo.wav for a video
/voice <audio> [script]         a reading he made on the ElevenLabs site: ask the trim, then "Trimming a reading" below
/voice <slug> <audio> [script]  the same, written as projects/<slug>/vo.wav
```

An argument ending in .mp3 / .wav / .m4a / .flac / .ogg / .aac is an existing reading, never a script; nothing is generated
and no credits are spent. The script may be a file or pasted text; keep its ElevenLabs tags, the command ignores them.

## Trimming a reading (no credits)

1. **Ask the trim** (AskUserQuestion, one question): Trim to the house cut (Recommended) · Trim tight · Trim relaxed ·
   Don't trim. "Don't trim" with a script = the word check alone; with no script there is nothing to do, say so and stop.
2. **Run it** (in the background when the file is over ~2 minutes; a 15-minute reading takes ~5 minutes):
   ```
   npm run voice -- --audio <file> [--script <file>] [--pace tight|relaxed] [--project <slug> --force]
   npm run voice -- --audio <file> --script <file> --check        # Don't trim: the word check alone, nothing written
   ```
   Output: `<the reading's folder>/<stem>-trimmed/<stem>.wav` + `<stem>-report.md` (`--out` overrides; `--project` writes
   vo.wav + source/voice-report.md, `--force` only when he said to replace the project's voice). No script: the words
   are not checked, only paced; the report says so.
3. **Misreads** (exit 2): the report lists every word whisper heard differently. Names and tech terms it mishears
   ("long chain" for LangChain, "cloud"/"clod" for Claude, "two" for tool, "1st" for first) are whisper, not the voice:
   say so, do not list them as errors. For each doubtful one, find its time in the work dir's raw.json and ask a second
   model (`whisper-cli -m assets/.cache/whisper/ggml-small.en.bin` on an 8 s clip); both hear it = real.
4. **Hand over**: pbcopy the `-trimmed` FOLDER. Say the length before → after, pauses shortened, the pace verdict, and each
   real misread with its time (m:ss, in the original reading) so he can regenerate that line or keep it.

## Writing a script for the ElevenLabs site

Measured on 2026-12-18 (harness script, three full takes, Eleven v4 75/75/75): emotion tags kept, `[short pause]` dropped,
`[pause]` only on its own line between sections and no `[long pause]` gave 8 pauses of 1.2 s or more, against 34 (every
pause tag) and 65 (no emotion tags, pause tags kept); pitch and tone were the same in all three. So:
- keep the emotion tags (`[curious]`, `[serious]`, `[excited]`…); removing them did not lower the pitch
- no `[short pause]` (not in v4's documented tags); a full stop is the beat
- `[pause]` only on its own line where a new section starts; never `[long pause]`, never a pause tag mid-sentence
- settings Eleven v4, stability / similarity / clone strength 75%, no Auto-tag; MP3 192 kbps when the plan has it
- v4 has no `<break time>`: pause length cannot be set on the site, the trim sets it

## Steps

1. **The script.** Pasted text: save it to the scratchpad as `<short-name>.txt` (the name becomes the output folder).
   Keep his wording exactly: the check compares the audio with this text, so a fixed typo becomes a "misread".
   Numbers and $ amounts can stay as written.
2. **The cost first.** `npm run voice -- --script <file> --dry` prints the requests and characters (each retry costs the
   same again). Tell him the number in one line; ask before going on only when it is over ~5,000 characters.
3. **The key.** `ELEVENLABS_API_KEY` in the repo's git-ignored `.env` (or `~/.config/vid/elevenlabs.env`). If the run says
   there is no key or answers 401, tell him to open `.env` in Zed (`zed . .env` from the repo) and paste the key; never ask
   him to paste the key into the chat and never print it.
4. **Generate.** `npm run voice -- --script <file>` (add `--project <slug>` for a video; `--force` replaces an existing
   vo.wav only when he said so). A 1-minute script takes ~2 minutes; run it in the background if longer. Optional
   `--pace tight|relaxed` when he asks for faster / slower pauses (the voice speed itself is never changed).
5. **Read the report** (printed, and written beside the WAV, or `source/voice-report.md` in a project):
   - Exit 0: every request read as written.
   - Exit 2: misreads left after the retries, each with the line it is in. Two whisper models can be asked for a second
     opinion on a doubtful one (`whisper-cli -m assets/.cache/whisper/ggml-small.en.bin`); if both hear it, it is real.
     Offer: reword that line in the script (only its own request is generated again; the same text reruns from the
     cache and gives the same reading), or keep it.
   - Pace lines: the verdict against his band (sentence pauses ~0.31 s, 160-195 wpm). OUT OF BAND → offer `--pace`.
6. **Hand over.** Copy the FOLDER (never the file) with `pbcopy`, never `open` Finder. Say the length, the misreads left
   and where to listen for each (seconds), and that he should listen before using it in a video.

## Notes

- Generations are cached per request in `assets/.cache/voice`: rerunning the same script spends nothing; editing one
  sentence re-generates only its own request.
- The local ElevenLabs MCP server is archived and cannot set clone strength or pick v4: always use this command.
- The clone speaks a little higher than his recordings (~160 Hz against 138-159) with the same tone; tags do not change it.
- A video made from a generated voice still goes through /new-video's normal steps (transcribe, storyboard, gates).
