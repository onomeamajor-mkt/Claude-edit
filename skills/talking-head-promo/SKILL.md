---
name: talking-head-promo
description: Vertical TikTok/Reels talking-head promo recipe: word captions, big text behind the head, zooms, blurred-bg UI cards, split screens, collage frames, comment CTA.
---
# Talking-head promo (vertical 1080x1920, 30 fps, ~190 words/min)
Preinstalled: video-use, HyperFrames CLI, Parakeet captions, background-removal model, yt-dlp. Fonts in /usr/local/share/fonts/video:
Bebas Neue/Anton/Oswald for headlines, Inter for captions; copy into assets/fonts. In cloud sessions run the HyperFrames launcher with NODE_USE_ENV_PROXY=1.
Script first with `short-form-script` (unless one is given); finish with `anti-slop-review`. Visual refs: `pinterest-references`.
Structure: 2 s hook, demo steps, payoff, "comment <KEYWORD> and I'll send you the link" CTA. Ask for one steady vertical take + screen recordings.
- Tight cuts on word boundaries, no pauses or filler (video-use).
- White word-by-word bold Inter captions, lower-centre (`hyperframes transcribe` word timings).
- Giant condensed headline BEHIND the head: `hyperframes remove-background` speaker cutout over Bebas/Anton text.
- Punch-in zooms on emphasis words; background blur (`hyperframes media-treatment`) with UI cards floating in front.
- Split screen (UI top, speaker below); paper-cutout collage frame (registry blocks); bold black title card; light music bed (media-use).
Polish: load motion-doctrine first, then cut-the-curve (zooms, seams), captions-overlay, seam-craft, oversized-cursor for UI demos; check frames before delivering.
