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
import { loadFont as loadMono } from "@remotion/google-fonts/IBMPlexMono";
import env from "./vo-env.json";

const { fontFamily: HEAD } = loadArchivo("normal", { weights: ["500", "700", "800", "900"], subsets: ["latin"] });
const { fontFamily: MONO } = loadMono("normal", { weights: ["500", "700"], subsets: ["latin"] });

// Brand colours (from the Denvik Travels logo) + shades of them
const NAVY = "#2F426C";
const NAVY_DEEP = "#1F2D4D";
const OCEAN = "#155D8D";
const AMBER = "#E39801";
const SUN = "#FFCC00";
const BRICK = "#9E2314";
const WHITE = "#FFFFFF";
const SKIN = "#F6D7A6"; // light tint of the amber, for Santa's face

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
const inExpo = Easing.bezier(0.7, 0, 0.84, 0);
const inOut = Easing.bezier(0.65, 0, 0.35, 1);
const ease = (f: number, a: number, b: number, from: number, to: number, e = outExpo) =>
  interpolate(f, [a, b], [from, to], { ...clamp, easing: e });

// ---- Timing (frames at 30 fps) ----
export const VO = { l1: 120, l2: 190, l3: 362, l4: 497, l5: 640, l6: 782 };
const T = {
  answer: 104, // slide-to-answer completes
  phoneOut: 432,
  boxLand: 458,
  bowPop: 476,
  lidOff: 492,
  bookUp: 506,
  bookOpen: 590,
  flip1: 648,
  flip2: 686,
  toEnd: 724,
};

/* ------------ Santa avatar: flat, geometric, brand colours ------------ */
const SantaIcon: React.FC<{ size: number; talk?: number }> = ({ size, talk = 0 }) => (
  <svg width={size} height={size} viewBox="0 0 200 200">
    <defs>
      <clipPath id="c">
        <circle cx={100} cy={100} r={100} />
      </clipPath>
    </defs>
    <g clipPath="url(#c)">
      <rect width={200} height={200} fill={SUN} />
      {/* coat */}
      <path d="M20 200 C 30 160, 170 160, 180 200 Z" fill={BRICK} />
      {/* face */}
      <ellipse cx={100} cy={104} rx={40} ry={42} fill={SKIN} />
      {/* beard */}
      <path
        d="M52 104 C 52 168, 80 188, 100 188 C 120 188, 148 168, 148 104 C 136 122, 120 128, 100 128 C 80 128, 64 122, 52 104 Z"
        fill={WHITE}
      />
      {/* mouth (opens with the voice) */}
      <ellipse cx={100} cy={136} rx={10} ry={2 + talk * 7} fill={BRICK} />
      {/* moustache */}
      <path d="M100 124 C 88 112, 70 118, 66 130 C 80 128, 92 128, 100 124 C 108 128, 120 128, 134 130 C 130 118, 112 112, 100 124 Z" fill={WHITE} />
      {/* eyes */}
      <circle cx={84} cy={98} r={4.5} fill={NAVY} />
      <circle cx={116} cy={98} r={4.5} fill={NAVY} />
      {/* hat */}
      <path d="M54 80 C 62 34, 128 22, 160 58 L 150 66 C 132 50, 110 52, 146 80 Z" fill={BRICK} />
      <rect x={48} y={72} width={104} height={20} rx={10} fill={WHITE} />
      <circle cx={158} cy={62} r={12} fill={WHITE} />
    </g>
  </svg>
);

const PhoneGlyph: React.FC<{ size: number; color: string; rot?: number }> = ({ size, color, rot = 0 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ transform: `rotate(${rot}deg)` }}>
    <path
      fill={color}
      d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"
    />
  </svg>
);

const voiceLevel = (f: number) => {
  for (const k of ["l1", "l2", "l3"] as const) {
    const i = f - VO[k];
    const arr = (env as Record<string, number[]>)[k];
    if (i >= 0 && i < arr.length) return arr[i];
  }
  return 0;
};

