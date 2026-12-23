// Cámara de charla: cuando Capi habla con alguien que está al lado, la cámara se acerca y busca un costado libre desde donde
// se vean las dos caras. Si hablan por radio (nadie cerca), solo se arrima un poco a Capi. Al terminar vuelve a como estaba.
import { QUIEN } from './figuras.js';
import { NAMES } from './ui.js';
import { clamp } from './util.js';
import * as THREE from 'three';
const LADOS = [0.80, -0.80, 1.10, -1.10, 0.50, -0.50, 1.45, -1.45, 1.9, -1.9, 2.5, -2.5, 0.28, -0.28];
const dif = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export class Charla {
  constructor(g) { this.g = g; this.on = null; this.fin = 0; this.k = 0; this.goal = { x: 0, y: 0, z: 0 }; }
  // ¿con quién se habla? la persona del diálogo o del menú de preguntas, si está cerca y a la vista
  con() {
    const g = this.g, d = g.ui.dlg, c = g.capi.pos; let ks = null;
    if (d) ks = [d.lines[d.i].who, ...d.lines.map(l => l.who)]; else if (g.extras.open === 'choice') { const t = document.getElementById('chTitle').textContent; ks = Object.keys(NAMES).filter(k => NAMES[k] === t || NAMES[k].startsWith(t + ',')); }
    if (!ks || !ks.length) return null;
    for (const k of ks) { const p = k !== 'capi' && QUIEN[k]; if (!p || !p.group.parent) continue; let v = true, r = null; for (let q = p.group; q; q = q.parent) { if (!q.visible) v = false; r = q; } if (!v || r !== g.scene) continue;
      const e = p.group.matrixWorld.elements, x = e[12], y = e[13], z = e[14], dd = Math.hypot(x - c.x, z - c.z); if (dd < 7.5 && Math.abs(y - c.y) < 4) return { k, p, x, y, z, d: dd }; }
    return d ? { radio: true } : null;
  }
  // Todo lo que hay alrededor de la charla (paredes, carteles, techos, gente), en triángulos sueltos: se junta una sola vez por
  // charla y con eso se prueba de verdad si algo tapa las caras desde cada costado.
  juntar(N) {
    const g = this.g, R = 12, c0 = new THREE.Vector3(N.x, N.y + 1.5, N.z), c = new THREE.Vector3(), inv = new THREE.Matrix4(), S = new THREE.Sphere(), out = [], a = new THREE.Vector3(), no = new Set([g.capi.root, N.p.group]);
    const va = o => {
      if (!o.visible || no.has(o)) return; for (const h of o.children) va(h);
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.layers.isEnabled(0)) return; const m = Array.isArray(o.material) ? o.material[0] : o.material, G = o.geometry, P = G.attributes.position; if (!P || !P.array || (m.transparent && m.opacity < 0.75) || m.isShaderMaterial || m.isMeshBasicMaterial) return;
      if (!G.boundingSphere) G.computeBoundingSphere(); S.copy(G.boundingSphere).applyMatrix4(o.matrixWorld); if (!(S.center.distanceTo(c0) < S.radius + R)) return;
      const M = o.matrixWorld, k = M.getMaxScaleOnAxis() || 1, r = R / k; c.copy(c0).applyMatrix4(inv.copy(M).invert()); const x0 = c.x - r, x1 = c.x + r, y0 = c.y - r, y1 = c.y + r, z0 = c.z - r, z1 = c.z + r, I = G.index && G.index.array, n = I ? I.length : P.count, A = P.array, s = P.isInterleavedBufferAttribute ? 0 : P.itemSize; if (!s) return;
      for (let i = 0; i + 2 < n; i += 3) { const p = (I ? I[i] : i) * s, q = (I ? I[i + 1] : i + 1) * s, t = (I ? I[i + 2] : i + 2) * s, ax = A[p], bx = A[q], dx = A[t]; if ((ax < x0 && bx < x0 && dx < x0) || (ax > x1 && bx > x1 && dx > x1)) continue; const az = A[p + 2], bz = A[q + 2], dz = A[t + 2]; if ((az < z0 && bz < z0 && dz < z0) || (az > z1 && bz > z1 && dz > z1)) continue; const ay = A[p + 1], by = A[q + 1], dy = A[t + 1]; if ((ay < y0 && by < y0 && dy < y0) || (ay > y1 && by > y1 && dy > y1)) continue;
        a.set(ax, ay, az).applyMatrix4(M); out.push(a.x, a.y, a.z); a.set(bx, by, bz).applyMatrix4(M); out.push(a.x, a.y, a.z); a.set(dx, dy, dz).applyMatrix4(M); out.push(a.x, a.y, a.z); }
    };
    va(g.scene); return new Float32Array(out);
  }
  // ¿la línea de la cámara al punto choca con algo?
  choca(T, px, py, pz, qx, qy, qz) {
    const dx = qx - px, dy = qy - py, dz = qz - pz;
    for (let i = 0; i < T.length; i += 9) { const e1x = T[i + 3] - T[i], e1y = T[i + 4] - T[i + 1], e1z = T[i + 5] - T[i + 2], e2x = T[i + 6] - T[i], e2y = T[i + 7] - T[i + 1], e2z = T[i + 8] - T[i + 2], hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x, d = e1x * hx + e1y * hy + e1z * hz; if (d > -1e-9 && d < 1e-9) continue; const f = 1 / d, sx = px - T[i], sy = py - T[i + 1], sz = pz - T[i + 2], u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue; const kx = sy * e1z - sz * e1y, ky = sz * e1x - sx * e1z, kz = sx * e1y - sy * e1x, v = f * (dx * kx + dy * ky + dz * kz); if (v < 0 || u + v > 1) continue; const t = f * (e2x * kx + e2y * ky + e2z * kz); if (t > 0.02 && t < 0.97) return true; }
    return false;
  }
  // qué tan tapada queda la vista desde ese costado: edificios, árboles, postes y desniveles
  tapado(px, py, pz, N, C) {
    const g = this.g, w = g.world; let m = 0;
    if (w.occluded(px, py, pz, N.x, N.y + 1.9, N.z)) m += 1.5; if (w.occluded(px, py, pz, C.x, C.y + 1.7, C.z)) m += 1; if (w.occluded(px, py + 0.01, pz, px, py + 0.02, pz + 0.01)) m += 5;
    const gy = Math.max(w.groundAt(px, pz, py + 1.5), w.waterAt(px, pz)); if (gy > py - 0.35) m += 5; for (const t of [0.35, 0.65]) { const x = px + (N.x - px) * t, z = pz + (N.z - pz) * t; if (w.groundAt(x, z, py + 1.5) > py + (N.y + 1.9 - py) * t - 0.15) m += 1; }
    const seg = (q, ax, az) => { const dx = ax - px, dz = az - pz, L = dx * dx + dz * dz, t = clamp(((q.x - px) * dx + (q.z - pz) * dz) / L, 0, 0.88); return Math.hypot(px + dx * t - q.x, pz + dz * t - q.z); };
    for (const L of [w.circles, w.dynCircles || []]) for (const q of L) { if (Math.abs(q.x - px) > 14 || Math.abs(q.z - pz) > 14 || (q.h && q.h < 1.2)) continue; if (Math.hypot(q.x - N.x, q.z - N.z) < 0.75) continue; const r = (q.tree ? Math.max(1.1, q.r * 2) : q.r) + 0.2; if (seg(q, N.x, N.z) < r) m += 2.5; if (seg(q, C.x, C.z) < r) m += 1.5; }
    // paredes, muros y el tren: la línea entre la cámara y cada cara no los tiene que cruzar por debajo de su altura
    const corta = (ax, ay, az) => { let k = 0; for (const b of w.boxes) { if (typeof b.top !== 'number' || b.x1 < Math.min(px, ax) || b.x0 > Math.max(px, ax) || b.z1 < Math.min(pz, az) || b.z0 > Math.max(pz, az)) continue; for (let t = 0; t < 0.93; t += 0.06) { const x = px + (ax - px) * t, z = pz + (az - pz) * t; if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && py + (ay - py) * t < (b.top > 1e8 ? 6 + ay : b.top)) { k++; break; } } if (k) break; }
      for (const c of (g.campo.train.visible ? g.campo.cars : [])) { const p = c.position; if (Math.hypot(p.x - px, p.z - pz) > 16) continue; const s = Math.sin(c.rotation.y), q = Math.cos(c.rotation.y); for (let t = 0; t < 0.95; t += 0.06) { const x = px + (ax - px) * t - p.x, z = pz + (az - pz) * t - p.z; if (Math.abs(x * q - z * s) < 1.7 && Math.abs(x * s + z * q) < 6.6) { k++; break; } } } return k; };
    m += 1.2 * corta(N.x, N.y + 1.9, N.z) + 0.8 * corta(C.x, C.y + 1.7, C.z);
    return m;
  }
  rayos(T, px, py, pz, N, C, rx, rz) { let m = 0; const h = N.y + 1.72 * (N.p.group.scale.y || 1) + 0.25; for (const [s, y, k] of [[0, h, 5], [0.3, h, 2], [-0.3, h, 2], [0, h - 0.8, 1.5], [0, h - 1.4, 0.4]]) if (this.choca(T, px, py, pz, N.x + rx * s, y, N.z + rz * s)) m += k; for (const [s, y, k] of [[0, 2.0, 3], [0.4, 1.7, 0.8], [-0.4, 1.7, 0.8], [0, 1.1, 0.6]]) if (this.choca(T, px, py, pz, C.x + rx * s, C.y + y, C.z + rz * s)) m += k; return m; }
  elegir(N) {
    const g = this.g, C = g.capi.pos, cam = g.cam, a = Math.atan2(C.x - N.x, C.z - N.z), asp = clamp(1.05 / g.camera.aspect, 1, 1.9), D = (6.1 + N.d * 0.62) * asp; let best = null, bs = 1e9, T = this.juntar(N); this.nT = T.length / 9;
    const mx = N.x * 0.56 + C.x * 0.44, mz = N.z * 0.56 + C.z * 0.44, my = Math.max(N.y, C.y - 0.4) + 1.28;
    // primero lo barato (ángulo, giro, estorbos conocidos) y los rayos solo si ese costado todavía puede ganar
    for (const [pt, kd, ex] of [[0.17, 1, 0], [0.36, 1, 0.5], [0.17, 0.68, 1.0], [0.62, 0.9, 1.6], [0.30, 0.52, 1.9], [0.85, 0.8, 2.6]]) for (const s of LADOS) { const d = D * kd, yaw = a + s, px = mx + Math.sin(yaw) * Math.cos(pt) * d, pz = mz + Math.cos(yaw) * Math.cos(pt) * d, py = my + Math.sin(pt) * d; let v = ex + Math.abs(dif(cam.yaw, yaw)) * 0.30 + Math.abs(Math.abs(s) - 0.95) * 0.8 + Math.max(0, 1.45 - Math.abs(Math.sin(s)) * N.d) * 2.6 + Math.max(0, Math.abs(s) - 1.5) * 1.8; if (v >= bs) continue; v += this.tapado(px, py, pz, N, C); if (v >= bs) continue; v += this.rayos(T, px, py, pz, N, C, Math.cos(yaw), -Math.sin(yaw)); if (v < bs) { bs = v; best = { yaw, pt, D: d }; } }
    Object.assign(this.goal, { x: mx, y: my, z: mz }); best.malo = bs; return best;
  }
  // durante la carga hace la búsqueda en varios lugares, para que la primera charla no se trabe
  calentar() { const y = this.g.cam.yaw; for (const k of ['guia', 'valeria', 'mateo', 'rosa']) { const p = QUIEN[k]; if (!p) continue; p.group.updateWorldMatrix(true, true); const e = p.group.matrixWorld.elements; try { this.elegir({ k, p, x: e[12], y: e[13], z: e[14], d: 2 }); } catch (er) { console.warn('charla', er); } } this.g.cam.yaw = y; }
  update(dt) {
    const g = this.g, cam = g.cam, libre = g.mode === 'play' && !g.cine && !g.photo && !g.riding && !cam.follow && !g.dron.flying && !(g.mg && g.mg.active), ml = this.mal; let N = libre ? this.con() : null;
    if (N && ml && ml.k === N.k && Math.hypot(ml.x - g.capi.pos.x, ml.z - g.capi.pos.z) < 0.6) N = { radio: true };   // ya se probó desde acá: no hay costado libre
    if (N && !N.radio) {
      this.fin = 0.45;
      if (!this.on || this.on.k !== N.k || Math.hypot(this.on.x - g.capi.pos.x, this.on.z - g.capi.pos.z) > 1.2) { const t0 = performance.now(), b = this.elegir(N); this.ms = Math.round(performance.now() - t0); if (b.malo > 9) { this.mal = { k: N.k, x: g.capi.pos.x, z: g.capi.pos.z }; this.radio = 0.5; return this.on; }   // queda la cámara de juego, un poco más cerca
        this.mal = null;
        if (!this.on) this.yaw0 = cam.yawT; this.on = { malo: b.malo, k: N.k, x: g.capi.pos.x, z: g.capi.pos.z, pt: b.pt, D: b.D }; cam.yawT = cam.yaw + dif(cam.yaw, b.yaw); cam.inspect = null; }
      g.face = Math.atan2(N.x - g.capi.pos.x, N.z - g.capi.pos.z); this.radio = 0;
      // quien habla se da vuelta hacia Capi (los que ya lo hacen por su cuenta siguen igual) y después vuelve a su postura
      if (!this.gira || this.gira.o !== N.p.group) { if (this.gira) this.gira.o.rotation.y = this.gira.y; this.gira = { o: N.p.group, y: N.p.group.rotation.y }; }
      this.gira.o.rotation.y += dif(this.gira.o.rotation.y, Math.atan2(g.capi.pos.x - N.x, g.capi.pos.z - N.z)) * (1 - Math.exp(-6 * dt));
    } else {
      if (this.gira && !this.on) { const q = this.gira, d = dif(q.o.rotation.y, q.y); if (Math.abs(d) < 0.02 || !libre) { q.o.rotation.y = q.y; this.gira = null; } else q.o.rotation.y += d * (1 - Math.exp(-3 * dt)); }
      this.radio = N && N.radio ? 0.5 : Math.max(0, (this.radio || 0) - dt); if (this.on && (!libre || (this.fin -= dt) <= 0)) { if (libre) cam.yawT = cam.yaw + dif(cam.yaw, this.yaw0); this.on = null; }
    }
    this.k += ((this.on ? 1 : 0) - this.k) * (1 - Math.exp(-3.4 * dt)); if (this.k < 0.002) this.k = 0; return this.on;
  }
}
