import React, { useEffect, useState } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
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

const NAVY = "#2F426C";
const NAVY_DEEP = "#22325A";
const OCEAN = "#155D8D";
const AMBER = "#E39801";
const SUN = "#FFCC00";
const BRICK = "#9E2314";
const WHITE = "#FFFFFF";
const PAPER = "#FBFAF7";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = Easing.bezier(0.65, 0, 0.35, 1);
const e = (f: number, a: number, b: number, from: number, to: number, ez = inOut) =>
  interpolate(f, [a, b], [from, to], { ...clamp, easing: ez });
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* ---------------- timing ---------------- */
export const V = { v1: 8, v2: 92, v3: 226, v4: 280, v5: 396, v6: 588 };
const T = {
  coverOpen: 18,
  s1: [40, 50, 92, 104, 116, 128],
  s1Fold: 180,
  turn1: 186,
  s2: [208, 214, 220],
  walk: [226, 266],
  approved: 274,
  s2Fold: 326,
  turn2: 332,
  s3: [354, 360, 366, 372],
  plane: [374, 524],
  s3Fold: 526,
  close: 534,
  end: 572,
};
const TURN = 28;

/* ---------------- textures ---------------- */
type Piece = { front: THREE.CanvasTexture; back: THREE.CanvasTexture; w: number; h: number };
type Tex = {
  cover: THREE.CanvasTexture;
  endpaper: THREE.CanvasTexture;
  leaf1Front: THREE.CanvasTexture;
  leaf1Back: THREE.CanvasTexture;
  leaf2Front: THREE.CanvasTexture;
  leaf2Back: THREE.CanvasTexture;
  base: THREE.CanvasTexture;
  intro: THREE.CanvasTexture;
  pieces: Record<string, Piece>;
};

