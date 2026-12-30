// Detalle fino del suelo: matas de pasto que se mecen con el viento, flores silvestres y piedritas. En las orillas, juncos, totoras
// y camalotes; en el monte, helechos y hojas caídas; abajo de cada jacarandá y cada ceibo, sus pétalos, y de cada naranjo, naranjas.
// Son decenas de miles de piezas chicas, en trozos de 48 m: solo se dibujan los trozos cerca de lo que mira la cámara.
import * as THREE from 'three';
import { rng, smooth, noise2 } from './util.js';
import { B, POS, terrainH, waterAt, newMask } from './terrain.js';
import { windSway, groundColor } from './world.js';

const CH = 48;
export class Detalle {
  constructor(w) {
    this.w = w; this.chunks = []; const R = rng(8080), _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
    // máscara de caminos y edificios en una grilla de 1 m (para no sembrar pasto sobre el asfalto ni adentro de las casas)
    const W = B.maxX - B.minX, D = B.maxZ - B.minZ, NX = Math.ceil(W), NZ = Math.ceil(D), mask = new Uint8Array(NX * NZ);
    const mark = (x0, x1, z0, z1, v = 1) => { for (let z = Math.max(0, Math.floor(z0 - B.minZ)); z <= Math.min(NZ - 1, Math.ceil(z1 - B.minZ)); z++) for (let x = Math.max(0, Math.floor(x0 - B.minX)); x <= Math.min(NX - 1, Math.ceil(x1 - B.minX)); x++) mask[z * NX + x] |= v; };
    for (const b of w.boxes) if (b.x0 < B.maxX && b.x1 > B.minX) mark(b.x0 - 0.4, b.x1 + 0.4, b.z0 - 0.4, b.z1 + 0.4);
    for (const p of w.platforms) if (p.x0 < B.maxX && p.x1 > B.minX) mark(p.x0, p.x1, p.z0, p.z1, 2);
    for (const line of w.roads) for (let i = 0; i < line.length - 1; i++) { const [ax, az] = line[i], [bx, bz] = line[i + 1], L = Math.hypot(bx - ax, bz - az); for (let t = 0; t <= L; t += 0.8) { const x = ax + (bx - ax) * t / L, z = az + (bz - az) * t / L; mark(x - 2.3, x + 2.3, z - 2.3, z + 2.3, 4); } }
    for (const i of w.interList || []) if (i.x > B.minX && i.x < B.maxX) mark(i.x - 2, i.x + 2, i.z - 2, i.z + 2, 8);   // delante de consolas y vecinos no crecen plantas altas
    const free = (x, z) => { const i = Math.floor(z - B.minZ) * NX + Math.floor(x - B.minX); return i >= 0 && i < mask.length && !(mask[i] & 7); }, limpio = (x, z, v) => { const i = Math.floor(z - B.minZ) * NX + Math.floor(x - B.minX); return i >= 0 && i < mask.length && !(mask[i] & v); };
    const arb = new Map(); for (const t of w.trees.concat(w.treesNew || [])) { const k = Math.floor((t.x - B.minX) / CH) + ',' + Math.floor((t.z - B.minZ) / CH); if (!arb.has(k)) arb.set(k, []); arb.get(k).push(t); }
    // geometrías: mata de pasto (tres hojas cruzadas, oscura abajo y clara arriba), flor y piedrita
    const blades = [], cols = [];
    for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5 + 0.3, c = Math.cos(a), s = Math.sin(a), lean = 0.32 + (k % 2) * 0.18, ht = k % 2 ? 0.7 : 1;
      blades.push(-s * 0.09, -1, c * 0.09, s * 0.09, -1, -c * 0.09, c * lean, -1 + 2 * ht, s * lean); cols.push(0.95, 0.95, 0.95, 0.95, 0.95, 0.95, 1.6, 1.55, 1.35); }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); { const nn = new Float32Array(blades.length); for (let i = 0; i < nn.length; i += 3) { nn[i] = blades[i] * 0.4; nn[i + 1] = 1; nn[i + 2] = blades[i + 2] * 0.4; } tg.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); }   // iluminadas como el suelo: si no, se ven como espinas oscuras
    const fg = new THREE.OctahedronGeometry(0.14, 0); fg.scale(1, 0.55, 1);
    const pg = new THREE.DodecahedronGeometry(0.2, 0);
    // una pieza hecha de triángulos con color por vértice; las normales miran para arriba, como las del pasto
    const pieza = (P, C) => { const g = new THREE.BufferGeometry(), n = new Float32Array(P.length); for (let i = 0; i < n.length; i += 3) { n[i] = P[i] * 0.35; n[i + 1] = 1; n[i + 2] = P[i + 2] * 0.35; } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g; };
    const lam = (P, C, pts, a, w0, col) => {   // hoja larga que se curva: pts = [distancia al centro, altura, ancho]
      const c = Math.cos(a), s = Math.sin(a), q = pts.map(([d, y, w]) => [[c * d - s * w * w0, y, s * d + c * w * w0], [c * d + s * w * w0, y, s * d - c * w * w0]]); for (let i = 0; i < q.length - 1; i++) { const A = col(i / (q.length - 1)), D = col((i + 1) / (q.length - 1)), [p0, p1] = q[i], [p2, p3] = q[i + 1]; P.push(...p0, ...p1, ...p2, ...p1, ...p3, ...p2); C.push(...A, ...A, ...D, ...A, ...D, ...D); } };
    const mez = (a, b) => t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    // junco: once tallos finos que salen juntos y se abren arriba; tres terminan en la espiga marrón de la totora. Va de -1 a 1 de alto
    const jP = [], jC = []; for (let k = 0; k < 11; k++) { const a = k * 2.399, d = 0.05 + (k % 4) * 0.045, H = 2 * (0.62 + 0.38 * ((k * 0.618) % 1)), o = 0.05 + ((k * 0.37) % 1) * 0.2; lam(jP, jC, [[d, -1, 1], [d + o * 0.35, -1 + H * 0.55, 0.9], [d + o, -1 + H, 0.15]], a, 0.02, mez([0.16, 0.24, 0.07], [0.46, 0.52, 0.17])); if (k % 4 === 1) { const x = Math.cos(a) * (d + o * 0.8), z = Math.sin(a) * (d + o * 0.8), y = -1 + H * 0.86; for (let j = 0; j < 3; j++) { const b = j * 2.094, e = b + 2.094, r = 0.033, L = 0.17; const p = [x + Math.cos(b) * r, z + Math.sin(b) * r, x + Math.cos(e) * r, z + Math.sin(e) * r]; jP.push(p[0], y - L, p[1], p[2], y - L, p[3], p[0], y + L, p[1], p[2], y - L, p[3], p[2], y + L, p[3], p[0], y + L, p[1]); for (let i = 0; i < 6; i++) jC.push(0.17, 0.075, 0.03); } } }
    // helecho: nueve hojas arqueadas
    const hP = [], hC = []; for (let k = 0; k < 9; k++) { const o = k % 2; lam(hP, hC, [[0.03, 0, 0.35], [0.28, o ? 0.5 : 0.38, 1], [0.62, o ? 0.52 : 0.4, 0.8], [0.95, o ? 0.26 : 0.12, 0.05]], k * 0.698 + o * 0.2, 0.13, mez([0.06, 0.19, 0.04], [0.26, 0.52, 0.11])); }
    // camalote: hojas redondas que flotan y una vara de flores violetas
    const cP = [], cC = []; for (let k = 0; k < 9; k++) { const a = k * 2.399, d = 0.16 + k * 0.045, x = Math.cos(a) * d, z = Math.sin(a) * d, r = 0.17 - (k % 3) * 0.02, y = 0.05 + (k % 3) * 0.035; for (let j = 0; j < 6; j++) { const b = j * 1.0472, e = b + 1.0472; cP.push(x, y, z, x + Math.cos(e) * r, y + 0.05, z + Math.sin(e) * r, x + Math.cos(b) * r, y + 0.05, z + Math.sin(b) * r); const v = 0.8 + (k % 4) * 0.1; cC.push(0.05 * v, 0.17 * v, 0.03 * v, 0.13 * v, 0.33 * v, 0.06 * v, 0.13 * v, 0.33 * v, 0.06 * v); } }
    for (let k = 0; k < 7; k++) { const a = k * 2.4, y = 0.16 + k * 0.045, r = 0.075 - k * 0.006, c = Math.cos(a), s = Math.sin(a); cP.push(0, y, 0, c * r - s * 0.045, y + 0.03, s * r + c * 0.045, c * r + s * 0.045, y + 0.03, s * r - c * 0.045); for (let i = 0; i < 3; i++) cC.push(0.42, 0.26, 0.74); }
    const jg = pieza(jP, jC), hg = pieza(hP, hC), cg = pieza(cP, cC), dorso = m => { const o = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = (sh, r) => { o.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = normalize(vNormal);'); }; m.customProgramCacheKey = () => 'dorso|' + k; return m; },   // la hoja se ve igual de clara de los dos lados (three oscurecía el dorso y las matas parecían espinas negras)
      hm = dorso(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }));
    const jm = dorso(windSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), w.windU, 0.3, false));
    const tm = dorso(windSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), w.windU, 0.32, false));
    const fm = w.treeMats.fl;
    const FLOR = [0xf6f3e6, 0xf2d14b, 0xd58fd8, 0xf6f3e6, 0xffffff];
    const STEP = 1.2;
    // lo que cae de cada árbol: [color, color, cuántas, radio]
    const CAE = { jaca: [0x9a78e0, 0x7f5fd0, 40, 2.6], ceibo: [0xd8342e, 0xb02a26, 9, 2.0], native: [0x8a6a34, 0x6f7a38, 9, 2.2], ombu: [0x86702f, 0x5f7a36, 14, 3.4], euca: [0x9a6a42, 0x7d7a4a, 10, 2.2] };
    const monte = function* (q, R, C) {
      const L = arb.get(Math.floor((q.x - B.minX) / CH) + ',' + Math.floor((q.z - B.minZ) / CH)) || []; let n = 0;
      for (const t of L) {
        if (n++ % 6 === 5) yield; const s = t.s || 1, K = CAE[t.type];
        if (K) for (let i = 0; i < K[2]; i++) { const a = R() * 6.28, d = 0.35 + Math.sqrt(R()) * K[3] * s, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d; if (!limpio(x, z, 5)) continue; const y = this.w.groundAt(x, z); if (y < waterAt(x, z) + 0.12 || Math.abs(y - (t.y || y)) > 1.6) continue; C.f.push([x, y + (t.type === 'jaca' ? 0.15 : limpio(x, z, 2) ? 0.035 : 0.1), z, 0.75 + R() * 0.55, R() < 0.5 ? K[0] : K[1], 0.16, R() * 6.28]); C.cx += x; C.cz += z; C.n++; }
        if (t.type === 'naranjo' && R() < 0.6) { const a = R() * 6.28, x = t.x + Math.cos(a) * 0.9 * s, z = t.z + Math.sin(a) * 0.9 * s; if (free(x, z)) C.p.push([x, terrainH(x, z) + 0.05, z, 0.62, 0xf08a1c]); }
        if (t.type === 'native' || t.type === 'ombu' || t.type === 'ceibo' && R() < 0.4) for (let i = 0; i < 2; i++) { const a = R() * 6.28, d = (0.9 + R() * 1.7) * s, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d; if (!limpio(x, z, 15)) continue; const y = terrainH(x, z); if (y < waterAt(x, z) + 0.25) continue; C.h.push([x, y - 0.02, z, 0.42 + R() * 0.38, R() < 0.3 ? 0xd8e0a0 : 0xffffff]); }
      }
    }.bind(this);
    // la orilla: juncales donde el agua es playa y tranquila, en manchones; más adentro, camalotes
    const orilla = function* (X0, X1, Z0, Z1, R, C) {
      for (let z = Z0; z < Z1; z += 0.95) { yield; for (let x = X0; x < X1; x += 0.95) {
        const px = x + (R() - 0.5) * 0.9, pz = z + (R() - 0.5) * 0.9, wl = waterAt(px, pz), h = terrainH(px, pz), p = wl - h; if (p < -0.32 || p > 1.1 || !limpio(px, pz, 15)) continue;
        const ma = noise2(px * 0.075 + 11, pz * 0.075 + 4), hx = terrainH(px + 1, pz) - terrainH(px - 1, pz), hz = terrainH(px, pz + 1) - terrainH(px, pz - 1); if (Math.hypot(hx, hz) > 2.2) continue;   // en la barranca no agarran
        if (p < 0.5) { if (R() < (ma > 0.55 ? 0.72 : ma > 0.47 ? 0.12 : 0.015)) { const al = 0.75 + R() * 0.55 + Math.max(0, p) * 0.5; C.j.push([px, h + al - 0.06, pz, al, [0xffffff, 0xe6f0b8, 0xfff0c0][Math.floor(R() * 3)]]); C.cx += px; C.cz += pz; C.n++; } }
        else if (noise2(px * 0.1 - 7, pz * 0.1 + 21) > 0.6 && R() < 0.5) { C.c.push([px, wl + 0.03, pz, 0.75 + R() * 0.6, R() < 0.4 ? 0xe8ffd8 : 0xffffff]); C.cx += px; C.cz += pz; C.n++; }
      } }
    };
    // siembra un trozo de a una hilera por vez, para poder repartir el trabajo entre muchos cuadros
    const sembrar = function* (X0, X1, Z0, Z1, R, C) { for (let z = Z0; z < Z1; z += STEP) { yield; for (let x = X0; x < X1; x += STEP) {
      const px = x + (R() - 0.5) * STEP * 1.2, pz = z + (R() - 0.5) * STEP * 1.2, h = terrainH(px, pz);
      if (h < waterAt(px, pz) + 0.35 || !free(px, pz)) continue;
      const nm = newMask(px, pz), dens = 0.35 + 0.45 * nm + 0.25 * smooth(0.35, 0.75, noise2(px * 0.06 + 3, pz * 0.06 - 5));
      if (R() > dens) continue;
      const hx = terrainH(px + 0.8, pz) - terrainH(px - 0.8, pz), hz = terrainH(px, pz + 0.8) - terrainH(px, pz - 0.8), ny = 1.6 / Math.hypot(hx, 1.6, hz);
      groundColor(_c, px, pz, h, ny);
      const green = _c.g > _c.r * 1.03 && _c.g > _c.b * 1.12;
      C.cx += px; C.cz += pz; C.n++;
      if (ny < 0.8 || !green) { if (R() < 0.08) C.p.push([px, h, pz, 0.6 + R() * 0.9, 0x8a847c]); continue; }   // en la piedra y en la arena, alguna piedrita
      const tall = 0.24 + R() * 0.24 + nm * 0.16;
      _c.offsetHSL((R() - 0.5) * 0.03, 0.05, (R() - 0.35) * 0.1);
      C.t.push([px, h + tall / 2 - 0.03, pz, tall, _c.getHex()]);
      const fl = nm > 0.5 ? 0.004 : 0.022;
      if (R() < fl) C.f.push([px + 0.3, h + 0.13, pz, 1, FLOR[Math.floor(R() * FLOR.length)]]);
      if (R() < 0.012) C.p.push([px - 0.4, h, pz, 0.5 + R() * 0.8, R() < 0.5 ? 0x9a948a : 0x7f786e]);
    } } };
    const make = (geo, mat, list, kind) => {
      if (!list.length) return null; const m = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach(([x, y, z, s, c, sy, ro], i) => {
        if (kind === 'j') _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set((R() - 0.5) * 0.12, R() * 6.28, (R() - 0.5) * 0.12)), _s.set(1 + s * 0.5, s, 1 + s * 0.5));
        else if (kind === 'h' || kind === 'c') _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, R() * 6.28, 0)), _s.set(s, s, s));
        else if (sy) _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set((R() - 0.5) * 0.3, ro, (R() - 0.5) * 0.3)), _s.set(s, s * sy, s * 0.55));   // hoja o pétalo, chato en el piso
        else if (kind === 't') _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, R() * 6.28, 0)), _s.set(s * 1.3, s / 2, s * 1.3));
        else if (kind === 'p') _m.compose(_p.set(x, y - 0.05 * s, z), _q.setFromEuler(_e.set(R(), R() * 6, R())), _s.set(s, s * 0.6, s));
        else _m.compose(_p.set(x, y, z), _q.identity(), _s.set(s, s, s));
        m.setMatrixAt(i, _m); m.setColorAt(i, _c.set(c));
      });
      m.castShadow = false; m.receiveShadow = true; m.computeBoundingSphere(); return m;
    };
    const armar = C => {
      const g = new THREE.Group(); g.visible = false; this.w.scene.add(g);
      for (const m of [make(tg, tm, C.t, 't'), make(fg, fm, C.f, 'f'), make(pg, fm, C.p, 'p'), make(jg, jm, C.j, 'j'), make(hg, hm, C.h, 'h'), make(cg, hm, C.c, 'c')]) if (m) g.add(m);
      if (!g.children.length) { this.w.scene.remove(g); return null; }
      this.count = (this.count || 0) + C.t.length; return { g, x: C.cx / C.n, z: C.cz / C.n };
    };
    // El pasto se siembra recién cuando Capi se acerca, un trozo por vez y de a poquito por cuadro: así no alarga la carga
    // ni traba. En la carga quedan listos los trozos de alrededor de donde empieza la partida.
    this.trabajo = function* (q) { const C = { t: [], f: [], p: [], j: [], h: [], c: [], cx: 0, cz: 0, n: 0 }, x0 = Math.max(B.minX + 1, q.x - CH / 2), x1 = Math.min(B.maxX - 1, q.x + CH / 2), z0 = Math.max(B.minZ + 1, q.z - CH / 2), z1 = Math.min(B.maxZ - 1, q.z + CH / 2); yield* sembrar(x0, x1, z0, z1, rng(q.s), C); yield* monte(q, rng(q.s + 5000), C); yield* orilla(x0, x1, z0, z1, rng(q.s + 9000), C); if (C.n) { const c = armar(C); if (c) { c.x = q.x; c.z = q.z; this.chunks.push(c); } } };
    this.porSembrar = []; let k = 1; for (let z = B.maxZ - CH / 2; z > B.minZ - CH / 2; z -= CH) for (let x = B.minX + CH / 2; x < B.maxX + CH / 2; x += CH) this.porSembrar.push({ x, z, s: 9000 + k++ });
    for (let q; (q = this.masCerca(POS.startCapi[0], POS.startCapi[1], 62 * 62));) for (const _ of this.trabajo(q)) void _;
    this.t = 0;
  }
  // cada tanto, se prenden los trozos cerca de lo que mira la cámara (y ninguno si la cámara está muy lejos)
  // saca de la lista el trozo sin sembrar más cercano a un punto
  masCerca(x, z, r2) { const L = this.porSembrar; let b = -1, bd = r2; for (let i = 0; i < L.length; i++) { const d = (L[i].x - x) ** 2 + (L[i].z - z) ** 2; if (d < bd) { bd = d; b = i; } } if (b < 0) return null; const q = L[b]; L[b] = L[L.length - 1]; L.pop(); return q; }
  update(dt, target, dist, inDest) {
    if (dist <= 150 && !inDest) { if (!this.job) { const q = this.masCerca(target.x, target.z, 112 * 112); if (q) this.job = this.trabajo(q); } if (this.job) { const t0 = performance.now(); do { if (this.job.next().done) { this.job = null; break; } } while (performance.now() - t0 < 2.2); } }
    this.t -= dt; if (this.t > 0) return; this.t = 0.25;
    const far = dist > 150 || inDest, R2 = (dist < 60 ? 80 : 110) ** 2;
    for (const c of this.chunks) { const dx = c.x - target.x, dz = c.z - target.z; c.g.visible = !far && dx * dx + dz * dz < R2; }
  }
}
