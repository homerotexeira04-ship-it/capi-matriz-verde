// Juegos de las misiones, primera parte: viento (Plantá el parque, La grúa y la pala), agua (Abrile camino al agua) y sol (El techo justo).
import * as THREE from 'three';
import { Juego3, V, PI, TAU, pct } from './juego3.js';
import { Lote, C, letrero, letra, cartelFondo } from './kit.js';
import { clamp, damp, lerp, smooth, rng } from './util.js';

const sen = Math.sin, cos = Math.cos, azar = Math.random;
const nivel = v => v > 0.88 ? C.ok : v > 0.68 ? C.sol : C.coral;

// ==================== Plantá el parque ====================
// Cinco molinos en una cuchilla: el de adelante le saca fuerza al de atrás. La estela se afloja con la distancia.
const PNX = 9, PNZ = 5, PS = 2.5, PCASA = [6, 3], PAGUA = [[1, 3], [2, 3], [1, 4], [2, 4]];
const cx = i => (i - (PNX - 1) / 2) * PS, cz = j => (j - (PNZ - 1) / 2) * PS;
const alto = (x, z) => { const r = -1.6 + 1.3 * sen(x * 0.22 + 0.6); return 1.7 * Math.exp(-((z - r) * (z - r)) / 9) * (0.72 + 0.28 * cos(x * 0.17)) + 0.12 * sen(x * 0.9) * cos(z * 0.8); };
const VIENTOS = [[1, 0], [0.34, 0.94]];
export const estela = (a, L, d) => { let f = 1; for (const b of L) { if (b === a) continue; const x = a.x - b.x, z = a.z - b.z, s = x * d[0] + z * d[1]; if (s < 0.4) continue; const c = Math.abs(x * d[1] - z * d[0]), r = 1.1 + s * 0.11, k = 1 - smooth(r * 0.75, r * 1.35, c); f *= 1 - 0.52 * k / (1 + s * 0.13); } return f; };
export class Parque extends Juego3 {
  libreEn(i, j) { return i >= 0 && j >= 0 && i < PNX && j < PNZ && !(Math.abs(i - PCASA[0]) <= 1 && Math.abs(j - PCASA[1]) <= 1) && !PAGUA.some(q => q[0] === i && q[1] === j); }
  rinde(L, vs) { let t = 0; for (const d of vs) for (const a of L) t += Math.pow(estela(a, L, d) * a.b, 3); return t / vs.length; }
  arma() {
    const F = this.fijo, g = new THREE.BoxGeometry(PNX * PS + 1.6, 1.6, PNZ * PS + 1.8, 72, 1, 44), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, 0.8 + alto(p.getX(i), p.getZ(i))); g.computeVertexNormals();
    F.add(g, (x, y, z) => y < -0.5 ? 0x9a6b3c : (y - 0.8 > 1.05 ? 0xa9d86a : y - 0.8 > 0.5 ? 0x8fcd5c : 0x74bd52), 0, -0.8, 0, { m: 'mate' }); F.caja(PNX * PS + 3.4, 1.1, PNZ * PS + 3.6, C.tealD, 0, -1.6, 0, { r: 0.5 }); F.caja(PNX * PS + 2.6, 0.5, PNZ * PS + 2.8, C.crema, 0, -1.05, 0, { r: 0.24 });
    const h = [cx(PCASA[0]), cz(PCASA[1])]; this.casita(F, h[0], alto(...h), h[1], 1.15, C.coral); this.arbol(F, h[0] + 1.6, alto(h[0] + 1.6, h[1] - 0.9), h[1] - 0.9, 0.8); this.arbol(F, h[0] - 1.7, alto(h[0] - 1.7, h[1] + 0.6), h[1] + 0.6, 0.7);
    const ag = [cx(1.5), cz(3.5)]; F.add(new THREE.CircleGeometry(1, 40).rotateX(-PI / 2), 0x3aa6f0, ag[0], alto(...ag) + 0.2, ag[1], { sx: 2.4, sz: 2.1, m: 'plas' }); for (let i = 0; i < 9; i++) { const a = i * TAU / 9; F.esf(0.26, 0x4fae4a, ag[0] + cos(a) * 2.35, alto(ag[0] + cos(a) * 2.35, ag[1] + sen(a) * 2.05) + 0.12, ag[1] + sen(a) * 2.05, { n: 8, sy: 1.5, m: 'mate' }); }
    for (const [x, z] of [[-0.9, 0.3], [0.6, -0.5], [0.2, 0.8]]) { F.esf(0.16, C.blanco, ag[0] + x, alto(...ag) + 0.34, ag[1] + z, { n: 8, sx: 1.4 }); F.caps(0.045, 0.24, C.blanco, ag[0] + x + 0.17, alto(...ag) + 0.52, ag[1] + z); F.esf(0.07, C.nar, ag[0] + x + 0.2, alto(...ag) + 0.68, ag[1] + z, { n: 6 }); }
    // rebaño y alambrado, para que se vea que el campo se sigue usando
    for (const [x, z] of [[-9.6, -4.6], [-8.8, -5.2], [9.9, -5.4], [9, -4.9]]) { const y = alto(x, z); F.esf(0.3, C.crema, x, y + 0.42, z, { n: 9, sx: 1.35, m: 'mate' }); F.esf(0.16, C.negro, x + 0.42, y + 0.5, z, { n: 7 }); for (const q of [-0.2, 0.2]) F.cil(0.04, 0.04, 0.26, C.negro, x + q, y + 0.13, z, { n: 6 }); }
    for (const [x, y, z, k] of [[-20, 5, -20, 1], [15, 7, -26, 1.2], [26, 3, -14, 0.9], [-30, 1, -8, 0.9]]) F.nube(x, y, z, k);
    // lugares para plantar
    this.sit = []; const gd = new THREE.RingGeometry(0.62, 0.86, 28).rotateX(-PI / 2); for (let j = 0; j < PNZ; j++) for (let i = 0; i < PNX; i++) if (this.libreEn(i, j)) { const x = cx(i), z = cz(j), y = alto(x, z), m = this.brillo(0xffffff, { transparent: true, opacity: 0.34, depthWrite: false }); this.sit.push({ i, j, x, z, y, b: 0.9 + 0.1 * clamp(y / 1.7, 0, 1), p: V(x, y, z), m, q: this.malla(gd, m, x, y + 0.13, z, null, false) }); }
    // molinos y bandeja
    F.caja(3.4, 1.1, 5.4, C.tealD, 14.2, -1.6, 4.2, { r: 0.5 }); F.caja(2.8, 0.5, 4.8, C.crema, 14.2, -0.95, 4.2, { r: 0.24 });
    this.band = this.lote(); this.band.caja(13.6, 0.5, 2.1, C.madera, 0, 0, 0, { r: 0.2 }); this.band.fin(); this.M = [0, 1, 2, 3, 4].map(k => { const q = this.molino(null, 1, C.blanco, 3.3); q.k = k; q.home = V(); q.p = q.home.clone(); q.s = null; q.f = 1; q.fv = 1; const col = this.brillo(C.nar, { transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), cg = new THREE.CylinderGeometry(2.3, 1.25, 9, 28, 1, true).translate(0, 4.5, 0); q.cone = this.malla(cg, col, 0, 0, 0, null, false); q.cone.renderOrder = 6; q.la = letrero(1.9, 0.86, (g2, W, H, t, c) => { cartelFondo(g2, W, H, 0x0f2140, 0.4); letra(g2, t, W / 2, H * 0.55, H * 0.72, W * 0.86, c); }, { vivo: 1, args: ['100 %', '#57e389'] }); q.la.renderOrder = 8; q.la.material.depthTest = false; this.scene.add(q.la); return q; });
    // hilos de viento
    this.hil = this.copias(new THREE.BoxGeometry(1, 0.05, 0.05), this.brillo(0xffffff, { transparent: true, opacity: 0.62 }), 90); this.H = [...Array(90)].map(() => ({ x: 0, z: 0, y: 0, v: 0, s: 0 })); this.H.forEach(q => this.nace(q, true));
    this.cur = 0;
  }
  acomoda(an) {
    const z = PNZ * PS / 2 + 3.1; this.M.forEach((q, k) => { q.home.set(an ? -15.6 : -4.8 + k * 2.4, -0.7, an ? -4.9 + k * 2.6 : z); if (!q.s) q.p.copy(q.home); }); this.band.o.position.set(an ? -15.6 : 0, -0.95, an ? 0.3 : z); this.band.o.rotation.y = an ? PI / 2 : 0;
    if (an) { this.pon(14.6, 4.6, -0.5, -0.7); this.marco([0, 1, 1], [...this.caja([-12, 0, -6.6], [12, 0, 6.6]), [-16.8, -0.7, 6.8], [15.4, -0.7, 5.4], [-12, 5.4, -5], [12, 5.4, -5]]); } else { this.pon(9.6, 7.9, -0.5, -0.7); this.marco([0, 0.98, 1], [...this.caja([-12, 0, -6.6], [12, 0, 6.6]), [-7, -0.7, 10.2], [10.6, -0.7, 10.2], [0, 5.2, -5]], 34, [0, 2.4, 1]); }
  }
  inicio() {
    this.fase = 0; this.vto = VIENTOS[0].slice(); this.dir = VIENTOS[0]; for (const q of this.M) { q.s = null; q.p.copy(q.home); } this.sel = null; this.lleno = 0;
    if (!this.mejor) { const R = rng(11), S = this.sit, busca = vs => { let bm = 0, bL = null; for (let k = 0; k < 22; k++) { let L = []; while (L.length < 5) { const s = S[Math.floor(R() * S.length)]; if (!L.includes(s)) L.push(s); } let v = this.rinde(L, vs), sig = true; while (sig) { sig = false; for (let i = 0; i < 5; i++) for (const s of S) { if (L.includes(s)) continue; const N = L.slice(); N[i] = s; const w = this.rinde(N, vs); if (w > v + 1e-6) { v = w; L = N; sig = true; } } } if (v > bm) { bm = v; bL = L; } } return { v: bm, L: bL }; }; this.mejor = [busca([VIENTOS[0]]), busca(VIENTOS)]; }
    this.guia = 'Arrastrá los cinco molinos a la cuchilla. Mirá por dónde sigue el viento después de cada uno.';
  }
  nace(q, ini) { const d = this.dir || VIENTOS[0], s = ini ? (azar() - 0.5) * 26 : -14, c = (azar() - 0.5) * 16; q.x = d[0] * s - d[1] * c; q.z = d[1] * s + d[0] * c; q.h = 2.1 + azar() * 2.4; q.l = 0; }
  puestos() { return this.M.filter(q => q.s).map(q => q.s); }
  // el dedo agarra un molino, lo lleva y lo suelta; también sirve tocar el molino y después el lugar
  toca(k, x, y, id, q) {
    if (k === 'baja') { const c = this.cerca(this.M.map(m => ({ p: V(m.p.x, m.p.y + 1.9, m.p.z), m })).concat(this.M.map(m => ({ p: V(m.p.x, m.p.y + 0.3, m.p.z), m }))), x, y); if (c && !(this.sel && !c.m.s && this.sel !== c.m && false)) { this.sel = c.m; q.m = c.m; this.au.click(); } else if (this.sel) { const s = this.sitio(x, y); if (s) this.planta(this.sel, s); } return; }
    if (k === 'mueve' && q.m && q.arr) { const h = this.piso3(x, y, 0.6); if (h) { q.m.lleva = h; q.m.s = null; this.hov = this.sitio(x, y); } }
    if (k === 'pasa') this.hov = this.sel ? this.sitio(x, y) : null;
    if (k === 'sube' && q.m && q.arr) { const m = q.m; m.lleva = null; if (this.hov) this.planta(m, this.hov); else { m.p.copy(m.home); this.sel = null; } this.hov = null; }
  }
  sitio(x, y) { const h = this.piso3(x, y, 0.6); if (!h) return null; let b = null, bd = PS * 0.62; for (const s of this.sit) { const d = Math.hypot(s.x - h.x, s.z - h.z); if (d < bd && !this.M.some(m => m.s === s && m !== this.sel)) { bd = d; b = s; } } return b; }
  planta(m, s) { m.s = s; m.lleva = null; m.p.set(s.x, s.y, s.z); this.sel = null; this.au.gate(); this.fx.puff(s.x, s.y + 0.2, s.z, 9, 0xc9a878, 1.4); if (!m.ya) { m.ya = true; this.avanza(); } }
  tecla(c, d) {
    if (!d) return; const S = this.sit, a = S[this.cur], mov = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }[c]; this.tk = true;
    if (mov) { let b = null, bd = 1e9; S.forEach((s, i) => { const x = s.i - a.i, z = s.j - a.j, al = x * mov[0] + z * mov[1], tr = Math.abs(x * mov[1]) + Math.abs(z * mov[0]); if (al > 0 && al + tr * 2.2 < bd) { bd = al + tr * 2.2; b = i; } }); if (b != null) { this.cur = b; this.au.click(); } return; }
    if (c === 'Space' || c === 'Enter' || c === 'KeyE') { const en = this.M.find(m => m.s === a); if (this.sel && !en) this.planta(this.sel, a); else if (en) { this.sel = en; en.s = null; en.p.copy(en.home); } else { const m = this.M.find(q => !q.s); if (m) this.planta(m, a); } }
  }
  ayuda() { const B = this.mejor[this.fase].L, m = this.M.find(q => !q.s) || this.M.find(q => !B.includes(q.s)), s = B.find(b => !this.M.some(q => q.s === b)); if (m && s) { this.planta(m, s); this.nota('Capi puso uno: fijate qué lugar eligió.', true); } }
  juega(dt) {
    const P = this.puestos(), vs = this.fase ? VIENTOS : [VIENTOS[0]], r = this.rinde(P, vs) / this.mejor[this.fase].v, meta = this.facil ? 0.88 : 0.93; this.r = damp(this.r || 0, r, 8, dt); this.calor = this.fase;
    this.med = [{ t: 'Energía del parque', v: pct(Math.min(1, this.r)), k: this.r, m: meta, c: this.r >= meta ? 'var(--leaf)' : 'var(--sun)' }];
    if (this.fase === 1) { this.dt2 = (this.dt2 || 0) + dt; this.dir = VIENTOS[Math.floor(this.dt2 / 3.4) % 2]; }
    const mal = P.length === 5 && this.M.filter(q => q.s).sort((a, b) => a.fr - b.fr)[0]; this.dice = P.length < 5 ? `Plantados: ${P.length} de 5` : r >= meta ? '¡Así rinde!' : mal && mal.fr < 0.8 ? 'Hay uno que recibe el viento gastado' : 'Probá más arriba o más separados';
    this.lleno = P.length === 5 && r >= meta && ![...this.dedos.values()].some(q => q.m && q.arr) ? this.lleno + dt : 0;
    if (this.lleno > (this.fase ? 3.6 : 1.3)) { if (!this.fase) { this.fase = 1; this.lleno = 0; this.dt2 = 3.4; this.avanza(); this.au.ok(); this.r1 = r; this.guia = 'Ahora el viento cambia de rumbo cada tanto. Acomodalos para que rindan con los dos vientos.'; this.nota('¡Muy bien! Pero el viento no sopla siempre del mismo lado…', true); } else this.gana([['Los cinco molinos', 'plantados y girando', true], ['Cada uno con su viento', `el parque rinde ${pct(Math.min(1, r))} de lo posible`, r >= 0.965], this.resAyuda()]); }
  }
  vive(dt) {
    const d = this.dir; this.vto[0] = damp(this.vto[0], d[0], 2.2, dt); this.vto[1] = damp(this.vto[1], d[1], 2.2, dt); const L = Math.hypot(...this.vto) || 1, w = [this.vto[0] / L, this.vto[1] / L], ang = Math.atan2(-w[0], -w[1]), P = this.puestos();
    for (const m of this.M) {
      const f = m.s ? estela(m.s, P, w) : 0; m.fr = m.s ? P.length ? estela(m.s, P, d) : 1 : 1; const t = m.lleva ? _t.set(m.lleva.x, Math.max(0.2, alto(m.lleva.x, m.lleva.z)) + 0.9, m.lleva.z) : m.p; m.G.position.lerp(t, 1 - Math.exp(-16 * dt)); m.N.rotation.y = ang; m.w = damp(m.w, m.s ? 0.4 + Math.pow(f, 3) * 5.2 : 0, 2.5, dt); m.R.rotation.z += m.w * dt; const s = this.sel === m ? 1.1 + 0.05 * sen(this.t * 8) : 1; m.G.scale.setScalar(damp(m.G.scale.x, s, 12, dt));
      m.fv = damp(m.fv, f * (m.s ? m.s.b : 1), 6, dt); m.la.visible = !!m.s && this.est !== 'tarjeta'; if (m.s) { const v = (this.fase ? VIENTOS : [VIENTOS[0]]).reduce((a, q, _, L2) => a + Math.pow(estela(m.s, P, q), 3) / L2.length, 0), tx = Math.round(v * 100) + ' %'; if (m.tx !== tx) { m.tx = tx; m.la.pinta(tx, '#' + nivel(v + 0.02).toString(16).padStart(6, '0')); } m.la.position.set(m.p.x, m.p.y + 5.5, m.p.z); this.cara(m.la, 0.86, 25); }
      m.cone.visible = !!m.s; m.cone.material.opacity = damp(m.cone.material.opacity, m.s ? 0.13 : 0, 4, dt); if (m.s) { m.cone.position.set(m.p.x, m.p.y + 3.3, m.p.z); m.cone.rotation.set(0, 0, 0); m.cone.quaternion.setFromUnitVectors(UP, _t.set(w[0], 0, w[1])); }
    }
    const act = this.est === 'juega' && (this.sel || this.tk); for (const s of this.sit) { const o = this.M.some(m => m.s === s), h = this.hov === s || (this.tk && this.sit[this.cur] === s); s.m.opacity = damp(s.m.opacity, o ? 0 : h ? 1 : act ? 0.6 : 0.3, 12, dt); s.m.color.setHex(h ? C.sol : 0xffffff); s.q.scale.setScalar(h ? 1.25 : 1); }
    // el viento se frena detrás de cada molino y se vuelve a armar más lejos
    const yaw = Math.atan2(-w[1], w[0]); this.H.forEach((q, i) => { const e = estela({ x: q.x, z: q.z }, P, w), v = 9.5 * (0.22 + 0.78 * e * e); q.v = v; q.l += dt; q.x += w[0] * v * dt; q.z += w[1] * v * dt; const s = q.x * w[0] + q.z * w[1]; if (s > 13.5) this.nace(q); const fa = clamp(1 - Math.abs(s) / 13.5, 0, 1), y = Math.max(-0.2, alto(clamp(q.x, -12, 12), clamp(q.z, -7, 7))) + q.h + (e < 0.85 ? sen(this.t * 11 + i) * 0.16 : 0); this.hil.pon(i, q.x, y, q.z, v * 0.22 * smooth(0, 0.18, fa) + 0.001, 1, 1, yaw); }); this.hil.va(this.H.length); this.viento = 0.45;
  }
}
const _t = V(), UP = V(0, 1, 0);

