# Progress

## 2026-12-21: Setup done
- Running in a Claude Code cloud session (Linux container), not on the person's own computer.
- Video engine (Remotion) installed in `studio/`. Renders use the pre-installed Chromium
  (set in `studio/remotion.config.ts`).
- Test picture: `output/setup-test.png`; test video: `output/setup-test.mp4`. Both rendered fine.
- Note: the `.claude/skills/motion-kit/` folder from the Motion Kit zip was NOT uploaded, only
  CLAUDE.md, START_HERE.md and inputs/README.md. Working with the built-in Remotion skills instead.

## Next
- Waiting for the person's first video request (a video to recreate, or an idea).

## 2026-12-21: Denvik Travels – Schengen Visa Interview Playbook reel, v1
- 30 s, 1080×1920 (Instagram Reel), 30 fps, silent. Code: `studio/src/Playbook.tsx` (composition `DenvikPlaybook`).
- Logo: `inputs/denvik-logo.png` (cropped copies in `studio/public/`).
- Brand colours from the logo: navy #2F426C, ocean #155D8D, amber #E39801, sunflower #FFCC00, brick #9E2314, white.
- Fonts: Archivo (headlines), IBM Plex Mono (ticket/stamp text).
- Scenes: trip checklist (NOT READY) → amber "One desk. One officer." → question stamps → book reveal → inside list → logo end card.
- Wording was drafted by Claude: waiting for the person to confirm it, especially the "inside the playbook" lines and "Out now · link in bio".
- Output: `output/denvik-playbook-v1.mp4`.

## 2026-12-21: v1 feedback → new concept, v2 "Santa's call"
- Feedback on v1: too cliché, too much text. Wants a story/animation, modern design, voice-over, less text.
- v2 = `output/denvik-santa-call-v2.mp4` (code `studio/src/SantaCall.tsx`, composition `DenvikSantaCall`).
  Phone rings ("Santa Claus · North Pole") → answered, Santa speaks (voice wave) → gift box drops,
  bow pops, lid flies, Playbook rises and opens, pages flip → logo end card "Merry Christmas · Link in bio".
- Voice: free local Kokoro voice `bm_george`, slowed and deepened (files `studio/public/vo/l1-6.wav`).
  Lines approved by the person.
- Music: generated locally with MusicGen-small (`studio/public/music/bed.wav`); SFX from media-use skill (Pixabay licence).
- Santa's face uses a light amber tint (#F6D7A6) for skin; everything else is brand colours.

## 2026-12-21: v2 feedback → v3 "The Nervous Passport" (3D)
- Feedback on v2: still cliché; wants world-class, WHITE background, 3D illustrations, warm voices, entertaining.
- Person chose the "Nervous passport" story and the best FREE voices (no HeyGen).
- v3 = `output/denvik-nervous-passport-v3.mp4` (code `studio/src/Passport3D.tsx`, composition `DenvikNervousPassport`).
  Real 3D (react-three-fiber via @remotion/three) on white: a passport character trembles in a queue,
  "Next!", a gift slides in ("For you, from Denvik"), the Playbook flies out, it reads (pages flip),
  gains confidence, struts to the desk, "Purpose of your trip?", a stamp thumps APPROVED on its forehead,
  confetti, then logo + "Merry Christmas" + Link in bio.
- Voices: narrator Kokoro `af_heart`, officer `am_michael`, warm EQ + light room (files `studio/public/vo3/`).
- IMPORTANT: 3D renders must use concurrency 1 (set in remotion.config.ts) or ~15% of frames come out blank.
  A full 3D render takes ~18 minutes.

## 2026-12-21: v4 "The Pop-up Book" (entirely new concept)
- Ask: "something entirely different… exceptional".
- v4 = `output/denvik-popup-book-v4.mp4` (code `studio/src/PopupBook.tsx`, composition `DenvikPopupBook`).
  The film happens inside the Playbook: closed book on white opens, paper pop-ups rise with soft shadows:
  01 the interview (consulate, traveller, question cards) → 02 walk in ready (walks to the desk, APPROVED card,
  paper confetti) → 03 Europe is waiting (layered winter skyline, paper plane with dotted flight path) →
  book closes on its cover; logo + Merry Christmas + Link in bio.
- Narrator: Kokoro af_heart, warm EQ (studio/public/vo4). Music: new MusicGen music-box/strings bed
  (studio/public/music/book.wav). Paper page/pop sounds synthesized (studio/public/sfx/paper-*.wav).
- Rendered with concurrency 1: 900/900 frames checked, none blank. ~27 min per full render.

## 2026-12-21: v5 – faster pop-up book, no Christmas
- Notes on v4: make it fast; "SCHEGEN" (the voice said "SHEN-jen" because I had spelled it "Shengen" for the
  voice; now spelled "Schengen" → says SHENG-en; on-screen spelling kept as official SCHENGEN, flagged to person);
  make it pleasant; remove Christmas/holiday entirely; end with "Link in bio to download".
