import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, RoundedBox } from "@react-three/drei";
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

const archivo = loadArchivo("normal", { weights: ["500", "700", "800", "900"], subsets: ["latin"] });
const mono = loadMono("normal", { weights: ["500", "700"], subsets: ["latin"] });
const HEAD = archivo.fontFamily;
const MONO = mono.fontFamily;

// Brand colours (from the logo) and white
const NAVY = "#2F426C";
const NAVY_DEEP = "#22325A";
const OCEAN = "#155D8D";
const AMBER = "#E39801";
const SUN = "#FFCC00";
const BRICK = "#9E2314";
const WHITE = "#FFFFFF";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
const inExpo = Easing.bezier(0.7, 0, 0.84, 0);
const inOut = Easing.bezier(0.65, 0, 0.35, 1);
const e = (f: number, a: number, b: number, from: number, to: number, ez = inOut) =>
  interpolate(f, [a, b], [from, to], { ...clamp, easing: ez });
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------------- timing (frames, 30 fps) ----------------
export const V = { n1: 20, o1: 100, n2: 150, n3: 252, n4: 440, o2: 592, n5: 790 };
const T = {
  jump: 104,
  giftIn: 165,
  giftLand: 196,
  bowPop: 232,
  lidPop: 240,
  bookOut: 248,
  bookOpen: 420,
  flip: [446, 466, 486],
  confident: 500,
  bookClose: 536,
  walk: 556,
  walkEnd: 636,
  nod: 632,
  stampUp: 648,
  stampHit: 678,
  stampBack: 690,
  joy: 700,
  end: 738,
};
const PASS_END_X = 2.7;

