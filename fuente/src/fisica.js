// Física de las pistas: sólidos simples (cajas, cilindros, cápsulas y esferas) que pueden moverse, y corredores que caminan,
// saltan, son llevados por el piso y reciben empujones. Cada corredor son dos esferas (pies y torso).
import * as THREE from 'three';
import { damp } from './util.js';

export const SALTO = 11.4, G = 30, VEL = 8.9, R = 0.5, R2 = 0.44, H2 = 1.42;
const _q = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Vector3(), _w = new THREE.Vector3(), _v = new THREE.Vector3(), _b = new THREE.Vector3();
const OUT = { d: 0, n: new THREE.Vector3(), p: new THREE.Vector3() };

// t: 'caja' (a, b, c = medias medidas), 'cil' (a = radio, b = media altura), 'cap' (a = radio, b = medio largo, acostada en x), 'esf' (a)
export class Solido {
  constructor(t, a, b, c, o, L, x = {}) {
    this.t = t; this.a = a; this.b = b; this.c = c; this.o = o; this.L = L; this.M = new THREE.Matrix4(); this.Mi = new THREE.Matrix4(); this.P = new THREE.Matrix4(); this.cen = new THREE.Vector3(); this.on = true; this.din = false;
    this.rad = t === 'caja' ? Math.hypot(a, b, c) : t === 'esf' ? a : a + b; Object.assign(this, x); this.pon(); this.P.copy(this.M);
  }
  pon() { this.o.updateWorldMatrix(true, false); this.M.multiplyMatrices(this.o.matrixWorld, this.L); this.Mi.copy(this.M).invert(); this.cen.setFromMatrixPosition(this.M); }
  paso() { this.P.copy(this.M); this.pon(); }
  // velocidad de la superficie en un punto del mundo
  vel(p, h, out) { if (!this.din) return out.set(0, 0, 0); _w.copy(p).applyMatrix4(this.Mi).applyMatrix4(this.P); return out.subVectors(p, _w).multiplyScalar(1 / h); }
  // distancia de un punto a la superficie (negativa adentro) y la normal hacia afuera
  mide(c) {
    const q = _q.copy(c).applyMatrix4(this.Mi), n = _n; let d;
    if (this.t === 'caja') {
      const { a, b, c: e } = this, x = Math.max(-a, Math.min(a, q.x)), y = Math.max(-b, Math.min(b, q.y)), z = Math.max(-e, Math.min(e, q.z)); n.set(q.x - x, q.y - y, q.z - z); d = n.length();
      if (d > 1e-6) n.multiplyScalar(1 / d); else { const px = a - Math.abs(q.x), py = b - Math.abs(q.y), pz = e - Math.abs(q.z); if (py <= px && py <= pz) { n.set(0, Math.sign(q.y) || 1, 0); d = -py; } else if (px <= pz) { n.set(Math.sign(q.x) || 1, 0, 0); d = -px; } else { n.set(0, 0, Math.sign(q.z) || 1); d = -pz; } }
    } else if (this.t === 'cil') {
      const { a, b } = this, r = Math.hypot(q.x, q.z);
      if (r <= a && Math.abs(q.y) <= b) { const py = b - Math.abs(q.y), pr = a - r; if (py <= pr || r < 1e-5) { n.set(0, Math.sign(q.y) || 1, 0); d = -py; } else { n.set(q.x / r, 0, q.z / r); d = -pr; } }
      else { const k = r > a ? a / r : 1, y = Math.max(-b, Math.min(b, q.y)); n.set(q.x - q.x * k, q.y - y, q.z - q.z * k); d = n.length(); n.multiplyScalar(1 / (d || 1)); }
    } else if (this.t === 'cap') { const x = Math.max(-this.b, Math.min(this.b, q.x)); n.set(q.x - x, q.y, q.z); d = n.length(); if (d < 1e-6) { n.set(0, 1, 0); } else n.multiplyScalar(1 / d); d -= this.a; }
    else { n.copy(q); d = n.length(); if (d < 1e-6) n.set(0, 1, 0); else n.multiplyScalar(1 / d); d -= this.a; }
    OUT.d = d; OUT.n.copy(n).transformDirection(this.M); OUT.p.copy(c).addScaledVector(OUT.n, -d); return OUT;
  }
}

