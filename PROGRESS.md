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
