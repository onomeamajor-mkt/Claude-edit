---
name: anti-slop-review
description: Final quality gate for any rendered video before it is shown to the person - measures loudness, dead air, frozen or over-busy stretches, safe zones and faces, then checks frames for AI-slop tells, cheap-looking motion and caption errors, fixes what it can and re-checks. Run after every render, in every video style.
---

# Anti-slop review

Run this on every render before presenting it. Fix, re-render, re-run until it passes.
Report only what is left that needs the person's judgement.

## 1. Measure
```
python3 <this skill>/scripts/review.py final.mp4 --out review/
# when the voice and music are separate files, also check the mix:
python3 <this skill>/scripts/review.py final.mp4 --out review/ --voice voice.wav --music music.wav --music-gain 0.1   (gain = the volume each plays at in the edit)
```
It prints FLAG lines and writes `review/sheet.jpg` (one frame per shot, timestamps, faces boxed
green, the area covered by TikTok/Reels/Shorts buttons and caption tinted red) and
`review/report.json`. Every FLAG must be fixed or consciously accepted with a reason.

Targets it checks: 1080x1920 for vertical; integrated loudness -14 LUFS (+-2), true peak <= -1 dBFS;
no mid-video silence over 0.8 s; no frozen picture for 3 s or more; no constant churn;
music 15-20 LU under the voice. Fix loudness with
`ffmpeg -i in.mp4 -af loudnorm=I=-14:TP=-1:LRA=11 -c:v copy out.mp4` (two-pass for precision).

## 2. Look (open sheet.jpg, and full frames from review/shots/ when in doubt)
Fail any frame with:
- Text, captions or key graphics inside the red bands, or covering the face (green box).
- AI-image tells: waxy or plastic skin, warped hands or fingers, melted or garbled text,
  impossible reflections, mismatched eyes, logos that are almost-right.
- Visual cliches: purple-blue glowing gradients, lens flares, generic floating particles, random
  emoji, glassmorphism stacks, stock "business people smiling", generic 3D blobs.
- Inconsistent style: fonts, colours or caption looks that change between scenes for no reason.
- Low craft: stretched or blurry assets, jaggy cutout edges or halos, text kerning gaps, widows
  (one word alone on a caption line), elements touching the frame edge.
- A frame that would not stand on its own as a still: no focal point, or three competing ones.

## 3. Listen
Play through the audio (or transcribe it with `hyperframes transcribe final.mp4`) and check:
- Captions match the words actually spoken: names, numbers and product names spelled right.
- No robotic, flat or mispronounced AI voice. Real voice beats synthetic; if synthetic is
  unavoidable, it must sound natural at normal speed.
- Music fits the mood and never fights the voice; it dips under speech and has a clean ending,
  not a hard cut mid-bar. Sound effects are subtle and land on the visual they belong to.
- No clicks, pops, breaths cut mid-way or room-tone jumps at edit points.

## 4. Pace and motion
Using report.json `shots`, `cuts_per_minute`, `longest_shot` and `motion_per_second`:
- The first 2 seconds hook: something moves or changes immediately, and the hook words are on
  screen by 0.5 s.
- No stretch over ~3-4 s without a new visual idea (cut, zoom, sticker, text) in short-form styles.
- Motion with purpose: animation follows the words and the story (`motion-doctrine`). Flag
  "everything bounces on every word", idle wobble and transitions used only for decoration.
- The ending lands: the CTA is on screen long enough to read (~1.5 s minimum), then a clean out.

## 5. Report
Fix everything you can, re-render and re-run step 1. Then tell the person, briefly:
- PASS, or the remaining issues with timestamps and the frame from review/shots/.
- Measured loudness, duration and resolution.
Never claim a check passed that you did not run.
