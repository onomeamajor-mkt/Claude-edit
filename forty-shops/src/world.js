// The street: 40 coffee shops, one customer, 100 people. Every frame is a pure function of t.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { T } from "./times.js";

const W = 1080, H = 1920;
const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const prog = (t, a, d) => clamp((t - a) / d);
const smooth = (x) => x * x * (3 - 2 * x);
const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const outExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const outBack = (x) => 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2);
const C = (h) => new THREE.Color(h);

const PAL = ["#2f8f9d", "#f2b632", "#f7ead0", "#3d6bd6", "#8ccfb4", "#f3a7b5", "#e98b3a", "#6d5bb8", "#c9dfe8", "#4d9e5e"];
const TRIM = ["#f7ead0", "#ffffff", "#24425c", "#f7ead0", "#ffffff", "#7a3350"];
const NAMES = ["CAFÉ", "ESPRESSO", "COFFEE", "ROASTERS", "THE CUP", "BREW BAR", "BEANS", "MOCHA", "LATTE", "DRIP", "GRIND", "CREMA", "THE MUG", "POUR OVER", "ARABICA", "FLAT WHITE"];
const YOU = 25; // right-hand row, sixth from the front
const CORAL = "#ff4a2e";

/* ---------- geometry kit ---------- */
class Kit {
  constructor() { this.g = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute("uv");
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    const c = C(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute("color", new THREE.BufferAttribute(a, 3));
    this.g.push(g); return this;
  }
  box(w, h, d, x, y, z, color, r = 0, rx = 0, ry = 0, rz = 0) {
    return this.add(r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz);
  }
  cyl(r1, r2, h, x, y, z, color, seg = 18, rx = 0, rz = 0) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), color, x, y, z, rx, 0, rz); }
  done() { return mergeGeometries(this.g); }
}
const canvasTex = (w, h, draw) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const FONT = '800 %px "Bricolage Grotesque"';
const fnt = (px) => FONT.replace("%", px);

function interiorTex(seed) {
  return canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#ffe2a0"); gr.addColorStop(0.55, "#ffbe5c"); gr.addColorStop(1, "#d9772c");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(120,55,20,.55)"; // shelves with cups
    for (let r = 0; r < 2; r++) { const y = 120 + r * 62; g.fillRect(40, y, w - 80, 7);
      for (let i = 0; i < 12; i++) { const hh = 14 + hash(seed + i * 3 + r * 40) * 26, ww = 14 + hash(seed + i + r) * 10; g.fillRect(52 + i * 35, y - hh, ww, hh); } }
    g.fillStyle = "rgba(95,38,14,.85)"; g.fillRect(0, 282, w, 102); // counter
    g.fillStyle = "rgba(80,32,14,.9)"; g.fillRect(300, 214, 120, 70); g.fillRect(316, 198, 88, 18); // machine
    g.beginPath(); g.arc(150 + hash(seed) * 70, 214, 23, 0, 7); g.fill(); g.fillRect(118 + hash(seed) * 70, 236, 64, 60); // barista
    for (let i = 0; i < 3; i++) { const x = 100 + i * 156; g.fillStyle = "rgba(90,40,16,.8)"; g.fillRect(x - 1.5, 0, 3, 46);
      g.fillStyle = "#fffbe6"; g.beginPath(); g.arc(x, 58, 17, 0, 7); g.fill(); }
  });
}
const upperTex = (seed) => canvasTex(128, 160, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#ffd98c"); gr.addColorStop(1, "#f29a3f"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(150,62,30,.55)"; const k = 18 + hash(seed) * 14; g.fillRect(0, 0, k, h); g.fillRect(w - k, 0, k, h);
  g.fillStyle = "rgba(110,45,20,.6)"; if (hash(seed + 5) > 0.5) { g.beginPath(); g.arc(64, 142, 26, 0, 7); g.fill(); }
});
const signTex = (txt, bg, fg, w = 768, h = 144) => canvasTex(w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
  let px = 118; g.font = fnt(px); while (g.measureText(txt).width > w - 70) { px -= 4; g.font = fnt(px); } g.fillText(txt, w / 2, h / 2 + 6);
});