/* ------------------------- Scene 1: the call ------------------------- */
const PhoneScene: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inS = spring({ frame: f, fps, config: { damping: 16, mass: 0.9 } });
  const ringing = (f >= 8 && f < 58) || (f >= 60 && f < 100);
  const buzz = ringing ? Math.sin(f * 2.9) * 1.6 : 0;
  const push = interpolate(f, [T.answer, 400], [1, 1.1], { ...clamp, easing: inOut });
  const out = interpolate(f, [T.phoneOut, T.phoneOut + 14], [0, 2300], { ...clamp, easing: inExpo });
  const connected = f >= T.answer + 4;
  const callT = ease(f, T.answer, T.answer + 18, 0, 1);
  const knob = ease(f, 84, T.answer, 0, 1, inOut);
  const secs = Math.max(0, Math.floor((f - T.answer) / 30));
  const lvl = voiceLevel(f);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      {/* soft floor shadow */}
      <div
        style={{
          position: "absolute",
          width: 620,
          height: 70,
          top: 1690,
          borderRadius: "50%",
          background: NAVY_DEEP,
          opacity: 0.55 * inS * (1 - out / 2300),
          filter: "blur(18px)",
        }}
      />
      <div
        style={{
          width: 660,
          height: 1340,
          borderRadius: 96,
          background: NAVY_DEEP,
          padding: 18,
          transform: `translateY(${(1 - inS) * 1600 + out}px) rotate(${buzz + (1 - inS) * 8}deg) scale(${push})`,
          boxShadow: `0 60px 120px ${NAVY_DEEP}`,
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: 80,
            overflow: "hidden",
            position: "relative",
            background: `linear-gradient(180deg, ${OCEAN} 0%, ${NAVY} 100%)`,
          }}
        >
          {/* dynamic island */}
          <div style={{ position: "absolute", top: 26, left: "50%", marginLeft: -90, width: 180, height: 52, borderRadius: 30, background: NAVY_DEEP }} />
          {/* status line */}
          <div style={{ position: "absolute", top: 120, width: "100%", textAlign: "center", fontFamily: MONO, fontWeight: 500, fontSize: 28, letterSpacing: 4, color: WHITE, opacity: 0.7 }}>
            {connected ? `00:${String(secs).padStart(2, "0")}` : "INCOMING CALL"}
          </div>
          {/* avatar + rings */}
          <div style={{ position: "absolute", top: interpolate(callT, [0, 1], [260, 230]), left: 0, right: 0, display: "flex", justifyContent: "center" }}>
            <div style={{ position: "relative", width: 300, height: 300 }}>
              {!connected &&
                [0, 1, 2].map((k) => {
                  const p = ((f + k * 14) % 42) / 42;
                  return (
                    <div
                      key={k}
                      style={{
                        position: "absolute",
                        inset: 0,
                        borderRadius: "50%",
                        border: `4px solid ${SUN}`,
                        transform: `scale(${1 + p * 0.55})`,
                        opacity: (1 - p) * 0.7,
                      }}
                    />
                  );
                })}
              {connected && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    borderRadius: "50%",
                    border: `6px solid ${SUN}`,
                    transform: `scale(${1.06 + lvl * 0.14})`,
                    opacity: 0.25 + lvl * 0.6,
                  }}
                />
              )}
              <SantaIcon size={300} talk={lvl} />
            </div>
          </div>
          <div style={{ position: "absolute", top: 600, width: "100%", textAlign: "center" }}>
            <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 78, color: WHITE, letterSpacing: -1 }}>Santa Claus</div>
            <div style={{ fontFamily: MONO, fontWeight: 500, fontSize: 28, letterSpacing: 4, color: SUN, marginTop: 10 }}>NORTH POLE</div>
          </div>

          {/* voice wave, once connected */}
          <div
            style={{
              position: "absolute",
              top: 860,
              left: 70,
              right: 70,
              height: 160,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              opacity: callT,
            }}
          >
            {new Array(25).fill(0).map((_, i) => {
              const shape = Math.sin((i / 24) * Math.PI);
              const wob = 0.55 + 0.45 * Math.sin(f * 0.9 + i * 1.7);
              const h = 10 + lvl * 150 * shape * wob;
              return <div key={i} style={{ width: 10, height: h, borderRadius: 6, background: i % 2 ? SUN : AMBER }} />;
            })}
          </div>

          {/* slide to answer -> becomes end-call controls */}
          <div style={{ position: "absolute", bottom: 90, left: 60, right: 60, height: 130 }}>
            <div
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: 70,
                background: `${WHITE}22`,
                opacity: 1 - callT,
              }}
            >
              <div style={{ position: "absolute", width: "100%", top: 44, textAlign: "center", fontFamily: HEAD, fontWeight: 500, fontSize: 34, color: WHITE, opacity: 0.8 * (1 - knob) }}>
                slide to answer
              </div>
              <div
                style={{
                  position: "absolute",
                  top: 10,
                  left: 10 + knob * 400,
                  width: 110,
                  height: 110,
                  borderRadius: "50%",
                  background: AMBER,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <PhoneGlyph size={56} color={WHITE} />
              </div>
            </div>
            <div style={{ position: "absolute", inset: 0, display: "flex", justifyContent: "center", opacity: callT }}>
              <div style={{ width: 130, height: 130, borderRadius: "50%", background: BRICK, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <PhoneGlyph size={62} color={WHITE} rot={135} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ----------------------- The Playbook (book) ----------------------- */
const Cover: React.FC = () => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      background: NAVY,
      borderRadius: "6px 22px 22px 6px",
      color: SUN,
      textAlign: "center",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      paddingTop: 70,
      backfaceVisibility: "hidden",
    }}
  >
    <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 34, background: NAVY_DEEP, borderRadius: "6px 0 0 6px" }} />
    <div style={{ position: "absolute", left: 60, right: 26, top: 26, bottom: 26, border: `3px solid ${SUN}`, borderRadius: 12 }} />
    <div style={{ background: WHITE, borderRadius: 999, width: 150, height: 150, display: "flex", alignItems: "center", justifyContent: "center", marginLeft: 30 }}>
      <Img src={staticFile("denvik-mark.png")} style={{ width: 104 }} />
    </div>
    <div style={{ marginLeft: 30 }}>
      <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 22, letterSpacing: 10, marginTop: 50 }}>THE</div>
      <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 68, lineHeight: 1, marginTop: 10 }}>SCHENGEN</div>
      <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 36, letterSpacing: 2, marginTop: 8, color: WHITE }}>VISA INTERVIEW</div>
      <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 80, lineHeight: 1, marginTop: 10 }}>PLAYBOOK</div>
    </div>
  </div>
);

