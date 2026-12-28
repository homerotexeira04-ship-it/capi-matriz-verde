// Turnos para grupos: cuando varios comparten la pantalla, antes de cada pista o juego un cartel dice a quién le toca.
// Quien juega sigue llevando a Capi por el mapa hasta la próxima actividad, así todos caminan y todos juegan. Si alguien
// se traba y vuelve a entrar, sigue siendo su turno. La hora pico (50 Hz entre todos) es de todo el grupo.
import { MG_NAMES } from './guia.js';

const $ = id => document.getElementById(id);
export const MAXG = 6, COLT = ['#ffc93c', '#4aa8ff', '#57e389', '#ff7a6b', '#c08bff', '#ff9f3f'];
const JUNTOS = 'juego:frecuencia';

export class Turnos {
  constructor(g) { this.g = g; this.set(0); $('tuYa').onclick = () => this.ya(); }
  // n: cuántos son (0 = juega una sola persona); i: a quién le toca
  set(n, i = 0) { this.n = n >= 2 ? Math.min(MAXG, n) : 0; this.i = this.n ? i % this.n : 0; this.libre = true; this.sig = null; this.todos = false; }
  get on() { return this.n > 0 && (this.g.missions.mode === 'corta' || this.g.missions.mode === 'larga') && !this.g.missions.school; }
  data() { return this.n ? [this.n, this.i] : null; }
  etiqueta() { return this.on && !this.g.missions.free ? ` · Juega: ${this.todos ? 'todos' : this.i + 1}` : ''; }
  // devuelve true si hay que mostrar el cartel antes de esta actividad
  cuenta(tipo) { const M = this.g.missions; return this.on && (/^(juego|pista):/.test(tipo) || (M.short && M.key === 'pico')); }   // en la corta, también la avería de la hora pico: así alcanzan los turnos para seis
  toca(tipo) { return this.libre && this.cuenta(tipo); }
  // el que empieza la historia
  empieza(cb) { if (!this.on) return cb(); this.cartel({ kick: 'JUEGAN POR TURNOS', tit: `Empieza el número ${this.i + 1}`, txt: `Son ${this.n}. Repártanse los números. Un cartel avisa cada cambio.`, i: this.i }, cb); }
  // antes de una pista o un juego; al ganarlo se libera el turno siguiente
  antes(tipo, cb) {
    const T = MG_NAMES[tipo] || '', todos = tipo === JUNTOS, s = todos ? this.i : (this.i + 1) % this.n;
    this.cartel(todos ? { kick: 'SIN TURNOS', tit: '¡Ahora todos juntos!', txt: `Viene «${T}»: hacen falta todas las manos.`, i: -1 } : { kick: 'CAMBIO DE TURNO', tit: `Le toca al número ${s + 1}`, txt: `Viene «${T}». Los demás ayudan mirando.`, i: s }, () => { this.i = s; this.todos = todos; this.libre = false; cb(); });
  }
  gano() { this.libre = true; this.todos = false; }
  cartel(o, cb) {
    const E = this.g.extras; $('tuK').textContent = o.kick; $('tuT').textContent = o.tit; $('tuP').textContent = o.txt; const d = $('tuN'); d.textContent = o.i < 0 ? '¡Todos!' : o.i + 1; d.classList.toggle('todos', o.i < 0); d.style.setProperty('--tc', o.i < 0 ? '#fff7e6' : COLT[o.i]);
    $('tuF').innerHTML = [...Array(this.n)].map((_, k) => `<i class="${o.i < 0 || k === o.i ? 'on' : ''}" style="--tc:${COLT[k]}">${k + 1}</i>`).join('');
    this.sig = cb; this.t0 = performance.now(); E.open = 'turno'; $('turno').classList.remove('hidden'); this.g.audio.ok && this.g.audio.ok();
  }
  ya() { if (this.g.extras.open !== 'turno' || performance.now() - this.t0 < 350) return; const f = this.sig; this.sig = null; $('turno').classList.add('hidden'); this.g.extras.open = null; this.g.audio.click(); f && f(); }   // 350 ms: el toque que abrió el cartel no lo cierra
  key(c) { if (c === 'Enter' || c === 'Space' || c === 'KeyE') this.ya(); }
}
