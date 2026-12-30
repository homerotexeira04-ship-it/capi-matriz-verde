// Figuras suaves: volúmenes que se modelan pasando secciones ovaladas por un recorrido (brazos, piernas, torsos, caballos).
// Todo sale como geometría con color por vértice, para fundir cada personaje en muy pocas mallas.
import * as THREE from 'three';
import { contraluz, lampShader } from './luz.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const _c = new THREE.Color(), V = (x, y, z) => new THREE.Vector3(x, y, z), EX = V(1, 0, 0);
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

// secciones: [x, y, z, medio ancho, medio fondo]. seg: caras alrededor. sub: tramos entre secciones.
// cap: cuánto se redondean las puntas [principio, fin]. exp > 2 vuelve la sección más cuadrada.
export function loft(S, o = {}) {
  const seg = o.seg || 10, sub = o.sub || 1, n = S.length, R = [], pw = 2 / (o.exp || 2), cap = o.cap || [0.5, 0.5];
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sub; k++) { const t = k / sub, a = S[Math.max(0, i - 1)], b = S[i], c = S[i + 1], d = S[Math.min(n - 1, i + 2)]; R.push(b.map((_, q) => t ? cr(a[q], b[q], c[q], d[q], t) : b[q])); }
  R.push(S[n - 1].slice());
  const pos = [], uvT = [], idx = [], T = V(0, 0, 0), X = V(0, 0, 0), U = V(0, 0, 0), m = R.length, F = [];
  for (let i = 0; i < m; i++) {
    const a = R[Math.max(0, i - 1)], b = R[Math.min(m - 1, i + 1)]; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    if (Math.abs(T.x) > 0.93) X.set(0, 0, 1).addScaledVector(T, -T.z).normalize(); else X.copy(EX).addScaledVector(T, -T.x).normalize(); U.crossVectors(T, X).normalize(); F.push([T.clone(), X.clone(), U.clone()]);
    for (let j = 0; j < seg; j++) { const th = j / seg * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), cc = Math.sign(c) * Math.abs(c) ** pw * R[i][3], ss = Math.sign(s) * Math.abs(s) ** pw * R[i][4];
      pos.push(R[i][0] + X.x * cc + U.x * ss, R[i][1] + X.y * cc + U.y * ss, R[i][2] + X.z * cc + U.z * ss); uvT.push(i / (m - 1), th); }
  }
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c); }
  for (const e of [0, 1]) if (cap[e] !== null) { const i = e ? m - 1 : 0, r = R[i], q = Math.min(r[3], r[4]) * cap[e] * (e ? 1 : -1), t = F[i][0], at = pos.length / 3; pos.push(r[0] + t.x * q, r[1] + t.y * q, r[2] + t.z * q); uvT.push(e, 0);
    for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; if (e) idx.push(a, b, at); else idx.push(b, a, at); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  if (o.fix) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = o.fix(p.getX(i), p.getY(i), p.getZ(i), uvT[i * 2], uvT[i * 2 + 1]); if (v) p.setXYZ(i, v[0], v[1], v[2]); } }
  g.computeVertexNormals(); g.userData.t = uvT; return g;
}
// lámina que envuelve un cuerpo hecho con las mismas secciones: matras, chaquetas abiertas, capas. a0..a1: ángulos que cubre.
export function envoltura(S, a0, a1, o = {}) {
  const seg = o.seg || 10, m = S.length, pos = [], idx = [], g = o.grow || 0, T = V(0, 0, 0), X = V(0, 0, 0), U = V(0, 0, 0), pw = 2 / (o.exp || 2), uv = [], w = seg + 1;
  for (const capa of [0, 1]) for (let i = 0; i < m; i++) {
    const a = S[Math.max(0, i - 1)], b = S[Math.min(m - 1, i + 1)]; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); X.copy(EX).addScaledVector(T, -T.x).normalize(); U.crossVectors(T, X).normalize();
    const gg = capa ? g - (o.th || 0.03) : g;
    for (let j = 0; j <= seg; j++) { const th = a0 + (a1 - a0) * j / seg, c = Math.cos(th), s = Math.sin(th), cc = Math.sign(c) * Math.abs(c) ** pw * (S[i][3] + gg), ss = Math.sign(s) * Math.abs(s) ** pw * (S[i][4] + gg);
      pos.push(S[i][0] + X.x * cc + U.x * ss, S[i][1] + X.y * cc + U.y * ss, S[i][2] + X.z * cc + U.z * ss); uv.push(i / (m - 1), j / seg); }
  }
  const q = (a, b, c, d) => idx.push(a, b, c, b, d, c), at = (k, i, j) => k * m * w + i * w + j;
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < seg; j++) { q(at(0, i, j), at(0, i, j + 1), at(0, i + 1, j), at(0, i + 1, j + 1)); }
  for (let i = 0; i < m - 1; i++) { q(at(1, i, 0), at(0, i, 0), at(1, i + 1, 0), at(0, i + 1, 0)); q(at(0, i, seg), at(1, i, seg), at(0, i + 1, seg), at(1, i + 1, seg)); }
  for (let j = 0; j < seg; j++) { q(at(1, 0, j), at(1, 0, j + 1), at(0, 0, j), at(0, 0, j + 1)); q(at(0, m - 1, j), at(0, m - 1, j + 1), at(1, m - 1, j), at(1, m - 1, j + 1)); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setIndex(idx); G.computeVertexNormals(); G.userData.t = uv; return G;
}
const frente = (a, b) => new THREE.SphereGeometry(1, a, b, 0, Math.PI);   // media esfera que mira hacia +z
export const bola = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b);

// Junta piezas pintadas en una sola geometría (posición, normal, color y la marca de ojos y boca para el parpadeo)
export class Masa {
  constructor() { this.L = []; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); }
  // color: número, o función (x, y, z, t, th) que devuelve número o THREE.Color. ojo: [marca, altura del centro]
  add(g, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, ojo = null) {
    const t = g.userData.t, G = g.clone(); if (G.attributes.uv) G.deleteAttribute('uv');
    const n = G.attributes.position.count, a = new Float32Array(n * 3), p = G.attributes.position, fn = typeof color === 'function';
    if (!fn) _c.set(color);
    for (let i = 0; i < n; i++) { if (fn) { const c = color(p.getX(i), p.getY(i), p.getZ(i), t ? t[i * 2] : 0, t ? t[i * 2 + 1] : 0); if (c.isColor) _c.copy(c); else _c.set(c); } a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
    G.setAttribute('color', new THREE.BufferAttribute(a, 3));
    if (!G.index) G.setIndex([...Array(n).keys()]);
    const oj = new Float32Array(n * 2); if (ojo) for (let i = 0; i < n; i++) { oj[i * 2] = ojo[0]; oj[i * 2 + 1] = ojo[1]; }
    G.setAttribute('aOjo', new THREE.BufferAttribute(oj, 2));
    G.applyMatrix4(this.m.compose(V(x, y, z), this.q.setFromEuler(this.e.set(rx, ry, rz)), V(sx, sy, sz)));
    if (sx * sy * sz < 0) { const ix = G.index.array; for (let i = 0; i < ix.length; i += 3) { const k = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = k; } }
    this.L.push(G); return this;
  }
  geo() { const g = mergeGeometries(this.L, false); this.L = []; return g; }
  get vacia() { return !this.L.length; }
}

