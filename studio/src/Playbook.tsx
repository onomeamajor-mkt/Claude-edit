import React from "react";
import {
  AbsoluteFill,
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
import { loadFont as loadMono } from "@remotion/google-fonts/IBMPlexMono";

const { fontFamily: HEAD } = loadArchivo("normal", { weights: ["700", "800", "900"], subsets: ["latin"] });
const { fontFamily: MONO } = loadMono("normal", { weights: ["500", "700"], subsets: ["latin"] });

// Brand colours, sampled from the Denvik Travels logo
const NAVY = "#2F426C";
const OCEAN = "#155D8D";
const AMBER = "#E39801";
const SUN = "#FFCC00";
const BRICK = "#9E2314";
const WHITE = "#FFFFFF";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
const inExpo = Easing.bezier(0.7, 0, 0.84, 0);
const inOut = Easing.bezier(0.65, 0, 0.35, 1);

const ease = (f: number, a: number, b: number, from: number, to: number, e = outExpo) =>
  interpolate(f, [a, b], [from, to], { ...clamp, easing: e });

// Simple plane silhouette, pointing right
const Plane: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ transform: "rotate(90deg)" }}>
    <path
      fill={color}
      d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"
    />
  </svg>
);

/* ---------------- Scene 1: trip checklist (0 - 3.7s) ---------------- */
const rows = [
  { label: "FLIGHTS", status: "BOOKED" },
  { label: "HOTEL", status: "BOOKED" },
  { label: "ITINERARY", status: "PLANNED" },
  { label: "VISA INTERVIEW", status: "NOT READY" },
];