/* ---------------- canvas textures (fonts must be loaded first) ---------------- */
type Tex = Record<string, THREE.CanvasTexture>;
const makeTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const c = cv.getContext("2d")!;
  draw(c);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const rr = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
};
const spaced = (c: CanvasRenderingContext2D, text: string, x: number, y: number, sp: number) => {
  // centred text with letter spacing
  const chars = text.split("");
  const widths = chars.map((ch) => c.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + sp * (chars.length - 1);
  let cx = x - total / 2;
  c.textAlign = "left";
  chars.forEach((ch, i) => {
    c.fillText(ch, cx, y);
    cx += widths[i] + sp;
  });
};

const buildTextures = (logo: HTMLImageElement): Tex => {
  const passport = makeTex(512, 704, (c) => {
    c.fillStyle = NAVY;
    c.fillRect(0, 0, 512, 704);
    c.strokeStyle = SUN;
    c.lineWidth = 5;
    rr(c, 26, 26, 460, 652, 18);
    c.stroke();
    // globe emblem
    const cx = 256, cy = 560, r = 52;
    c.lineWidth = 6;
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.ellipse(cx, cy, r * 0.45, r, 0, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(cx - r, cy); c.lineTo(cx + r, cy); c.stroke();
    c.beginPath(); c.ellipse(cx, cy - r * 0.5, r * 0.87, 6, 0, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.ellipse(cx, cy + r * 0.5, r * 0.87, 6, 0, 0, Math.PI * 2); c.stroke();
    c.fillStyle = SUN;
    c.font = `700 34px ${MONO}`;
    spaced(c, "PASSPORT", 256, 652, 12);
  });
  const approved = makeTex(600, 240, (c) => {
    c.clearRect(0, 0, 600, 240);
    c.strokeStyle = BRICK;
    c.fillStyle = BRICK;
    c.lineWidth = 12;
    rr(c, 14, 14, 572, 212, 26); c.stroke();
    c.lineWidth = 4;
    rr(c, 34, 34, 532, 172, 16); c.stroke();
    c.font = `900 92px ${HEAD}`;
    c.textAlign = "center";
    c.fillText("APPROVED", 300, 152);
    // ink texture: knock out a few specks
    c.globalCompositeOperation = "destination-out";
    let s = 7;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 260; i++) {
      c.beginPath();
      c.arc(rnd() * 600, rnd() * 240, rnd() * 3 + 0.5, 0, Math.PI * 2);
      c.fill();
    }
  });
  const tag = makeTex(360, 200, (c) => {
    c.fillStyle = WHITE;
    c.beginPath();
    c.moveTo(60, 0); c.lineTo(360, 0); c.lineTo(360, 200); c.lineTo(60, 200); c.lineTo(0, 100); c.closePath();
    c.fill();
    c.fillStyle = "#e9edf3";
    c.beginPath(); c.arc(48, 100, 14, 0, Math.PI * 2); c.fill();
    c.fillStyle = AMBER;
    c.font = `700 30px ${MONO}`;
    c.textAlign = "left";
    c.fillText("FOR YOU", 92, 82);
    c.fillStyle = NAVY;
    c.font = `900 38px ${HEAD}`;
    c.fillText("from Denvik", 86, 136);
  });
  const cover = makeTex(720, 960, (c) => {
    c.fillStyle = NAVY;
    c.fillRect(0, 0, 720, 960);
    c.fillStyle = NAVY_DEEP;
    c.fillRect(0, 0, 40, 960);
    c.strokeStyle = SUN;
    c.lineWidth = 5;
    rr(c, 70, 34, 616, 892, 16); c.stroke();
    c.fillStyle = WHITE;
    c.beginPath(); c.arc(378, 230, 96, 0, Math.PI * 2); c.fill();
    const lw = 130, lh = (logo.height / logo.width) * lw;
    c.drawImage(logo, 378 - lw / 2, 230 - lh / 2, lw, lh);
    c.textAlign = "center";
    c.fillStyle = SUN;
    c.font = `700 30px ${MONO}`;
    spaced(c, "THE", 378, 420, 14);
    c.textAlign = "center";
    c.font = `900 96px ${HEAD}`;
    c.fillText("SCHENGEN", 378, 520);
    c.fillStyle = WHITE;
    c.font = `800 50px ${HEAD}`;
    c.fillText("VISA INTERVIEW", 378, 590);
    c.fillStyle = SUN;
    c.font = `900 112px ${HEAD}`;
    c.fillText("PLAYBOOK", 378, 708);
    c.fillStyle = WHITE;
    c.globalAlpha = 0.75;
    c.font = `500 28px ${MONO}`;
    spaced(c, "DENVIK TRAVELS", 378, 860, 10);
  });
  const page = (n: string, title: string[]) =>
    makeTex(720, 960, (c) => {
      c.fillStyle = WHITE;
      c.fillRect(0, 0, 720, 960);
      c.fillStyle = AMBER;
      c.font = `700 32px ${MONO}`;
      c.textAlign = "left";
      c.fillText(`CHAPTER ${n}`, 70, 120);
      c.fillStyle = NAVY;
      c.font = `900 82px ${HEAD}`;
      title.forEach((l, i) => c.fillText(l, 66, 220 + i * 84));
      c.fillStyle = BRICK;
      c.fillRect(70, 230 + title.length * 84 - 40, 110, 12);
      c.fillStyle = "#dfe4ec";
      const ys = [1, 0.92, 0.97, 0.72, 0, 1, 0.9, 0.95, 0.6, 0, 1, 0.85];
      ys.forEach((w, i) => {
        if (!w) return;
        rr(c, 70, 300 + title.length * 84 - 40 + i * 44, 580 * w, 16, 8);
        c.fill();
      });
    });
  return {
    passport,
    approved,
    tag,
    cover,
    p1: page("01", ["The questions", "they ask"]),
    p2: page("02", ["How to", "answer them"]),
    p3: page("03", ["What to", "bring"]),
    p4: page("04", ["Walk in", "confident"]),
  };
};

const useTextures = () => {
  const [tex, setTex] = useState<Tex | null>(null);
  const [handle] = useState(() => delayRender("textures"));
  useEffect(() => {
    (async () => {
      await Promise.all([archivo.waitUntilDone(), mono.waitUntilDone()]);
      const img = new window.Image();
      img.src = staticFile("denvik-mark.png");
      await img.decode();
      setTex(buildTextures(img));
      continueRender(handle);
    })();
  }, [handle]);
  return tex;
};

/* ---------------- small 3D helpers ---------------- */
const Mat: React.FC<{ color: string; rough?: number; metal?: number; clear?: number }> = ({ color, rough = 0.5, metal = 0, clear = 0.2 }) => (
  <meshPhysicalMaterial color={color} roughness={rough} metalness={metal} clearcoat={clear} clearcoatRoughness={0.4} />
);

// a capsule between two points (arms, legs)
const Limb: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; r: number; color: string }> = ({ a, b, r, color }) => {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return (
    <mesh position={mid} quaternion={q}>
      <capsuleGeometry args={[r, Math.max(0.001, len), 8, 16]} />
      <Mat color={color} />
    </mesh>
  );
};

/* ---------------- the hero: a passport with a face ---------------- */
type Pose = {
  x: number;
  hop: number;
  squash: number;
  tremble: number;
  yaw: number;
  look: [number, number];
  blink: number;
  worry: number; // 1 worried .. 0 neutral .. -1 happy
  mouthOpen: number;
  sweat: number; // 0..1 progress of the sweat drop
  walk: number; // walk cycle phase, 0 = standing
  hands: { l: THREE.Vector3; r: THREE.Vector3 };
  mark: number;
  puff: number;
};

const BODY_W = 1.0;
const BODY_H = 1.36;
const BODY_Y = 1.2; // centre height of the body

const PassportGuy: React.FC<{ p: Pose; tex: Tex; f: number }> = ({ p, tex, f }) => {
  const trem = p.tremble * Math.sin(f * 2.3) * 0.035;
  const legSwing = Math.sin(p.walk) * 0.45;
  const knock = p.tremble * Math.sin(f * 2.3) * 0.12;
  const stretch = 1 + p.squash;
  const lp = (sx: number) => new THREE.Vector3(sx * 0.2, 0.55, 0);
  const footL = new THREE.Vector3(-0.2 + Math.sin(legSwing) * 0.35 + knock * 0.4, 0.08 + Math.max(0, Math.sin(p.walk)) * 0.12, 0);
  const footR = new THREE.Vector3(0.2 - Math.sin(legSwing) * 0.35 - knock * 0.4, 0.08 + Math.max(0, -Math.sin(p.walk)) * 0.12, 0);
  const brow = p.worry * 0.38;
  const mouthY = interpolate(p.worry, [-1, 0, 1], [-1, 0.15, 1]);
  return (
    <group position={[p.x + trem * 0.5, p.hop, 0]} rotation={[0, p.yaw, trem]}>
      {/* legs + feet */}
      <Limb a={lp(-1)} b={footL} r={0.055} color={NAVY_DEEP} />
      <Limb a={lp(1)} b={footR} r={0.055} color={NAVY_DEEP} />
      <RoundedBox args={[0.24, 0.1, 0.3]} radius={0.04} position={[footL.x - 0.02, footL.y - 0.03, 0.06]}>
        <Mat color={NAVY_DEEP} />
      </RoundedBox>
      <RoundedBox args={[0.24, 0.1, 0.3]} radius={0.04} position={[footR.x + 0.02, footR.y - 0.03, 0.06]}>
        <Mat color={NAVY_DEEP} />
      </RoundedBox>

      {/* body: squash & stretch from the feet */}
      <group position={[0, 0.5, 0]} scale={[(1 / Math.sqrt(stretch)) * (1 + p.puff), stretch * (1 + p.puff), 1]}>
        <group position={[0, BODY_Y - 0.5, 0]}>
          <RoundedBox args={[BODY_W, BODY_H, 0.16]} radius={0.05} smoothness={4}>
            <Mat color={NAVY} rough={0.55} />
          </RoundedBox>
          {/* page edges on the side */}
          <RoundedBox args={[BODY_W - 0.02, BODY_H - 0.06, 0.1]} radius={0.02} position={[0.02, 0, 0]}>
            <Mat color={WHITE} rough={0.8} />
          </RoundedBox>
          <mesh position={[0, 0, 0.0815]}>
            <planeGeometry args={[BODY_W - 0.04, BODY_H - 0.04]} />
            <meshStandardMaterial map={tex.passport} roughness={0.6} />
          </mesh>
          {/* APPROVED stamp on the forehead */}
          <mesh position={[0, 0.47, 0.13]} rotation={[0, 0, 0.1]} scale={p.mark * 0.9}>
            <planeGeometry args={[0.62, 0.25]} />
            <meshBasicMaterial map={tex.approved} transparent opacity={0.92} />
          </mesh>
          {/* eyes */}
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.21, 0.13, 0.1]}>
              <mesh scale={[1, p.blink, 0.55]}>
                <sphereGeometry args={[0.13, 32, 32]} />
                <Mat color={WHITE} rough={0.25} clear={1} />
              </mesh>
              <mesh position={[p.look[0] * 0.05, p.look[1] * 0.05, 0.06]} scale={[1, p.blink, 0.6]}>
                <sphereGeometry args={[0.065, 24, 24]} />
                <Mat color={NAVY_DEEP} rough={0.2} clear={1} />
              </mesh>
              <mesh position={[p.look[0] * 0.05 + 0.025, p.look[1] * 0.05 + 0.03, 0.1]} scale={[1, p.blink, 1]}>
                <sphereGeometry args={[0.017, 12, 12]} />
                <meshBasicMaterial color={WHITE} />
              </mesh>
              {/* brow */}
              <mesh position={[0, 0.2 + Math.abs(brow) * 0.03, 0.02]} rotation={[0, 0, Math.PI / 2 - s * brow]}>
                <capsuleGeometry args={[0.022, 0.14, 6, 12]} />
                <Mat color={SUN} rough={0.3} metal={0.2} />
              </mesh>
            </group>
          ))}
          {/* mouth: an arc that flips from frown to smile */}
          <group position={[0, -0.13, 0.095]} scale={[1, mouthY, 1]}>
            <mesh rotation={[0, 0, 0]}>
              <torusGeometry args={[0.1, 0.022 / Math.max(0.3, Math.abs(mouthY)), 10, 32, Math.PI]} />
              <Mat color={SUN} rough={0.3} metal={0.2} />
            </mesh>
          </group>
          {p.mouthOpen > 0.02 && (
            <mesh position={[0, -0.15, 0.09]} scale={[1, p.mouthOpen, 0.3]}>
              <sphereGeometry args={[0.07, 20, 20]} />
              <meshStandardMaterial color={NAVY_DEEP} />
            </mesh>
          )}
        </group>
      </group>

      {/* sweat drop */}
      {p.sweat > 0 && p.sweat < 1 && (
        <group position={[0.56, 1.75 - p.sweat * 0.5, 0.12]} scale={0.6 + Math.min(1, p.sweat * 4) * 0.4}>
          <mesh>
            <sphereGeometry args={[0.07, 24, 24]} />
            <meshPhysicalMaterial color={OCEAN} roughness={0.05} clearcoat={1} transparent opacity={0.85 * (1 - Math.max(0, p.sweat - 0.8) * 5)} />
          </mesh>
          <mesh position={[0, 0.075, 0]}>
            <coneGeometry args={[0.062, 0.12, 24]} />
            <meshPhysicalMaterial color={OCEAN} roughness={0.05} clearcoat={1} transparent opacity={0.85 * (1 - Math.max(0, p.sweat - 0.8) * 5)} />
          </mesh>
        </group>
      )}

      {/* arms + mitten hands */}
      {(["l", "r"] as const).map((k) => {
        const s = k === "l" ? -1 : 1;
        const sh = new THREE.Vector3(s * 0.5, 1.05, 0.02);
        const h = p.hands[k];
        return (
          <group key={k}>
            <Limb a={sh} b={h} r={0.045} color={NAVY_DEEP} />
            <mesh position={h}>
              <sphereGeometry args={[0.085, 20, 20]} />
              <Mat color={WHITE} rough={0.6} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/* ---------------- the Playbook (opens + pages flip) ---------------- */
const BW = 0.9;
const BH = 1.2;
const BD = 0.14;

const Playbook: React.FC<{ tex: Tex; open: number; flips: number[] }> = ({ tex, open, flips }) => {
  const pages = [tex.p1, tex.p2, tex.p3];
  return (
    // origin at the spine; shift so the closed book is centred and the open spread is centred
    <group position={[-BW / 2 * (1 - open), 0, 0]}>
      {/* back cover */}
      <RoundedBox args={[BW, BH, 0.03]} radius={0.012} position={[BW / 2, 0, -BD / 2]}>
        <Mat color={NAVY} />
      </RoundedBox>
      {/* page block */}
      <mesh position={[BW / 2 - 0.01, 0, -0.005]}>
        <boxGeometry args={[BW - 0.05, BH - 0.05, BD - 0.05]} />
        <Mat color={WHITE} rough={0.9} />
      </mesh>
      {/* last visible right-hand page */}
      <mesh position={[BW / 2 - 0.01, 0, BD / 2 - 0.024]}>
        <planeGeometry args={[BW - 0.06, BH - 0.06]} />
        <meshStandardMaterial map={tex.p4} roughness={0.9} />
      </mesh>
      {/* flipping pages, top first */}
      {pages.map((t, i) => {
        const fl = flips[i] ?? 0;
        const z = BD / 2 - 0.02 + (pages.length - i) * 0.002 + fl * i * 0.002;
        const bend = Math.sin(fl * Math.PI) * 0.25;
        return (
          <group key={i} position={[0, 0, z]} rotation={[0, -fl * Math.PI * 0.985, 0]}>
            <mesh position={[(BW - 0.06) / 2 + 0.01, 0, 0]} rotation={[0, bend * 0.3, 0]}>
              <planeGeometry args={[BW - 0.06, BH - 0.06]} />
              <meshStandardMaterial map={t} roughness={0.9} side={THREE.FrontSide} />
            </mesh>
            <mesh position={[(BW - 0.06) / 2 + 0.01, 0, -0.001]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[BW - 0.06, BH - 0.06]} />
              <meshStandardMaterial color={WHITE} roughness={0.9} />
            </mesh>
          </group>
        );
      })}
      {/* front cover, hinged at the spine */}
      <group position={[0, 0, BD / 2]} rotation={[0, -open * Math.PI * 0.99, 0]}>
        <RoundedBox args={[BW, BH, 0.03]} radius={0.012} position={[BW / 2, 0, 0]}>
          <Mat color={NAVY} />
        </RoundedBox>
        <mesh position={[BW / 2, 0, 0.0155]}>
          <planeGeometry args={[BW - 0.01, BH - 0.01]} />
          <meshStandardMaterial map={tex.cover} roughness={0.5} />
        </mesh>
      </group>
      {/* spine */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.03, BH, BD + 0.03]} />
        <Mat color={NAVY_DEEP} />
      </mesh>
    </group>
  );
};

/* ---------------- the gift ---------------- */
const Gift: React.FC<{ bow: number; lid: number; tex: Tex }> = ({ bow, lid, tex }) => (
  <group>
    <RoundedBox args={[1.1, 0.8, 1.0]} radius={0.05} position={[0, 0.4, 0]}>
      <Mat color={NAVY} rough={0.45} clear={0.5} />
    </RoundedBox>
    <RoundedBox args={[0.2, 0.82, 1.02]} radius={0.02} position={[0, 0.4, 0]}>
      <Mat color={SUN} rough={0.3} clear={0.6} />
    </RoundedBox>
    <RoundedBox args={[1.12, 0.82, 0.2]} radius={0.02} position={[0, 0.4, 0]}>
      <Mat color={SUN} rough={0.3} clear={0.6} />
    </RoundedBox>
    {/* tag */}
    <mesh position={[0.3, 0.5, 0.53]} rotation={[0, 0, -0.12]}>
      <planeGeometry args={[0.45, 0.25]} />
      <meshStandardMaterial map={tex.tag} transparent roughness={0.7} side={THREE.DoubleSide} />
    </mesh>
    {/* lid */}
    <group position={[-lid * 1.6, 0.86 + lid * 2.4 - lid * lid * 1.6, lid * 0.6]} rotation={[lid * 0.8, 0, lid * 2.2]}>
      <RoundedBox args={[1.2, 0.16, 1.1]} radius={0.04}>
        <Mat color={NAVY} rough={0.45} clear={0.5} />
      </RoundedBox>
      <RoundedBox args={[0.21, 0.17, 1.12]} radius={0.02}>
        <Mat color={SUN} rough={0.3} clear={0.6} />
      </RoundedBox>
      <RoundedBox args={[1.22, 0.17, 0.21]} radius={0.02}>
        <Mat color={SUN} rough={0.3} clear={0.6} />
      </RoundedBox>
      {/* bow */}
      <group position={[0, 0.2 + bow * 2.2, 0]} rotation={[0, bow * 4, bow * 0.6]} scale={1 - bow * 0.4}>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.2, 0.08, 0]} rotation={[0, 0, s * -0.55]}>
            <torusGeometry args={[0.18, 0.06, 20, 40]} />
            <Mat color={AMBER} rough={0.3} clear={0.8} />
          </mesh>
        ))}
        <mesh position={[0, 0.02, 0]}>
          <sphereGeometry args={[0.09, 20, 20]} />
          <Mat color={AMBER} rough={0.3} clear={0.8} />
        </mesh>
      </group>
    </group>
  </group>
);

