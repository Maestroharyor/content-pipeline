# Video library → post images

The ledger for turning every uploaded video into a set of 4:5 post cards. One row per video.
This file outlives any single working session: **read it first when resuming**, and update a row
the moment its state changes.

Source folder: `~/Downloads/Localsend/Edited/FInal/Uploaded`
Brand: **lifetechfacts** for every row. Target: **5 cards per video**, 4:5 only.

`state` is one of `todo` · `transcribed` · `spec` · `rendered` · `done`. `cards` is what actually
shipped, which is not always 5 — a video that cannot carry five honest cards ships fewer and says
so in its own `ideas.md`. Nothing here is ever posted or drafted.

**2026-09-21 · standalone pass.** Every card was re-read as a public post by somebody who has watched
nothing and seen no other card. 199 strings across 41 projects referred to the speaker in the third
person, pointed at the source video, carried an `App performance #N` eyebrow or leaned on another
card; all were rewritten and the 43 affected projects re-rendered, re-captioned and re-exported.
`npm run check-standalone` now gates every render. Card counts are unchanged.

**2026-09-21 · re-cut as individual posts.** The morning's standalone pass fixed what a card *referred*
to. This one fixed what a card *says it is about*, because the set still could not go out one card at a
time. Three changes: the 26 `quote` cards were deleted outright (a pulled sentence with an attribution
teaches nothing and cannot be saved), 110 headlines were rewritten to name their own subject ("How to
make your app feel instant" → "4 actions that should never show a spinner"), and the eyebrow was
dropped on all 52 cards that carried one. The two genuine runs, the ten
`app-ux-*` videos and the `hot-takes` pair, now declare `series` as data and state where they belong on
the **lead card only** ("Improve app performance #2: Optimistic UI updates"); the other cards in a set
carry no number. `npm run check-standalone` gained three gates for all of it. **209 ideas, 212 cards**
(`aws-forgotten` draws one idea four ways).

## Totals

| | |
|---|---|
| Media files in the folder | 54 (+ `Duplicates/`) |
| Already built before this run | 3 — `oltp-vs-olap`, `validation-layers`, `aws-forgotten` |
| **Projects in this run** | **47** — two cut for having no spoken source, see Excluded |
| Cards shipped | **212**, from 209 ideas, after the quote cards were cut |

## Series — Improve App Performance and UX  (10)

| slug | run | title | source file | state | cards |
|---|---|---|---|---|---|
| `app-ux-01-queues` | 1:55 | Improve App Performance and UX #1: Offload Every Job You Can to a Queue | `Improve App performance and UX(APP UX #1) copy.mp4` | done | 5 |
| `app-ux-02-optimistic-ui` | 1:45 | Improve App Performance and UX #2: Optimistic UI Updates | `Improve App performance and UX(APP UX #2).mp4` | done | 5 |
| `app-ux-03-caching` | 1:42 | Improve App Performance and UX #3: Cache at Every Layer | `Improve App performance and UX(APP UX #3).mp4` | done | 5 |
| `app-ux-04-debounce-throttle` | 2:00 | Improve App Performance and UX #4: Debounce and Throttle | `Improve App performance and UX(APP UX #4).mp4` | done | 5 |
| `app-ux-05-cursor-pagination` | 1:53 | Improve App Performance and UX #5: Cursor-Based Pagination | `Improve App performance and UX(APP UX #5)(1).mp4` | done | 5 |
| `app-ux-06-rate-limiting` | 1:47 | Improve App Performance and UX #6: Rate Limiting | `Improve App performance and UX(APP UX #6)-.mp4` | done | 5 |
| `app-ux-07-n-plus-one` | 1:50 | Improve App Performance and UX #7: Stop Writing N+1 Queries | `Improve App performance and UX(APP UX #7).mp4` | done | 5 |
| `app-ux-08-code-splitting` | 2:20 | Improve App Performance and UX #8: Code Splitting and Lazy Loading | `Improve App performance and UX(APP UX #8)-(1).mp4` | done | 5 |
| `app-ux-09-idempotency` | 2:09 | Improve App Performance and UX #9: Idempotency and Retry With Backoff | `Improve App performance and UX(APP UX #9)(1).mp4` | done | 5 |
| `app-ux-10-realtime` | 2:00 | Improve App Performance and UX #10: Go Real-Time With WebSockets or SSE | `Improve App performance and UX(APP UX #10).mp4` | done | 5 |

## Technical explainers  (15)

| slug | run | title | source file | state | cards |
|---|---|---|---|---|---|
| `mcp-servers` | 2:56 | MCP Servers Explained: How AI Agents Talk to Your Tools | `MCP Servers.mp4` | done | 5 |
| `queue-vs-stream` | 1:55 | Queue vs Stream: The Difference Nobody Explains Properly | `Queue vs Stream.mp4` | done | 4 |
| `npm-supply-chain` | 2:53 | NPM Supply Chain Attacks: How Your Dependencies Get You | `NPM Attacks Final.mp4` | done | 5 |
| `rag-vs-finetuning-vs-mcp` | 2:20 | RAG vs Fine-Tuning vs MCP: Which One Does Your Chatbot Actually Need? | `RAG-vs-Finetuning-vs-MCP.mp4` | done | 5 |
| `file-storage-cost` | 2:58 | File Storage Architecture and Cost: Stop Overpaying for Uploads | `32_File-Storage-Architecture-and-Cost-New.mp4` | done | 5 |
| `what-is-an-llm` | 0:26 | Which LLM Is Your Favourite? (the ledger title was wrong: this is an engagement question, not an explainer) | `AI LLM Model.mp4` | done | 4 |
| `why-tiktok-loads-instantly` | 2:39 | Why TikTok Loads Instantly (And Your App Does Not) | `Why TikTok  loads instantly.mov` | done | 5 |
| `how-airplay-works` | 2:56 | How AirPlay Actually Works | `How airplay works.mp4` | done | 5 |
| `supabase-vs-firebase` | 2:06 | Supabase vs Firebase: Which One Should You Actually Pick? | `05 - Supabase vs Firebase.MOV` | done | 5 |
| `least-privilege` | 2:16 | Least Privilege: The Security Habit Most Developers Skip | `31_Least-Privilege-Security-.mp4` | done | 4 |
| `aws-pricing-anxiety` | 1:24 | AWS Pricing Anxiety Is Real | `AWS Pricing Anxiety.mp4` | done | 4 |
| `tech-stack-choice` | 1:57 | How to Actually Choose a Tech Stack | `Tech Stack Choice.mp4` | done | 4 |
| `monolith-vs-microservices` | — | Monolith vs Microservices | `Monolith vs Microservices.mp4` | done | 4 |
| `managed-vs-hosted-redis` | — | Managed vs Self-Hosted Redis | `Managed vs hosted redis.mp4` | done | 5 |
| `seat-pricing-tax` | — | Seat Pricing: The Tax on Collaboration | `58_Seat-Pricing-Tax-on-Collaboration.mp4` | done | 3 |

## Opinion and commentary  (10)

| slug | run | title | source file | state | cards |
|---|---|---|---|---|---|
| `ai-hype-take` | 2:46 | My Honest Take on the AI Hype | `My take on the AI Hype.mp4` | done | 4 |
| `ai-only-coding-cost` | 2:27 | What AI-Only Coding Is Quietly Costing You | `What AI Only Coding is Costing You.mp4` | done | 4 |
| `ai-capability-rant` | 1:20 | We Keep Overestimating What AI Can Actually Do | `AI capability rant.mp4` | done | 3 |
| `vibe-coding-vs-products` | 1:40 | Vibe Coding vs Building a Real Product | `Vibe Coding vs Real Products(1).mp4` | done | 4 |
| `no-solutions-only-tradeoffs` | 1:45 | There Are No Solutions, Only Trade-Offs | `There are no solutions.mp4` | done | 4 |
| `underrated-learning-advice` | 2:17 | The Most Underrated Advice for Learning Anything Technical | `Underrated advice for learning.mp4` | done | 4 |
| `hot-takes-1` | 1:47 | Dev Hot Takes Part 1: React Server Components, Client Fetching and React Native | `Hot Takes - Part 1.mp4` | done | 4 |
| `hot-takes-2` | 2:20 | Dev Hot Takes Part 2: Frontend vs Backend and Why Popular Is Not Best | `Hot Takes - Part 2.mp4` | done | 4 |
| `user-acquisition` | 1:28 | User Acquisition When Nobody Knows You Exist | `User Acquisition.mp4` | done | 2 |
| `cancelling-chatgpt` | — | Cancelling My ChatGPT Subscription | `Cancelling chatgpt subscription.mp4` | done | 3 |

## Builds and tools  (7)

| slug | run | title | source file | state | cards |
|---|---|---|---|---|---|
| `home-storage-server` | 1:51 | Building a Home Storage Server: Why I Am Going NAS | `33_Building-a-Home-Storage-Server.mp4` | done | 4 |
| `plex-home-streaming` | 2:46 | I Set Up Plex at Home: My Own Streaming Service | `PLEX.mov` | done | 4 |
| `braandly-docs-build` | 2:35 | Building the Braandly Documentation Site | `Braandly Documentation Site .mov` | done | 4 |
| `braandly-docs-choice` | 1:45 | Choosing a Docs Stack for Braandly | `Choosing Braandly Documentation Site.mov` | done | 3 |
| `pr-kit` | 2:25 | The Small Tool That Fixed How I Write Pull Requests | `22 - PR KIT - Captioned.mp4` | done | 4 |
| `favorite-terminal` | 2:26 | My Favorite Terminal Setup | `02 - Favorite Terminal.mov` | done | 5 |
| `ai-design-workflow` | 2:13 | My AI Graphic Design Workflow | `Best AI Graphic-Design Workflow.mp4` | done | 4 |

## Unboxings, reviews and buying guides  (5)

| slug | run | title | source file | state | cards |
|---|---|---|---|---|---|
| `mx-mechanical-review` | 1:18 | Logitech MX Mechanical Mini: Review After Real Use | `MX Mechanical Mini Review.mp4` | done | 3 |
| `starlink-unboxing` | 1:56 | Starlink Gen 3 Unboxing and First Look | `19 - starlink-hud-v8.mp4` | done | 3 |
| `temu-order` | 2:37 | My Temu Order Arrived: Chargers, Power Banks and a MagSafe Surprise | `23 - Temu Order.mp4` | done | 3 |
| `laptop-for-cs-students` | 3:24 | What Laptop Should a Software Engineering Student Buy? | `Laptop for software engineering stuents new.mp4` | done | 4 |
| `google-ai-plus` | 1:24 | I Subscribed to Google AI Plus: 400GB, Flow, and What It Really Costs | `34_Google-AI-Pro-and-Flow-.mp4` | done | 3 |

## Excluded, and why

| File | Reason |
|---|---|
| `OLTP vs OLAP YT Shorts.mp4` | Shorts cut of `OLTP vs OLAP.mp4`, which is already built |
| `What Laptop for a CS Student.mp4` | Earlier version; the index points at `Laptop for software engineering stuents new.mp4` |
| `nova2-unboxing.mp4` | Duplicate. The usable export is `Duplicates/Oraimo Nova 2 unboxing updated.mp4`, which this run uses |
| `24 - MX Mechanical Unboxing Final.mp4` | **No spoken source.** whisper medium.en returned an empty transcript: the cut is music and b-roll with no voiceover. Cards would have to be written from nothing |
| `Duplicates/Oraimo Nova 2 unboxing updated.mp4` | **No spoken source.** The only words whisper found are fourteen of song lyric. Same reason |
| `04 - Design in Figma.mov` | Listed as Final in the index but **not present in the folder at all**. Nothing to transcribe |
| `AWS resources you forget to turn off.mp4` | Already built as `projects/aws-forgotten` |
| `OLTP vs OLAP.mp4` | Already built as `projects/oltp-vs-olap` |
| `Where Your Validation Should Live.mp4` | Already built as `projects/validation-layers` |

The folder index `video-titles-and-descriptions.md` was written on 12 Sep and does not cover the
five videos added after it: `Managed vs hosted redis`, `Monolith vs Microservices`,
`Cancelling chatgpt subscription`, `58_Seat-Pricing-Tax-on-Collaboration` and
`AWS resources you forget to turn off`. Their titles here are mine, not the index+s.