const Checklist: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  // zoom-through into the amber "NOT READY" tag
  const zoom = interpolate(f, [80, 104], [1, 90], { ...clamp, easing: inExpo });
  const headerY = ease(f, 0, 18, -40, 0);
  return (
    <AbsoluteFill style={{ background: NAVY }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: "845px 1205px" }}>
        <div
          style={{
            position: "absolute",
            top: 520,
            left: 90,
            right: 90,
            fontFamily: MONO,
            fontWeight: 500,
            fontSize: 30,
            letterSpacing: 6,
            color: SUN,
            transform: `translateY(${headerY}px)`,
            opacity: ease(f, 0, 14, 0, 1),
            display: "flex",
            justifyContent: "space-between",
            borderBottom: `3px dashed ${WHITE}55`,
            paddingBottom: 24,
          }}
        >
          <span>TRIP CHECKLIST</span>
          <span style={{ color: WHITE, opacity: 0.6 }}>EUROPE</span>
        </div>
        {rows.map((r, i) => {
          const start = 6 + i * 9;
          const s = spring({ frame: f - start, fps, config: { damping: 200 }, durationInFrames: 20 });
          const stampIn = f - (start + 10 + (i === 3 ? 12 : 0));
          const stampScale = interpolate(stampIn, [0, 5], [1.6, 1], { ...clamp, easing: Easing.in(Easing.quad) });
          const last = i === 3;
          return (
            <div
              key={r.label}
              style={{
                position: "absolute",
                top: 640 + i * 165,
                left: 90,
                right: 90,
                height: 140,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                transform: `translateY(${(1 - s) * 90}px)`,
                opacity: s,
                borderBottom: `3px dashed ${WHITE}33`,
              }}
            >
              <span style={{ fontFamily: HEAD, fontWeight: 900, fontSize: last ? 70 : 76, color: WHITE, letterSpacing: -1 }}>
                {r.label}
              </span>
              <span
                style={{
                  fontFamily: MONO,
                  fontWeight: 700,
                  fontSize: 34,
                  letterSpacing: 3,
                  padding: "10px 18px",
                  color: last ? NAVY : SUN,
                  background: last ? AMBER : "transparent",
                  border: `4px solid ${last ? AMBER : SUN}`,
                  transform: `scale(${stampScale}) rotate(${last ? -3 : 0}deg)`,
                  opacity: stampIn >= 0 ? 1 : 0,
                }}
              >
                {r.status}
              </span>
            </div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ---------------- Scene 2: the stakes (amber) ---------------- */
const Word: React.FC<{ at: number; children: React.ReactNode; color?: string; size?: number }> = ({
  at,
  children,
  color = NAVY,
  size = 168,
}) => {
  const f = useCurrentFrame();
  const y = ease(f, at, at + 14, 120, 0);
  return (
    <div style={{ overflow: "hidden", lineHeight: 1.02, paddingBottom: 8 }}>
      <div
        style={{
          fontFamily: HEAD,
          fontWeight: 900,
          fontSize: size,
          color,
          letterSpacing: -4,
          transform: `translateY(${y}%)`,
        }}
      >
        {children}
      </div>
    </div>
  );
};

const Stakes: React.FC = () => {
  const f = useCurrentFrame();
  const exit = interpolate(f, [150, 168], [0, -1500], { ...clamp, easing: inExpo });
  const underline = ease(f, 104, 124, 0, 1, inOut);
  return (
    <AbsoluteFill style={{ background: AMBER }}>
      <div style={{ position: "absolute", left: 90, top: 640, transform: `translateY(${exit}px)` }}>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 32, letterSpacing: 6, color: NAVY, marginBottom: 40, opacity: ease(f, 4, 16, 0, 1) }}>
          THE PART NOBODY PREPARES FOR
        </div>
        <Word at={10}>One desk.</Word>
        <Word at={34}>One officer.</Word>
        <Word at={62} size={118}>A few minutes</Word>
        <Word at={78} size={118}>
          to prove{" "}
          <span style={{ position: "relative", display: "inline-block" }}>
            your trip.
            <span
              style={{
                position: "absolute",
                left: 0,
                bottom: 6,
                height: 16,
                width: `${underline * 100}%`,
                background: BRICK,
              }}
            />
          </span>
        </Word>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- Scene 3: questions as passport stamps (white) ---------------- */
const stamps = [
  { q: ["WHAT IS THE PURPOSE", "OF YOUR TRIP?"], color: NAVY, x: 90, y: 330, r: -6 },
  { q: ["WHO IS PAYING", "FOR IT?"], color: BRICK, x: 330, y: 640, r: 4 },
  { q: ["WHY THESE", "DATES?"], color: OCEAN, x: 120, y: 930, r: -3 },
  { q: ["WHAT BRINGS YOU", "BACK HOME?"], color: NAVY, x: 250, y: 1200, r: 5 },
];

const Questions: React.FC = () => {
  const f = useCurrentFrame();
  // wipe up from below (continues Scene 2's upward exit)
  const enter = interpolate(f, [0, 18], [1920, 0], { ...clamp, easing: outExpo });
  const dim = ease(f, 112, 128, 1, 0.12);
  const shake = (at: number) => {
    const t = f - at;
    if (t < 4 || t > 12) return 0;
    return Math.sin(t * 2.6) * (12 - t) * 0.9;
  };
  const shakeAll = stamps.reduce((acc, _, i) => acc + shake(20 + i * 22), 0);
  return (
    <AbsoluteFill style={{ background: WHITE, transform: `translateY(${enter}px)` }}>
      <div
        style={{
          position: "absolute",
          top: 190,
          left: 90,
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 32,
          letterSpacing: 6,
          color: BRICK,
          opacity: dim,
        }}
      >
        THEY WILL ASK
      </div>
      <AbsoluteFill style={{ transform: `translateX(${shakeAll}px)`, opacity: dim }}>
        {stamps.map((s, i) => {
          const at = 20 + i * 22;
          const t = f - at;
          const sc = interpolate(t, [0, 5], [1.7, 1], { ...clamp, easing: Easing.in(Easing.quad) });
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: s.x,
                top: s.y,
                opacity: t >= 0 ? 0.92 : 0,
                transform: `rotate(${s.r}deg) scale(${sc})`,
                border: `7px solid ${s.color}`,
                outline: `3px solid ${s.color}`,
                outlineOffset: 8,
                borderRadius: 18,
                padding: "26px 34px",
                color: s.color,
                fontFamily: MONO,
                fontWeight: 700,
              }}
            >
              <div style={{ fontSize: 26, letterSpacing: 6, marginBottom: 10 }}>QUESTION 0{i + 1}</div>
              {s.q.map((l) => (
                <div key={l} style={{ fontSize: 58, letterSpacing: 1, lineHeight: 1.15 }}>
                  {l}
                </div>
              ))}
            </div>
          );
        })}
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 90, right: 90, top: 760 }}>
        <Word at={116} size={150}>Know them</Word>
        <Word at={128} size={150} color={BRICK}>
          before they ask.
        </Word>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- Scene 4: the playbook reveal (ocean) ---------------- */
const Book: React.FC<{ rot: number }> = ({ rot }) => (
  <div style={{ perspective: 2200 }}>
    <div
      style={{
        width: 660,
        height: 900,
        background: NAVY,
        borderRadius: "10px 28px 28px 10px",
        position: "relative",
        transform: `rotateY(${rot}deg)`,
        boxShadow: `40px 50px 0 ${NAVY}55`,
      }}
    >
      {/* spine */}
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 46, background: "#23335A" }} />
      {/* foil frame */}
      <div style={{ position: "absolute", left: 82, right: 36, top: 36, bottom: 36, border: `3px solid ${SUN}`, borderRadius: 14 }} />
      <div
        style={{
          position: "absolute",
          left: 82,
          right: 36,
          top: 36,
          bottom: 36,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          paddingTop: 80,
          color: SUN,
          textAlign: "center",
        }}
      >
        <div style={{ background: WHITE, borderRadius: 999, width: 190, height: 190, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Img src={staticFile("denvik-mark.png")} style={{ width: 130 }} />
        </div>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 26, letterSpacing: 10, marginTop: 70 }}>THE</div>
        <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 82, letterSpacing: -1, lineHeight: 1, marginTop: 14 }}>SCHENGEN</div>
        <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 44, letterSpacing: 2, marginTop: 10, color: WHITE }}>VISA INTERVIEW</div>
        <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 98, letterSpacing: -2, lineHeight: 1, marginTop: 14 }}>PLAYBOOK</div>
        <div style={{ position: "absolute", bottom: 50, fontFamily: MONO, fontWeight: 500, fontSize: 24, letterSpacing: 8, color: WHITE, opacity: 0.75 }}>
          DENVIK TRAVELS
        </div>
      </div>
    </div>
  </div>
);