/* ---------------- set: queue posts, desk, stamp ---------------- */
const Post: React.FC<{ x: number; z: number }> = ({ x, z }) => (
  <group position={[x, 0, z]}>
    <mesh position={[0, 0.03, 0]}>
      <cylinderGeometry args={[0.18, 0.2, 0.06, 32]} />
      <Mat color={SUN} rough={0.25} metal={0.6} />
    </mesh>
    <mesh position={[0, 0.5, 0]}>
      <cylinderGeometry args={[0.035, 0.035, 1.0, 16]} />
      <Mat color={SUN} rough={0.25} metal={0.6} />
    </mesh>
    <mesh position={[0, 1.02, 0]}>
      <sphereGeometry args={[0.06, 16, 16]} />
      <Mat color={SUN} rough={0.25} metal={0.6} />
    </mesh>
  </group>
);
const Rope: React.FC<{ a: [number, number, number]; b: [number, number, number] }> = ({ a, b }) => {
  const curve = useMemo(() => {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const M = A.clone().add(B).multiplyScalar(0.5);
    M.y -= 0.22;
    return new THREE.CatmullRomCurve3([A, M, B]);
  }, [a, b]);
  return (
    <mesh>
      <tubeGeometry args={[curve, 40, 0.03, 12, false]} />
      <Mat color={BRICK} rough={0.7} />
    </mesh>
  );
};