// ==================== La grúa y la pala ====================
// Las palas se izan solo cuando el viento está calmo. La grúa se frena sola con las ráfagas: hay que mirar el pronóstico y esperar.
const HX = 5.2, HY = 11.2, PL = 5.6, DX = HX - 0.72 - PL / 2, SUE = 1.15;
export class Grua extends Juego3 {
  arma() {
    const F = this.fijo; F.cil(13.5, 14.2, 1.4, 0x86c95a, 0, -0.7, 0, { n: 56, m: 'mate', sz: 0.62 }); F.cil(14.2, 13.4, 1.4, 0x9a6b3c, 0, -2, 0, { n: 56, m: 'mate', sz: 0.62 }); F.add(new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), 0xe6cf9b, -1, 0.02, 0.4, { sx: 9.5, sz: 4.4, m: 'mate' });
    // torre del molino
    F.cil(0.42, 0.78, HY - 0.5, C.blanco, HX, (HY - 0.5) / 2, -1.1, { n: 28 }); F.cil(1.3, 1.5, 0.3, C.gris, HX, 0.15, -1.1); F.caja(1.15, 1.1, 2.4, C.crema, HX, HY, -1.2, { r: 0.35 }); F.caja(0.5, 0.95, 0.08, C.tealD, HX, 0.75, -0.35, { r: 0.04 });
    // grúa sobre camión
    F.caja(4.6, 0.9, 2.4, C.nar, -7.4, 0.95, -2.2, { r: 0.25 }); F.caja(1.4, 1.5, 2.2, C.sol, -9.4, 1.9, -2.2, { r: 0.3 }); F.caja(0.1, 0.7, 1.5, 0x9fd8ff, -10.1, 2.1, -2.2, { r: 0.04 }); for (const x of [-9, -7.4, -5.8]) for (const z of [-1.05, -3.35]) { F.cil(0.52, 0.52, 0.42, C.negro, x, 0.5, z, { rx: PI / 2, n: 20 }); F.cil(0.22, 0.22, 0.46, C.gris, x, 0.5, z, { rx: PI / 2, n: 12 }); }
    const x0 = -6.6, H = 17.2; for (const [a, b] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) F.cil(0.09, 0.09, H, C.sol, x0 + a, H / 2 + 0.9, -2.2 + b, { n: 8 }); for (let i = 0; i < 14; i++) { const y = 1.8 + i * 1.18, s = i % 2 ? 1 : -1; for (const z of [-0.42, 0.42]) F.cil(0.05, 0.05, 1.42, C.sol, x0, y + 0.55, -2.2 + z, { n: 6, rz: s * 0.62 }); F.caja(0.94, 0.08, 0.94, C.nar, x0, y, -2.2, { r: 0.03, sg: 1 }); }
    const bx = 1.6, bl = 18; for (const z of [-0.36, 0.36]) F.cil(0.09, 0.09, bl, C.sol, bx, H + 0.9, -2.2 + z, { rz: PI / 2, n: 8 }); F.cil(0.08, 0.08, bl - 1, C.sol, bx, H + 1.7, -2.2, { rz: PI / 2, n: 8 }); for (let i = 0; i < 16; i++) F.cil(0.045, 0.045, 1.24, C.sol, -6.6 + i * 1.12, H + 1.3, -2.2, { n: 6, rz: i % 2 ? 0.8 : -0.8 }); F.caja(1.8, 1.4, 1.3, C.gris, -8.2, H + 0.7, -2.2, { r: 0.2 });
    // caballetes, valla, árboles
    for (const x of [-4.4, -1]) { F.caja(0.4, 0.75, 1.3, C.maderaD, x, 0.38, 0.6, { r: 0.08 }); F.caja(0.4, 0.3, 0.3, C.maderaD, x, 0.85, 1.05, { r: 0.08 }); F.caja(0.4, 0.3, 0.3, C.maderaD, x, 0.85, 0.15, { r: 0.08 }); }
    for (let i = 0; i < 7; i++) { F.cil(0.06, 0.06, 0.8, C.coral, -3 + i * 1.7, 0.4, 3.4, { n: 8 }); if (i) F.caja(1.7, 0.14, 0.05, i % 2 ? C.coral : C.blanco, -3.85 + i * 1.7, 0.62, 3.4, { r: 0.02, sg: 1 }); } for (const [x, z, k, t] of [[10.4, -2.6, 1.5, 0], [11.2, 0.4, 1.2, 1], [8.6, -5, 1.4, 1], [-11.5, 1.5, 1.4, 0], [-10, 3.6, 1, 0]]) this.arbol(F, x, 0, z, k, t);
    for (const [x, y, z, k] of [[-16, 15, -22, 1.2], [12, 19, -26, 1.4], [20, 8, -22, 1], [-24, 5, -18, 1]]) F.nube(x, y, z, k);
    // manga de viento
    F.cil(0.07, 0.09, 4.4, C.crema, 9.4, 2.2, 2, { n: 10 }); this.mg3 = this.lote(9.4, 4.3, 2); for (let i = 0; i < 5; i++) this.mg3.cil(0.36 - i * 0.045, 0.4 - i * 0.045, 0.5, i % 2 ? C.crema : C.nar, 0, -0.28 - i * 0.48, 0, { n: 16 }); this.mg3.fin();
    // buje que gira y las palas
    this.buje = new THREE.Group(); this.buje.position.set(HX, HY, 0.35); this.scene.add(this.buje); const B = new Lote(this.buje); B.esf(0.72, C.nar, 0, 0, 0); for (let i = 0; i < 3; i++) { const a = PI + i * TAU / 3; B.cil(0.36, 0.36, 0.5, C.crema, cos(a) * 0.62, sen(a) * 0.62, 0, { rz: a + PI / 2, n: 18 }); } B.fin();
    this.palas = [0, 1, 2].map(() => { const L = new Lote(this.scene); L.pala(9, C.blanco, 0, 0, 0, { sx: PL / 9.3, sy: 0.6, sz: 0.6 }); L.cil(0.27, 0.27, 0.3, C.gris, 0.05, 0, 0, { rz: PI / 2, n: 18 }); for (const q of [3.1, 3.7]) L.caja(0.16, 0.95, 0.42, C.coral, q * PL / 9.3 * 1.6, 0, 0, { r: 0.04 }); L.fin(); return L.o; });
    this.cab = this.malla(new THREE.CylinderGeometry(0.045, 0.045, 1, 8), this.mat(C.negro)); this.gan = this.lote(); this.gan.caja(2.6, 0.16, 0.3, C.sol, 0, 0.9, 0, { r: 0.06 }); for (const s of [-1, 1]) this.gan.cil(0.04, 0.04, 0.95, C.negro, s * 1.1, 0.45, 0, { n: 6 }); this.gan.esf(0.24, C.coral, 0, 1.15, 0, { n: 12 }); this.gan.fin(); this.carro = this.lote(0, H + 0.7, 0); this.carro.caja(0.9, 0.36, 2.9, C.coral, 0, 0, -1.1, { r: 0.1 }); this.carro.fin();
    this.luzG = this.mat(C.ok, { emissive: C.ok, emissiveIntensity: 1 }); this.malla(new THREE.SphereGeometry(0.42, 18, 12), this.luzG, -6.6, 19.2, -2.2);
    this.hue = this.malla(new THREE.TorusGeometry(0.55, 0.07, 8, 32), this.brillo(C.sol), 0, 0, 0.35, null, false); this.ray = this.copias(new THREE.BoxGeometry(1, 0.05, 0.05), this.brillo(0xffffff, { transparent: true, opacity: 0.7 }), 40); this.rr = [...Array(40)].map(() => ({ x: azar() * 30 - 15, y: 1 + azar() * 17, z: azar() * 6 - 1 })); this.cab0 = H + 0.6;
    this.pon(7.4, 2.4, -0.5); this.marco([0.1, 0.16, 1], [[-10.4, 0, 1], [10.6, 0, 1], [-7, 18.6, -1], [10.4, 18.6, -1], [0, -0.4, 4]], 32);
  }
  inicio() { this.n = 0; this.apuro = 0; this.giro = 0; this.buje.rotation.z = 0; this.wv = 0; for (const p of this.palas) this.scene.attach(p); this.plan = null; this.nueva(); this.guia = 'Llevá la pala con el dedo hasta el buje. Con viento fuerte la grúa se frena: mirá el pronóstico y esperá la calma.'; }
  // el pronóstico: tramos calmos y ráfagas, que se corren hacia la izquierda
  armaPlan() { const c = this.facil ? [11, 10, 9.5] : [8.5, 7.5, 7], r = this.facil ? 3.2 : 4.4; let t = -2.2; this.plan = []; for (let i = 0; i < 40; i++) { const L = r + azar() * 0.8; this.plan.push([t, t + L]); t += L + c[Math.min(2, Math.floor(i / 2))] + azar(); } this.tp = 0; }
  sopla(t) { return this.plan.some(q => t >= q[0] && t < q[1]); }
  nueva() { const p = this.pala = this.palas[this.n]; this.h = { x: -2.7, y: SUE + 0.1 }; this.ob = { ...this.h }; this.th = 0; this.om = 0; this.vx = 0; this.enc = 0; this.palas.forEach((q, i) => { q.visible = i <= this.n; }); p.rotation.set(0, 0, PI); p.scale.setScalar(1); }
  toca(k, x, y) { if (k === 'pasa') return; if (k === 'sube') { this.tira = false; return; } const h = this.frente(x, y, 0.35); if (!h || !this.pala) return; this.tira = true; this.ob.x = clamp(h.x, -6, HX - 0.4 - PL / 2); this.ob.y = clamp(h.y - 0.9, SUE, 15); }
  juega(dt) {
    if (!this.plan) this.armaPlan(); this.tp += dt; const w = this.raf = this.sopla(this.tp), k = this.teclas, kx = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0), ky = (k.ArrowUp || k.KeyW || k.Space ? 1 : 0) - (k.ArrowDown || k.KeyS ? 1 : 0); if (kx || ky) { this.ob.x = clamp(this.h.x + kx * 1.2, -6, HX - 0.4 - PL / 2); this.ob.y = clamp(this.h.y + ky * 1.2, SUE, 15); this.tk = true; } else if (this.tk && this.pala) { this.tk = false; this.ob = { ...this.h }; }
    const seg = [], T = 16, m = v => (clamp(v / T, 0, 1) * 100).toFixed(1) + '%'; let a = 0; for (const [p, q] of this.plan) { const u = p - this.tp, v = q - this.tp; if (v < 0) continue; if (u > T) break; seg.push(`var(--leaf) ${m(a)} ${m(u)}`, `var(--ember) ${m(u)} ${m(v)}`); a = v; } seg.push(`var(--leaf) ${m(a)} 100%`); this.med = [{ t: 'Pronóstico de viento', v: w ? 'ráfaga' : 'calma', k: 1, fr: `linear-gradient(90deg,${seg.join(',')})` }, { t: 'Palas', v: `${this.n} de 3`, k: this.n / 3 }];
    if (!this.pala) { this.dice = this.n < 3 ? 'Girando el buje…' : '¡Las tres palas en su lugar!'; return; }
    const quiere = Math.abs(this.ob.x - this.h.x) + Math.abs(this.ob.y - this.h.y) > 0.5 && (this.tira || kx || ky); this.rt = w ? (this.rt || 0) + dt : 0; if (w) { if (quiere && !this.avi && this.rt > 1.1) { this.avi = true; this.apuro++; this.au.bad(); this.nota('Con ráfaga no se iza: la grúa se frena sola.', true); } } else this.avi = false;
    const vm = w ? 0 : 5.6, dx = this.ob.x - this.h.x, dy = this.ob.y - this.h.y, D = Math.hypot(dx, dy), s = Math.min(vm, D * 4), vx = D > 0.01 ? dx / D * s : 0, vy = D > 0.01 ? dy / D * s : 0; const ax = (vx - this.vx) / dt; this.vx = vx; this.h.x += vx * dt; this.h.y += vy * dt;
    const L = Math.max(3, this.cab0 - this.h.y); this.om += (-14 / L * this.th - (w ? 0.25 : 1.9) * this.om - clamp(ax, -30, 30) / L * 0.1 + (w ? sen(this.t * 2.1) * 1.1 + sen(this.t * 3.7) * 0.5 : 0) * (this.h.y > SUE + 0.5 ? 1 : 0.15)) * dt; this.th = clamp(this.th + this.om * dt, -0.4, 0.4);
    const cerca = Math.hypot(this.h.x - DX, this.h.y - HY); if (cerca < 1.3 && !w) { this.ob.x = DX; this.ob.y = HY; }
    this.dice = w ? (this.h.y > 2 ? 'Ráfaga: quieta ahí, ya afloja' : 'Ráfaga: todavía no') : cerca < 0.12 ? 'Ajustando los bulones…' : cerca < 3 ? 'Despacito: acercala al buje' : 'Calma: ¡a izar!';
    if (cerca < 0.1 && Math.abs(this.th) < 0.1 && !w) { this.enc += dt; if (azar() < dt * 14) this.fx.sparks(HX - 0.8, HY, 0.6, 3); if (this.enc > 0.9) this.encaja(); } else this.enc = Math.max(0, this.enc - dt);
  }
  encaja() { const p = this.pala; p.position.set(HX - 0.72, HY, 0.35); p.rotation.set(0, 0, PI); this.buje.updateMatrixWorld(true); this.buje.attach(p); this.pala = null; this.n++; this.avanza(); this.au.ok(); this.au.gate(); this.fx.sparks(HX - 0.7, HY, 0.8, 20, 0x57e389); this.giro = this.n * TAU / 3; this.esp = 1.5; if (this.n >= 3) this.gana([['Las tres palas', 'montadas en el buje', true], ['Esperar la calma', this.apuro ? (this.apuro === 1 ? 'un apuro con ráfaga' : `${this.apuro} apuros con ráfaga`) : 'ni un apuro', this.apuro === 0], this.resAyuda()]); }
  ayuda() { if (!this.pala) return; this.ob = { x: DX, y: HY }; this.tira = false; this.nota(this.raf ? 'Capi la lleva cuando pase la ráfaga.' : 'Capi la acerca despacito.', true); if (this.raf) this.plan = this.plan.map(q => q[0] <= this.tp && q[1] > this.tp ? [q[0], this.tp + 0.3] : q); this.facil = true; }
  vive(dt) {
    const w = this.est === 'juega' && this.raf ? 1 : 0; this.wv = damp(this.wv || 0, w, 2.6, dt); this.viento = 0.1 + this.wv * 0.8; this.mg3.o.rotation.z = damp(this.mg3.o.rotation.z, 0.2 + this.wv * 1.3 + sen(this.t * (3 + this.wv * 8)) * 0.07, 7, dt); this.luzG.color.setHex(w ? C.coral : C.ok); this.luzG.emissive.setHex(w ? C.coral : C.ok);
    this.rr.forEach((q, i) => { q.x += (2 + this.wv * 24) * dt; if (q.x > 16) { q.x = -16; q.y = 1 + azar() * 17; } this.ray.pon(i, q.x, q.y, q.z, 0.2 + this.wv * 2.4, 1, 1); }); this.ray.va(this.wv > 0.05 ? 40 : 8);
    if (this.esp > 0 && (this.esp -= dt) <= 0 && this.n < 3 && this.est === 'juega') this.nueva(); if (this.est === 'gana' || this.est === 'fin') this.vg = Math.min(2.4, (this.vg || 0) + dt * 1.1); else this.vg = 0; if (this.vg) this.buje.rotation.z += this.vg * dt; else this.buje.rotation.z = damp(this.buje.rotation.z, this.giro, 3.4, dt);
    const h = this.h, p = this.pala, X = h.x + sen(this.th) * Math.min(4, this.cab0 - h.y) * 0.5; if (p) { p.position.set(X + PL / 2, h.y - Math.abs(this.th) * 0.3, 0.35); p.rotation.set(0, 0, PI + this.th * 0.5); }
    const gx = p ? X : damp(this.gan.o.position.x, -2.7, 2, dt), gy = p ? h.y : damp(this.gan.o.position.y, 7, 2, dt); this.gan.o.position.set(gx, gy, 0.35); this.gan.o.rotation.z = p ? this.th * 0.5 : 0; const tx = p ? h.x : gx, y0 = gy + 1.2; this.carro.o.position.x = tx; const L = Math.hypot(tx - gx, this.cab0 - y0); this.cab.position.set((tx + gx) / 2, (this.cab0 + y0) / 2, 0.35); this.cab.scale.y = L; this.cab.rotation.z = Math.atan2(gx - tx, this.cab0 - y0); this.hue.visible = !!p; this.hue.position.set(HX - 0.95, HY, 0.35); this.hue.rotation.y = PI / 2 * 0.72; this.hue.scale.setScalar(1 + 0.14 * sen(this.t * 6));
  }
}