const PX = 900; // pixels per world unit for pieces
const toTex = (cv: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const canvas = (w: number, h: number) => {
  const cv = document.createElement("canvas");
  cv.width = Math.round(w);
  cv.height = Math.round(h);
  return [cv, cv.getContext("2d")!] as const;
};
const spaced = (c: CanvasRenderingContext2D, text: string, x: number, y: number, sp: number, align: "center" | "left" = "center") => {
  const chars = text.split("");
  const widths = chars.map((ch) => c.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + sp * (chars.length - 1);
  let cx = align === "center" ? x - total / 2 : x;
  c.textAlign = "left";
  chars.forEach((ch, i) => {
    c.fillText(ch, cx, y);
    cx += widths[i] + sp;
  });
};

// A pop-up piece: drawn front, and a plain paper back with the same outline
const piece = (w: number, h: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void): Piece => {
  const W = w * PX, H = h * PX;
  const [cv, c] = canvas(W, H);
  draw(c, W, H);
  const [bv, b] = canvas(W, H);
  b.drawImage(cv, 0, 0);
  b.globalCompositeOperation = "source-in";
  b.fillStyle = "#F1EFEA";
  b.fillRect(0, 0, W, H);
  return { front: toTex(cv), back: toTex(bv), w, h };
};

const pagePrint = (draw: (c: CanvasRenderingContext2D, W: number, H: number) => void) => {
  const [cv, c] = canvas(880, 1200);
  c.fillStyle = PAPER;
  c.fillRect(0, 0, 880, 1200);
  draw(c, 880, 1200);
  return toTex(cv);
};

// --- little drawing helpers ---
const tree = (c: CanvasRenderingContext2D, x: number, base: number, h: number, col: string, lights = true) => {
  const w = h * 0.55;
  c.fillStyle = col;
  for (let i = 0; i < 3; i++) {
    const top = base - h + i * h * 0.22;
    const bw = w * (0.55 + i * 0.25);
    c.beginPath();
    c.moveTo(x, top);
    c.lineTo(x + bw / 2, top + h * 0.45);
    c.lineTo(x - bw / 2, top + h * 0.45);
    c.closePath();
    c.fill();
  }
  c.fillRect(x - h * 0.04, base - h * 0.12, h * 0.08, h * 0.12);
  if (lights) {
    c.fillStyle = SUN;
    for (let i = 0; i < 6; i++) {
      const yy = base - h * 0.75 + i * h * 0.1;
      const xx = x + Math.sin(i * 2.4) * w * 0.18 * (0.4 + i * 0.12);
      c.beginPath();
      c.arc(xx, yy, h * 0.025, 0, Math.PI * 2);
      c.fill();
    }
  }
};
const person = (c: CanvasRenderingContext2D, W: number, H: number, coat: string, confident: boolean) => {
  // a paper traveller with a scarf and a suitcase
  const cx = W * 0.42;
  const s = H / 100;
  c.fillStyle = NAVY_DEEP;
  // legs
  c.fillRect(cx - 7 * s, 62 * s, 5.5 * s, 34 * s);
  c.fillRect(cx + 1.5 * s, 62 * s, 5.5 * s, 34 * s);
  // coat
  c.fillStyle = coat;
  c.beginPath();
  c.moveTo(cx - 12 * s, 30 * s);
  c.quadraticCurveTo(cx, 24 * s, cx + 12 * s, 30 * s);
  c.lineTo(cx + 14 * s, 68 * s);
  c.lineTo(cx - 14 * s, 68 * s);
  c.closePath();
  c.fill();
  // head
  c.fillStyle = NAVY_DEEP;
  c.beginPath();
  c.arc(cx, 17 * s, 9 * s, 0, Math.PI * 2);
  c.fill();
  // scarf
  c.fillStyle = SUN;
  c.fillRect(cx - 9 * s, 27 * s, 18 * s, 5 * s);
  c.fillRect(cx + 3 * s, 29 * s, 5 * s, 16 * s);
  // arm to suitcase
  c.fillStyle = coat;
  c.save();
  c.translate(cx + 11 * s, 34 * s);
  c.rotate(confident ? -0.15 : 0.08);
  c.fillRect(-2.5 * s, 0, 6 * s, 30 * s);
  c.restore();
  // suitcase
  c.fillStyle = AMBER;
  const sx = cx + 12 * s;
  c.beginPath();
  c.roundRect(sx, 62 * s, 22 * s, 28 * s, 3 * s);
  c.fill();
  c.strokeStyle = AMBER;
  c.lineWidth = 2.5 * s;
  c.beginPath();
  c.roundRect(sx + 6 * s, 57 * s, 10 * s, 7 * s, 2 * s);
  c.stroke();
  c.fillStyle = BRICK;
  c.fillRect(sx, 72 * s, 22 * s, 3 * s);
  if (confident) {
    // little "ok" hand up
    c.fillStyle = coat;
    c.save();
    c.translate(cx - 11 * s, 34 * s);
    c.rotate(2.6);
    c.fillRect(-2.5 * s, 0, 6 * s, 26 * s);
    c.restore();
  } else {
    c.fillStyle = coat;
    c.fillRect(cx - 15 * s, 34 * s, 5.5 * s, 26 * s);
  }
};
const card = (lines: string[], accent: string, icon = "✓") =>
  piece(0.52, 0.56, (c, W, H) => {
    const ch = H * 0.42;
    // stick
    c.fillStyle = "#E3DED4";
    c.fillRect(W / 2 - 4, ch - 4, 8, H - ch + 4);
    c.fillStyle = WHITE;
    c.beginPath();
    c.roundRect(4, 4, W - 8, ch - 8, 26);
    c.fill();
    c.strokeStyle = "#E6E1D8";
    c.lineWidth = 3;
    c.stroke();
    c.fillStyle = accent;
    c.beginPath();
    c.arc(54, ch / 2, 30, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = WHITE;
    c.font = `900 42px ${HEAD}`;
    c.textAlign = "center";
    c.fillText(icon, 54, ch / 2 + 15);
    c.fillStyle = NAVY;
    c.textAlign = "left";
    c.font = `900 38px ${HEAD}`;
    lines.forEach((l, i) => c.fillText(l, 100, ch / 2 + 14 - (lines.length - 1) * 22 + i * 44));
  });

const buildTextures = (logo: HTMLImageElement): Tex => {
  const cover = pagePrint((c, W, H) => {
    c.fillStyle = NAVY;
    c.fillRect(0, 0, W, H);
    c.fillStyle = NAVY_DEEP;
    c.fillRect(0, 0, 46, H);
    c.strokeStyle = SUN;
    c.lineWidth = 5;
    c.beginPath();
    c.roundRect(84, 40, W - 124, H - 80, 16);
    c.stroke();
    c.fillStyle = WHITE;
    c.beginPath();
    c.arc(W / 2 + 20, 280, 110, 0, Math.PI * 2);
    c.fill();
    const lw = 150, lh = (logo.height / logo.width) * lw;
    c.drawImage(logo, W / 2 + 20 - lw / 2, 280 - lh / 2, lw, lh);
    c.textAlign = "center";
    c.fillStyle = SUN;
    c.font = `700 34px ${MONO}`;
    spaced(c, "THE", W / 2 + 20, 500, 16);
    c.textAlign = "center";
    c.font = `900 118px ${HEAD}`;
    c.fillText("SCHENGEN", W / 2 + 20, 620);
    c.fillStyle = WHITE;
    c.font = `800 60px ${HEAD}`;
    c.fillText("VISA APPLICATION", W / 2 + 20, 700);
    c.fillStyle = SUN;
    c.font = `900 136px ${HEAD}`;
    c.fillText("PLAYBOOK", W / 2 + 20, 840);
    c.fillStyle = WHITE;
    c.globalAlpha = 0.75;
    c.font = `500 30px ${MONO}`;
    spaced(c, "DENVIK TRAVELS", W / 2 + 20, 1080, 12);
  });
  // endpaper: ocean with a gold flight-path pattern
  const endpaper = pagePrint((c, W, H) => {
    c.fillStyle = OCEAN;
    c.fillRect(0, 0, W, H);
    c.strokeStyle = SUN;
    c.globalAlpha = 0.5;
    c.lineWidth = 3;
    c.setLineDash([14, 14]);
    for (let r = 0; r < 6; r++) {
      c.beginPath();
      c.moveTo(-40, 120 + r * 210);
      c.bezierCurveTo(W * 0.3, 20 + r * 210, W * 0.7, 220 + r * 210, W + 40, 100 + r * 210);
      c.stroke();
    }
    c.setLineDash([]);
    c.globalAlpha = 1;
    c.fillStyle = SUN;
    c.font = `700 30px ${MONO}`;
    spaced(c, "DENVIK TRAVELS", W / 2, H - 80, 12);
  });
  const leaf1Front = pagePrint((c, W, H) => {
    c.fillStyle = "#CADDEC";
    c.fillRect(0, 0, W, H);
    c.fillStyle = "#B9D1E5";
    c.fillRect(0, 340, W, 520);
  });
  const leaf1Back = pagePrint((c, W, H) => {
    c.fillStyle = "#F7DDAA";
    c.fillRect(0, 0, W, H);
    c.fillStyle = AMBER;
    c.font = `900 220px ${HEAD}`;
    c.textAlign = "left";
    c.fillText("02", 80, 300);
    c.fillStyle = NAVY;
    c.font = `900 92px ${HEAD}`;
    c.fillText("Walk in", 84, 420);
    c.fillText("ready", 84, 516);
    c.fillStyle = BRICK;
    c.fillRect(88, 560, 120, 12);
  });
  const leaf2Front = pagePrint((c, W, H) => {
    c.fillStyle = "#F7DDAA";
    c.fillRect(0, 0, W, H);
    c.fillStyle = "#F2CF8C";
    c.fillRect(0, 340, W, 520);
    c.fillStyle = BRICK;
    c.fillRect(120, 560, W - 240, 220); // rug
    c.fillStyle = SUN;
    c.fillRect(140, 580, W - 280, 6);
    c.fillRect(140, 754, W - 280, 6);
  });
  const leaf2Back = pagePrint((c, W, H) => {
    c.fillStyle = "#D3DAE8";
    c.fillRect(0, 0, W, H);
    c.fillStyle = OCEAN;
    c.font = `900 220px ${HEAD}`;
    c.textAlign = "left";
    c.fillText("03", 80, 1080);
  });
  const base = pagePrint((c, W, H) => {
    c.fillStyle = "#D3DAE8";
    c.fillRect(0, 0, W, H);
  });
  const intro = pagePrint((c, W, H) => {
    c.fillStyle = AMBER;
    c.font = `900 220px ${HEAD}`;
    c.textAlign = "left";
    c.fillText("01", 80, 420);
    c.fillStyle = NAVY;
    c.font = `900 92px ${HEAD}`;
    c.fillText("The", 84, 560);
    c.fillText("documents", 84, 656);
    c.fillStyle = BRICK;
    c.fillRect(88, 700, 120, 12);
    c.fillStyle = "#E4E8EF";
    [1, 0.9, 0.95, 0.7].forEach((w, i) => {
      c.beginPath();
      c.roundRect(88, 780 + i * 46, 640 * w, 16, 8);
      c.fill();
    });
  });

  // ---- pop-up pieces ----
  const pieces: Record<string, Piece> = {};
  pieces.facade = piece(0.86, 0.66, (c, W, H) => {
    const g = H * 0.24;
    c.fillStyle = NAVY;
    // pediment
    c.beginPath();
    c.moveTo(W * 0.06, g);
    c.lineTo(W / 2, 12);
    c.lineTo(W * 0.94, g);
    c.closePath();
    c.fill();
    c.fillRect(W * 0.06, g, W * 0.88, H - g);
    // columns
    c.fillStyle = WHITE;
    for (let i = 0; i < 6; i++) {
      const x = W * 0.14 + i * W * 0.142;
      c.fillRect(x, g + 40, W * 0.05, H - g - 90);
    }
    // door
    c.fillStyle = AMBER;
    c.beginPath();
    c.roundRect(W / 2 - 50, H - 190, 100, 190, [50, 50, 0, 0]);
    c.fill();
    // steps
    c.fillStyle = "#F1EFEA";
    c.fillRect(W * 0.03, H - 26, W * 0.94, 26);
    // flag
    c.fillStyle = NAVY_DEEP;
    c.fillRect(W / 2 - 3, -2, 6, 0);
    // EU-style ring of stars, generic
    c.fillStyle = SUN;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      c.beginPath();
      c.arc(W / 2 + Math.cos(a) * 34, g - 62 + Math.sin(a) * 34, 6, 0, Math.PI * 2);
      c.fill();
    }
  });
  pieces.traveller = piece(0.3, 0.42, (c, W, H) => person(c, W, H, OCEAN, false));
  pieces.travellerReady = piece(0.3, 0.42, (c, W, H) => person(c, W, H, OCEAN, true));
  pieces.q1 = card(["Valid passport"], AMBER);
  pieces.q2 = card(["Bank statements"], OCEAN);
  pieces.q3 = card(["Travel insurance"], BRICK);
  pieces.q4 = card(["Flight & hotel", "booking"], NAVY);
  pieces.officer = piece(0.5, 0.5, (c, W, H) => {
    const s = H / 100;
    const cx = W / 2;
    c.fillStyle = NAVY;
    c.beginPath();
    c.moveTo(cx - 30 * s, 100 * s);
    c.quadraticCurveTo(cx - 30 * s, 50 * s, cx, 48 * s);
    c.quadraticCurveTo(cx + 30 * s, 50 * s, cx + 30 * s, 100 * s);
    c.fill();
    c.fillStyle = NAVY_DEEP;
    c.beginPath();
    c.arc(cx, 34 * s, 13 * s, 0, Math.PI * 2);
    c.fill();
    // cap
    c.fillStyle = NAVY_DEEP;
    c.fillRect(cx - 15 * s, 17 * s, 30 * s, 8 * s);
    c.fillStyle = SUN;
    c.fillRect(cx - 15 * s, 23 * s, 30 * s, 2.5 * s);
    c.fillRect(cx - 18 * s, 25 * s, 36 * s, 2 * s);
  });
  pieces.desk = piece(0.74, 0.28, (c, W, H) => {
    c.fillStyle = OCEAN;
    c.fillRect(0, 22, W, H - 22);
    c.fillStyle = WHITE;
    c.fillRect(0, 0, W, 26);
    c.fillStyle = SUN;
    c.fillRect(30, 70, W - 60, 8);
    c.fillStyle = WHITE;
    c.font = `700 34px ${MONO}`;
    spaced(c, "VISAS", W / 2, 150, 14);
  });
  pieces.approved = piece(0.6, 0.3, (c, W, H) => {
    c.fillStyle = WHITE;
    c.beginPath();
    c.roundRect(4, 4, W - 8, H - 8, 22);
    c.fill();
    c.save();
    c.translate(W / 2, H / 2);
    c.rotate(-0.08);
    c.strokeStyle = BRICK;
    c.fillStyle = BRICK;
    c.lineWidth = 10;
    c.beginPath();
    c.roundRect(-W * 0.4, -H * 0.3, W * 0.8, H * 0.6, 18);
    c.stroke();
    c.font = `900 96px ${HEAD}`;
    c.textAlign = "center";
    c.fillText("APPROVED", 0, 34);
    c.restore();
    c.globalCompositeOperation = "destination-out";
    let s = 11;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 180; i++) {
      c.beginPath();
      c.arc(W * 0.12 + rnd() * W * 0.76, H * 0.22 + rnd() * H * 0.56, rnd() * 2.6 + 0.4, 0, Math.PI * 2);
      c.fill();
    }
  });

  // skyline layers across the whole spread (2.0 wide)
  pieces.skyBack = piece(2.06, 0.62, (c, W, H) => {
    c.fillStyle = OCEAN;
    const g = H;
    // canal houses (gables)
    const houses = [0.02, 0.07, 0.12, 0.17];
    houses.forEach((hx, i) => {
      const x = hx * W, w = 0.05 * W, h = (0.5 + (i % 2) * 0.12) * H;
      c.beginPath();
      c.moveTo(x, g);
      c.lineTo(x, g - h);
      c.lineTo(x + w * 0.2, g - h);
      c.lineTo(x + w * 0.2, g - h - 0.05 * H);
      c.lineTo(x + w * 0.5, g - h - 0.14 * H);
      c.lineTo(x + w * 0.8, g - h - 0.05 * H);
      c.lineTo(x + w * 0.8, g - h);
      c.lineTo(x + w, g - h);
      c.lineTo(x + w, g);
      c.fill();
    });
    // domes + spires
    const dome = (x: number, r: number, h: number) => {
      c.fillRect(x - r, g - h, r * 2, h);
      c.beginPath();
      c.arc(x, g - h, r, Math.PI, 0);
      c.fill();
      c.fillRect(x - 3, g - h - r - 50, 6, 50);
    };
    dome(0.33 * W, 70, 0.42 * H);
    const spire = (x: number, w: number, h: number) => {
      c.fillRect(x - w / 2, g - h * 0.6, w, h * 0.6);
      c.beginPath();
      c.moveTo(x - w / 2, g - h * 0.6);
      c.lineTo(x, g - h);
      c.lineTo(x + w / 2, g - h * 0.6);
      c.fill();
    };
    spire(0.47 * W, 70, 0.95 * H);
    spire(0.53 * W, 50, 0.75 * H);
    dome(0.7 * W, 90, 0.35 * H);
    houses.forEach((hx, i) => {
      const x = (0.8 + hx) * W, w = 0.045 * W, h = (0.45 + (i % 2) * 0.15) * H;
      c.fillRect(x, g - h, w, h);
      c.beginPath();
      c.moveTo(x, g - h);
      c.lineTo(x + w / 2, g - h - 0.1 * H);
      c.lineTo(x + w, g - h);
      c.fill();
    });
    c.fillRect(0, g - 0.18 * H, W, 0.18 * H);
    // lit windows
    c.fillStyle = SUN;
    for (let i = 0; i < 40; i++) {
      const x = ((i * 137) % 1000) / 1000 * W, y = g - 0.06 * H - ((i * 71) % 100) / 100 * 0.18 * H;
      c.fillRect(x, y, 10, 14);
    }
  });
  pieces.skyMid = piece(2.06, 0.86, (c, W, H) => {
    const g = H;
    c.fillStyle = NAVY;
    // tower (lattice silhouette)
    const tx = 0.2 * W, th = 0.98 * H;
    c.beginPath();
    c.moveTo(tx - 130, g);
    c.quadraticCurveTo(tx - 60, g - th * 0.35, tx - 12, g - th * 0.8);
    c.lineTo(tx - 4, g - th);
    c.lineTo(tx + 4, g - th);
    c.lineTo(tx + 12, g - th * 0.8);
    c.quadraticCurveTo(tx + 60, g - th * 0.35, tx + 130, g);
    c.lineTo(tx + 70, g);
    c.quadraticCurveTo(tx, g - 150, tx - 70, g);
    c.closePath();
    c.fill();
    c.fillRect(tx - 70, g - th * 0.32, 140, 14);
    c.fillRect(tx - 34, g - th * 0.58, 68, 10);
    // windmill
    const mx = 0.5 * W, mh = 0.62 * H;
    c.beginPath();
    c.moveTo(mx - 60, g);
    c.lineTo(mx - 36, g - mh);
    c.lineTo(mx + 36, g - mh);
    c.lineTo(mx + 60, g);
    c.fill();
    c.beginPath();
    c.moveTo(mx - 44, g - mh);
    c.lineTo(mx, g - mh - 50);
    c.lineTo(mx + 44, g - mh);
    c.fill();
    c.save();
    c.translate(mx, g - mh - 10);
    c.rotate(0.35);
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.fillRect(-7, 0, 14, 150);
      c.fillRect(7, 40, 40, 110);
    }
    c.restore();
    // arena arches
    const ax = 0.78 * W, aw = 420, ah = 0.42 * H;
    c.fillRect(ax - aw / 2, g - ah, aw, ah);
    c.globalCompositeOperation = "destination-out";
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 7; i++) {
        const x = ax - aw / 2 + 22 + i * 56;
        const y = g - ah + 26 + row * (ah / 3);
        c.beginPath();
        c.roundRect(x, y, 34, ah / 3 - 40, [17, 17, 0, 0]);
        c.fill();
      }
    }
    c.globalCompositeOperation = "source-over";
    // ground strip + small houses with warm windows
    c.fillRect(0, g - 40, W, 40);
    [0.36, 0.62, 0.95].forEach((hx) => {
      const x = hx * W;
      c.fillRect(x - 60, g - 150, 120, 150);
      c.beginPath();
      c.moveTo(x - 72, g - 150);
      c.lineTo(x, g - 220);
      c.lineTo(x + 72, g - 150);
      c.fill();
      c.fillStyle = SUN;
      c.fillRect(x - 36, g - 120, 24, 30);
      c.fillRect(x + 12, g - 120, 24, 30);
      c.fillStyle = NAVY;
    });
  });
  pieces.windmillSails = piece(0.42, 0.42, (c, W) => {
    c.fillStyle = NAVY_DEEP;
    c.translate(W / 2, W / 2);
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.fillRect(-8, 0, 16, W * 0.48);
      c.fillRect(8, W * 0.12, 44, W * 0.34);
    }
    c.beginPath();
    c.arc(0, 0, 18, 0, Math.PI * 2);
    c.fill();
  });
  pieces.skyFront = piece(2.06, 0.42, (c, W, H) => {
    const g = H;
    // snowy hills (white paper) with tree line
    c.fillStyle = WHITE;
    c.beginPath();
    c.moveTo(0, g);
    c.quadraticCurveTo(W * 0.15, g - H * 0.55, W * 0.32, g - H * 0.2);
    c.quadraticCurveTo(W * 0.5, g - H * 0.02, W * 0.68, g - H * 0.3);
    c.quadraticCurveTo(W * 0.85, g - H * 0.6, W, g - H * 0.15);
    c.lineTo(W, g);
    c.fill();
    c.strokeStyle = "#E3E7EE";
    c.lineWidth = 6;
    c.stroke();
    [0.05, 0.11, 0.24, 0.4, 0.58, 0.77, 0.86, 0.94].forEach((tx, i) => {
      tree(c, tx * W, g - 8, H * (0.62 + (i % 3) * 0.14), i % 2 ? OCEAN : NAVY, false);
    });
  });
  pieces.bigTree = piece(0.36, 0.6, (c, W, H) => {
    tree(c, W / 2, H - 4, H - 30, NAVY, false);
  });

  return { cover, endpaper, leaf1Front, leaf1Back, leaf2Front, leaf2Back, base, intro, pieces };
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