const Page: React.FC<{ n: string; title: string }> = ({ n, title }) => (
  <div style={{ position: "absolute", inset: 0, background: WHITE, borderRadius: "4px 20px 20px 4px", padding: "70px 56px", backfaceVisibility: "hidden" }}>
    <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 6, color: AMBER }}>CHAPTER {n}</div>
    <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 60, lineHeight: 1.02, color: NAVY, marginTop: 22 }}>{title}</div>
    <div style={{ width: 90, height: 8, background: BRICK, marginTop: 30, marginBottom: 40 }} />
    {[1, 0.92, 0.97, 0.7, 0, 1, 0.88, 0.95, 0.6].map((w, i) => (
      <div key={i} style={{ height: 14, width: `${w * 100}%`, borderRadius: 7, background: w ? `${NAVY}22` : "transparent", marginBottom: 22 }} />
    ))}
  </div>
);

const BOOK_W = 560;
const BOOK_H = 760;

const OpenBook: React.FC<{ f: number }> = ({ f }) => {
  const open = ease(f, T.bookOpen, T.bookOpen + 34, 0, 1, inOut);
  const flip = (at: number) => ease(f, at, at + 24, 0, 1, inOut);
  const f1 = flip(T.flip1);
  const f2 = flip(T.flip2);
  // as the book opens, slide it right so the spread is centred
  const shift = open * (BOOK_W / 2);
  const pageRot = (p: number) => -180 * p;
  return (
    <div style={{ width: BOOK_W, height: BOOK_H, position: "relative", transform: `translateX(${shift}px)`, transformStyle: "preserve-3d" }}>
      {/* left inside (back of the cover shows navy) */}
      <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d" }}>
        {/* right-hand stack: chapter 3 page underneath */}
        <Page n="03" title="What to bring on the day" />
        {/* page 2 (flips at flip2) */}
        <div style={{ position: "absolute", inset: 0, transformOrigin: "left center", transform: `rotateY(${pageRot(f2)}deg)`, transformStyle: "preserve-3d" }}>
          <Page n="02" title="How to answer, clearly" />
          <div style={{ position: "absolute", inset: 0, background: WHITE, borderRadius: "20px 4px 4px 20px", transform: "rotateY(180deg)", backfaceVisibility: "hidden" }} />
        </div>
        {/* page 1 (flips at flip1) */}
        <div style={{ position: "absolute", inset: 0, transformOrigin: "left center", transform: `rotateY(${pageRot(f1)}deg)`, transformStyle: "preserve-3d" }}>
          <Page n="01" title="The questions they ask" />
          <div style={{ position: "absolute", inset: 0, background: WHITE, borderRadius: "20px 4px 4px 20px", transform: "rotateY(180deg)", backfaceVisibility: "hidden" }} />
        </div>
        {/* cover */}
        <div style={{ position: "absolute", inset: 0, transformOrigin: "left center", transform: `rotateY(${-178 * open}deg)`, transformStyle: "preserve-3d" }}>
          <Cover />
          <div style={{ position: "absolute", inset: 0, background: NAVY, borderRadius: "22px 6px 6px 22px", transform: "rotateY(180deg)", backfaceVisibility: "hidden" }} />
        </div>
      </div>
    </div>
  );
};

