# Step 2 — Ideas

Write `projects/<slug>/ideas.md`. This is gate 1: the user picks, you do not.

## The table

| # | Hook | Angle | Layout fit | Why it works | Make it |
|---|---|---|---|---|---|
| 1 | 3 AWS resources you forget to turn off | The bill keeps running after the project ends | `list-blocks` — three items with two fields each | Corrects a belief: stopping ≠ not billing | ☑ |
| 2 | Your console still says otherwise | Show the resource list as proof | `console-hero` — the screenshot is the argument | Evidence beats assertion | ☑ |
| 3 | $1,240 | The annual cost of one forgotten dev account | `stat-hero` — one number | A number is the cheapest scroll-stopper | ☐ |

- **Hook** is the headline as it would actually appear. Write it, do not describe it.
- **Angle** is what makes it a post rather than a fact.
- **Layout fit** names a layout from `references/layouts.md` and says why in a clause.
- **Why it works** names the mechanism: corrects a belief, gives a number, shows evidence, saves time.

## Proposing well

- Offer more than asked. If the user wants 3, table 5. Rejection is cheap and informative.
- Make the ideas genuinely different. Three phrasings of one idea is one idea.
- When the run is "one idea, several variants", the table is still worth writing: the variants should each
  have a reason, not just be four layouts applied to the same text.
- A carousel is one idea with an ordered argument, not a list split across slides. If the slides could be
  shuffled, it is a list and belongs in one image.

## Three hooks per idea

Write **three hook options** for every idea, each in a different pattern, and let the user pick one at
the gate. The first wording is rarely the best, and the patterns pull in different readers:

| Pattern | Shape | Example |
|---|---|---|
| Curiosity gap | the answer is withheld, the subject is not | Why your API is slow (it's not the database) |
| Contrarian | a claim the reader holds, reversed, with substance | Cloudflare didn't hire Deno for the runtime |
| Number + payoff | a count and what you get | 5 Git commands that save an hour a week |
| Wrong-way | "you're doing X wrong" | You're pinning Node versions wrong |
| Stakes | what it costs, with the real figure | Deno Deploy shuts down in 6 months |
| Before / after | two states, shown | Same endpoint, two callers |

Every hook names the concrete thing: the tool, the product, the number. Never "Hot take", "Unpopular
opinion", "Nobody talks about", "Most devs don't know", "This changed everything", a closing "Agree?" or
"Thoughts?", or a 🚨 opener; `npm run check-standalone` warns on them.

## Carousels

- **8 to 12 slides.** Carousels of that length earn the most saves and engagement on Instagram and LinkedIn
  (design-research.md, section 1); three-to-five-slide sets sit in the dip.
- **Slide 2 is a second cover.** Instagram can re-serve a carousel opening on slide 2 to someone who
  scrolled past the first, so it must hook on its own, never "continued".
- **The last slide earns the save or the send**: a cheat-sheet recap, or "send this to a dev who still…",
  plus the video link when there is one.
- **Alt text per slide**, written from that slide's own words.

## Stop here

Show the table. Ask which rows to build. Do not write `content.json` until they answer.