const Reveal: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = interpolate(f, [0, 16], [-1080, 0], { ...clamp, easing: outExpo });
  const s = spring({ frame: f - 8, fps, config: { damping: 18, mass: 1.1 } });
  const bookY = interpolate(s, [0, 1], [1300, 0]);
  const rot = interpolate(s, [0, 1], [-55, -14]) + interpolate(f, [30, 180], [0, 8]);
  const drift = interpolate(f, [30, 180], [1, 1.05]);
  // exit: zoom through the book cover
  const zoomOut = interpolate(f, [160, 182], [1, 9], { ...clamp, easing: inExpo });
  // flight path arcing behind the book
  const draw = ease(f, 20, 70, 0, 1, inOut);
  const planeT = draw;
  const px = interpolate(planeT, [0, 1], [-60, 1140]);
  const py = 1500 - Math.sin(planeT * Math.PI) * 1095;
  const ang = Math.atan2(-Math.cos(planeT * Math.PI) * 1095 * Math.PI, 1200) * (180 / Math.PI);
  return (
    <AbsoluteFill style={{ background: OCEAN, transform: `translateX(${enter}px)`, overflow: "hidden" }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <path
          d="M -60 1500 C 330 40, 750 40, 1140 1500"
          fill="none"
          stroke={SUN}
          strokeWidth={6}
          strokeDasharray="18 22"
          strokeDashoffset={0}
          style={{ clipPath: `inset(0 ${(1 - draw) * 100}% 0 0)` }}
        />
      </svg>
      {draw > 0 && draw < 1 && (
        <div style={{ position: "absolute", left: px - 40, top: py - 40, transform: `rotate(${ang}deg)` }}>
          <Plane size={80} color={SUN} />
        </div>
      )}
      <div
        style={{
          position: "absolute",
          top: 170,
          width: "100%",
          textAlign: "center",
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 34,
          letterSpacing: 12,
          color: WHITE,
          opacity: ease(f, 14, 30, 0, 1) * interpolate(f, [150, 162], [1, 0], clamp),
        }}
      >
        INTRODUCING
      </div>
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", transform: `scale(${zoomOut})`, transformOrigin: "540px 1000px" }}>
        <div style={{ transform: `translateY(${bookY + 60}px) scale(${drift})` }}>
          <Book rot={rot} />
        </div>
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          bottom: 210,
          width: "100%",
          textAlign: "center",
          fontFamily: HEAD,
          fontWeight: 800,
          fontSize: 48,
          color: WHITE,
          opacity: ease(f, 60, 76, 0, 1) * interpolate(f, [150, 162], [1, 0], clamp),
          transform: `translateY(${ease(f, 60, 76, 30, 0)}px)`,
        }}
      >
        Walk in prepared. Walk out confident.
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- Scene 5: what's inside (navy) ---------------- */
const inside = ["The questions officers ask", "How to answer clearly", "What to bring on the day"];

