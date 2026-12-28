// Vegetación con volumen: copas hechas de varios bollos con hojas que sobresalen, palmeras de hojas arqueadas con sus
// folíolos, flores de ceibo y naranjas. Lo que está cerca de la cámara usa la versión detallada; lo que está lejos, la
// copa simple de siempre (a esa distancia no se nota y la PC trabaja menos).
import * as THREE from 'three';
import { soldar } from './malla.js';
import { rng } from './util.js';

const V = () => new THREE.Vector3();
const _a = V(), _b = V(), _c = V(), _n = V(), _q = V(), _t = V();

function geom(P, N, C) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  if (C) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}

// Copa de radio 1 (después se estira según la especie)
export function copaGeo(seed) {
  const R = rng(seed), P = [], N = [], C = [], puffs = [[0, 0.05, 0, 0.66]];
  const n = 6 + Math.floor(R() * 2);
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * 0.5, d = 0.5 + R() * 0.12; puffs.push([Math.cos(a) * d, -0.3 + R() * 0.4, Math.sin(a) * d, 0.4 + R() * 0.1]); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + R(), d = 0.26 + R() * 0.12; puffs.push([Math.cos(a) * d, 0.42 + R() * 0.14, Math.sin(a) * d, 0.36 + R() * 0.08]); }
  const inside = (v, me, k = 0.93) => puffs.some((p, i) => i !== me && Math.hypot(v.x - p[0], v.y - p[1], v.z - p[2]) < p[3] * k);
  const tint = v => 0.6 + 0.5 * THREE.MathUtils.smoothstep(v.y, -0.75, 0.85);
  const ico = new THREE.IcosahedronGeometry(1, 1).attributes.position;
  const h = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed) * 43758.5453; return v - Math.floor(v); };
  puffs.forEach((p, k) => {
    for (let i = 0; i < ico.count; i += 3) {
      const T = [_a, _b, _c].map((v, j) => { v.fromBufferAttribute(ico, i + j); const w = 1 + (h(Math.round(v.x * 40), Math.round(v.y * 40), Math.round(v.z * 40)) - 0.5) * 0.2; return v.multiplyScalar(p[3] * w).add(_q.set(p[0], p[1], p[2])); });
      if (T.every(v => inside(v, k))) continue;
      for (const v of T) { _n.set(v.x - p[0], v.y - p[1], v.z - p[2]).normalize().lerp(_t.copy(v).normalize(), 0.35).normalize(); P.push(v.x, v.y, v.z); N.push(_n.x, _n.y, _n.z); const c = tint(v); C.push(c, c, c); }
    }
  });
  // hojas sueltas: rombos que asoman y rompen el contorno
  let made = 0;
  for (let i = 0; i < 900 && made < 190; i++) {
    const k = Math.floor(R() * puffs.length), p = puffs[k], z = R() * 2 - 1, a = R() * 6.283, s = Math.sqrt(1 - z * z);
    _n.set(Math.cos(a) * s, z, Math.sin(a) * s); if (_n.y < -0.75) continue;
    _q.set(p[0], p[1], p[2]).addScaledVector(_n, p[3] * (0.98 + R() * 0.06)); if (inside(_q, k, 1.02)) continue;
    made++;
    _t.set(R() - 0.5, R() * 0.5 - 0.5, R() - 0.5).cross(_n).normalize();            // hacia dónde apunta la hoja
    _t.addScaledVector(_n, 0.75).normalize(); const L = 0.13 + R() * 0.08, W = L * 0.42; _b.crossVectors(_t, _n).normalize();
    const pts = [[0, 0], [0.5, 1], [1, 0], [0.5, -1]].map(([u, w]) => _c.copy(_q).addScaledVector(_t, u * L).addScaledVector(_b, w * W).addScaledVector(_n, u === 0.5 ? 0.012 : 0).toArray());
    const c = tint(_q) * (0.92 + R() * 0.42);
    for (const q of [0, 1, 2, 0, 2, 3]) { P.push(...pts[q]); N.push(_n.x, _n.y, _n.z); C.push(c * 1.03, c, c * 0.93); }
  }
  return geom(P, N, C);
}

