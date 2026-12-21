import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { SoftShadows } from "@react-three/drei";
import {
  AbsoluteFill,
  Audio,
  continueRender,
  delayRender,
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
import { loadFont as loadHand } from "@remotion/google-fonts/Caveat";

const archivo = loadArchivo("normal", { weights: ["500", "700", "800", "900"], subsets: ["latin"] });
const mono = loadMono("normal", { weights: ["500", "700"], subsets: ["latin"] });
const hand = loadHand("normal", { weights: ["700"], subsets: ["latin"] });
const HEAD = archivo.fontFamily;
const MONO = mono.fontFamily;
const HAND = hand.fontFamily;

const NAVY = "#2F426C";
const OCEAN = "#155D8D";
const AMBER = "#E39801";
const SUN = "#FFCC00";
const BRICK = "#9E2314";
const WHITE = "#FFFFFF";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = Easing.bezier(0.65, 0, 0.35, 1);
const e = (f: number, a: number, b: number, from: number, to: number, ez = inOut) =>
  interpolate(f, [a, b], [from, to], { ...clamp, easing: ez });
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
// stop-motion: everything that moves is shot "on twos" (12 fps)
const twos = (f: number) => Math.floor(f / 2) * 2;
const hash = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

export const FL_DURATION = 690;
const V = { a1: 10, a2: 86, a3: 114, a4: 146, a5: 178, a6: 226, a7: 318, a8: 398, a9: 552 };

/* ---------------- textures ---------------- */
const mk = (w: number, h: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, srgb = true) => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const c = cv.getContext("2d")!;
  draw(c, w, h);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
};
const rnd = (seed: number) => {
  let s = seed;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
};
const grainy = (c: CanvasRenderingContext2D, W: number, H: number, amt: number, seed: number) => {
  const img = c.getImageData(0, 0, W, H);
  const r = rnd(seed);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * amt;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  c.putImageData(img, 0, 0);
};
const lines = (c: CanvasRenderingContext2D, x: number, y: number, w: number, n: number, gap: number, col = "#c9ced8") => {
  const r = rnd(x * 7 + y);
  c.fillStyle = col;
  for (let i = 0; i < n; i++) c.fillRect(x, y + i * gap, w * (0.55 + r() * 0.45), gap * 0.32);
};