// ==================== Abrile camino al agua ====================
// Un corte de la barranca: se excava con el dedo y el agua del lago busca por dónde bajar. Cada gota que no pasa por la turbina se pierde.
const ZW = 76, ZH = 46, ZE = 0.25, AIRE = 0, TIERRA = 1, ROCA = 2, AGUA = 3, FIN = 4;   // FIN: compuerta cerrada
const zx = i => (i - ZW / 2) * ZE, zy = j => j * ZE;
const NIVEL = [
  { n: 'Una bajada', t: 'Excavá un camino desde el lago hasta la turbina. La roca no se rompe.', meta: 0.6, lago: [4, 31, 22, 42], boca: [62, 14], roca: [[34, 22, 15, 4, -0.5]], hueco: [], sale: null, camino: [[20, 32], [27, 34], [45, 33], [52, 22], [61, 14.5]] },
  { n: 'El vertedero', t: 'Ojo con la zanja vieja: lo que cae ahí se va por el vertedero y no genera.', meta: 0.66, lago: [4, 31, 24, 42], boca: [64, 12], roca: [[47, 24.5, 6, 10, 0.25], [20, 15, 9, 4, 0]], hueco: [[32, 26, 39, 23], [39, 23, 38, 2], [30, 27, 34, 25]], sale: [38, 1], camino: [[23, 34.5], [32, 33.5], [47, 32.4], [54, 29], [59, 21], [63, 12.5]] },
  { n: 'Guardar para la noche', t: 'De día alcanza con el sol. Dejá listo el camino y abrí la compuerta recién cuando sea de noche.', meta: 0.62, lago: [4, 30, 24, 42], boca: [64, 13], roca: [[40, 20, 7, 9, 0.5], [54, 36, 5, 4, 0]], hueco: [[24, 32, 29, 31]], comp: [25, 28, 26, 36], sale: null, camino: [[29, 31], [36, 32.5], [48, 29], [56, 21], [63, 13.5]], noche: 15 }
];
export class Zanja extends Juego3 {
  arma() {
    const F = this.fijo, W = ZW * ZE, H = ZH * ZE; this.g3 = new Uint8Array(ZW * ZH); this.vis = new Float32Array(ZW * ZH); this.dirA = new Int8Array(ZW * ZH); this.dat = new Uint8Array(ZW * ZH * 4); const T = this.tex = new THREE.DataTexture(this.dat, ZW, ZH); T.minFilter = T.magFilter = THREE.LinearFilter; T.needsUpdate = true;
    this.corte = this.malla(new THREE.PlaneGeometry(W, H).translate(0, H / 2, 0), new THREE.ShaderMaterial({ transparent: true, uniforms: { m: { value: T }, px: { value: new THREE.Vector2(1 / ZW, 1 / ZH) }, t: { value: 0 }, noche: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `
varying vec2 u; uniform sampler2D m; uniform vec2 px; uniform float t, noche;
vec4 b(vec2 p){ vec4 s = texture2D(m, p) * 0.36; s += (texture2D(m, p + vec2(px.x, 0.0)) + texture2D(m, p - vec2(px.x, 0.0)) + texture2D(m, p + vec2(0.0, px.y)) + texture2D(m, p - vec2(0.0, px.y))) * 0.16; return s; }
float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main(){
  vec4 s = b(u); float so = b(u + vec2(-px.x, px.y) * 1.6).r, sd = b(u + vec2(0.0, px.y) * 1.3).b; vec2 q = u / px;
  float tie = smoothstep(0.46, 0.54, s.r), roc = smoothstep(0.46, 0.54, s.g), ag = smoothstep(0.36, 0.48, s.b), n1 = n(q * 0.35), n2 = n(q * 1.3);
  vec3 fon = mix(vec3(0.20, 0.13, 0.10), vec3(0.30, 0.20, 0.14), u.y + n1 * 0.2); fon *= 0.72 + 0.28 * smoothstep(0.2, 0.75, 1.0 - so);
  float e = u.y * 7.0 + n1 * 0.55; vec3 tc = mix(vec3(0.66, 0.39, 0.20), vec3(0.80, 0.53, 0.28), smoothstep(0.35, 0.65, fract(e))); tc = mix(tc, vec3(0.86, 0.63, 0.36), step(0.78, n2) * 0.5); tc *= 0.92 + 0.14 * n2;
  float pasto = smoothstep(0.918, 0.93, u.y + n(vec2(q.x * 0.8, 0.0)) * 0.02); tc = mix(tc, vec3(0.42, 0.74, 0.30), pasto);
  vec3 rc = mix(vec3(0.42, 0.45, 0.52), vec3(0.62, 0.66, 0.74), n(q * 0.6) * 0.6 + n2 * 0.4); rc *= 0.86 + 0.3 * smoothstep(0.5, 0.9, s.g);
  vec3 c = mix(tc, rc, roc); float borde = 1.0 - smoothstep(0.5, 0.78, max(s.r, s.g)); c = mix(c, c * 0.62, borde * 0.8); float mac = max(tie, roc);
  vec3 ac = mix(vec3(0.10, 0.42, 0.86), vec3(0.25, 0.66, 0.98), smoothstep(0.3, 0.95, s.b) * 0.5 + 0.35 + 0.12 * sin(q.x * 0.7 + t * 3.0 + q.y * 0.5)); ac = mix(ac, vec3(0.93, 0.98, 1.0), (1.0 - smoothstep(0.02, 0.34, sd)) * 0.75);
  float cielo = step(0.92, u.y) * (1.0 - mac); vec3 col = mix(fon, ac, ag * (1.0 - mac)); float al = mix(1.0, ag, cielo); col = mix(col, c, mac); al = max(al, mac); if (al < 0.02) discard; col *= mix(vec3(1.0), vec3(0.55, 0.64, 0.92), noche); gl_FragColor = vec4(col * col * 1.02, al);
}` }), 0, 0, 0, null, false);
    // marco de juguete, pasto y árboles arriba
    F.caja(W + 1.4, 1.1, 3.4, C.tealD, 0, -0.55, -0.9, { r: 0.35 }); F.caja(0.7, H * 0.93, 3, C.madera, -W / 2 - 0.33, H * 0.46, -1.1, { r: 0.25 }); F.caja(0.7, H * 0.93, 3, C.madera, W / 2 + 0.33, H * 0.46, -1.1, { r: 0.25 }); F.caja(W, H * 0.9, 0.3, 0x6b4226, 0, H * 0.45, -0.45, { r: 0.05 }); F.caja(W + 1.2, 0.5, 2.6, 0x6bbd4c, 0, H * 0.92 - 0.24, -1.7, { r: 0.2, m: 'mate' });
    for (const [x, z, k, t] of [[-2.2, -1.6, 1.2, 0], [0.4, -2, 1.4, 1], [2.2, -1.5, 1, 0], [-8.6, -2, 1.2, 1]]) this.arbol(F, x, H * 0.92, z, k, t); for (const [x, y, z, k] of [[-13, 13, -16, 1], [12, 16, -20, 1.2], [3, 18, -24, 1]]) F.nube(x, y, z, k * 0.8);
    // el pueblo que se prende
    this.ven = []; [[4.6, C.coral], [6.4, C.azul], [8.2, C.nar]].forEach(([x, c], i) => { const q = this.casita(F, x, H * 0.92, -1.5, 1, c); for (const s of [0, 1]) { const m = this.brillo(0x2c4373); this.ven.push(m); this.malla(new THREE.PlaneGeometry(0.34, 0.36), m, q[0] - s * 0.02, H * 0.92 + 0.62 - s * 0.0 + (s ? 0 : 0), q[1] + 0.02 + s * 0.001, null, false); } void i; });
    // turbina: caja, rueda y caño de salida
    this.tur = new THREE.Group(); this.scene.add(this.tur); const L = new Lote(this.tur); L.cil(1.25, 1.25, 0.5, C.sol, 0, 0, -0.05, { rx: PI / 2 }); L.toro(1.25, 0.2, C.nar, 0, 0, 0.2); L.cil(0.95, 0.95, 0.1, 0x18305e, 0, 0, 0.21, { rx: PI / 2 }); L.caja(1.5, 0.7, 0.5, C.sol, -1.3, 0.35, -0.05, { r: 0.12 }); L.caja(0.3, 1.1, 0.7, C.nar, -2.05, 0.35, 0, { r: 0.1 }); L.fin(); const R = this.rod = new Lote(this.tur); R.o.position.z = 0.34; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; R.caja(0.72, 0.2, 0.18, C.crema, cos(a) * 0.48, sen(a) * 0.48, 0, { rz: a + 0.5, r: 0.07 }); } R.cil(0.24, 0.24, 0.26, C.coral, 0, 0, 0, { rx: PI / 2, n: 18 }); R.fin();
    this.cmp = this.lote(); this.cmp.caja(0.42, 2.3, 0.5, C.coral, 0, 0, 0, { r: 0.1 }); for (let i = 0; i < 3; i++) this.cmp.caja(0.46, 0.14, 0.54, C.crema, 0, -0.7 + i * 0.7, 0, { r: 0.05 }); this.cmp.fin(); this.sol3 = this.malla(new THREE.SphereGeometry(0.9, 24, 16), this.brillo(0xffd84a), 0, 0, -9, null, false); this.lun = this.malla(new THREE.SphereGeometry(0.7, 24, 16), this.brillo(0xf4f1ea), 0, 0, -9, null, false);
    this.ver3 = letrero(2.9, 0.62, (g, w, h) => { cartelFondo(g, w, h, C.coral, 0.35); letra(g, 'VERTEDERO', w / 2, h * 0.55, h * 0.72, w * 0.88, '#fff'); }); this.scene.add(this.ver3); this.cur = this.malla(new THREE.RingGeometry(0.42, 0.56, 28), this.brillo(0xffffff), 0, 0, 0.12, null, false); this.cur.visible = false;
    this.pon(2.2, -0.9, 0, H * 0.92); this.piso = H * 0.92; this.marco([0, 0.14, 1], [[-W / 2 - 0.7, -0.9, 0.3], [W / 2 + 0.7, -0.9, 0.3], [-W / 2, H + 2.3, -1], [W / 2, H + 2.3, -1]], 32);
  }
  inicio() { this.niv = 0; this.perd = 0; this.reint = 0; this.nivel(); }
  nivel() {
    const N = this.N = NIVEL[this.niv], g = this.g3, el = (cx2, cy, a, b, r, v) => { const c = cos(r), s = sen(r); for (let j = 0; j < ZH; j++) for (let i = 0; i < ZW; i++) { const x = i - cx2, y = j - cy, u = (x * c + y * s) / a, w = (-x * s + y * c) / b; if (u * u + w * w < 1) g[j * ZW + i] = v; } };
    for (let j = 0; j < ZH; j++) for (let i = 0; i < ZW; i++) g[j * ZW + i] = j >= 42 ? AIRE : TIERRA; const [a, b, c, d] = N.lago; for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) if (j - b > 3 - Math.min(i - a, c - i, 3)) g[j * ZW + i] = AIRE; for (const r of N.roca) el(r[0], r[1], r[2] / 2, r[3] / 2, r[4], ROCA);
    for (const [x0, y0, x1, y1] of N.hueco) this.surco(x0, y0, x1, y1, 1.9, true); const [bx, by] = N.boca; for (let j = by - 1; j <= by + 2; j++) for (let i = bx - 1; i <= bx + 1; i++) g[j * ZW + i] = AIRE; for (let j = by - 4; j <= by + 5; j++) for (let i = bx + 2; i < ZW; i++) if (g[j * ZW + i] !== AIRE || i > bx + 1) g[j * ZW + i] = ROCA;
    let n = 0; for (let j = b; j <= d - 1; j++) for (let i = a; i <= c; i++) if (g[j * ZW + i] === AIRE) { g[j * ZW + i] = AGUA; n++; } if (N.comp) { const [i0, j0, i1, j1] = N.comp; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) g[j * ZW + i] = FIN; } this.tot = n; this.gen = 0; this.sale = 0; this.ab = !N.comp; this.hr = 0; this.quie = 0; this.pasoC = 0; this.dia = 0; this.vis.fill(0); this.flu = 0; this.listo = 0;
    this.tur.position.set(zx(bx + 6.6), zy(by - 0.4), 0.2); this.cmp.o.visible = !!N.comp; if (N.comp) this.cmp.o.position.set(zx((N.comp[0] + N.comp[2] + 1) / 2), zy((N.comp[1] + N.comp[3] + 1) / 2), 0.15); this.ver3.visible = !!N.sale; if (N.sale) this.ver3.position.set(zx(N.sale[0] + 0.5), 0.45, 0.3); this.guia = N.t; this.pinta(1);
  }
  surco(x0, y0, x1, y1, r, todo) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5)); let c = 0, ro = false; for (let k = 0; k <= n; k++) { const x = lerp(x0, x1, k / n), y = lerp(y0, y1, k / n); for (let j = Math.max(1, Math.floor(y - r)); j <= Math.min(ZH - 1, y + r); j++) for (let i = Math.max(1, Math.floor(x - r)); i <= Math.min(ZW - 2, x + r); i++) { const d = (i - x) * (i - x) + (j - y) * (j - y), q = j * ZW + i; if (d > r * r) continue; if (this.g3[q] === TIERRA) { this.g3[q] = AIRE; c++; } else if (this.g3[q] === ROCA && !todo && d < 2) ro = true; } } return { c, ro }; }
  // el dedo es la pala
  cava(p, q) { const r = this.surco(p[0], p[1], q[0], q[1], 2.15); if (r.c) { if ((this.son = (this.son || 0) + r.c) > 14) { this.son = 0; this.au.noise(0.07, 0.07, 'lowpass', 520 + azar() * 260); } if (azar() < 0.6) this.fx.puff(zx(q[0]), zy(q[1]), 0.4, 2, 0xc98d55, 1.1); this.sinAv = Math.min(this.sinAv, 12); } if (r.ro && azar() < 0.2) { this.au.spark(); this.fx.sparks(zx(q[0]), zy(q[1]), 0.4, 3); } }
  aCel(x, y) { const h = this.frente(x, y, 0); return h ? [h.x / ZE + ZW / 2 - 0.5, h.y / ZE - 0.5] : null; }
  toca(k, x, y, id, q) { if (k === 'pasa') return; const c = this.aCel(x, y); if (!c) return; if (k === 'baja') { q.c = c; q.cm = this.N.comp && this.px2(x, y, this.cmp.o.position) < 60; if (!q.cm) this.cava(c, c); } else if (k === 'mueve' && q.c && (!q.cm || q.arr)) { this.cava(q.c, c); q.c = c; } else if (k === 'sube' && q.cm && !q.arr) this.mueveComp(); }
  px2(x, y, p) { const s = this.px(p); return Math.hypot(s.x - x, s.y - y); }
  mueveComp() { if (!this.N.comp) return; const [i0, j0, i1, j1] = this.N.comp; this.ab = !this.ab; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = j * ZW + i; if (this.ab && this.g3[q] === FIN) this.g3[q] = AIRE; else if (!this.ab) { if (this.g3[q] === AGUA) this.tot--; this.g3[q] = FIN; } } this.au.gate(); if (this.ab && this.hr < 1) this.nota('Todavía es de día: el sol alcanza y el agua se gasta sin falta.', true); }
  tecla(c, d) { if (!d) return; if (!this.kc) this.kc = [30, 34]; if ((c === 'KeyC' || c === 'Enter') && this.N.comp) this.mueveComp(); }
  ayuda() { if (this.auto || (this.pasoC && this.ab && this.quie < 1.5)) return this.nota('El agua va en camino: esperá un poquito.', true); const P = this.N.camino, k = this.pasoC; if (k < P.length - 1) { this.auto = { k, u: 0 }; this.pasoC = P.length - 1; } else if (this.N.comp && !this.ab) { this.hr = 1; this.mueveComp(); } else this.vuelve(true); }
  vuelve(solo) { if (!solo) { this.reint++; } this.nivel(); this.nota('El lago se llenó otra vez.', true); }
  gotea() {
    const g = this.g3, D = this.dirA, izq = azar() < 0.5; let mov = 0; const [bx, by] = this.N.boca, S = this.N.sale;
    for (let j = 0; j < ZH; j++) for (let k = 0; k < ZW; k++) {
      const i = izq ? k : ZW - 1 - k, q = j * ZW + i; if (g[q] !== AGUA) continue;
      if (i >= bx - 1 && i <= bx + 1 && j >= by - 1 && j <= by + 2 && i >= bx) { g[q] = AIRE; if (this.hr >= 1 || !this.N.comp) { this.gen++; this.flu += 1; } else { this.sale++; this.flu += 0.4; } mov++; continue; }
      if (S && j <= 2 && Math.abs(i - S[0]) < 5) { g[q] = AIRE; this.sale++; mov++; continue; } if (j === 0) { g[q] = AIRE; this.sale++; continue; }
      const b = q - ZW; if (g[b] === AIRE) { g[b] = AGUA; g[q] = AIRE; D[b] = D[q]; mov++; continue; } const s = D[q] || (azar() < 0.5 ? 1 : -1), a1 = b + s, a2 = b - s; if (g[a1] === AIRE && g[q + s] !== ROCA) { g[a1] = AGUA; g[q] = AIRE; D[a1] = s; mov++; continue; } if (g[a2] === AIRE && g[q - s] !== ROCA) { g[a2] = AGUA; g[q] = AIRE; D[a2] = -s; mov++; continue; }
      let p = q; for (let w = 0; w < 5 && g[p + s] === AIRE; w++) { p += s; if (g[p - ZW] === AIRE) break; } if (p !== q) { g[p] = AGUA; g[q] = AIRE; D[p] = s; if (g[p - ZW] === AIRE) mov++; } else D[q] = -s;
    }
    return mov;
  }
  juega(dt) {
    const N = this.N, k = this.teclas; if (this.kc) { const x = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0), y = (k.ArrowUp || k.KeyW ? 1 : 0) - (k.ArrowDown || k.KeyS ? 1 : 0), a = this.kc.slice(); this.kc[0] = clamp(a[0] + x * 24 * dt, 2, ZW - 3); this.kc[1] = clamp(a[1] + y * 24 * dt, 2, 42); this.cur.visible = true; this.cur.position.set(zx(this.kc[0] + 0.5), zy(this.kc[1] + 0.5), 0.14); if (k.Space || k.KeyE) this.cava(a, this.kc); }
    if (this.auto) { const A = this.auto, P = N.camino, a = P[A.k], b = P[A.k + 1], u0 = A.u, L = Math.hypot(b[0] - a[0], b[1] - a[1]); A.u = Math.min(1, A.u + dt * 26 / L); const f = u => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; this.cava(f(u0), f(A.u)); if (A.u >= 1) { A.u = 0; if (++A.k >= P.length - 1) this.auto = null; } }
    this.ac = (this.ac || 0) + dt; let mov = 0, n = 0; while (this.ac > 1 / 60 && n++ < 4) { this.ac -= 1 / 60; mov += this.gotea(); } this.ac = Math.min(this.ac, 0.05); if (n) this.quie = mov ? 0 : this.quie + dt;
    if (N.noche && this.hr < 1) this.hr = Math.min(1, this.hr + dt / (this.facil ? N.noche * 1.5 : N.noche)); const nec = this.tot * (this.facil ? N.meta * 0.85 : N.meta), r = this.gen / nec; let hay = 0; for (let q = 0; q < this.g3.length; q++) if (this.g3[q] === AGUA) hay++; this.calor = this.flu > 2 ? 1 : 0;
    this.med = [{ t: N.noche ? 'Luz para la noche' : 'Luz del pueblo', v: pct(Math.min(1, r)), k: r }, { t: 'Agua que queda', v: pct(clamp(hay / this.tot, 0, 1)), k: hay / this.tot, c: '#4aa3f0' }]; if (N.noche) this.med.push({ t: 'Hora', v: this.hr < 1 ? 'de día' : 'de noche', k: this.hr, c: this.hr < 1 ? 'var(--sun)' : '#8d5bd6' });
    this.bots = [{ t: 'Llenar de nuevo', f: () => this.vuelve() }]; if (N.comp) this.bots.unshift({ t: this.ab ? 'Cerrar compuerta' : 'Abrir compuerta', f: () => this.mueveComp(), pri: this.hr >= 1 && !this.ab });
    this.dice = r >= 1 ? '¡Se hizo la luz!' : N.noche && this.hr < 1 ? (this.ab ? 'Estás gastando agua que hace falta de noche' : 'Prepará el camino con la compuerta cerrada') : N.noche && !this.ab ? '¡Ya es de noche! Abrí la compuerta' : `Tramo ${this.niv + 1} de 3: ${N.n}`;
    if (r >= 1) { if (!this.listo) { this.au.ok(); this.avanza(); const p = this.tur.position; this.fx.sparks(p.x, p.y + 1, 0.8, 24); this.perd += this.sale / this.tot; } this.listo += dt; if (this.listo > 1.6) { if (this.niv < 2) { this.niv++; this.nivel(); this.avanza(); } else this.gana([['El pueblo con luz', 'los tres tramos', true], ['Cuidar el agua', this.perd < 0.2 ? 'casi no se perdió nada' : `se perdió ${pct(Math.min(1, this.perd / 3))}`, this.perd < 0.2 && !this.reint], this.resAyuda()]); } }
    else if (hay + this.gen < nec * 1.0 - 1 && this.gen + hay < nec) { if ((this.sin2 = (this.sin2 || 0) + dt) > 1.4) { this.sin2 = 0; this.reint++; this.falla('Se escapó demasiada agua. Probá con otro camino.'); this.nivel(); } } else this.sin2 = 0;
  }
  pinta(s) { const g = this.g3, v = this.vis, D = this.dat; for (let q = 0; q < g.length; q++) { const a = g[q] === AGUA ? 1 : 0; v[q] += (a - v[q]) * s; const k = q * 4; D[k] = g[q] === TIERRA ? 255 : 0; D[k + 1] = g[q] === ROCA ? 255 : 0; D[k + 2] = v[q] * 255; D[k + 3] = 255; } this.tex.needsUpdate = true; }
  vive(dt) {
    if (!this.N) return; this.pinta(1 - Math.exp(-22 * dt)); this.flu *= Math.exp(-3 * dt); this.wr = damp(this.wr || 0, Math.min(9, this.flu * 0.9), 4, dt); this.rod.o.rotation.z -= this.wr * dt; const u = this.corte.material.uniforms; u.t.value = this.t; if (this.wr > 1 && azar() < dt * 9) { const p = this.tur.position; this.fx.soft.emit(p.x + 1.2, p.y - 0.8, 0.5, 1 + azar(), 0.6, 0.6, 0.7, 0.24, 0.5, 0x9fd8ff, 0.8, 5, 0.5); }
    const no = this.N.noche ? smooth(0.7, 1, this.hr) : 0; this.nv = damp(this.nv || 0, no, 2, dt); u.noche.value = this.nv; this.hemi.intensity = 1.7 - this.nv * 1.1; this.sun.intensity = 3 - this.nv * 2.5; if (this.domo) this.domo.material.color.setRGB(1 - this.nv * 0.86, 1 - this.nv * 0.82, 1 - this.nv * 0.62); const a = this.N.noche ? this.hr : 0.35, sx = -7 + a * 17; this.sol3.position.set(sx, 15.2 - a * a * 4.5, -9); this.sol3.visible = this.nv < 0.6; this.lun.visible = this.nv > 0.4; this.lun.position.set(-1.5, 15.4, -9);
    const r = this.N ? this.gen / (this.tot * this.N.meta) : 0; this.ven.forEach((m, i) => { const on = r > (i + 0.5) / 6 || this.est === 'gana'; m.color.setHex(on ? 0xffd84a : 0x2c4373); }); if (this.N.comp) { const y = zy((this.N.comp[1] + this.N.comp[3] + 1) / 2) + (this.ab ? 1.9 : 0); this.cmp.o.position.y = damp(this.cmp.o.position.y, y, 8, dt); }
  }
}