export class Corredor {
  constructor() { this.p = new THREE.Vector3(); this.v = new THREE.Vector3(); this.gv = new THREE.Vector3(); this.nada(); }
  nada() { this.v.set(0, 0, 0); this.gv.set(0, 0, 0); this.vy = 0; this.suelo = null; this.coyote = 0; this.buf = 0; this.tumba = 0; this.inmune = 0; this.rumbo = Math.PI; this.wx = 0; this.wz = 0; this.golpes = this.golpes || 0; this.aire = 0; this.sp = 0; }
  // wx, wz: hacia dónde quiere ir (0 a 1). W: { solidos, viento(a) → vector, ev(nombre, a, dato) }
  paso(h, W) {
    const p = this.p, v = this.v, kt = this.tumba > 0; this.tumba = Math.max(0, this.tumba - h); this.inmune = Math.max(0, this.inmune - h); this.buf = Math.max(0, this.buf - h); this.coyote = this.suelo ? 0.11 : Math.max(0, this.coyote - h);
    const wx = kt ? 0 : this.wx * VEL * (this.ritmo || 1), wz = kt ? 0 : this.wz * VEL * (this.ritmo || 1), ac = this.suelo ? (kt ? 5 : 13) : kt ? 1.2 : 5; v.x = damp(v.x, wx, ac, h); v.z = damp(v.z, wz, ac, h);
    const tenia = this.suelo; let salto = false;
    if (this.buf > 0 && this.coyote > 0 && !kt) { this.vy = SALTO + Math.max(0, this.gv.y); v.x += this.gv.x; v.z += this.gv.z; this.gv.set(0, 0, 0); this.suelo = null; this.coyote = 0; this.buf = 0; salto = true; W.ev('salto', this); }
    if (!this.suelo) { this.vy = Math.max(-27, this.vy - G * h); this.aire += h; } else this.aire = 0;
    const w = W.viento ? W.viento(this) : null; let ax = 0, az = 0;
    if (w) { ax = w.x; az = w.z; if (w.y) { this.vy = damp(this.vy, w.y, 5, h); if (w.y > 0 && this.vy > 0.5 && this.suelo) { this.suelo = null; } } }
    p.x += (v.x + this.gv.x + ax) * h; p.z += (v.z + this.gv.z + az) * h; p.y += this.vy * h;
    let piso = null, py = 0;
    for (let it = 0; it < 2; it++) for (const s of W.solidos) {
      if (!s.on) continue; const cx = p.x - s.cen.x, cy = p.y + 1 - s.cen.y, cz = p.z - s.cen.z, rr = s.rad + 1.9; if (cx * cx + cy * cy + cz * cz > rr * rr) continue;
      // pies
      _c.set(p.x, p.y + R, p.z); let o = s.mide(_c); const pega = tenia && !salto && this.vy <= 0.01 && !(w && w.y > 0) ? 0.3 : 0;
      if (o.n.y > 0.52 && o.d < R + pega) {
        const dy = (R - o.d) / o.n.y; if (this.vy <= 0.01 || (dy > 0 && this.vy < 4)) { if (dy > 0 || !piso) p.y += dy; piso = s; py = o.p.y; _b.copy(o.p); }
      } else if (o.d < R && o.n.y <= 0.52) { this.choca(s, o, R - o.d, h, W); }
      _c.set(p.x, p.y + H2, p.z); o = s.mide(_c); if (o.d < R2 && o.n.y < 0.52) this.choca(s, o, R2 - o.d, h, W);
    }
    if (piso) {
      if (piso.res) { this.vy = piso.res; this.suelo = null; this.gv.set(0, 0, 0); W.ev('rebote', this, piso); }
      else { if (!tenia && this.vy < -7) W.ev('cae', this, -this.vy); this.vy = 0; this.suelo = piso; piso.vel(_b, h, this.gv); if (piso.cinta) { _v.copy(piso.cinta).transformDirection(piso.M).multiplyScalar(piso.cinta.length() * (piso.kv ?? 1)); this.gv.add(_v); } this.gv.y = Math.max(-8, Math.min(8, this.gv.y)); if (this.gv.lengthSq() > 900) this.gv.set(0, 0, 0); }
    } else { if (tenia && !salto) { v.x += this.gv.x; v.z += this.gv.z; this.gv.set(0, 0, 0); } this.suelo = null; }
    const m = Math.hypot(v.x, v.z); this.sp = m; if (m > 0.7 && !kt && (this.wx || this.wz)) { let d = Math.atan2(v.x, v.z) - this.rumbo; d = Math.atan2(Math.sin(d), Math.cos(d)); this.rumbo += d * Math.min(1, h * 13); }
  }
  choca(s, o, pen, h, W) {
    const p = this.p, v = this.v, n = o.n; s.vel(o.p, h, _v);
    if (n.y < -0.45 && this.suelo) { const l = Math.hypot(p.x - s.cen.x, p.z - s.cen.z) || 1; n.set((p.x - s.cen.x) / l, 0, (p.z - s.cen.z) / l); }   // algo que baja encima: sale para el costado
    p.x += n.x * pen; p.z += n.z * pen; if (n.y < -0.3 && !this.suelo) { p.y += n.y * pen; if (this.vy > 0) this.vy = 0; } else if (n.y > 0) p.y += n.y * pen * 0.5;
    const rel = (_v.x - v.x) * n.x + _v.y * n.y + (_v.z - v.z) * n.z, vn = v.x * n.x + v.z * n.z; if (vn < 0) { v.x -= n.x * vn; v.z -= n.z * vn; }
    if (s.golpe && this.inmune <= 0 && rel > (s.umbral ?? 1.6)) {
      const l = Math.hypot(n.x, n.z) || 1, f = s.golpe * (this.suave || 1); v.x = n.x / l * f + _v.x * 0.35; v.z = n.z / l * f + _v.z * 0.35; this.vy = 3.2 + f * 0.42; this.suelo = null; this.gv.set(0, 0, 0); this.tumba = this.suave ? 0.35 : 0.62; this.inmune = this.suave ? 1.8 : 1.15; this.golpes++; W.ev('golpe', this, o.p);
    }
  }
}