type Tex = Record<string, THREE.Texture>;
const build = (cover: HTMLImageElement): Tex => {
  const paper = mk(1024, 1024, (c, W, H) => {
    c.fillStyle = "#F3F0EA";
    c.fillRect(0, 0, W, H);
    const r = rnd(3);
    c.globalAlpha = 0.05;
    for (let i = 0; i < 2500; i++) {
      c.strokeStyle = r() > 0.5 ? "#d8d2c6" : "#ffffff";
      c.lineWidth = 0.6 + r();
      const x = r() * W, y = r() * H, a = r() * Math.PI;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18);
      c.stroke();
    }
    c.globalAlpha = 1;
    grainy(c, W, H, 10, 5);
  });
  paper.wrapS = paper.wrapT = THREE.RepeatWrapping;
  paper.repeat.set(3, 3);

  const leaves = mk(1024, 1024, (c, W, H) => {
    c.clearRect(0, 0, W, H);
    c.fillStyle = "#000";
    const r = rnd(11);
    const branch = (x: number, y: number, ang: number, len: number, depth: number) => {
      const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
      c.lineWidth = depth * 2.2;
      c.strokeStyle = "#000";
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x2, y2);
      c.stroke();
      for (let i = 0; i < 6; i++) {
        const t = 0.2 + i * 0.14;
        const lx = x + (x2 - x) * t, ly = y + (y2 - y) * t;
        const la = ang + (i % 2 ? 0.9 : -0.9) + (r() - 0.5) * 0.4;
        const L = 34 + r() * 26;
        c.save();
        c.translate(lx, ly);
        c.rotate(la);
        c.beginPath();
        c.ellipse(L / 2, 0, L / 2, L / 5.5, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
      if (depth > 1) {
        branch(x2, y2, ang - 0.5 + (r() - 0.5) * 0.3, len * 0.72, depth - 1);
        branch(x2, y2, ang + 0.45 + (r() - 0.5) * 0.3, len * 0.7, depth - 1);
      }
    };
    branch(-20, 120, 0.25, 220, 3);
    branch(1040, 900, Math.PI + 0.25, 200, 3);
    // window mullion bar
    c.fillRect(0, 560, W, 14);
  }, false);

  const passport = mk(500, 700, (c, W, H) => {
    c.fillStyle = NAVY;
    c.fillRect(0, 0, W, H);
    grainy(c, W, H, 14, 21);
    c.strokeStyle = "#C9A54A";
    c.fillStyle = "#C9A54A";
    c.lineWidth = 6;
    const cx = W / 2, cy = 330, R = 86;
    c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.ellipse(cx, cy, R * 0.45, R, 0, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(cx - R, cy); c.lineTo(cx + R, cy); c.stroke();
    c.font = `700 40px ${MONO}`;
    c.textAlign = "center";
    c.fillText("PASSPORT", cx, 150);
    c.font = `500 22px ${MONO}`;
    c.fillRect(cx - 40, 600, 80, 50);
    c.fillStyle = NAVY;
    c.fillRect(cx - 34, 606, 68, 38);
  });
  const statement = mk(840, 1188, (c, W, H) => {
    c.fillStyle = "#FDFDFB";
    c.fillRect(0, 0, W, H);
    c.fillStyle = NAVY;
    c.fillRect(60, 70, 60, 60);
    c.font = `800 44px ${HEAD}`;
    c.fillText("BANK STATEMENT", 140, 118);
    c.fillStyle = "#8a93a6";
    c.font = `500 22px ${MONO}`;
    c.fillText("ACCOUNT SUMMARY · LAST 6 MONTHS", 62, 190);
    c.fillStyle = "#e9ecf2";
    c.fillRect(60, 230, W - 120, 46);
    lines(c, 70, 300, W - 140, 22, 36);
    c.fillStyle = "#dfe3ea";
    for (let i = 0; i < 22; i++) c.fillRect(W - 220, 300 + i * 36, 140, 11);
    grainy(c, W, H, 6, 31);
  });
  const insurance = mk(680, 420, (c, W, H) => {
    c.fillStyle = WHITE;
    c.fillRect(0, 0, W, H);
    c.fillStyle = OCEAN;
    c.fillRect(0, 0, W, 120);
    c.fillStyle = WHITE;
    c.font = `800 44px ${HEAD}`;
    c.fillText("TRAVEL INSURANCE", 36, 78);
    c.fillStyle = NAVY;
    c.font = `700 26px ${MONO}`;
    c.fillText("SCHENGEN AREA · MEDICAL COVER", 36, 180);
    lines(c, 36, 220, W - 300, 5, 34);
    c.fillStyle = "#e8edf3";
    c.beginPath();
    c.roundRect(W - 200, 200, 160, 160, 14);
    c.fill();
    grainy(c, W, H, 6, 41);
  });
  const boarding = mk(920, 360, (c, W, H) => {
    c.fillStyle = WHITE;
    c.fillRect(0, 0, W, H);
    c.fillStyle = AMBER;
    c.fillRect(W - 230, 0, 230, H);
    c.setLineDash([10, 10]);
    c.strokeStyle = "#c9ced8";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(W - 232, 10);
    c.lineTo(W - 232, H - 10);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = "#8a93a6";
    c.font = `700 24px ${MONO}`;
    c.fillText("FLIGHT RESERVATION", 40, 60);
    c.fillStyle = NAVY;
    c.font = `900 110px ${HEAD}`;
    c.fillText("LOS", 40, 190);
    c.fillText("CDG", 380, 190);
    c.font = `900 70px ${HEAD}`;
    c.fillStyle = AMBER;
    c.fillText("→", 270, 175);
    lines(c, 40, 230, 520, 3, 34);
    c.fillStyle = NAVY;
    for (let i = 0; i < 40; i++) {
      const w = i % 3 === 0 ? 6 : 3;
      c.fillRect(W - 200 + i * 4.4, 200, w, 120);
    }
    grainy(c, W, H, 6, 51);
  });
  const hotel = mk(640, 400, (c, W, H) => {
    c.fillStyle = "#FFFDF8";
    c.fillRect(0, 0, W, H);
    c.fillStyle = BRICK;
    c.fillRect(0, 0, 18, H);
    c.fillStyle = NAVY;
    c.font = `800 40px ${HEAD}`;
    c.fillText("HOTEL RESERVATION", 50, 80);
    c.fillStyle = OCEAN;
    c.font = `700 26px ${MONO}`;
    c.fillText("CONFIRMED ✓", 50, 130);
    lines(c, 50, 180, W - 100, 5, 38);
    grainy(c, W, H, 6, 61);
  });
  const photo = mk(240, 300, (c, W, H) => {
    c.fillStyle = WHITE;
    c.fillRect(0, 0, W, H);
    c.fillStyle = "#cfdbe8";
    c.fillRect(14, 14, W - 28, H - 28);
    c.fillStyle = NAVY;
    c.beginPath();
    c.arc(W / 2, 128, 48, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.ellipse(W / 2, 290, 92, 100, 0, Math.PI, 0);
    c.fill();
    grainy(c, W, H, 8, 71);
  });
  const sticky = mk(400, 400, (c, W, H) => {
    c.fillStyle = SUN;
    c.fillRect(0, 0, W, H);
    c.fillStyle = "rgba(0,0,0,0.05)";
    c.fillRect(0, 0, W, 60);
    c.fillStyle = NAVY;
    c.font = `700 64px ${HAND}`;
    c.textAlign = "center";
    c.fillText("don't forget", W / 2, 170);
    c.fillText("anything!", W / 2, 250);
    grainy(c, W, H, 10, 81);
  });
  const coverTex = mk(1200, 1200, (c, W, H) => {
    c.drawImage(cover, 0, 0, W, H);
  });
  return { paper, leaves, passport, statement, insurance, boarding, hotel, photo, sticky, cover: coverTex };
};

const useTex = () => {
  const [tex, setTex] = useState<Tex | null>(null);
  const [h] = useState(() => delayRender("tex"));
  useEffect(() => {
    (async () => {
      await Promise.all([archivo.waitUntilDone(), mono.waitUntilDone(), hand.waitUntilDone()]);
      const img = new window.Image();
      img.src = staticFile("playbook-cover.jpg");
      await img.decode();
      setTex(build(img));
      continueRender(h);
    })();
  }, [h]);
  return tex;
};

/* ---------------- a paper item on the desk ---------------- */
type Item = {
  key: string;
  w: number;
  h: number;
  t: number; // thickness
  land: number; // frame it lands
  from: [number, number, number]; // x, z, rot (off-screen start)
  to: [number, number, number]; // scattered resting place
  tidy?: [number, number] | "off"; // tidy position (x, z) when the guide arrives, or slides away
  color?: string;
  rough?: number;
  clear?: number;
};
const TIDY = 372;
const ITEMS: Item[] = [
  { key: "passport", w: 0.25, h: 0.35, t: 0.012, land: 84, from: [-1.0, -0.6, 1.2], to: [-0.2, -0.43, 0.22], tidy: [0.15, -0.095], color: NAVY, rough: 0.7 },
  { key: "statement", w: 0.42, h: 0.594, t: 0.002, land: 112, from: [1.1, -0.9, -0.6], to: [0.17, -0.2, -0.12], tidy: [0, -0.003] },
  { key: "insurance", w: 0.34, h: 0.21, t: 0.003, land: 144, from: [-1.0, 0.3, -0.9], to: [-0.19, 0.1, -0.28], tidy: [0.08, -0.125] },
  { key: "boarding", w: 0.46, h: 0.18, t: 0.002, land: 176, from: [1.1, 0.5, 0.7], to: [0.17, 0.3, 0.16], tidy: [-0.06, -0.16] },
  { key: "hotel", w: 0.32, h: 0.2, t: 0.003, land: 196, from: [-0.2, 1.3, 0.6], to: [-0.13, 0.52, 0.08], tidy: [-0.1, -0.11] },
  { key: "photo", w: 0.1, h: 0.125, t: 0.001, land: 238, from: [1.0, 1.0, 1.4], to: [0.3, 0.6, -0.22], tidy: "off" },
  { key: "photo2", w: 0.1, h: 0.125, t: 0.001, land: 246, from: [1.0, 1.1, 1.6], to: [0.36, 0.52, 0.14], tidy: "off" },
  { key: "sticky", w: 0.17, h: 0.17, t: 0.001, land: 262, from: [-1.0, -0.2, -1.2], to: [-0.31, -0.12, 0.14], tidy: "off" },
];

const itemPose = (it: Item, f: number, idx: number) => {
  const q = twos(f);
  const dur = 18;
  const t = e(q, it.land - dur, it.land, 0, 1, outExpo);
  // tiny settle after landing (overshoot + back), stop-motion style
  const settle = q >= it.land && q < it.land + 6 ? Math.sin(((q - it.land) / 6) * Math.PI) * 0.012 : 0;
  let x = lerp(it.from[0], it.to[0], t);
  let z = lerp(it.from[1], it.to[1], t) + settle;
  let rot = lerp(it.from[2], it.to[2], t);
  // tidy up when the guide lands
  const start = TIDY + idx * 3;
  const tt = e(q, start, start + 16, 0, 1, inOut);
  if (it.tidy === "off") {
    x = lerp(x, x + (x > 0 ? 1.2 : -1.2), tt);
    z = lerp(z, z + 0.4, tt);
    rot = lerp(rot, rot + 0.6, tt);
  } else if (it.tidy) {
    x = lerp(x, it.tidy[0], tt);
    z = lerp(z, it.tidy[1], tt);
    rot = lerp(rot, 0, tt);
  }
  return { x, z, rot };
};

const Paper: React.FC<{ it: Item; tex: THREE.Texture; f: number; idx: number; y: number }> = ({ it, tex, f, idx, y }) => {
  const p = itemPose(it, f, idx);
  return (
    <group position={[p.x, y + it.t / 2, p.z]} rotation={[0, -p.rot, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[it.w, it.t, it.h]} />
        <meshPhysicalMaterial color={it.color ?? "#FBFBF8"} roughness={it.rough ?? 0.85} />
      </mesh>
      <mesh position={[0, it.t / 2 + 0.0004, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[it.w, it.h]} />
        <meshPhysicalMaterial map={tex} roughness={it.rough ?? 0.8} clearcoat={it.clear ?? 0} clearcoatRoughness={0.5} />
      </mesh>
    </group>
  );
};

/* ---------------- the guide (printed booklet with the real cover) ---------------- */
const GUIDE_LAND = 352;
const BOOK = 0.56;
const Guide: React.FC<{ tex: Tex; f: number }> = ({ tex, f }) => {
  const q = twos(f);
  const t = e(q, GUIDE_LAND - 26, GUIDE_LAND, 0, 1, outExpo);
  const x = lerp(0.2, 0, t);
  const z = lerp(1.6, 0.1, t);
  const rot = lerp(-0.5, 0, t);
  const settle = q >= GUIDE_LAND && q < GUIDE_LAND + 8 ? Math.sin(((q - GUIDE_LAND) / 8) * Math.PI) * 0.015 : 0;
  if (t <= 0) return null;
  const T = 0.014;
  return (
    <group position={[x, 0.03 + T / 2, z + settle]} rotation={[0, -rot, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[BOOK, T, BOOK]} />
        <meshPhysicalMaterial color="#FAFAF7" roughness={0.8} />
      </mesh>
      <mesh position={[0, T / 2 + 0.0005, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[BOOK, BOOK]} />
        <meshPhysicalMaterial map={tex.cover} roughness={0.38} clearcoat={0.8} clearcoatRoughness={0.25} />
      </mesh>
      {/* spine edge */}
      <mesh position={[-BOOK / 2 - 0.001, 0, 0]}>
        <boxGeometry args={[0.004, T, BOOK]} />
        <meshStandardMaterial color={NAVY} roughness={0.6} />
      </mesh>
    </group>
  );
};

/* ---------------- light through a window, leaves outside ---------------- */
const Gobo: React.FC<{ tex: Tex; f: number }> = ({ tex, f }) => {
  const q = twos(f);
  const sway = Math.sin(q * 0.035) * 0.035 + Math.sin(q * 0.011) * 0.02;
  const dm = useMemo(() => {
    const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex.leaves, alphaTest: 0.5 });
    return m;
  }, [tex]);
  return (
    <mesh position={[-0.62 + sway, 0.9, -0.3]} rotation={[-Math.PI / 2, 0, 0.3]} castShadow customDepthMaterial={dm}>
      <planeGeometry args={[2.4, 2.4]} />
      <meshBasicMaterial map={tex.leaves} alphaTest={0.5} colorWrite={false} depthWrite={false} side={THREE.DoubleSide} shadowSide={THREE.DoubleSide} />
    </mesh>
  );
};

/* ---------------- camera: top-down, a touch of hand-held drift ---------------- */
const Cam: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  const push = e(f, 392, 560, 0, 1, inOut);
  const y = lerp(3.05, 2.6, push);
  const cz = lerp(0.02, 0.1, push);
  const dx = Math.sin(f * 0.021) * 0.006 + Math.sin(f * 0.057) * 0.003;
  const dz = Math.cos(f * 0.017) * 0.006;
  camera.up.set(0, 0, -1);
  camera.position.set(dx, y, cz + dz);
  camera.lookAt(dx * 0.5, 0, cz + dz * 0.5);
  return null;
};

const Scene: React.FC<{ tex: Tex }> = ({ tex }) => {
  const f = useCurrentFrame();
  const q = twos(f);
  const flicker = 1 + (hash(q) - 0.5) * 0.03;
  const texFor: Record<string, THREE.Texture> = {
    passport: tex.passport,
    statement: tex.statement,
    insurance: tex.insurance,
    boarding: tex.boarding,
    hotel: tex.hotel,
    photo: tex.photo,
    photo2: tex.photo,
    sticky: tex.sticky,
  };
  // stacking order: later items sit higher; tidy reorders a little
  return (
    <>
      <Cam f={f} />
      <color attach="background" args={["#F3F0EA"]} />
      <SoftShadows size={13} samples={16} focus={0.6} />
      <hemisphereLight args={["#E9F0FF", "#F5E9D8", 0.62 * flicker]} />
      <directionalLight
        position={[-2.2, 3.2, -1.1]}
        intensity={3.3 * flicker}
        color="#FFF0DA"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0002}
        shadow-normalBias={0.01}
        shadow-camera-left={-1.6}
        shadow-camera-right={1.6}
        shadow-camera-top={1.6}
        shadow-camera-bottom={-1.6}
        shadow-camera-near={0.5}
        shadow-camera-far={8}
      />
      <Gobo tex={tex} f={f} />
      {/* desk */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[6, 6]} />
        <meshStandardMaterial map={tex.paper} bumpMap={tex.paper} bumpScale={0.6} roughness={0.95} />
      </mesh>
      {ITEMS.map((it, i) => (
        <Paper key={it.key} it={it} tex={texFor[it.key]} f={f} idx={i} y={0.001 + i * 0.0035} />
      ))}
      <Guide tex={tex} f={f} />
    </>
  );
};

/* ---------------- film look: grain, vignette, soft grade ---------------- */
const Grain: React.FC = () => {
  const f = useCurrentFrame();
  const q = twos(f);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <Img
        src={staticFile(`grain/g${(q / 2) % 6}.png`)}
        style={{ width: "100%", height: "100%", opacity: 0.11, mixBlendMode: "overlay", imageRendering: "auto" }}
      />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 55%, rgba(40,30,20,0.22) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(255,214,150,0.06), rgba(20,40,80,0.04))", mixBlendMode: "soft-light" }} />
    </AbsoluteFill>
  );
};

