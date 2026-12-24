# Nana Yentumey: portfolio and résumé site

A retro-arcade portfolio page for Nana Yentumey, a software engineer in Accra, Ghana.

**Live site:** <https://nana-k-yentumey.github.io/Nana_Yentumey_Resume/>

It is plain HTML, CSS and JavaScript with no framework and no build step. GitHub Pages serves it
straight from this repository.

## Run it locally

You need Python 3 (any static file server works):

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>. Each page load calls the live visitor counter, so local visits
are counted too.

## What is where

| Path | Purpose |
| --- | --- |
| `index.html` | All page content |
| `styles/main.css` | Theme, layout and animations |
| `js/main.js` | Visitor counter, scroll reveal, level indicator, contact form, hero sprite |
| `assets/` | Résumé PDF and generated images |
| `tools/make_sprite.py` | Draws the pixel-art sprite and icons |

## How it behaves

- **Visitor counter:** the page calls an AWS API Gateway endpoint backed by a Python Lambda function
  and DynamoDB. The backend code is not in this repository. If the call fails, the page shows `------`.
- **Contact form:** it opens the visitor's email app with the message filled in. Nothing is sent to
  a server.
- **Without JavaScript:** all content stays visible; only the counter, form and effects are lost.

## Regenerate the pixel art

This needs [Pillow](https://pypi.org/project/pillow/) (`pip install pillow`):

```bash
python tools/make_sprite.py sprite.png
```

It writes four files to the current folder. Copy three over the committed images and delete
`preview.png`, which is only for checking the result:

| Generated | Committed as |
| --- | --- |
| `sprite.png` | `assets/images/nana_sprite.png` |
| `icon.png` | `assets/images/nana_sprite_icon.png` |
| `share.png` | `assets/images/nana_sprite_share.png` |

## Tests and licence

There are no automated tests yet, so check changes in a browser. No licence has been chosen, so the
code is not currently offered for reuse.
