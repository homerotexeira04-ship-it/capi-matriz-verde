// El norte de la maqueta: el lago de Salto Grande de la represa a Belén, con el Parque del Lago, Villa Constitución, el río
// Arapey y sus termas, Belén y, del lado argentino, la costa de Federación con la vieja ciudad bajo el agua.
// Las distancias están comprimidas (Belén queda a unos 90 km de la ciudad de Salto).
// Datos verificados: Belén se fundó el 14 de marzo de 1801 (Ley 17.289) y tuvo que correrse por el embalse, igual que
// Constitución (reconocida como pueblo en 1852) y Federación; el pozo de Arapey se perforó buscando petróleo (1941, son las
// termas más viejas del país, ~39 °C); Federación queda bajo el agua en un 70 % y asoma cuando el lago baja de 35 a 30 m.
import * as THREE from 'three';
import { rng, lerp, smooth, distPoly, noise2 } from './util.js';
import { ARAPEY, ISLAS, PUEBLO, MESAS, terrainH, coastD, westD, eastBank, westBank } from './terrain.js';
import { C, Batch } from './world.js';
import { sign } from './sectors.js';

const ASPH = 0x4b5058, GRAVEL = 0xb5a27f, MAD = 0x8a623c, MADO = 0x6a4a2c, HORM = 0xbdb5a8;
export const AGUA = 5, CUB = 6.0;   // cota del lago y altura de los muelles
const TRI_X = new THREE.CylinderGeometry(1, 1, 1, 3).rotateX(-Math.PI / 2).rotateY(Math.PI / 2);
const TRI_Z = new THREE.CylinderGeometry(1, 1, 1, 3).rotateX(-Math.PI / 2);
const gable = (b, x, y0, z, len, h, wid, color, alongZ) => { const sy = h / 1.5; if (alongZ) b.add(TRI_Z, color, x, y0 + 0.5 * sy, z, wid / 1.732, sy, len); else b.add(TRI_X, color, x, y0 + 0.5 * sy, z, len, sy, wid / 1.732); };

// Muelles de la lancha solar: [nombre, x de la punta, z, x donde toca tierra]. La lancha amarra en la punta.
export const MUELLES = [
  { k: 'lago', name: 'Parque del Lago', x: -86, z: -178, tx: -63 },
  { k: 'consti', name: 'Villa Constitución', x: -96, z: -222, tx: -77 },
  { k: 'isla', name: 'Isla del medio del lago', x: -120, z: -344, tx: -127, isla: true },
  { k: 'belen', name: 'Belén', x: -106, z: -376, tx: -86 },
  { k: 'fede', name: 'Costa de Federación (Argentina)', x: -181, z: -318, tx: -197, ar: true }
];
// Reglas para medir el nivel del lago (misión de la gran bajante)
export const REGLAS = [{ k: 'r1', x: -103, z: -216.5, name: 'Constitución' }, { k: 'r2', x: -113, z: -339.5, name: 'la isla' }, { k: 'r3', x: -114, z: -370.5, name: 'Belén' }];
export const PUENTE_ARAPEY = { x: -6, z0: -281, z1: -318, top: z => 6.35 + 3.1 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, (z + 318) / 37))), 0.8) };
export const FLOTAN = [-182, -147, 7.6, 6];   // paneles flotantes: centro y medio lado (una idea, no existe)
export const TERMAS_AR = [150, -252];
// Recuerdos de la vieja Federación: aparecen cuando baja el lago
export const RECUERDOS = [
  { k: 'baldosas', x: -186, z: -300.5 }, { k: 'escalon', x: -172, z: -281 }, { k: 'aljibe', x: -159.5, z: -297 }, { k: 'troncos', x: -154, z: -279 }
];