/* ---------------- captions + end card ---------------- */
const Caption: React.FC<{ at: number; dur: number; text: string }> = ({ at, dur, text }) => {
  const f = useCurrentFrame();
  if (f < at - 2 || f > at + dur) return null;
  const o = e(f, at - 2, at + 4, 0, 1, outExpo) * e(f, at + dur - 6, at + dur, 1, 0);
  const y = e(f, at - 2, at + 6, 14, 0, outExpo);
  return (
    <div
      style={{
        position: "absolute",
        bottom: 330,
        width: "100%",
        display: "flex",
        justifyContent: "center",
        opacity: o,
        transform: `translateY(${y}px)`,
      }}
    >
      <div
        style={{
          background: WHITE,
          color: NAVY,
          fontFamily: HEAD,
          fontWeight: 800,
          fontSize: 46,
          padding: "14px 28px",
          borderRadius: 14,
          boxShadow: "0 10px 30px rgba(20,30,60,0.18)",
        }}
      >
        {text}
      </div>
    </div>
  );
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - 520, fps, config: { damping: 16 } });
  const btn = spring({ frame: f - (V.a9 - 4), fps, config: { damping: 14 } });
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div
        style={{
          marginTop: 110,
          background: "rgba(255,255,255,0.92)",
          borderRadius: 26,
          padding: "26px 40px 22px",
          boxShadow: "0 18px 50px rgba(20,30,60,0.16)",
          opacity: s,
          transform: `translateY(${lerp(-30, 0, s)}px)`,
        }}
      >
        <Img src={staticFile("denvik-logo-tight.png")} style={{ width: 250 }} />
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 300,
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 36,
          letterSpacing: 5,
          padding: "20px 38px",
          background: NAVY,
          color: SUN,
          borderRadius: 14,
          boxShadow: "0 14px 40px rgba(20,30,60,0.3)",
          opacity: btn,
          transform: `scale(${lerp(0.9, 1, btn)})`,
        }}
      >
        FREE DOWNLOAD · LINK IN BIO
      </div>
    </AbsoluteFill>
  );
};

