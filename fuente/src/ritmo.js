// La dificultad se acomoda sola. fac va de 0 (el desafío completo) a 1 (lo más tranquilo) y puede bajar un poco de 0 para quien
// juega muy bien. Arranca según el nivel elegido, sube si la persona se cae, falla, pide una mano o deja el juego, y baja cuando
// lo gana de punta a punta sola. Los cambios son chicos y no se avisan: nadie tiene que sentir que le bajaron la vara.
// En grupo, cada número tiene la suya.
import { clamp } from './util.js';

export class Ritmo {
  constructor(g) { this.g = g; this.reset('ingeniero'); }
  reset(nivel) { this.niv = nivel; this.h = {}; this.g.mg.fac = null; }
  get piso() { return this.niv === 'explorador' ? 0.35 : -0.25; }
  get ini() { return this.niv === 'explorador' ? 0.85 : 0.1; }
  get quien() { const T = this.g.turnos; return T && T.on ? (T.todos ? 'todos' : T.i) : 0; }
  de(q) { if (this.h[q] != null) return this.h[q]; if (q === 'todos') { const v = Object.values(this.h); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : this.ini; } return this.ini; }
  // antes de cada actividad de una historia. base: la velocidad de las maniobras (1 es la completa)
  antes() { const f = this.de(this.quien), m = this.g.mg; m.fac = f; m.base = f <= 0.3 ? 1 : 0.93 - 0.18 * clamp((f - 0.3) / 0.7, 0, 1); }
  // al terminar: a es lo que se jugó
  despues(ok, a) {
    if (this.g.mg.fac == null || !a) return; let d = 0;
    if (!ok) { if (a.tres && (a.est === 'carga' || a.est === 'tarjeta')) return; d = 0.25; }
    else if (a.juego3) { const n = (a.res || []).filter(r => r[2]).length, s = !a.manos; d = (n === 3 && s ? -0.3 : n === 2 && s ? -0.12 : n < 2 ? 0.12 : 0) + Math.min(0.36, (a.manos || 0) * 0.14); }
    else if (a.def && a.caidas != null) d = a.solo ? 0 : a.paseo ? 0.1 : a.caidas === 0 ? -0.28 : a.caidas <= 2 ? -0.05 : a.caidas <= 5 ? 0.12 : 0.28;
    else d = a.ap && a.ap.fallos > 2 ? 0.08 : -0.04;
    const q = this.quien; this.h[q] = clamp(this.de(q) + d, this.piso, 1);
  }
}