// Penacho de palmera de radio 1: hojas largas que suben, se arquean y caen, con folíolos a los dos lados
export function palmaGeo(seed) {
  const R = rng(seed), P = [], N = [], C = [];
  const tri = (a, b, c, n, k) => { for (const v of [a, b, c]) { P.push(...v); N.push(...n); C.push(k[0], k[1], k[2]); } };
  const NF = 13;
  for (let f = 0; f < NF; f++) {
    const tier = f % 3, az = f / NF * 6.283 * 2.0 + (R() - 0.5) * 0.25 + tier * 0.4, up = [0.95, 0.6, 0.18][tier] + (R() - 0.5) * 0.12, dr = [1.25, 1.25, 1.02][tier], len = [0.92, 1.06, 1.0][tier] * (0.94 + R() * 0.12);
    const ca = Math.cos(az), sa = Math.sin(az), at = u => { const r = len * u * (1 - 0.14 * u * u); return [ca * r, up * u - dr * u * u, sa * r]; };
    const lat = [-sa, 0, ca], M = 5, sh = tier === 2 ? 0.8 : tier === 1 ? 0.95 : 1.1;
    for (let i = 0; i < M; i++) {   // nervio central
      const u0 = i / M, u1 = (i + 1) / M, a = at(u0), b = at(u1), w0 = 0.03 * (1 - u0 * 0.8), w1 = 0.03 * (1 - u1 * 0.8);
      const L0 = a.map((v, j) => v + lat[j] * w0), R0 = a.map((v, j) => v - lat[j] * w0), L1 = b.map((v, j) => v + lat[j] * w1), R1 = b.map((v, j) => v - lat[j] * w1), k = [1.05 * sh, 1.0 * sh, 0.6 * sh];
      tri(L0, L1, R1, [0, 1, 0], k); tri(L0, R1, R0, [0, 1, 0], k);
    }
    const NL = 12;
    for (let i = 0; i < NL; i++) for (const s of [-1, 1]) {   // folíolos: finos, un poco caídos y apuntando hacia la punta
      const u = 0.1 + 0.88 * (i + 0.5) / NL, a = at(u), b = at(Math.min(1, u + 0.075)), L = 0.36 * Math.sin(Math.PI * (0.16 + 0.76 * u)) * (0.9 + R() * 0.2);
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], dl = Math.hypot(...d) || 1, tip = [0, 1, 2].map(j => a[j] + lat[j] * s * L + d[j] / dl * L * 0.55 - (j === 1 ? L * (0.3 + 0.25 * u) : 0));
      const n = [ca * 0.25 + lat[0] * s * 0.35, 0.9, sa * 0.25 + lat[2] * s * 0.35], nl = Math.hypot(...n), k = sh * (0.85 + R() * 0.3);
      tri(a, b, tip, n.map(v => v / nl), [k * (1 + 0.12 * u), k, k * 0.9]);
    }
  }
  return geom(P, N, C);
}

