---
name: cutout-scrapbook-vlog
description: Vertical creator-vlog style (TikTok/Reels/Shorts) - the speaker cut out with an enlarged bobblehead face on illustrated scrapbook sets, pastel patterned walls, words scattered around them in a soft serif with a yellow glow, UI and photo stickers, count-up numbers. Use for series intros, personal-brand, "day N of" or build-in-public videos, or when asked for this look.
---

# Cutout scrapbook vlog

Vertical 1080x1920, 30 fps. Voiceover-led, very fast: a new set or sticker every 1-2 s.
A ~20 s intro holds about 55 words. Warm, playful, handmade: a digital scrapbook.

Write the script with `short-form-script` (unless one is given) and run `anti-slop-review` on
every render. Pinterest boards for sets and palette: `pinterest-references`.
Load `motion-doctrine` first, `tactile-motion-director` Mode 2 for boil/jitter on the drawn
props, `media-use` for music, sound and any props you need to source, and `hyperframes` to build it.

## What to ask the person for
- Short clips against a plain wall, phone vertical, even light: waist-up talking to camera,
  full-body walk-ins from each side, a few reactions (arms up, arms crossed, eye roll, big smile).
  Keep the whole head and the hands in frame.
- Their handle for the watermark, the script or topic, and any real screenshots of their product.

## The speaker (the signature look)
1. `hyperframes remove-background clip.mp4 -o clip_cut.webm` (transparent cutout).
2. Bobblehead: `python3 <this skill>/scripts/bighead.py clip_cut.webm clip_big.webm --scale 1.5`.
   Use 1.4-1.7. It finds the face with YuNet, enlarges hair+face+chin with a soft oval and
   smooths the position so the head never jitters. Works on a PNG, a PNG folder or an alpha video.
3. Place the speaker small in the frame (about 40-50% of the height, full body) so the big
   head reads as a deliberate caricature, standing on the set's floor line.
   Sometimes show the head only (no body) floating low in the frame on a plain set.

## Words (instead of a caption bar)
- 1-3 words at a time, timed from `hyperframes transcribe` word timings, scattered AROUND the
  speaker (above the head, beside the shoulders, by the knees). Never a bottom caption band.
- Font: a soft high-contrast serif, Young Serif or Fraunces (SOFT 100, WONK 1, weight 600-700),
  colour deep plum #3B1F2B, with a thick pale-yellow #FFE47A outline/glow (layered
  text-shadow or paint-order stroke around 6-10 px at 1080 wide).
- Each word pops in: scale 0.6 -> 1.08 -> 1 over about 8 frames with a slight random tilt (+-3 deg).
  Earlier words of the phrase stay until the phrase ends, then the whole group cuts away.
- Hero numbers are huge (25-35% of the width), and count or roll up (90 ... 3416 ... 1000).

## Sets (change every sentence)
- Flat pastel walls with a printed pattern: lavender #A99BC6 with darker star doodles; cream
  #EEEAE0 with a fine dot grid; dusty rose-brown #C4A090 with gold four-point sparkles; cream
  graph paper; pale blue sky with soft photo clouds; lavender with wavy vertical stripes.
- Floors: gingham check (lavender/tan/cream) or black-and-cream octagon tiles.
- Props mix two languages, and that mix IS the style:
  black-ink hand-drawn line art (desk, window with clouds, wall calendar MON-SUN, dresser,
  plant, mug) and real photo cutouts (retro purple TV, elevator doors with brass trim, wall
  sconces, laptop covered in stickers, ornate oval mirror frame). Give photo props a soft drop
  shadow; keep drawn props flat.
- Opening shot: the speaker sitting inside an ornate cream oval mirror frame hung on
  textured paper.

## Stickers and overlays
- Product-designer UI bits: a black "SIGN UP" pill, a big cursor that clicks, a slider, a
  toggle, a vertical tool palette, a pink gradient app window, a pixel-art cat.
- Black-and-white photo collage behind the speaker (torn paper edges, tape), black starbursts.
- Props on the face or body: sunglasses dropped onto the face, a laptop held in the lap.
- Milestone pills ("my first follower", "my first sale $$$") stacked with hand-drawn arrows.
- Small Instagram glyph + @handle watermark at the right edge, low opacity, on every set.

## Motion and transitions
- Hard cuts on the beat between sets; the speaker keeps the same pose across a cut.
- Push into a TV screen, or through elevator doors as they open, to reveal the next set.
- The speaker walks in from the side; slow push-in (1.00 -> 1.06) while they talk.
- Drawn props boil on twos; stickers enter with a small overshoot; the cursor clicks to
  trigger the next beat (`oversized-cursor`).

## Sound
Light upbeat music bed (ukulele / lo-fi pop) ducked under the voice, with pop, click and
whoosh effects on every sticker, word group and transition (`media-use`).

## Before delivering
Extract a frame from every set and check: head enlarged with no halo or collar edge, words
never cover the face, every set has a pattern (never a flat empty colour), watermark present,
no two consecutive sets share a wall colour.
