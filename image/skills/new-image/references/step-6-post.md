# Step 6 — Drafts (optional, and never automatic)

**Posting is never a side effect of a build.** `scripts/post.js` does not send anything and cannot:
a Node process has no access to the SocialPilot MCP tools. It resolves accounts, pairs copy with
images, and writes `post-payload.json`. Everything that touches SocialPilot happens here, in the
skill, and only after the user has said yes to *these specific posts*.

## Hard rules

1. **Drafts only.** Use `mcp__claude_ai_SocialPilot__CreateDraft`. Never `CreatePost`. Never pass
   `scheduleDateTime`. A draft sits in SocialPilot until a human sends it.
2. **Ask first, every time.** Show the user the exact account list, the exact text and the exact
   image for each draft, and wait. Approval of one post is not approval of the next, and approval in
   an earlier session does not carry over.
3. **Never post across brands.** The PNGs carry the project's brand chrome — its logo and its
   handles in the footer. `post.js` refuses a `--brand` that differs from the project's; do not work
   around it.
4. **If anything is over the character limit, stop.** `post.js` lists it under `problems`. Fix
   `copy.md` and re-run; do not truncate silently.

## Prepare

```bash
npm run post -- --project <slug> [--platforms instagram,x] [--layout quad-grid] [--ratio 4:5]
```

Writes `post-payload.json`:

```json
{
  "brand": "personal", "mode": "draft", "imagesAreHosted": false,
  "drafts": [{
    "idea": "docker-slim", "platform": "x", "account": "@MaestroHaryor", "loginId": 2612572,
    "text": "…", "chars": 255, "cap": 270,
    "image": "projects/personal-test/out/design/docker-slim--list-blocks--4x5.png",
    "imageUrl": null, "layout": "list-blocks", "ratio": "4:5", "alt": "…"
  }],
  "problems": []
}
```

## Send

Read `post-payload.json`, show the plan, **ask**, and only then:

```
mcp__claude_ai_SocialPilot__CreateDraft({
  type: "image",                        // only when imageUrl is set
  loginIds: [2612572],
  image: { images: ["https://…/4x5.png"], postDescription: "<the text>" }
})
```

**The image field takes URLs, not local paths.** When `imagesAreHosted` is false — the normal case —
create a **text** draft instead and tell the user which PNG to attach by hand:

```
mcp__claude_ai_SocialPilot__CreateDraft({
  type: "text",
  loginIds: [2612572],
  text: { postDescription: "<the text>" }
})
```
Then: "Draft created for @MaestroHaryor. Attach
`projects/personal-test/out/design/docker-slim--list-blocks--4x5.png` in SocialPilot before sending."

If the user hosts the images somewhere public, `--image-base https://…` fills `imageUrl` in and the
image draft path works.

## Accounts

Mapped per brand in `brands/<slug>/brand.json → socialpilot.accounts`, with the `loginId` from
SocialPilot's `AccountList`. Currently connected:

| Brand | Accounts |
|---|---|
| `personal` | Instagram @maestroharyor · X @MaestroHaryor · LinkedIn ayomide-odewale · TikTok |
| `braandly` | LinkedIn company page · X @wearebraandly · TikTok |
| `lifetechfacts` | **none connected** — `post.js` refuses, and says so |

If an account is reconnected in SocialPilot its `loginId` can change. Re-run `AccountList` and
update `brand.json` rather than guessing.
