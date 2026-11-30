// Rastro de chispitas: una fila de lucecitas celestes marca el camino hacia el objetivo de la misión, así los más chicos
// no se pierden. Cada chispita suena una nota más aguda que la anterior; con cien se desbloquea el traje de liniero.
// Cada objetivo trae una cantidad fija de chispitas: si Capi se aparta, el rastro se vuelve a dibujar desde donde
// está, pero con las que faltan juntar (no se pueden juntar infinitas yendo y viniendo).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const $ = id => document.getElementById(id);
const KEY = 'capi-chispitas', GOAL = 100, PER = 24, STEP = 2.6, POOL = 30;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const SCALE = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93];   // pentatónica: suena bien en cualquier orden

export class Chispitas {
  constructor(g) {
    this.g = g; this.t = 0; this.scan = 0; this.key = null; this.left = {}; this.list = []; this.streak = 0; this.streakT = 0; this.hudT = 0;
    try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); this.n = (d && d.n) || 0; } catch (e) { this.n = 0; }
    // lucecita de dos rombos cruzados, chiquita y celeste (distinta de las chispas de saber, que son estrellas amarillas)
    const geo = mergeGeometries([new THREE.OctahedronGeometry(0.2, 0).scale(0.7, 1.2, 0.7), new THREE.OctahedronGeometry(0.2, 0).scale(1.2, 0.7, 0.7)]);
    const mat = new THREE.MeshBasicMaterial({ color: 0x8ff3ff, fog: false });
    this.pool = []; for (let i = 0; i < POOL; i++) { const m = new THREE.Mesh(geo, mat); m.visible = false; m.userData.noPaint = true; g.scene.add(m); this.pool.push(m); }
  }
  save() { if (this.g.kioskCfg) return; try { localStorage.setItem(KEY, JSON.stringify({ n: this.n })); } catch (e) { /* sin almacenamiento */ } }
  reset() { this.key = null; this.left = {}; this.clear(); if (this.g.kioskCfg) this.n = 0; }
  wipe() { this.n = 0; try { localStorage.removeItem(KEY); } catch (e) { /* sin almacenamiento */ } }
  clear() { this.list = []; for (const m of this.pool) m.visible = false; }
  done() { return this.n >= GOAL; }
  // Objetivo más cercano de la misión (los anillos amarillos del minimapa)
  target() {
    const c = this.g.capi.pos; let best = null, bd = 1e9;
    for (const it of this.g.world.interList) { if (!it.target || it.state === 'locked') continue; const d = Math.hypot(it.x - c.x, it.z - c.z); if (d < bd) { bd = d; best = it; } }
    return best ? { it: best, d: bd } : null;
  }
  build(tg) {
    const g = this.g, c = g.capi.pos, w = g.world, it = tg.it; this.clear();
    const left = this.left[it.id] ?? (this.left[it.id] = PER); if (left <= 0 || tg.d < 9) return;
    const path = c.x < 1000 && it.x < 1000 && g.capi.nav ? g.capi.nav.find(c.x, c.z, it.x, it.z) : null;
    const pts = [{ x: c.x, z: c.z }].concat(path && path.length ? path : [{ x: it.x, z: it.z }]);
    let run = 0, next = 3.4;
    for (let i = 1; i < pts.length && this.list.length < Math.min(left, POOL); i++) {
      const a = pts[i - 1], b = pts[i], L = Math.hypot(b.x - a.x, b.z - a.z);
      while (next <= run + L && this.list.length < Math.min(left, POOL)) {
        const k = (next - run) / L, x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k;
        if (Math.hypot(it.x - x, it.z - z) < 4) { i = pts.length; break; }
        const m = this.pool[this.list.length], y0 = Math.max(w.groundAt(x, z), w.waterAt(x, z)) + 0.85; m.position.set(x, y0, z); m.visible = true;
        this.list.push({ m, x, z, y0, alive: true, ph: this.list.length * 0.45 });
        next += STEP;
      }
      run += L;
    }
  }
  collect(s) {
    const g = this.g; s.alive = false; s.m.visible = false; this.n++; this.left[this.key] = Math.max(0, (this.left[this.key] ?? PER) - 1); this.save();
    this.streak = this.streakT > 0 ? this.streak + 1 : 0; this.streakT = 1.6;
    const m = SCALE[Math.min(SCALE.length - 1, this.streak)]; g.audio.tone(mtof(m), 0.16, 'triangle', 0.07); g.audio.tone(mtof(m + 12), 0.1, 'sine', 0.025, 0.02);
    g.fx.sparks(s.x, s.y0, s.z, 6, 0x8ff3ff);
    this.hud();
    if (this.n === GOAL) {
      g.audio.fanfare(); g.capi.celebrate && g.capi.celebrate(1.5);
      g.ui.toast('¡CIEN CHISPITAS!', 'Nuevo traje en el vestuario: Liniero', 4);
      g.extras.fact('Traje de liniero', 'Los linieros trabajan en las líneas eléctricas: suben a las torres con casco, arnés y guantes que aíslan la electricidad. Ya lo tenés en el vestuario.', 9);
    }
  }
  hud() { const e = $('chisN'); if (!e) return; e.innerHTML = `<i aria-hidden="true">✦</i> ${this.n}${this.n < GOAL ? `<small>/${GOAL}</small>` : ''}`; e.classList.remove('hidden'); this.hudT = 2.5; }
  update(dt, on) {
    this.t += dt; this.streakT -= dt;
    if ((this.hudT -= dt) <= 0) { const e = $('chisN'); if (e && !e.classList.contains('hidden')) e.classList.add('hidden'); }
    const g = this.g;
    if (!on) { if (this.list.length) this.clear(); return; }
    const c = g.capi.pos;
    if ((this.scan -= dt) <= 0) {
      this.scan = 1.2; const tg = this.target();
      if (!tg) { if (this.list.length) this.clear(); this.key = null; }
      else {
        const alive = this.list.filter(s => s.alive), far = !alive.length || Math.min(...alive.map(s => Math.hypot(s.x - c.x, s.z - c.z))) > 16;
        if (tg.it.id !== this.key || (far && tg.d > 9)) { this.key = tg.it.id; this.build(tg); }
      }
    }
    for (const s of this.list) {
      if (!s.alive) continue;
      s.m.rotation.y = this.t * 2.4 + s.ph; s.m.position.y = s.y0 + Math.sin(this.t * 3 + s.ph) * 0.12;
      if (Math.hypot(s.x - c.x, s.z - c.z) < 1.15 && Math.abs(s.y0 - 0.85 - c.y) < 2.2) this.collect(s);
    }
  }
}
