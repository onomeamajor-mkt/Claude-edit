---
name: pinterest-references
description: Pull visual references from Pinterest pins, boards or profiles the person shares (pinterest.com or pin.it links) - downloads the images, builds a moodboard, extracts the colour palette and turns them into a style brief for a video. Use whenever the person mentions Pinterest, a pin, a board or a moodboard.
---

# Pinterest references

## Get the links
Ask for pin, board or profile links (`pinterest.com/pin/...`, `pin.it/...`, `pinterest.com/user/board/`,
`pinterest.com/user/`). Pinterest search cannot be read without logging in, so if the person only
has an idea, ask them to save pins to a board (it can be secret while they collect, then public
for a moment, or share individual pin links) and send the board link. Secret boards cannot be read.

## Fetch
```
python3 <this skill>/scripts/pinterest.py <url> [<url> ...] --out refs/pinterest --max 40
```
Writes the images (736 px), `moodboard.jpg`, `palette.png` (8 dominant colours with hex codes and
share), and `refs.json` (pin link, title, author, image URL for each). Boards and profiles return
only their latest ~20-25 pins (Pinterest's public feed limit); use pin links for specific older pins.

## Turn references into a style brief
Open `moodboard.jpg` and a few of the full images, then write a short brief for the video:
- **Palette:** 4-6 colours from `palette.png` with roles (background, ink/text, accent, highlight).
  Drop near-duplicates; check text/background contrast is readable.
- **Typography:** the type family it suggests (soft serif, condensed sans, handwritten, mono) and
  the closest open font (Google Fonts) to use.
- **Texture and materials:** paper, grain, film, glossy, flat, 3D, collage, photo vs illustration.
- **Composition:** framing, negative space, symmetry, how busy each frame is.
- **Motion it implies:** calm and slow, snappy, stop-motion, handheld, etc.
- **Do / don't:** 3 bullets each, so later scenes stay consistent.
Show the brief with the moodboard and palette, and confirm before building.

## Rules
- References are for direction: palette, mood, layout, type, texture. Do not put other people's
  pins into the person's video unless they own them or the pin is clearly licensed for reuse;
  recreate the look with their own footage, drawn elements and licensed assets (`media-use`).
- Keep `refs.json` with the project so the sources stay traceable.
- Pair with the video style skills (`talking-head-promo`, `cutout-scrapbook-vlog`,
  `tactile-motion-director`) and run `anti-slop-review` on the result.