const DESK_X = 4.3;
const Desk: React.FC = () => (
  <group position={[DESK_X, 0, -0.2]}>
    <RoundedBox args={[2.4, 1.1, 1.0]} radius={0.05} position={[0, 0.55, 0]}>
      <Mat color={OCEAN} rough={0.5} />
    </RoundedBox>
    <RoundedBox args={[2.6, 0.08, 1.2]} radius={0.03} position={[0, 1.14, 0]}>
      <Mat color={WHITE} rough={0.4} clear={0.5} />
    </RoundedBox>
    <RoundedBox args={[2.2, 0.04, 0.02]} radius={0.01} position={[0, 0.85, 0.51]}>
      <Mat color={SUN} rough={0.3} metal={0.4} />
    </RoundedBox>
  </group>
);

const Stamp: React.FC = () => (
  <group>
    {/* rubber + base: face is at local y = 0, pointing down (-y) */}
    <RoundedBox args={[0.5, 0.06, 0.26]} radius={0.02} position={[0, 0.03, 0]}>
      <Mat color={BRICK} rough={0.8} />
    </RoundedBox>
    <RoundedBox args={[0.54, 0.12, 0.3]} radius={0.03} position={[0, 0.12, 0]}>
      <Mat color={NAVY} rough={0.4} clear={0.6} />
    </RoundedBox>
    <mesh position={[0, 0.32, 0]}>
      <cylinderGeometry args={[0.05, 0.07, 0.3, 24]} />
      <Mat color={NAVY_DEEP} rough={0.4} />
    </mesh>
    <mesh position={[0, 0.53, 0]}>
      <sphereGeometry args={[0.13, 32, 32]} />
      <Mat color={AMBER} rough={0.25} clear={1} />
    </mesh>
  </group>
);

