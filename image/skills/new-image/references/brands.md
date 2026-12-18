# Brands

One folder per account, in the repo root's `brands/` (shared with the video pipeline). The brand is **always chosen explicitly** — the pipeline never infers which
account a post belongs to.

```
brands/<slug>/
  brand.json      tokens, handles, chrome copy, defaults, voice
  assets/         the marks referenced from brand.json
```

## brand.json

| Key | What it does |
|---|---|
| `name`, `tagline` | The header lockup. |
| `footerTagline` | The second line in the footer band. |
| `mark`, `markLight` | Paths, relative to the brand folder. Inlined as SVG at build time. |
| `tokens` | Written onto `#stage` as `--c-*` custom properties. Every value must be a 6-digit hex. |
| `fonts` | `display` · `body` · `mono`, matching the families in `core/styles/tokens.css`. |
| `handles[]` | `{ net, icon, handle }`. The footer shows the first 3 (4 in landscape). |
| `chrome.footerTitle` | "Follow for more", "Try it free", … |
| `defaults` | `ratios`, `variants`, `theme` — the bottom layer of the config stack. |
| `platforms[]` | Which networks `npm run copy` writes for. |
| `voice` | A sentence describing how this brand writes. The skill follows it. |

## Tokens

`brand` `page` `card` `ink` `ink2` `ink3` `accent` `ok` `line` `warnInk` `warnBg` `warnDot` `band` `bandInk`.

A layout never names a colour. If a design needs a new colour, it needs a new token, defined for every
brand — otherwise the layout only works for one account.

## The five that ship

Every palette is taken from the product or site that owns it, never invented — the `source` field in
each `brand.json` says where from.

| Brand | Palette source | Mark | Handles | SocialPilot |
|---|---|---|---|---|
| `lifetechfacts` | sampled from the reference PNGs (`#3B5A9B`) | ✓ | `@lifetechfacts` on YouTube, Instagram and Facebook | **none connected** |
| `personal` | `ayomideodewale.com/src/app.css` (`#42489E`) | available, off by choice | Instagram · X · LinkedIn · TikTok | 4 accounts |
| `braandly` | `braandly-app/tailwind.config.js` (`#1266F1`) | ✓ | Instagram · X · LinkedIn · TikTok · Facebook | 3 accounts |
| `fovero` | `fovero-web/app/globals.css` (`#1E2350`) | PNG only | **none recorded** | none |
| `convertquestion` | **invented placeholder** | — | **none** | none |

- **`lifetechfacts`** — the sampled palette is deliberately kept over the Braandly brand record, which
  differs (`#345894`), so renders keep matching the reference designs. `npm run post` refuses: no
  connected account. The handle is `@lifetechfacts` on all three networks (Instagram and Facebook were
  `lifetechfactsofficial` until 2026-09-22), so the footer collapses to one pill with three glyphs. The
  site is `thelifetechfacts.com`, not `lifetechfacts.com`. Read off the live profiles through headless
  Chrome, not assumed from the slug. A long handle is what pushed the follow row past the safe area, so
  the style suite checks that band per brand and counts pills off `brand.json` rather than a fixed
  number.
- **`personal`** — the site ships a 76×76 rounded-square mark in the brand indigo at
  `brands/personal/assets/mark.svg`, but cards render **name-only by choice**. Set `mark` in
  `brand.json` to turn it on. Facebook is deliberately excluded from the end card and the exclusion is
  recorded in `excluded`, so it does not creep back.
- **`braandly`** — marks are `BraandlySquare.svg` → `mark.svg` and `BraandlyLogoWhite.svg` →
  `mark-white.svg` (the footer band is blue, so it needs the white one). **Its `TODO` flags a real
  mismatch:** the handle is `@braandly` but the connected SocialPilot account is `@wearebraandly`.
- **`fovero`** and **`convertquestion`** — scaffolded, not usable. Both carry a `TODO` saying exactly
  what is missing, and the test suite requires that: a brand with no handles must explain why.

## The handle row

The footer draws up to 5 glyphs (6 in landscape). With three or fewer handles each pill shows its
handle text; past three the pills go glyph-only and the handle moves to the footer's second line via
`commonHandle`, where it is read once instead of four times. A brand must not list more handles than
the narrowest family can draw — `npm test` enforces it, because the extras would vanish silently.

## A brand without a mark

`mark` is optional. When it is absent, or points at a file that is not there, `core/chrome.js` omits the
element entirely rather than rendering an empty box — the header then starts at the brand name. This is a
supported look, not a degraded one.

## Adding one

```bash
npm run new-brand -- --slug acme --name "Acme" --brand-color "#FF5A36" \
  --handles instagram:@acme,x:@acme,linkedin:acme
```
Then drop a square SVG at `brands/acme/assets/mark.svg` and fill in the tokens, tagline and voice.
`npm test` checks every brand parses and that its tokens are valid hex.

## LinkedIn

simple-icons does not ship LinkedIn's mark, so the footer renders it as a typographic "in" tile in
`#0A66C2`. This is deliberate and matches the video pipeline. Do not add a scraped LinkedIn SVG.
