// Limpieza de paneles: con los días, el polvo se junta sobre las matrices del parque solar y producen menos.
// Junto al inversor hay una manguera: Capi la agarra, apunta y riega (Espacio, o el botón Rociar). Cada mancha que
// limpia devuelve un poco de producción, y el panel de red lo muestra. La lluvia limpia en parte.
// Las manchas son una sola malla con instancias que siguen la inclinación de cada fila (los seguidores giran).
import { tac } from './tactil.js';
import * as THREE from 'three';
import { Batch } from './world.js';
import { clamp, angDiff } from './util.js';
import { POS } from './terrain.js';

const $ = id => document.getElementById(id);
const L = (who, text) => ({ who, text });
export const REEL = [13.5, -74.6];
const PX = [-1.1, 0, 1.1], PZ = [-4, -1.33, 1.33, 4], REACH = 34, LOSS = 0.2;
const _m = new THREE.Matrix4(), _l = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();

export function buildReel(w) {
  const [x, z] = REEL, y = w.groundAt(x, z), b = new Batch();
  b.boxB(x - 0.55, y, z, 0.12, 1.2, 0.5, 0x8c949c); b.boxB(x + 0.55, y, z, 0.12, 1.2, 0.5, 0x8c949c);
  b.cyl(x, y + 0.85, z, 0.5, 0.5, 0.9, 0x2f8f4e, 14, 0, 0, Math.PI / 2); b.cyl(x, y + 0.85, z, 0.14, 0.14, 1.2, 0xc9d1d9, 8, 0, 0, Math.PI / 2);
  b.boxB(x + 0.9, y, z + 0.3, 0.1, 1.0, 0.1, 0x8c949c); b.box(x + 0.9, y + 0.95, z + 0.3, 0.3, 0.12, 0.12, 0xd62828);   // canilla
  const m = b.mesh(w.mats.solid); m.castShadow = true; w.scene.add(m);
  w.addCircle(x, z, 0.9); w.addInter('limpieza:manguera', x, z + 1.2, { console: false, y, h: 2.4, r: 2.4 });
}

