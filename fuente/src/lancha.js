// La lancha solar del Parque del Lago: Capi la maneja con los mismos controles de siempre (teclado, toque o palanca).
// Es un catamarán con paneles que cargan una batería: con sol rinde más, de noche o nublado hay que andar despacio.
// No hace ruido ni quema gasoil. Es una idea para la maqueta: en el lago real no hay un servicio así, que sepamos.
import * as THREE from 'three';
import { Batch } from './world.js';
import { B, LAGO, ISLAS, terrainH } from './terrain.js';
import { MUELLES, REGLAS, PUENTE_ARAPEY, FLOTAN } from './norte.js';
import { clamp, damp, angDiff, body as addBody } from './util.js';

const $ = id => document.getElementById(id);
const RUINAS = [-106, -138, 13];   // los cimientos del mirador: ahí no se puede navegar
const VMAX = 17;

export class LanchaSolar {
  constructor(g) {
    this.g = g; this.on = false; this.v = 0; this.h = 0; this.bat = 0.85; this.t = 0; this.t0 = 0; this.visto = new Set();
    const b = new Batch(), W = 0xf4f7f8, T = 0x2ed3c6, M = 0x9a6b42;
    for (const s of [-1, 1]) {   // dos cascos afinados
      b.boxB(s * 1.12, -0.42, -0.5, 0.72, 0.86, 5.2, W); b.add(new THREE.ConeGeometry(0.51, 1.9, 4).rotateY(Math.PI / 4), W, s * 1.12, 0.01, 3.02, 1, 1, 0.85, Math.PI / 2, 0, 0);
      b.boxB(s * 1.12, 0.16, -0.5, 0.76, 0.14, 5.24, T); b.boxB(s * 1.12, -0.5, -2.9, 0.3, 0.5, 0.5, 0x3d4650);
    }
    b.boxB(0, 0.44, -0.2, 3.1, 0.14, 5.6, M); for (let k = -5; k <= 5; k++) b.boxB(0, 0.58, -0.2 + k * 0.5, 3.0, 0.012, 0.04, 0x6b4a2c);
    b.box(0, 1.12, -2.35, 3.3, 0.08, 1.75, 0x173a78, 0, 0.16); for (const x of [-1.1, 0, 1.1]) b.box(x, 1.17, -2.35, 0.04, 0.02, 1.72, 0xc7d0da, 0, 0.16); for (const x of [-1.5, 1.5]) for (const z of [-3.0, -1.7]) b.boxB(x, 0.55, z, 0.08, 0.5 + (z + 3) * 0.16, 0.08, 0xc7d0da);   // paneles bajos, atrás
    for (const s of [-1, 1]) { b.box(s * 1.62, 0.98, 0.1, 0.62, 0.06, 2.6, 0x173a78, 0, 0, s * -0.32); for (const z of [-1.1, 1.3]) b.boxB(s * 1.5, 0.55, z, 0.06, 0.62, 0.06, 0xc7d0da); }   // y dos alas a los costados
    for (const s of [-1, 1]) for (const z of [1.7, 2.5]) b.boxB(s * 1.42, 0.55, z, 0.06, 0.95, 0.06, 0xe5484d); b.boxB(0, 1.46, 2.5, 2.9, 0.06, 0.06, 0xe5484d); for (const s of [-1, 1]) b.boxB(s * 1.42, 1.46, 2.1, 0.06, 0.06, 0.86, 0xe5484d);
    b.boxB(0, 0.56, 1.62, 0.9, 0.78, 0.36, W); b.box(0, 1.4, 1.52, 0.8, 0.34, 0.05, 0x0d2238, 0, -0.5); b.add(new THREE.TorusGeometry(0.26, 0.04, 6, 16), 0x23262b, 0, 1.24, 1.34, 1, 1, 1, -0.5);   // timón y tablero
    b.add(new THREE.TorusGeometry(0.28, 0.09, 6, 14), 0xff6b35, -1.0, 0.98, 2.56); b.boxB(1.2, 0.56, -1.3, 0.05, 2.5, 0.05, 0xc7d0da);
    const m = b.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.6 })); m.castShadow = true; m.receiveShadow = true;
    const L = this.m = new THREE.Group(); L.add(m);
    this.sinSilueta = () => { if (this.marcada) return; this.marcada = 1; L.traverse(o => { if (!o.isMesh || !o.material.isMaterial) return; o.onBeforeRender = () => { const q = o.material; q.stencilWrite = this.on; q.stencilRef = 1; q.stencilFunc = THREE.AlwaysStencilFunc; q.stencilZPass = THREE.ReplaceStencilOp; }; o.onAfterRender = () => { o.material.stencilWrite = false; }; }); };   // con Capi a bordo, el timón y la bandera no lo pintan de naranja
    const cv = document.createElement('canvas'); cv.width = 96; cv.height = 64; const x = cv.getContext('2d'); for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#1f4fae' : '#ffffff'; x.fillRect(0, i * 64 / 9, 96, 8); } x.fillStyle = '#fff'; x.fillRect(0, 0, 37, 35); x.fillStyle = '#fcd116'; x.beginPath(); x.arc(18, 18, 9, 0, 7); x.fill();
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; this.flag = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.62).translate(-0.48, 0, 0), new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide })); this.flag.position.set(1.2, 2.72, -1.3); this.flag.rotation.y = Math.PI / 2; L.add(this.flag);
    addBody(L, 1.75, { len: 6.6, h: 1.6 }); g.scene.add(L); this.amarrar('lago');
    const el = document.createElement('div'); el.id = 'boteHud'; el.className = 'hidden'; el.innerHTML = '<b>Lancha solar</b><i><em></em></i><span></span><small></small>'; $('hud').appendChild(el); this.el = el; this.em = el.querySelector('em'); this.sp = el.querySelector('span'); this.sm = el.querySelector('small');
  }
  lugar(k) { const m = MUELLES.find(q => q.k === k), s = Math.sign(m.tx - m.x); return { m, x: m.x - s * 2.35, z: m.z, h: s > 0 ? 0 : Math.PI }; }
  amarrar(k) { const p = this.lugar(k); this.muelle = k; this.v = 0; this.h = p.h; this.m.position.set(p.x, LAGO.y, p.z); this.m.rotation.set(0, p.h, 0); }
  // ---- subir y bajar ----
  subir(k) {
    const g = this.g, c = g.capi; if (this.on) return; if (this.muelle !== k) this.amarrar(k);
    this.sinSilueta(); this.on = true; c.goto = null; c.bote = this; c.swimming = false; c.grounded = true; c.vel.set(0, 0, 0); this.distAntes = g.cam.distT; g.cam.distT = Math.max(g.cam.distT, g.cerca(40)); g.cam.yawT = this.h + Math.PI + 0.35; c.pos.copy(this.m.position); g.audio.splash(0.5); this.el.classList.remove('hidden'); this.hud(true);
    if (!this.dicho) { this.dicho = true; g.ui.note('¡A bordo! Manejás la lancha igual que a Capi. Arrimate a un muelle y tocá E (o el cartel) para amarrar. Espacio: bocina.', 8); }
  }
  bajar(k) {
    const g = this.g, c = g.capi; if (!this.on) return; const { m } = this.lugar(k), s = Math.sign(m.tx - m.x); this.soltar(); this.amarrar(k); c.teleport(m.x + s * 2.2, m.z); c.heading = s > 0 ? Math.PI / 2 : -Math.PI / 2; g.cam.target.set(c.pos.x, c.pos.y + 1.5, c.pos.z);
    if (!this.visto.has(k)) { this.visto.add(k); }
    g.audio.click(); if (this.onBajar) this.onBajar(k);
  }
  soltar() { const g = this.g; this.on = false; g.capi.bote = null; this.v = 0; this.el.classList.add('hidden'); if (this.distAntes) { g.cam.distT = this.distAntes; this.distAntes = null; } }
  reset() { if (this.on) this.soltar(); this.amarrar('lago'); this.bat = 0.85; }
  // ---- ¿se puede navegar ahí? ----
  libre(x, z, m = 0) {
    if (z > -109 || z < B.minZ + 4 || x < B.minX + 6 || x > B.maxX - 5) return false; const lim = LAGO.y - 0.75;
    for (const [a, b] of m ? [[0, 0], [1.6 + m, 0], [-1.6 - m, 0], [0, 1.6 + m], [0, -1.6 - m]] : [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) if (terrainH(x + a, z + b) > lim) return false;
    if (Math.hypot(x - RUINAS[0], z - RUINAS[1]) < RUINAS[2] + m) return false;
    for (const q of MUELLES) { const x0 = Math.min(q.x, q.tx), x1 = Math.max(q.x, q.tx); if (x > x0 - 1.7 - m && x < x1 + 1.7 + m && Math.abs(z - q.z) < (Math.abs(x - q.x) < 5 ? 4.2 : 2.8) + m) return false; }
    if (Math.abs(x - FLOTAN[0]) < FLOTAN[2] + 1.8 + m && Math.abs(z - FLOTAN[1]) < FLOTAN[3] + 1.8 + m) return false;
    for (const r of REGLAS) if (Math.hypot(r.x - x, r.z - z) < 1.6 + m) return false;
    for (const p of [-289, -299.5, -310]) if (Math.abs(x - PUENTE_ARAPEY.x) < 3 && Math.abs(z - p) < 2 + m * 0.5) return false;
    const V = this.g.vida; if (V && V.boats) for (const q of V.boats) if (Math.hypot(q.g.position.x - x, q.g.position.z - z) < 4) return false;
    return true;
  }
  // camino por agua hasta un punto, rodeando islas, muelles y orillas (grilla de 4 m; se rehace si cambió el nivel del lago)
  ruta(x, z) {
    const S = 4, X0 = B.minX, Z0 = B.minZ, NX = Math.ceil((B.maxX - X0) / S), NZ = Math.ceil((-108 - Z0) / S), key = Math.round(LAGO.y * 5); if (this.rk !== key) { this.rk = key; this.rm = new Uint8Array(NX * NZ); }
    const M = this.rm, cx = c => X0 + (c % NX + 0.5) * S, cz = c => Z0 + (Math.floor(c / NX) + 0.5) * S, ok = c => { if (!M[c]) M[c] = this.libre(cx(c), cz(c), 0.8) ? 1 : 2; return M[c] === 1; };
    const cerca = (px, pz) => { const i0 = Math.floor((px - X0) / S), j0 = Math.floor((pz - Z0) / S); for (let r = 0; r < 40; r++) { let b = -1, bd = 1e9; for (let j = Math.max(0, j0 - r); j <= Math.min(NZ - 1, j0 + r); j++) for (let i = Math.max(0, i0 - r); i <= Math.min(NX - 1, i0 + r); i++) { if (Math.max(Math.abs(i - i0), Math.abs(j - j0)) !== r) continue; const c = j * NX + i; if (!ok(c)) continue; const d = (cx(c) - px) ** 2 + (cz(c) - pz) ** 2; if (d < bd) { bd = d; b = c; } } if (b >= 0) return b; } return -1; };
    const p = this.g.capi.pos, a = cerca(p.x, p.z), f = cerca(x, z); if (a < 0 || f < 0) return null; if (a === f) return [{ x: cx(f), z: cz(f) }];
    const G = new Map([[a, 0]]), de = new Map(), cerr = new Set(), fi = f % NX, fj = Math.floor(f / NX), H = [[0, a]]; let hay = false;
    const push = e => { H.push(e); let i = H.length - 1; while (i > 0) { const q = (i - 1) >> 1; if (H[q][0] <= H[i][0]) break; [H[q], H[i]] = [H[i], H[q]]; i = q; } }, pop = () => { const t = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (;;) { const u = i * 2 + 1, v = u + 1; let m = i; if (u < H.length && H[u][0] < H[m][0]) m = u; if (v < H.length && H[v][0] < H[m][0]) m = v; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } } return t; };
    while (H.length) { const c = pop()[1]; if (cerr.has(c)) continue; cerr.add(c); if (c === f) { hay = true; break; } const i = c % NX, j = Math.floor(c / NX);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= NX || nj >= NZ) continue; const k = nj * NX + ni; if (cerr.has(k) || !ok(k) || (di && dj && (!ok(j * NX + ni) || !ok(nj * NX + i)))) continue; const q = G.get(c) + (di && dj ? 1.414 : 1); if (q < (G.get(k) ?? 1e9)) { G.set(k, q); de.set(k, c); push([q + Math.hypot(ni - fi, nj - fj), k]); } } }
    if (!hay) return null; const L = []; for (let c = f; c !== undefined; c = de.get(c)) L.push({ x: cx(c), z: cz(c) }); L.reverse();
    const recto = (u, v) => { const n = Math.ceil(Math.hypot(v.x - u.x, v.z - u.z) / 1.5); for (let q = 1; q < n; q++) if (!this.libre(u.x + (v.x - u.x) * q / n, u.z + (v.z - u.z) * q / n, 0.5)) return false; return true; }, out = []; let i = 0; while (i < L.length - 1) { let j = Math.min(L.length - 1, i + 30); while (j > i + 1 && !recto(L[i], L[j])) j -= 1; out.push(L[j]); i = j; } return out;
  }
  get cerca() { const c = this.g.capi.pos; let b = null, d = 9; for (const m of MUELLES) { const q = Math.hypot(m.x - c.x, m.z - c.z); if (q < d) { d = q; b = m; } } return b; }
  // ---- manejo: lo llama Capi en cada cuadro cuando está a bordo ----
  mover(dt, wx, wz) {
    const g = this.g, c = g.capi, p = c.pos, w = Math.hypot(wx, wz), G = g.grid, sol = G.sun() * (1 - 0.65 * G.cloud);
    // la batería se gasta andando y se carga con el sol; vacía, la lancha sigue, pero despacito
    this.bat = clamp(this.bat + dt * (sol * 0.012 - Math.abs(this.v) / VMAX * 0.011), 0, 1); const k = this.bat > 0.06 ? 1 : 0.38;
    if (w > 0.05) { const a = angDiff(this.h, Math.atan2(wx, wz)); this.h += clamp(a, -1.5 * dt, 1.5 * dt); this.v = damp(this.v, VMAX * k * w * Math.max(0.12, Math.cos(a)), 1.5, dt); this.rol = damp(this.rol || 0, -a * 0.1 * Math.min(1, this.v / 8), 3, dt); }
    else { this.v = damp(this.v, 0, 0.9, dt); this.rol = damp(this.rol || 0, 0, 3, dt); }
    const sx = Math.sin(this.h), cz = Math.cos(this.h), d = this.v * dt; let nx = p.x + sx * d, nz = p.z + cz * d;
    if (!this.libre(nx, nz)) {   // toca fondo o un muelle: resbala a lo largo, y si no puede, frena
      let ok = false; for (const a of [0.45, -0.45, 0.9, -0.9, 1.35, -1.35]) { const ax = p.x + Math.sin(this.h + a) * d * 0.7, az = p.z + Math.cos(this.h + a) * d * 0.7; if (this.libre(ax, az)) { nx = ax; nz = az; ok = true; break; } }
      if (!ok) { nx = p.x; nz = p.z; if (this.v > 5) { g.audio.noise(0.12, 0.12, 'lowpass', 300); g.fx.splash(p.x + sx * 3, LAGO.y + 0.1, p.z + cz * 3, 8); } }
      this.v *= Math.exp(-(ok ? 1.5 : 4) * dt);
      if (!this.libre(p.x, p.z)) for (let r = 1; r < 14; r++) { let ok = false; for (let q = 0; q < 12; q++) { const a = q * Math.PI / 6; if (this.libre(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r)) { nx = p.x + Math.sin(a) * Math.min(r, 6 * dt); nz = p.z + Math.cos(a) * Math.min(r, 6 * dt); ok = true; break; } } if (ok) break; }
    }
    c.vel.set((nx - p.x) / dt, 0, (nz - p.z) / dt); p.x = nx; p.z = nz; c.heading = this.h;
    if (c.goto) { this.atasco = this.v < 1.2 ? (this.atasco || 0) + dt : 0; if (this.atasco > 2.5) { c.goto = null; this.atasco = 0; } }
    const u = this.t += dt, y = LAGO.y + Math.sin(u * 1.5) * 0.05; p.y = y + 0.58; const L = this.m; L.position.set(p.x - sx * 0.55, y, p.z - cz * 0.55); L.rotation.set(-Math.min(0.07, this.v * 0.004) + Math.sin(u * 1.2) * 0.012, this.h, this.rol + Math.sin(u * 0.9) * 0.018, 'YXZ');
    // estela
    if (this.v > 2) { const F = g.fx.soft, n = this.v * 1.6 * dt; for (const s of [-1, 1]) if (Math.random() < n) F.emit(p.x - sx * 3.3 + cz * s * 1.15, LAGO.y + 0.08, p.z - cz * 3.3 - sx * s * 1.15, cz * s * 1.5 - sx * 0.4, 0, -sx * s * 1.5 - cz * 0.4, 1.3 + Math.random(), 0.12 + Math.random() * 0.25, 0.4 + Math.random() * 0.9, 0xffffff, 0.45, 0, 0.6); if (Math.random() < n * 0.6) { const s = Math.random() < 0.5 ? -1 : 1; F.emit(p.x + sx * 2.6 + cz * s * 1.1, LAGO.y + 0.12, p.z + cz * 2.6 - sx * s * 1.1, cz * s * 1.8, 0.5, -sx * s * 1.8, 0.7, 0.2, 0.55, 0xffffff, 0.7, 2, 0.5); } }
    if ((this.t0 -= dt) <= 0) { this.t0 = 0.3; this.hud(); }
  }
  bocina() { this.g.audio.tone(233, 0.5, 'triangle', 0.09); this.g.audio.tone(311, 0.5, 'triangle', 0.07); }
  hud() {
    const G = this.g.grid, sol = G.sun() * (1 - 0.65 * G.cloud), q = Math.round(this.bat * 100); this.em.style.width = q + '%'; this.em.style.background = q > 40 ? '#57e389' : q > 12 ? '#ffc93c' : '#ff7a4d';
    this.sp.textContent = q + ' %'; this.sm.textContent = `${this.bat <= 0.06 ? 'sin carga: despacito' : sol > 0.35 ? 'cargando con el sol' : sol > 0.02 ? 'poco sol' : 'sin sol: usa la batería'}`;
  }
  update(dt) {
    if (this.on) return; const u = this.t += dt, L = this.m; L.position.y = LAGO.y + Math.sin(u * 1.3) * 0.05; L.rotation.z = Math.sin(u * 0.9) * 0.02; L.rotation.x = 0; this.bat = Math.min(1, this.bat + dt * 0.01);
    this.flag.rotation.y = Math.PI / 2 + Math.sin(u * 2.4) * 0.18;
  }
}
void ISLAS;