// Tronco: un poco más ancho al pie y afinándose hacia arriba (alto 1, radio 1)
export function troncoGeo() {
  const g = new THREE.CylinderGeometry(0.72, 1.0, 1, 7, 3, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.5, k = y < 0.01 ? 1.35 : 1; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals(); return g;
}

// Racimitos repartidos por la copa: flores de ceibo (n muchos) o naranjas
export function racimosGeo(seed, n, r, squash = 0.8, low = -0.35) {
  const R = rng(seed), P = [], N = [], C = [], o = new THREE.OctahedronGeometry(1, 0).attributes.position;
  for (let i = 0; i < n; i++) {
    const y = low + (1 - low) * ((i + R()) / n), a = i * 2.39996 + R() * 0.6, s = Math.sqrt(Math.max(0, 1 - y * y)), k = 0.98 + R() * 0.08, q = r * (0.75 + R() * 0.5), c = 0.85 + R() * 0.35;
    for (let j = 0; j < o.count; j++) { _a.fromBufferAttribute(o, j); P.push(Math.cos(a) * s * k + _a.x * q, y * k + _a.y * q * squash, Math.sin(a) * s * k + _a.z * q); N.push(_a.x, _a.y, _a.z); C.push(c, c, c); }
  }
  return geom(P, N, C);
}

// Cambia, cada tanto, qué copas se ven con detalle: las más cercanas a la cámara
const Z = new THREE.Matrix4().makeScale(0, 0, 0), _m = new THREE.Matrix4(), _w = new THREE.Matrix4(), _p = V(), _f = V(), _col = new THREE.Color();
export class Follaje {
  constructor(w) { this.w = w; this.items = []; this.t = 0; this.R = 66; this.MAX = 90; this.key = ''; }
  // cm: malla de copas simples (todas); se guarda cada una con su lugar
  add(cm) {
    for (let i = 0; i < cm.count; i++) { const m = new THREE.Matrix4(); cm.getMatrixAt(i, m); this.items.push({ cm, i, m, x: m.elements[12], y: m.elements[13], z: m.elements[14], r: Math.max(m.elements[5], Math.hypot(m.elements[0], m.elements[2])), v: this.items.length % 3, on: false }); }
  }
  build(mat) {
    this.near = [11, 23, 47].map(s => { const m = new THREE.InstancedMesh(soldar(copaGeo(s)), mat, this.MAX); m.setColorAt(0, _col.set(0xffffff)); m.setMatrixAt(0, Z); m.count = 1; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.w.scene.add(m); return m; });
  }
  update(dt, cam, force) {
    if (!this.near) return; this.t -= dt; if (this.t > 0 && !force && !this.dirty) return; this.t = 0.2;
    const px = cam.position.x, py = cam.position.y, pz = cam.position.z, R = this.R; cam.getWorldDirection(_f);
    const L = [];
    for (const it of this.items) {
      const p = it.cm.parent, off = p && p !== this.w.scene ? p.position : null;
      let vis = true; for (let q = it.cm; q; q = q.parent) if (!q.visible) { vis = false; break; }
      const x = it.x + (off ? off.x : 0) - px, y = it.y + (off ? off.y : 0) - py, z = it.z + (off ? off.z : 0) - pz, d = Math.hypot(x, y, z), lim = it.on ? R + 5 : R;
      const front = x * _f.x + y * _f.y + z * _f.z > -6;
      it.d = vis && front && d < lim ? d : 1e9; if (it.d < 1e9) L.push(it);
    }
    L.sort((a, b) => a.d - b.d);
    const cnt = [0, 0, 0], now = new Set(), changed = new Set();
    for (const it of L) { if (cnt[it.v] >= this.MAX) continue; cnt[it.v]++; now.add(it); }
    let diff = !!this.dirty || force; for (const it of this.items) if (it.on !== now.has(it)) { it.on = now.has(it); diff = true; it.cm.setMatrixAt(it.i, it.on ? Z : it.m); changed.add(it.cm); }
    this.dirty = false; if (!diff) return;
    const k = [0, 0, 0];
    for (const it of now) { const m = this.near[it.v], j = k[it.v]++; _w.multiplyMatrices(it.cm.parent && it.cm.parent !== this.w.scene ? it.cm.matrixWorld : _m.identity(), it.m); m.setMatrixAt(j, _w); it.cm.getColorAt(it.i, _col); m.setColorAt(j, _col); }
    this.near.forEach((m, v) => { m.count = Math.max(1, k[v]); if (!k[v]) m.setMatrixAt(0, Z); m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; });
    changed.forEach(m => { m.instanceMatrix.needsUpdate = true; });
  }
}

// Nube de algodón: bollos grandes con otros chicos encima, panza chata y en sombra. puffs: [x, y, z, radio]
export function nubeGeo(puffs) {
  const P = [], N = [], C = [], ico = new THREE.IcosahedronGeometry(1, 3).attributes.position, all = [];
  puffs.forEach(([x, y, z, r], k) => {
    all.push([x, y, z, r]);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + k * 1.7, h = Math.abs(Math.sin(k * 12.9 + i * 78.2)), e = 0.25 + h * 0.75, c = Math.sqrt(1 - e * e * 0.8); all.push([x + Math.cos(a) * r * 1.05 * c, y + e * r * 0.5, z + Math.sin(a) * r * 0.8 * c, r * (0.36 + h * 0.2)]); }
  });
  all.forEach((p, k) => {
    for (let i = 0; i < ico.count; i += 3) {
      const T = [_a, _b, _c].map((v, j) => { v.fromBufferAttribute(ico, i + j); return v.set(p[0] + v.x * p[3] * 1.3, p[1] + v.y * p[3] * (v.y < 0 ? 0.32 : 0.72), p[2] + v.z * p[3]); });
      if (T.every(v => all.some((q, m) => m !== k && Math.hypot((v.x - q[0]) / 1.3, (v.y - q[1]) / (v.y < q[1] ? 0.32 : 0.72), v.z - q[2]) < q[3] * 0.94))) continue;
      for (const v of T) { _n.set((v.x - p[0]) / 1.3, (v.y - p[1]) * 1.3, v.z - p[2]).normalize(); P.push(v.x, v.y, v.z); N.push(_n.x, _n.y, _n.z); const c = 0.74 + 0.26 * THREE.MathUtils.smoothstep(v.y, -1.2, 2.2); C.push(c, c * 1.005, c * 1.02); }
    }
  });
  return geom(P, N, C);
}