export function buildNorte(w) {
  const b = w.nBatch = new Batch(), R = rng(271828), t0 = w.trees.length, gy = (x, z) => w.groundAt(x, z);
  const libre = [];   // rectángulos sin árboles
  const no = (x0, x1, z0, z1) => libre.push([x0, x1, z0, z1]);

  // ---------- La ruta 3 sigue al norte, con su puente sobre el Arapey ----------
  const ruta1 = [[-13, -101.4], [-12, -112], [-13, -130], [-18, -152], [-22, -174], [-18, -200], [-14, -224], [-9, -250], [-6, -268], [-6, -282]];
  w.road(ruta1, 3.4, ASPH); w.road([[-6, -317], [-7, -328], [-13, -344], [-22, -361], [-26, -382], [-24, -398], [-21, -409.5]], 3.4, ASPH);
  { const P = PUENTE_ARAPEY, n = 14, dz = (P.z1 - P.z0) / n;
    for (let i = 0; i < n; i++) { const a = P.z0 + i * dz, c = a + dz, ya = P.top(a), yc = P.top(c), L = Math.hypot(dz, yc - ya), rx = Math.atan2(yc - ya, -dz) ;
      b.box(P.x, (ya + yc) / 2 - 0.28, (a + c) / 2, 4.8, 0.55, L + 0.06, HORM, 0, -Math.atan2(yc - ya, dz)); b.box(P.x, (ya + yc) / 2 + 0.02, (a + c) / 2, 3.5, 0.06, L + 0.06, ASPH, 0, -Math.atan2(yc - ya, dz));
      for (const s of [-1, 1]) { b.box(P.x + s * 2.25, (ya + yc) / 2 + 0.85, (a + c) / 2, 0.12, 0.12, L + 0.06, 0xe8e3d8, 0, -Math.atan2(yc - ya, dz)); b.boxB(P.x + s * 2.25, ya - 0.1, a, 0.16, 1.0, 0.16, 0xe8e3d8); } }
    for (const z of [-289, -299.5, -310]) { b.boxB(P.x, 0.6, z, 2.8, P.top(z) - 1.1, 1.0, 0xa39d92); w.addSolid(P.x - 1.4, P.x + 1.4, z - 0.5, z + 0.5, P.top(z) - 0.6); }
    w.addPlatform(P.x - 2.3, P.x + 2.3, P.z1, P.z0, (x, z) => P.top(z) + 0.05);
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const a = P.z0 + i * dz; w.addSolid(P.x + s * 2.25 - 0.12, P.x + s * 2.25 + 0.12, a + dz, a, Math.max(P.top(a), P.top(a + dz)) + 0.9); }
    sign(w, 'RÍO ARAPEY', -11, gy(-11, -276), -276, 0, 5, 1.0, { bg: '#1d6fb8', border: '#ffffff' });
    sign(w, 'RUTA 3 · A BELÉN', -8.2, gy(-8.2, -118), -118, 0, 5.8, 1.0, { bg: '#2e7d32', border: '#ffffff' });
    no(-14, 2, -322, -272);
  }

  // ---------- Muelles ----------
  const muelle = m => {
    const { x, z, tx } = m, x0 = Math.min(x, tx), x1 = Math.max(x, tx), L = x1 - x0, s = Math.sign(tx - x);
    b.boxB((x0 + x1) / 2, CUB - 0.2, z, L, 0.2, 2.6, MAD); for (let q = x0 + 0.5; q < x1; q += 1.1) b.boxB(q, CUB, z, 0.05, 0.015, 2.6, MADO);
    b.boxB(x + s * 1.6, CUB - 0.2, z, 3.2, 0.2, 5.4, MAD);
    for (let q = x0 + 0.4; q < x1; q += 3.4) for (const o of [-1.15, 1.15]) { const h = terrainH(q, z + o); if (h < CUB - 0.3) b.cyl(q, h - 0.6, z + o, 0.14, 0.16, CUB - h + 1.3, MADO, 6); }
    for (let q = x0 + 0.4; q < x1 - 3; q += 3.4) b.boxB(q + 1.7, CUB + 0.62, z + 1.15, 3.4, 0.07, 0.07, 0xd8d0bf);
    w.addPlatform(x0, x1, z - 1.3, z + 1.3, CUB); w.addPlatform(Math.min(x, x + s * 3.2), Math.max(x, x + s * 3.2), z - 2.7, z + 2.7, CUB);
    w.addSolid(x0, x1, z + 1.08, z + 1.22, CUB + 0.7);
    // rampa a tierra si hace falta
    const g = gy(tx + s * 0.8, z); if (Math.abs(g - CUB) > 0.12) { const a = Math.min(tx, tx + s * 3), c = Math.max(tx, tx + s * 3), gg = gy(tx + s * 3, z); w.addPlatform(a, c, z - 1.3, z + 1.3, X => lerp(CUB, gg + 0.02, Math.abs(X - tx) / 3)); b.box(tx + s * 1.5, (CUB + gg) / 2 - 0.08, z, Math.hypot(3, CUB - gg), 0.16, 2.6, MAD, 0, 0, Math.atan2(gg - CUB, 3) * s); }
    // farol y defensas
    b.cyl(x + s * 0.4, CUB, z - 2.3, 0.07, 0.08, 2.6, 0x3d4650, 6); b.boxB(x + s * 0.4, CUB + 2.6, z - 2.3, 0.4, 0.34, 0.4, 0xfff1b8); w.addCircle(x + s * 0.4, z - 2.3, 0.15);
    for (const o of [-2.2, 0, 2.2]) b.cyl(x - s * 0.1, CUB - 0.75, z + o, 0.24, 0.24, 0.5, 0x23262b, 8);
    no(x0 - 2, x1 + 3, z - 4, z + 4);
    w.addInter('bote:' + m.k, x + s * 1.4, z, { console: false, y: CUB, h: 3.4, r: 4.6 });
  };
  MUELLES.forEach(muelle);

  // reglas de nivel: una tabla graduada clavada en el fondo, como las que se usan en puertos y embalses
  for (const r of REGLAS) { const h = terrainH(r.x, r.z); b.boxB(r.x, h - 0.4, r.z, 0.72, 8.6 - h, 0.14, 0xffffff); for (let k = 0, y = h + 0.4; y < 7.8; y += 0.5, k++) for (const s of [-1, 1]) b.boxB(r.x + (k % 2 ? -0.12 : 0), y, r.z + s * 0.08, k % 2 ? 0.44 : 0.68, 0.17, 0.03, k % 4 ? 0xd62828 : 0x1d3f7a); b.cyl(r.x, h - 0.6, r.z, 0.13, 0.15, 9.2 - h, MADO, 6); w.addCircle(r.x, r.z, 0.4); }

  // ---------- Casas de pueblo ----------
  const COL = [0xf3ecdc, 0xf2d9b0, 0xe9bba6, 0xcfe3ea, 0xf5e9a8, 0xd9e4c4, 0xf0c9a0], TEJ = [0xb5533c, 0xa9462f, 0x8f9aa3, 0xc06a42];
  let nc = 0;
  const casa = (x, z, W = 6.4, D = 5, cara = 1, o = {}) => {   // cara: hacia dónde da la puerta (1 sur, -1 norte, 2 este, -2 oeste)
    const y = gy(x, z), h = o.h || 2.9, c = o.c || COL[nc % COL.length], rc = o.rc || TEJ[(nc * 3 + 1) % TEJ.length]; nc++;
    const ew = Math.abs(cara) === 2, sg = Math.sign(cara); let lo = y; for (const [a, d] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) lo = Math.min(lo, gy(x + a * W / 2, z + d * D / 2));
    b.boxB(x, lo - 0.3, z, W + 0.3, y - lo + 0.55, D + 0.3, 0xa89c88); b.boxB(x, y, z, W, h, D, c);
    if (o.plano) { b.boxB(x, y + h, z, W + 0.25, 0.3, D + 0.25, 0xe8e0cf); } else gable(b, x, y + h, z, (ew ? D : W) + 0.7, 1.35, (ew ? W : D) + 0.9, rc, ew);
    const F = (u, v, ww, hh, col, t = 0.08) => { if (ew) b.boxB(x + sg * (W / 2 + t / 2), y + v, z + u, t, hh, ww, col); else b.boxB(x + u, y + v, z + sg * (D / 2 + t / 2), ww, hh, t, col); };
    const L = ew ? D : W; F(0, 0.05, 1.05, 2.05, 0x5b4636); F(0, 2.12, 1.35, 0.12, 0xf5f1e8);
    for (const s of [-1, 1]) { F(s * L * 0.31, 0.95, 1.15, 1.15, 0xf5f1e8, 0.06); F(s * L * 0.31, 1.03, 0.95, 0.98, 0x2d4a5e, 0.09); }
    if (o.solar) for (const s of [-1, 1]) b.box(ew ? x - 0.9 : x + s * 1.3, y + h + 0.92, ew ? z + s * 1.2 : z + 1.05, ew ? 1.7 : 2.1, 0.07, ew ? 2.1 : 1.7, 0x1d3f7a, 0, ew ? 0 : 0.5, ew ? 0.5 : 0);
    w.addSolid(x - W / 2, x + W / 2, z - D / 2, z + D / 2); w.addOcc(x - W / 2, x + W / 2, z - D / 2, z + D / 2, y + h + 1.4); no(x - W / 2 - 2, x + W / 2 + 2, z - D / 2 - 2, z + D / 2 + 2);
    return y;
  };
  const banco = (x, z, ew) => { const y = gy(x, z); b.boxB(x, y + 0.38, z, ew ? 0.5 : 1.8, 0.1, ew ? 1.8 : 0.5, MAD); for (const s of [-0.7, 0.7]) b.boxB(x + (ew ? 0 : s), y, z + (ew ? s : 0), 0.1, 0.4, 0.1, 0x3d4650); w.addSolid(x - (ew ? 0.25 : 0.9), x + (ew ? 0.25 : 0.9), z - (ew ? 0.9 : 0.25), z + (ew ? 0.9 : 0.25), y + 0.5); };
  const capilla = (x, z, cara) => {
    const y = gy(x, z); b.boxB(x, y - 0.3, z, 8.4, 0.5, 11.4, 0xa89c88); b.boxB(x, y, z, 6, 4.2, 9, 0xf5f1e8); gable(b, x, y + 4.2, z, 9.5, 2.2, 6.9, 0xb5533c, true);
    const f = z + cara * 4.5; b.boxB(x, y, f + cara * 1.0, 2.6, 7.4, 2.2, 0xf5f1e8); b.add(new THREE.ConeGeometry(1.95, 2.2, 4).rotateY(Math.PI / 4), 0xb5533c, x, y + 8.5, f + cara * 1.0); b.boxB(x, y + 9.6, f + cara * 1.0, 0.12, 1.2, 0.12, 0x5b4636); b.boxB(x, y + 10.25, f + cara * 1.0, 0.6, 0.12, 0.12, 0x5b4636);
    b.boxB(x, y, f + cara * 2.12, 1.3, 2.5, 0.08, 0x5b4636); b.boxB(x, y + 4.9, f + cara * 2.12, 0.9, 1.3, 0.08, 0x3a2f28); b.sph(x, y + 5.4, f + cara * 2.0, 0.34, 0xc9a24a);
    for (const s of [-1, 1]) for (const o of [-2.6, 0, 2.6]) b.boxB(x + s * 3.02, y + 1.4, z + o, 0.08, 1.7, 0.75, 0x2d4a5e);
    w.addSolid(x - 3, x + 3, z - 4.5, z + 4.5); w.addSolid(x - 1.3, x + 1.3, f + cara * 1.0 - 1.1, f + cara * 1.0 + 1.1); w.addOcc(x - 3, x + 3, z - 5.6, z + 5.6, y + 8); no(x - 5, x + 5, z - 8, z + 8);
  };
  const plaza = (x0, x1, z0, z1) => {   // césped con senderos en cruz, faroles, bancos y mástil
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y = gy(cx, cz); b.boxB(cx, y - 0.4, cz, x1 - x0, 0.5, z1 - z0, 0xd8d0bf); const W = (x1 - x0) / 2 - 1.6, D = (z1 - z0) / 2 - 1.6;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.boxB(cx + sx * (W / 2 + 0.9), y + 0.08, cz + sz * (D / 2 + 0.9), W - 0.4, 0.06, D - 0.4, 0x7cc06a);
    b.cyl(cx, y + 0.1, cz, 1.3, 1.5, 0.35, 0xe8e0cf, 10); b.cyl(cx, y + 0.45, cz, 0.06, 0.08, 6.6, 0xd8dde3, 6); w.addCircle(cx, cz, 1.4);
    w.addPlatform(x0, x1, z0, z1, y + 0.1); for (const [sx, sz] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) w.lamp(cx + sx * 1.6, cz + sz * (D + 0.2), 0, y + 0.1); banco(cx - W * 0.55, cz, false); banco(cx + W * 0.55, cz, false);
    no(x0, x1, z0, z1); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) planta.push([sx * sz > 0 ? 'jaca' : 'ceibo', cx + sx * W * 0.72, cz + sz * D * 0.72, 0.85]);
    return [cx, y, cz];
  };
  const planta = [];

  // ---------- Parque del Lago ----------
  { w.road([[-20.5, -166], [-32, -166.5], [-46, -167]], 2.6, ASPH);
    const y = gy(-46, -174), [cx, cz] = [-46, -161.5];
    // Centro de Interpretación: vidriado hacia el lago, con techo de quincha moderna y paneles
    b.boxB(cx, y - 0.2, cz, 15, 0.35, 9, 0xb7ae9b); b.boxB(cx, y, cz, 12, 3.4, 6, 0xe9e2d0); b.box(cx, y + 3.75, cz + 0.4, 14.4, 0.32, 9, 0x8a6a46, 0, 0.09); for (let k = -2; k <= 2; k++) b.box(cx + k * 2.5, y + 4.02, cz - 0.6, 2.2, 0.07, 3.6, 0x1d3f7a, 0, 0.09);
    for (let k = -5; k <= 5; k++) b.boxB(cx + k * 1.08, y + 0.2, cz + 3.03, 0.94, 2.8, 0.08, 0x3d6f86); for (const s of [-1, 1]) for (const o of [-1, 1]) b.boxB(cx + s * 6.6, y, cz + 0.4 + o * 4, 0.24, 3.6, 0.24, MADO);
    w.addSolid(cx - 6, cx + 6, cz - 3, cz + 3.1); w.addOcc(cx - 7, cx + 7, cz - 4, cz + 4.6, y + 4.6); no(cx - 9, cx + 9, cz - 7, cz + 8);
    // cargador solar de la lancha: un techito con paneles al pie del muelle
    const px = -58, pz = -173, py = gy(px, pz); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.boxB(px + sx * 2.2, py, pz + sz * 1.4, 0.16, 2.6 - sz * 0.35, 0.16, 0xd8dde3);
    b.box(px, py + 2.72, pz, 5.4, 0.1, 3.8, 0x1d3f7a, 0, 0.24); for (let k = -2; k <= 2; k++) b.box(px + k * 1.05, py + 2.79, pz, 0.05, 0.03, 3.8, 0xbfc7cf, 0, 0.24); b.boxB(px + 1.4, py, pz - 0.6, 0.6, 1.5, 0.4, 0x2ed3c6); b.boxB(px + 1.4, py + 1.0, pz - 0.38, 0.4, 0.3, 0.04, 0xeafff8);
    w.addSolid(px + 1.1, px + 1.7, pz - 0.8, pz - 0.4, py + 1.5); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) w.addCircle(px + sx * 2.2, pz + sz * 1.4, 0.14); no(px - 4, px + 4, pz - 4, pz + 4);
    // kayaks en su estante, mesas y parrilleros
    for (let k = 0; k < 4; k++) { const kx = -62, kz = -186 + k * 1.1, ky = gy(kx, kz); b.add(new THREE.CapsuleGeometry(0.3, 2.6, 3, 7).rotateZ(Math.PI / 2), [0xe5484d, 0xffc93c, 0x2ed3c6, 0xff8f1f][k], kx, ky + 0.55, kz, 1, 0.7, 1); for (const s of [-1, 1]) b.boxB(kx + s, ky, kz, 0.1, 0.45, 0.9, MADO); } w.addSolid(-64, -60, -186.6, -182.2, gy(-62, -184) + 0.9);
    for (const [mx, mz] of [[-38, -174], [-44, -180], [-36, -182], [-52, -184]]) { const q = gy(mx, mz); b.boxB(mx, q + 0.72, mz, 2.2, 0.1, 0.95, MAD); for (const s of [-1, 1]) { b.boxB(mx, q + 0.4, mz + s * 0.95, 2.2, 0.08, 0.38, MAD); b.boxB(mx + s * 0.8, q, mz, 0.12, 0.72, 1.9, MADO); } w.addSolid(mx - 1.1, mx + 1.1, mz - 1.1, mz + 1.1, q + 0.8); no(mx - 2, mx + 2, mz - 2, mz + 2); }
    for (const [mx, mz] of [[-33, -177], [-48, -187]]) { const q = gy(mx, mz); b.boxB(mx, q, mz, 1.6, 0.9, 1.0, 0xa8553a); b.boxB(mx, q + 0.9, mz - 0.35, 1.6, 1.2, 0.3, 0xa8553a); b.boxB(mx, q + 0.92, mz + 0.12, 1.3, 0.05, 0.6, 0x3a3a3a); w.addSolid(mx - 0.8, mx + 0.8, mz - 0.5, mz + 0.5, q + 2); no(mx - 2, mx + 2, mz - 2, mz + 2); }
    sign(w, 'PARQUE DEL LAGO', -34, gy(-34, -170.4), -170.4, 0, 6.4, 1.1, { bg: '#0b4f7a', border: '#9be7ff' });
    for (const [lx, lz] of [[-30, -163.4], [-54, -168.8], [-61.5, -181.4]]) w.lamp(lx, lz, 0);
    w.addInter('no:lago', -52, -166.4, { console: false, h: 2.8, r: 2.2 }); b.boxB(-52, gy(-52, -166.4), -167.0, 0.14, 1.2, 0.14, 0x4a4f57); b.box(-52, gy(-52, -166.4) + 1.35, -167.0, 1.5, 0.9, 0.08, 0x0b4f7a, 0, -0.5); w.addCircle(-52, -167, 0.3);
    w.addCircle(-59.6, -177, 0.5); w.addInter('npc:noelia', -58.6, -177.6, { console: false, h: 3.6 });
    planta.push(['ceibo', -41, -187, 1], ['ombu', -31, -186, 0.8], ['palm', -56, -164, 0.95], ['palm', -37, -165, 0.9], ['native', -67, -167, 1]);
  }

  // ---------- Villa Constitución ----------
  { w.road([[-14.5, -222], [-30, -222], [-52, -222], [-72, -222]], 2.8, ASPH); w.road([[-42, -210], [-42, -222], [-42, -250]], 2.6, ASPH);
    const [px, py, pz] = plaza(-62, -45.4, -240, -225.2); capilla(-53.5, -248.6, 1); void py; void px; void pz;
    casa(-34, -215.6, 6.6, 5, -1); casa(-25.6, -215.8, 6.2, 5.2, -1, { solar: 1 }); casa(-51, -215.4, 7, 5, -1, { plano: 1, c: 0xf2d9b0, h: 3.3 }); casa(-60, -215.6, 6.2, 5, -1, { solar: 1 });
    casa(-35, -228.6, 5.4, 6, -2); casa(-35, -237, 5.4, 6, -2, { solar: 1 }); casa(-35, -245.6, 5.4, 6, -2); casa(-26, -229, 6, 5.4, 1); casa(-25, -240, 6, 5.4, 2);
    sign(w, 'VILLA CONSTITUCIÓN', -23.4, gy(-23.4, -224.8), -224.8, 0, 6.6, 1.1, { bg: '#8a3a2a', border: '#ffd23f' });
    // el parque a orillas del lago: hamacas, tobogán y una torre de madera
    const J = (x, z) => gy(x, z); { const x = -71, z = -234, y = J(x, z); for (const s of [-1, 1]) { b.box(x + s * 1.9, y + 1.25, z - 0.5, 0.12, 2.7, 0.12, 0xe5484d, 0, -0.36); b.box(x + s * 1.9, y + 1.25, z + 0.5, 0.12, 2.7, 0.12, 0xe5484d, 0, 0.36); } b.boxB(x, y + 2.45, z, 4, 0.12, 0.12, 0xe5484d); for (const s of [-0.9, 0.9]) { for (const o of [-0.25, 0.25]) b.boxB(x + s + o, y + 0.62, z, 0.03, 1.85, 0.03, 0x9aa0a6); b.boxB(x + s, y + 0.55, z, 0.62, 0.07, 0.3, 0x23262b); } w.addSolid(x - 2, x + 2, z - 0.9, z + 0.9, y + 2.4); no(x - 3, x + 3, z - 3, z + 3); }
    { const x = -70, z = -242, y = J(x, z); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.boxB(x + sx, y, z + sz, 0.2, 3.4, 0.2, MADO); b.boxB(x, y + 1.6, z, 2.3, 0.14, 2.3, MAD); b.add(new THREE.ConeGeometry(2.0, 1.2, 4).rotateY(Math.PI / 4), 0x2ed3c6, x, y + 4.0, z); b.box(x + 2.4, y + 0.85, z, 3.2, 0.08, 0.8, 0xffc93c, 0, 0, -0.5); for (const s of [-0.42, 0.42]) b.box(x + 2.4, y + 0.98, z + s, 3.2, 0.2, 0.06, 0xffc93c, 0, 0, -0.5); w.addSolid(x - 1.15, x + 1.15, z - 1.15, z + 1.15, y + 3.4); w.addSolid(x + 1.1, x + 3.6, z - 0.5, z + 0.5, y + 1.5); no(x - 3, x + 5, z - 3, z + 3); }
    banco(-74, -228, true); banco(-74, -246, true); for (const [lx, lz] of [[-68, -223.8], [-44, -212], [-30, -223.8], [-66, -238]]) w.lamp(lx, lz, 0);
    // Tito pesca desde el muelle
    w.addCircle(-93.4, -220.6, 0.5); w.addInter('npc:tito', -92.2, -221.6, { console: false, y: CUB, h: 3.6 }); b.boxB(-92.4, CUB, -219.8, 0.5, 0.4, 0.5, 0x3d8fd6); b.boxB(-94.4, CUB, -219.7, 0.4, 0.35, 0.4, 0xffffff);
    // naranjal al este
    for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) planta.push(['naranjo', 4 + i * 3.5 + (R() - 0.5) * 0.4, -246 + k * 3.5 + (R() - 0.5) * 0.4, 0.8 + R() * 0.25]); no(1, 25, -249, -225);
    planta.push(['euca', -20, -209, 1], ['palm', -76, -232, 0.9], ['ceibo', -66, -251, 1]);
  }

  // ---------- Termas del Arapey ----------
  { const [x, z] = TERMAS_AR, y = gy(x, z); w.road([[-8.6, -254], [14, -257], [50, -258], [90, -254], [120, -250], [134, -249]], 2.8, ASPH);
    let hi = -1e9, lo = 1e9; for (let i = -14; i <= 14; i += 2) for (let k = -11; k <= 11; k += 2) { const h = terrainH(x + i, z + k); hi = Math.max(hi, h); lo = Math.min(lo, h); } const ty = hi + 0.1;
    b.boxB(x, lo - 0.6, z, 29, ty - lo + 0.6, 23, 0xeadfc6); w.addPlatform(x - 14.5, x + 14.5, z - 11.5, z + 11.5, ty); no(x - 17, x + 17, z - 14, z + 14); w.addPlatform(x - 17.5, x - 14.5, z - 2, z + 6, X => lerp(gy0(x - 17.5, z + 2), ty, (X - x + 17.5) / 3)); { const g = gy0(x - 17.5, z + 2); b.box(x - 16, (g + ty) / 2 - 0.1, z + 2, Math.hypot(3, ty - g), 0.2, 8, 0xeadfc6, 0, 0, Math.atan2(ty - g, 3)); }
    w.pilN = [];
    const pile = (cx, cz, W, D) => { b.boxB(cx, ty, cz - D / 2 - 0.25, W + 1, 0.42, 0.5, 0xe3e7ea); b.boxB(cx, ty, cz + D / 2 + 0.25, W + 1, 0.42, 0.5, 0xe3e7ea); for (const s of [-1, 1]) b.boxB(cx + s * (W / 2 + 0.25), ty, cz, 0.5, 0.42, D, 0xe3e7ea); b.boxB(cx, ty, cz, W, 0.3, D, 0x35c9d2); w.addPlatform(cx - W / 2 - 0.5, cx + W / 2 + 0.5, cz - D / 2 - 0.5, cz + D / 2 + 0.5, ty + 0.32); w.pilN.push([cx, ty + 0.4, cz, W, D]); };
    pile(x - 5, z + 4.4, 13, 7.4); pile(x + 7.6, z + 4.6, 6.4, 6.4); pile(x + 4, z - 4.6, 9, 5);
    // sombrillas de paja y reposeras
    for (const [sx, sz] of [[-10, -2.2], [-6, -3.4], [-1.8, -2.4], [12, -1]]) { b.cyl(x + sx, ty, z + sz, 0.07, 0.08, 2.5, MADO, 6); b.add(new THREE.ConeGeometry(1.7, 0.8, 9), 0xc9a24a, x + sx, ty + 2.6, z + sz); b.boxB(x + sx + 1.1, ty + 0.3, z + sz + 0.4, 0.75, 0.1, 1.9, 0xffffff); w.addCircle(x + sx, z + sz, 0.14); }
    // surgencia: el caño por donde sale el agua sola, y su boca de pozo
    b.cyl(x + 11.4, ty, z - 6.6, 0.75, 0.9, 0.9, 0xa39d92, 10); b.cyl(x + 11.4, ty + 0.9, z - 6.6, 0.22, 0.22, 1.4, 0x8a5a3a, 8); w.addCircle(x + 11.4, z - 6.6, 1.0); w.surgeN = [x + 11.4, ty + 2.3, z - 6.6];
    w.addInter('no:pozo', x + 9.2, z - 7.6, { console: false, y: ty, h: 3, r: 2.2 });
    // vestuarios y cabañas
    casa(x - 9, z - 8.4, 8, 3.8, 1, { plano: 1, c: 0xf5f1e8 }); for (const [cx, cz, s] of [[x - 12, z - 20, 0], [x - 2, z - 21, 1], [x + 8, z - 20, 0], [x + 20.5, z - 12, 1]]) casa(cx, cz, 5.6, 5, 1, { solar: s, c: 0xd9b98a, rc: 0x7a5a3c });
    sign(w, 'TERMAS DEL ARAPEY', x - 19.6, gy(x - 19.6, z - 3.6), z - 3.6, Math.PI / 2, 6.4, 1.1, { bg: '#0e8c96', border: '#eaffff' });
    w.addCircle(x - 13.4, z - 5.2, 0.5); w.addInter('npc:zulma', x - 13.4, z - 3.8, { console: false, y: ty, h: 3.6 }); w.zulma = [x - 13.4, ty, z - 5.2];
    for (const [lx, lz] of [[-14, 10.8], [0, 10.8], [14, 10.8], [-4, -10.8]]) w.lamp(x + lx, z + lz, 0, ty);
    planta.push(['palm', x + 17.5, z + 9, 1], ['palm', x + 17.5, z + 2, 0.95], ['palm', x - 18, z + 11, 1], ['euca', x + 22, z - 21, 1], ['euca', x + 25, z - 18, 1.05], ['jaca', x + 19, z - 5, 0.95]);
  }

  // ---------- Belén ----------
  { w.road([[-25.6, -378], [-40, -378], [-60, -378], [-80, -378]], 2.8, ASPH); w.road([[-54, -354], [-54, -378], [-54, -401]], 2.6, ASPH);
    plaza(-74.6, -57.2, -396, -381.2); capilla(-66, -368, 1);
    // escuela rural: blanca, con techo a cuatro aguas, mástil y patio
    { const x = -42, z = -386.6, y = gy(x, z); b.boxB(x, y - 0.3, z, 12.6, 0.45, 6.8, 0xa89c88); b.boxB(x, y, z, 12, 3.3, 6, 0xf5f1e8); b.add(new THREE.CylinderGeometry(0.35, 1, 1, 4).rotateY(Math.PI / 4), 0x3f7fb0, x, y + 4.1, z, 9.0, 1.6, 4.9); for (const o of [-4.3, -2.2, 2.2, 4.3]) b.boxB(x + o, y + 1.0, z + 3.02, 1.3, 1.4, 0.08, 0x2d4a5e); b.boxB(x, y, z + 3.02, 1.2, 2.2, 0.08, 0x3f7fb0); w.addSolid(x - 6, x + 6, z - 3, z + 3); w.addOcc(x - 6, x + 6, z - 3, z + 3, y + 4.8); no(x - 8, x + 8, z - 5, z + 6); b.cyl(x + 7.6, y, z + 4, 0.05, 0.07, 5.5, 0xd8dde3, 6); w.addCircle(x + 7.6, z + 4, 0.12); }
    casa(-46, -371.4, 6.2, 5.2, 1); casa(-37.4, -371.2, 6.2, 5, 1, { solar: 1 }); casa(-46.6, -361, 5.4, 6, -2); casa(-61.6, -358.6, 5.6, 6, 2, { solar: 1 }); casa(-46.8, -397.4, 5.4, 5.6, -2); casa(-37, -362, 6, 5.4, 1); casa(-33.6, -397, 5.6, 5.2, 1, { solar: 1 });
    // costanera: paseo con baranda, bancos y faroles frente al lago
    const cx = z => Math.max(eastBank(z) + 7.5, -84); for (let z = -399; z < -355; z += 2) { const X = cx(z), y = Math.max(gy(X, z), 5.7); b.boxB(X, y - 0.5, z, 3.2, 0.6, 2.06, 0xd8c8a8); if (Math.abs(z + 376) > 3) { b.boxB(X - 1.5, y + 0.1, z, 0.12, 0.85, 0.12, 0x3d4650); b.boxB(X - 1.5, y + 0.9, z, 0.07, 0.07, 2.06, 0x3d4650); } } no(-88, -79, -401, -353);
    for (const z of [-392, -384, -368, -360]) { banco(cx(z) + 0.7, z, true); w.lamp(cx(z + 3) + 1.1, z + 3, -Math.PI / 2); }
    // chalana en la costa y canoas del club náutico
    { const x = -79.6, z = -356, y = gy(x, z); b.boxB(x, y + 0.1, z, 1.5, 0.5, 4, 0x3a7d5a); b.boxB(x, y + 0.45, z, 1.2, 0.2, 3.6, 0x8a623c); w.addSolid(x - 0.8, x + 0.8, z - 2, z + 2, y + 0.8); }
    sign(w, 'BELÉN · DESDE 1801', -33.8, gy(-33.8, -380.6), -380.6, 0, 6, 1.1, { bg: '#7a4a1d', border: '#ffe0a0' });
    w.addCircle(-59.6, -379.9, 0.5); w.addInter('npc:ramon', -59.2, -380, { console: false, h: 3.6 }); w.addInter('no:belen', -65.9, -386.4, { console: false, h: 3, r: 2 });
    for (const [lx, lz] of [[-32, -376], [-46, -376.2], [-56, -366], [-56, -398]]) w.lamp(lx, lz, 0);
    planta.push(['ombu', -30, -354, 0.9], ['ceibo', -76, -401, 1], ['euca', -60, -404.5, 1], ['euca', -55, -405.5, 0.95], ['euca', -50, -404.8, 1.05]);
  }

  // ---------- Costa de Federación (Argentina) ----------
  { w.road([[-213, -268], [-212, -290], [-212, -318], [-214, -344]], 2.6, ASPH);
    casa(-221, -284, 6, 5.4, 2, { h: 3 }); casa(-221, -294, 6, 5.4, 2, { solar: 1 }); casa(-221, -304, 6, 5.4, 2); casa(-221, -326, 6, 5.4, 2); casa(-204, -330, 5, 5.4, -2);
    sign(w, 'FEDERACIÓN · ARGENTINA', -207.6, gy(-207.6, -311.6), -311.6, Math.PI / 2, 6.6, 1.1, { bg: '#4a8fc8', border: '#ffffff' });
    { const x = -205, z = -300, y = gy(x, z); b.boxB(x, y + 0.02, z, 4.5, 0.25, 9, MAD); w.addPlatform(x - 2.25, x + 2.25, z - 4.5, z + 4.5, y + 0.27); for (let k = -4; k <= 4; k += 2) b.boxB(x + 2.1, y + 0.27, z + k, 0.12, 1, 0.12, MADO); b.boxB(x + 2.1, y + 1.2, z, 0.1, 0.1, 8.2, MADO); w.addSolid(x + 2.0, x + 2.2, z - 4.2, z + 4.2, y + 1.3); no(x - 5, x + 5, z - 7, z + 7); }
    w.addCircle(-204.4, -303, 0.5); w.addInter('npc:nilda', -205.6, -301.8, { console: false, h: 3.8 }); w.addInter('no:fede', -203.9, -298, { console: false, h: 3, r: 1.8 });
    for (const lz of [-288, -308, -322]) w.lamp(-214.4, lz, Math.PI / 2); planta.push(['palm', -208, -290, 1], ['ceibo', -207, -284, 1], ['jaca', -209, -322, 0.9]);
  }

  // ---------- La vieja Federación, bajo el agua ----------
  { const [px, pz, a, d] = PUEBLO, y = 3.35, X0 = px - a + 2, X1 = px + a - 2, Z0 = pz - d + 1.5, Z1 = pz + d - 1.5, CAL = 0x8f8674, VER = 0xb9b2a2, CIM = 0x9a958a;
    const cal = [px - 11, px + 3, px + 15], cz = [pz - 6, pz + 8];
    for (const x of cal) b.boxB(x, y - 0.35, (Z0 + Z1) / 2, 3.2, 0.44, Z1 - Z0, CAL); for (const z of cz) b.boxB((X0 + X1) / 2, y - 0.35, z, X1 - X0, 0.43, 3.2, CAL);
    for (const x of cal) for (const s of [-1, 1]) b.boxB(x + s * 2.1, y - 0.3, (Z0 + Z1) / 2, 0.9, 0.5, Z1 - Z0, VER); for (const z of cz) for (const s of [-1, 1]) b.boxB((X0 + X1) / 2, y - 0.3, z + s * 2.1, X1 - X0, 0.5, 0.9, VER);
    const cim = (x, z, W, D) => { for (const [ox, oz, aa, cc] of [[0, -D / 2, W, 0.34], [0, D / 2, W, 0.34], [-W / 2, 0, 0.34, D], [W / 2, 0, 0.34, D], [W * 0.1, 0, 0.26, D * 0.96], [W * 0.3, D * 0.1, W * 0.4, 0.26]]) { const h = 0.32 + R() * 0.55; b.boxB(x + ox, y - 0.3, z + oz, aa, 0.3 + h, cc, CIM); } b.boxB(x, y - 0.3, z, W, 0.34, D, (Math.round(x + z) % 2) ? 0xa8644a : 0xa79d8a); };
    for (const [ex, ez, W, D] of [[-18.5, -12, 6, 5.4], [-4, -12.6, 8, 5], [9, -12.4, 6, 5], [20.6, -12, 4.6, 6], [-18.6, 1, 6, 6.6], [-4, 1, 7.4, 7], [20.6, 1, 4.8, 7], [-18.4, 14, 6, 5], [-4, 14.4, 7, 4.4], [9, 14, 6, 5]]) cim(px + ex, pz + ez, W, D);
    // la plaza: baldosas, bancos rotos y la base de la fuente
    b.boxB(px + 9, y - 0.3, pz + 1, 7, 0.38, 8, 0xc9bfa8); b.cyl(px + 9, y, pz + 1, 1.5, 1.7, 0.5, CIM, 12); b.cyl(px + 9, y + 0.4, pz + 1, 0.35, 0.45, 0.8, CIM, 8);
    // troncos de los paraísos de la vereda y dos postes de luz torcidos, que asoman del agua todo el año
    for (const [ex, ez, h] of [[-13.6, -13, 1.4], [-13.7, 3, 0.9], [-13.4, 13, 1.2], [5.7, -13, 1.0], [5.6, 14, 1.5], [17.6, 3.5, 1.1], [12.4, -2.4, 0.8], [16, -10.2, 1.3], [16.6, 12.4, 0.7]]) { b.cyl(px + ex, y - 0.4, pz + ez, 0.24, 0.36, h + 0.4, 0x5a4a3a, 7); }
    for (const [ex, ez, r] of [[-8.6, -9, 0.1], [12.8, 10.6, -0.13]]) { b.box(px + ex, y + 1.6, pz + ez, 0.16, 4.4, 0.16, 0x6b7076, 0, r, r); b.box(px + ex, y + 3.6, pz + ez, 1.1, 0.1, 0.1, 0x6b7076, 0, r, r); w.addCircle(px + ex, pz + ez, 0.25); }
    b.cyl(RECUERDOS[2].x, y - 0.3, RECUERDOS[2].z, 0.95, 1.05, 1.15, 0xa8553a, 12); b.cyl(RECUERDOS[2].x, y + 0.84, RECUERDOS[2].z, 0.7, 0.7, 0.03, 0x1d2a33, 12);   // el aljibe
    for (let k = 0; k < 3; k++) b.boxB(RECUERDOS[1].x, y - 0.2 + k * 0.2, RECUERDOS[1].z - 0.4 - k * 0.42, 2.2 - k * 0.1, 0.22, 0.46, 0xd8d0bf);   // los tres escalones
    for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) if ((i * 7 + k * 3) % 9) b.boxB(RECUERDOS[0].x - 1 + i * 0.5, y + 0.05, RECUERDOS[0].z - 1 + k * 0.5, 0.47, 0.06, 0.47, (i + k) % 2 ? 0xe8e0cf : 0x8a3a2a);   // baldosas de un patio
    for (const [ex, ez] of [[0, 0], [1.4, 0.8], [-1.2, 1.2]]) b.cyl(RECUERDOS[3].x + ex, y - 0.3, RECUERDOS[3].z + ez, 0.3, 0.42, 0.85, 0x5a4a3a, 7);
    for (const r of RECUERDOS) w.addInter('fed:' + r.k, r.x, r.z + (r.k === 'escalon' ? 1.2 : r.k === 'aljibe' ? 1.7 : 0), { console: false, y: y + 0.1, h: 2.4, r: 2.4 });
  }

  // ---------- Pasarela y observatorio de aves sobre el Arapey ----------
  { const x = 62, z = -279, z1 = -287; w.road([[46, -258], [54, -266], [61, -274]], 2.0, GRAVEL); const y = 6.7, g = gy(x, z + 1.5);
    b.boxB(x, y - 0.2, (z + z1) / 2, 2.4, 0.2, z - z1, MAD); w.addPlatform(x - 1.2, x + 1.2, z1, z, y); w.addPlatform(x - 1.2, x + 1.2, z, z + 3, (X, q) => lerp(y, gy0(x, z + 3), (q - z) / 3)); b.box(x, (y + g) / 2 - 0.1, z + 1.5, 2.4, 0.18, Math.hypot(3, y - g), MAD, 0, Math.atan2(y - g, 3));
    b.boxB(x, y - 0.2, z1 - 2, 6, 0.2, 5, MAD); w.addPlatform(x - 3, x + 3, z1 - 4.5, z1 + 0.5, y); for (const [sx, sz] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { const qx = x + sx * 2.8, qz = z1 + 0.3 - sz * 4.6, h = terrainH(qx, qz); b.cyl(qx, h - 0.5, qz, 0.13, 0.15, y - h + 3.4, MADO, 6); } b.box(x, y + 2.95, z1 - 2, 7, 0.16, 5.8, 0xb39a5a, 0, 0.08);
    for (const s of [-1, 1]) { b.boxB(x + s * 2.9, y + 0.95, z1 - 2, 0.1, 0.1, 4.8, MADO); w.addSolid(x + s * 2.95 - 0.08, x + s * 2.95 + 0.08, z1 - 4.5, z1 + 0.4, y + 1); } b.boxB(x, y + 0.95, z1 - 4.4, 5.8, 0.1, 0.1, MADO); w.addSolid(x - 3, x + 3, z1 - 4.55, z1 - 4.4, y + 1);
    sign(w, 'MIRADOR DE AVES', 56.4, gy(56.4, -272), -272, 0.5, 5, 0.9, { bg: '#2f5a3a', border: '#d8f0b0' }); w.addInter('no:aves', x, z1 - 3, { console: false, y, h: 2.8, r: 2.6 }); no(x - 7, x + 5, z1 - 6, z + 8); }

  // ---------- Montes ----------
  const evita = (x, z) => libre.some(r => x > r[0] - 1 && x < r[1] + 1 && z > r[2] - 1 && z < r[3] + 1) || w.nearRoad(x, z, 3.6) || REGLAS.some(r => Math.hypot(r.x - x, r.z - z) < 3);
  const pon = (type, x, z, s) => { if (x < -227 || x > 287 || z < -408 || terrainH(x, z) < 5.55 || evita(x, z)) return; w.tree(type, x, z, s); };
  // monte de galería del Arapey, tupido en las dos orillas
  for (let i = 0; i < ARAPEY.length - 1; i++) { const [ax, az] = ARAPEY[i], [cx, cz] = ARAPEY[i + 1], L = Math.hypot(cx - ax, cz - az), nx = -(cz - az) / L, nz = (cx - ax) / L;
    for (let t = 0; t < L; t += 3.0) for (const s of [-1, 1]) { if (R() < 0.15) continue; const off = 15 + R() * 13, x = ax + (cx - ax) * t / L + nx * off * s, z = az + (cz - az) * t / L + nz * off * s, r = R(); pon(r < 0.5 ? 'native' : r < 0.72 ? 'ceibo' : r < 0.8 ? 'palm' : 'bush', x, z, 0.8 + R() * 0.55); } }
  // orillas del lago
  for (let z = -406; z < -152; z += 3.4) { for (const [X, s] of [[eastBank(z), 1], [westBank(z), -1]]) { if (R() < 0.42) continue; const x = X + s * (6.5 + R() * 9), r = R(); pon(r < 0.4 ? 'ceibo' : r < 0.75 ? 'native' : 'bush', x, z + (R() - 0.5) * 3, 0.75 + R() * 0.5); } }
  // islas
  ISLAS.forEach(([ix, iz, r], k) => { for (let i = 0; i < r * 1.5; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * (r - 2), q = R(); pon(q < 0.45 ? 'native' : q < 0.7 ? 'ceibo' : 'bush', ix + Math.cos(a) * d, iz + Math.sin(a) * d, 0.7 + R() * 0.45); } void k; });
  // campo abierto: talas, ombúes, montecitos de eucalipto
  for (let i = 0; i < 210; i++) { const x = lerp(-70, 286, R()), z = lerp(-406, -152, R()); if (coastD(x, z) < 16 || distPoly(x, z, ARAPEY) < 28 || MESAS.some(([mx, mz, r]) => Math.hypot(x - mx, z - mz) < r + 7)) continue; const q = R(); pon(q < 0.12 ? 'ombu' : q < 0.5 ? 'native' : q < 0.62 ? 'ceibo' : q < 0.74 ? 'euca' : 'bush', x, z, 0.8 + R() * 0.45); }
  for (const [x0, z0, n] of [[34, -200, 14], [70, -340, 16], [20, -372, 12]]) for (let i = 0; i < n; i++) pon('euca', x0 + i * 2.7, z0 + (R() - 0.5), 0.85 + R() * 0.25);
  for (const [t, x, z, s] of planta) if (terrainH(x, z) > 5.4) w.tree(t, x, z, s);
  // cortinas de monte al fondo de Belén y de Federación: los pueblos quedan contra el borde de la maqueta y se veía el vacío atrás
  const cortina = (n, f) => { for (let i = 0; i < n; i++) for (const q of [0, 1, 2]) { const [x, z] = f(i, q), a = noise2(i * 3.7 + q * 9, n), c = noise2(i * 5.1, q * 7 + n); if (terrainH(x, z) < 5.55 || w.nearRoad(x, z, q === 2 ? 1.6 : 2.4)) continue; w.tree(q === 0 ? 'euca' : q === 1 ? (a > 0.55 ? 'ceibo' : 'native') : 'bush', x + (a - 0.5) * 1.6, z + (c - 0.5) * 1.6, (q === 0 ? 0.95 : 0.8) + c * 0.4); } };
  cortina(26, (i, q) => [-84 + i * 3.6 + q * 1.3, -407.4 + q * 3.1]); cortina(24, (i, q) => [-228 + q * 3.1, -338 + i * 3.6 + q * 1.3]);
  w.treesNew = (w.treesNew || []).concat(w.trees.splice(t0));
  // piedras de basalto al pie de los cerros chatos del norte
  for (const [mx, mz, r] of MESAS) { if (mz > -160) continue; for (let i = 0, n = Math.round(r * 2); i < n; i++) { const an = R() * 6.283, d = r + 1 + R() * 6, x = mx + Math.cos(an) * d, z = mz + Math.sin(an) * d, s = 0.5 + R() * 1.4, sy = 0.65 + R() * 0.5, g0 = terrainH(x, z); if (g0 < 5.5) continue; b.add(new THREE.DodecahedronGeometry(s, 0), [0x5c4a3e, 0x6b5444, 0x4f4038, 0x76604d][i % 4], x, g0 + s * 0.3, z, 1, sy, 1, R(), R() * 6, R()); w.circles.push({ x, z, r: s * 0.82, y: g0, h: s * (0.3 + sy) + 0.3 }); } }
  void westD; void smooth;
  function gy0(x, z) { return w.terrainAt(x, z); }
}
