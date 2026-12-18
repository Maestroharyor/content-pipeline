# Step 5 — Social copy

Only when the user asked for it. The images are rendered; this turns them into copy they can paste, one body per
network, checked against each network's real limit. Markdown only: nothing is posted from here.

```bash
npm run social -- --project <slug> --rules                     # the rules you are writing against
npm run social -- --project <slug> --init --platforms <list>   # an empty field per network
npm run social -- --project <slug> [--id <idea>]               # render + check → social/<id>.md
npm run social -- --project <slug> --check                     # validate only, write nothing
```

## What the script does and does not do

It supplies the rules, counts every block and fails anything over a platform's hard cap. **It writes no copy.**
You write every word into `social/<id>.json`, one body per network, and `social/<id>.md` is rendered from it.
Editing the markdown is pointless: the next run overwrites it. One file per idea, so a project with three
ideas gets three of each.

This is not `copy.md`. `copy.md` stays where it is, `npm run post` still reads it, and nothing in this step
writes to it.

Exit 1 on: over a hard cap, an unknown platform or field key, an empty field, malformed JSON. Nothing is
written when it exits 1.
Exit 0 with `warn` on: over the soft target, a link where the network does not want one, a hashtag count off
the guidance, a `#` inside a body, alt text missing or over 100.

## Writing it

**Read:** [social-writing.md](social-writing.md), and load the `brand-voice` skill.

The source is `content.json` for the claim, the items and the callout, and the rendered PNGs in `out/design/`
for what the reader actually sees. `copy.md` is a record of what was said before, not a draft to edit.

No timestamps or chapter list in the YouTube description unless the user asks, and never on a Short.

Write in this order: LinkedIn, Instagram, TikTok, X, WhatsApp, then the YouTube description. Longest first,
because the short ones are cuts of a real argument and never the other way round. The YouTube description is a
teaser, not the argument: the problem and the stakes, never the answer, then a links block (watch-next videos,
the subscribe link, the socials). Research the YouTube title before writing it (the social-copy skill, Step 3).
Hashtags go in `hashtags[]` only.

Fill in `link.url` with the published URL when there is one, or leave it empty and say so in the summary.

## Reading the Checks block

`ok` needs nothing. `warn` is advisory and each one is either fixed or explained to the user in one sentence.
`⚠ OVER` cannot ship: the block is over the network's hard cap and the run exited 1.

## Deliverables

- `projects/<slug>/social/<id>.json` — the copy, editable, re-renders at any time
- `projects/<slug>/social/<id>.md` — what the user reads and pastes

## Gate

`npm run social -- --project <slug>` exits 0 with zero `⚠ OVER`, and no two networks share a body.

## Summarise for the user

- Where the file is, and which networks it covers
- Anything above a soft target and why it stays
- Any number in the copy that could not be traced to `content.json` or the source
- Whether the link is real yet