// ==================== El techo justo ====================
// Paneles de distintas medidas sobre un techo de verdad: el sol recorre el cielo por el norte y las sombras se mueven con él.
const TC = 1.2, LAT = -31.4 * PI / 180, C30 = cos(PI / 6), S30 = 0.5;
const CARAS = [
  { n: 'norte', o: V(-6.9, 5.9, -0.6), u: V(1, 0, 0), v: V(0, -0.4855, 0.8742), c: 7, r: 4 },
  { n: 'este', o: V(5.6 - 2.4 * C30, 3.7, -0.6), u: V(C30, S30, 0), v: V(0, 0, 1), c: 2, r: 4 },
  { n: 'oeste', o: V(5.6, 4.9, -0.6), u: V(C30, -S30, 0), v: V(0, 0, 1), c: 2, r: 4 }
];
for (const f of CARAS) { f.nn = f.u.clone().cross(f.v).negate(); if (f.nn.y < 0) f.nn.negate(); f.q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.u, f.nn, f.v)); }
// hacia dónde está el sol a cada hora, en un día de equinoccio en Salto (x: oeste, z: norte)
export const solEn = h => { const H = (h - 12) * PI / 12; return V(sen(H), cos(LAT) * cos(H), -sen(LAT) * cos(H)); };
const TAPAS = [[2, 2, 0.45, 1.9], [5, 2, 0.62, 2]];   // chimenea y tanque de agua sobre la cara norte: columna, fila, radio, alto
const PIEZAS = [[3, 2], [3, 1], [2, 1], [2, 1], [1, 1]], HORAS = [...Array(23)].map((_, i) => 6.5 + i * 0.5);
export class Techo extends Juego3 {
  punto(f, i, j) { return f.o.clone().addScaledVector(f.u, i * TC).addScaledVector(f.v, j * TC); }
  tapado(p, s) { const q = V(); for (let t = 0.35; t < 15; t += 0.3) { q.copy(p).addScaledVector(s, t); if (q.y > 11) return false; if (q.x > -7.3 && q.x < 1.9 && Math.abs(q.z + 0.6) < 4.6 && q.y < 5.85 - Math.abs(q.z + 0.6) * 0.555) return true; if (q.z > -0.9 && q.z < 4.5 && Math.abs(q.x - 5.6) < 2.2 && q.y < 4.85 - Math.abs(q.x - 5.6) * 0.577) return true; for (const o of this.oc) if (o.r2 ? Math.hypot(q.x - o.x, q.y - o.y, q.z - o.z) < o.r2 : Math.hypot(q.x - o.x, q.z - o.z) < o.r && q.y < o.y) return true; } return false; }
  arma() {
    const F = this.fijo; F.cil(18, 18.6, 1.2, 0x86c95a, 1.5, -0.6, 1, { n: 60, m: 'mate', sz: 0.62 }); F.cil(18.6, 18, 1.2, 0x9a6b3c, 1.5, -1.7, 1, { n: 60, m: 'mate', sz: 0.62 }); F.caja(2.2, 0.08, 6, 0xe6cf9b, -2.6, 0.03, 7, { r: 0.03 });
    // casa principal y ala
    F.caja(9.2, 3.6, 8.2, C.crema, -2.7, 1.8, -0.6, { r: 0.12 }); F.caja(4.2, 3.7, 5, 0xfbe3c0, 5.6, 1.85, 1.8, { r: 0.12 }); const teja = 0xd9694a, te2 = 0xc85a3e, pris = (w, h, L) => { const q = new THREE.Shape(); q.moveTo(-w, 0); q.lineTo(0, h); q.lineTo(w, 0); q.closePath(); return new THREE.ExtrudeGeometry(q, { depth: L, bevelEnabled: false }); };
    F.add(pris(4.45, 2.47, 9.6), teja, -7.5, 3.36, -0.6, { ry: PI / 2 }); F.add(pris(2.36, 1.36, 5.3), te2, 5.6, 3.48, -0.75); F.caps(0.16, 9.3, 0xb84c33, -2.7, 5.86, -0.6, { rz: PI / 2 }); F.caps(0.14, 5, 0xb84c33, 5.6, 4.86, 1.9, { rx: PI / 2 });
    F.caja(1.2, 2.2, 0.16, C.tealD, -2.6, 1.1, 3.54, { r: 0.06 }); for (const x of [-5.6, 0.3]) { F.caja(1.6, 1.3, 0.14, C.blanco, x, 1.9, 3.54, { r: 0.06 }); F.caja(1.3, 1, 0.1, 0x8fd8ff, x, 1.9, 3.6, { r: 0.03 }); } F.caja(1.8, 1.4, 0.14, C.blanco, 5.6, 1.8, 4.34, { r: 0.06 }); F.caja(1.5, 1.1, 0.1, 0x8fd8ff, 5.6, 1.8, 4.4, { r: 0.03 });
    this.oc = []; TAPAS.forEach(([i, j, r, h], k) => { const p = this.punto(CARAS[0], i + 0.5, j + 0.5); this.oc.push({ x: p.x, z: p.z, r, y: p.y + h }); if (k) { F.cil(0.62, 0.62, h - 0.5, 0x4aa3d8, p.x, p.y + (h - 0.5) / 2 + 0.35, p.z, { n: 24 }); F.cil(0.68, 0.68, 0.18, 0x2f7fb5, p.x, p.y + h - 0.12, p.z, { n: 24 }); F.cil(0.5, 0.5, 0.8, C.gris, p.x, p.y, p.z, { n: 12 }); } else { F.caja(0.78, h + 0.6, 0.78, 0xb5573b, p.x, p.y + h / 2 - 0.3, p.z, { r: 0.06 }); F.caja(0.98, 0.24, 0.98, C.crema, p.x, p.y + h, p.z, { r: 0.08 }); } });
    // el árbol grande del este y el jardín
    F.cil(0.35, 0.5, 5, C.maderaD, -10.6, 2.5, 3.6, { n: 12 }); for (const [x, y, z, r] of [[-10.6, 6.6, 3.6, 2.1], [-9.3, 5.6, 4.2, 1.4], [-11.6, 5.7, 3, 1.5], [-10.4, 7.8, 3.2, 1.4]]) { F.esf(r, r > 2 ? 0x3fa648 : 0x55b953, x, y, z, { n: 16, m: 'mate' }); this.oc.push({ x, y, z, r2: r }); } this.arbol(F, 10.6, 0, -1, 1.4, 1); this.arbol(F, 10.9, 0, 2.4, 1); this.arbol(F, -11.5, 0, -4, 1.5, 1);
    for (let i = 0; i < 12; i++) if (i < 4 || i > 5) { F.caja(0.14, 0.9, 0.14, C.blanco, -8 + i * 1.5, 0.45, 9.2 - Math.pow((i - 5.5) / 7, 2) * 2, { r: 0.04 }); } for (const [x, y, z, k] of [[-18, 8, -18, 1.1], [4, 11, -24, 1.3], [20, 7, -16, 1]]) F.nube(x, y, z, k);
    // casilleros del techo
    this.cel = []; const g = new THREE.PlaneGeometry(TC - 0.1, TC - 0.1).rotateX(-PI / 2); CARAS.forEach((f, k) => { for (let j = 0; j < f.r; j++) for (let i = 0; i < f.c; i++) { const p = this.punto(f, i + 0.5, j + 0.5).addScaledVector(f.nn, 0.09), no = !k && TAPAS.some(t => t[0] === i && t[1] === j), m = this.brillo(0xffffff, { transparent: true, opacity: 0.2, depthWrite: false }), q = this.malla(g, m, p.x, p.y, p.z, null, false); q.quaternion.copy(f.q); q.visible = !no; const luz = HORAS.map(h => { const s = solEn(h), e = s.y; if (e < 0.05 || no) return 0; const c = Math.max(0, f.nn.dot(s)); let l = 0; for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) if (c > 0.02 && !this.tapado(p.clone().addScaledVector(f.u, a).addScaledVector(f.v, b), s)) l += 0.25; return l * c * Math.pow(e, 0.35); }); this.cel.push({ f, k, i, j, p, no, m, q, luz, tot: luz.reduce((a, b) => a + b, 0) }); } });
    const mx = Math.max(...this.cel.map(c => c.tot)); this.cel.forEach(c => { c.r = c.tot / mx; });
    // paneles
    this.P = PIEZAS.map(([w, h], k) => { const G = new THREE.Group(), I = new Lote(G); this.scene.add(G); const W = w * TC - 0.1, H = h * TC - 0.1; I.caja(W, 0.12, H, C.gris, 0, 0.16, 0, { r: 0.05 }); for (let i = 0; i < w * 2; i++) for (let j = 0; j < h * 2; j++) I.caja(TC / 2 - 0.07, 0.04, TC / 2 - 0.07, (i + j) % 2 ? 0x1c3f86 : 0x23509e, (i + 0.5 - w) * TC / 2 * 0.985, 0.225, (j + 0.5 - h) * TC / 2 * 0.985, { r: 0.018, sg: 1 }); I.fin(); const br = this.brillo(0xffd84a, { transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), b = this.malla(new THREE.PlaneGeometry(W, H).rotateX(-PI / 2), br, 0, 0.27, 0, G, false); void b; return { G, w0: w, h0: h, w, h, br, k, home: V(), rot: 0, s: null, gi: 0 }; }); this.band = this.lote(); this.band.caja(18, 0.3, 3.6, C.madera, 0, 0, 0, { r: 0.12 }); this.band.fin();
  }
  acomoda(an) {
    this.P.forEach((p, k) => an ? p.home.set(14.4 + [0, 0, -1.15, 1.45, -0.6][k], 0.1, [-3.4, -0.6, 1.3, 1.3, 3.2][k]) : p.home.set([-9.2, -4.9, -1.2, 2, 4.9][k] + 0.6, 0.1, k ? 11.2 : 11.4)); this.band.o.position.set(an ? 14.4 : -1.7, -0.06, an ? -0.2 : 11.2); this.band.o.scale.set(an ? 0.31 : 1, 1, an ? 2.7 : 1);
    if (an) { this.pon(8.6, 7, -0.5); this.marco([0, 1, 1], [[-12.4, 0, 3], [17, 0, 5], [-8, 0, 9.4], [9, 0, 9.4], [17, 0, -5], [-7.5, 8.1, -0.6], [-10.6, 8.8, 3.2]]); } else { this.pon(8.4, 8.2, -0.5); this.marco([0, 1.02, 1], [[-9.4, 0, 5], [9.4, 0, 5], [-10.4, 0, 12.8], [9.2, 0, 12.8], [-7.5, 8.3, -0.6], [2, 7.9, -0.6], [8, 5, -0.6]], 34, [0, 1.6, 1]); }
  }
  inicio() { for (const p of this.P) { p.s = null; p.rot = 0; p.w = p.w0; p.h = p.h0; p.lleva = null; } this.hh = 10; this.corre = 0; this.int = 0; this.sel = null; this.calorT = false; this.peor = null; this.guia = 'Poné los cinco paneles en el techo. Mové la hora y mirá qué lugares quedan a la sombra.'; if (!this.mejor) this.mejor = this.busca(); }
  de(f, i, j) { return this.cel.find(c => c.k === f && c.i === i && c.j === j); }
  celdas(p, s) { const L = []; for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) { const c = this.de(s.k, s.i + i, s.j + j); if (!c || c.no) return null; L.push(c); } return L; }
  rindeP(L) { let t = 0; for (let h = 0; h < HORAS.length; h++) { let a = 0, m = 9; for (const c of L) { a += c.luz[h]; m = Math.min(m, c.luz[h]); } t += a * 0.25 + m * L.length * 0.75; } return t; }
  busca() { const R = rng(5), op = this.P.map(p => { const O = []; for (const [w, h] of p.w0 === p.h0 ? [[p.w0, p.h0]] : [[p.w0, p.h0], [p.h0, p.w0]]) CARAS.forEach((f, k) => { for (let j = 0; j + h <= f.r; j++) for (let i = 0; i + w <= f.c; i++) { const L = this.celdas({ w, h }, { k, i, j }); if (L) O.push({ k, i, j, w, h, L, v: this.rindeP(L) }); } }); return O.sort((a, b) => b.v - a.v); }); let bv = 0, bs = null; const cho = (a, b) => a.L.some(c => b.L.includes(c)); for (let n = 0; n < 60; n++) { const ord = [0, 1, 2, 3, 4].sort(() => R() - 0.5), S = []; for (const k of ord) { const Q = op[k].filter(o => !S.some(s => s && cho(s, o))); S[k] = Q[Math.min(Q.length - 1, Math.floor(R() * R() * 4))]; } if (S.includes(undefined)) continue; let sig = true; while (sig) { sig = false; for (let k = 0; k < 5; k++) for (const o of op[k]) { if (o.v <= S[k].v + 1e-6) break; if (!S.some((s, i) => i !== k && cho(s, o))) { S[k] = o; sig = true; break; } } } const v = S.reduce((a, o) => a + o.v, 0); if (v > bv) { bv = v; bs = S; } } return { v: bv, S: bs }; }
  total() { return this.P.reduce((a, p) => a + (p.s ? this.rindeP(this.celdas(p, p.s)) : 0), 0) / this.mejor.v; }
  cabe(p, s) { const L = this.celdas(p, s); return L && !this.P.some(q => q !== p && q.s && this.celdas(q, q.s).some(c => L.includes(c))) ? L : null; }
  // dónde caería la pieza con el dedo ahí
  donde(p, x, y) { const r = this.rayo(x, y); let b = null, bd = 1e9; CARAS.forEach((f, k) => { const h = r.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(f.nn, f.o), V()); if (!h || r.direction.dot(f.nn) > 0) return; const d = h.distanceTo(r.origin); h.sub(f.o); const u = h.dot(f.u) / TC, v = h.dot(f.v) / TC; if (u < -0.4 || v < -0.4 || u > f.c + 0.4 || v > f.r + 0.4) return; if (d < bd) { bd = d; b = { k, i: clamp(Math.round(u - p.w / 2), 0, f.c - p.w), j: clamp(Math.round(v - p.h / 2), 0, f.r - p.h) }; } }); return b; }
  toca(k, x, y, id, q) {
    if (this.corre) return; if (k === 'baja') { const c = this.cerca(this.P.map(p => ({ p: p.G.position, m: p })), x, y, Math.max(60, innerHeight * 0.1)); if (c) { q.m = this.sel = c.m; this.au.click(); } else if (this.sel) this.suelta1(this.sel, this.donde(this.sel, x, y)); return; }
    if (k === 'mueve' && q.m && q.arr) { q.m.s = null; q.m.lleva = this.donde(q.m, x, y) || { h: this.piso3(x, y, 2) }; } if (k === 'sube' && q.m && q.arr) { const l = q.m.lleva; q.m.lleva = null; this.suelta1(q.m, l && l.k != null ? l : null); }
  }
  suelta1(p, s) { if (s && this.cabe(p, s)) { p.s = s; this.au.gate(); if (!p.ya) { p.ya = true; this.avanza(); } this.sel = null; this.peor = null; } else if (s) { this.au.bad(); this.nota('Ahí no entra: probá girarlo o correrlo.', true); } }
  gira(p = this.sel || this.ult) { if (!p || this.corre || p.w0 === p.h0) return; p.s = null; p.rot ^= 1; [p.w, p.h] = [p.h, p.w]; this.sel = p; this.au.click(); }
  tecla(c, d) {
    if (!d || this.corre) return; if (c === 'KeyR') { if (!this.sel) this.sel = this.P.find(p => !p.s); return this.gira(); } const mov = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[c]; const K = this.kc = this.kc || { k: 0, i: 2, j: 0 };
    if (mov) { if (!this.sel) this.sel = this.P.find(p => !p.s) || null; let { k, i, j } = K; i += mov[0]; j = clamp(j + mov[1], 0, 3); const w = this.sel ? this.sel.w : 1, h = this.sel ? this.sel.h : 1; if (i < 0) { if (k) { k--; i = CARAS[k].c - w; } else i = 0; } if (i + w > CARAS[k].c) { if (k < 2) { k++; i = 0; } else i = CARAS[k].c - w; } K.k = k; K.i = Math.max(0, i); K.j = clamp(j, 0, CARAS[k].r - h); if (this.sel) { this.sel.s = null; this.sel.lleva = { ...K }; } this.au.click(); return; }
    if (c === 'Space' || c === 'Enter' || c === 'KeyE') { if (this.sel && this.sel.lleva) { const p = this.sel, l = p.lleva; this.suelta1(p, l); if (p.s) p.lleva = null; } else if (this.P.every(p => p.s)) this.arranca(); else { this.sel = this.P.find(p => !p.s); this.sel.lleva = { ...K, i: Math.min(K.i, CARAS[K.k].c - this.sel.w), j: Math.min(K.j, CARAS[K.k].r - this.sel.h) }; } }
  }
  ayuda() { if (this.corre) return; const S = this.mejor.S, k = this.P.findIndex((p, i) => { const s = p.s, b = S[i]; return !s || s.k !== b.k || s.i !== b.i || s.j !== b.j || p.w !== b.w; }); if (k < 0) return this.arranca(); const p = this.P[k], b = S[k]; for (const q of this.P) if (q !== p && q.s && this.celdas(q, q.s).some(c => b.L.includes(c))) q.s = null; p.w = b.w; p.h = b.h; p.rot = p.w === p.w0 ? 0 : 1; p.s = { k: b.k, i: b.i, j: b.j }; p.lleva = null; this.sel = null; this.nota('Capi puso uno en un lugar con sol casi todo el día.', true); }
  arranca() { if (!this.P.every(p => p.s)) return; this.corre = 1; this.hh = 6; this.ac = 0; this.int++; this.sel = null; this.au.power(); }
  juega(dt) {
    const n = this.P.filter(p => p.s).length, meta = this.facil ? 0.86 : 0.93; this.calor = this.corre; const luzH = h => { const i = clamp((h - 6.5) / 0.5, 0, 22), a = Math.floor(i), b = Math.min(22, a + 1), u = i - a; return c => lerp(c.luz[a], c.luz[b], u); };
    if (this.corre) { this.hh += dt * 2.1; const f = luzH(this.hh); for (const p of this.P) { const L = this.celdas(p, p.s), v = L.map(f), m = Math.min(...v), a = v.reduce((x, y) => x + y, 0); p.gi = (a * 0.25 + m * L.length * 0.75) / L.length; this.ac += p.gi * L.length * dt * 2.1 / 0.5 / this.mejor.v; } if (this.hh >= 18) this.cierra(meta); }
    this.med = [{ t: 'Energía del día', v: this.corre ? pct(Math.min(1, this.ac)) : this.ult2 ? 'antes ' + pct(this.ult2) : '—', k: this.corre ? this.ac : this.ult2 || 0, m: meta, c: (this.corre ? this.ac : this.ult2 || 0) >= meta ? 'var(--leaf)' : 'var(--sun)' }]; if (!this.corre) this.med.push({ t: 'Hora', v: Math.floor(this.hh) + ' h', k: this.hh, reg: [7, 17, 0.25], f: v => { this.hh = v; } });
    this.bots = this.corre ? [] : [{ t: 'Girar panel', f: () => this.gira(), off: !(this.sel || this.ult) }, { t: '¡Que salga el sol!', f: () => this.arranca(), pri: true, off: n < 5 }]; if (this.sel) this.ult = this.sel;
    this.dice = this.corre ? `Son las ${Math.floor(this.hh)}` : n < 5 ? `Paneles puestos: ${n} de 5` : 'Listo: que salga el sol';
  }
  cierra(meta) { this.corre = 0; const r = this.total(); this.ult2 = Math.min(1, r); if (r >= meta) return this.gana([['Los cinco paneles', 'puestos en el techo', true], ['Sol casi todo el día', `rindió ${pct(Math.min(1, r))} de lo posible`, r >= 0.975], ['A la primera', this.int === 1 && !this.manos ? 'sin ayuda y sin repetir' : this.manos ? 'con una mano de Capi' : `en ${this.int} intentos`, this.int === 1 && !this.manos]]); this.hh = 10; this.calorT = true; this.peor = this.P.slice().sort((a, b) => this.rindeP(this.celdas(a, a.s)) / (a.w * a.h) - this.rindeP(this.celdas(b, b.s)) / (b.w * b.h))[0]; this.falla(`Rindió ${pct(r)}. Fijate en el panel marcado: pasa muchas horas a la sombra.`); this.guia = 'Los lugares verdes tienen más horas de sol. Cambiá de lugar el panel marcado y probá otra vez.'; }
  vive(dt) {
    if (this.hh == null) return; if (this.est === 'tarjeta') this.hh = 12 + 4.5 * sen(this.t * 0.4); this.hv = damp(this.hv ?? this.hh, this.hh, this.corre ? 30 : 8, dt); const s = solEn(this.hv), e = Math.max(0.09, s.y); this.solD.set(s.x, e, Math.max(0.05, s.z)).normalize(); this.sun.intensity = 0.7 + 2.7 * smooth(0, 0.45, s.y); this.sun.color.setRGB(1, lerp(0.72, 0.95, smooth(0.05, 0.6, s.y)), lerp(0.42, 0.85, smooth(0.05, 0.6, s.y)));
    const act = this.est === 'juega' && !this.corre; for (const p of this.P) {
      const l = p.lleva, f = l && l.k != null ? l : p.s, ok = !l || l.k == null || this.cabe(p, l); if (f) { const F = CARAS[f.k], t = this.punto(F, f.i + p.w / 2, f.j + p.h / 2).addScaledVector(F.nn, l ? 0.7 : 0.02); p.G.position.lerp(t, 1 - Math.exp(-18 * dt)); _q.copy(F.q); } else { p.G.position.lerp(l && l.h ? l.h : p.home, 1 - Math.exp(-14 * dt)); _q.identity(); } if (p.rot) _q.multiply(_q2.setFromAxisAngle(UP, PI / 2)); p.G.quaternion.slerp(_q, 1 - Math.exp(-14 * dt));
      const mal = l && l.k != null && !ok, pe = this.peor === p, sl = this.sel === p && act; p.br.color.setHex(mal || pe ? C.coral : sl ? C.cel : 0xffd84a); p.br.opacity = damp(p.br.opacity, mal ? 0.7 : this.corre ? clamp(p.gi * 0.62, 0, 0.7) : pe ? 0.35 + 0.25 * sen(this.t * 5) : sl ? 0.28 + 0.12 * sen(this.t * 6) : 0, 12, dt);
    }
    for (const c of this.cel) { const o = this.calorT && act; c.m.color.setHex(o ? (c.r > 0.86 ? 0x57e389 : c.r > 0.7 ? 0xffd84a : 0xff6b4a) : 0xffffff); c.m.opacity = damp(c.m.opacity, !act ? 0 : o ? 0.5 : 0.24, 8, dt); }
  }
}
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
