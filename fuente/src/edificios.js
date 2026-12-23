// Edificios emblemáticos de Salto, modelados mirando fotos de Wikimedia Commons: Teatro Larrañaga, Catedral y Museo del Hombre y la Tecnología.
// Cada fachada se arma en su propio plano: u a lo ancho, y hacia arriba, d hacia afuera de la pared.
import * as THREE from 'three';
import { POS } from './terrain.js';
import { canvasTex } from './world.js';
const Y = 2.2, V2 = (x, y) => new THREE.Vector2(x, y), cache = {};
const ext = (sh, dep, seg = 14) => { const g = new THREE.ExtrudeGeometry(sh, { depth: dep, bevelEnabled: false, curveSegments: seg }); g.translate(0, 0, -dep / 2); return g; };
const torno = (P, seg) => new THREE.LatheGeometry(P.map(p => V2(p[0], p[1])), seg);
class Frente {
  constructor(w, cx, zf, dir = 1) { Object.assign(this, { w, cx, zf, dir }); this.b = w.batch; this.cb = w.cityBatch; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); }
  add(bt, geo, c, u, y, d, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, jit = 0.012) {
    let g = geo; if (rx || rz || (ry && this.dir < 0)) { g = geo.clone(); g.applyMatrix4(this.m.compose(new THREE.Vector3(), this.q.setFromEuler(this.e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))); sx = sy = sz = 1; ry = 0; }
    bt.add(g, c, this.cx + this.dir * u, y, this.zf + this.dir * d, sx, sy, sz, 0, ry + (this.dir < 0 ? Math.PI : 0), 0, jit); return this;
  }
  caja(u, y, d, a, h, p, c, bt = this.b) { return this.add(bt, cache.caja || (cache.caja = new THREE.BoxGeometry(1, 1, 1)), c, u, y + h / 2, d, a, h, p); }
  // columna con base, éntasis y capitel jónico (volutas) o corintio (hojas)
  columna(u, y, d, r, h, c, o = {}) {
    const k = 'col' + (o.pil ? 'p' : ''), fu = cache[k] || (cache[k] = torno([[1.42, 0], [1.46, 0.02], [1.40, 0.034], [1.18, 0.040], [1.26, 0.052], [1.20, 0.062], [1.03, 0.07], [1.03, 0.30], [0.97, 0.62], [0.87, 0.925], [0.98, 0.932], [0.98, 0.945], [0.87, 0.952], [0.88, 0.97]], 16));
    this.caja(u, y, d, r * 3.0, r * 0.38, r * 3.0, c); this.add(this.b, fu, c, u, y + r * 0.38, d, r, h - r * 0.7, r);
    const yt = y + h; this.caja(u, yt - r * 0.32, d, r * 2.75, r * 0.32, r * 2.4, c);
    if (o.orden === 'corintio') { const ca = cache.cor || (cache.cor = (() => { const g = torno([[0.86, 0], [0.92, 0.3], [1.02, 0.62], [1.34, 0.96], [1.36, 1]], 12); return g; })()); this.add(this.b, ca, c, u, yt - r * 1.95, d, r, r * 1.65, r); const ho = cache.hoja || (cache.hoja = new THREE.SphereGeometry(1, 5, 4)); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; this.add(this.b, ho, c, u + Math.sin(a) * r * 1.02, yt - r * (i % 2 ? 1.35 : 0.8), d + Math.cos(a) * r * 1.02, r * 0.3, r * 0.42, r * 0.2, 0, a, 0); } }
    else { const vo = cache.vol || (cache.vol = new THREE.CylinderGeometry(1, 1, 1, 12).rotateX(Math.PI / 2)), oj = cache.volo || (cache.volo = new THREE.TorusGeometry(0.62, 0.16, 4, 10)); for (const s of [-1, 1]) { this.add(this.b, vo, c, u + s * r * 1.12, yt - r * 0.72, d, r * 0.5, r * 0.5, r * 2.15); this.add(this.b, oj, c, u + s * r * 1.12, yt - r * 0.72, d + r * 1.08, r * 0.5, r * 0.5, r * 0.5); } this.caja(u, yt - r * 0.72, d, r * 2.2, r * 0.4, r * 2.0, c); }
    return this;
  }
  pilastra(u, y, d, a, h, c, corintia = true) { this.caja(u, y, d, a * 1.25, 0.16, 0.16, c).caja(u, y + 0.16, d - 0.02, a, h - 0.16, 0.10, c); if (corintia) { const yt = y + h; this.caja(u, yt - 0.06, d + 0.02, a * 1.5, 0.08, 0.2, c); const ho = cache.hoja || (cache.hoja = new THREE.SphereGeometry(1, 5, 4)); for (const q of [-1, 0, 1]) this.add(this.b, ho, c, u + q * a * 0.42, yt - 0.18, d + 0.05, a * 0.24, 0.12, 0.05).add(this.b, ho, c, u + q * a * 0.36, yt - 0.34, d + 0.04, a * 0.22, 0.11, 0.045); this.caja(u, yt - 0.45, d, a * 1.15, 0.04, 0.12, c); } return this; }
  cornisa(u0, u1, y, d, pasos, c, bt = this.b) { let h = y; for (const [e, s] of pasos) { this.caja((u0 + u1) / 2, h, d + s / 2 - 0.1, u1 - u0 + s * 2, e, s + 0.2, c, bt); h += e; } return h; }
  dentiles(u0, u1, y, d, s, c) { const n = Math.floor((u1 - u0) / (s * 2.1)); for (let i = 0; i <= n; i++) this.caja(u0 + (u1 - u0) * i / n, y, d, s, s * 1.15, s, c); return this; }
  // balaustrada recta entre dos puntos del plano (u0,d0)-(u1,d1), con pilares en las puntas
  baranda(u0, d0, u1, d1, y, h, c, o = {}) {
    const L = Math.hypot(u1 - u0, d1 - d0), ry = Math.atan2(-(d1 - d0), u1 - u0), P = t => [u0 + (u1 - u0) * t, d0 + (d1 - d0) * t], np = o.pilares ?? Math.max(1, Math.round(L / 1.9)), bal = cache.bal || (cache.bal = torno([[0.75, 0], [0.75, 0.08], [0.42, 0.14], [0.9, 0.34], [0.86, 0.46], [0.36, 0.72], [0.40, 0.86], [0.72, 0.92], [0.72, 1]], 7)), CJ = cache.caja || (cache.caja = new THREE.BoxGeometry(1, 1, 1));
    const mi = P(0.5); this.add(this.b, CJ, c, mi[0], y + 0.04, mi[1], L, 0.08, 0.2, 0, ry).add(this.b, CJ, c, mi[0], y + h - 0.05, mi[1], L, 0.10, 0.22, 0, ry);
    for (let i = 0; i <= np; i++) { if ((i === 0 && o.sinIni) || (i === np && o.sinFin)) continue; const q = P(i / np); this.add(this.b, CJ, c, q[0], y + h / 2, q[1], 0.26, h, 0.26, 0, ry).add(this.b, CJ, c, q[0], y + h + 0.02, q[1], 0.33, 0.07, 0.33, 0, ry); }
    const n = Math.round(L / 0.21); for (let i = 0; i <= n; i++) { const t = i / n, k = t * np; if (Math.abs(k - Math.round(k)) * L / np < 0.19) continue; const q = P(t); this.add(this.b, bal, c, q[0], y + 0.08, q[1], 0.072, h - 0.18, 0.072); } return this;
  }
  frontonTri(u, y, d, a, h, p, c, trim, bt = this.b) { const s = new THREE.Shape(); s.moveTo(-a / 2, 0); s.lineTo(a / 2, 0); s.lineTo(0, h); s.closePath(); this.add(bt, ext(s, p), c, u, y, d); const L = Math.hypot(a / 2, h) + 0.02, an = Math.atan2(h, a / 2), g = Math.min(0.16, h * 0.22); for (const q of [-1, 1]) this.add(bt, cache.caja || (cache.caja = new THREE.BoxGeometry(1, 1, 1)), trim, u + q * a / 4, y + h / 2 + g * 0.35, d + 0.05, L * 1.04, g, p + 0.12, 0, 0, -q * an); this.caja(u, y - g * 0.6, d + 0.05, a * 1.05, g * 0.8, p + 0.12, trim, bt); return this; }
  frontonCurvo(u, y, d, a, h, p, c, trim, bt = this.b) { const r = (a * a / 4 + h * h) / (2 * h), an = Math.asin(Math.min(1, a / 2 / r)), g = Math.min(0.22, h * 0.24), S = (R, k) => { const q = []; for (let i = 0; i <= 18; i++) { const t = -an + 2 * an * i / 18; q.push(V2(Math.sin(t) * R * k, h - r + Math.cos(t) * R)); } return q; };
    this.add(bt, ext(new THREE.Shape([V2(-a / 2, 0), ...S(r, 1), V2(a / 2, 0)].reverse()), p), c, u, y, d); this.add(bt, ext(new THREE.Shape([...S(r + g, 1.01), ...S(r, 1).reverse()].reverse()), p + 0.14), trim, u, y, d + 0.05); this.caja(u, y - g * 0.55, d + 0.05, a * 1.05, g * 0.7, p + 0.12, trim, bt); return this; }
  // ventana con marco, alféizar y su frontón; el vidrio va en el lote que se prende de noche
  ventana(u, y, a, h, d, c, o = {}) {
    this.caja(u, y, d + 0.01, a, h, 0.05, 0x20242a); this.w.winBatch[1].add(new THREE.PlaneGeometry(a - 0.04, h - 0.04), 0xffffff, this.cx + this.dir * u, y + h / 2, this.zf + this.dir * (d + 0.045), 1, 1, 1, 0, this.dir < 0 ? Math.PI : 0, 0, 0);
    if (o.persiana) { const n = Math.round(h / 0.13); for (let i = 0; i < n; i++) this.caja(u, y + 0.03 + i * (h - 0.04) / n, d + 0.06, a, 0.075, 0.03, o.persiana); for (let q = 1; q < (o.hojas || 2); q++) this.caja(u - a / 2 + a * q / (o.hojas || 2), y, d + 0.075, 0.05, h, 0.04, o.persiana); }
    const m = o.marco ?? 0.12; for (const s of [-1, 1]) this.caja(u + s * (a / 2 + m / 2), y - 0.02, d + 0.05, m, h + 0.04, 0.14, c); this.caja(u, y + h, d + 0.05, a + m * 2.2, m, 0.15, c); this.caja(u, y - 0.12, d + 0.09, a + m * 3, 0.12, 0.24, c);
    if (o.fr) { for (const s of [-1, 1]) this.caja(u + s * (a / 2 + m), y + h + m, d + 0.09, 0.1, 0.24, 0.2, c); const W = a + m * 3.4, H = o.fh || a * 0.36; (o.fr === 'tri' ? this.frontonTri(u, y + h + m + 0.26, d + 0.1, W, H, 0.12, o.fondo || c, c) : this.frontonCurvo(u, y + h + m + 0.26, d + 0.1, W, H * 0.92, 0.12, o.fondo || c, c)); this.add(this.b, cache.hoja || (cache.hoja = new THREE.SphereGeometry(1, 5, 4)), c, u, y + h + m + 0.26 + H * 0.38, d + 0.17, a * 0.14, H * 0.2, 0.04); }
    return this;
  }
  // puerta en arco: hojas con tableros, montante en abanico, archivolta y clave
  puerta(u, y, a, h, d, madera, c, o = {}) {
    const r = a / 2, hs = h - r, md = new THREE.Color(madera), cl = md.clone().lerp(new THREE.Color(0xffffff), 0.045), os = md.clone().multiplyScalar(0.6), disco = cache.disco || (cache.disco = new THREE.CircleGeometry(1, 16, 0, Math.PI));
    this.caja(u, y, d + 0.02, a, hs, 0.04, os); this.add(this.b, disco, o.vidrio || 0x141619, u, y + hs, d + 0.045, r, r, 1);
    for (const s of [-1, 1]) { this.caja(u + s * a / 4, y, d + 0.045, a / 2 - 0.03, hs - 0.02, 0.05, md); const n = 4; for (let i = 0; i < n; i++) { const hh = (hs - 0.2) / n; this.caja(u + s * a / 4, y + 0.1 + i * hh + 0.03, d + 0.075, a / 2 - 0.2, hh - 0.1, 0.03, cl); this.caja(u + s * a / 4, y + 0.1 + i * hh + 0.09, d + 0.093, a / 2 - 0.32, hh - 0.22, 0.016, md); } this.caja(u + s * 0.05, y + hs * 0.44, d + 0.12, 0.035, 0.14, 0.04, 0xc9a24a); }
    this.caja(u, y + hs - 0.05, d + 0.09, a, 0.10, 0.08, md); for (let i = 1; i < 6; i++) { const t = i * Math.PI / 6; this.add(this.b, cache.caja, md, u + Math.cos(t) * r * 0.55, y + hs + Math.sin(t) * r * 0.55, d + 0.06, r * 0.9, 0.035, 0.03, 0, 0, t); } this.add(this.b, cache.ani || (cache.ani = new THREE.TorusGeometry(1, 0.05, 4, 14, Math.PI)), md, u, y + hs, d + 0.06, r * 0.36, r * 0.36, 0.5);
    this.add(this.b, cache.arq || (cache.arq = new THREE.TorusGeometry(1, 0.10, 5, 18, Math.PI)), c, u, y + hs, d + 0.05, r * 1.10, r * 1.10, 0.9); for (const s of [-1, 1]) { this.caja(u + s * (r + 0.085 + r * 0.02), y, d + 0.05, 0.17, hs, 0.14, c).caja(u + s * (r + 0.10), y + hs - 0.10, d + 0.06, 0.26, 0.12, 0.2, c); } this.caja(u, y + h - 0.02, d + 0.09, 0.22, 0.32, 0.2, c);
    return this;
  }
  sillares(u0, u1, y0, y1, d, paso, c) { let f = 0; for (let y = y0; y <= y1; y += paso, f++) { this.caja((u0 + u1) / 2, y, d, u1 - u0, 0.03, 0.02, c); if (y + paso <= y1 + 0.01) for (let u = u0 + (f % 2 ? 0.55 : 0.15); u < u1; u += 0.95) this.caja(u, y, d, 0.028, paso, 0.02, c); } return this; }
  farol(u, y, d, c = 0x3a2a20) { const g = cache.farol || (cache.farol = new THREE.CylinderGeometry(0.17, 0.10, 0.34, 6)); this.caja(u, y + 0.06, d - 0.12, 0.05, 0.05, 0.34, c); this.add(this.w.batch, g, 0xffe2a0, u, y - 0.16, d + 0.02).add(this.b, cache.tapa || (cache.tapa = new THREE.ConeGeometry(0.21, 0.16, 6)), c, u, y + 0.09, d + 0.02); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; this.caja(u + Math.sin(a) * 0.14, y - 0.34, d + 0.02 + Math.cos(a) * 0.14, 0.025, 0.36, 0.025, c); } return this; }
}