const Inside: React.FC = () => {
  const f = useCurrentFrame();
  const exit = interpolate(f, [150, 168], [0, -1500], { ...clamp, easing: inExpo });
  return (
    <AbsoluteFill style={{ background: NAVY }}>
      <div style={{ position: "absolute", left: 90, right: 90, top: 560, transform: `translateY(${exit}px)` }}>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 32, letterSpacing: 8, color: SUN, opacity: ease(f, 4, 16, 0, 1), marginBottom: 60 }}>
          INSIDE THE PLAYBOOK
        </div>
        {inside.map((t, i) => {
          const at = 14 + i * 22;
          const x = ease(f, at, at + 16, -140, 0);
          const o = ease(f, at, at + 10, 0, 1);
          const check = ease(f, at + 10, at + 22, 0, 1, inOut);
          return (
            <div
              key={t}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 40,
                padding: "48px 0",
                borderBottom: `3px dashed ${WHITE}33`,
                transform: `translateX(${x}px)`,
                opacity: o,
              }}
            >
              <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 34, color: AMBER, width: 60 }}>0{i + 1}</div>
              <div style={{ flex: 1, fontFamily: HEAD, fontWeight: 900, fontSize: 76, lineHeight: 1.02, color: WHITE, letterSpacing: -1 }}>{t}</div>
              <svg width={84} height={84} viewBox="0 0 84 84">
                <rect x={4} y={4} width={76} height={76} rx={14} fill="none" stroke={SUN} strokeWidth={6} />
                <path
                  d="M22 44 L37 58 L63 28"
                  fill="none"
                  stroke={SUN}
                  strokeWidth={9}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={70}
                  strokeDashoffset={70 * (1 - check)}
                />
              </svg>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- Scene 6: logo end card (white) ---------------- */
const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = interpolate(f, [0, 18], [1920, 0], { ...clamp, easing: outExpo });
  const logo = spring({ frame: f - 14, fps, config: { damping: 16 } });
  // plane crosses the card on its own dashed line
  const fly = ease(f, 6, 46, 0, 1, inOut);
  return (
    <AbsoluteFill style={{ background: WHITE, transform: `translateY(${enter}px)` }}>
      <svg width={1080} height={200} style={{ position: "absolute", top: 1330 }}>
        <line x1={90} y1={100} x2={90 + fly * 900} y2={100} stroke={AMBER} strokeWidth={5} strokeDasharray="16 18" />
      </svg>
      <div style={{ position: "absolute", top: 1390, left: 90 + fly * 900 - 50 }}>
        <Plane size={100} color={NAVY} />
      </div>
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 330 }}>
        <Img
          src={staticFile("denvik-logo-tight.png")}
          style={{ width: 760, transform: `scale(${interpolate(logo, [0, 1], [0.85, 1])})`, opacity: logo }}
        />
        <div
          style={{
            marginTop: 150,
            textAlign: "center",
            fontFamily: HEAD,
            fontWeight: 900,
            fontSize: 66,
            lineHeight: 1.05,
            color: NAVY,
            letterSpacing: -1,
            opacity: ease(f, 34, 48, 0, 1),
            transform: `translateY(${ease(f, 34, 48, 40, 0)}px)`,
          }}
        >
          The Schengen Visa
          <br />
          Interview Playbook
        </div>
        <div
          style={{
            marginTop: 40,
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: 34,
            letterSpacing: 6,
            padding: "16px 30px",
            background: NAVY,
            color: SUN,
            borderRadius: 8,
            opacity: ease(f, 50, 62, 0, 1),
          }}
        >
          OUT NOW · LINK IN BIO
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Playbook: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: NAVY }}>
      <Sequence name="1 Checklist" from={0} durationInFrames={112}>
        <Checklist />
      </Sequence>
      <Sequence name="2 Stakes" from={102} durationInFrames={172}>
        <Stakes />
      </Sequence>
      <Sequence name="3 Questions" from={256} durationInFrames={180}>
        <Questions />
      </Sequence>
      <Sequence name="4 Reveal" from={418} durationInFrames={184}>
        <Reveal />
      </Sequence>
      <Sequence name="5 Inside" from={596} durationInFrames={170}>
        <Inside />
      </Sequence>
      <Sequence name="6 End card" from={750} durationInFrames={150}>
        <EndCard />
      </Sequence>
    </AbsoluteFill>
  );
};