/* ---------------- book geometry ---------------- */
const W = 1.1; // page width (x)
const D = 1.5; // page depth (z)
const PAGE_Y = 0.09;
const POP_Y = 0.104;

// a flat sheet hinged at the spine; angle 0 = lying on the right, PI = lying on the left
const Sheet: React.FC<{
  angle: number;
  yRight: number;
  yLeft: number;
  front: THREE.Texture;
  back: THREE.Texture;
  thick?: number;
  color?: string;
}> = ({ angle, yRight, yLeft, front, back, thick = 0.004, color = PAPER }) => {
  const y = lerp(yRight, yLeft, angle / Math.PI);
  // a little lift/curl while turning
  const lift = Math.sin(angle) * 0.0;
  return (
    <group position={[0, y + lift, 0]} rotation={[0, 0, angle]}>
      <mesh position={[W / 2, thick / 2 + 0.0012, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial map={front} roughness={0.95} />
      </mesh>
      <mesh position={[W / 2, -thick / 2 - 0.0012, 0]} rotation={[Math.PI / 2, 0, Math.PI]} castShadow receiveShadow>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial map={back} roughness={0.95} />
      </mesh>
      <mesh position={[W / 2, 0, 0]}>
        <boxGeometry args={[W, thick, D]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
    </group>
  );
};

// pop-up piece standing on the page; rise 0 = folded flat backwards, 1 = upright
const Pop: React.FC<{ p: Piece; x: number; z: number; rise: number; ry?: number; lift?: number; scale?: number }> = ({
  p,
  x,
  z,
  rise,
  ry = 0,
  lift = 0,
  scale = 1,
}) => {
  if (rise <= 0.001) return null;
  return (
    <group position={[x, POP_Y + lift, z]} rotation={[0, ry, 0]} scale={scale}>
      <group rotation={[-(1 - rise) * Math.PI * 0.5, 0, 0]}>
        <mesh position={[0, p.h / 2, 0.001]} castShadow receiveShadow>
          <planeGeometry args={[p.w, p.h]} />
          <meshStandardMaterial map={p.front} alphaTest={0.5} roughness={0.9} />
        </mesh>
        <mesh position={[0, p.h / 2, -0.001]} rotation={[0, Math.PI, 0]} castShadow>
          <planeGeometry args={[p.w, p.h]} />
          <meshStandardMaterial map={p.back} alphaTest={0.5} roughness={0.95} />
        </mesh>
      </group>
    </group>
  );
};

/* ---------------- paper plane + flight path ---------------- */
const planeGeo = (() => {
  const g = new THREE.BufferGeometry();
  // nose at +x; two wings and a keel
  const v = new Float32Array([
    0.16, 0, 0, -0.1, 0, 0.09, -0.1, 0.0, 0.0, // left wing
    0.16, 0, 0, -0.1, 0.0, 0.0, -0.1, 0, -0.09, // right wing
    0.16, 0, 0, -0.1, 0.0, 0.0, -0.1, -0.045, 0.0, // keel
  ]);
  g.setAttribute("position", new THREE.BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
})();
const flightCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-1.4, 0.4, 0.5),
  new THREE.Vector3(-0.7, 0.62, 0.3),
  new THREE.Vector3(0.0, 0.7, 0.22),
  new THREE.Vector3(0.7, 0.66, 0.3),
  new THREE.Vector3(1.45, 0.9, 0.1),
]);
const PaperPlane: React.FC<{ t: number }> = ({ t }) => {
  if (t <= 0 || t >= 1) return null;
  const p = flightCurve.getPointAt(t);
  const tan = flightCurve.getTangentAt(t);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), tan);
  const bank = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.sin(t * Math.PI * 3) * 0.35);
  q.multiply(bank);
  // dashed trail
  const dashes = [];
  for (let i = 1; i < 26; i++) {
    const tt = t - i * 0.018;
    if (tt <= 0) break;
    const dp = flightCurve.getPointAt(tt);
    dashes.push(
      <mesh key={i} position={dp}>
        <sphereGeometry args={[0.008, 8, 8]} />
        <meshStandardMaterial color={AMBER} emissive={AMBER} emissiveIntensity={0.3} />
      </mesh>,
    );
  }
  return (
    <>
      <mesh geometry={planeGeo} position={p} quaternion={q} castShadow scale={1.9}>
        <meshStandardMaterial color={WHITE} emissive={WHITE} emissiveIntensity={0.6} side={THREE.DoubleSide} roughness={0.85} />
      </mesh>
      {dashes}
    </>
  );
};