/* ---------------- confetti (deterministic) ---------------- */
const CONF = new Array(60).fill(0).map((_, i) => {
  let s = i * 977 + 13;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return {
    vx: (r() - 0.5) * 4.5,
    vy: 3 + r() * 3.5,
    vz: (r() - 0.2) * 2.5,
    rs: [r() * 10, r() * 10, r() * 10],
    c: [SUN, AMBER, BRICK, OCEAN, NAVY, WHITE][i % 6],
    w: 0.06 + r() * 0.06,
  };
});
const Confetti: React.FC<{ t: number; origin: [number, number, number] }> = ({ t, origin }) => (
  <group position={origin}>
    {t > 0 &&
      CONF.map((c, i) => {
        const tt = t / 30;
        const y = c.vy * tt - 4.2 * tt * tt;
        if (y < -origin[1]) return null;
        return (
          <mesh key={i} position={[c.vx * tt, y, c.vz * tt]} rotation={[c.rs[0] * tt, c.rs[1] * tt, c.rs[2] * tt]}>
            <boxGeometry args={[c.w, c.w * 0.5, 0.01]} />
            <meshStandardMaterial color={c.c} side={THREE.DoubleSide} roughness={0.5} />
          </mesh>
        );
      })}
  </group>
);

/* ---------------- camera (keyframed) ---------------- */
type Cam = { pos: [number, number, number]; look: [number, number, number]; at: number };
const CAMS: Cam[] = [
  { at: 0, pos: [0.4, 1.9, 9.2], look: [0, 1.05, 0] },
  { at: 95, pos: [0.1, 1.6, 7.6], look: [0, 1.0, 0] },
  { at: 150, pos: [-0.3, 1.7, 8.4], look: [-0.5, 1.0, 0] },
  { at: 240, pos: [-0.4, 1.8, 8.2], look: [-0.4, 1.1, 0] },
  { at: 300, pos: [0, 1.05, 3.6], look: [0, 0.82, 0.7] },
  { at: 400, pos: [0.05, 1.0, 3.3], look: [0, 0.82, 0.7] },
  { at: 440, pos: [0, 1.4, 6.0], look: [0, 1.05, 0.3] },
  { at: 530, pos: [0, 1.4, 6.3], look: [0, 1.05, 0.3] },
  { at: 600, pos: [1.8, 1.6, 7.4], look: [1.8, 1.1, 0] },
  { at: 650, pos: [3.1, 1.6, 6.4], look: [3.1, 1.25, 0] },
  { at: 700, pos: [3.0, 1.55, 6.0], look: [3.0, 1.25, 0] },
  { at: 760, pos: [2.9, 1.7, 9.6], look: [2.9, 2.15, 0] },
  { at: 900, pos: [2.9, 1.7, 10.0], look: [2.9, 2.2, 0] },
];
const CameraRig: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  let i = 0;
  while (i < CAMS.length - 2 && f >= CAMS[i + 1].at) i++;
  const A = CAMS[i];
  const B = CAMS[i + 1];
  const t = e(f, A.at, B.at, 0, 1, inOut);
  const shake = f >= T.stampHit && f < T.stampHit + 10 ? Math.sin((f - T.stampHit) * 3) * 0.04 * (1 - (f - T.stampHit) / 10) : 0;
  camera.position.set(lerp(A.pos[0], B.pos[0], t) + shake, lerp(A.pos[1], B.pos[1], t) + shake * 0.5, lerp(A.pos[2], B.pos[2], t));
  camera.lookAt(lerp(A.look[0], B.look[0], t), lerp(A.look[1], B.look[1], t), lerp(A.look[2], B.look[2], t));
  return null;
};