// ================= TEATRO LARRAÑAGA (1882) =================
// Pórtico de columnas jónicas agrupadas (tres en las esquinas y de a dos en el medio) con terraza de balaustrada; arriba, ventanas con
// frontones curvos y triangulares alternados entre pilastras, friso con guirnaldas y el gran frontón curvo. Mira al sur.
export function teatro(w, plaque) {
  const [cx, cz] = POS.teatro, cb = w.cityBatch, b = w.batch, col = 0xe6dcbd, tr = 0xf3ecd6, lin = 0xcabf9e, mar = 0xd9d5cd, H = 9.2;
  const x0 = cx - 6.0, x1 = cx + 6.0, z0 = cz - 4.9, z1 = cz + 3.2, zm = (z0 + z1) / 2, F = new Frente(w, cx, z1, 1);
  cb.boxB(cx, Y, zm, 12, H, z1 - z0, col); cb.boxB(cx, Y, zm, 12.16, 0.7, z1 - z0 + 0.16, mar);
  cb.boxB(cx, Y + 4.55, zm, 12.2, 0.2, z1 - z0 + 0.2, tr); cb.boxB(cx, Y + H, zm, 12.7, 0.22, z1 - z0 + 0.7, tr); cb.boxB(cx, Y + H + 0.22, zm, 12.9, 0.12, z1 - z0 + 0.9, tr);
  // sala y caja escénica atrás
  cb.boxB(cx, Y + H + 0.34, z0 + 2.3, 9.4, 2.5, 4.0, col); cb.boxB(cx, Y + H + 2.84, z0 + 2.3, 9.8, 0.22, 4.4, tr); cb.boxB(cx, Y + H + 0.34, zm + 1.2, 10.8, 0.5, 4.2, 0xa9a08c);
  // planta baja: sillares, puertas en arco a los lados y tres al fondo del pórtico
  for (const s of [-1, 1]) { F.sillares(s < 0 ? -5.95 : 4.0, s < 0 ? -4.0 : 5.95, Y + 0.95, Y + 4.4, 0.012, 0.58, lin); F.puerta(s * 4.95, Y + 0.12, 1.25, 3.1, 0.02, 0x2b2a26, tr); }
  for (const u of [-2.3, 0, 2.3]) F.puerta(u, Y + 0.55, 1.3, 3.2, 0.0, 0x2b2a26, tr, { vidrio: 0x3a3422 });
  // escalinata de mármol y pórtico
  const D = 1.5, px = 3.85; b.boxB(cx, Y, z1 + D / 2 + 0.1, px * 2 + 0.7, 0.5, D + 0.2, mar); for (let i = 0; i < 3; i++) b.boxB(cx, Y, z1 + D + 0.3 + i * 0.22, px * 2 - 1.2, 0.38 - i * 0.12, 0.24, 0xe4e0d8);
  const CO = [[-3.6, 1.15], [-3.05, 1.15], [-3.6, 0.6], [-1.42, 1.15], [-0.9, 1.15], [0.9, 1.15], [1.42, 1.15], [3.05, 1.15], [3.6, 1.15], [3.6, 0.6]];
  for (const [u, d] of CO) { F.columna(u, Y + 0.5, d, 0.185, 3.45, tr); w.addCircle(cx + u, z1 + d, 0.27); }
  for (const [u, a] of [[-3.33, 1.3], [-1.16, 1.1], [1.16, 1.1], [3.33, 1.3]]) F.caja(u, Y + 0.05, 1.15, a, 0.47, 0.72, mar);
  const ye = F.cornisa(-px, px, Y + 3.95, 0.7, [[0.18, 0.72], [0.42, 0.68], [0.08, 0.80], [0.10, 0.94], [0.08, 1.02]], tr); F.caja(0, Y + 3.95, 0.65, px * 2, 0.8, 1.35, tr);
  for (let i = 0; i <= 14; i++) { const u = -px + 0.12 + i * (px * 2 - 0.24) / 14; F.caja(u, Y + 4.32, 1.42, 0.12, 0.26, 0.16, tr).caja(u, Y + 4.24, 1.39, 0.09, 0.09, 0.10, tr); }   // ménsulas
  F.baranda(-px - 0.05, 1.42, px + 0.05, 1.42, ye, 0.74, tr, { pilares: 4 }).baranda(-px - 0.05, 0.12, -px - 0.05, 1.42, ye, 0.74, tr, { pilares: 1, sinFin: true, sinIni: true }).baranda(px + 0.05, 0.12, px + 0.05, 1.42, ye, 0.74, tr, { pilares: 1, sinFin: true, sinIni: true });
  plaque(w, 'TEATRO LARRAÑAGA', cx, Y + 4.28, z1 + 1.505, 0, 3.7, 0.36, { bg: '#7a1f2b', fg: '#ffe9a8', border: '#e8c66a', glow: 0.5 });
  // piso alto
  [-3.05, -1.02, 1.02, 3.05].forEach((u, i) => F.ventana(u, Y + 5.05, 0.85, 1.55, 0.02, tr, { fr: i % 2 ? 'curvo' : 'tri', fh: 0.36, fondo: col }));
  for (const s of [-1, 1]) { F.ventana(s * 5.05, Y + 5.45, 0.85, 1.4, 0.02, tr, { fr: 'curvo', fh: 0.38, fondo: col }); F.caja(s * 5.05, Y + 4.75, 0.14, 1.6, 0.12, 0.42, tr); F.baranda(s * 5.05 - 0.68, 0.28, s * 5.05 + 0.68, 0.28, Y + 4.87, 0.56, tr, { pilares: 1 }); }
  for (const u of [-4.12, -2.04, 0, 2.04, 4.12]) F.pilastra(u, Y + 4.78, 0.05, 0.36, 3.1, tr);
  // friso con guirnaldas, dentículos, cornisa y frontón curvo
  F.cornisa(-6.0, 6.0, Y + 7.9, 0.0, [[0.10, 0.14], [0.05, 0.10]], tr); F.dentiles(-5.9, 5.9, Y + 8.95, 0.16, 0.13, tr);
  const gui = new THREE.TorusGeometry(0.30, 0.045, 4, 9, Math.PI * 0.8); for (let i = 0; i < 12; i++) { const u = -5.35 + i * 0.973; F.add(b, gui, tr, u, Y + 8.78, 0.05, 1, 0.85, 0.7, 0, 0, Math.PI * 1.1); F.add(b, cache.hoja, tr, u + 0.486, Y + 8.62, 0.05, 0.10, 0.10, 0.05); }
  F.frontonCurvo(0, Y + H + 0.40, 0.0, 8.6, 1.55, 0.5, col, tr, cb); F.add(b, new THREE.TorusGeometry(0.44, 0.07, 5, 18), tr, 0, Y + H + 0.98, 0.27).add(b, new THREE.CircleGeometry(0.40, 16), lin, 0, Y + H + 0.98, 0.265);
  for (const s of [-1, 1]) { F.add(b, cache.hoja, tr, s * 0.95, Y + H + 0.82, 0.27, 0.42, 0.12, 0.05, 0, 0, s * 0.15).add(b, cache.hoja, tr, s * 1.7, Y + H + 0.68, 0.27, 0.34, 0.09, 0.04); F.baranda(s * 4.55, 0.1, s * 6.05, 0.1, Y + H + 0.34, 0.5, tr, { pilares: 1 }); }
  // costados: ventanas y pilastras de esquina
  for (const fx of [-1, 1]) for (let i = 0; i < 3; i++) { const z = z0 + 1.6 + i * 2.5; for (const [yy, hh] of [[5.8, 2.0], [2.3, 1.4]]) { w.winBatch[1].add(new THREE.PlaneGeometry(0.9, hh), 0xffffff, cx + fx * 6.05, Y + yy, z, 1, 1, 1, 0, fx * Math.PI / 2, 0, 0); for (const s of [-1, 1]) b.box(cx + fx * 6.06, Y + yy, z + s * 0.51, 0.12, hh + 0.1, 0.12, tr); b.box(cx + fx * 6.08, Y + yy + hh / 2 + 0.08, z, 0.2, 0.14, 1.3, tr); b.box(cx + fx * 6.1, Y + yy - hh / 2 - 0.06, z, 0.24, 0.1, 1.25, tr); } }
  for (const s of [-1, 1]) { const x = cx + s * 6.3, z = z1 + 2.5; b.cyl(x, Y, z, 0.08, 0.1, 2.6, 0x2a2a2e, 8); b.cyl(x, Y, z, 0.13, 0.17, 0.35, 0x2a2a2e, 8); b.sph(x, Y + 2.85, z, 0.24, 0xffe8a8); b.cyl(x, Y + 3.05, z, 0.05, 0.2, 0.12, 0x2a2a2e, 8); w.addCircle(x, z, 0.15); }
  plaque(w, 'HOY · FUNCIÓN 20:30', cx + 4.95, Y + 3.72, z1 + 0.1, 0, 1.75, 0.4, { bg: '#2a1a12', fg: '#ffd166', border: '#e8c66a', glow: 0.6 });
  w.addPlatform(cx - 4.2, cx + 4.2, z1, z1 + 1.72, Y + 0.5); w.addPlatform(cx - 3.25, cx + 3.25, z1 + 1.72, z1 + 2.45, (x, z) => Y + 0.5 - 0.42 * (z - z1 - 1.72) / 0.73);
  w.addSolid(x0, x1, z0, z1); w.addOcc(x0, x1, z0, z1, Y + H + 3.2); w.addOcc(cx - 4.4, cx + 4.4, z1 - 0.4, z1 + 1.95, Y + 5.7);
}