/* ---------------- paper confetti (approved moment) ---------------- */
const CONF = new Array(46).fill(0).map((_, i) => {
  let s = i * 613 + 5;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return { vx: (r() - 0.5) * 1.6, vy: 1.6 + r() * 1.4, vz: (r() - 0.5) * 1.0, rs: [r() * 12, r() * 12, r() * 12], c: [SUN, AMBER, BRICK, OCEAN, NAVY][i % 5], w: 0.025 + r() * 0.02 };
});
const Confetti: React.FC<{ t: number; at: THREE.Vector3 }> = ({ t, at }) => (
  <group position={at}>
    {t > 0 &&
      t < 60 &&
      CONF.map((c, i) => {
        const tt = t / 30;
        const y = c.vy * tt - 2.4 * tt * tt;
        if (y < -at.y + POP_Y) return null;
        return (
          <mesh key={i} position={[c.vx * tt, y, c.vz * tt]} rotation={[c.rs[0] * tt, c.rs[1] * tt, c.rs[2] * tt]} castShadow>
            <planeGeometry args={[c.w, c.w * 0.6]} />
            <meshStandardMaterial color={c.c} side={THREE.DoubleSide} roughness={0.8} />
          </mesh>
        );
      })}
  </group>
);

/* ---------------- camera ---------------- */
type Cam = { at: number; pos: [number, number, number]; look: [number, number, number] };
const CAMS: Cam[] = [
  { at: 0, pos: [0.05, 3.7, 1.9], look: [0, 0, -0.05] },
  { at: 16, pos: [0, 3.45, 1.85], look: [0, 0, -0.05] },
  { at: 56, pos: [0.55, 1.5, 3.0], look: [0.55, 0.3, -0.12] },
  { at: 178, pos: [0.56, 1.3, 2.75], look: [0.56, 0.32, -0.12] },
  { at: 200, pos: [0.0, 3.5, 1.35], look: [0, 0, -0.05] },
  { at: 224, pos: [-0.15, 1.3, 2.9], look: [-0.05, 0.3, -0.05] },
  { at: 276, pos: [0.42, 1.35, 2.95], look: [0.42, 0.3, -0.05] },
  { at: 324, pos: [0.45, 1.25, 2.75], look: [0.45, 0.3, -0.05] },
  { at: 348, pos: [0, 3.5, 1.35], look: [0, 0, -0.05] },
  { at: 378, pos: [-0.75, 0.62, 1.85], look: [-0.55, 0.45, -0.3] },
  { at: 528, pos: [0.75, 0.66, 1.85], look: [0.55, 0.48, -0.3] },
  { at: 546, pos: [0.2, 1.9, 3.2], look: [0.1, 0.2, 0] },
  { at: 584, pos: [0, 4.5, 1.5], look: [0, 0, -0.72] },
  { at: 720, pos: [0, 4.35, 1.45], look: [0, 0, -0.72] },
];
const CameraRig: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  let i = 0;
  while (i < CAMS.length - 2 && f >= CAMS[i + 1].at) i++;
  const A = CAMS[i];
  const B = CAMS[i + 1];
  const t = e(f, A.at, B.at, 0, 1, inOut);
  camera.position.set(lerp(A.pos[0], B.pos[0], t), lerp(A.pos[1], B.pos[1], t), lerp(A.pos[2], B.pos[2], t));
  camera.lookAt(lerp(A.look[0], B.look[0], t), lerp(A.look[1], B.look[1], t), lerp(A.look[2], B.look[2], t));
  return null;
};