/* ---------------- the whole 3D scene ---------------- */
const Scene: React.FC<{ tex: Tex }> = ({ tex }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  // --- passport movement
  const walkT = e(f, T.walk, T.walkEnd, 0, 1, Easing.bezier(0.45, 0, 0.55, 1));
  const x = walkT * PASS_END_X;
  const walking = f > T.walk && f < T.walkEnd;
  const walkPhase = walking ? (f - T.walk) * 0.42 : 0;
  const strutBob = walking ? Math.abs(Math.sin(walkPhase)) * 0.08 : 0;
  // hops: startled at "Next!", celebration at the end
  const hop1 = f >= T.jump && f < T.jump + 16 ? Math.sin(((f - T.jump) / 16) * Math.PI) * 0.55 : 0;
  const joyN = f >= T.joy ? Math.floor((f - T.joy) / 18) : -1;
  const hopJoy = f >= T.joy && joyN < 6 ? Math.sin((((f - T.joy) % 18) / 18) * Math.PI) * 0.4 : 0;
  const hop = hop1 + hopJoy + strutBob;
  // squash & stretch
  const land = (at: number) => (f >= at && f < at + 10 ? -0.14 * Math.sin(((f - at) / 10) * Math.PI) : 0);
  const stampSquash = f >= T.stampHit && f < T.stampHit + 12 ? -0.18 * Math.exp(-(f - T.stampHit) / 4) : 0;
  const squash = (hop1 > 0 ? 0.12 : 0) + land(T.jump + 16) + land(T.giftLand + 2) * 0.5 + stampSquash + (hopJoy > 0.05 ? 0.06 : 0);

  const nerv = interpolate(f, [0, 420, 520], [1, 0.7, 0], clamp);
  const tremble = f < T.walk ? nerv * (f > T.jump && f < T.jump + 40 ? 1.6 : 1) * (f >= 300 && f < 440 ? 0.3 : 1) : 0;
  const worry = interpolate(f, [0, 480, 530, T.stampHit, T.stampHit + 8], [1, 0.8, -0.4, -0.5, -1], clamp);
  // eyes
  const blinks = [60, 140, 215, 380, 545, 625, 760, 840];
  const blink = blinks.reduce((acc, b) => (f >= b && f < b + 6 ? Math.min(acc, Math.abs(f - b - 3) / 3) : acc), 1) * 0.95 + 0.05;
  let look: [number, number] = [Math.sin(f * 0.05) * 0.6, 0];
  if (f < 100) look = [Math.sin(f * 0.11) * 0.9, 0.1]; // darting
  else if (f < 150) look = [0, 0.2]; // wide-eyed at "Next!"
  else if (f < 250) look = [-0.9, -0.3]; // the gift
  else if (f < 300) look = [-0.4, 0.4]; // the flying book
  else if (f < 530) look = [Math.sin(f * 0.4) * 0.8, -0.8]; // reading
  else if (f < T.walkEnd) look = [0.9, 0];
  else if (f < T.stampHit) look = [0.4, 0.5];
  else look = [0, 0];
  const mouthOpen = f >= T.jump && f < T.jump + 30 ? 0.9 : f >= T.stampHit + 4 && f < 790 ? 0.7 : 0;
  const sweat = interpolate(f, [30, 96], [0, 1], clamp);
  const puff = e(f, T.confident, T.confident + 14, 0, 0.06, outExpo);
  const yaw = walking ? 0.45 : f >= T.walkEnd ? e(f, T.walkEnd, T.walkEnd + 10, 0.45, 0.25) : 0;
  const nod = f >= T.nod && f < T.nod + 14 ? Math.sin(((f - T.nod) / 14) * Math.PI * 2) * 0.03 : 0;

  // --- gift + book
  const giftIn = e(f, T.giftIn, T.giftLand, 0, 1, outExpo);
  const giftX = lerp(-5, -1.35, giftIn);
  const giftSpin = lerp(-1.4, -0.25, giftIn);
  const bow = e(f, T.bowPop, T.bowPop + 18, 0, 1, Easing.out(Easing.quad));
  const lid = e(f, T.lidPop, T.lidPop + 26, 0, 1, Easing.out(Easing.quad));
  const giftGone = e(f, 300, 330, 0, 1, inExpo);

  const bookS = spring({ frame: f - T.bookOut, fps, config: { damping: 14, mass: 0.9 } });
  const startPos = new THREE.Vector3(-1.35, 0.5, 0);
  const heldPos = new THREE.Vector3(x, 0.66 + hop + nod, 0.55);
  const arc = Math.sin(Math.min(1, bookS) * Math.PI) * 1.4;
  const bookPos = startPos.clone().lerp(heldPos, Math.min(1, bookS));
  bookPos.y += arc * (f < T.bookOut + 40 ? 1 : 0);
  const spinY = (1 - Math.min(1, bookS)) * Math.PI * 2;
  const open = e(f, T.bookOpen, T.bookOpen + 22, 0, 1) * (1 - e(f, T.bookClose, T.bookClose + 16, 0, 1));
  const flips = T.flip.map((fa) => e(f, fa, fa + 16, 0, 1, inOut) * (1 - e(f, T.bookClose - 6, T.bookClose + 6, 0, 1)));
  const bookScale = f < T.bookOut ? 0.3 : lerp(0.5, 0.8, Math.min(1, bookS));
  const holding = f >= T.bookOut + 22;
  const raise = e(f, T.joy, T.joy + 12, 0, 1, outExpo); // lift the book in triumph
  const bookUp = raise * 0.0;

  // hands: by the sides, or on the book edges
  const half = (BW * 0.8 * (1 + open)) / 2;
  const handsHold = {
    l: new THREE.Vector3(-half - 0.02, 0.36 + bookUp, 0.6),
    r: new THREE.Vector3(half + 0.02, 0.36 + bookUp, 0.6),
  };
  const swing = walking ? Math.sin(walkPhase) * 0.12 : 0;
  const handsDown = {
    l: new THREE.Vector3(-0.7, 0.62 + swing, 0.05),
    r: new THREE.Vector3(0.7, 0.62 - swing, 0.05),
  };
  const holdT = holding ? e(f, T.bookOut + 22, T.bookOut + 32, 0, 1) : 0;
  const hands = {
    l: handsDown.l.clone().lerp(handsHold.l, holdT),
    r: handsDown.r.clone().lerp(handsHold.r, holdT),
  };

  // --- stamp: rises off the desk, swings to the face, thumps, returns
  const stampHome = new THREE.Vector3(DESK_X - 0.6, 1.18, 0.0);
  const stampReady = new THREE.Vector3(PASS_END_X, 1.72, 0.95);
  const stampFace = new THREE.Vector3(PASS_END_X, 1.72, 0.22);
  let sp = stampHome.clone();
  let sRotX = 0;
  if (f >= T.stampUp && f < T.stampHit - 8) {
    const t = e(f, T.stampUp, T.stampHit - 8, 0, 1, inOut);
    sp = stampHome.clone().lerp(stampReady, t);
    sp.y += Math.sin(t * Math.PI) * 0.6;
    sRotX = -t * Math.PI / 2;
  } else if (f >= T.stampHit - 8 && f < T.stampBack) {
    const t = f < T.stampHit ? e(f, T.stampHit - 8, T.stampHit, 0, 1, Easing.in(Easing.cubic)) : 1 - e(f, T.stampHit + 3, T.stampBack, 0, 1, outExpo);
    sp = stampReady.clone().lerp(stampFace, t);
    sRotX = -Math.PI / 2;
  } else if (f >= T.stampBack) {
    const t = e(f, T.stampBack, T.stampBack + 20, 0, 1, inOut);
    sp = stampReady.clone().lerp(stampHome, t);
    sp.y += Math.sin(t * Math.PI) * 0.5;
    sRotX = -(1 - t) * Math.PI / 2;
  }
  const mark = f >= T.stampHit ? 1 : 0;

  const pose: Pose = {
    x,
    hop: hop + nod,
    squash,
    tremble,
    yaw,
    look,
    blink,
    worry,
    mouthOpen,
    sweat,
    walk: walkPhase,
    hands,
    mark,
    puff,
  };

  return (
    <>
      <CameraRig f={f} />
      <color attach="background" args={[WHITE]} />
      <hemisphereLight args={[WHITE, "#dde3ee", 0.9]} />
      <directionalLight position={[3, 7, 6]} intensity={1.6} />
      <directionalLight position={[-5, 3, 2]} intensity={0.5} />
      <Environment resolution={256} frames={1}>
        <Lightformer intensity={1.6} position={[0, 6, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[12, 6, 1]} />
        <Lightformer intensity={1.0} position={[-6, 2, 3]} rotation={[0, Math.PI / 2, 0]} scale={[6, 4, 1]} />
        <Lightformer intensity={0.8} position={[6, 2, 3]} rotation={[0, -Math.PI / 2, 0]} scale={[6, 4, 1]} />
      </Environment>

      {/* queue posts behind the hero */}
      <Post x={-1.0} z={-1.1} />
      <Post x={1.0} z={-1.1} />
      <Post x={-3.0} z={-1.1} />
      <Rope a={[-1.0, 0.95, -1.1]} b={[1.0, 0.95, -1.1]} />
      <Rope a={[-3.0, 0.95, -1.1]} b={[-1.0, 0.95, -1.1]} />

      <Desk />
      <group position={sp} rotation={[sRotX, 0, 0]}>
        <Stamp />
      </group>

      {/* gift */}
      <group position={[giftX, -giftGone * 1.2, 0.2]} rotation={[0, giftSpin, 0]} scale={1 - giftGone}>
        {giftGone < 1 && <Gift bow={bow} lid={lid} tex={tex} />}
      </group>

      {/* book */}
      {f >= T.bookOut && (
        <group position={bookPos} rotation={[0, spinY, 0]} scale={bookScale}>
          <Playbook tex={tex} open={open} flips={flips} />
        </group>
      )}

      <PassportGuy p={pose} tex={tex} f={f} />
      <Confetti t={f - T.stampHit - 2} origin={[PASS_END_X, 1.9, 0.3]} />

      <ContactShadows position={[x, 0, 0]} opacity={0.38} scale={14} blur={2.4} far={4} resolution={1024} color={NAVY_DEEP} />
    </>
  );
};

/* ---------------- 2D end card on top ---------------- */
const EndOverlay: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - T.end - 10, fps, config: { damping: 15 } });
  const line = (at: number) => ({
    opacity: e(f, at, at + 14, 0, 1, outExpo),
    transform: `translateY(${e(f, at, at + 14, 24, 0, outExpo)}px)`,
  });
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 230 }}>
      <Img src={staticFile("denvik-logo-tight.png")} style={{ width: 560, opacity: s, transform: `scale(${lerp(0.86, 1, s)})` }} />
      <div style={{ marginTop: 56, fontFamily: HEAD, fontWeight: 900, fontSize: 84, color: BRICK, letterSpacing: -2, ...line(V.n5 - 4) }}>
        Merry Christmas
      </div>
      <div style={{ marginTop: 20, display: "flex", gap: 18, alignItems: "center", ...line(V.n5 + 30) }}>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 28, letterSpacing: 4, color: NAVY }}>THE SCHENGEN VISA INTERVIEW PLAYBOOK</div>
      </div>
      <div
        style={{
          marginTop: 26,
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 30,
          letterSpacing: 6,
          padding: "14px 28px",
          background: NAVY,
          color: SUN,
          borderRadius: 10,
          ...line(V.n5 + 42),
        }}
      >
        LINK IN BIO
      </div>
    </AbsoluteFill>
  );
};