// ================= CATEDRAL BASÍLICA SAN JUAN BAUTISTA =================
// Cuerpo central alto con frontón y cruz, unido a los costados por dos grandes volutas; pórtico de columnas de a dos con su frontón,
// tres puertas en arco, torres con campanario abierto, segundo cuerpo ochavado y cupulín. Escalinata colorada con reja.
export function catedral(w, plaque, gable) {
  const [cx, cz] = POS.catedral, cb = w.cityBatch, b = w.batch, col = 0xe2dac8, tr = 0xf1ebdd, som = 0xc9bfa9, tec = 0xb5533c, zf = cz - 4.6, F = new Frente(w, cx, zf, -1), H1 = 5.5;
  // nave
  cb.boxB(cx, Y, cz + 0.8, 8.2, 6.2, 8.6, col); cb.boxB(cx, Y + 6.2, cz + 0.8, 8.5, 0.25, 8.9, tr); gable(cb, cx, Y + 6.45, cz + 0.9, 8.4, 1.7, 8.6, tec);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = cz - 1.6 + i * 2.6; w.winBatch[1].add(new THREE.PlaneGeometry(0.7, 2.0), 0xffffff, cx + s * 4.13, Y + 3.6, z, 1, 1, 1, 0, s * Math.PI / 2, 0, 0); b.boxB(cx + s * 4.14, Y, z - 1.3, 0.22, 5.9, 0.4, tr); for (const q of [-1, 1]) b.box(cx + s * 4.14, Y + 3.6, z + q * 0.41, 0.12, 2.1, 0.12, tr); b.box(cx + s * 4.16, Y + 4.7, z, 0.2, 0.14, 1.0, tr); }
  // primer cuerpo de la fachada, a todo el ancho
  const A = 5.95; cb.boxB(cx, Y, zf + 0.6, A * 2, H1, 1.2, col); F.caja(0, Y, 0.06, A * 2 + 0.1, 0.5, 0.16, som);
  F.cornisa(-A, A, Y + H1 - 0.55, 0, [[0.12, 0.10], [0.28, 0.06], [0.10, 0.18], [0.10, 0.28]], tr); F.dentiles(-A + 0.1, A - 0.1, Y + H1 - 0.27, 0.13, 0.10, tr);
  F.puerta(0, Y + 0.72, 1.55, 3.35, 0.0, 0x5a3626, tr); for (const s of [-1, 1]) { F.puerta(s * 2.75, Y + 0.72, 1.1, 2.75, 0.0, 0x5a3626, tr); F.frontonTri(s * 2.75, Y + 3.75, 0.12, 1.75, 0.42, 0.18, col, tr); for (const q of [-1, 1]) F.caja(s * 2.75 + q * 0.72, Y + 3.42, 0.12, 0.16, 0.3, 0.2, tr); }
  for (const u of [-3.72, -1.98, 1.98, 3.72]) F.pilastra(u, Y + 0.5, 0.06, 0.34, H1 - 1.05, tr);
  // pórtico central: columnas corintias de a dos y frontón
  for (const u of [-1.62, -1.10, 1.10, 1.62]) { F.caja(u, Y + 0.2, 0.42, 0.56, 0.62, 0.6, tr); F.columna(u, Y + 0.82, 0.42, 0.165, 3.65, tr, { orden: 'corintio' }); } for (const s of [-1, 1]) w.addSolid(cx + s * 1.36 - 0.6, cx + s * 1.36 + 0.6, zf - 0.8, zf);
  F.caja(0, Y + 4.47, 0.36, 3.95, 0.5, 0.78, tr).cornisa(-1.98, 1.98, Y + 4.95, 0.55, [[0.10, 0.30], [0.09, 0.40]], tr); F.frontonTri(0, Y + 5.18, 0.44, 4.15, 0.82, 0.5, col, tr); F.add(b, cache.hoja, tr, 0, Y + 5.48, 0.72, 0.34, 0.17, 0.05);
  // segundo cuerpo con frontón alto, volutas, pináculos y cruz
  const y2 = Y + H1 + 0.05, B2 = 2.15, H2 = 2.75; cb.boxB(cx, y2, zf + 0.6, B2 * 2, H2, 1.2, col); F.cornisa(-B2, B2, y2 + H2 - 0.4, 0, [[0.10, 0.10], [0.16, 0.05], [0.12, 0.24]], tr);
  for (const u of [-1.95, -1.42, 1.42, 1.95]) F.pilastra(u, y2 + 0.45, 0.05, 0.28, H2 - 0.85, tr); F.ventana(0, y2 + 0.75, 1.0, 1.05, 0.02, tr, { fr: 'curvo', fh: 0.34, fondo: col });
  F.frontonTri(0, y2 + H2 + 0.10, -0.3, 4.75, 1.15, 0.95, col, tr, cb); F.add(b, cache.hoja, tr, 0, y2 + H2 + 0.5, 0.2, 0.3, 0.22, 0.05);
  const vo = new THREE.Shape(); vo.moveTo(0, 0); vo.lineTo(1.75, 0); vo.quadraticCurveTo(0.42, 0.28, 0.22, 2.2); vo.lineTo(0, 2.2); vo.closePath(); const vg = ext(vo, 0.8, 12), bo = []; for (let i = 0; i <= 12; i++) { const t = i / 12, m = 1 - t; bo.push(new THREE.Vector3(m * m * 1.75 + 2 * m * t * 0.42 + t * t * 0.22, 2 * m * t * 0.28 + t * t * 2.2, 0)); } const vb = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bo), 14, 0.075, 5, false);
  const esp = g => { const q = g.index ? g.toNonIndexed() : g.clone(); q.scale(-1, 1, 1); const p = q.attributes.position, n = q.attributes.normal; for (let i = 0; i < p.count; i += 3) for (const at of [p, n]) { const a = [at.getX(i), at.getY(i), at.getZ(i)]; at.setXYZ(i, at.getX(i + 1), at.getY(i + 1), at.getZ(i + 1)); at.setXYZ(i + 1, ...a); } if (q.attributes.uv) q.deleteAttribute('uv'); return q; }, vgE = esp(vg), vbE = esp(vb);
  for (const s of [-1, 1]) { F.add(cb, s > 0 ? vg : vgE, col, s * B2, y2, -0.5).add(b, s > 0 ? vb : vbE, tr, s * B2, y2, -0.08); F.caja(s * 2.2, y2 + H2 + 0.1, -0.3, 0.34, 0.42, 0.34, tr).add(b, new THREE.ConeGeometry(0.17, 0.75, 4, 1).rotateY(Math.PI / 4), tr, s * 2.2, y2 + H2 + 0.9, -0.3).add(b, cache.hoja, tr, s * 2.2, y2 + H2 + 1.3, -0.3, 0.07, 0.07, 0.07); }
  const cruz = (u, y, d, k) => F.caja(u, y, d, 0.07 * k, 0.8 * k, 0.07 * k, 0xcfa24a).caja(u, y + 0.46 * k, d, 0.46 * k, 0.07 * k, 0.07 * k, 0xcfa24a); F.caja(0, y2 + H2 + 1.15, -0.3, 0.32, 0.3, 0.32, tr); cruz(0, y2 + H2 + 1.45, -0.3, 1);
  // torres
  for (const s of [-1, 1]) {
    const u = s * 4.82, d = -1.0, tx = cx - u, tz = zf + 1.0, T = 1.13, y3 = Y + H1 + 0.05; cb.boxB(tx, Y, tz, T * 2, H1, T * 2, col); F.ventana(u, Y + 2.0, 0.55, 1.5, 0.14, tr, {});
    // campanario: cuatro pilares, arcos y baranda
    for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cb.boxB(tx + a * (T - 0.26), y3, tz + c * (T - 0.26), 0.52, 2.35, 0.52, col); cb.boxB(tx, y3, tz, T * 2, 0.3, T * 2, tr); cb.boxB(tx, y3 + 2.0, tz, T * 2, 0.45, T * 2, col); cb.boxB(tx, y3 + 0.3, tz, 1.1, 1.8, 1.1, 0x2a2622);
    b.add(new THREE.CylinderGeometry(0.16, 0.34, 0.5, 10), 0x8a6a34, tx, y3 + 1.35, tz - 0.62);
    for (const [ry, ox, oz] of [[Math.PI, 0, -1], [0, 0, 1], [Math.PI / 2, 1, 0], [-Math.PI / 2, -1, 0]]) { b.add(new THREE.TorusGeometry(0.60, 0.075, 5, 14, Math.PI), tr, tx + ox * T, y3 + 1.42, tz + oz * T, 1, 1, 0.8, 0, ry, 0); const sh = cache.enj || (cache.enj = (() => { const q = new THREE.Shape(); q.moveTo(-0.62, 0); q.lineTo(-0.62, 0.66); q.lineTo(0.62, 0.66); q.lineTo(0.62, 0); q.absarc(0, 0, 0.60, 0, Math.PI, false); q.closePath(); return ext(q, 0.2, 12); })()); b.add(sh, col, tx + ox * (T - 0.12), y3 + 1.42, tz + oz * (T - 0.12), 1, 1, 1, 0, ry, 0);
      for (let i = -2; i <= 2; i++) b.cyl(tx + ox * (T - 0.1) + (oz ? i * 0.2 : 0), y3 + 0.3, tz + oz * (T - 0.1) + (ox ? i * 0.2 : 0), 0.045, 0.06, 0.42, tr, 6); b.box(tx + ox * (T - 0.1), y3 + 0.76, tz + oz * (T - 0.1), oz ? 1.2 : 0.16, 0.09, ox ? 1.2 : 0.16, tr); }
    let y = y3 + 2.45; for (const [e, m] of [[0.10, 0.08], [0.12, 0.2], [0.08, 0.28]]) { cb.boxB(tx, y, tz, (T + m) * 2, e, (T + m) * 2, tr); y += e; }
    // segundo cuerpo ochavado con ventanas, cornisa, cupulín con nervios, linterna y cruz
    cb.cyl(tx, y, tz, 0.92, 0.98, 1.55, col, 8, 0, Math.PI / 8, 0); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.box(tx + Math.sin(a) * 0.88, y + 0.8, tz + Math.cos(a) * 0.88, 0.3, 0.85, 0.08, 0x3a342c, a); b.box(tx + Math.sin(a) * 0.9, y + 1.28, tz + Math.cos(a) * 0.9, 0.42, 0.08, 0.12, tr, a); const a2 = a + Math.PI / 8; b.box(tx + Math.sin(a2) * 0.96, y + 0.78, tz + Math.cos(a2) * 0.96, 0.13, 1.5, 0.13, tr, a2); }
    for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.cyl(tx + a * 1.12, y, tz + c * 1.12, 0.07, 0.13, 0.4, tr, 6); b.sph(tx + a * 1.12, y + 0.5, tz + c * 1.12, 0.11, tr); }
    y += 1.55; cb.cyl(tx, y, tz, 1.12, 1.05, 0.16, tr, 16); y += 0.16; cb.add(cache.cup || (cache.cup = torno([[1.0, 0], [0.98, 0.22], [0.88, 0.5], [0.66, 0.80], [0.36, 0.98], [0.22, 1.03]], 16)), 0xd3cab6, tx, y, tz, 0.92, 1.05, 0.92);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.add(cache.ner || (cache.ner = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[1.0, 0], [0.98, 0.22], [0.88, 0.5], [0.66, 0.80], [0.36, 0.98]].map(p => new THREE.Vector3(0, p[1], p[0]))), 8, 0.05, 4, false)), tr, tx, y, tz, 0.93, 1.06, 0.93, 0, a, 0); }
    y += 1.05; b.cyl(tx, y, tz, 0.2, 0.24, 0.38, tr, 8); b.sph(tx, y + 0.44, tz, 0.2, 0xd3cab6, 0.8); cruz(u, y + 0.55, d, 0.95);
    w.addSolid(tx - 1.2, tx + 1.2, tz - 1.2, tz + 1.2); w.addOcc(tx - 1.45, tx + 1.45, tz - 1.45, tz + 1.45, Y + 13.2);
  }
  // atrio: gradas coloradas
  for (let i = 0; i < 4; i++) F.caja(0, Y, 0.55 + i * 0.16, 8.6 - i * 0.04, 0.68 - i * 0.17, 1.1 + i * 0.32 - 0.1, i % 2 ? 0xa8483c : 0xb4543f);
  for (const s of [-1, 1]) for (let i = 0; i <= 5; i++) { const u = s * (2.5 + i * 0.36); F.caja(u, Y, 1.62, 0.035, 0.85, 0.035, 0x23262b); if (i < 5) F.caja(u + s * 0.18, Y + 0.72, 1.62, 0.36, 0.04, 0.04, 0x23262b).caja(u + s * 0.18, Y + 0.15, 1.62, 0.36, 0.035, 0.035, 0x23262b); }
  w.addPlatform(cx - 4.3, cx + 4.3, zf - 2.1, zf, (x, z) => Y + 0.68 - 0.6 * Math.max(0, (zf - z - 1.0) / 1.1)); for (const s of [-1, 1]) w.addSolid(cx + s * 3.4 - 0.95, cx + s * 3.4 + 0.95, zf - 1.7, zf - 1.55, Y + 1.0);
  plaque(w, 'CATEDRAL', cx, Y + 4.72, zf - 0.76, Math.PI, 1.9, 0.32, { bg: '#4a2c1c', fg: '#ffe9a8', border: '#cfa24a', glow: 0.3 });
  w.addSolid(cx - 4.1, cx + 4.1, zf, cz + 5.1); w.addOcc(cx - 4.3, cx + 4.3, zf - 0.9, cz + 5.3, Y + 10.6);
}