/* ---------- one shop, facing +z, front at z=0 ---------- */
const LOT = 4.6, D = 5;
function buildShop(i) {
  const you = i === YOU, r = (k) => hash(i * 17 + k);
  const w = LOT - 0.12, floors = you ? 1 : 1 + Math.floor(r(1) * 2.2), base = 3.7;
  const h = base + floors * 2.15 + 0.5;
  const col = you ? CORAL : PAL[(i * 7 + Math.floor(i / 10)) % PAL.length];
  const trim = you ? "#fff3dc" : TRIM[Math.floor(r(2) * TRIM.length)];
  const aw = you ? CORAL : ["#e4572e", "#24425c", "#2a9d8f", "#d1495b", "#33658a", "#5b8e4a"][Math.floor(r(3) * 6)];
  const k = new Kit();
  k.box(w, h, D, 0, h / 2, -D / 2, col, 0.05);
  k.box(w + 0.14, 0.26, 0.4, 0, base, 0.02, trim, 0.05);
  k.box(w + 0.18, 0.3, D + 0.24, 0, h, -D / 2, trim, 0.07);
  k.box(w - 0.3, 0.1, D - 0.3, 0, h + 0.16, -D / 2, "#8a7f8f");
  // shopfront frame
  const front = you ? "#5a1f1a" : ["#24425c", "#3b2a3f", "#1f4d47", "#5b3a29"][Math.floor(r(4) * 4)];
  k.box(w - 0.3, 2.75, 0.14, 0, 1.4, 0.03, front, 0.04);
  k.box(2.55, 0.14, 0.34, -0.62, 0.62, 0.14, trim, 0.03);
  k.box(0.07, 1.75, 0.08, -0.62, 1.55, 0.15, front);
  k.box(1.0, 0.2, 0.5, 1.32, 0.1, 0.28, "#cbbfc4", 0.03);
  k.cyl(0.035, 0.035, 0.36, 1.02, 1.2, 0.2, "#f2c14e", 8);
  // awning
  const slats = 9, sw = (w - 0.1) / slats;
  for (let s = 0; s < slats; s++) {
    const c = s % 2 ? "#fff6e6" : aw, x = -w / 2 + 0.05 + sw * (s + 0.5);
    k.box(sw, 0.07, 1.25, x, 2.86, 0.62, c, 0, 0.42);
    k.add(new THREE.CylinderGeometry(sw / 2, sw / 2, 0.05, 12, 1, false, -Math.PI / 2, Math.PI), c, x, 2.62, 1.19, Math.PI / 2, 0, 0);
  }
  // upper windows
  const upper = [], ug = [];
  for (let f = 0; f < floors; f++) for (let c = 0; c < 3; c++) {
    const x = (c - 1) * 1.36, y = base + 1.25 + f * 2.15;
    k.box(1.02, 1.42, 0.12, x, y, 0.02, trim, 0.03); k.box(1.16, 0.12, 0.3, x, y - 0.74, 0.1, trim, 0.03);
    if (!you && r(20 + f * 3 + c) > 0.6) for (let p = 0; p < 4; p++) k.add(new THREE.IcosahedronGeometry(0.13, 0), p % 2 ? "#e85d75" : "#4d9e5e", x - 0.36 + p * 0.24, y - 0.6, 0.2);
    const g = new THREE.PlaneGeometry(0.8, 1.2); g.translate(x, y, 0.09); upper.push(g); ug.push([x, y]);
    k.box(0.045, 1.2, 0.05, x, y, 0.1, trim); k.box(0.8, 0.045, 0.05, x, y + 0.12, 0.1, trim);
  }
  // roof
  const ry = h + 0.2;
  if (you) { // the giant cup is yours alone
    k.cyl(1.05, 0.78, 1.45, 0, ry + 0.95, -1.7, "#fff3dc", 30); k.cyl(0.95, 0.95, 0.06, 0, ry + 1.66, -1.7, "#5b2e1a", 30);
    k.add(new THREE.TorusGeometry(0.42, 0.12, 10, 22), "#fff3dc", 1.12, ry + 1.0, -1.7);
    k.cyl(1.45, 1.2, 0.14, 0, ry + 0.16, -1.7, CORAL, 30);
  } else {
    const kind = Math.floor(r(6) * 4);
    if (kind === 0) { const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.1, 0); s.lineTo(0, 1.5); s.lineTo(w / 2 + 0.1, 0); k.add(new THREE.ExtrudeGeometry(s, { depth: D + 0.2, bevelEnabled: false }), ["#a8443a", "#54607d", "#7c4a5c"][Math.floor(r(7) * 3)], 0, ry - 0.05, -D - 0.1); }
    if (kind === 1) { k.cyl(0.62, 0.62, 1.1, -0.9, ry + 1.05, -3, "#b98a5e", 16); k.cyl(0.02, 0.75, 0.5, -0.9, ry + 1.85, -3, "#54607d", 16); for (const a of [0, 1, 2, 3]) k.cyl(0.05, 0.05, 0.6, -0.9 + (a % 2 ? 0.4 : -0.4), ry + 0.25, -3 + (a > 1 ? 0.4 : -0.4), "#54404a", 6); }
    if (kind === 2) { k.box(1.3, 0.8, 1.1, 0.8, ry + 0.4, -2.2, "#c8ccd4", 0.06); k.box(0.9, 0.6, 0.9, -1, ry + 0.3, -3.4, "#aab2bf", 0.06); }
    if (kind === 3) { for (let p = 0; p < 6; p++) k.add(new THREE.IcosahedronGeometry(0.42 + r(40 + p) * 0.25, 1), ["#4d9e5e", "#6fb36a", "#3b8452"][p % 3], -1.5 + p * 0.6, ry + 0.4, -1 - r(50 + p) * 2.5); }
    k.box(0.5, 1.1, 0.5, r(8) > 0.5 ? 1.5 : -1.5, ry + 0.6, -4, "#a8574a", 0.04);
  }
  // pavement life
  if (!you && r(9) > 0.45 && !(i >= 3 && i <= 7)) { const c = ["#e4572e", "#f2b632", "#2a9d8f", "#f3a7b5"][Math.floor(r(10) * 4)];
    k.cyl(0.42, 0.42, 0.06, -1.1, 0.95, 2.0, "#fff6e6"); k.cyl(0.04, 0.04, 2.3, -1.1, 1.15, 2.0, "#54404a", 8); k.cyl(0.04, 0.98, 0.5, -1.1, 2.4, 2.0, c, 8);
    k.cyl(0.2, 0.2, 0.5, -1.75, 0.3, 2.05, c, 12); k.cyl(0.2, 0.2, 0.5, -0.45, 0.3, 2.05, c, 12); }
  for (const s of [-1, 1]) if (you || r(12 + s) > 0.4) { k.cyl(0.24, 0.17, 0.45, s * 2.0, 0.25, 0.55, "#c4694a", 12); k.add(new THREE.IcosahedronGeometry(0.34, 1), "#4d9e5e", s * 2.0, 0.72, 0.55); }

  const grp = new THREE.Group();
  const lit = { value: 0 }, base0 = { value: 1 };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
  mat.onBeforeCompile = (s) => { // warm wash from the shop's own light, falling off up the facade
    s.uniforms.uLit = lit;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vL;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvL=position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vL;uniform float uLit;")
      .replace("#include <emissivemap_fragment>", "float wf=exp(-pow(max(0.,vL.y-2.2)*.30,2.))*smoothstep(-1.2,.0,vL.z)+.22*smoothstep(-6.,1.,vL.z);totalEmissiveRadiance+=vColor.rgb*vec3(1.,.72,.42)*uLit*wf;");
  };
  mat.customProgramCacheKey = () => "shop";
  const body = new THREE.Mesh(k.done(), mat); body.castShadow = body.receiveShadow = true; grp.add(body);
  const glowMat = (map) => new THREE.MeshBasicMaterial({ map });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.72), glowMat(interiorTex(i + 1))); win.position.set(-0.62, 1.55, 0.11); grp.add(win);
  const dt = win.material.map.clone(); dt.repeat.set(0.3, 0.9); dt.offset.set(0.62, 0.1); dt.needsUpdate = true;
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 1.95), glowMat(dt)); door.position.set(1.32, 1.22, 0.11); grp.add(door);
  const upMeshes = [];
  if (you) upper.forEach((g, j) => { const m = new THREE.Mesh(g, glowMat(upperTex(j + 3))); grp.add(m); upMeshes.push(m); });
  else { const m = new THREE.Mesh(mergeGeometries(upper), glowMat(upperTex(i))); grp.add(m); upMeshes.push(m); }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(you ? 4.2 : 3.3, you ? 0.79 : 0.62), glowMat(signTex(you ? "YOUR SHOP" : NAMES[(i * 5 + 3) % NAMES.length], you ? "#fff3dc" : front, you ? "#c42a12" : "#ffe9bd")));
  sign.position.set(0, you ? 3.55 : 3.42, 0.3); grp.add(sign);
  const sb = new THREE.Mesh(new RoundedBoxGeometry(you ? 4.34 : 3.44, you ? 0.93 : 0.76, 0.16, 2, 0.05), new THREE.MeshStandardMaterial({ color: you ? CORAL : trim, roughness: 0.8 })); sb.position.set(0, sign.position.y, 0.2); sb.castShadow = true; grp.add(sb);
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.6), SPILL.clone()); spill.rotation.x = -Math.PI / 2; spill.position.set(0, 0.2, 3.2); spill.renderOrder = 2; grp.add(spill);
  return { grp, lit, win, door, up: upMeshes, sign, spill, h, ug, sb };
}
const SPILL = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  map: canvasTex(256, 256, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = y / h, u = (x / w - 0.5) * 2 / (0.62 + v * 0.38); const a = Math.pow(1 - v, 1.5) * Math.pow(Math.max(0, 1 - u * u), 1.2) * Math.min(1, v * 14 + 0.3); const i = (y * w + x) * 4;
    d.data[i] = 255 * a; d.data[i + 1] = 176 * a; d.data[i + 2] = 92 * a; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }) });

