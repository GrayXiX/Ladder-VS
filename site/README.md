# The Ladder

A small static site for the general standing scale and the hax index. No
framework, no build system, no dependencies.

## Run

From this folder:

```
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8000>. The pages load their data with `fetch`, so
they need the server; opening `index.html` as a file will not work.

## Deploy

The site is static, so any static host will serve it. GitHub Pages is prepared:

1. Push this repository to GitHub.
2. In the repository settings, set Pages to "GitHub Actions".
3. The workflow in `.github/workflows/pages.yml` publishes `site/` on every push
   to `master`.

The address is then `https://<user>.github.io/<repo>/`. Cloudflare Pages, Netlify
and Neocities work the same way: point them at the `site` folder.

## What is here

```
site/
  index.html            one page, four views: Ladder, Hax, Profiles, About
  assets/style.css
  assets/app.js
  data/tiers.json       the eight-tier Ladder with brackets and Low/High/+
  data/psw.json         the Power Scaling Wiki ladder, for reference
  data/vsbw.json        the VS Battles Wiki tier labels, for reference
  data/hax-types.json   type schemes for abilities that have them
  data/hax.json         generated from research/scaling/01-hax-index.md
  tools/build_hax.py    regenerates data/hax.json from the markdown index
```

## Rebuild the hax data

```
python3 site/tools/build_hax.py
```

The markdown index in `research/scaling/01-hax-index.md` is the source of truth;
the site reads the same text.

## Profiles

Profiles are kept in the browser (`localStorage`) and can be exported and
imported as JSON. Every field except the name can hold several values: a
character can have more than one standing, speed or hax. Nothing is sent
anywhere.

Shared profiles are read-only entries in `profiles/shared.json`. Edit that file
in the repo and every visitor sees them; the sample in it shows the format.

## Status

Working draft. The tier grades are proposed, not final, and the hax index is
open-ended.