// Material de la gente: suave, con parpadeo y boca que se abre al hablar, calculados en la placa de video (no cuestan mallas)
export const uGente = { uT: { value: 0 }, uHabla: { value: new THREE.Vector4(0, -999, 0, 0) } };
export const mGente = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
mGente.onBeforeCompile = sh => {
  sh.uniforms.uGT = uGente.uT; sh.uniforms.uHabla = uGente.uHabla;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aOjo; uniform float uGT; uniform vec4 uHabla;').replace('#include <begin_vertex>', `#include <begin_vertex>
  if (aOjo.x > 0.5) {
    vec3 gw = modelMatrix[3].xyz;
    if (aOjo.x < 1.5) { float f = fract(sin(dot(floor(modelMatrix[0].xyz * 0.0) + floor(gw.xzy * 0.02), vec3(12.9898, 78.233, 37.719))) * 43758.5453), k = fract(uGT / (3.1 + f * 1.7) + f); transformed.y = aOjo.y + (transformed.y - aOjo.y) * (1.0 - 0.9 * (smoothstep(0.0, 0.012, k) - smoothstep(0.026, 0.042, k))); }
    else { float w = distance(gw.xz, uHabla.xz) < 1.0 ? uHabla.w : 0.0; if (aOjo.x < 2.5) { transformed.y = aOjo.y - 0.0085 * w + (transformed.y - aOjo.y) * (1.0 + 1.25 * w); transformed.x *= 1.0 - 0.05 * w; transformed.z += 0.004 * min(w, 1.0); } else transformed.y -= 0.0175 * w * max(0.0, 1.0 - transformed.x * transformed.x / 0.0072); }
  }`);
};
mGente.customProgramCacheKey = () => 'gente2'; contraluz(mGente, 0.8);

// ================= CABALLO =================
// Proporciones de un criollo: cruz a 1,75, cuello musculoso, grupa redonda y patas finas con menudillo y casco. Mira hacia +z.
const PEC = [[0, 1.40, -0.89, 0.12, 0.15], [0, 1.42, -0.80, 0.23, 0.255], [0, 1.42, -0.58, 0.30, 0.325], [0, 1.385, -0.28, 0.295, 0.315], [0, 1.35, 0.05, 0.315, 0.335], [0, 1.36, 0.34, 0.29, 0.35], [0, 1.39, 0.58, 0.25, 0.35], [0, 1.38, 0.76, 0.205, 0.285], [0, 1.36, 0.87, 0.14, 0.20]];
const CUE = [[0, -0.36, -0.12, 0.20, 0.27], [0, -0.16, 0.02, 0.195, 0.33], [0, 0.04, 0.09, 0.165, 0.30], [0, 0.22, 0.16, 0.13, 0.235], [0, 0.40, 0.25, 0.108, 0.185], [0, 0.56, 0.33, 0.097, 0.158], [0, 0.69, 0.40, 0.09, 0.135]];
const CAB = [[0, 0.75, 0.36, 0.075, 0.09], [0, 0.70, 0.45, 0.108, 0.135], [0, 0.61, 0.555, 0.105, 0.135], [0, 0.50, 0.665, 0.08, 0.10], [0, 0.39, 0.765, 0.066, 0.076], [0, 0.315, 0.835, 0.068, 0.074], [0, 0.27, 0.875, 0.05, 0.05]];
const MAN = [[0, 0.16, 0, 0.09, 0.16], [0, -0.06, 0, 0.095, 0.15], [0, -0.28, -0.01, 0.07, 0.092], [0, -0.44, 0, 0.055, 0.062], [0, -0.52, 0.005, 0.058, 0.064], [0, -0.60, 0, 0.043, 0.048], [0, -0.84, 0, 0.038, 0.044], [0, -0.92, 0.0, 0.049, 0.054], [0, -0.99, 0.025, 0.043, 0.046], [0, -1.03, 0.04, 0.056, 0.062]];
const PAT = [[0, 0.16, 0.02, 0.11, 0.22], [0, -0.06, 0.04, 0.115, 0.21], [0, -0.26, 0.05, 0.095, 0.15], [0, -0.42, -0.01, 0.066, 0.09], [0, -0.55, -0.09, 0.052, 0.068], [0, -0.64, -0.10, 0.046, 0.055], [0, -0.86, -0.065, 0.041, 0.046], [0, -0.955, -0.055, 0.05, 0.056], [0, -1.03, -0.03, 0.044, 0.047], [0, -1.07, -0.015, 0.057, 0.063]];
const COL = [[0, 0.02, 0.05, 0.045, 0.05], [0, 0.0, -0.05, 0.055, 0.055], [0, -0.14, -0.13, 0.07, 0.065], [0, -0.42, -0.18, 0.085, 0.08], [0, -0.70, -0.18, 0.07, 0.07], [0, -0.92, -0.15, 0.02, 0.02]];
export const CABALLO = { cuello: [0, 1.60, 0.60], patas: [[-0.165, 1.12, 0.52], [0.165, 1.12, 0.52], [-0.175, 1.16, -0.58], [0.175, 1.16, -0.58]], cola: [0, 1.60, -0.86] };
// Devuelve las piezas por separado; quien lo use las anima o las funde
export function caballoPartes(o) {
  const det = o.det || 1, sg = det > 1 ? 16 : 10, sub = det > 1 ? 2 : 1, piel = o.pelo, cr1 = o.crin, som = new THREE.Color(piel).multiplyScalar(0.62), cl = new THREE.Color(piel), tmp = new THREE.Color();
  const tinta = o.color || ((x, y, z) => tmp.copy(cl).lerp(som, THREE.MathUtils.clamp((1.28 - y) * 1.6, 0, 0.55)));
  const cuerpo = new Masa(), cuello = new Masa(), cola = new Masa(), patas = [];
  cuerpo.add(loft(PEC, { seg: sg + 2, sub, cap: [0.7, 0.8] }), tinta);
  for (const s of [-1, 1]) { cuerpo.add(bola(1, sg, 8), tinta, s * 0.13, 1.36, -0.56, 0.18, 0.31, 0.29).add(bola(1, sg, 8), tinta, s * 0.11, 1.33, 0.50, 0.165, 0.31, 0.23, 0.3); }
  // cuello y cabeza
  const tc = o.color || cl; cuello.add(loft(CUE, { seg: sg, sub, cap: [null, 0.6] }), tc).add(loft(CAB, { seg: sg, sub, cap: [0.7, 0.6], exp: 2.3 }), o.color || ((x, y) => tmp.copy(cl).lerp(som, THREE.MathUtils.clamp((0.42 - y) * 5, 0, 1))));
  for (const s of [-1, 1]) {
    cuello.add(loft([[0, 0, 0, 0.032, 0.022], [0, 0.07, 0.0, 0.036, 0.02], [0, 0.17, 0.02, 0.006, 0.006]], { seg: 6 }), tc, s * 0.058, 0.80, 0.36, 1, 1, 1, 0.1, 0, -s * 0.22);
    cuello.add(bola(0.026, 8, 6), o.color || 0x120c08, s * 0.094, 0.665, 0.565, 0.7, 1, 1.1).add(bola(0.03, 6, 5), tc, s * 0.088, 0.695, 0.56, 0.8, 0.5, 1.5);
    cuello.add(bola(0.018, 6, 5), o.color || 0x1a1010, s * 0.046, 0.345, 0.865, 0.7, 1, 0.8);
  }
  // crin: mechones que caen hacia un lado, y el tupé
  const nm = det > 1 ? 13 : 8;
  for (let i = 0; i < nm; i++) { const u = i / (nm - 1), y = 0.12 + u * 0.68, z = -0.21 + u * 0.44 + Math.sin(u * 3) * 0.03, L = 0.24 + 0.10 * Math.sin(u * 3.1), k = (i % 3) * 0.02; cuello.add(loft([[0, 0.02, 0, 0.03, 0.055], [-0.055, -0.01, 0.02, 0.04, 0.06], [-0.10 - (1 - u) * 0.05, -L * 0.5, 0.05 + k, 0.03, 0.05], [-0.11 - (1 - u) * 0.06, -L, 0.06 + k, 0.008, 0.012]], { seg: 6 }), o.colorCrin || cr1, 0, y, z); }
  cuello.add(loft([[0, 0.83, 0.34, 0.03, 0.03], [0, 0.82, 0.44, 0.045, 0.03], [0.01, 0.72, 0.545, 0.03, 0.02], [0.02, 0.62, 0.62, 0.006, 0.006]], { seg: 6 }), o.colorCrin || cr1);
  CABALLO.patas.forEach((_, i) => { const m = new Masa(), S = i < 2 ? MAN : PAT, y0 = S[S.length - 1][1], z0 = S[S.length - 1][2], fin = -[1.12, 1.12, 1.16, 1.16][i];
    m.add(loft(S, { seg: det > 1 ? 12 : 8, sub, cap: [0.6, null] }), o.color || ((x, y) => tmp.copy(cl).lerp(som, THREE.MathUtils.clamp((0.16 - y) * 1.6, 0, 0.55)).lerp(o.calzado ? _k.set(o.calzado) : som, THREE.MathUtils.smoothstep(-y, 0.35, 0.75))));
    m.add(loft([[0, y0 + 0.01, z0, 0.058, 0.064], [0, fin, z0 + 0.03, 0.074, 0.085]], { seg: det > 1 ? 12 : 8, cap: [null, 0] }), o.color || 0x2a211b); patas.push(m); });
  cola.add(loft(COL, { seg: det > 1 ? 10 : 7, sub, cap: [0.4, 0.6], fix: (x, y, z, t, th) => { const k = 1 + 0.10 * Math.sin(th * 5) * t; return [x * k, y, z]; } }), o.colorCrin || cr1);
  if (o.recado) recado(cuerpo, o);
  if (o.freno !== false && (o.recado || o.freno)) freno(cuello, o);
  return { cuerpo, cuello, cola, patas };
}
const _k = new THREE.Color();
const lomo = (z0, z1, n) => { const P = []; for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n; let k = 0; while (k < PEC.length - 2 && PEC[k + 1][2] < z) k++; const a = PEC[k], b = PEC[k + 1], t = (z - a[2]) / (b[2] - a[2]); P.push(a.map((v, q) => v + (b[q] - v) * t)); } return P; };
function recado(m, o) {   // matra, bastos, cojinillo, cincha y estribos
  const cu = o.cuero || 0x4a2c1a, C = o.color;
  m.add(envoltura(lomo(-0.42, 0.30, 5), 0.05, Math.PI - 0.05, { grow: 0.028, th: 0.03, seg: 10 }), C || ((x, y, z, t, a) => (a < 0.09 || a > 0.91) ? 0xf0e6cf : (o.matra || 0x9b2226)));
  m.add(envoltura(lomo(-0.34, 0.24, 4), 0.55, Math.PI - 0.55, { grow: 0.055, th: 0.04, seg: 8 }), C || cu);
  m.add(envoltura(lomo(-0.28, 0.20, 5), 0.72, Math.PI - 0.72, { grow: 0.10, th: 0.06, seg: 10 }), C || (o.cojinillo || 0xe9dcc0));
  m.add(loft([[0, 1.72, 0.27, 0.13, 0.035], [0, 1.80, 0.25, 0.09, 0.035]], { seg: 8 }), C || cu).add(loft([[0, 1.73, -0.36, 0.16, 0.035], [0, 1.81, -0.39, 0.11, 0.03]], { seg: 8 }), C || cu);
  m.add(envoltura(lomo(0.26, 0.33, 1), 0, Math.PI * 2, { grow: 0.012, th: 0.02, seg: 18 }), C || cu);
  if (o.estribos !== false) for (const s of [-1, 1]) { m.add(loft([[s * 0.335, 1.55, 0.02, 0.02, 0.03], [s * 0.36, 1.2, 0.04, 0.016, 0.03], [s * 0.36, 0.98, 0.05, 0.012, 0.02]], { seg: 5 }), C || cu); m.add(new THREE.TorusGeometry(0.075, 0.014, 5, 12), C || 0xc9ced4, s * 0.36, 0.91, 0.05); }
}
function freno(m, o) {   // cabezada y riendas
  const C = o.color || o.cuero || 0x3a2414;
  m.add(new THREE.TorusGeometry(0.085, 0.011, 5, 14), C, 0, 0.44, 0.72, 0.98, 1.08, 1, 0.85).add(new THREE.TorusGeometry(0.125, 0.011, 5, 14), C, 0, 0.70, 0.45, 0.95, 1.22, 1, 0.95);
  for (const s of [-1, 1]) { m.add(loft([[s * 0.108, 0.72, 0.47, 0.008, 0.012], [s * 0.088, 0.47, 0.71, 0.008, 0.012]], { seg: 4 }), C); if (o.riendas !== false) m.add(loft([[s * 0.075, 0.40, 0.70, 0.008, 0.012], [s * 0.15, 0.22, 0.42, 0.008, 0.012], [s * 0.17, 0.22, 0.08, 0.008, 0.012], [s * 0.06, 0.28, -0.28, 0.008, 0.012]], { seg: 4, sub: 3 }), C); }
}
// Un caballo entero en una sola geometría, con la pose pedida
export function caballoGeo(o = {}) {
  const P = caballoPartes(o), L = [], M = new THREE.Matrix4(), po = o.pose || {}, pon = (m, p, rx = 0, ry = 0, rz = 0) => { const g = m.geo(); g.applyMatrix4(M.compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1))); L.push(g); };
  pon(P.cuerpo, [0, 0, 0]); pon(P.cuello, CABALLO.cuello, po.cuello || 0, po.gira || 0); pon(P.cola, CABALLO.cola, po.cola || 0); P.patas.forEach((m, i) => { if (po.sinPata === i) return; pon(m, CABALLO.patas[i], (po.patas || [])[i] || 0); });
  if (o.extra) L.push(o.extra.geo());
  return mergeGeometries(L, false);
}

// ================= GENTE =================
// Misma altura y mismas articulaciones que siempre (cadera 0,82; hombro 1,62; cabeza 2,02), con cuerpo, manos, cara, pelo y ropa modelados.
const TORSO = f => f ? [[0, 0.70, 0, 0.20, 0.13], [0, 0.76, 0, 0.29, 0.195], [0, 0.86, 0, 0.32, 0.225], [0, 1.0, 0, 0.292, 0.205], [0, 1.13, 0, 0.258, 0.182], [0, 1.30, 0.012, 0.30, 0.215], [0, 1.44, 0.012, 0.345, 0.215], [0, 1.545, 0, 0.365, 0.175], [0, 1.625, 0, 0.27, 0.145], [0, 1.70, 0, 0.13, 0.12]]
  : [[0, 0.70, 0, 0.20, 0.13], [0, 0.76, 0, 0.28, 0.195], [0, 0.86, 0, 0.30, 0.222], [0, 1.0, 0, 0.292, 0.215], [0, 1.16, 0, 0.302, 0.217], [0, 1.32, 0.005, 0.345, 0.227], [0, 1.45, 0.005, 0.38, 0.222], [0, 1.555, 0, 0.392, 0.182], [0, 1.64, 0, 0.29, 0.15], [0, 1.715, 0, 0.135, 0.125]];
const PIERNA = [[0, 0.04, 0, 0.11, 0.14], [0, -0.06, 0, 0.142, 0.172], [0, -0.26, 0.005, 0.13, 0.14], [0, -0.40, 0.012, 0.113, 0.122], [0, -0.56, -0.005, 0.108, 0.118], [0, -0.725, 0, 0.115, 0.132]];
const BOMBACHA = [[0, 0.04, 0, 0.11, 0.14], [0, -0.07, 0, 0.158, 0.18], [0, -0.26, 0, 0.17, 0.175], [0, -0.42, 0, 0.175, 0.175], [0, -0.52, 0, 0.155, 0.16], [0, -0.58, 0, 0.10, 0.11]];
const BRAZO = [[0, -0.045, 0, 0.095, 0.115], [0, -0.14, 0, 0.108, 0.12], [0, -0.26, 0, 0.098, 0.105], [0, -0.38, 0, 0.09, 0.096], [0, -0.52, 0.01, 0.083, 0.088], [0, -0.655, 0.015, 0.082, 0.086]];
const ZAP = [[0, -0.735, -0.115, 0.06, 0.055], [0, -0.725, -0.06, 0.088, 0.09], [0, -0.725, 0.04, 0.098, 0.088], [0, -0.752, 0.13, 0.102, 0.066], [0, -0.77, 0.205, 0.085, 0.045]];
const mz = (a, b, t) => a + (b - a) * t, cl01 = v => Math.max(0, Math.min(1, v)), ss = (a, b, v) => { const t = cl01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const tono = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
const rnd = s => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

function mano(M0, piel, s, D) {   // s: lado del pulgar hacia el cuerpo
  const m = new Masa();
  m.add(loft([[0, -0.62, 0.012, 0.05, 0.052], [0, -0.70, 0.015, 0.048, 0.062], [0, -0.76, 0.018, 0.046, 0.076], [0, -0.80, 0.02, 0.042, 0.074]], { seg: D ? 8 : 6, cap: [null, D ? 0.4 : 1.8] }), piel);
  if (D) for (let i = 0; i < 4; i++) { const z = 0.075 - i * 0.037, L = [0.085, 0.10, 0.092, 0.07][i]; m.add(loft([[0, -0.79, z, 0.021, 0.0205], [s * 0.008, -0.79 - L * 0.55, z + 0.002, 0.021, 0.02], [s * 0.028, -0.79 - L, z + 0.002, 0.016, 0.015]], { seg: D ? 6 : 4 }), piel); }
  if (D) m.add(loft([[s * 0.02, -0.70, 0.06, 0.024, 0.024], [s * 0.035, -0.755, 0.105, 0.023, 0.023], [s * 0.04, -0.81, 0.118, 0.017, 0.017]], { seg: D ? 6 : 4 }), piel);
  const g = m.geo(); g.translate(0, 0.62, -0.015); g.scale(1.14, 1.10, 1.14); g.translate(0, -0.62, 0.015); M0.L.push(g);
}
const caraZ = (x, y, W) => { const q = Math.max(0, -y / 0.355), k = W * (1 - 0.2 * q * q), v = 1 - (x / k) ** 2 - (y > 0 ? y / 0.345 : y / 0.355) ** 2; return Math.sqrt(Math.max(0, v)) * 0.315 * (1 - 0.048 * q) + 0.02 * q; };
function cabeza(m, o, R) {
  const fem = o.fem, piel = new THREE.Color(o.skin), rosa = new THREE.Color(o.skin).lerp(new THREE.Color(0xd8503c), 0.30), som = tono(o.skin, 0.80), c = new THREE.Color(), W = fem ? 0.305 : 0.315, nin = o.nino;
  // cráneo con pómulos, sienes y mandíbula
  const D = o.det, g = new THREE.SphereGeometry(1, D ? 20 : 12, D ? 16 : 9), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const q = cl01(-y), f = cl01(z);
    x *= W * (1 - (fem ? 0.30 : 0.20) * q * q + 0.05 * (1 - Math.abs(y + 0.15)) * f); z = z * (z > 0 ? 0.315 : 0.33) * (1 - 0.12 * q * (z > 0 ? 0.4 : 2)); z += 0.02 * q * f; { const mt = Math.exp(-((p.getX(i) / 0.42) ** 2 + ((y + 0.86) / 0.24) ** 2)) * ss(-0.2, 0.3, p.getZ(i)); z += 0.075 * mt; } y *= y > 0 ? 0.345 : (nin ? 0.33 : 0.355);
    p.setXYZ(i, x, y, z); }
  g.computeVertexNormals();
  m.add(g, (x, y, z) => { c.copy(piel); if (z > 0) c.lerp(rosa, 0.85 * Math.exp(-((Math.abs(x) - 0.17) ** 2 + (y + 0.085) ** 2) / 0.006)); if (y < -0.24) c.lerp(som, ss(-0.27, -0.36, y - z * 0.12) * 0.7); return c; });
  for (const s of [-1, 1]) {
    m.add(bola(1, D ? 8 : 5, D ? 6 : 4), piel, s * (W + 0.005), -0.01, -0.015, 0.032, 0.072, 0.048, 0, -s * 0.35, 0); if (D) m.add(bola(1, 6, 5), som, s * (W + 0.018), -0.01, 0.0, 0.020, 0.046, 0.030, 0, -s * 0.35, 0);
    const ex = s * 0.115, ey = 0.03, ez = 0.272, k = nin ? 1.1 : 0.95, oj = [1, ey - 0.012];
    m.add(frente(D ? 8 : 5, D ? 7 : 4), 0xfdfaf4, ex, ey, ez, 0.055 * k, 0.045 * k, 0.026, 0, s * 0.34, 0, oj);
    if (D) m.add(frente(7, 6), o.ojos || 0x4a2c16, ex - s * 0.004, ey - 0.001, ez + 0.014, 0.037 * k, 0.040 * k, 0.018, 0, s * 0.22, 0, oj);
    m.add(frente(D ? 6 : 4, D ? 5 : 4), 0x0d0907, ex - s * 0.004, ey - 0.001, ez + 0.022, 0.0215 * k, 0.0235 * k, 0.013, 0, s * 0.22, 0, oj);
    if (D) m.add(frente(4, 4), 0xffffff, ex + 0.010, ey + 0.015, ez + 0.032, 0.0085, 0.0095, 0.006, 0, 0, 0, oj);
    if (D) m.add(new THREE.TorusGeometry(0.056 * k, fem ? 0.0105 : 0.007, 3, 8, Math.PI * 0.84), fem ? 0x1a100c : tono(o.skin, 0.42), ex, ey - 0.010, ez + 0.006, 1.04, 0.86, 1, -0.10, s * 0.34, 0.25, oj);   // párpado y pestañas
    // ceja
    const cj = o.ceja || o.hair || 0x2a1c12; m.add(loft([[-0.055, 0, 0, 0.006, 0.007], [-0.01, 0.013, 0.012, 0.012, 0.012], [0.05, 0.0, 0.0, 0.005, 0.006]].map(q => [q[0], q[1], q[2], q[4], q[3]]), { seg: D ? 5 : 3 }), cj, s * 0.122, 0.108, 0.278, s, fem ? 0.8 : 1.2, 1, -0.2, s * 0.34, s * 0.10);
  }
  // nariz, boca
  m.add(loft([[0, 0.06, 0.30, 0.020, 0.016], [0, 0.0, 0.325, 0.024, 0.022], [0, -0.05, 0.345, fem ? 0.032 : 0.038, 0.032], [0, -0.078, 0.33, fem ? 0.028 : 0.034, 0.022]], { seg: D ? 8 : 5 }), (x, y) => c.copy(piel).lerp(rosa, y < -0.03 ? 0.5 : 0.1));
  // sonrisa: sigue la curva de la cara; la mancha oscura del medio es la boca, que se abre al hablar
  const by = -0.165, SZ = (x, y) => caraZ(x, y, W), an = nin ? 0.075 : 0.088, arco = (dy, r0, h) => [-1, -0.6, 0, 0.6, 1].map(u => { const x = u * an, y = by + dy + (0.032 - h) * u * u; return [x, y, SZ(x, y) + 0.004, r0 * (1 - 0.55 * Math.abs(u) ** 3), r0 * (1 - 0.6 * Math.abs(u) ** 3)]; });
  m.add(bola(1, 10, 6), 0x5a1a18, 0, by + 0.001, SZ(0, by) - 0.006, 0.055, 0.008, 0.016, 0.1, 0, 0, [2, by]);
  const lab = fem ? 0xb8433f : tono(o.skin, 0.62).lerp(new THREE.Color(0xa03a34), 0.35);
  for (const a of !D || o.bigote || o.beard ? [1] : [0, 1]) m.add(loft(arco(a ? -0.010 : 0.007, a ? 0.0125 : 0.0085, a ? 0.004 : 0), { seg: D ? 5 : 3 }), lab, 0, 0, 0, 1, 1, 1, 0, 0, 0, a ? [3, by] : null);
  if (D) for (const s of [-1, 1]) m.add(bola(1, 5, 4), tono(o.skin, 0.72), s * (an + 0.008), by + 0.034, SZ(an + 0.008, by + 0.034) - 0.004, 0.008, 0.012, 0.008);
  if (o.anteojos) {   // armazón redondo con patillas; el vidrio es oscuro solo en los de sol
    const C = o.anteojos === 'sol' ? 0x20242c : o.anteojos === true ? 0x3a3a3a : o.anteojos; for (const s of [-1, 1]) { m.add(new THREE.TorusGeometry(0.072, 0.010, 5, D ? 18 : 10), C, s * 0.115, 0.024, 0.312, 1.08, 0.95, 1, 0, s * 0.24, 0); if (o.anteojos === 'sol') m.add(new THREE.CircleGeometry(0.070, 16), 0x2a2f3a, s * 0.115, 0.024, 0.311, 1.08, 0.95, 1, 0, s * 0.24, 0); m.add(loft([[s * 0.185, 0.035, 0.29, 0.007, 0.010], [s * 0.30, 0.04, 0.12, 0.006, 0.009], [s * 0.325, 0.03, -0.03, 0.006, 0.009]], { seg: 4, sub: 2 }), C); }
    m.add(loft([[-0.042, 0.032, 0.325, 0.008, 0.008], [0, 0.044, 0.342, 0.008, 0.008], [0.042, 0.032, 0.325, 0.008, 0.008]], { seg: 5, sub: 2 }), C);
  }
  if (o.aros) for (const s of [-1, 1]) m.add(new THREE.TorusGeometry(0.036, 0.008, 5, 12), 0xffd23f, s * (W + 0.012), -0.115, -0.01, 1, 1.2, 1, 0, 0.5 * s, 0);
  if (o.arrugas && D) for (const s of [-1, 1]) { m.add(new THREE.TorusGeometry(0.09, 0.0045, 3, 8, 1.2), som, s * 0.05, -0.12, 0.297, 1, 1, 1, 0, s * 0.3, s > 0 ? -0.75 : 2.65); m.add(bola(1, 6, 4), som, s * 0.12, -0.03, 0.292, 0.045, 0.006, 0.012, 0, s * 0.3, -s * 0.15); }
}
function pelo(m, o, R) {
  const hex = o.hair, est = o.peinado, base = new THREE.Color(hex), osc = tono(hex, 0.68), cla = tono(hex, 1.25), c = new THREE.Color(), hat = !!o.hat, ph = R() * 6;
  const atras = { corto: -0.17, raya: -0.17, rulos: -0.20, melena: -0.34, cola: -0.16, rodete: -0.14 }[est], frente = { corto: 0.185, raya: 0.17, rulos: 0.165, melena: 0.17, cola: 0.20, rodete: 0.20 }[est];
  const g = new THREE.SphereGeometry(1, o.det ? 24 : 14, o.det ? 16 : 9), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const az = Math.atan2(x, z), a = Math.abs(az), lado = ss(0.75, 1.35, a), nuca = ss(1.35, 1.95, a);
    // hasta dónde baja el pelo según hacia dónde mira ese punto de la cabeza
    let lim = mz(frente + (est === 'raya' ? 0.045 * Math.sin(az * 1.4 + 0.5) : est === 'melena' ? 0.03 * Math.cos(az * 3) : 0.012 * Math.sin(az * 7 + ph)), est === 'melena' ? -0.16 : o.fem ? 0.0 : -0.03, lado); lim = mz(lim, atras, nuca);
    const Y = y * (y > 0 ? 0.35 : 0.36), hay = ss(lim - 0.02, lim + 0.045, Y), vol = hat ? 0.012 : { corto: 0.030, raya: 0.045, rulos: 0.075, melena: 0.05, cola: 0.028, rodete: 0.026 }[est];
    let gr = mz(-0.05, vol, hay); if (!hat && hay > 0.5) { if (est === 'raya') gr += 0.022 * ss(0.05, 0.3, y) * (1 + Math.sin(az * 1.0 - 0.6)); if (est === 'rulos') gr += 0.030 * Math.sin(x * 17 + ph) * Math.sin(y * 16) * Math.sin(z * 17); if (est === 'melena' && y < 0.1) gr += 0.03 * nuca; }
    if (hat && y > 0.35) gr = -0.02;
    gr += hay * 0.006 * Math.sin(az * 22 + y * 3 + ph);
    const q = cl01(-y);
    x *= (0.315 + gr) * (1 - (est === 'melena' ? 0.02 : 0.16) * q); z *= 0.325 + gr; y = Y + y * gr; if (est === 'melena' && y < -0.1) y -= 0.05 * nuca * hay;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals(); m.add(g, (x, y, z) => { const k = Math.sin(Math.atan2(x, z) * 22 + y * 9 + ph); return c.copy(base).lerp(k > 0 ? cla : osc, Math.abs(k) * 0.35).lerp(osc, ss(0.0, -0.3, y) * 0.5); });
  if (est === 'cola') { m.add(new THREE.TorusGeometry(0.055, 0.02, 5, 10), o.gomita || 0xd8434a, 0, 0.10, -0.355, 1, 1, 1, 0.5); m.add(loft([[0, 0.11, -0.34, 0.045, 0.045], [0, 0.09, -0.42, 0.07, 0.065], [0, -0.06, -0.48, 0.082, 0.07], [0, -0.26, -0.46, 0.065, 0.055], [0.01, -0.42, -0.42, 0.015, 0.015]], { seg: 9, sub: 2, fix: (x, y, z, t, th) => { const k = 1 + 0.09 * Math.sin(th * 4) * t; return [x * k, y, z]; } }), (x, y, z, t, th) => c.copy(base).lerp(osc, 0.5 + 0.5 * Math.sin(th * 4))); }
  if (o.trenza) { m.add(loft([[0.235, -0.12, -0.14, 0.06, 0.06], [0.285, -0.24, -0.03, 0.062, 0.062], [0.275, -0.325, 0.13, 0.062, 0.056], [0.25, -0.44, 0.255, 0.058, 0.05], [0.235, -0.60, 0.292, 0.05, 0.042], [0.23, -0.70, 0.292, 0.034, 0.03]], { seg: 10, sub: 5, fix: (x, y, z, t, th) => { const k = 0.012 * Math.sin(t * 34 + (th > 0 ? 0 : Math.PI)); return [x + k, y + 0.5 * k, z + 0.004 * Math.cos(t * 68)]; } }), (x, y, z, t, th) => c.copy(base).lerp(osc, 0.5 + 0.5 * Math.sin(t * 34 + th))).add(new THREE.TorusGeometry(0.034, 0.014, 5, 10), o.gomita || 0xd8434a, 0.23, -0.70, 0.292, 1, 1, 1, Math.PI / 2).add(loft([[0.23, -0.70, 0.292, 0.03, 0.026], [0.23, -0.75, 0.292, 0.036, 0.03], [0.232, -0.81, 0.288, 0.008, 0.008]], { seg: 7, sub: 2 }), osc); }   // trenza sobre el hombro
  if (est === 'rodete') { m.add(new THREE.TorusGeometry(0.075, 0.05, 7, 12), base, 0, 0.17, -0.36, 1, 1, 1, 0.45).add(bola(0.06, 8, 6), osc, 0, 0.17, -0.36); }
  if (est === 'rulos' && !hat && o.det) for (let i = 0; i < 26; i++) { const a = R() * 6.28, e = 0.15 + R() * 1.25, rr = 0.375, x = Math.cos(e) * Math.sin(a) * rr, y = Math.sin(e) * rr + 0.02, z = Math.cos(e) * Math.cos(a) * rr - 0.02; if (z > 0.18 && y < 0.24) continue; m.add(bola(1, 6, 5), i % 2 ? base : cla, x, y, z, 0.075, 0.07, 0.075, R(), R(), 0); }
}
function sombrero(m, o) {
  const col = o.hatColor, osc = tono(col, 0.72), L = (P, s = 22) => { const g = new THREE.LatheGeometry(P.map(q => new THREE.Vector2(q[0], q[1])), o.det ? s : 12); return g; }, c = new THREE.Color(), b = new THREE.Color(col);
  if (o.hat === 'ala') {
    const g = L([[0.30, 0.165], [0.46, 0.168], [0.62, 0.19], [0.635, 0.205], [0.61, 0.21], [0.46, 0.195], [0.345, 0.20], [0.335, 0.30], [0.315, 0.42], [0.27, 0.485], [0.16, 0.49], [0.001, 0.455]], 26), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r > 0.36 && y < 0.25) p.setY(i, y + (Math.abs(x) - 0.62 * Math.abs(z)) * 0.13 * ss(0.36, 0.62, r)); if (y > 0.36) p.setXYZ(i, x * (1 - 0.16 * ss(0, 0.3, z)), y - 0.055 * Math.exp(-(x * x) / 0.006) * ss(0.4, 0.46, y), z); }
    g.computeVertexNormals(); m.add(g, (x, y, z) => c.copy(b).lerp(osc, y < 0.175 ? 0.8 : 0.2 * Math.sin(z * 9) ** 2)); m.add(new THREE.CylinderGeometry(0.338, 0.35, 0.065, 24, 1, true), o.band || 0x5a3a22, 0, 0.24, 0);
  }
  if (o.hat === 'casco') {
    m.add(L([[0.335, 0.10], [0.385, 0.105], [0.39, 0.135], [0.375, 0.24], [0.33, 0.36], [0.235, 0.455], [0.12, 0.492], [0.001, 0.50]]), col).add(L([[0.33, 0.10], [0.43, 0.10], [0.435, 0.115], [0.38, 0.135]]), col, 0, 0, 0.03);
    m.add(loft([[0, 0.14, 0.37, 0.15, 0.025], [0, 0.115, 0.46, 0.14, 0.014], [0, 0.10, 0.52, 0.09, 0.01]].map(q => q), { seg: 10 }), col); for (const x of [-0.10, 0, 0.10]) m.add(new THREE.TorusGeometry(0.385 - Math.abs(x) * 0.25, 0.018, 5, 14, Math.PI * 0.86), tono(col, 0.94), x, 0.115, 0, 1, 1, 1, 0, Math.PI / 2, 0.22);
    m.add(new THREE.BoxGeometry(0.10, 0.075, 0.02), 0x1d6fb8, 0, 0.27, 0.367, 1, 1, 1, -0.28); for (const s of [-1, 1]) m.add(loft([[s * 0.335, 0.12, 0.02, 0.008, 0.016], [s * 0.315, -0.1, 0.06, 0.006, 0.014], [s * 0.15, -0.31, 0.13, 0.006, 0.014]], { seg: 4, sub: 2 }), 0x2b2d33);
  }
  if (o.hat === 'boina') {
    const g = L([[0.30, 0.15], [0.335, 0.165], [0.34, 0.20], [0.43, 0.255], [0.455, 0.305], [0.40, 0.36], [0.24, 0.395], [0.001, 0.40]], 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = ss(0.2, 0.3, y); p.setXYZ(i, x + 0.045 * k, y - 0.09 * x * k + 0.010 * k * Math.sin(x * 9 + z * 7), z - 0.02 * k); } g.computeVertexNormals();
    m.add(g, (x, y) => c.copy(b).lerp(osc, y < 0.205 ? 0.7 : 0)).add(loft([[0.05, 0.38, -0.02, 0.013, 0.013], [0.06, 0.445, -0.02, 0.01, 0.01]], { seg: 5 }), osc);
  }
  if (o.hat === 'gorra') {
    m.add(L([[0.335, 0.10], [0.348, 0.115], [0.352, 0.20], [0.325, 0.31], [0.24, 0.395], [0.12, 0.43], [0.001, 0.438]]), (x, y, z) => c.copy(b).lerp(osc, (Math.abs(Math.sin(Math.atan2(x, z) * 3)) < 0.13 ? 0.45 : 0) + (y < 0.118 ? 0.3 : 0))).add(bola(0.022, 6, 5), osc, 0, 0.44, 0);
    const v = new THREE.CylinderGeometry(0.34, 0.34, 0.022, 20, 1, false, -1.15, 2.3), q = v.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i); q.setXYZ(i, x, q.getY(i) - x * x * 0.55 - Math.max(0, z) * 0.12, z * 1.02); } v.computeVertexNormals(); m.add(v, osc, 0, 0.165, 0.235, 0.9, 1, 0.92);
    m.add(bola(1, 10, 6), o.insignia || 0xf6f3ea, 0, 0.245, 0.335, 0.06, 0.05, 0.02, -0.25);
  }
}
function barba(m, o) {
  const c = new THREE.Color(), g = o.bigote && !o.beard ? (o.hair ?? 0xd8d8d8) : o.beard, osc = tono(g, 0.8), b = new THREE.Color(g);
  if (o.beard) { m.add(loft([[0, -0.10, 0.12, 0.292, 0.17], [0, -0.21, 0.17, 0.262, 0.17], [0, -0.36, 0.21, 0.205, 0.135], [0, -0.54, 0.245, 0.135, 0.095], [0, -0.74, 0.255, 0.03, 0.03]], { seg: 14, sub: 3, cap: [null, 0.5], fix: (x, y, z, t, th) => { const k = 1 + 0.07 * Math.sin(th * 7 + t * 4); return [x * k, y, y > -0.13 && z > 0.2 ? 0.2 : z + 0.02 * Math.sin(th * 7) * t]; } }), (x, y, z, t, th) => c.copy(b).lerp(osc, 0.5 + 0.5 * Math.sin(th * 7 + t * 4))); }
  for (const s of [-1, 1]) m.add(loft([[0, 0.006, 0.02, 0.02, 0.024], [0.05, 0, 0.012, 0.022, 0.026], [0.105, -0.022, -0.018, 0.016, 0.018], [0.15, -0.012, -0.06, 0.004, 0.005]].map(q => [q[0], q[1], q[2], q[4], q[3]]), { seg: 7, sub: 2 }), g, 0, -0.108, 0.318, s, 1, 1);
}
// opciones de apariencia que no vinieron dadas: salen de los colores del personaje, así cada uno es siempre igual
export function rasgos(o) {
  let h = 2166136261; for (const v of [o.skin, o.shirt, o.pants, o.hair, o.scale]) h = Math.imul(h ^ Math.round((v || 7) * 100), 16777619) >>> 0; const R = rnd(h);
  const canas = o.hair !== undefined && new THREE.Color(o.hair).getHSL({}).l > 0.72 && new THREE.Color(o.hair).getHSL({}).s < 0.12;
  const r = Object.assign({ R }, o); r.nino = o.nino ?? (o.scale && o.scale < 0.8); r.fem = o.fem ?? !!o.pony; r.arrugas = o.arrugas ?? (canas || !!o.beard && canas);
  r.criollo = o.criollo ?? (!!o.poncho || (o.hat === 'boina' && !!o.bigote)); r.peinado = o.peinado || (o.pony ? 'cola' : r.fem ? (R() < 0.6 ? 'melena' : 'rodete') : o.jacket || canas || r.nino ? (R() < 0.6 ? 'raya' : 'corto') : ['corto', 'raya', 'rulos'][Math.floor(R() * 3)]);
  r.corta = o.corta ?? (!o.jacket && !o.sleeve && !o.poncho && !r.criollo && o.shirt !== o.pants && !canas && R() < 0.45); return r;
}
export function gentePartes(o0) {
  const o = rasgos(o0), D = o.det = o0.det ?? 1, R = o.R, c = new THREE.Color(), cu = new Masa(), ca = new Masa(), pi = [new Masa(), new Masa()], br = [new Masa(), new Masa()], F = o.fem, tor = TORSO(F && !o.poncho);
  const tela = (hex, k = 0.72) => { const b = new THREE.Color(hex), d = tono(hex, k), l = new THREE.Color(); return { b, d, f: (x, y, z, t, a) => l.copy(b).lerp(d, cl01(0.10 + 0.55 * ss(1.0, 0.78, y) * (o.shirt === o.pants ? 0.4 : 1) + 0.35 * ss(0.27, 0.36, Math.abs(x)) * ss(1.55, 1.2, y) + 0.12 * Math.sin(y * 21 + x * 7) * Math.sin(x * 9 + 1))) }; };
  const tS = tela(o.shirt), tP = new THREE.Color(o.pants), dP = tono(o.pants, 0.74);
  // torso: la remera termina en el cinto y sigue el pantalón
  const suelta = o.suelta ?? (o.corta && R() < 0.6), yC = 0.905;
  cu.add(loft(tor, { seg: D ? 14 : 9, sub: D ? 2 : 1, exp: 2.35, cap: [0.2, null] }), (x, y, z, t, a) => y < (suelta ? 0.80 : yC) ? c.copy(tP).lerp(dP, 0.35 + 0.65 * ss(0.12, 0, Math.abs(x))) : tS.f(x, y, z, t, a));
  if (!suelta && !o.poncho) { const A = tor[2]; cu.add(loft([[0, 0.885, 0, A[3] + 0.006, A[4] + 0.008], [0, 0.94, 0, A[3] + 0.002, A[4] + 0.004]], { seg: 16, exp: 2.35, cap: [null, null] }), o.shirt === o.pants ? tS.d : 0x3a2618); if (o.shirt !== o.pants) cu.add(new THREE.BoxGeometry(0.085, 0.065, 0.02), o.criollo ? 0xd8dde3 : 0xc9b26a, 0, 0.912, A[4] + 0.012); if (o.criollo) for (const x of [-0.15, -0.09, 0.09, 0.15]) cu.add(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 8), 0xd8dde3, x, 0.912, A[4] + 0.004 - x * x * 0.8, 1, 1, 1, Math.PI / 2, 0, 0); }
  // cuello, cuello de camisa y botones
  cu.add(loft([[0, 1.62, -0.005, 0.115, 0.115], [0, 1.72, 0.0, 0.102, 0.105], [0, 1.84, 0.01, 0.10, 0.105]], { seg: 10, cap: [null, null] }), tono(o.skin, 0.84));
  if (o.corta && R() < 0.5) cu.add(new THREE.TorusGeometry(0.122, 0.018, 5, 16), tS.d, 0, 1.70, 0.005, 1, 1, 1, Math.PI / 2 + 0.15);
  else { for (const s of [-1, 1]) cu.add(loft([[s * 0.10, 1.745, -0.07, 0.02, 0.045], [s * 0.125, 1.735, 0.04, 0.02, 0.05], [s * 0.065, 1.685, 0.135, 0.045, 0.014], [s * 0.075, 1.615, 0.155, 0.012, 0.008]], { seg: 6, sub: 2 }), c.copy(tS.b).lerp(new THREE.Color(0xffffff), 0.12).clone()); if (!o.jacket && D) for (let i = 0; i < 5; i++) cu.add(frente(5, 4), 0xf6f1e4, 0, 1.56 - i * 0.13, 0.232 - (F && i > 2 ? 0.035 : 0.004) - (i === 0 ? 0.03 : 0), 0.0125, 0.0125, 0.007); }
  if (o.bolsillo ?? (!o.jacket && !o.corta && !F)) cu.add(loft([[0.15, 1.44, 0.215, 0.055, 0.012], [0.15, 1.34, 0.222, 0.055, 0.012]], { seg: 8, exp: 5, cap: [0, 0] }), tS.d);
  if (o.jacket) {   // chaqueta abierta con solapas y bolsillos
    const T = tela(o.jacket), S = tor.slice(0, 9).map((q, i) => i ? [q[0], q[1], q[2], q[3] + (i < 4 ? 0.012 : 0), q[4]] : [0, 0.68, 0, 0.315, 0.23]);
    cu.add(envoltura(S, -Math.PI / 2 + 0.40, Math.PI * 1.5 - 0.40, { grow: 0.022, th: 0.03, seg: 18, exp: 2.35 }), T.f);
    for (const s of [-1, 1]) { cu.add(loft([[s * 0.105, 1.725, -0.06, 0.028, 0.04], [s * 0.145, 1.695, 0.05, 0.03, 0.045], [s * 0.165, 1.585, 0.185, 0.045, 0.018], [s * 0.155, 1.44, 0.237, 0.036, 0.014], [s * 0.14, 1.26, 0.236, 0.006, 0.006]], { seg: 7, sub: 2 }), T.d); cu.add(new THREE.BoxGeometry(0.13, 0.025, 0.012), T.d, s * 0.20, 1.02, 0.212, 1, 1, 1, 0, s * 0.45); }
  }
  if (o.poncho) {
    const b = new THREE.Color(o.poncho), d = tono(o.poncho, 0.62), cl = new THREE.Color(0xf0e2c2), S = [[0, 1.745, 0, 0.13, 0.13], [0, 1.70, 0, 0.29, 0.19], [0, 1.63, 0, 0.52, 0.25], [0, 1.46, 0, 0.625, 0.31], [0, 1.22, 0, 0.645, 0.385], [0, 0.98, 0, 0.655, 0.45], [0, 0.84, 0, 0.655, 0.48]];
    cu.add(loft(S, { seg: D ? 26 : 18, sub: 3, exp: 2.2, cap: [null, null], fix: (x, y, z, t, a) => { const k = 1 + 0.045 * Math.sin(a * 9) * ss(0.25, 1, t), v = 0.09 * Math.cos(a * 2) * ss(0.4, 1, t); return [x * k, y + v, z * k]; } }), (x, y, z, t, a) => { const f = t > 0.97 || (t > 0.76 && t < 0.86) || (t > 0.60 && t < 0.64); return f ? cl : c.copy(b).lerp(d, 0.35 + 0.35 * Math.sin(a * 9 + Math.PI)); });
    cu.add(loft(S.slice(3).reverse().map(q => [q[0], q[1], q[2], q[3] - 0.075, q[4] - 0.075]), { seg: 28, exp: 2.2, cap: [null, null] }).scale(1, 1, 1), d);
    cu.add(new THREE.TorusGeometry(0.135, 0.022, 5, 16), d, 0, 1.745, 0, 1, 1, 1, Math.PI / 2);
  }
  if (o.criollo && !o.poncho) { cu.add(new THREE.TorusGeometry(0.128, 0.035, 6, 16), o.panuelo || 0xc0392b, 0, 1.71, 0.01, 1, 1, 1, Math.PI / 2 + 0.2); cu.add(loft([[0, 1.69, 0.13, 0.05, 0.028], [0, 1.60, 0.195, 0.075, 0.016], [0, 1.50, 0.225, 0.008, 0.008]], { seg: 7, sub: 2 }), o.panuelo || 0xc0392b); }
  // piernas: pantalón recto, o bombacha y botas para la gente de campo
  const cin = 0x3a2418;
  pi.forEach((m, i) => { const s = i ? 1 : -1, f = (x, y, z, t, a) => c.copy(tP).lerp(dP, cl01(0.15 + 0.5 * ss(0.02, -0.06, x * s * 0.5) + 0.18 * Math.sin(y * 26 + a * 2) * ss(0.2, 0.5, t)));
    if (o.criollo) { m.add(loft(BOMBACHA, { seg: D ? 12 : 8, sub: 1, cap: [null, 0.1], fix: (x, y, z, t, a) => { const k = 1 + 0.05 * Math.sin(a * 6) * ss(0.2, 0.6, t); return [x * k, y, z * k]; } }), f); m.add(loft([[0, -0.50, 0, 0.115, 0.122], [0, -0.60, -0.005, 0.107, 0.114], [0, -0.74, -0.01, 0.092, 0.11]], { seg: 10, cap: [0.05, null] }), o.botas || cin); }
    else m.add(loft(PIERNA, { seg: D ? 10 : 7, sub: 1, cap: [null, 0.05] }), f);
    const zap = o.criollo ? o.botas || cin : o.zapato || (o.nino ? [0xf2f2ee, 0xd8434a, 0x2f7fc1][Math.floor(R() * 3)] : o.corta ? 0xe9e6dc : 0x33241b);
    m.add(loft(ZAP, { seg: D ? 10 : 6, sub: 1, cap: [0.7, 0.8], fix: (x, y, z) => [x, Math.max(-0.82, y), z] }), (x, y) => y < -0.785 ? (o.corta || o.nino ? 0xf6f4ee : 0x17110d) : zap); });
  if (o.jinete) pi.forEach((m, i) => { m.add(new THREE.TorusGeometry(0.115, 0.017, 5, 12), 0xc9ced4, 0, -0.735, 0.06).add(new THREE.BoxGeometry(0.03, 0.42, 0.045), 0x4a2c1a, i ? 0.10 : -0.10, -0.42, 0.02); m.L.forEach(g => dobla(g, i ? 1 : -1)); });
  // brazos: hombro, manga y mano
  br.forEach((m, i) => { const s = i ? 1 : -1, hex = o.jacket || o.sleeve || o.shirt, b = new THREE.Color(hex), d = tono(hex, 0.72), S = BRAZO.map((q, k) => [q[0] - s * (k === 0 ? 0.055 : k === 1 ? 0.02 : 0), q[1], q[2], q[3] * (F ? 0.88 : 1), q[4] * (F ? 0.88 : 1)]);
    const f = (x, y, z, t, a) => c.copy(b).lerp(d, cl01(0.08 + 0.35 * ss(0.03, -0.09, x * s) + 0.22 * Math.sin(y * 30 + a) * ss(-0.2, -0.45, y)));
    if (o.corta) { const k = S.slice(0, 3); k.push([0, -0.33, 0, 0.108, 0.112]); m.add(loft(k, { seg: 10, sub: 1, cap: [0.6, 0.05] }), f); m.add(loft([[0, -0.28, 0, 0.076, 0.08], [0, -0.40, 0, 0.066, 0.07], [0, -0.52, 0.01, 0.064, 0.069], [0, -0.65, 0.014, 0.055, 0.059]], { seg: 8, sub: 1, cap: [null, null] }), o.skin); }
    else { m.add(loft(S, { seg: D ? 10 : 7, sub: 1, cap: [0.6, 0.08] }), f); m.add(loft([[0, -0.60, 0.014, 0.088, 0.092], [0, -0.665, 0.016, 0.088, 0.092]], { seg: 11, cap: [0.05, 0.05] }), o.jacket ? tS.b : d); }
    mano(m, new THREE.Color(o.skin), -s, D); });
  cabeza(ca, o, R); if (o.hair !== undefined && o.hair !== null) pelo(ca, o, R); if (o.hat) { if (o.hair === undefined || o.hair === null) pelo(ca, Object.assign({}, o, { hair: o.bigote ? 0xcfcfcf : 0x2a1c12, peinado: 'corto' }), R); sombrero(ca, o); } if (o.bigote || o.beard) barba(ca, o);
  return { cu, ca, pi, br, o };
}

// pierna de jinete: muslo hacia adelante y afuera, rodilla doblada y pie en el estribo
function dobla(g, s) {
  const p = g.attributes.position, A = d => mz(0.95, -0.10, ss(0.26, 0.46, d)), N = 48, L = 0.95, Y = [0], Z = [0]; for (let i = 1; i <= N; i++) { const a = A((i - 0.5) / N * L); Y.push(Y[i - 1] - Math.cos(a) * L / N); Z.push(Z[i - 1] + Math.sin(a) * L / N); }
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = Math.max(0, Math.min(L * 0.999, -y)), k = Math.floor(d / L * N), f = d / L * N - k, a = A(d), up = y > 0 ? y : 0; p.setXYZ(i, x + s * 0.27 * ss(0, 0.45, d), mz(Y[k], Y[k + 1], f) + z * Math.sin(a) + up, mz(Z[k], Z[k + 1], f) + z * Math.cos(a)); }
  g.computeVertexNormals();
}
// Une a una persona entera, en la pose pedida, en una sola geometría (para estatuas y gente quieta)
export function genteGeo(o, po = {}) {
  const P = gentePartes(o), L = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), pon = (m, p, r, e = [1, 1, 1]) => { const g = m.geo(); g.applyMatrix4(M.compose(V(...p), Q.setFromEuler(E.set(...(r || [0, 0, 0]))), V(...e))); L.push(g); }, kc = po.cabeza || 1, kp = po.piernas || 1, dy = 0.82 * (kp - 1);
  if (po.extra) po.extra(P);
  pon(P.cu, [0, dy, 0]); pon(P.pi[0], [-0.17, 0.82 + dy, 0], po.pL, [1, kp, kp > 1 ? 1.02 : 1]); pon(P.pi[1], [0.17, 0.82 + dy, 0], po.pR, [1, kp, kp > 1 ? 1.02 : 1]); pon(P.br[0], [-0.47, 1.62 + dy, 0], po.bL, [1, kp > 1 ? 1.1 : 1, 1]); pon(P.br[1], [0.47, 1.62 + dy, 0], po.bR, [1, kp > 1 ? 1.1 : 1, 1]); pon(P.ca, [0, 1.70 + dy + 0.32 * kc, 0.005], po.ca, [kc, kc, kc]);
  return mergeGeometries(L, false);
}
// ================= BRONCE =================
// Pátina: oscuro en los lomos gastados, verdoso donde queda el agua (repisas y pliegues que miran hacia arriba o quedan a resguardo)
export const mBronce = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.72, roughness: 0.42 }); mBronce.userData.noPaint = true; mBronce.onBeforeCompile = sh => lampShader(sh); mBronce.customProgramCacheKey = () => 'bronce'; contraluz(mBronce, 0.55);   // el bronce tiene su propia pátina: no lleva dibujo de madera ni de teja
export function broncear(g) {
  const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, a = new THREE.Color(0x5a4c36), b = new THREE.Color(0x4f6a58), d = new THREE.Color(0x2c261d), q = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ru = Math.sin(x * 7 + z * 3) * Math.sin(y * 5 + x * 2) * Math.sin(z * 6 + 1); q.copy(a).lerp(d, cl01(0.35 - n.getY(i) * 0.5 + ru * 0.25)).lerp(b, cl01(ss(0.45, 1, n.getY(i)) * 0.35 + ss(0.15, 0.6, ru) * 0.35 + ss(-0.5, -1, n.getY(i)) * 0.2)); c.setXYZ(i, q.r, q.g, q.b); }
  g.deleteAttribute('aOjo'); return g;
}
// Artigas a caballo, al paso, con la cabeza descubierta y el sombrero en la mano, como en el monumento de Edmundo Prati de la Plaza Artigas
export function artigasGeo() {
  const X = new Masa(), cab = caballoGeo({ pelo: 0x5a4c36, crin: 0x5a4c36, recado: true, estribos: false, det: 2, cojinillo: 0x5a4c36, pose: { cuello: 0.10, cola: 0.05, patas: [0, 0.07, -0.20, 0.22], sinPata: 0 }, extra: X.add(loft([[0, 0.16, 0, 0.09, 0.16], [0, -0.02, 0.05, 0.095, 0.15], [0, -0.16, 0.18, 0.075, 0.10], [0, -0.25, 0.32, 0.058, 0.068], [0, -0.30, 0.37, 0.058, 0.064], [0, -0.42, 0.35, 0.044, 0.05], [0, -0.60, 0.27, 0.039, 0.045], [0, -0.66, 0.235, 0.05, 0.055], [0, -0.71, 0.17, 0.043, 0.047], [0, -0.725, 0.13, 0.058, 0.064], [0, -0.77, 0.07, 0.074, 0.082]], { seg: 12, sub: 2, cap: [0.6, 0] }), 0, ...CABALLO.patas[0]) });
  const j = genteGeo({ skin: 0x5a4c36, shirt: 0x5a4c36, jacket: 0x5a4c36, pants: 0x4a4a40, hair: 0x5a4c36, peinado: 'raya', jinete: true, criollo: false, bolsillo: false }, {
    cabeza: 0.72, piernas: 1.22, bL: [0.30, 0, -0.34], bR: [-0.85, 0, -0.16], ca: [0.03, -0.12, 0], extra: P => {
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) P.cu.add(bola(0.02, 6, 4), 0, s * (0.10 + 0.012 * (4 - i)), 1.50 - i * 0.115, 0.236, 1, 1, 0.6);   // botonadura de la casaca
      const so = new Masa(); sombrero(so, { hat: 'ala', hatColor: 0x5a4c36 }); const g = so.geo(); g.scale(0.82, 0.82, 0.82); g.rotateX(1.25); g.rotateY(0.5); g.translate(-0.05, -0.98, 0.02); P.br[0].L.push(g);
    } });
  j.translate(0, -0.99, 0.0); j.scale(0.84, 0.84, 0.84); j.translate(0, 1.90, -0.06); return broncear(mergeGeometries([cab, j], false));
}
export function acompananteGeo(quien) {
  const B = 0x5a4c36, g = quien === 'gaucho' ? genteGeo({ skin: B, shirt: B, poncho: B, pants: B, hair: B, hat: 'ala', hatColor: B, bigote: true }, { cabeza: 0.76, piernas: 1.15, bL: [-0.25, 0, 0], bR: [0.1, 0, 0.1], pL: [0.12, 0, 0], pR: [-0.14, 0, 0] })
    : genteGeo({ skin: B, shirt: B, jacket: B, pants: B, hair: B, peinado: 'rulos' }, { cabeza: 0.76, piernas: 1.15, bL: [0.15, 0, -0.08], bR: [-1.95, 0, 0.35], ca: [-0.12, 0.25, 0], pL: [0.10, 0, 0], pR: [-0.16, 0, 0] });
  g.scale(0.78, 0.78, 0.78); return broncear(g);
}
// ================= QUIÉN HABLA =================
// personajes con nombre: clave del diálogo → persona del mundo (para el retrato, la cámara y la boca)
export const QUIEN = {};
const LISTA = []; export const anotar = g => { LISTA.push(g); return g; };
let quien = null, clave = null; const _w = new THREE.Vector3();
// Cada cuadro: reloj del parpadeo y, si habla un personaje, su boca. El que habla es el que está más cerca de Capi.
export function vidaGente(dt, talk, capi) {
  uGente.uT.value = (uGente.uT.value + dt) % 9000; const H = uGente.uHabla.value;
  if (!talk || talk === 'capi') { quien = clave = null; H.w = 0; H.y = -999; H.x = H.z = 1e6; return; }
  if (talk !== clave) { clave = talk; quien = QUIEN[talk] ? QUIEN[talk].group : null; let best = quien ? -1 : 14; for (let i = LISTA.length - 1; i >= 0; i--) { const g = LISTA[i]; if (!g.parent) { if (g.userData.vio) LISTA.splice(i, 1); continue; } g.userData.vio = 1; g.getWorldPosition(_w); const d = Math.hypot(_w.x - capi.x, _w.z - capi.z); let v = true; for (let q = g; q; q = q.parent) if (!q.visible) v = false; if (v && d < best) { best = d; quien = g; } } }
  if (!quien) { H.w = 0; return; }
  quien.getWorldPosition(_w); H.x = _w.x; H.z = _w.z; H.y = _w.y; const t = uGente.uT.value; H.w = 3.2 * Math.max(0, Math.sin(t * 17) * 0.6 + Math.sin(t * 11.3 + 1) * 0.5 + 0.25);
}
