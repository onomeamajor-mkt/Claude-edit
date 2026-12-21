import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont as loadArchivo } from "@remotion/google-fonts/Archivo";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadMono } from "@remotion/google-fonts/IBMPlexMono";
import beatsJson from "./beats.json";

const { fontFamily: DISPLAY } = loadArchivo("normal", { weights: ["800", "900"], subsets: ["latin"] });
const { fontFamily: UI } = loadInter("normal", { weights: ["500", "600", "700", "800"], subsets: ["latin"] });
const { fontFamily: MONO } = loadMono("normal", { weights: ["500", "700"], subsets: ["latin"] });

const NAVY = "#2F426C";
const NAVY_DEEP = "#22325A";
const OCEAN = "#155D8D";
const SUN = "#FFCC00";
const BRICK = "#9E2314";
const WHITE = "#FFFFFF";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
const inExpo = Easing.bezier(0.7, 0, 0.84, 0);
const e = (f: number, a: number, b: number, from: number, to: number, ez = outExpo) =>
  interpolate(f, [a, b], [from, to], { ...clamp, easing: ez });

export const BEAT_AD_VO_DURATION = 585;
// beat frames (from the music's beat analysis); B(i) = frame of beat i
const BEATS: number[] = beatsJson.beats;
const B = (i: number) => BEATS[Math.min(i, BEATS.length - 1)] ?? i * 15;