- v5 = `output/denvik-popup-book-v5.mp4` (20 s; code `studio/src/PopupBookFast.tsx`, composition `DenvikPopupBookFast`).
  Faster turns, tinted chapter pages (light ocean / light amber / light navy) with 01/02/03 numerals,
  plain pine trees (no stars/lights), new upbeat travel music (`studio/public/music/travel.wav`),
  voice lines in `studio/public/vo5`. No "Christmas"/"holiday" anywhere. 600/600 frames checked.

## 2026-12-21: v6 – the real product: Schengen Visa APPLICATION Playbook (free guide)
- Person shared the real cover (`inputs/playbook-cover.jpg`): "Schegen Visa Application Playbook — A guide to the
  documents and other requirements Nigerian tourists need to prepare for a Schengen visa application. A Denvik Travels Guide."
  Note: their cover spells it "SCHEGEN" (typo; its own subtitle says Schengen). Video keeps "SCHENGEN" — flagged to person.
- v6 = `output/denvik-playbook-guide-v6.mp4` (24 s; `studio/src/PopupBookGuide.tsx`, composition `DenvikPlaybookGuide`).
  Chapter 01 = "The documents" with checklist cards (valid passport, bank statements, travel insurance,
  flight & hotel booking); cover reads VISA APPLICATION; end card explains the free guide + FREE DOWNLOAD · LINK IN BIO.
  Voice (studio/public/vo6): "Every trip to Europe begins with one application. And the right documents make all
  the difference. So walk in ready. Get the Schengen Visa Application Playbook, from Denvik Travels. A free guide to
  every document and requirement Nigerian tourists need. Download it free. Link in bio."

## 2026-12-21: v7 – photoreal stop-motion flat-lay (new style)
- Ask: a different style people would wonder whether it's AI / real.
- v7 = `output/denvik-flatlay-v7.mp4` (23 s; `studio/src/FlatLay.tsx`, composition `DenvikFlatLay`).
  Top-down product shoot on a paper desk, warm window light with soft leaf + window-frame shadows (PCSS),
  objects move "on twos" (12 fps stop-motion), light flicker, film grain + vignette. Documents arrive as the
  narrator names them (passport, bank statements, travel insurance, flight & hotel bookings, photos, sticky note),
  then the real guide (inputs/playbook-cover.jpg as a glossy printed booklet) slides in and the documents tidy
  into a neat stack under it; logo + FREE DOWNLOAD · LINK IN BIO.
- Voice in studio/public/vo7. Gotcha: shadow-only "gobo" plane needs side/shadowSide DoubleSide to cast.

## 2026-12-21: v8 – "Expedia-style" beat-cut motion graphics ad
- Feedback on v7: not world-class; asked whether Expedia would like it. Honest answer given (synthetic voice,
  generated music, nothing filmed, idea expected, cover typo/Big Ben). Then: "create like it's for Expedia".
- v8 = `output/denvik-beat-ad-v8.mp4` (18 s, 2D, ~1 min render; `studio/src/BeatAd.tsx`, comp `DenvikBeatAd`).
  No voice-over (music + bold type). New MusicGen pop track (`studio/public/music/pop.wav`, trimmed 0.38 s so
  beat 0 = frame 0); beats detected with librosa → `studio/src/beats.json`; every cut/pop lands on a beat; the
  zoom-through starts on the drop. Scenes: Dreaming of EUROPE? → city flashes (Paris/Rome/Amsterdam/Barcelona,
  LOS ✈ code) → But first, the visa + SCHENGEN VISA stamp → "Every document. One checklist." app-style checklist
  ticking 5 docs → WALK IN READY with the cover photo inside the letters (cropped from the cover, Big Ben left out)
  → guide reveal with chips (FREE GUIDE / For Nigerian travellers / Every document, explained) → Download free, Link in bio.

## 2026-12-21: v9 – beat ad + voice-over, cleaned up
- v9 = `output/denvik-beat-ad-vo-v9.mp4` (19.5 s; `studio/src/BeatAdVO.tsx`, comp `DenvikBeatAdVO`; v8 file untouched).
  Voice (studio/public/vo8, Kokoro af_heart, compressed/EQ'd): "Dreaming of Europe?" / Paris. Rome. Amsterdam.
  Barcelona. (one per city beat) / "But first… the visa." / "Every document, on one simple checklist." /
  "So you walk in ready." / "Get the Schengen Visa Application Playbook. Free, for Nigerian travellers." /
  "Download it free. Link in bio." Music ducks ~8 dB under the voice (pop195.wav, 19.5 s).
  Cleanups: plane flies along dotted LOS→code route each city beat; pixelated zoom replaced by yellow-led circle
  wipe on the drop; end card slides up; Instagram safe zones respected; credit line on end card. ~1 min render.