/* ---------- world ---------- */
export function createWorld(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  R.setPixelRatio(1); R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.autoClear = false;
  R.toneMapping = THREE.NoToneMapping;
  const S = new THREE.Scene(); S.fog = new THREE.Fog("#ffffff", 40, 170);
  const cam = new THREE.PerspectiveCamera(40, W / H, 0.5, 400);

  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: C("#fff") }, b: { value: C("#fff") }, c: { value: C("#fff") }, st: { value: 0 } },
    vertexShader: "varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 p;uniform vec3 a,b,c;uniform float st;float h(vec2 q){return fract(sin(dot(q,vec2(12.98,78.2)))*43758.5);}
      void main(){vec3 d=normalize(p);float y=d.y;vec3 k=mix(a,b,smoothstep(-.02,.22,y));k=mix(k,c,smoothstep(.18,.6,y));
      vec2 g=vec2(atan(d.x,-d.z)*60.,y*60.);vec2 f=fract(g)-.5;float r=h(floor(g));k+=st*step(.93,r)*smoothstep(.13,.02,length(f))*smoothstep(.05,.3,y);gl_FragColor=vec4(k,1.);}` }));
  S.add(sky);
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(17, 64), new THREE.MeshBasicMaterial({ fog: false, color: "#fff" })); S.add(sunDisc);

  const hemi = new THREE.HemisphereLight("#fff", "#fff", 1), sun = new THREE.DirectionalLight("#fff", 1); S.add(hemi, sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 62, bottom: -62, near: 1, far: 220 });
  const pts = [0, 1, 2].map(() => { const p = new THREE.PointLight("#ffb765", 0, 16, 1.6); S.add(p); return p; });

  // ground
  const gk = new Kit();
  gk.box(400, 0.1, 400, 0, -0.12, -100, "#7fae7a"); gk.box(6.8, 0.1, 220, 0, -0.05, -60, "#6b6680");
  for (const s of [-1, 1]) { gk.box(3.4, 0.22, 220, s * 5.05, 0.05, -60, "#e6d6c6"); gk.box(0.2, 0.26, 220, s * 3.35, 0.05, -60, "#c9b6b0");
    for (let z = 0; z < 60; z++) gk.box(3.0, 0.012, 0.05, s * 5.0, 0.165, 14 - z * 2, "#cbb8ad"); }
  for (let z = 0; z < 30; z++) gk.box(0.16, 0.012, 1.5, 0, 0.005, 16 - z * 4, "#f7ead0");
  const ground = new THREE.Mesh(gk.done(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); ground.receiveShadow = true; S.add(ground);

  // backdrop town, hills and trees
  const bk = new Kit();
  for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const h = 6 + hash(i * 3 + s) * 11, z = 12 - i * 4.7, x = s * (14.6 + hash(i + 9 * s) * 3);
    bk.box(4.4, h, 5, x, h / 2, z, ["#c98d72", "#8fa7b8", "#d9b88a", "#a78bb0", "#86aa9c"][Math.floor(hash(i * 7 + s) * 5)], 0.05); bk.box(4.6, 0.3, 5.2, x, h, z, "#f0dfc8");
    for (let y = 2; y < h - 1; y += 1.9) for (let q = -1; q < 2; q++) bk.box(0.08, 1.0, 0.8, x - s * 2.22, y, z + q * 1.4, "#5d6b86"); }
  for (let i = 0; i < 9; i++) bk.add(new THREE.SphereGeometry(13 + hash(i) * 7, 24, 12), ["#5fa86f", "#4b9a70", "#7cbf74"][i % 3], -88 + i * 22, -7, -128 - hash(i + 4) * 26);
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, x = i < 22 ? s * 3.85 : -24 + hash(i) * 48, z = i < 22 ? 9 - i * 4.6 + 0.0 : -100 - hash(i + 2) * 14, q = i < 22 ? 0.62 : 1.5; if (i < 22 && Math.abs(z + 21) < (s < 0 ? 8 : 5)) continue;
    bk.cyl(0.1 * q, 0.14 * q, 1.7 * q, x, 0.9 * q, z, "#7a5340", 8); bk.add(new THREE.IcosahedronGeometry(0.85 * q, 1), i % 3 ? "#4d9e5e" : "#74b56a", x, 2.3 * q, z); bk.add(new THREE.IcosahedronGeometry(0.6 * q, 1), "#5fab66", x + 0.35 * q, 2.85 * q, z + 0.2 * q); }
  const back = new THREE.Mesh(bk.done(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })); back.castShadow = back.receiveShadow = true; S.add(back);
  const ck = new Kit();
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) ck.add(new THREE.SphereGeometry(4 + hash(i * 5 + j) * 4, 18, 12), "#ffffff", -90 + i * 31 + j * 5.5, 52 + hash(i) * 26 + hash(j + i) * 3, -185);
  const clouds = new THREE.Mesh(ck.done(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); S.add(clouds);

  // shops: 0-19 left, 20-39 right
  const shops = [];
  for (let i = 0; i < 40; i++) { const s = buildShop(i), right = i >= 20, n = i % 20; s.x = right ? 6.3 : -6.3; s.z = 2 - n * LOT; s.n = n; s.right = right;
    s.grp.position.set(s.x, 0.12, s.z); s.grp.rotation.y = right ? -Math.PI / 2 : Math.PI / 2; S.add(s.grp); shops.push(s); }
  const you = shops[YOU];

  /* people */
  const prof = [[0, 0], [0.36, 0], [0.38, 0.08], [0.3, 0.55], [0.2, 0.95], [0.12, 1.05], [0, 1.08]].map((p) => new THREE.Vector2(...p));
  const bodyG = new THREE.LatheGeometry(prof, 20), headG = new THREE.SphereGeometry(0.255, 20, 14); headG.translate(0, 1.27, 0);
  const vc = (g, v) => { g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(v), 3)); return g; };
  const eyes = [-1, 1].map((s) => { const g = new THREE.SphereGeometry(0.034, 8, 8); g.scale(1, 1.5, 0.6); g.translate(s * 0.085, 1.3, 0.243); return vc(g, 0.02); });
  const pawnG = mergeGeometries([vc(bodyG, 1), vc(headG, 1), ...eyes]);
  const phoneG = new RoundedBoxGeometry(0.26, 0.44, 0.05, 2, 0.02); phoneG.translate(0, 0.95, 0.42);
  const discTex = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "#fff"); r.addColorStop(0.4, "#666"); r.addColorStop(1, "#000"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const discG = new THREE.PlaneGeometry(2.5, 2.5); discG.rotateX(-Math.PI / 2); discG.translate(0, 0.03, 0.3);
  const crowd = (n) => { const b = new THREE.InstancedMesh(pawnG, new THREE.MeshStandardMaterial({ roughness: 0.7, vertexColors: true }), n), p = new THREE.InstancedMesh(phoneG, new THREE.MeshBasicMaterial({ color: "#fff" }), n),
      d = new THREE.InstancedMesh(discG, new THREE.MeshBasicMaterial({ map: discTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), n);
    for (const m of [b, p, d]) { m.frustumCulled = false; S.add(m); for (let i = 0; i < n; i++) m.setColorAt(i, C("#fff")); } b.castShadow = b.receiveShadow = true; return { b, p, d, n }; };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const put = (c, i, x, y, z, rot, s, phone, body, disc) => {
    Q.setFromAxisAngle(UP, rot); c.b.setMatrixAt(i, M.compose(V.set(x, y, z), Q, SC.set(s, s, s))); c.b.setColorAt(i, body);
    const ps = Math.max(1e-4, s * phone); c.p.setMatrixAt(i, M.compose(V.set(x, y, z), Q, SC.set(ps, ps, ps))); c.p.setColorAt(i, col.set("#fff").multiplyScalar(2.4));
    c.d.setMatrixAt(i, M.compose(V.set(x, 0.0, z), Q, SC.set(ps, 1, ps))); c.d.setColorAt(i, disc); };
  const flush = (c) => { for (const m of [c.b, c.p, c.d]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } };
  const hundred = crowd(100), folk = crowd(13), hero = crowd(1);
  // which 45 raise a phone: the first 6 are the 2025 six
  const order = [...Array(100).keys()].sort((a, b) => hash(a + 0.5) - hash(b + 0.5)); const rank = []; order.forEach((p, i) => (rank[p] = i));

  /* the three things other people say about you */
  const sayBox = (w, h, color) => { const g = new THREE.Group(); const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.22, 3, 0.1), new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive: color, emissiveIntensity: 0.85 })); b.castShadow = true; g.add(b); S.add(g); return g; };
  const face = (g, w, h, tex, k = 1.7) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, color: new THREE.Color(k, k, k) })); m.position.z = 0.125; g.add(m); };
  const review = sayBox(3.3, 1.75, "#fff3dc");
  face(review, 3.1, 1.6, canvasTex(930, 480, (g) => { g.fillStyle = "#1d2b4f"; g.font = fnt(82); g.textAlign = "center"; g.fillText("“Best flat white", 465, 285); g.fillText("in town.”", 465, 385); }));
  { const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.115 : 0.25; st[i ? "lineTo" : "moveTo"](Math.cos(a) * r, -Math.sin(a) * r); }
    const g = new THREE.ExtrudeGeometry(st, { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 });
    review.stars = [0, 1, 2, 3, 4].map((i) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: "#f5a800", emissive: "#f59a00", emissiveIntensity: 0.6, roughness: 0.4 })); m.position.set((i - 2) * 0.58, 0.42, 0.13); review.add(m); return m; }); }
  const video = sayBox(3.3, 2.0, "#1d2b4f");
  face(video, 3.05, 1.76, canvasTex(1000, 576, (g, w, h) => { g.fillStyle = "#f2b632"; g.fillRect(0, 0, w, h); g.fillStyle = "#1d2b4f"; g.font = fnt(76); g.fillText("Why does my coffee", 50, 112); g.fillText("taste bitter?", 50, 196); g.fillStyle = "#fff3dc"; g.fillRect(50, 510, 900, 18); g.fillStyle = CORAL; g.fillRect(50, 510, 370, 18); g.beginPath(); g.arc(420, 519, 22, 0, 7); g.fill(); }), 1.05);
  { const s = new THREE.Shape(); s.moveTo(-0.2, 0.27); s.lineTo(0.3, 0); s.lineTo(-0.2, -0.27); const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04 });
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: "#fff", emissive: "#fff", emissiveIntensity: 0.6 })); m.position.set(0, -0.24, 0.2); video.add(m);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 40), new THREE.MeshStandardMaterial({ color: CORAL, emissive: CORAL, emissiveIntensity: 0.5 })); c.rotation.x = Math.PI / 2; c.position.set(0, -0.24, 0.14); video.add(c); }
  const paper = sayBox(3.0, 2.4, "#f4efe6");
  face(paper, 2.9, 2.3, canvasTex(1000, 793, (g, w) => { g.fillStyle = "#1d2b4f"; g.textAlign = "center"; g.font = fnt(100); g.fillText("THE LOCAL", w / 2, 122); g.fillRect(40, 156, w - 80, 8); g.textAlign = "left"; g.font = fnt(78); g.fillText("The queue starts", 40, 262); g.fillStyle = "#c42a12"; g.fillText("at Your Shop", 40, 350);
    g.fillStyle = CORAL; g.fillRect(40, 400, 440, 340); g.fillStyle = "#fff3dc"; g.beginPath(); g.arc(260, 580, 100, 0, Math.PI); g.fill(); g.fillRect(160, 510, 200, 72); g.lineWidth = 24; g.strokeStyle = "#fff3dc"; g.beginPath(); g.arc(372, 560, 42, -1.4, 1.5); g.stroke();
    g.fillStyle = "#8d95a8"; for (let i = 0; i < 8; i++) g.fillRect(520, 412 + i * 43, i === 7 ? 260 : 440, 16); }));
  const says = [review, video, paper];

  // small speech bubbles over people talking about you
  const bs = new THREE.Shape(); bs.moveTo(-0.5, 0); bs.lineTo(-0.28, 0); bs.lineTo(-0.16, -0.26); bs.lineTo(0.02, 0); bs.lineTo(0.5, 0); bs.quadraticCurveTo(0.68, 0, 0.68, 0.18); bs.lineTo(0.68, 0.56); bs.quadraticCurveTo(0.68, 0.74, 0.5, 0.74); bs.lineTo(-0.5, 0.74); bs.quadraticCurveTo(-0.68, 0.74, -0.68, 0.56); bs.lineTo(-0.68, 0.18); bs.quadraticCurveTo(-0.68, 0, -0.5, 0);
  const bubG = new THREE.ExtrudeGeometry(bs, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 });
  const cupT = canvasTex(192, 128, (g) => { g.fillStyle = CORAL; g.fillRect(58, 38, 66, 34); g.beginPath(); g.arc(91, 70, 33, 0, Math.PI); g.fill(); g.lineWidth = 9; g.strokeStyle = CORAL; g.beginPath(); g.arc(127, 58, 14, -1.5, 1.6); g.stroke(); });
  const bubbles = [...Array(6)].map(() => { const g = new THREE.Group(), m = new THREE.Mesh(bubG, new THREE.MeshStandardMaterial({ color: "#fff", emissive: "#fff3dc", emissiveIntensity: 0.55 })), f = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.73), new THREE.MeshBasicMaterial({ map: cupT, transparent: true })); f.position.set(0, 0.36, 0.15); g.add(m, f); S.add(g); return g; });

  /* ---------- light plan ---------- */
  const A = [3, 29, 12], B = [22, 8, 35], Cc = [1, 27, 14]; // who the AI names, ask by ask
  const riff = []; for (let k = 0; k < 40; k++) { const s = new Set(); let j = 0; while (s.size < 3) { const c = Math.floor(hash(k * 31 + j++ * 7.3 + 2) * 40); if (c !== YOU) s.add(c); } riff.push([...s]); }
  const youAt = new Set(T.youRounds); youAt.forEach((k) => (riff[k][0] = YOU));
  const sets = [{ t: T.out, s: A }, { t: T.ask2, s: B }, { t: T.ask3, s: Cc }];
  for (let k = 0; T.riffle + k * 0.3 < T.riffleEnd; k++) sets.push({ t: T.riffle + k * 0.3, s: riff[k] });
  sets.push({ t: T.riffleEnd, s: [] }); sets.push({ t: T.lightsOn, s: [YOU] }); sets.push({ t: T.lightsOn + 1.2, s: [YOU, 6, 31] });
  const offAt = (i) => { const s = shops[i]; return T.out + (19 - s.n) * 0.055 + (s.right ? 0.028 : 0); }; // far to near
  function light(i, t) {
    if (t < T.out) return 1;
    let k = 0; while (k + 1 < sets.length && sets[k + 1].t <= t) k++;
    const on = sets[k].s.includes(i), start = k === 0 ? offAt(i) : sets[k].t, dt = t - start;
    const was = k === 0 ? true : sets[k - 1].s.includes(i);
    if (on === was) return on ? 1 : 0;
    if (dt < 0) return was ? 1 : 0;
    if (on) return dt < 0.05 ? 0.6 : 1 + 0.9 * Math.exp(-dt * 9);
    return dt < 0.04 ? 0.35 : dt < 0.08 ? 0.75 : 0.5 * Math.exp(-(dt - 0.08) * 16);
  }

  /* ---------- camera: one continuous take ---------- */
  const yz = you.z, yx = you.x;
  const K = [ // t, pos, look, fov, ease into this key
    [0, [0, 11.0, 21], [0, 8.6, -14], 47],
    [T.descend, [0, 9.6, 17.5], [0, 7.6, -14], 47],
    [T.customer, [0.9, 3.3, 11.2], [0, 0.9, -1], 44],
    [T.out - 0.25, [0.6, 3.3, 10.2], [0, 1.0, -1], 44],
    [T.out + 1.5, [0, 20, 20], [0, 2.4, -17], 48],
    [T.toYou, [0, 19.6, 19], [0, 2.4, -17], 48],
    [T.atYou, [-6.0, 3.1, yz + 0.4], [yx, 3.9, yz], 50],
    [T.crowdMove, [-5.6, 3.1, yz + 0.1], [yx, 3.9, yz], 50],
    [T.crowd, [0, 15.8, 7.0], [0, 0, -7.55], 47],
    [T.crowdEnd, [0, 15.4, 6.7], [0, 0, -7.55], 47],
    [T.aerial, [0, 22, 19], [0, 2, -20], 48],
    [T.aerialEnd, [0, 25, 14], [0, 1, -22], 48],
    [T.street, [-4.4, 2.3, yz + 5.6], [yx - 2.6, 1.9, yz + 0.6], 52],
    [T.streetEnd, [-4.5, 2.5, yz + 4.0], [yx - 2.2, 2.1, yz + 0.5], 53],
    [T.front, [-6.2, 4.0, yz], [yx, 4.45, yz], 54],
    [T.lightsOn - 0.05, [-5.8, 4.0, yz], [yx, 4.45, yz], 54],
    [T.lightsOn + 1.5, [-6.3, 3.7, yz + 1.6], [yx, 4.0, yz], 54],
    [T.endMove, [-6.2, 3.8, yz + 2.2], [yx, 4.0, yz], 54],
    [T.end, [-3.4, 9.0, -1.5], [4.0, 7.4, yz], 51],
    [T.total, [-3.3, 9.6, -0.6], [4.0, 7.6, yz], 51],
  ];
  const look = new THREE.Vector3();
  function camera(t) {
    let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++;
    const a = K[i], b = K[i + 1], raw = prog(t, a[0], b[0] - a[0]), hold = Math.abs(a[1][1] - b[1][1]) + Math.abs(a[1][2] - b[1][2]) < 9 ;
    const e = hold ? (i === 0 ? raw * raw * 0.35 + raw * 0.65 : raw) : smooth(smooth(raw)); // slow travels are even, big moves whip through the middle
    const L = (u, v, j) => lerp(u[j], v[j], e);
    cam.position.set(L(a[1], b[1], 0), L(a[1], b[1], 1), L(a[1], b[1], 2)); look.set(L(a[2], b[2], 0), L(a[2], b[2], 1), L(a[2], b[2], 2));
    // impacts nudge the lens
    let sh = 0; for (const q of [T.out + 0.05, ...T.hits, T.lightsOn]) { const d = t - q; if (d > 0 && d < 0.5) sh += Math.sin(d * 55) * Math.exp(-d * 11) * 0.09; }
    cam.position.y += sh; cam.fov = lerp(a[3], b[3], e); cam.updateProjectionMatrix(); cam.lookAt(look); return cam.position.distanceTo(look);
  }

  /* ---------- post ---------- */
  const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const rt = new THREE.WebGLRenderTarget(W, H, { ...opt, samples: 4 }); rt.depthTexture = new THREE.DepthTexture(W, H);
  const q1 = new THREE.WebGLRenderTarget(W / 4, H / 4, opt), q2 = q1.clone(), q3 = new THREE.WebGLRenderTarget(W / 12 | 0, H / 12 | 0, opt), q4 = q3.clone();
  const fs = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), fsS = new THREE.Scene(), fsC = new THREE.Camera(); fs.frustumCulled = false; fsS.add(fs);
  const pm = (frag, u) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: "varying vec2 v;" + frag });
  const bright = pm("uniform sampler2D m;uniform vec2 p;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++){c+=min(texture2D(m,v+p*vec2(i%2==0?-1.:1.,i<2?-1.:1.)).rgb,vec3(4.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.85,1.7,l),1.);}", { m: { value: rt.texture }, p: { value: new THREE.Vector2(1 / W, 1 / H) } });
  const blur = pm("uniform sampler2D m;uniform vec2 d;void main(){vec4 c=texture2D(m,v)*.227;c+=(texture2D(m,v+d*1.385)+texture2D(m,v-d*1.385))*.316;c+=(texture2D(m,v+d*3.231)+texture2D(m,v-d*3.231))*.0703;gl_FragColor=c;}", { m: { value: null }, d: { value: new THREE.Vector2() } });
  const comp = pm(`uniform sampler2D m,z,b1,b2;uniform float focus,night,fade,amt;uniform vec2 px;
    float dep(vec2 u){float d=texture2D(z,u).x;return .5*400./(400.-d*399.5);}
    float coc(float d){return clamp((abs(d-focus)/d-.16)*amt,0.,1.);}
    vec3 tm(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){float d0=dep(v),c0=coc(d0);vec3 s=texture2D(m,v).rgb;float w=1.;
      for(int i=1;i<20;i++){float f=float(i),r=sqrt(f/20.),a=f*2.39996;vec2 u=v+vec2(cos(a),sin(a))*r*px*11.*max(c0,.25);float d=dep(u),c=coc(d);float k=d>d0?min(c,c0):c;k=smoothstep(r*.55-.12,r*.55+.18,k);s+=min(texture2D(m,u).rgb,vec3(5.))*k;w+=k;}
      s/=w;s+=texture2D(b1,v).rgb*.30+texture2D(b2,v).rgb*.42;
      vec2 q=v-.5;s*=1.-dot(q,q)*.42;s=tm(s*.86);s=pow(s,vec3(1./2.2));s=mix(s,s*s*(3.-2.*s),.22);
      float g=fract(sin(dot(floor(v/px),vec2(12.9898,78.233)))*43758.5453)-.5;s+=g*.014;gl_FragColor=vec4(s,1.);}`,
    { m: { value: rt.texture }, z: { value: rt.depthTexture }, b1: { value: q1.texture }, b2: { value: q3.texture }, focus: { value: 20 }, night: { value: 0 }, fade: { value: 0 }, amt: { value: 1.5 }, px: { value: new THREE.Vector2(1 / W, 1 / H) } });
  const pass = (mat, out) => { fs.material = mat; R.setRenderTarget(out); R.render(fsS, fsC); };
  const bl = (src, dst, x, y) => { blur.uniforms.m.value = src.texture; blur.uniforms.d.value.set(x / dst.width, y / dst.height); pass(blur, dst); };

  const mix3 = (o, a, b, c, n, d) => o.set(a).lerp(col.set(b), n).lerp(col.set(c), d);
  const dark = C("#26345f"), tmp = new THREE.Color(), glassDay = C("#b98a4a");
  const setGlow = (mat, l, n, gain = 2.0) => { tmp.copy(dark).multiplyScalar(0.55); mat.color.setRGB(lerp(tmp.r, 1.0 * gain, l), lerp(tmp.g, 0.86 * gain, l), lerp(tmp.b, 0.66 * gain, l)); };

  function render(t) {
    const n = lerp(0.16, 0.42, smooth(prog(t, 1.5, T.out - 1.5))) + 0.58 * smooth(prog(t, T.out, 1.3)), dawn = smooth(prog(t, T.lightsOn + 0.4, T.total - T.lightsOn - 2.4)) * 0.92;
    const N = Math.min(1, n) * (1 - dawn);
    mix3(sky.material.uniforms.a.value, "#ffb27a", "#33508f", "#ff9d6c", n, dawn); mix3(sky.material.uniforms.b.value, "#5fb4cf", "#1b2c66", "#e98f8b", n, dawn); mix3(sky.material.uniforms.c.value, "#1f7fb4", "#0e1840", "#4a6cb4", n, dawn);
    sky.material.uniforms.st.value = N * N * 0.8; S.fog.color.copy(sky.material.uniforms.a.value).lerp(sky.material.uniforms.b.value, 0.3); S.fog.near = 45; S.fog.far = 230;
    mix3(hemi.color, "#bfe0ff", "#6d86e0", "#ffd0b8", n, dawn); mix3(hemi.groundColor, "#d9a07a", "#26305e", "#b77f78", n, dawn); hemi.intensity = lerp(1.35, 0.78, N) ;
    mix3(sun.color, "#ffd9a0", "#8fa6ff", "#ffb07a", n, dawn); sun.intensity = lerp(3.1, 0.5, N);
    cam.position.set(0, 0, 0);
    sun.position.set(-26, 46, 18).add(V.set(0, 0, -38)); sun.target.position.set(0, 0, -38);
    sunDisc.position.set(lerp(6, 11, dawn), lerp(17, -26, smooth(clamp(n * 1.3))) + dawn * 47, -230); sunDisc.material.color.set("#fff0c4").multiplyScalar(1.7);
    mix3(clouds.material.color, "#ffe3cf", "#2a3b74", "#ffb9a4", n, dawn);

    let pi = 0; pts.forEach((p) => (p.intensity = 0));
    const near = t > T.toYou && t < T.crowd;
    for (let i = 0; i < 40; i++) {
      const s = shops[i], l = light(i, t);
      s.lit.value = l * lerp(0.28, 1.25, N); setGlow(s.win.material, l, N, 1.75); setGlow(s.door.material, l, N, 1.6); setGlow(s.sign.material, l, N, 1.15);
      s.up.forEach((u, j) => { let ul = l; if (i === YOU && t >= T.hits[0] && t < T.total) { const d = t - T.hits[j]; if (d > 0) ul = Math.max(ul, d < 0.04 ? 0.6 : 1 + 1.3 * Math.exp(-d * 7)); } setGlow(u.material, ul, N, 1.45); });
      s.spill.material.color.setScalar(l * lerp(0.12, 0.72, N));
      if (l > 0.1 && t > T.out + 1.2 && pi < 3) { const p = pts[pi++]; p.position.set(s.x + (s.right ? -2.4 : 2.4), 2.2, s.z); p.intensity = l * 26 * N; }
    }
    // your sign catches the moon when the camera arrives
    { const l = light(YOU, t), m = prog(t, T.yours - 0.1, 0.35) * (t < T.crowd || t > T.street - 1 ? 1 : 0); if (l < 0.5) you.sign.material.color.setRGB(lerp(0.12, 0.62, m), lerp(0.16, 0.66, m), lerp(0.3, 0.9, m)); }

    // the customer
    { const s = outBack(prog(t, 0.0, 0.001)) * (1 - prog(t, T.toYou + 0.6, 0.3)), w = smooth(prog(t, 3.2, 3.0)); hero.b.visible = hero.p.visible = hero.d.visible = s > 0;
      put(hero, 0, 0.0, 0, lerp(-7, -0.5, w), 0, Math.max(1e-4, s * 1.25), smooth(prog(t, T.phone, 0.25)), col.set("#ffd23f").clone(), tmp.set("#9fd0ff").clone().multiplyScalar(0.7)); hero.b.position.y = Math.abs(Math.sin(w * Math.PI * 5)) * 0.14 * (w < 1 ? 1 : 0); hero.p.position.y = hero.b.position.y; flush(hero); }

    // one hundred people
    const show = t > T.crowdMove - 0.1 && t < T.aerial; hundred.b.visible = hundred.p.visible = hundred.d.visible = show;
    if (show) { for (let i = 0; i < 100; i++) { const c = i % 10, r = Math.floor(i / 10), k = rank[i]; const s = outBack(prog(t, T.pop + (c + r) * 0.035, 0.35)) * (1 - smooth(prog(t, T.crowdEnd + 0.1 + hash(i) * 0.25, 0.3)));
        const at = k < 6 ? T.six + k * 0.11 : T.fortyfive + (k - 6) * 0.021, on = k < 45 ? prog(t, at, 0.16) : 0, hop = on > 0 ? Math.sin(prog(t, at, 0.3) * Math.PI) * 0.38 : 0;
        put(hundred, i, (c - 4.5) * 0.63 + (r % 2 ? 0.08 : -0.08), hop, -5.4 - r * 0.68, (hash(i + 3) - 0.5) * 0.7, Math.max(1e-4, s * 0.7), outBack(on), on > 0 ? C("#4c5f9e").lerp(C("#ffc53a").multiplyScalar(1.7), on) : C("#5a6cae"), C("#ffb24a").multiplyScalar(0.55)); } flush(hundred); }

    // neighbours who talk, then queue
    const fs2 = t > T.street - 1.6; folk.b.visible = folk.p.visible = folk.d.visible = fs2; bubbles.forEach((b) => (b.visible = false));
    if (fs2) { const cols = ["#f2b632", "#8ccfb4", "#f3a7b5", "#6fa0ff", "#e98b3a", "#c9dfe8"];
      for (let i = 0; i < 13; i++) { const home = [[4.0, 2.2], [4.7, 1.0], [2.2, 1.2], [2.9, 0.1], [4.0, -1.2], [4.7, -2.3]][i % 6]; const talker = i < 6;
        const q = smooth(prog(t, T.lightsOn + 0.35 + i * 0.07, 1.5)), a = talker ? { x: home[0], z: yz + home[1] } : { x: 1.5 - hash(i) * 3, z: yz + (i % 2 ? 9 + i * 0.4 : -9 - i * 0.4) };
        const b = { x: 4.3 - (i % 2) * 0.95 - Math.floor(i / 6) * 1.5, z: yz + 1.9 - (i % 6) * 0.82 };
        const hide = talker ? 1 - smooth(prog(t, T.front - 0.9, 0.35)) + smooth(prog(t, T.lightsOn + 0.3, 0.3)) : prog(t, T.lightsOn + 0.2, 0.3);
        const x = lerp(a.x, b.x, q), z = lerp(a.z, b.z, q), hop = q > 0 && q < 1 ? Math.abs(Math.sin(q * 16 + i)) * 0.16 : 0, tl = talker ? Math.max(0, Math.sin(prog(t, T.street + 0.35 + i * 0.33, 0.3) * Math.PI)) * 0.2 : 0;
        put(folk, i, x, 0.12 * smooth(prog(x, 3.2, 0.3)) + hop + tl, z, q > 0.4 ? Math.PI / 2 : talker ? (i % 2 ? Math.PI : 0) + 0.3 : 0, Math.max(1e-4, clamp(hide) * 0.92), 0, C(cols[i % 6]), C("#000"));
        if (talker) { const o = outBack(prog(t, T.street + 0.3 + i * 0.33, 0.3)) * (1 - prog(t, T.front - 1.0, 0.25)); if (o > 0.01) { bubbles[i].visible = true; bubbles[i].position.set(x, 1.8 + [0.0, 0.5, 0.0, 0.75, 0.0, 0.35][i], z); bubbles[i].quaternion.copy(cam.quaternion); bubbles[i].scale.setScalar(o * 0.66); } } } flush(folk); }

    const dist = camera(t);
    bubbles.forEach((b) => b.quaternion.copy(cam.quaternion));

    // review, video, story: arrive, get read, slam into a window
    says.forEach((g, j) => { const a = T.says[j], h = T.hits[j]; g.visible = t > a && t < h; if (!g.visible) return;
      const e = outExpo(prog(t, a, 0.6)), x = Math.pow(prog(t, h - 0.34, 0.34), 2.6);
      const wx = yx + 0.0, win = you.ug[j]; // window in shop space -> world (shop faces -x)
      const tx = yx - 0.2, ty = win[1] + 0.12, tz = yz + win[0];
      const hx = -0.5, hy = 4.85, hz = yz, side = [1, -1, 1][j];
      g.position.set(lerp(hx, tx, x), lerp(lerp(hy - 1, hy, e), ty, x), lerp(lerp(hz + side * 7, hz, e), tz, x)); g.rotation.set(0, -Math.PI / 2 + side * (1 - e) * 1.3, side * (1 - e) * 0.25 + side * -0.035 * (1 - x)); g.scale.setScalar(lerp(0.76, 0.2, x));
      if (j === 0) review.stars.forEach((s, i) => { const o = outBack(prog(t, a + 0.35 + i * 0.12, 0.25)); s.scale.setScalar(Math.max(1e-3, o)); }); });

    // bubble anchor for the question
    const v3 = V.set(0, 2.15, -0.5).project(cam);

    let fd = dist; says.forEach((g, j) => { if (g.visible) fd = lerp(cam.position.distanceTo(g.position), dist, prog(t, T.hits[j] - 0.3, 0.25)); }); comp.uniforms.focus.value = fd; comp.uniforms.amt.value = 1.5;
    R.setRenderTarget(rt); R.clear(); R.render(S, cam);
    pass(bright, q1); bl(q1, q2, 1.3, 0); bl(q2, q1, 0, 1.3); bl(q1, q3, 1, 0); bl(q3, q4, 1.4, 0); bl(q4, q3, 0, 1.4); bl(q3, q4, 2, 0); bl(q4, q3, 0, 2);
    pass(comp, null);
    return { x: (v3.x * 0.5 + 0.5) * W, y: (-v3.y * 0.5 + 0.5) * H };
  }
  return { render };
}