export class Limpieza {
  constructor(g) {
    this.g = g; this.on = false; this.spray = false; this.t = 0; this.warnDay = -1; this.prevOn = [];
    const w = g.world, A = w.solarArrays || [];
    // Manchas de polvo: un disco irregular, chato
    const geo = new THREE.CircleGeometry(0.62, 9); const p = geo.attributes.position;
    for (let i = 1; i < p.count; i++) { const k = 0.75 + 0.5 * Math.abs(Math.sin(i * 2.7)); p.setXY(i, p.getX(i) * k, p.getY(i) * k * 0.85); }
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ flatShading: true, roughness: 1 }); mat.userData.noPaint = true;
    this.patches = [];
    A.forEach((arr, ai) => arr.rows.forEach((row, ri) => { for (const lx of PX) for (const lz of PZ) this.patches.push({ ai, row, lx: lx + (Math.random() - 0.5) * 0.3, lz: lz + (Math.random() - 0.5) * 0.6, d: 0.15 + Math.random() * 0.3, r: Math.random() * 6, c: 0.85 + Math.random() * 0.3 }); }));
    this.mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, this.patches.length)); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.userData.noPaint = true;
    this.patches.forEach((q, i) => this.mesh.setColorAt(i, _c.setRGB(0.6 * q.c, 0.5 * q.c, 0.36 * q.c)));
    g.scene.add(this.mesh);
    // Manguera: una línea del carretel a la mano de Capi, y la lanza en la mano
    this.hose = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 14 }, () => new THREE.Vector3())), new THREE.LineBasicMaterial({ color: 0x2b2d33 }));
    this.hose.frustumCulled = false; this.hose.visible = false; g.scene.add(this.hose);
    const nb = new Batch(); nb.cyl(0, 0, 0, 0.05, 0.07, 0.5, 0x2f8f4e, 8, Math.PI / 2, 0, 0); nb.cyl(0, 0, 0.3, 0.035, 0.05, 0.14, 0xffc420, 8, Math.PI / 2, 0, 0);
    this.nozzle = nb.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, flatShading: true })); this.nozzle.visible = false; g.scene.add(this.nozzle);
    const bs = $('bSpray');
    if (bs) { const on = e => { e.preventDefault(); this.spray = true; }, off = () => { this.spray = false; }; bs.addEventListener('pointerdown', on); bs.addEventListener('pointerup', off); bs.addEventListener('pointercancel', off); bs.addEventListener('pointerleave', off); }
    const bd = $('bHoseDrop'); if (bd) bd.onclick = () => this.drop();
    this.place();
  }
  reset() { this.drop(true); for (const q of this.patches) q.d = 0.15 + Math.random() * 0.3; this.prevOn = []; this.warnDay = -1; }
  dust(ai) { let s = 0, n = 0; for (const q of this.patches) if (q.ai === ai) { s += q.d; n++; } return n ? s / n : 0; }
  clean() { return 1 - this.patches.reduce((s, q) => s + q.d, 0) / Math.max(1, this.patches.length); }
  describe(id) { return id === 'limpieza:manguera' ? { state: 'ok', label: this.on ? 'Dejar la manguera' : 'Agarrar la manguera para limpiar los paneles' } : null; }
  interact(id) {
    if (id !== 'limpieza:manguera') return false;
    if (this.on) { this.drop(); return true; }
    const g = this.g, pct = Math.round(this.clean() * 100);
    this.on = true; this.hose.visible = this.nozzle.visible = true; document.body.classList.add('hoseOn'); g.audio.click();
    if (!this.told) { this.told = true; g.ui.dialog([L('capi', `Los paneles están limpios en un ${pct} %. El polvo tapa la luz: con menos sol en las celdas, producen menos.`), L('capi', 'Camino para apuntar y tiro el agua en chorros cortos. La manguera llega hasta todas las filas.')]); }
    return true;
  }
  drop(quiet) {
    if (!this.on) return; this.on = false; this.spray = false; this.hose.visible = this.nozzle.visible = false; document.body.classList.remove('hoseOn');
    const h = $('hoseHud'); if (h) h.classList.add('hidden');
    if (!quiet) this.g.ui.note('Manguera de vuelta en su carretel.', 2.5);
  }
  key(code, down) { if (!this.on) return false; if (code === 'Space') { this.spray = down; return true; } return false; }
  // Ubica cada mancha sobre su fila (que se inclina siguiendo al sol)
  place() {
    let i = 0;
    for (const q of this.patches) {
      const s = q.d > 0.03 ? 0.35 + 0.75 * q.d : 0.0001;
      _l.compose(_p.set(q.lx, 0.062, q.lz), _q.setFromEuler(_e.set(0, q.r, 0)), _s.set(s, 1, s));
      q.row.updateMatrixWorld(); _m.multiplyMatrices(q.row.matrixWorld, _l); this.mesh.setMatrixAt(i++, _m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  update(dt, st, play) {
    const g = this.g, G = g.grid, w = g.world; this.t += dt;
    // el polvo se junta con las horas; la lluvia lo baja; al encender una matriz (el minijuego) queda limpia
    const gh = dt * (G.clockRate || 0), rain = w.storm || 0;
    for (const q of this.patches) { q.d = clamp(q.d + gh * (rain > 0.3 ? -0.09 * rain : 0.0065), 0, 1); }
    G.solar.a.forEach((u, ai) => { const on = u.on && !u.fault; if (on && this.prevOn[ai] === false) for (const q of this.patches) if (q.ai === ai) q.d = 0; this.prevOn[ai] = on; });
    G.solar.dust = (G.solar.dust || [0, 0, 0, 0]).map((_, ai) => this.dust(ai) * LOSS);   // fracción que pierde cada matriz
    // aviso, una vez por día de juego, si alguna matriz encendida está muy sucia
    const dirty = G.solar.a.some((u, ai) => u.on && !u.fault && this.dust(ai) > 0.45);
    if (play && dirty && !this.on && G.sun() > 0.3 && this.warnDay !== Math.floor(G.t / 480)) { this.warnDay = Math.floor(G.t / 480); g.ui.note('Los paneles del parque solar juntaron polvo y producen menos. Hay una manguera junto al inversor.', 6); }
    if ((this.pt = (this.pt || 0) - dt) <= 0) { this.pt = 0.05; this.place(); }
    if (!this.on) return;
    const c = g.capi.pos, hd = g.capi.heading, [rx, rz] = REEL, ry = w.groundAt(rx, rz) + 0.85;
    const hx = c.x + Math.sin(hd) * 0.55 + Math.cos(hd) * 0.35, hz = c.z + Math.cos(hd) * 0.55 - Math.sin(hd) * 0.35, hy = c.y + 1.15;
    this.nozzle.position.set(hx, hy, hz); this.nozzle.rotation.set(0, hd, 0);
    // la manguera cuelga en curva del carretel a la mano
    const pos = this.hose.geometry.attributes.position, n = pos.count, span = Math.hypot(hx - rx, hz - rz);
    for (let k = 0; k < n; k++) { const u = k / (n - 1), x = rx + (hx - rx) * u, z = rz + (hz - rz) * u, gy = w.groundAt(x, z) + 0.06; pos.setXYZ(k, x, Math.max(gy, ry + (hy - ry) * u - Math.sin(u * Math.PI) * Math.min(1.2, span * 0.05)), z); }
    pos.needsUpdate = true;
    if (span > REACH) { this.drop(true); g.ui.note('¡La manguera no da para más! Quedó en el carretel: agarrala de nuevo para seguir.', 4); return; }
    const before = this.clean();
    if (this.spray && play) {
      for (let k = 0; k < 4; k++) { const a = hd + (Math.random() - 0.5) * 0.35, sp = 9 + Math.random() * 3; g.fx.soft.emit(hx, hy, hz, Math.sin(a) * sp, 2.2 + Math.random() * 1.5, Math.cos(a) * sp, 0.7, 0.16, 0.42, 0xdff3ff, 0.8, 9, 0.4); }
      if ((this.st = (this.st || 0) - dt) <= 0) { this.st = 0.18; g.audio.noise(0.22, 0.03, 'bandpass', 2600, 0.8); }
      for (let i = 0; i < this.patches.length; i++) {
        const q = this.patches[i]; if (q.d <= 0) continue;
        this.mesh.getMatrixAt(i, _m); _p.setFromMatrixPosition(_m);
        const dx = _p.x - c.x, dz = _p.z - c.z, d = Math.hypot(dx, dz); if (d > 8.5 || d < 0.3) continue;
        if (Math.abs(angDiff(hd, Math.atan2(dx, dz))) > 0.5) continue;
        q.d = Math.max(0, q.d - dt * 1.6 * (1.1 - d / 9)); if (q.d === 0) { g.fx.sparks(_p.x, _p.y + 0.2, _p.z, 4, 0x9fe8ff); g.audio.tone(1500 + Math.random() * 400, 0.05, 'sine', 0.03); }
      }
    }
    const now = this.clean(), h = $('hoseHud');
    if (h) { h.innerHTML = `<b>Manguera · paneles limpios: ${Math.round(now * 100)} %</b><span>Solar: ${G.out.solar.toFixed(1)} MW · ${tac.on ? 'caminá y tocá Rociar · en el carretel la dejás' : '<kbd>Espacio</kbd> regar · <kbd>E</kbd> en el carretel la deja'}</span>`; h.classList.remove('hidden'); }
    if (before < 0.995 && now >= 0.995) { g.audio.fanfare(); g.ui.toast('¡PANELES LIMPIOS!', 'Las cuatro matrices reciben todo el sol', 3); g.capi.celebrate && g.capi.celebrate(1.2);
      g.extras.fact('Polvo en los paneles', 'En el mundo, la suciedad se lleva en promedio entre un 4 y un 7 % de la energía solar. Donde llueve seguido, como acá, mucho menos: la lluvia lava los paneles. En el juego lo exageramos para que se note.', 12); }
  }
}
