// Melodía del viento: en el parque eólico hay una piedra con tres flechas talladas. Tocándolas en la guitarra
// (↓ → ↑), Capi cambia de dónde sopla el viento. Los molinos se dan vuelta solos para quedar de frente al viento
// (sistema de orientación): mientras giran producen menos, y en el panel se ve cómo se recuperan.
// Las nubes, el humo, las ráfagas y el dron siguen la nueva dirección.
import { SG } from './signos.js';
import { T } from './tactil.js';
import * as THREE from 'three';
import { Batch } from './world.js';
import { angDiff } from './util.js';

const $ = id => document.getElementById(id);
const L = (who, text) => ({ who, text });
const KEY = 'capi-viento';
export const PIEDRA = [45.2, 20.6];
const SONG = ['d', 'r', 'u'];                                   // ↓ → ↑
const NOTE = { u: 67, l: 62, r: 71, d: 64 };                   // sol, re, si, mi: cuerdas de la guitarra criolla
const ARROW = { u: '↑', l: '←', r: '→', d: '↓' };
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
// Rosa de los vientos: [nombre, desde dónde sopla (x, z) con el norte hacia −z]
const ROSA = [['NO', 'noroeste', -1, -1], ['N', 'norte', 0, -1], ['NE', 'noreste', 1, -1], ['O', 'oeste', -1, 0], null, ['E', 'este', 1, 0], ['SO', 'suroeste', -1, 1], ['S', 'sur', 0, 1], ['SE', 'sureste', 1, 1]];

export function buildPiedra(w) {
  const [x, z] = PIEDRA, y = w.groundAt(x, z), b = new Batch();
  b.add(new THREE.DodecahedronGeometry(0.9, 0), 0x6f6a63, x, y + 0.35, z, 1.3, 0.55, 1, 0, 0.4, 0);   // base
  b.box(x, y + 1.35, z, 1.5, 1.6, 0.42, 0x8a847b, 0.35);                                                  // la piedra parada
  const s = Math.sin(0.35), c = Math.cos(0.35), face = (dx, dy) => [x + dx * c + 0.22 * s, y + 1.35 + dy, z - dx * s + 0.22 * c];
  // tres flechas grabadas (↓ → ↑), oscuras sobre la cara
  const arrow = (cx, rot) => { const [px, py, pz] = face(cx, 0.05); b.box(px, py, pz, 0.07, 0.42, 0.03, 0x2b2622, 0.35, 0, rot); const [hx, hy, hz] = face(cx + Math.sin(rot) * -0.2, Math.cos(rot) * 0.2 + 0.05); b.box(hx, hy, hz, 0.24, 0.07, 0.03, 0x2b2622, 0.35, 0, rot); };
  arrow(-0.45, Math.PI); arrow(0, -Math.PI / 2); arrow(0.45, 0);
  const [lx, ly, lz] = face(0, 0.62); b.box(lx, ly, lz, 1.2, 0.08, 0.03, 0x2b2622, 0.35);   // una línea arriba, como un pentagrama
  const m = b.mesh(w.mats.solid); m.castShadow = true; m.receiveShadow = true; w.scene.add(m);
  w.addCircle(x, z, 1.1); w.addInter('viento:piedra', x, z, { console: false, y, h: 2.6, r: 2.6 });
  (w.noTrees || (w.noTrees = [])).push([x - 3, x + 3, z - 3, z + 3]);
}