const Sfx: React.FC<{ at: number; src: string; volume?: number }> = ({ at, src, volume = 1 }) => (
  <Sequence from={at} layout="none">
    <Audio src={staticFile(src)} volume={volume} />
  </Sequence>
);

export const FlatLay: React.FC<{ music?: string | null }> = ({ music }) => {
  const tex = useTex();
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#F3F0EA" }}>
      {tex && (
        <ThreeCanvas
          width={width}
          height={height}
          shadows
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.12 }}
          camera={{ fov: 30, near: 0.1, far: 20, position: [0, 3, 0.01] }}
        >
          <Scene tex={tex} />
        </ThreeCanvas>
      )}
      <Grain />
      <Caption at={V.a2} dur={26} text="Passport" />
      <Caption at={V.a3} dur={30} text="Bank statements" />
      <Caption at={V.a4} dur={30} text="Travel insurance" />
      <Caption at={V.a5} dur={44} text="Flight & hotel bookings" />
      <EndCard />

      {music ? <Audio src={staticFile(music)} volume={(fr) => interpolate(fr, [0, 8, 650, 690], [0, 0.22, 0.22, 0], clamp)} /> : null}
      {(Object.keys(V) as (keyof typeof V)[]).map((k) => (
        <Sequence key={k} from={V[k]} layout="none" name={`Voice ${k}`}>
          <Audio src={staticFile(`vo7/${k}.wav`)} />
        </Sequence>
      ))}
      {ITEMS.map((it, i) => (
        <Sfx key={it.key} at={it.land - 2} src={i % 2 ? "sfx/paper-pop.wav" : "sfx/paper-pop2.wav"} volume={0.45} />
      ))}
      <Sfx at={GUIDE_LAND - 26} src="sfx/paper-turn.wav" volume={0.4} />
      <Sfx at={GUIDE_LAND - 1} src="sfx/impact-bass-1.mp3" volume={0.25} />
      {ITEMS.map((it, i) => (
        <Sfx key={`t${it.key}`} at={TIDY + i * 3} src="sfx/paper-pop2.wav" volume={0.18} />
      ))}
    </AbsoluteFill>
  );
};
