---
name: short-form-script
description: Write the script for a short vertical video (TikTok, Reels, Shorts, promo, vlog intro) before any editing - interview the person for real specifics, offer hooks, build beats, strip filler and AI-sounding phrases, fit the length. Use whenever a video is requested without a finished script, or to tighten a rough script or voice notes.
---

# Short-form script

The script decides whether a video is worth watching. Slop starts with a script that has nothing
specific to say. Never invent facts, numbers, stories, results or quotes about the person.

## 1. Interview first (3-5 questions, one message)
Ask only for what is missing. Aim for raw material that only this person has:
- The one thing the viewer should remember or do.
- A real number (days, followers, hours saved, price, result) or a concrete moment ("the day I...").
- Their honest opinion, frustration or surprise about the topic.
- Who it is for, and the call to action (follow, comment a keyword, link, sign up).
- Which style and length (default 20-45 s).
If they already gave notes or a voice memo transcript, mine that first and ask only for gaps.

## 2. Hook (first 2 seconds)
Write 3 options and recommend one. Each must be specific and spoken in their voice:
- Stakes or challenge: "I'm giving myself 90 days to hit 1,000 followers."
- Surprising result: "This took me 4 clicks instead of 4 hours."
- Confession or opinion: "I low-key hate posting online. So I'm doing it every day."
- Show the payoff first, then rewind.
Banned openers: "Have you ever wondered", "In today's...", "Let's talk about", "Hey guys, welcome back",
"Did you know", anything that delays the point.

## 3. Beats
- One idea per beat, one or two short sentences (under ~15 words each).
- Every beat earns its place: new information, a turn, proof or payoff. Cut the rest.
- Mark the on-screen moment for each beat: [BIG TEXT: 90 DAYS], [SHOW: screen recording],
  [STICKER: my first sale $$$]. This drives the edit.
- Order: hook -> context (who/what, 1 beat) -> steps or story -> proof/payoff -> one CTA.

## 4. Plain, human language
Write how the person talks: contractions, short words, their own phrases from the interview.
Remove or rewrite: game-changer, unlock, elevate, seamless(ly), leverage, dive in, delve,
revolutionize, cutting-edge, in today's fast-paced world, it's not just X it's Y, take it to the
next level, the best part?, here's the thing, buckle up, let that sink in, journey, harness,
supercharge, effortless(ly), robust, landscape, empower, "Imagine a world".
No rhetorical triplets ("faster, smarter, better"), no stacked adjectives, no emoji in the script.

## 5. Fit the length
Pace: talking-head promo ~190 words/min; scrapbook vlog ~170; calm explainer ~150.
Run the checker and fix every flag:
`python3 <this skill>/scripts/check_script.py script.txt --wpm 190 --max-seconds 45`
It reports word count, estimated duration, banned phrases, long sentences and a missing CTA.

## 6. Deliver
Give the person:
1. The recommended hook plus the two alternatives.
2. The final script as they will read it aloud, one beat per line, **bold** on words to stress,
   with the [on-screen] notes in brackets.
3. Estimated duration and word count.
4. Filming notes for the chosen style (takes needed, framing).
Wait for their OK or edits before building the video.
