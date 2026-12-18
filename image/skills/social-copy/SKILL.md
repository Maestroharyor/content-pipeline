---
name: social-copy
description: Write per-network social copy for something already finished, as a markdown file you can copy and paste. Use when someone says "/social-copy", asks for captions or post copy for a video, an image, a link or a finished project, says "write the captions for this", "what should I post with this", or wants a YouTube title and description, an Instagram or TikTok caption, an X post, a LinkedIn post, a WhatsApp status or a WhatsApp/Telegram message. Asks which brand, which networks and the link, then writes one body per network into social/<id>.md. Writes markdown only; it never posts.
---

# /social-copy

Something is finished. This turns it into copy you can paste, one body per network, checked against each
network's real character limit. It writes a markdown file and stops: nothing is posted, nothing is drafted.

The engine lives in these repositories, so locate one first: the checkout that contains this skill
(`git rev-parse --show-toplevel` when invoked inside it, otherwise
`cd "$(dirname "$(readlink -f ~/.claude/skills/social-copy)")/../.."`), and `cd` there before running anything.
Both pipelines live in one repo: the video pipeline at the root (`projects/`), the image pipeline in `image/`
(`image/projects/`). Each has its own copy of the script: **`cd` into whichever pipeline owns the item (the repo root
for a video, `image/` for image posts) and run that pipeline's `npm run social`.** Never read one pipeline's projects
from the other.

## Invocation dispatch (must happen first)

Parse the whole invocation before doing anything else. Flags pre-answer the questions below.

```
/social-copy --project windsurf-devin-desktop --link https://youtu.be/xxxx
/social-copy --file ~/Downloads/final.mp4 --brand personal
/social-copy --project google-ai-plus --id the-maths --platforms youtube,linkedin,x
/social-copy --url https://blogs.braandly.com/post --brand braandly
```

| Option | Values | Default |
|---|---|---|
| `--project` | slug of a project in either pipeline | — |
| `--file` | path to a finished mp4, png, jpg or pdf | — |
| `--text` | pasted text, or a path to a text file | — |
| `--url` | a web page to read | — |
| `--brand` | any folder in the repo root's `brands/`; a video project names one in `project.js → social.brand` (its `brand.json` fills what `social` leaves out) | **always asked** for a new item, never guessed |
| `--platforms` | comma list of keys from the table | the default eight |
| `--link` | the public URL the copy points at | asked |
| `--id` | which idea, for an image project with several | the only one |
| `--no-hashtags` | omit hashtags everywhere | hashtags on |
| `--force` | start `social.json` over | resume what is there |

## Questions (ask with AskUserQuestion, one call, only for what the flags did not answer)

1. **Which item** — only when the invocation named nothing. Offer the most recent projects in both repos.
2. **Brand** — which account this is for. List the folders in `brands/` with their names and handles.
   **Never infer this from the content.**
3. **Networks** — `multiSelect`, four groups, all ticked by default: *YouTube (title + description)* ·
   *Instagram + TikTok* · *X + LinkedIn* · *WhatsApp status + WhatsApp/Telegram post*. Anything else
   (Facebook, YouTube Community) comes through "Other" as a free-text list, validated against the table.
4. **The link** — the URL the copy should send people to, or "none yet" if it is not published.

Do not ask anything else up front. Everything after this comes from the item.

## Output directory

`projects/<slug>/social/<id>.json` (yours to write) and `projects/<slug>/social/<id>.md` (derived), beside
`copy.md` in an image project. `<id>` is the project slug for a video and the idea id for an image, one file
per idea. Nothing in this path writes to `copy.md`, and nothing here posts.

---

## Step 1 — Find the item and read it

**Read:** [references/writing-rules.md](references/writing-rules.md) §3

Resolution order:

1. `--project <slug>`: this repo's `projects/<slug>`, else the sibling's. `cd` into the repo that owns it.
2. `--file`: no project yet. For a video, `ffprobe` it for duration and dimensions, read a sibling `.srt` if
   one exists, otherwise offer `npm run transcribe`. For an image, look at it. Then scaffold in the image
   repo with `npm run new -- --slug <slug> --brand <b> --title "…"` and copy the file into `source/`.
3. `--text` / `--url`: scaffold the same way and write `source/source.md`.

What to read: a video project gives you `transcript.txt`, `cue-sheet.md` and `renders/poster/*.png`; an image
project gives you `content.json`, `manifest.json` and the PNGs in `out/design/`.

**Gate:** you can state, without looking again, what the item claims, which numbers in it are real and where
they came from, and who it is for.

## Step 2 — Scaffold and get the rules

```bash
npm run social -- --project <slug> --init --platforms <list>   # an empty field per network
npm run social -- --project <slug> --rules                     # the rules you are writing against
```

Fill in `title`, `brand`, `link` and `alt` while you are in the file.

**Gate:** `social/<id>.json` exists with one empty field per selected network, and the rules have been printed
in this session. Load the `brand-voice` skill now if it has not already loaded.

## Step 3 — Write the copy

**Read:** [references/writing-rules.md](references/writing-rules.md) §§4-9

One body per network, written in this order: LinkedIn, Instagram, TikTok, X, WhatsApp, then the YouTube
description. Longest first, because the short ones are cuts of a real argument and never the other way round.
The YouTube description comes last because it is a teaser, not the argument: the problem and the stakes, no
answer, then the links block. Hashtags go in `hashtags[]` and nowhere else.

**YouTube title: research it, don't guess it.** Scrape the niche with
`node scripts/yt-research.js --out projects/<slug>/research --only scrape --queries "<5-10 searches this video
answers>" --channels "<channels in the niche>,@<own channel>"` (video repo). Rank the on-topic titles by
`outlier` (views per day against the channel's own median) and by views per day in search results, and name
the pattern the winners share. Offer three or four titles built on it with AskUserQuestion, each with its
character count and the winner it is modelled on. The title must contain the phrase people actually search
for; a small channel gets its views from search.

**Gate:** no two networks share a sentence; every number traces back to the source; nothing in the file is a
template with the topic swapped in.

## Step 4 — Render and check

```bash
npm run social -- --project <slug>
```

Exit 1 means something is over a hard cap and nothing was written. `warn` lines are advisory: a soft target
exceeded, a link where the network does not want one, a hashtag count off the guidance.

**Gate:** exit 0, zero `⚠ OVER`, and every `warn` either fixed or explained to the user in one sentence.

## Step 5 — Hand it over

Give the path to `social/<id>.md`, the Checks block, and one line on anything you are unsure of (an unverified
number, a link that does not exist yet, a network where the item is a weak fit).

**Gate:** the user has the file. Stop here. If they want it posted, that is `/new-image --post`, which reads
`copy.md`, not this.

---

## Laws

- **Markdown only.** This skill writes a file. It never posts, never drafts, never touches SocialPilot.
- **The model writes the copy.** Nothing in `social.md` is assembled from fields. If a block could have been
  produced by string concatenation, rewrite it.
- **One body per network.** Two identical bodies mean one of them was not written.
- **Counts are the ceiling, not the target.** The soft number is the target.
- **Every number is checked against the source.** A wrong figure in a caption outlives the post.
- **No placeholder text, ever.** Fewer real hashtags beats ten with a TODO in them.
- **The brand is explicit**, never guessed from the content.
- **`social.md` is derived.** Edit `social.json` and re-run; edits to the markdown are overwritten.
- **Never read across repos.** Run the owning repo's own `npm run social`, so the brand resolves locally.