export class Viento {
  constructor(g) {
    this.g = g; this.seq = []; this.mode = null; this.watch = 0; this.fails = 0;
    try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); this.learned = !!(d && d.learned); } catch (e) { this.learned = false; }
    const pad = $('guPad');
    if (pad) for (const k of ['u', 'l', 'r', 'd']) { const bt = pad.querySelector(`[data-n="${k}"]`); if (bt) bt.onclick = () => this.note(k); }
    const ro = $('guRosa');
    if (ro) ROSA.forEach((r, i) => { const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'btn ghost' + (r ? '' : ' mid'); bt.disabled = !r; bt.innerHTML = r ? `<b>${r[0]}</b><small>del ${r[1]}</small>` : `<span aria-hidden="true">${SG.guitarra}</span>`; if (r) bt.onclick = () => this.blow(i); ro.appendChild(bt); });
    const cl = $('guClose'); if (cl) cl.onclick = () => g.extras.close();
    const bg = $('bGuit'); if (bg) bg.onclick = () => this.open();
    this.btn();
  }
  save() { if (this.g.kioskCfg) return; try { localStorage.setItem(KEY, JSON.stringify({ learned: this.learned })); } catch (e) { /* sin almacenamiento */ } }
  reset() { if (this.g.kioskCfg) this.learned = false; this.g.grid.windFix = null; this.watch = 0; this.btn(); const h = $('yawHud'); if (h) h.classList.add('hidden'); }
  btn() { const b = $('bGuit'); if (b) b.classList.toggle('hidden', !this.learned); }
  describe(id) { return id === 'viento:piedra' ? { state: 'ok', label: this.learned ? 'Mirar la piedra del viento' : 'Leer la piedra del viento' } : null; }
  interact(id) {
    if (id !== 'viento:piedra') return false; const g = this.g;
    if (this.learned) { g.ui.dialog([L('capi', 'Las tres flechas de la piedra: abajo, derecha, arriba. Ya me la sé: con la guitarra toco la Melodía del viento.')]); return true; }
    g.ui.dialog([L('capi', 'Una piedra con tres flechas talladas: abajo, derecha, arriba. Arriba tiene una línea, como un pentagrama… ¡es una melodía!'),
      L('capi', 'Voy a probarla con la guitarra. Si es lo que creo, el viento me va a hacer caso.')], () => this.open(true));
    return true;
  }
  open(learn = false) {
    const g = this.g; if (!learn && (!this.learned || g.locked)) return;
    this.mode = learn ? 'learn' : 'play'; this.seq = []; this.fails = 0;
    $('guTitle').textContent = learn ? 'La piedra del viento' : 'Melodía del viento';
    $('guSub').innerHTML = learn ? `Tocá las flechas de la piedra en orden: <b class="guSong">${SONG.map(k => ARROW[k]).join(' ')}</b>` : T('Tocá la melodía con las flechas (o con W A S D).');
    $('guRosaBox').classList.add('hidden'); $('guPadBox').classList.remove('hidden'); this.slots();
    if (g.extras.open) $(g.extras.open).classList.add('hidden'); g.extras.open = 'guit'; $('guit').classList.remove('hidden'); g.audio.click();
  }
  slots(state) { const s = $('guSlots'); if (!s) return; s.innerHTML = [0, 1, 2].map(i => `<span class="${state || ''}">${this.seq[i] ? ARROW[this.seq[i]] : '·'}</span>`).join(''); }
  key(code) {
    const k = { ArrowUp: 'u', KeyW: 'u', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'd', KeyS: 'd' }[code];
    if (k && !$('guPadBox').classList.contains('hidden')) this.note(k);
    const m = /^(?:Digit|Numpad)([1-9])$/.exec(code); if (m && !$('guRosaBox').classList.contains('hidden')) { const i = +m[1] - 1, map = [6, 7, 8, 3, 4, 5, 0, 1, 2]; if (ROSA[map[i]]) this.blow(map[i]); }   // teclado numérico: como la rosa
  }
  note(k) {
    const g = this.g; if (this.seq.length >= 3) return;
    const f = mtof(NOTE[k]); g.audio.tone(f, 0.9, 'triangle', 0.09, 0, f * 0.998, null, 0.002); g.audio.tone(f * 2, 0.35, 'sine', 0.025, 0, null, null, 0.002);
    const bt = $('guPad').querySelector(`[data-n="${k}"]`); if (bt) { bt.classList.add('hit'); setTimeout(() => bt.classList.remove('hit'), 160); }
    this.seq.push(k); this.slots();
    if (this.seq.length < 3) return;
    const ok = this.seq.every((n, i) => n === SONG[i]);
    if (ok) {
      this.slots('ok'); setTimeout(() => {
        [64, 71, 67, 76].forEach((m, i) => g.audio.tone(mtof(m), 1.1, 'triangle', 0.05, 0.12 * i));
        if (!this.learned) { this.learned = true; this.save(); this.btn(); g.ui.toast('¡MELODÍA DEL VIENTO!', 'Tocala cuando quieras con la tecla G', 3.5); g.stats && g.stats.inc && g.stats.inc(g.stats.d, 'viento'); }
        $('guTitle').textContent = 'Melodía del viento'; $('guPadBox').classList.add('hidden'); $('guRosaBox').classList.remove('hidden');
        $('guSub').textContent = '¿De dónde querés que sople el viento? El norte queda arriba, como en el mapa.';
      }, 380);
    } else {
      this.fails++; this.slots('bad'); g.audio.tone(150, 0.25, 'sawtooth', 0.04);
      setTimeout(() => { this.seq = []; this.slots(); if (this.fails >= 2) $('guSub').innerHTML = `Casi. Es la de la piedra: <b class="guSong">${SONG.map(k => ARROW[k]).join(' ')}</b>`; }, 650);
    }
  }
  blow(i) {
    const g = this.g, r = ROSA[i]; if (!r) return;
    const fx = -r[2], fz = -r[3];   // el aire va hacia el lado contrario de donde viene
    g.grid.windFix = Math.atan2(fz, fx); g.extras.close(); g.audio.swell && g.audio.swell(2.2, 0.05, 'bandpass', 500, 0.6, 1400);
    this.watch = 1; this.watchT = 0; this.dirName = r[1];
    g.ui.note(`Ahora el viento sopla del ${r[1]}. Mirá los molinos: se dan vuelta solos para quedar de frente al viento.`, 6);
    const c = g.capi.pos; for (let k = 0; k < 24; k++) { const a = Math.random() * 6.28, d = 2 + Math.random() * 8; g.fx.soft.emit(c.x + Math.cos(a) * d, c.y + 1 + Math.random() * 3, c.z + Math.sin(a) * d, fx * 10, 0.4, fz * 10, 1.2, 0.25, 0.05, 0xffffff, 0.55, 0, 0); }
  }
  // Mientras los molinos giran, un cartel muestra cuántos ya miran al viento y cuánto producen
  update(dt, play) {
    const h = $('yawHud'); if (!h) return;
    if (!this.watch || !play) { if (!h.classList.contains('hidden')) h.classList.add('hidden'); return; }
    const G = this.g.grid, eff = G.yawEff || [], n = eff.length || 5, ok = eff.filter(e => e > 0.97).length, mean = eff.reduce((s, e) => s + e, 0) / n;
    this.watchT += dt;
    h.innerHTML = `<b>Molinos girando hacia el viento</b><span>${ok} de ${n} de frente · producen el ${Math.round(mean * 100)} % de lo que podrían</span>`; h.classList.remove('hidden');
    if (ok === n && this.watchT > 1.5) {
      this.watch = 0; h.classList.add('hidden');
      this.g.extras.fact('Sistema de orientación', 'Una veleta arriba de la góndola mide de dónde viene el viento y unos motores la giran sobre la torre. En la realidad giran despacio, unos 0,3 grados por segundo: dar media vuelta les lleva diez minutos. En el juego lo apuramos.', 12);
    }
  }
}
// Pérdida por desalineación: la potencia cae más o menos con el coseno al cubo del ángulo entre el rotor y el viento
export function yawEffOf(nacYaw, windYaw) { const d = Math.abs(angDiff(nacYaw, windYaw)); return Math.max(0, Math.cos(Math.min(d, Math.PI / 2))) ** 3; }
