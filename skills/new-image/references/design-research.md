# Design research: what makes a tech card or carousel perform

Compiled 2026-10-12 after the Deno set was rejected as "too dark, samey, no visuals, weak hooks". Every claim
carries its source; "practitioner consensus" marks the ones no study backs. There is hard data on formats,
slide counts and saves. There is none on "style X beats style Y", so the design directions below are
judgement, made testable by rendering a set in each (`projects/style-lab`).

## 1. What the numbers say

- **Carousels beat single images on saves and interactions.** Metricool's 2026 study of 24.4M Instagram posts:
  9x the saves, over 2x the reach and nearly 4x the interactions of single images.
  https://metricool.com/press-release-instagram-content-playbook/
  Buffer (4M+ posts): carousels get about 114% more engagement than single images.
  https://buffer.com/resources/instagram-reach-engagement-analysis/
  Socialinsider 2025: carousels 0.55% engagement vs images 0.45%, and the most-saved format.
  https://www.socialinsider.io/blog/instagram-hashtag-study/
- **Instagram ranks on watch time, likes per reach and sends per reach**, and sends weigh most for people who do
  not follow you yet (Mosseri, January 2025). Design for "send this to a colleague".
  https://www.socialmediatoday.com/news/instagram-shares-algorithm-insights-2025/738034/
- **Slide count: 8 to 12.** Socialinsider found 10-slide carousels engaged most, with a dip after 3 and a
  recovery from 8. https://www.socialinsider.io/data-geeks/Instagram-Carousel-Study.pdf
  On LinkedIn, 9-12 slides got a median of 49 likes against 26 for 6-8 (67,765 carousels).
  https://www.socialinsider.io/blog/linkedin-carousel/ Instagram now allows 20.
- **Slide 2 is a second cover.** A carousel someone scrolled past may be re-served opening on slide 2.
  Attributed to Mosseri, not documented by Instagram.
  https://planoly.com/blog/instagram-carousels-are-making-a-comeback
- **LinkedIn document carousels are the top LinkedIn format** in three separate studies.
  https://www.tryordinal.com/blog/carousel-posts
- **Faces lift likes (+38%) and comments (+32%)** (Georgia Tech/Yahoo, 1.1M photos, 2014). Old, but the only
  rigorous study. The user chose no face on cards; characters and stickers stand in.
  https://www.news.gatech.edu/news/2014/03/20/face-it-instagram-pictures-faces-are-more-popular
- **4:5 (1080x1350) everywhere**; the first slide sets the ratio for the whole carousel.
  https://contentdrips.com/blog/2026/05/instagram-carousel-size-format/
- **Alt text and captions feed Instagram search**, and public professional posts became indexable by Google in
  July 2025 (vendor sources). Write alt text per slide from that slide's words.
  https://www.inro.social/blog/instagram-seo

## 2. Reference accounts (observation unless linked)

- **ByteByteGo / Alex Xu**: white ground, pastel boxes, coloured arrows, numbered steps. The picture is the
  explanation, so it gets saved. https://medium.com/javarevisited/how-bytebytego-makes-system-design-easy-for-visual-learners-5196ba31bec3
- **Fireship**: lightning yellow on near-black, giant logos, meme captions. https://brandfetch.com/fireship.dev
- **Wizard Zines (Julia Evans)**: hand-drawn comic panels, small characters asking questions. https://wizardzines.com
- **The Coding Sloth**: a mascot carries the emotion, the line stays deadpan.
- **Supabase**: near-black, one green, uppercase mono labels. https://design.hagicode.com/designs/supabase/DESIGN.md
- **Vercel**: black and white, Geist, hairline grid, one glow. https://vercel.com/font
- **TechWorld with Nana**: thumbnail logic on statics, bright solid ground, logos, a 2-4 word claim.
- **Top LinkedIn creators**: high-contrast cover, huge type, one idea per slide.
  https://usevisuals.com/blog/visual-hooks-linkedin-carousels

## 3. The design directions in this pipeline

Kept after the 2026-10-12 review: diagram, glow, magazine, pop, poster, retro, swiss, whiteboard. `comic` was
tried and dropped; the first `poster` (yellow with an orange sun) was rejected for its colours and replaced by four
palettes.

Each is a style in `core/style.js` with a scoped `core/styles/look-<name>.css`; any layout wears any of them.

| Style | Look | Use it for | Watch out for |
|---|---|---|---|
| `diagram` | white, pastel boxes, coloured connectors, IBM Plex | how X works, flows, architecture | density: about 7 nodes a card |
| `poster-cobalt` `poster-red` `poster-cream` `poster-mint` | one solid ground, Anton capitals, a highlighter block, one huge numeral, a tonal circle | stats, deadlines, one number | an unsourced number kills trust |
| `whiteboard` | dot grid, sticky notes with tape, Caveat marker phrases | explainers, mistakes, steps | messy when every card uses it |
| `magazine` | cream, Fraunces serif, ruled cards, one red | opinion, career, the cover story | quiet if the headline is small |
| `glow` | off-white, blurred violet/pink/blue fields, frosted cards | announcements, AI news | can read as generic SaaS |
| `retro` | Win95 teal desktop, silver dialogs, VT323 | "Error: you're doing X wrong", nostalgia | novelty fades; ration it |
| `swiss` | white, black, signal orange, Archivo Black, hairline columns | lists, frameworks, rules | cold without a sticker |

The pop family (`pop-*` + the `pop` layout) stays the loudest option: colour-blocked grounds, cream cards, hard
shadows, stickers and a character.

## 4. Hooks

Patterns that work (practitioner consensus): curiosity gap, contrarian with substance, number + payoff,
wrong-way, stakes, before/after. Name the concrete tool or noun on the cover.
Overused, and warned on by `npm run check-standalone`: "Hot take", "Unpopular opinion", "Nobody talks about",
"Most devs don't know", "This changed everything", closing "Agree?" / "Thoughts?", 🚨 openers.
https://www.marketingmonk.so/tools/linkedin-hook-generator · https://blog.hootsuite.com/social-media-definitions/broetry/

## 5. Density and safe zones

- Body text at least 32px at 1080 wide, headlines at least 60px (https://carouselli.com/blog/linkedin-carousel-pdf).
  A 1080px card shows at about 0.36x on a phone, so 28px is roughly 10pt. The probe warns under 22px today;
  raise it as the layouts are tightened.
- 25-50 words a slide, one idea a slide (https://piktochart.com/blog/linkedin-carousel-examples/). The probe
  budgets 45 on a single card, 40 on an inner slide, 25 on a cover.
- The 3:4 profile grid crops about 34px off each side of a 4:5 post: keep cover text 80px from the edges.
  https://nealschaffer.com/instagram-post-size/

## 6. The checklist the pipeline enforces

| Rule | Where |
|---|---|
| A visual anchor on every card | `npm run probe` (warn) |
| Words per card within budget | `npm run probe` (warn) |
| No text under 22px | `npm run probe` (warn) |
| No sticker over the words | `npm run probe` (warn) |
| Headline at most 8 words | `npm run check-standalone` (warn) |
| No overused hook | `npm run check-standalone` (warn) |
| Two tone families in a set, light ones included | `npm run check-leads` (fail) |
| Contrast ink ≥ 4.5:1 on page and card, accent ≥ 3:1 | `npm test` (fail) |
| Three hook options per idea, 8-12 slide carousels, slide 2 as a second hook, a save/send last slide, alt per slide | `references/step-2-ideas.md` (gate 1, by eye) |
