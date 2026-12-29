// Bodega Harriague y ruta del citrus.
// Recreación de una bodega salteña de fines del siglo XIX, inspirada en la de Pascual Harriague en La Caballada:
// nave de ladrillo con portón en arco, cubas de roble, viñedo de tannat en espaldera y, como agregado didáctico
// de hoy, una pila de orujo y un biodigestor (los restos de la vendimia y de la poda también son biomasa).
// En el packing de citrus se suma la cámara de frío con paneles solares en el techo.
import * as THREE from 'three';
import { rng, noise2 } from './util.js';
import { C, textTex } from './world.js';
import { sign } from './sectors.js';

export const BODEGA = { x: -17.5, z: 239 };
export const FRIO = { x: 41.6, z: 116.2 };
const TRI_Z = new THREE.CylinderGeometry(1, 1, 1, 3).rotateX(-Math.PI / 2);   // techo a dos aguas, cumbrera a lo largo de z

export function buildBodega(w) {
  const R = rng(1874), b = w.batch, { x: bx, z: bz } = BODEGA;
  w.noTrees.push([-68, -3, 220, 266]);
  // patio de tierra apisonada
  const gy = w.groundAt(bx, bz);
  b.boxB(bx + 5, gy - 0.25, bz + 2, 22, 0.3, 32, 0xb59a72);
  // nave de ladrillo (9 x 22), con zócalo de piedra y techo de chapa a dos aguas
  const W = 9, L = 22, H = 6.0, x0 = bx - W / 2, x1 = bx + W / 2, z0 = bz - L / 2, z1 = bz + L / 2;
  b.boxB(bx, gy, bz, W + 0.3, 0.8, L + 0.3, 0x8f877a);
  for (let i = 0; i < 6; i++) b.boxB(bx, gy + 0.8 + i * (H - 0.8) / 6, bz, W, (H - 0.8) / 6 + 0.02, L, [0xa4553a, 0x9b4e35, 0xab5c40][i % 3]);
  b.boxB(bx, gy + H, bz, W + 0.4, 0.3, L + 0.4, 0xe8dcc4);                       // cornisa revocada
  const sy = 2.2 / 1.5; b.add(TRI_Z, 0x7d3427, bx, gy + H + 0.3 + 0.5 * sy, bz, (W + 1.2) / 1.732, sy, L + 1.0);
  // fachada este (hacia el camino): portón en arco, dos ventanas en arco, pilastras y el nombre
  const fx = x1 + 0.06;
  b.boxB(fx, gy, bz, 0.12, 3.4, 3.0, 0x3a2414);                                  // portón de madera
  b.add(new THREE.CylinderGeometry(1.5, 1.5, 0.12, 14, 1, false, 0, Math.PI), 0x3a2414, fx, gy + 3.4, bz, 1, 1, 1, 0, 0, Math.PI / 2);
  b.add(new THREE.TorusGeometry(1.62, 0.16, 5, 14, Math.PI), 0xe8dcc4, fx + 0.04, gy + 3.4, bz, 1, 1, 1, 0, Math.PI / 2, 0);
  for (const dz of [-6.5, 6.5]) {
    b.boxB(fx, gy + 1.4, bz + dz, 0.1, 1.8, 1.4, 0x2c3e50);
    b.add(new THREE.CylinderGeometry(0.7, 0.7, 0.1, 10, 1, false, 0, Math.PI), 0x2c3e50, fx, gy + 3.2, bz + dz, 1, 1, 1, 0, 0, Math.PI / 2);
    b.add(new THREE.TorusGeometry(0.8, 0.1, 4, 10, Math.PI), 0xe8dcc4, fx + 0.04, gy + 3.2, bz + dz, 1, 1, 1, 0, Math.PI / 2, 0);
  }
  for (const dz of [-L / 2, -3.4, 3.4, L / 2]) b.boxB(fx, gy, bz + dz, 0.3, H, 0.6, 0xb4654a);
  // ventanas laterales en arco
  for (let i = 0; i < 5; i++) for (const sx of [-1, 1]) { const z = z0 + 2.6 + i * 4.2; b.boxB(bx + sx * (W / 2 + 0.05), gy + 1.6, z, 0.1, 1.6, 1.1, 0x2c3e50); b.add(new THREE.TorusGeometry(0.62, 0.09, 4, 8, Math.PI), 0xe8dcc4, bx + sx * (W / 2 + 0.08), gy + 3.2, z, 1, 1, 1, 0, Math.PI / 2, 0); }
  { const tex = textTex('BODEGA HARRIAGUE', { f: 'hist', w: 1024, h: 128, bg: '#e8dcc4', fg: '#5a1f2a', border: '#5a1f2a', size: 76 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 0.92), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })); m.position.set(fx + 0.1, gy + H - 0.55, bz); m.rotation.y = Math.PI / 2; w.scene.add(m); }
  w.addSolid(x0 - 0.15, x1 + 0.2, z0 - 0.15, z1 + 0.15); w.addOcc(x0, x1, z0, z1, gy + H + 2.4);
  // cubas de roble en el patio (acostadas, con zunchos de hierro) y una carreta de vendimia
  for (let i = 0; i < 3; i++) { const z = bz - 9 + i * 2.6, x = x1 + 3.4, y = w.groundAt(x, z);
    b.add(new THREE.CylinderGeometry(1.0, 1.0, 2.2, 14), 0x7a4a24, x, y + 1.05, z, 1, 1, 1, 0, 0, Math.PI / 2);
    for (const dx of [-0.75, 0, 0.75]) b.add(new THREE.CylinderGeometry(1.04, 1.04, 0.1, 14), 0x2b2d33, x + dx, y + 1.05, z, 1, 1, 1, 0, 0, Math.PI / 2);
    b.boxB(x - 0.8, y, z, 0.25, 0.25, 1.6, C.wood); b.boxB(x + 0.8, y, z, 0.25, 0.25, 1.6, C.wood); w.addCircle(x, z, 1.25); }
  { const x = x1 + 3.6, z = bz + 7.5, y = w.groundAt(x, z);
    b.boxB(x, y + 0.7, z, 1.8, 0.7, 2.8, 0x8a6a3a); for (const sx of [-1, 1]) b.add(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 12), 0x5a4024, x + sx * 1.0, y + 0.75, z, 1, 1, 1, 0, 0, Math.PI / 2);
    b.box(x, y + 0.75, z + 2.4, 0.12, 0.12, 2.4, C.wood, 0, 0.2, 0);
    for (let k = 0; k < 14; k++) b.add(new THREE.IcosahedronGeometry(0.22, 0), [0x3b1e3f, 0x4a2350, 0x2e1834][k % 3], x + (R() - 0.5) * 1.4, y + 1.5 + R() * 0.25, z + (R() - 0.5) * 2.2);
    w.addCircle(x, z, 1.6); }
  // viñedo de tannat en espaldera: filas a lo largo de z, con postes, alambre, follaje y racimos negro-azulados
  for (let r = 0; r < 15; r++) {
    const x = -62 + r * 2.4, za = 224, zb = 262;
    for (let z = za; z <= zb; z += 4.75) { const y = w.groundAt(x, z); b.boxB(x, y, z, 0.12, 1.6, 0.12, 0x6e5a3a); }
    for (let z = za; z < zb; z += 2.375) { const zc = z + 1.19, y = w.groundAt(x, zc);
      b.box(x, y + 1.15, zc, 0.55 + R() * 0.12, 0.62 + R() * 0.1, 2.3, [0x4f7d2e, 0x5a8a34, 0x467328][Math.floor(R() * 3)]);
      b.box(x, y + 1.52, zc, 0.03, 0.03, 2.38, 0x9aa0a6);
      for (let k = 0; k < 3; k++) for (const sx of [-1, 1]) if (R() < 0.8) b.add(new THREE.IcosahedronGeometry(0.15, 0), [0x3a2050, 0x4a2860, 0x30183e][Math.floor(R() * 3)], x + sx * 0.36, y + 0.64 + R() * 0.12, z + 0.4 + k * 0.75 + R() * 0.2, 1, 1.35, 1);
    }
    w.addSolid(x - 0.32, x + 0.32, za - 0.1, zb + 0.1, w.groundAt(x, (za + zb) / 2) + 1.6);
  }
  // hoy: pila de orujo y biodigestor (agregado didáctico)
  const dx = bx + 1, dz = z1 + 6, dy = w.groundAt(dx, dz);
  b.add(new THREE.SphereGeometry(2.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x8f9c86, dx, dy + 0.4, dz);
  b.boxB(dx, dy, dz, 5.2, 0.4, 5.2, 0x9a9a92);
  b.cyl(dx + 2.6, dy + 0.4, dz + 1.8, 0.09, 0.09, 1.6, 0xd9d9d9, 6); b.cyl(dx + 3.6, dy, dz + 2.4, 0.14, 0.18, 4.2, 0x9aa0a6, 8);
  w.addCircle(dx, dz, 2.6); w.addCircle(dx + 3.6, dz + 2.4, 0.4);
  // el orujo: hollejos y semillas de uva amontonados, con restos de poda y la horquilla clavada
  { for (let k = 0; k < 21; k++) R(); const q = i => noise2(i * 7.31 + 3, i * 2.17), M = [[0, 0, 1.75, 0.95], [-1.15, 0.7, 1.15, 0.6], [1.1, -0.75, 1.05, 0.52]];
    for (const [mx, mz, r, h] of M) b.add(new THREE.SphereGeometry(1, 18, 8, 0, 6.2832, 0, 1.5708), 0x4d2430, dx - 6 + mx, dy - 0.02, dz + mz, r, h, r);
    for (let i = 0; i < 150; i++) { const [mx, mz, r, h] = M[i % 5 < 3 ? 0 : i % 5 - 2], a = q(i) * 40, d = Math.sqrt(q(i + 400)) * 0.98, s = 0.08 + q(i + 200) * 0.09; b.add(new THREE.IcosahedronGeometry(s, 0), [0x5e2a3c, 0x6f3148, 0x3f1c28, 0x7d3a4c, 0x8a6a4a][i % 5], dx - 6 + mx + Math.cos(a) * r * d, dy - 0.02 + h * Math.sqrt(1 - d * d) + s * 0.2, dz + mz + Math.sin(a) * r * d, 1, 0.8, 1); }
    for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 1.9 + q(i) * 0.5; b.box(dx - 6 + Math.cos(a) * d, dy + 0.06, dz + Math.sin(a) * d, 0.7, 0.05, 0.05, 0x8a6a3a, a * 1.7); }
    b.cyl(dx - 5.7, dy + 0.75, dz + 0.1, 0.035, 0.035, 1.7, 0xb98a50, 6); b.box(dx - 5.7, dy + 0.78, dz + 0.1, 0.44, 0.05, 0.05, 0x55606e); for (const s of [-0.19, 0, 0.19]) b.box(dx - 5.7 + s, dy + 0.62, dz + 0.1, 0.035, 0.34, 0.035, 0x55606e); }
  w.addCircle(dx - 6, dz, 2.0);
  sign(w, 'ORUJO Y PODA: BIOMASA', dx + 1, w.groundAt(dx + 1, dz + 4.5), dz + 4.5, 0, 6.2, 1.0, { bg: '#3d5a2a', border: '#c9e08a' });
  sign(w, 'RUTA DEL VINO · TANNAT', x1 + 7.5, w.groundAt(x1 + 7.5, z0 - 4), z0 - 4, Math.PI / 2, 6.4, 1.0, { bg: '#5a1f2a', border: '#e8c06a' });
  w.addInter('mon:harriague', x1 + 1.6, bz + 2.6, { console: false, h: 3.4, r: 2.2 });
  w.addInter('mon:orujo', dx + 3.4, dz - 1.6, { console: false, h: 3.4, r: 2.2 });

  // ---- Ruta del citrus: cámara de frío del packing, con paneles solares en el techo ----
  const { x: cx, z: cz } = FRIO, cy = w.groundAt(cx, cz), CW = 6, CD = 7.4, CH = 4.4;
  b.boxB(cx, cy - 0.3, cz, CW + 0.6, 0.4, CD + 0.6, 0xb7ae9b);
  b.boxB(cx, cy, cz, CW, CH, CD, 0xeef1f3);
  for (let i = 1; i < 6; i++) b.box(cx - CW / 2 - 0.02, cy + CH / 2, cz - CD / 2 + i * CD / 6, 0.04, CH - 0.2, 0.06, 0xc9d1d9);
  b.boxB(cx, cy, cz + CD / 2 + 0.04, 2.2, 3.0, 0.1, 0x9ec9e8);                 // puerta aislada
  b.boxB(cx + 1.8, cy + CH, cz - 2.2, 1.6, 0.9, 1.2, 0x9aa0a6);                // equipo de frío
  for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) b.box(cx - 1.4 + i * 2.5, cy + CH + 0.55, cz - 0.6 + k * 1.5, 2.2, 0.06, 1.3, 0x1d3a6b, 0, -0.32, 0);   // paneles mirando al norte
  w.addSolid(cx - CW / 2, cx + CW / 2, cz - CD / 2, cz + CD / 2); w.addOcc(cx - CW / 2, cx + CW / 2, cz - CD / 2, cz + CD / 2, cy + CH + 1);
  sign(w, 'RUTA DEL CITRUS', cx - 5, w.groundAt(cx - 5, cz + 11.5), cz + 11.5, 0, 5.4, 1.0, { bg: '#e8731a', border: '#ffe0a0' });
  w.addInter('mon:frio', cx - 1.8, cz + CD / 2 + 1.4, { console: false, h: 3.6, r: 2.2 });
}
