// El final con lo tuyo: Salto de noche, visto desde el aire y a oscuras. Cada cosa que el jugador arregló en la historia prende su
// parte de la ciudad de verdad —ventanas, faroles y la luz que cae en la calle—, y con la hora pico se prende todo.
import * as THREE from 'three';
import { POS } from './terrain.js';
import { lampU } from './luz.js';
import { JUEGOS } from './juegos.js';
import { PISTAS } from './pistas.js';
import { clamp, damp } from './util.js';

const $ = id => document.getElementById(id);
// qué se arregló, qué se prende: centro y radio de las luces, desde dónde se mira y qué juegos cuentan
const PASOS = {
  viento: { t: 'Plantaste el parque y soltaste los frenos', tc: 'Soltaste el freno y el parque volvió a girar', s: 'El viento prende el Barrio Jardín', linea: 'eolica', luces: [[52, 0, 34], [14, -2, 27]], mira: [32, 0], D: 74, yaw: 0.5, j: ['juego:parque', 'pista:viento'] },
  rio: { t: 'Le abriste camino al agua', s: 'La represa prende el Barrio Norte', linea: 'hidro', luces: [[-118, -98, 44], [-46, 4, 27]], mira: [-82, -30], D: 138, yaw: 0.16, j: ['juego:zanja', 'pista:agua'] },
  sol: { t: 'Guardaste el sol en las baterías', s: 'El mediodía ilumina Energimundo de noche', linea: 'solar', luces: [[24, -74, 34], [-44, -76, 40]], mira: [-14, -72], D: 82, yaw: -0.15, j: ['juego:techo', 'pista:sol'] },
  urbano: { t: 'Prendiste la caldera y tendiste la línea', s: 'La biomasa prende la Terminal y sus ómnibus', linea: 'biomasa', luces: [[60, 60, 30], [-14, 64, 25]], mira: [20, 60], D: 78, yaw: 0.35, j: ['juego:linea', 'juego:caldera', 'pista:biomasa'] },
  ahorro: { t: 'Encontraste los consumos escondidos', s: 'El Barrio Sur tiene la misma luz con menos energía', luces: [[-26, 122, 34]], mira: [-26, 112], D: 62, yaw: 0.25, j: ['juego:escondidos', 'pista:noche'] },
  tormenta: { t: 'Arreglaste la línea después de la sudestada', s: 'La luz vuelve al hospital y a la costa', luces: [[-72, 6, 24], [-88, 44, 30]], mira: [-76, 26], D: 66, yaw: 0.75, j: ['juego:poste', 'juego:grua', 'pista:red'] },
  transicion: { t: 'Acomodaste las horas de la cuadra', s: 'Los autos cargan de madrugada, con el viento que sobra', luces: [[30, 118, 46], [-50, 96, 26]], mira: [4, 108], D: 84, yaw: 0.1, j: ['juego:dia'] },
  pico: { t: 'Mantuviste el pulso en la hora pico', s: 'Y Salto entero brilla con energía renovable', luces: [[-40, 40, 330]], mira: [-34, 26], D: 158, yaw: 0.42, fin: 1, j: ['juego:frecuencia'] }
};
const nombre = k => k.startsWith('juego:') ? JUEGOS[k.slice(6)].nombre : PISTAS[k.slice(6)].nombre;
export class Vista {
  constructor(g, done) {
    this.g = g; this.done = done; const M = g.missions, G = g.grid; const cap1 = M.mode === 'larga' && M.phase === 4, L0 = cap1 ? M.seq.slice(0, 4) : M.seq.slice(M.desde || 0); this.P = L0.filter(k => PASOS[k]).map(k => ({ k, ...PASOS[k] }));   /* al cerrar el capítulo 1, solo lo de ese capítulo */ this.i = -1; this.t = 0; this.L = []; this.pos = new THREE.Vector3(POS.stage[0], 6, POS.stage[1]); this.D = 30; this.yaw = 0.2; this.pit = 0.42; this.k = 0;
    this.ant = { hour: G.hour, rate: G.clockRate, hold: G.holdAt, fw: M.fw, n: M.fwNorth }; G.hour = 21.6; G.clockRate = 0; G.holdAt = null; M.fw = 0; g.capi.dancing = false;
    for (let i = 0; i < 16; i++) lampU.uV.value[i].set(0, 0, -20); lampU.uVM.value = 1; g.cam.inspect = null;
    if (!cap1) for (const k of M.seq.slice(0, M.desde || 0)) for (const [x, z, R] of (PASOS[k] || { luces: [] }).luces) this.L.push({ x, z, R, r: R, e: -1 });   // lo que otro día (u otra persona) ya prendió
    const e = $('vista'); e.classList.remove('hidden'); $('viDots').innerHTML = this.P.map(() => '<i></i>').join(''); $('viT').textContent = 'La ciudad está a oscuras…'; $('viS').textContent = 'Mirá todo lo que arreglaste'; $('viR').textContent = ''; $('viFoto').classList.add('hidden'); this.golpe = ev => { if (ev.type === 'keydown' && !['Space', 'Enter', 'KeyE', 'Escape'].includes(ev.code)) return; ev.preventDefault(); ev.stopPropagation(); if (this.t > 0.7) this.sigue(ev.code === 'Escape'); }; e.addEventListener('pointerdown', this.golpe); window.addEventListener('keydown', this.golpe, true);
  }
  // el próximo arreglo: la cámara viaja, la energía corre por la línea y la luz se abre como una onda
  sigue(ya) {
    if (this.fin) return; const g = this.g; if (ya || this.i >= this.P.length - 1) { if (!ya && this.t < 1.6) return; return this.cierra(); } const p = this.P[++this.i]; this.t = 0; for (const l of this.L) l.r = l.R; this.ya = false; if (p.linea && g.world.surge) g.world.surge(p.linea);
    [...$('viDots').children].forEach((e, i) => { e.className = i < this.i ? 'on' : i === this.i ? 'on ya' : ''; }); const b = $('viCaja'); b.classList.remove('va'); void b.offsetWidth; b.classList.add('va'); $('viT').textContent = g.missions.short && p.tc || p.t; $('viS').textContent = p.s;
    const R = g.missions.logros || {}, q = p.j.filter(j => R[j]).sort((a, c) => R[c] - R[a])[0]; $('viR').textContent = q ? `${nombre(q)}: ${R[q]} ${R[q] === 1 ? 'rayo' : 'rayos'} de 3` : '';
    const O = g.obras ? g.obras.d : {}, f = O[q] ? q : p.j.find(j => O[j]), im = $('viFoto'); im.classList.toggle('hidden', !f); if (f) im.src = O[f].i;   // la foto de lo que hizo en ese lugar
  }
  get largo() { const p = this.P[this.i]; return this.i < 0 ? 2.6 : p.fin ? 6 : 3; }
  // la llama main.js en cada cuadro, después de mover su cámara. Devuelve la inclinación
  camara(cam, dt) {
    this.t += dt; const p = this.P[this.i], g = this.g; if (this.t > this.largo && !this.fin) this.sigue(); if (this.fin && this.fin !== 2 && (this.tf -= dt) <= 0) { this.fin = 2; this.done(); }
    const v = this.i < 0 ? 0.9 : 1.75, gx = p ? p.mira[0] : POS.stage[0], gz = p ? p.mira[1] : POS.stage[1] - 4, D = (p ? p.D : 96) * clamp(1.25 / (g.camera.aspect || 1.6), 1, 1.8); this.pos.x = damp(this.pos.x, gx + Math.sin(this.yaw) * D * 0.12, v, dt); this.pos.z = damp(this.pos.z, gz + Math.cos(this.yaw) * D * 0.12, v, dt); this.pos.y = damp(this.pos.y, 3, v, dt); this.D = damp(this.D, D, v * 0.9, dt); this.yaw = damp(this.yaw, (p ? p.yaw : 0.3) + this.t * 0.035, 1.3, dt); this.pit = damp(this.pit, p && p.fin ? 0.5 : 0.62, 1.2, dt);
    if (p && !this.ya && this.t > 0.95) { this.ya = true; p.luces.forEach(([x, z, R], i) => { this.L.push({ x, z, R, r: -2, e: i * 0.35 }); g.fx.sparks(x, 6, z, 40, 0xffd84a); }); g.audio.so.s(p.fin ? 'gano' : 'casa', { r: 0.84 + this.i * 0.07 }); if (p.fin) { g.missions.fw = 40; g.missions.fwNorth = false; g.confetti && g.confetti(70); } }
    this.L.forEach((l, i) => { if ((l.e -= dt) < 0) l.r += Math.min((l.R - l.r) * 2.1, l.R > 200 ? 95 : 40) * dt; lampU.uV.value[Math.min(i, 15)].set(l.x, l.z, l.r); }); this.k = damp(this.k, p ? (this.i + 1) / this.P.length : 0.05, 1.5, dt);
    cam.target.copy(this.pos); cam.dist = this.D; cam.yaw = cam.yawT = this.yaw; return this.pit;
  }
  sonido() { return { tema: 'sol', k: this.k, capa: this.i < 0 ? 0 : this.P[this.i].fin ? 2 : 1 }; }
  cierra() { if (this.fin) return; this.fin = 1; this.tf = 0.55; $('fadeTxt').textContent = ''; $('fade').classList.add('on'); }
  // deja todo como estaba
  suelta() { const G = this.g.grid, a = this.ant, e = $('vista'); lampU.uVM.value = 0; G.hour = a.hour; G.clockRate = a.rate; G.holdAt = a.hold; this.g.missions.fw = a.fw; this.g.missions.fwNorth = a.n; e.classList.add('hidden'); e.removeEventListener('pointerdown', this.golpe); window.removeEventListener('keydown', this.golpe, true); $('fade').classList.remove('on'); }
}