/* ---------------- 1. Dreaming of EUROPE? ---------------- */
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const word = "EUROPE?";
  const hl = e(f, B(2), B(2) + 10, 0, 1);
  const push = interpolate(f, [B(0), B(4)], [1, 1.06], clamp);
  return (
    <AbsoluteFill style={{ background: WHITE, justifyContent: "center", alignItems: "center" }}>
      <div style={{ transform: `scale(${push})`, textAlign: "center" }}>
        <div
          style={{
            fontFamily: UI,
            fontWeight: 700,
            fontSize: 62,
            color: NAVY,
            opacity: e(f, B(0), B(0) + 8, 0, 1),
            transform: `translateY(${e(f, B(0), B(0) + 10, 30, 0)}px)`,
          }}
        >
          Dreaming of
        </div>
        <div style={{ position: "relative", display: "inline-block", marginTop: 6 }}>
          <div
            style={{
              position: "absolute",
              left: -20,
              right: -20,
              bottom: 34,
              height: 70,
              background: SUN,
              transform: `scaleX(${hl})`,
              transformOrigin: "left center",
            }}
          />
          <div style={{ position: "relative", display: "flex" }}>
            {word.split("").map((ch, i) => {
              const at = B(1) + i * 1.5;
              return (
                <div key={i} style={{ overflow: "hidden", paddingBottom: 10 }}>
                  <div
                    style={{
                      fontFamily: DISPLAY,
                      fontWeight: 900,
                      fontSize: 184,
                      lineHeight: 1,
                      letterSpacing: -5,
                      color: NAVY,
                      transform: `translateY(${e(f, at, at + 10, 105, 0)}%)`,
                    }}
                  >
                    {ch}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- 2. cities, one per beat ---------------- */
const CITIES = [
  { name: "PARIS", code: "CDG", bg: NAVY, fg: SUN },
  { name: "ROME", code: "FCO", bg: SUN, fg: NAVY },
  { name: "AMSTERDAM", code: "AMS", bg: OCEAN, fg: WHITE },
  { name: "BARCELONA", code: "BCN", bg: BRICK, fg: WHITE },
];
const Cities: React.FC = () => {
  const f = useCurrentFrame();
  let i = 0;
  while (i < CITIES.length - 1 && f >= B(5 + i)) i++;
  const c = CITIES[i];
  const at = B(4 + i);
  const s = e(f, at, at + 12, 1.18, 1);
  const size = c.name.length > 8 ? 134 : c.name.length > 6 ? 148 : 250;
  return (
    <AbsoluteFill style={{ background: c.bg, justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", top: 600, left: 140, right: 140, display: "flex", alignItems: "center", gap: 24, color: c.fg }}>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 40, letterSpacing: 6 }}>LOS</div>
        <div style={{ flex: 1, position: "relative", height: 40 }}>
          <div style={{ position: "absolute", top: 19, left: 0, right: 0, borderTop: `4px dashed ${c.fg}`, opacity: 0.45 }} />
          <div
            style={{
              position: "absolute",
              top: -6,
              left: `${e(f, at, at + 14, 0, 100, Easing.bezier(0.4, 0, 0.2, 1))}%`,
              transform: "translateX(-50%)",
              fontSize: 44,
              lineHeight: 1,
            }}
          >
            <svg width={50} height={50} viewBox="0 0 24 24" style={{ transform: "rotate(90deg)" }}>
              <path fill={c.fg} d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
            </svg>
          </div>
        </div>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 40, letterSpacing: 6 }}>{c.code}</div>
      </div>
      <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: size, letterSpacing: -5, color: c.fg, transform: `scale(${s})` }}>{c.name}</div>
    </AbsoluteFill>
  );
};

/* ---------------- 3. But first, the visa. ---------------- */
const Visa: React.FC = () => {
  const f = useCurrentFrame();
  const stampT = f - B(9);
  const sc = interpolate(stampT, [0, 4], [2.2, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const shake = stampT >= 4 && stampT < 12 ? Math.sin(stampT * 3) * (12 - stampT) * 1.5 : 0;
  return (
    <AbsoluteFill style={{ background: WHITE, justifyContent: "center", alignItems: "center", transform: `translate(${shake}px, ${shake * 0.4}px)` }}>
      <div style={{ textAlign: "center", marginTop: -120 }}>
        <div style={{ fontFamily: UI, fontWeight: 700, fontSize: 62, color: NAVY, opacity: e(f, B(8), B(8) + 6, 0, 1) }}>But first,</div>
        <div
          style={{
            fontFamily: DISPLAY,
            fontWeight: 900,
            fontSize: 200,
            letterSpacing: -6,
            lineHeight: 1,
            color: NAVY,
            transform: `translateY(${e(f, B(8) + 2, B(8) + 12, 60, 0)}px)`,
            opacity: e(f, B(8) + 2, B(8) + 8, 0, 1),
          }}
        >
          the visa.
        </div>
      </div>
      {stampT >= 0 && (
        <div
          style={{
            position: "absolute",
            top: 1120,
            transform: `rotate(-8deg) scale(${sc})`,
            border: `12px solid ${BRICK}`,
            outline: `4px solid ${BRICK}`,
            outlineOffset: 10,
            borderRadius: 26,
            padding: "22px 44px",
            color: BRICK,
            fontFamily: DISPLAY,
            fontWeight: 900,
            fontSize: 86,
            letterSpacing: 2,
            opacity: 0.92,
          }}
        >
          SCHENGEN VISA
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ---------------- 4. the checklist ---------------- */
const DOCS = ["International passport", "Bank statements", "Travel insurance", "Flight reservation", "Hotel booking"];
const Checklist: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inS = spring({ frame: f - B(10), fps, config: { damping: 16, mass: 0.8 } });
  const out = e(f, B(18) - 6, B(18), 0, -2000, inExpo);
  const done = DOCS.filter((_, i) => f >= B(11 + i)).length;
  const prog = e(f, B(11), B(15) + 8, 0, 1, Easing.bezier(0.5, 0, 0.3, 1));
  const ready = spring({ frame: f - B(16), fps, config: { damping: 10 } });
  return (
    <AbsoluteFill style={{ background: NAVY, justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          position: "absolute",
          top: 230,
          fontFamily: DISPLAY,
          fontWeight: 900,
          fontSize: 92,
          letterSpacing: -3,
          color: WHITE,
          textAlign: "center",
          lineHeight: 1.02,
          opacity: e(f, B(10), B(10) + 8, 0, 1),
          transform: `translateY(${e(f, B(10), B(10) + 12, 40, 0) + out * 0.5}px)`,
        }}
      >
        Every document.
        <br />
        <span style={{ color: SUN }}>One checklist.</span>
      </div>
      <div
        style={{
          width: 900,
          marginTop: 160,
          background: WHITE,
          borderRadius: 44,
          padding: "56px 56px 48px",
          boxShadow: `0 50px 120px ${NAVY_DEEP}`,
          transform: `translateY(${(1 - inS) * 1400 + out}px) scale(${1 + (ready > 0 ? Math.sin(Math.min(1, ready) * Math.PI) * 0.03 : 0)})`,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontFamily: UI, fontWeight: 800, fontSize: 52, color: NAVY, letterSpacing: -1 }}>Document checklist</div>
            <div style={{ fontFamily: UI, fontWeight: 500, fontSize: 30, color: "#7C879C", marginTop: 6 }}>Schengen tourist visa · Nigeria</div>
          </div>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 34, color: NAVY, background: "#EEF1F6", borderRadius: 14, padding: "10px 16px" }}>
            {done}/{DOCS.length}
          </div>
        </div>
        <div style={{ height: 14, background: "#EEF1F6", borderRadius: 7, marginTop: 34, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${prog * 100}%`, background: SUN, borderRadius: 7 }} />
        </div>
        <div style={{ marginTop: 22 }}>
          {DOCS.map((d, i) => {
            const at = B(11 + i);
            const t = spring({ frame: f - at, fps, config: { damping: 12, mass: 0.6 } });
            const on = f >= at;
            return (
              <div key={d} style={{ display: "flex", alignItems: "center", gap: 28, padding: "26px 0", borderBottom: i < DOCS.length - 1 ? "2px solid #EEF1F6" : "none" }}>
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 32,
                    border: `4px solid ${on ? SUN : "#D5DAE3"}`,
                    background: on ? SUN : WHITE,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transform: `scale(${on ? 0.8 + 0.2 * Math.min(1.2, t) : 1})`,
                  }}
                >
                  <svg width={36} height={36} viewBox="0 0 36 36">
                    <path
                      d="M8 19 L15 26 L29 10"
                      fill="none"
                      stroke={NAVY}
                      strokeWidth={5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={34}
                      strokeDashoffset={34 * (1 - Math.min(1, t))}
                      opacity={on ? 1 : 0}
                    />
                  </svg>
                </div>
                <div style={{ fontFamily: UI, fontWeight: on ? 700 : 600, fontSize: 44, color: on ? NAVY : "#A7B0C0", letterSpacing: -0.5 }}>{d}</div>
              </div>
            );
          })}
        </div>
      </div>
      {f >= B(16) && (
        <div
          style={{
            position: "absolute",
            bottom: 430,
            fontFamily: UI,
            fontWeight: 800,
            fontSize: 46,
            color: NAVY,
            background: SUN,
            borderRadius: 40,
            padding: "16px 34px",
            transform: `scale(${Math.min(1.1, ready)}) translateY(${out * 0.3}px)`,
          }}
        >
          All set. ✓
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ---------------- 5. WALK IN READY. (photo inside the type, then zoom through) ---------------- */
const WalkIn: React.FC = () => {
  const f = useCurrentFrame();
  const zoom = interpolate(f, [B(18), B(23)], [0.96, 1.12], clamp);
  const pan = interpolate(f, [B(18), B(23)], [-60, 60], clamp);
  const line = (txt: string, at: number) => (
    <div style={{ overflow: "hidden" }}>
      <div
        style={{
          fontFamily: DISPLAY,
          fontWeight: 900,
          fontSize: 214,
          lineHeight: 0.95,
          letterSpacing: -8,
          backgroundImage: `url(${staticFile("hero-photo.jpg")})`,
          backgroundSize: "1400px auto",
          backgroundPosition: `${pan - 200}px ${at === B(18) ? -150 : -500}px`,
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
          transform: `translateY(${e(f, at, at + 12, 105, 0)}%)`,
        }}
      >
        {txt}
      </div>
    </div>
  );
  return (
    <AbsoluteFill style={{ background: NAVY, justifyContent: "center", alignItems: "center", overflow: "hidden" }}>
      <div style={{ transform: `scale(${zoom})`, transformOrigin: "46% 30%", textAlign: "center" }}>
        {line("WALK IN", B(18))}
        {line("READY.", B(19))}
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 600,
          fontFamily: UI,
          fontWeight: 700,
          fontSize: 46,
          color: SUN,
          opacity: e(f, B(19) + 6, B(19) + 14, 0, 1),
        }}
      >
        Know exactly what to bring.
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- 6. the free guide ---------------- */
const Chip: React.FC<{ at: number; bg: string; fg: string; x: number; y: number; r: number; children: React.ReactNode }> = ({ at, bg, fg, x, y, r, children }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - at, fps, config: { damping: 11, mass: 0.6 } });
  if (f < at) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `rotate(${r}deg) scale(${s})`,
        background: bg,
        color: fg,
        fontFamily: UI,
        fontWeight: 800,
        fontSize: 42,
        padding: "16px 30px",
        borderRadius: 40,
        boxShadow: "0 16px 40px rgba(20,30,60,0.35)",
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </div>
  );
};
const Guide: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inS = spring({ frame: f - B(23), fps, config: { damping: 15, mass: 0.9 } });
  const float = Math.sin((f - B(23)) * 0.06) * 10;
  const rot = interpolate(inS, [0, 1], [18, -4]);
  return (
    <AbsoluteFill style={{ background: NAVY, alignItems: "center" }}>
      <div style={{ marginTop: 250, textAlign: "center", opacity: e(f, B(23), B(23) + 8, 0, 1) }}>
        <div style={{ fontFamily: UI, fontWeight: 700, fontSize: 40, color: SUN, letterSpacing: 1 }}>Introducing</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 82, color: WHITE, lineHeight: 1.02, letterSpacing: -2, marginTop: 10 }}>
          The Schengen Visa
          <br />
          Application Playbook
        </div>
      </div>
      <div style={{ marginTop: 80, transform: `translateY(${(1 - inS) * 900 + float}px) rotate(${rot}deg) scale(${interpolate(inS, [0, 1], [0.8, 1])})` }}>
        <Img src={staticFile("playbook-cover.jpg")} style={{ width: 700, height: 700, borderRadius: 18, boxShadow: `0 60px 120px ${NAVY_DEEP}, 0 0 0 10px rgba(255,255,255,0.08)` }} />
      </div>
      <Chip at={B(25)} bg={SUN} fg={NAVY} x={90} y={930} r={-6}>
        FREE GUIDE
      </Chip>
      <Chip at={B(26)} bg={WHITE} fg={NAVY} x={400} y={1390} r={4}>
        For Nigerian travellers
      </Chip>
      <Chip at={B(27)} bg={OCEAN} fg={WHITE} x={110} y={1510} r={-3}>
        Every document, explained
      </Chip>
    </AbsoluteFill>
  );
};

/* ---------------- 7. end card ---------------- */
const End: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logo = spring({ frame: f - B(32), fps, config: { damping: 15 } });
  const btn = spring({ frame: f - B(33), fps, config: { damping: 12 } });
  // the arrow taps on every beat
  let k = 33;
  while (k < BEATS.length - 1 && f >= B(k + 1)) k++;
  const tap = f >= B(33) ? Math.exp(-(f - B(k)) / 4) : 0;
  return (
    <AbsoluteFill style={{ background: WHITE, alignItems: "center", justifyContent: "center" }}>
      <Img src={staticFile("denvik-logo-tight.png")} style={{ width: 520, opacity: logo, transform: `scale(${interpolate(logo, [0, 1], [0.85, 1])})` }} />
      <div
        style={{
          marginTop: 80,
          fontFamily: DISPLAY,
          fontWeight: 900,
          fontSize: 120,
          letterSpacing: -4,
          color: NAVY,
          opacity: e(f, B(32) + 4, B(32) + 12, 0, 1),
          transform: `translateY(${e(f, B(32) + 4, B(32) + 14, 40, 0)}px)`,
        }}
      >
        Download free
      </div>
      <div
        style={{
          marginTop: 40,
          display: "flex",
          alignItems: "center",
          gap: 22,
          background: NAVY,
          color: SUN,
          fontFamily: UI,
          fontWeight: 800,
          fontSize: 52,
          padding: "26px 52px",
          borderRadius: 60,
          transform: `scale(${btn * (1 + tap * 0.04)})`,
        }}
      >
        Link in bio
        <span style={{ display: "inline-block", transform: `translateY(${-tap * 14}px)` }}>↑</span>
      </div>
      <div style={{ marginTop: 46, fontFamily: UI, fontWeight: 600, fontSize: 30, color: "#7C879C", opacity: e(f, B(34), B(34) + 10, 0, 1) }}>
        The Schengen Visa Application Playbook · A Denvik Travels Guide
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- master ---------------- */
const Sfx: React.FC<{ at: number; src: string; volume?: number }> = ({ at, src, volume = 1 }) => (
  <Sequence from={Math.round(at)} layout="none">
    <Audio src={staticFile(src)} volume={volume} />
  </Sequence>
);

const VO: [string, number, number][] = [
  // file, start frame, length in frames
  ["hook", 8, 29],
  ["c1", B(4), 15],
  ["c2", B(5), 13],
  ["c3", B(6), 18],
  ["c4", B(7), 21],
  ["visa", B(8) + 4, 38],
  ["list", B(11) - 12, 73],
  ["ready", B(18), 34],
  ["guide", B(23), 136],
  ["end", B(32) + 6, 60],
];
const duck = (fr: number) => {
  let d = 0;
  for (const [, at, len] of VO) d = Math.max(d, interpolate(fr, [at - 6, at, at + len, at + len + 8], [0, 1, 1, 0], clamp));
  return d;
};

const Wipe: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => {
  const f = useCurrentFrame();
  const ez = Easing.bezier(0.5, 0, 0.2, 1);
  const r1 = e(f, at, at + 12, 0, 150, ez);
  const r2 = e(f, at + 4, at + 16, 0, 150, ez);
  return (
    <>
      <AbsoluteFill style={{ background: SUN, clipPath: `circle(${r1}% at 50% 42%)` }} />
      <AbsoluteFill style={{ clipPath: `circle(${r2}% at 50% 42%)` }}>{children}</AbsoluteFill>
    </>
  );
};
const SlideUp: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => {
  const f = useCurrentFrame();
  const y = e(f, at, at + 12, 100, 0, Easing.bezier(0.5, 0, 0.2, 1));
  return <AbsoluteFill style={{ transform: `translateY(${y}%)` }}>{children}</AbsoluteFill>;
};

export const BeatAdVO: React.FC<{ music?: string | null }> = ({ music }) => {
  const f = useCurrentFrame();
  const W0 = B(23) - 10; // circle wipe into the guide starts just before the beat
  const E0 = B(32) - 10; // end card slides up
  return (
    <AbsoluteFill style={{ background: WHITE }}>
      {f < B(4) && <Hook />}
      {f >= B(4) && f < B(8) && <Cities />}
      {f >= B(8) && f < B(10) && <Visa />}
      {f >= B(10) && f < B(18) && <Checklist />}
      {f >= B(18) && f < W0 + 16 && <WalkIn />}
      {f >= W0 && f < E0 + 12 && (
        <Wipe at={W0}>
          <Guide />
        </Wipe>
      )}
      {f >= E0 && (
        <SlideUp at={E0}>
          <End />
        </SlideUp>
      )}

      {music ? <Audio src={staticFile(music)} volume={(fr) => interpolate(fr, [0, 4, 550, 585], [0, 0.95, 0.95, 0], clamp) * (1 - 0.6 * duck(fr))} /> : null}
      {VO.map(([k, at]) => (
        <Sfx key={k} at={at} src={`vo8/${k}.wav`} volume={1} />
      ))}
      <Sfx at={B(9)} src="sfx/impact-bass-1.mp3" volume={0.55} />
      {DOCS.map((_, i) => (
        <Sfx key={i} at={B(11 + i)} src="sfx/click-soft.mp3" volume={0.4} />
      ))}
      <Sfx at={B(16)} src="sfx/chime.mp3" volume={0.3} />
      <Sfx at={W0 - 4} src="sfx/whoosh.mp3" volume={0.3} />
      <Sfx at={E0 - 2} src="sfx/whoosh-short.mp3" volume={0.3} />
      {[25, 26, 27].map((b) => (
        <Sfx key={b} at={B(b)} src="sfx/pop.mp3" volume={0.3} />
      ))}
    </AbsoluteFill>
  );
};