const Sfx: React.FC<{ at: number; src: string; volume?: number }> = ({ at, src, volume = 1 }) => (
  <Sequence from={at} layout="none">
    <Audio src={staticFile(src)} volume={volume} />
  </Sequence>
);

export const NervousPassport: React.FC<{ music?: string | null }> = ({ music }) => {
  const tex = useTextures();
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: WHITE }}>
      {tex && (
        <ThreeCanvas width={width} height={height} gl={{ antialias: true, toneMapping: THREE.NoToneMapping }} camera={{ fov: 30, position: [0, 1.6, 8] }}>
          <Scene tex={tex} />
        </ThreeCanvas>
      )}
      <EndOverlay />

      {music ? (
        <Audio
          src={staticFile(music)}
          volume={(fr) => interpolate(fr, [0, 15, 640, 680, 700, 860, 900], [0, 0.16, 0.16, 0.24, 0.28, 0.3, 0], clamp)}
        />
      ) : null}
      {(Object.keys(V) as (keyof typeof V)[]).map((k) => (
        <Sequence key={k} name={`Voice ${k}`} from={V[k]} layout="none">
          <Audio src={staticFile(`vo3/${k}.wav`)} volume={k.startsWith("o") ? 0.85 : 1} />
        </Sequence>
      ))}
      <Sfx at={T.jump} src="sfx/pop.mp3" volume={0.5} />
      <Sfx at={T.giftIn} src="sfx/whoosh.mp3" volume={0.4} />
      <Sfx at={T.giftLand - 2} src="sfx/impact-bass-1.mp3" volume={0.35} />
      <Sfx at={T.bowPop} src="sfx/pop.mp3" volume={0.55} />
      <Sfx at={T.lidPop} src="sfx/whoosh-short.mp3" volume={0.4} />
      <Sfx at={T.bookOut + 4} src="sfx/chime.mp3" volume={0.3} />
      {T.flip.map((fl) => (
        <Sfx key={fl} at={fl} src="sfx/whoosh-short.mp3" volume={0.22} />
      ))}
      <Sfx at={T.stampHit} src="sfx/impact-bass-1.mp3" volume={0.7} />
      <Sfx at={T.stampHit + 3} src="sfx/chime.mp3" volume={0.45} />
    </AbsoluteFill>
  );
};