/* ---------------- the scene ---------------- */
const popRise = (f: number, at: number, fps: number) => spring({ frame: f - at, fps, config: { damping: 11, mass: 0.7, stiffness: 120 } });

const Scene: React.FC<{ tex: Tex }> = ({ tex }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const P = tex.pieces;

  // sheet angles (0 right .. PI left), closing brings everything back
  const closeT = e(f, T.close, T.close + 40, 0, 1, inOut);
  const coverA = e(f, T.coverOpen, T.coverOpen + 32, 0, Math.PI) * (1 - e(f, T.close + 6, T.close + 44, 0, 1, inOut));
  const leaf1A = e(f, T.turn1, T.turn1 + TURN, 0, Math.PI) * (1 - e(f, T.close + 3, T.close + 42, 0, 1, inOut));
  const leaf2A = e(f, T.turn2, T.turn2 + TURN, 0, Math.PI) * (1 - closeT);
  const open = coverA / Math.PI; // left page block grows as the book opens
  const shift = -(W / 2) * (1 - Math.min(1, open * 1.05));

  // pop-up states: rise in, fold away before each turn
  const fold1 = 1 - e(f, T.s1Fold, T.s1Fold + 9, 0, 1);
  const fold2 = 1 - e(f, T.s2Fold, T.s2Fold + 9, 0, 1);
  const fold3 = 1 - e(f, T.s3Fold, T.s3Fold + 9, 0, 1);
  const r = (at: number, fold: number) => Math.min(1.08, popRise(f, at, fps)) * fold;

  const walk = e(f, T.walk[0], T.walk[1], 0, 1, Easing.bezier(0.4, 0, 0.6, 1));
  const step = f > T.walk[0] && f < T.walk[1] ? Math.abs(Math.sin((f - T.walk[0]) * 0.35)) * 0.025 : 0;
  const approvedRise = popRise(f, T.approved, fps);
  const planeT = e(f, T.plane[0], T.plane[1], 0, 1, Easing.bezier(0.3, 0, 0.6, 1));

  return (
    <>
      <CameraRig f={f} />
      <color attach="background" args={[WHITE]} />
      <hemisphereLight args={[WHITE, "#e8ebf0", 1.1]} />
      <directionalLight
        position={[-1.6, 4.2, 2.4]}
        intensity={1.7}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-2.2}
        shadow-camera-right={2.2}
        shadow-camera-top={2.2}
        shadow-camera-bottom={-2.2}
        shadow-camera-near={0.5}
        shadow-camera-far={10}
        shadow-radius={6}
      />
      <directionalLight position={[3, 2, 3]} intensity={0.35} />
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={1.2} position={[0, 5, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[10, 6, 1]} />
        <Lightformer intensity={0.6} position={[-5, 2, 3]} rotation={[0, Math.PI / 2, 0]} scale={[6, 4, 1]} />
      </Environment>

      <group position={[shift, 0, 0]}>
        {/* back cover + right page block */}
        <mesh position={[W / 2 + 0.01, 0.015, 0]} castShadow receiveShadow>
          <boxGeometry args={[W + 0.04, 0.03, D + 0.05]} />
          <meshStandardMaterial color={NAVY} roughness={0.6} />
        </mesh>
        <mesh position={[W / 2, 0.06, 0]} castShadow receiveShadow>
          <boxGeometry args={[W - 0.01, 0.06, D - 0.02]} />
          <meshStandardMaterial color={PAPER} roughness={0.95} />
        </mesh>
        <mesh position={[W / 2, PAGE_Y + 0.0005, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[W - 0.01, D - 0.02]} />
          <meshStandardMaterial map={tex.base} roughness={0.95} />
        </mesh>
        {/* left page block (appears as the cover opens) */}
        {open > 0.5 && (
          <group position={[-W / 2, 0.023, 0]} scale={[1, Math.min(1, (open - 0.5) * 2), 1]}>
            <mesh position={[0, 0.034, 0]} receiveShadow castShadow>
              <boxGeometry args={[W - 0.01, 0.068, D - 0.02]} />
              <meshStandardMaterial color={PAPER} roughness={0.95} />
            </mesh>
            <mesh position={[0, 0.0685, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[W - 0.01, D - 0.02]} />
              <meshStandardMaterial map={tex.intro} roughness={0.95} />
            </mesh>
          </group>
        )}

        {/* sheets: heights swap so the most recently turned sheet sits on top on each side */}
        <Sheet angle={leaf2A} yRight={0.092} yLeft={0.1} front={tex.leaf2Front} back={tex.leaf2Back} />
        <Sheet angle={leaf1A} yRight={0.096} yLeft={0.096} front={tex.leaf1Front} back={tex.leaf1Back} />
        {/* cover (board) */}
        <Sheet angle={coverA} yRight={0.103} yLeft={0.012} front={tex.cover} back={tex.endpaper} thick={0.022} color={NAVY} />

        {/* ---- spread 1 (right page): the interview ---- */}
        <Pop p={P.facade} x={0.55} z={-0.5} rise={r(T.s1[0], fold1)} />
        <Pop p={P.traveller} x={0.32} z={0.26} rise={r(T.s1[1], fold1)} />
        <Pop p={P.q1} x={0.72} z={-0.24} rise={r(T.s1[2], fold1)} ry={-0.2} scale={0.8} lift={0.3} />
        <Pop p={P.q2} x={0.82} z={-0.04} rise={r(T.s1[3], fold1)} ry={-0.3} scale={0.76} lift={0.17} />
        <Pop p={P.q3} x={0.7} z={0.16} rise={r(T.s1[4], fold1)} ry={-0.22} scale={0.72} lift={0.06} />
        <Pop p={P.q4} x={0.84} z={0.38} rise={r(T.s1[5], fold1)} ry={-0.3} scale={0.66} />

        {/* ---- spread 2: walk in ready ---- */}
        {f > T.turn1 + 20 && f < T.turn2 + 10 && (
          <>
            <Pop p={P.travellerReady} x={lerp(-0.55, 0.16, walk)} z={0.14} rise={r(T.s2[0], fold2)} lift={step} />
            <Pop p={P.officer} x={0.64} z={-0.36} rise={r(T.s2[1], fold2)} lift={0.12} />
            <Pop p={P.desk} x={0.64} z={-0.14} rise={r(T.s2[2], fold2)} scale={0.85} />
            <Pop p={P.approved} x={0.62} z={0.34} rise={Math.min(1.1, approvedRise) * fold2} ry={-0.12} scale={0.8} />
            <Confetti t={f - T.approved} at={new THREE.Vector3(0.62, 0.3, 0.34)} />
          </>
        )}

        {/* ---- spread 3: Europe is waiting ---- */}
        {f > T.turn2 + 20 && (
          <>
            <Pop p={P.skyBack} x={0} z={-0.58} rise={r(T.s3[0], fold3)} />
            <Pop p={P.skyMid} x={0} z={-0.3} rise={r(T.s3[1], fold3)} />
            <Pop p={P.skyFront} x={0} z={0.02} rise={r(T.s3[2], fold3)} />
            <Pop p={P.bigTree} x={0.62} z={0.4} rise={r(T.s3[3], fold3)} />
            <Pop p={P.bigTree} x={-0.7} z={0.36} rise={r(T.s3[3] + 6, fold3)} scale={0.8} />
            <PaperPlane t={planeT} />
          </>
        )}
      </group>

      <ContactShadows position={[0, -0.001, 0]} opacity={0.45} scale={6} blur={2.2} far={1.2} resolution={1024} color={NAVY_DEEP} />
    </>
  );
};

/* ---------------- end card overlay ---------------- */
const EndOverlay: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - T.end, fps, config: { damping: 15 } });
  const line = (at: number) => ({
    opacity: e(f, at, at + 12, 0, 1, outExpo),
    transform: `translateY(${e(f, at, at + 12, 24, 0, outExpo)}px)`,
  });
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 170 }}>
      <Img src={staticFile("denvik-logo-tight.png")} style={{ width: 420, opacity: s, transform: `scale(${lerp(0.88, 1, s)})` }} />
      <div
        style={{
          marginTop: 34,
          width: 860,
          textAlign: "center",
          fontFamily: HEAD,
          fontWeight: 700,
          fontSize: 40,
          lineHeight: 1.25,
          color: NAVY,
          ...line(V.v5 + 8 > T.end ? V.v5 : T.end + 6),
        }}
      >
        A free guide to the documents and requirements Nigerian tourists need for a Schengen visa.
      </div>
      <div
        style={{
          marginTop: 30,
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 34,
          letterSpacing: 5,
          padding: "18px 34px",
          background: NAVY,
          color: SUN,
          borderRadius: 12,
          ...line(V.v6 - 4),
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

export const PopupBookGuide: React.FC<{ music?: string | null }> = ({ music }) => {
  const tex = useTextures();
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: WHITE }}>
      {tex && (
        <ThreeCanvas
          width={width}
          height={height}
          shadows="soft"
          gl={{ antialias: true, toneMapping: THREE.NoToneMapping }}
          camera={{ fov: 40, near: 0.05, far: 50, position: [0, 3.5, 1.7] }}
        >
          <Scene tex={tex} />
        </ThreeCanvas>
      )}
      <EndOverlay />

      {music ? (
        <Audio src={staticFile(music)} volume={(fr) => interpolate(fr, [0, 6, 690, 720], [0, 0.28, 0.28, 0], clamp)} />
      ) : null}
      {(Object.keys(V) as (keyof typeof V)[]).map((k) => (
        <Sequence key={k} name={`Voice ${k}`} from={V[k]} layout="none">
          <Audio src={staticFile(`vo6/${k}.wav`)} />
        </Sequence>
      ))}
      <Sfx at={T.coverOpen} src="sfx/paper-turn.wav" volume={0.45} />
      {[...T.s1, ...T.s2, ...T.s3].map((a, i) => (
        <Sfx key={`p${i}`} at={a} src={i % 2 ? "sfx/paper-pop.wav" : "sfx/paper-pop2.wav"} volume={0.35} />
      ))}
      <Sfx at={T.turn1} src="sfx/paper-turn.wav" volume={0.45} />
      <Sfx at={T.turn2} src="sfx/paper-turn.wav" volume={0.45} />
      <Sfx at={T.approved} src="sfx/impact-bass-1.mp3" volume={0.4} />
      <Sfx at={T.approved + 2} src="sfx/chime.mp3" volume={0.35} />
      <Sfx at={T.plane[0]} src="sfx/whoosh.mp3" volume={0.3} />
      <Sfx at={T.close} src="sfx/paper-turn.wav" volume={0.45} />
      <Sfx at={T.close + 40} src="sfx/paper-pop.wav" volume={0.5} />
    </AbsoluteFill>
  );
};