/* ---------------------- Scene 2: the gift ---------------------- */
const GiftScene: React.FC = () => {
  const frame = useCurrentFrame();
  const f = frame + T.phoneOut; // work in global frames
  const { fps } = useVideoConfig();

  const drop = spring({ frame: f - (T.boxLand - 14), fps, config: { damping: 11, mass: 0.8, stiffness: 140 } });
  const boxY = interpolate(drop, [0, 1], [-1500, 0]);
  const squash = f >= T.boxLand ? 1 - 0.07 * Math.exp(-(f - T.boxLand) / 3) * Math.cos((f - T.boxLand) * 0.8) : 1;

  const bow = ease(f, T.bowPop, T.bowPop + 14, 0, 1, inExpo);
  const lid = ease(f, T.lidOff, T.lidOff + 18, 0, 1, inExpo);
  const rise = spring({ frame: f - T.bookUp, fps, config: { damping: 15, mass: 1 } });
  const boxAway = ease(f, T.bookUp + 40, T.bookUp + 70, 0, 1, inExpo);
  // book: starts inside the box, rises above it, then settles centre
  const bookY = interpolate(rise, [0, 1], [200, -250]) + ease(f, T.bookUp + 46, T.bookUp + 80, 0, 270, inOut);
  const bookTilt = interpolate(rise, [0, 1], [0, -6]) * (1 - ease(f, T.bookOpen - 20, T.bookOpen, 0, 1));
  const bookScale = interpolate(rise, [0, 1], [0.72, 1]) * (1 - 0.12 * ease(f, T.bookOpen, T.bookOpen + 34, 0, 1, inOut));
  // camera: zoom into the white page to the end card
  const zoom = interpolate(f, [T.toEnd, T.toEnd + 18], [1, 7], { ...clamp, easing: inExpo });

  const BOX_W = 640;
  const BOX_H = 460;
  return (
    <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: "790px 1010px" }}>
      {/* box shadow on the floor */}
      <div
        style={{
          position: "absolute",
          left: 540 - 380,
          top: 1310,
          width: 760,
          height: 80,
          borderRadius: "50%",
          background: NAVY_DEEP,
          filter: "blur(20px)",
          opacity: 0.6 * drop * (1 - boxAway),
        }}
      />
      {/* book: rises from inside the box */}
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", perspective: 2600 }}>
        <div
          style={{
            transform: `translateY(${bookY}px) rotate(${bookTilt}deg) scale(${bookScale})`,
            opacity: f >= T.bookUp ? 1 : 0,
            transformStyle: "preserve-3d",
          }}
        >
          <OpenBook f={f} />
        </div>
      </AbsoluteFill>
      {/* box front + lid */}
      <div
        style={{
          position: "absolute",
          left: 540 - BOX_W / 2,
          top: 860,
          width: BOX_W,
          height: BOX_H,
          transform: `translateY(${boxY + boxAway * 1100}px) scaleY(${squash})`,
          transformOrigin: "bottom center",
        }}
      >
        <div style={{ position: "absolute", inset: 0, background: NAVY_DEEP, borderRadius: 18 }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 70, background: `${NAVY_DEEP}`, opacity: 0.5 }} />
        <div style={{ position: "absolute", top: 0, bottom: 0, left: BOX_W / 2 - 40, width: 80, background: SUN }} />
        <div style={{ position: "absolute", top: 0, bottom: 0, left: BOX_W / 2 + 24, width: 16, background: AMBER }} />
        {/* lid */}
        <div
          style={{
            position: "absolute",
            left: -26,
            top: -110,
            width: BOX_W + 52,
            height: 130,
            transform: `translate(${-lid * 700}px, ${-lid * 900}px) rotate(${-lid * 70}deg)`,
          }}
        >
          <div style={{ position: "absolute", inset: 0, background: NAVY, borderRadius: 18 }} />
          <div style={{ position: "absolute", top: 0, bottom: 0, left: (BOX_W + 52) / 2 - 40, width: 80, background: SUN }} />
          <div style={{ position: "absolute", top: 0, bottom: 0, left: (BOX_W + 52) / 2 + 24, width: 16, background: AMBER }} />
          {/* bow */}
          <svg
            width={320}
            height={190}
            viewBox="0 0 320 190"
            style={{
              position: "absolute",
              left: (BOX_W + 52) / 2 - 160,
              top: -150,
              transform: `translateY(${-bow * 500}px) rotate(${bow * 40}deg) scale(${1 - bow * 0.3})`,
              opacity: 1 - bow,
            }}
          >
            <path d="M160 150 C 110 60, 20 40, 30 110 C 36 160, 110 160, 160 150 Z" fill={AMBER} />
            <path d="M160 150 C 210 60, 300 40, 290 110 C 284 160, 210 160, 160 150 Z" fill={AMBER} />
            <path d="M160 150 C 120 95, 70 85, 70 115 C 72 140, 120 148, 160 150 Z" fill={SUN} />
            <path d="M160 150 C 200 95, 250 85, 250 115 C 248 140, 200 148, 160 150 Z" fill={SUN} />
            <circle cx={160} cy={150} r={26} fill={SUN} />
          </svg>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------------- Scene 3: end card ---------------------- */
