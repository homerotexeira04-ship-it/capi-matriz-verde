// Barrancas: piedras en la línea del agua, raíces que asoman y matas de pasto que cuelgan del borde.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng, lerp, noise2 } from './util.js';
import { CHANNEL, ARROYO, DAYMAN, eastBank, westBank, DAM_Z, waterAt } from './terrain.js';
import { loft } from './figuras.js';

const pintada = (g, f) => { const n = g.attributes.position.count, p = g.attributes.position, c = new Float32Array(n * 3), k = new THREE.Color(); for (let i = 0; i < n; i++) { k.set(f(p.getX(i), p.getY(i), p.getZ(i))); c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g; };
function piedraGeo(seed) {   // canto rodado con caras gastadas; abajo queda mojada y con musgo
  const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let k = 0.84 + 0.30 * noise2(x * 1.3 + seed, y * 1.3 + z * 1.7 + seed * 2); for (const [a, b, c, d] of [[0.7, 0.5, 0.5, 0.80], [-0.8, 0.3, 0.5, 0.78], [0.1, 0.95, -0.2, 0.70], [0.3, 0.2, -0.93, 0.82]]) { const q = (x * a + y * b + z * c); if (q * k > d) k = d / q; } p.setXYZ(i, x * k, y * k * 0.72, z * k); } g.computeVertexNormals();
  return pintada(g, (x, y, z) => { const n = noise2(x * 3 + seed, z * 3 + y * 2); return new THREE.Color(0x9b9082).lerp(new THREE.Color(0x7d6a58), n).lerp(new THREE.Color(0x4c4a3a), THREE.MathUtils.smoothstep(-y, -0.12, 0.35) * 0.85).lerp(new THREE.Color(0x6f8a4a), y > 0.28 && n > 0.62 ? 0.35 : 0); });
}
function raizGeo(seed) {   // raíces que salen del borde y bajan pegadas a la barranca (el borde está en z = 0, el agua hacia +z)
  const R = rng(seed), L = []; for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.17 + (R() - 0.5) * 0.3, r = 0.022 + R() ** 2 * 0.07, l = 0.45 + R() * 1.0, w1 = (i - 3) * 0.16 + (R() - 0.5) * 0.5, w2 = (R() - 0.5) * 1.1; L.push(loft([[x, 0.02, -0.55, r, r], [x + w1 * 0.2, 0.10, -0.15, r * 1.05, r * 1.05], [x + w1 * 0.6, 0.02, 0.22, r * 0.9, r * 0.9], [x + w1, -0.42 * l, 0.40 + 0.34 * l, r * 0.6, r * 0.6], [x + w1 + w2 * 0.6, -0.85 * l, 0.42 + 0.75 * l, r * 0.2, r * 0.2]], { seg: 5, sub: 2 })); }
  return pintada(mergeGeometries(L, false), (x, y) => new THREE.Color(0x59422d).lerp(new THREE.Color(0x35271b), Math.min(1, Math.max(0, -y * 0.9))));
}
function mataGeo(seed) {   // mata de pasto: hojas arqueadas, varias caen hacia el agua (+z)
  const R = rng(seed), pos = [], col = [], nor = [], c0 = new THREE.Color(0x3f7a30), c1 = new THREE.Color(0x9ad05c), c = new THREE.Color();
  for (let i = 0; i < 10; i++) { const a = R() * 6.283, h = 0.32 + R() * 0.34, ab = 0.16 + R() * 0.30, w = 0.034 + R() * 0.024, dx = Math.cos(a) * ab, dz = Math.sin(a) * ab + 0.18, bx = (R() - 0.5) * 0.34, bz = (R() - 0.5) * 0.24, px = -Math.sin(a) * w, pz = Math.cos(a) * w, P = t => [bx + dx * t * t, h * (t * 1.5 - t * t * 0.95) - (dz > 0.25 ? 0.16 * t * t * t : 0), bz + dz * t * t]; const N = 2;
    for (let k = 0; k < N; k++) { const t0 = k / N, t1 = (k + 1) / N, A = P(t0), B = P(t1), w0 = 1 - t0 * 0.75, w1 = k === N - 1 ? 0 : 1 - t1 * 0.75, v = [[A[0] - px * w0, A[1], A[2] - pz * w0, t0], [A[0] + px * w0, A[1], A[2] + pz * w0, t0], [B[0] - px * w1, B[1], B[2] - pz * w1, t1], [B[0] + px * w1, B[1], B[2] + pz * w1, t1]]; for (const q of w1 ? [0, 1, 2, 1, 3, 2] : [0, 1, 2]) { pos.push(v[q][0], v[q][1], v[q][2]); nor.push(dx * 0.6, 1, dz * 0.6); c.copy(c0).lerp(c1, v[q][3]); col.push(c.r, c.g, c.b); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.normalizeNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
export function barrancas(w) {
  const R = rng(4242), ZN = {}, CEL = 42, zona = (k, x, z) => { const q = Math.floor(x / CEL) + '|' + Math.floor(z / CEL); return ZN[q] || (ZN[q] = { p: [[], []], r: [], m: [[], []], s: k === 'arroyo' }); }, O = new THREE.Object3D(), libre = (x, z, m = 0.6) => {
    if (Math.abs(w.groundAt(x, z) - w.terrainAt(x, z)) > 0.06 || (w.nearRoad && w.nearRoad(x, z, 1.2 + m))) return false; for (const b of w.boxes) if (x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m) return false; for (const c of w.circles || []) if (Math.hypot(c.x - x, c.z - z) < c.r + m) return false; return true; };
  // camina por una orilla: (x, z) sobre el eje y (nx, nz) hacia la tierra. Busca la línea del agua y el borde de arriba
  const orilla = (k, x, z, nx, nz, alc) => {
    let a = -1, b = -1, hp = 0; for (let s = 0; s < alc; s += 0.3) { const X = x + nx * s, Z = z + nz * s, h = w.terrainAt(X, Z), wl = waterAt(X, Z); if (a < 0) { if (h > wl - 0.12) a = s; continue; } const h2 = w.terrainAt(X + nx * 0.7, Z + nz * 0.7); if (h2 - h < 0.16 && h > wl + 0.55) { b = s; hp = h; break; } if (s - a > 7) break; }
    if (a < 0) return; const G = zona(k, x + nx * a, z + nz * a), an = Math.atan2(-nx, -nz), tx = -nz, tz = nx;   // an: el +z de la pieza mira al agua
    const pon = (L, X, Z, y, ry, sx, sy, sz, rx = 0, rz = 0, c = 1) => L.push([X, y, Z, rx, ry, rz, sx, sy, sz, c]);
    const n = R() < 0.62 ? 1 + Math.floor(R() * 3) : 0; for (let i = 0; i < n; i++) { const q = a - 0.5 + R() * 1.1, t = (R() - 0.5) * 1.6, X = x + nx * q + tx * t, Z = z + nz * q + tz * t, s = 0.16 + R() ** 3 * 0.62; if (!libre(X, Z, 0.4)) continue; const h = w.terrainAt(X, Z); if (h < waterAt(X, Z) - 0.75) continue; pon(G.p[R() < 0.5 ? 0 : 1], X, Z, h + s * 0.20, R() * 6.28, s * (0.9 + R() * 0.5), s, s * (0.8 + R() * 0.4), (R() - 0.5) * 0.3, (R() - 0.5) * 0.3, 0.8 + R() * 0.35); if (s > 0.5 && h > waterAt(X, Z) - 0.1) w.addCircle(X, Z, s * 0.75); }
    if (b < 0) return; const pend = (hp - waterAt(x + nx * a, z + nz * a)) / Math.max(0.5, b - a);
    if (pend > 0.34) {
      for (let i = 0; i < 3; i++) { const q = b + (R() - 0.65) * 0.8, t = (R() - 0.5) * 1.5, X = x + nx * q + tx * t, Z = z + nz * q + tz * t; if (!libre(X, Z, 0.25)) continue; const s = 0.6 + R() * 0.65; pon(G.m[R() < 0.5 ? 0 : 1], X, Z, w.terrainAt(X, Z) - 0.04, an + (R() - 0.5) * 1.1, s, s, s, 0, 0, 0.78 + R() * 0.4); }
      if (R() < 0.12) { const X = x + nx * (b - 0.62), Z = z + nz * (b - 0.62); if (libre(X, Z, 0.7)) { const s = 0.8 + R() * 0.55; pon(G.r, X, Z, w.terrainAt(X, Z) + 0.02, an + (R() - 0.5) * 0.4, s, s * Math.min(1.25, 0.6 + pend * 0.6), s, 0.05, 0, 0.8 + R() * 0.4); } }
    }
  };
  const recorre = (k, P, paso, alc) => { for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L; for (let s = 0; s < L; s += paso) for (const q of [-1, 1]) orilla(k, ax + dx * s, az + dz * s, -dz * q, dx * q, alc); } };
  recorre('arroyo', CHANNEL, 1.25, 16); recorre('arerungua', ARROYO, 1.9, 16); recorre('dayman', DAYMAN, 2.6, 26);
  for (let z = DAM_Z + 12; z < 205; z += 1.6) if (z < 4 || z > 98) orilla('costa', eastBank(z) - 6, z, 1, 0, 16); for (let z = DAM_Z + 12; z < 205; z += 2.4) orilla('enfrente', westBank(z) + 6, z, -1, 0, 16);
  const mP = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }), mM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), g = { p: [piedraGeo(3), piedraGeo(11)], r: raizGeo(5), m: [mataGeo(7), mataGeo(19)] }, col = new THREE.Color(); let tot = 0;
  mM.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);'); }; mM.customProgramCacheKey = () => 'mataPasto';   // las dos caras de la hoja reciben la luz igual
  const malla = (geo, mat, L, somb) => { if (!L.length) return; const m = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((q, i) => { O.position.set(q[0], q[1], q[2]); O.rotation.set(q[3], q[4], q[5], 'YXZ'); O.scale.set(q[6], q[7], q[8]); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, col.setRGB(q[9], q[9], q[9])); }); m.receiveShadow = true; m.castShadow = somb; m.computeBoundingSphere(); w.scene.add(m); tot += L.length; m.computeBoundingSphere(); (w.barr = w.barr || []).push(m); };
  let n = 0; for (const k in ZN) { const Z = ZN[k], s = Z.s; const v = (n = (n + 1) % 2); malla(g.p[v], mP, Z.p[0].concat(Z.p[1]), s); malla(g.r, mP, Z.r, s); malla(g.m[v], mM, Z.m[0].concat(Z.m[1]), false); }
  return tot;
}
// las que quedan lejos no se dibujan (de lejos la barranca ya se lee por su textura)
export function verBarrancas(w, cam) { for (const m of w.barr || []) { const c = m.boundingSphere; m.visible = c.center.distanceTo(cam) - c.radius < 78; } }
