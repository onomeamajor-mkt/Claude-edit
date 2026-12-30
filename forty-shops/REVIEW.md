# Forty Shops - delivery note

One idea: when a customer asks AI for a recommendation, a handful of businesses are named and the rest never come up.

## Claims and sources
| On screen | Source |
| --- | --- |
| 6 in 100 (2025) to 45 in 100 (2026) used AI to find a local business | BrightLocal Local Consumer Review Survey 2026, 1,002 US adults |
| Same list twice: under 1% | SparkToro with Gumshoe.ai, 2026 (about 2,961 responses; Gumshoe sells AI tracking) |
| Names that come up most are the ones others talk about | Ahrefs, 75k brands: a correlation, not proof of cause |
| 40 shops, 3 named, "Your shop, named 3x" | Illustration, not data |

## Sound
Voice: Kokoro (synthetic). Music: written for this film, FluidR3 GM samples. Effects: Pixabay, bundled with HyperFrames. Measured, not heard.

## Editing
Words: `compositions/titles.html`, `compositions/captions.html`. The street: `src/world.js`, timing in `src/times.js`,
bundled to `lib/forty-shops.js` with esbuild (three.js); library calls to random and clocks are stubbed after bundling.