const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logo = spring({ frame: f - 6, fps, config: { damping: 15 } });
  const line = (at: number) => ({
    opacity: ease(f, at, at + 14, 0, 1),
    transform: `translateY(${ease(f, at, at + 14, 30, 0)}px)`,
  });
  return (
    <AbsoluteFill style={{ background: WHITE, alignItems: "center", paddingTop: 420 }}>
      <Img src={staticFile("denvik-logo-tight.png")} style={{ width: 700, opacity: logo, transform: `scale(${interpolate(logo, [0, 1], [0.86, 1])})` }} />
      <div style={{ marginTop: 130, fontFamily: HEAD, fontWeight: 900, fontSize: 96, color: BRICK, letterSpacing: -2, ...line(VO.l6 - T.toEnd - 16) }}>
        Merry Christmas
      </div>
      <div style={{ marginTop: 30, fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 5, color: NAVY, ...line(VO.l6 - T.toEnd + 24) }}>
        THE SCHENGEN VISA INTERVIEW PLAYBOOK
      </div>
      <div
        style={{
          marginTop: 34,
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 32,
          letterSpacing: 6,
          padding: "16px 30px",
          background: NAVY,
          color: SUN,
          borderRadius: 10,
          ...line(VO.l6 - T.toEnd + 36),
        }}
      >
        LINK IN BIO
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------- Master ------------------------- */
const Sfx: React.FC<{ at: number; src: string; volume?: number }> = ({ at, src, volume = 1 }) => (
  <Sequence from={at} layout="none">
    <Audio src={staticFile(src)} volume={volume} />
  </Sequence>
);

export const SantaCall: React.FC<{ music?: string | null }> = ({ music }) => {
  const f = useCurrentFrame();
  // background changes from navy (call) to ocean (gift)
  const bgMix = ease(f, T.phoneOut, T.phoneOut + 20, 0, 1, inOut);
  return (
    <AbsoluteFill style={{ background: NAVY }}>
      <AbsoluteFill style={{ background: OCEAN, opacity: bgMix }} />
      <Sequence name="1 Phone call" from={0} durationInFrames={T.phoneOut + 20}>
        <PhoneScene />
      </Sequence>
      <Sequence name="2 Gift" from={T.phoneOut} durationInFrames={T.toEnd + 20 - T.phoneOut}>
        <GiftScene />
      </Sequence>
      <Sequence name="3 End card" from={T.toEnd + 16} durationInFrames={900 - T.toEnd - 16}>
        <EndCard />
      </Sequence>

      {/* ---- sound ---- */}
      {music ? (
        <Audio
          src={staticFile(music)}
          volume={(fr) =>
            interpolate(fr, [0, 20, 110, 125, 820, 840, 900], [0, 0.18, 0.18, 0.2, 0.2, 0.35, 0.3], clamp)
          }
        />
      ) : null}
      <Sfx at={6} src="sfx/ringtone.wav" volume={0.55} />
      <Sfx at={60} src="sfx/ringtone.wav" volume={0.55} />
      <Sfx at={T.answer} src="sfx/click-soft.mp3" volume={0.8} />
      {(["l1", "l2", "l3", "l4", "l5", "l6"] as const).map((k) => (
        <Sequence key={k} name={`Voice ${k}`} from={VO[k]} layout="none">
          <Audio src={staticFile(`vo/${k[0]}${k[1]}.wav`)} volume={1} />
        </Sequence>
      ))}
      <Sfx at={T.phoneOut - 2} src="sfx/whoosh-short.mp3" volume={0.5} />
      <Sfx at={T.boxLand} src="sfx/impact-bass-1.mp3" volume={0.5} />
      <Sfx at={T.bowPop} src="sfx/pop.mp3" volume={0.6} />
      <Sfx at={T.lidOff} src="sfx/whoosh.mp3" volume={0.45} />
      <Sfx at={T.bookUp + 4} src="sfx/chime.mp3" volume={0.35} />
      <Sfx at={T.flip1} src="sfx/whoosh-short.mp3" volume={0.3} />
      <Sfx at={T.flip2} src="sfx/whoosh-short.mp3" volume={0.3} />
      <Sfx at={T.toEnd} src="sfx/whoosh.mp3" volume={0.4} />
    </AbsoluteFill>
  );
};
