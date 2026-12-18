# The platform table

A snapshot of `shared/platforms.js` (repo root), for reading. The runtime source of truth is the table itself:

```bash
npm run social -- --project <slug> --rules              # the selected platforms
node scripts/social.js --rules --platforms facebook     # any of them, no project needed
```

Regenerate this page with `node scripts/social.js --rules --platforms <every key>`.

`cap` is the hard ceiling and the gate. `target` is the length that performs. `above the fold` is how much
is visible before the network cuts the body with a "more" link.

```
Write one body per network. Nothing is assembled from fields, and no two networks share a body.

YouTube  (youtube)
  title       cap 100   target 60   above the fold 60   no hashtags   link: body
    One line, payload inside the first 45 characters, because search results and mobile both truncate around
    60. No clickbait punctuation, no block capitals, no emoji; the number and the noun carry it. Never
    repeat the channel name.
  description cap 5000   target 800   above the fold 157   max 5 hashtags (tail)   link: body
    A teaser, never a summary: two to four short lines that name the problem and why it matters, without the
    answer, the findings or the conclusion. If someone could skip the video after reading it, rewrite it.
    The first two lines are the only ones above the fold and they are what Google shows. Then chapters only
    if the user asked for them (never on a Short), then a links block: watch-next videos, the subscribe link
    and the socials. Then hashtags. A description without links is unfinished.

Instagram  (instagram)
  body        cap 2200   target 850   above the fold 125   max 5 hashtags (separator)   link: bio
    Hook inside the first 125 characters, before the "... more" cut. Single-sentence paragraphs with a blank
    line between them, because Instagram renders line breaks and a wall of text gets skipped. No URL is
    clickable here, so name the bio link instead of pasting one. At most five hashtags, after a separator
    line at the end.

TikTok  (tiktok)
  body        cap 2200   target 500   above the fold 70   max 5 hashtags (tail)   link: none
    Four words to stop the scroll, then three or four short paragraphs with a blank line between them.
    Sentence case and ordinary punctuation, never all lower case. Conversational, contractions welcome, but
    it is written, not texted. Do not repeat what the voiceover already says. Hashtags on the last line. No
    links; they are not clickable.

X  (x)
  body        cap 280   target 265   above the fold 280   max 2 hashtags (tail)   link: optional   [urls count as 23]
    One idea, one post; a thread only when the idea genuinely needs it. The specific claim or number goes in
    the first line and the proof follows it. A link costs a flat 23 characters whatever its length. At most
    two hashtags, on the last line. Supply one alternate that takes a different angle, not a reworded
    version of the same sentence.
    Cap: 280 on the free tier. Any URL counts as a flat 23 characters however long it is.
    Supply 1 alternate with a different angle, in alternates[].

LinkedIn  (linkedin)
  body        cap 3000   target 1800   above the fold 140   max 5 hashtags (tail)   link: comment
    The first 140 characters are the entire preview, so put a complete and concrete statement there and then
    a blank line, because "see more" is where the reader decides. Short paragraphs, first person, one number
    or one named cost per paragraph. Close on a question that asks for their version of it, not for
    agreement. A URL in the body suppresses reach: name the resource and put the link in the first comment.
    Three hashtags at the very end.

WhatsApp status  (whatsapp-status)
  body        cap 700   target 180   above the fold 180   no hashtags   link: none
    One or two sentences, read in under three seconds over the image or the video. Write it the way you
    would text one person you know. No hashtags, no handles, no "follow": the only ask here is a reply.

WhatsApp / Telegram post  (whatsapp-telegram)
  body        cap 1024   target 600   above the fold 200   no hashtags   link: body
    A message, not a caption: one line greeting the group, then what the thing is and why it is worth their
    time, then the link alone on the last line. Telegram renders markdown links and WhatsApp does not, so
    use a bare URL.
    Cap: A media caption caps at 1024 on both, and these posts always carry the video or the image. A plain
    Telegram message allows 4096, which is not this case.

Facebook  (facebook)
  body        cap 63206   target 500   above the fold 250   max 3 hashtags (tail)   link: body
    Two or three sentences above the "...See more" fold at roughly 250 characters, for a wider and less
    technical audience than Instagram's. Never the Instagram body pasted again: if the two read identically,
    one of them should not be posted. One link previews well. Hashtags do almost nothing here, so use at
    most two.
    Cap: 63,206 is the real ceiling. The 2200 that copy.js used is Instagram's number.

YouTube Community  (youtube-community)
  body        cap 1000   target 400   above the fold 150   max 3 hashtags (tail)   link: body
    Written for people who already subscribed: what is new, and what to do with it. Poll-shaped when the
    content has a genuine either/or. One link to the video is expected.
    Cap: 1000, not the 1200 that copy.js used.

link policies: body = put the URL in the text · bio = name the bio link, never paste a URL
               comment = link goes in the first comment · none = no links at all · optional = your call
```

## Not in the default set

`facebook` and `youtube-community` are in the table but off by default. Ask for them with
`--platforms`, or add them to the brand's `platforms` in `brand.json`.

## Corrections carried here

- **Telegram is 1024, not 4096.** 4096 is a plain text message. These posts always carry the video or the
  image, and a media caption caps at 1024 on Telegram and on WhatsApp.
- **Facebook is 63,206.** The 2200 in the older `copy.js` was Instagram's number.
- **YouTube Community is 1000**, not the 1200 in `copy.js`.
- **X counts a URL as a flat 23 characters** however long it is, which is why `x` is the only weighted entry.
- **No timestamps or chapter lists** in a YouTube description unless asked for, and never on a Short. The
  script flags them as a warning.
- **A YouTube description is a teaser with links.** No answers or conclusions; the script warns when it has
  no URL.
- **Hashtag counts are maxima and going over is a gate.** Five on YouTube, Instagram, TikTok and LinkedIn,
  two on X, none on WhatsApp. Casing is kept as written, so use `#SoftwareEngineering`, not
  `#softwareengineering`.