// ================= MUSEO DEL HOMBRE Y LA TECNOLOGÍA (ex Mercado Central) =================
// Una planta alta sobre basamento: portal en arco con reja y remate con frontoncito, paños rosados con ventanales de persiana arriba,
// pabellones en las puntas con dos ventanas angostas, faroles, parapeto y la claraboya del mercado sobre el techo.
export function museoHT(w, plaque, gable) {
  const cb = w.cityBatch, b = w.batch, col = 0xe8dfca, tr = 0xf4eedf, ros = 0xcb9a95, per = 0x2b3138, H = 5.7, x0 = -74, x1 = -62, z0 = 15.2, z1 = 25, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, F = new Frente(w, cx, z1, 1);
  cb.boxB(cx, Y, cz, 12, H, z1 - z0, col); cb.boxB(cx, Y, cz, 12.24, 0.32, z1 - z0 + 0.24, 0xd3c7ae); cb.boxB(cx, Y + 1.25, cz, 12.16, 0.12, z1 - z0 + 0.16, tr);
  cb.boxB(cx, Y + H - 0.75, cz, 12.2, 0.12, z1 - z0 + 0.2, tr); cb.boxB(cx, Y + H - 0.3, cz, 12.5, 0.14, z1 - z0 + 0.5, tr); cb.boxB(cx, Y + H - 0.16, cz, 12.7, 0.12, z1 - z0 + 0.7, tr);
  // parapeto con dados
  for (const [a, c, dx, dz] of [[cx, z1 - 0.1, 12, 0.28], [cx, z0 + 0.1, 12, 0.28], [x0 + 0.1, cz, 0.28, z1 - z0], [x1 - 0.1, cz, 0.28, z1 - z0]]) { cb.boxB(a, Y + H - 0.04, c, dx, 0.62, dz, col); cb.boxB(a, Y + H + 0.58, c, dx + 0.12, 0.10, dz + 0.12, tr); }
  for (const u of [-5.85, -4.0, -2.75, -1.5, 1.5, 2.75, 4.0, 5.85]) F.caja(u, Y + H - 0.04, -0.08, 0.34, 0.84, 0.40, tr);
  // paños: pilastras, persianas arriba, panel rosado abajo, ventanitas con reja en el basamento
  for (const u of [-3.98, -2.75, -1.52, 1.52, 2.75, 3.98]) F.caja(u, Y + 1.3, 0.07, 0.17, H - 2.05, 0.14, tr);
  for (const u of [-3.365, -2.135, 2.135, 3.365]) { F.ventana(u, Y + 3.42, 1.0, 1.32, 0.0, tr, { persiana: per, hojas: 3, marco: 0.05 }); F.caja(u, Y + 1.55, 0.02, 1.02, 1.62, 0.06, ros); F.caja(u, Y + 0.52, 0.02, 0.74, 0.44, 0.05, 0x1c1f24); for (let i = -3; i <= 3; i++) F.caja(u + i * 0.1, Y + 0.52, 0.06, 0.025, 0.44, 0.03, 0x33383f); F.caja(u, Y + 0.72, 0.06, 0.74, 0.025, 0.03, 0x33383f); }
  // pabellones de las puntas
  for (const s of [-1, 1]) { F.caja(s * 5.0, Y + 0.32, 0.05, 1.86, H - 0.75, 0.12, col); F.sillares(s > 0 ? 4.1 : -5.9, s > 0 ? 5.9 : -4.1, Y + 1.6, Y + 4.9, 0.115, 0.66, 0xd5cab2); for (const q of [-1, 1]) { F.caja(s * 5.0 + q * 0.4, Y + 1.7, 0.1, 0.62, 2.9, 0.06, col); F.ventana(s * 5.0 + q * 0.4, Y + 1.85, 0.46, 2.6, 0.12, tr, { persiana: per, hojas: 2, marco: 0.05 }); } F.caja(s * 5.0, Y + 1.62, 0.22, 1.7, 0.12, 0.26, tr); F.caja(s * 5.0, Y + H - 0.04, -0.06, 1.95, 1.02, 0.5, tr); F.farol(s * 4.06, Y + 3.0, 0.36); }
  // portal central
  F.caja(0, Y, 0.10, 2.7, H + 0.5, 0.24, col); for (const s of [-1, 1]) { F.caja(s * 1.18, Y + 0.32, 0.26, 0.36, 3.0, 0.14, tr).caja(s * 1.18, Y + 3.3, 0.28, 0.46, 0.14, 0.22, tr); F.farol(s * 1.62, Y + 2.75, 0.46); }
  F.puerta(0, Y + 0.72, 1.8, 3.85, 0.22, 0x31404a, tr, { vidrio: 0x26313a }); for (let i = -4; i <= 4; i++) F.caja(i * 0.19, Y + 0.72, 0.36, 0.022, 2.92, 0.022, 0x232c33);
  for (let i = 0; i < 4; i++) F.caja(0, Y, 0.42 + i * 0.16, 2.6 + i * 0.3, 0.72 - i * 0.18, 0.5 + i * 0.32, i % 2 ? 0xb7b3ab : 0xc6c2b9);
  F.caja(0, Y + H + 0.2, 0.04, 2.0, 0.16, 0.6, tr).caja(0, Y + H + 0.36, -0.02, 1.55, 1.35, 0.5, col); for (const s of [-1, 1]) { F.caja(s * 0.68, Y + H + 0.36, 0.02, 0.24, 1.35, 0.5, tr); F.add(b, cache.hoja, tr, s * 1.05, Y + H + 0.5, 0.05, 0.3, 0.3, 0.14); }
  F.add(b, new THREE.TorusGeometry(0.25, 0.05, 5, 18), tr, 0, Y + H + 1.05, 0.25).add(b, new THREE.CircleGeometry(0.24, 16), 0x3d6d9a, 0, Y + H + 1.05, 0.245); F.caja(0, Y + H + 1.7, 0.02, 1.8, 0.10, 0.66, tr); F.frontonTri(0, Y + H + 1.86, 0.0, 1.8, 0.5, 0.5, col, tr);
  // letrero pintado sobre el paño rosado, como en el edificio
  const t = canvasTex(1024, 300, (g, W, Hh) => { g.fillStyle = '#cb9a95'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#33211f'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillRect(34, 60, 64, 78); g.fillStyle = '#cb9a95'; g.fillRect(48, 76, 12, 62); g.fillRect(72, 76, 12, 62); g.fillStyle = '#33211f'; g.font = '900 78px "Lilita One", Nunito, sans-serif'; g.fillText('MUSEO DEL HOMBRE', 130, 98); g.fillText('Y LA TECNOLOGÍA', 130, 200); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.34, 0.70), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.18 })); m.position.set(cx + 2.75, Y + 2.45, z1 + 0.155); w.scene.add(m); F.caja(2.75, Y + 2.07, 0.12, 2.42, 0.76, 0.05, 0xb07f7a);
  // costados
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = z0 + 1.4 + i * 2.35, X = cx + s * 6.03; w.winBatch[1].add(new THREE.PlaneGeometry(1.1, 1.3), 0xffffff, X + s * 0.03, Y + 4.05, z, 1, 1, 1, 0, s * Math.PI / 2, 0, 0); b.boxB(X, Y + 1.55, z, 0.08, 1.6, 1.4, ros); b.boxB(X, Y + 1.3, z - 1.17, 0.18, H - 2.05, 0.2, tr); for (const q of [-1, 1]) b.box(X, Y + 4.05, z + q * 0.58, 0.12, 1.4, 0.07, tr); }
  // claraboya del mercado
  cb.boxB(cx, Y + H, cz - 0.4, 5.2, 0.9, 4.2, 0x6b7f8c); w.glassBatch.box(cx, Y + H + 1.15, cz - 0.4, 5.1, 0.55, 4.1, 0xffffff); for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) b.boxB(cx + i * 0.62, Y + H + 0.85, cz - 0.4 + s * 2.08, 0.06, 0.62, 0.06, 0x3f6f95); gable(cb, cx, Y + H + 1.45, cz - 0.4, 4.6, 1.0, 5.6, 0x8b98a0, true);
  w.addSolid(x0, x1, z0, z1); w.addPlatform(cx - 1.6, cx + 1.6, z1, z1 + 1.65, (x, z) => Y + 0.72 - 0.62 * Math.max(0, (z - z1 - 0.65) / 1.0)); w.addOcc(x0, x1, z0, z1 + 0.3, Y + H + 2.6);
  w.addInter('mon:mhyt', cx + 2.4, z1 + 1.3, { console: false, h: 3.4, r: 2 });
}
