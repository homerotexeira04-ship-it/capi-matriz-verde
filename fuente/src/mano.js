// La mano que enseña: en vez de leer una tarjeta, se ve el movimiento sobre el juego mismo. Aparece cuando la persona todavía no
// hizo nada, muestra el gesto dos o tres veces y se corre apenas toca. No vuelve por algo que ya se sabe hacer; sí cuando el
// juego pide un gesto nuevo o cuando pasa un buen rato sin avanzar. Cada juego dice qué mostrar en su función muestra():
//   { id, k: 'arr' | 'toca' | 'pasa', p: [puntos del mundo] }  o  { id, k, el: '#algo', u: [de, a] }  para botones y barras.
import { clamp, lerp } from './util.js';

const $ = id => document.getElementById(id), suave = t => t * t * (3 - 2 * t);
export class Mano {
  constructor() { this.e = $('piMano'); this.h = $('piManoD'); this.o = $('piManoO'); this.l = $('piManoL'); this.limpia(null); }
  limpia(a) { this.a = a; this.sabe = new Set(); this.quieto = 0; this.m = null; this.veces = {}; this.t = 0; this.cada = 0; this.sig = null; this.primera = true; this.esconde(); }
  esconde() { if (this.m || this.on !== false) { this.on = false; this.m = null; this.e.classList.add('hidden'); } }
  // la persona tocó algo: la mano se corre
  toco() { this.quieto = 0; if (this.m) { this.primera = false; this.esconde(); } }
  // avanzó: ese gesto ya lo sabe
  bien() { this.quieto = 0; this.primera = false; if (this.sig) this.sabe.add(this.sig.id); this.esconde(); }
  tic(a, dt, activo) {
    if (this.a !== a) this.limpia(a); if (!activo) { this.esconde(); return; }
    this.quieto += dt; if ((this.cada -= dt) <= 0) { this.cada = 0.15; this.sig = a.muestra ? a.muestra() : null; }
    const s = this.sig;
    if (!this.m) { if (!s) return; const n = this.veces[s.id] || 0, esp = this.sabe.has(s.id) ? 14 : n ? 7 : this.primera ? 0.9 : 2.6; if (n >= 3 || this.quieto < esp) return; this.m = s; this.t = 0; this.veces[s.id] = n + 1; this.on = true; this.e.classList.remove('hidden'); this.e.dataset.k = s.k; }
    else if (!s || s.id !== this.m.id) { this.esconde(); return; } else this.m = s;
    this.t += dt; const T = this.m.k === 'toca' ? 1.5 : 2.5, n = Math.floor(this.t / T); if (n >= (this.m.k === 'toca' ? 4 : 3)) { this.quieto = 0; this.primera = false; this.esconde(); return; }
    const u = this.t - n * T, P = this.puntos(a); if (!P) { this.esconde(); return; } this.dibuja(P, u, T);
  }
  puntos(a) {
    const m = this.m; if (m.el) { const e = document.querySelector(m.el); if (!e || !e.offsetParent) return null; const r = e.getBoundingClientRect(), U = m.u || [0.5]; return U.map(k => ({ x: lerp(r.left, r.right, k), y: (r.top + r.bottom) / 2 })); }
    if (m.scr) return m.scr.map(q => ({ x: q[0] * innerWidth, y: q[1] * innerHeight })); return m.p.map(q => { const s = a.px(q); return { x: clamp(s.x, 14, innerWidth - 40), y: clamp(s.y, 14, innerHeight - 50) }; });
  }
  dibuja(P, u, T) {
    let x, y, ap, al = 1; const k = this.m.k;
    if (k === 'toca') { ({ x, y } = P[0]); ap = u > 0.35 && u < 0.75 ? 1 : 0; al = clamp(Math.min(u / 0.2, (T - u) / 0.25), 0, 1); }
    else {   // recorre los puntos a velocidad pareja
      const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y)); const f = suave(clamp((u - 0.5) / 1.25, 0, 1)) * L[L.length - 1]; let i = 1; while (i < P.length - 1 && L[i] < f) i++; const q = L[i] > L[i - 1] ? (f - L[i - 1]) / (L[i] - L[i - 1]) : 0; x = lerp(P[i - 1].x, P[i].x, q); y = lerp(P[i - 1].y, P[i].y, q);
      ap = k === 'arr' && u > 0.36 && u < 1.95 ? 1 : 0; al = clamp(Math.min(u / 0.25, (T - 0.15 - u) / 0.3), 0, 1); const d = 'M' + P.map(p => `${p.x.toFixed(0)} ${p.y.toFixed(0)}`).join('L'); if (d !== this._d) { this._d = d; this.l.setAttribute('d', d); }
    }
    this.ap = (this.ap || 0) + (ap - (this.ap || 0)) * 0.35; this.e.style.opacity = al; const g = clamp(Math.min(innerWidth, innerHeight) / 620, 0.8, 1.9);
    this.h.style.transform = `translate(${x}px,${y}px) scale(${g * (1.12 - 0.16 * this.ap)}) translate(-26px,-7px)`; this.o.style.transform = `translate(${x}px,${y}px) scale(${g * (0.35 + 0.85 * this.ap)})`; this.o.style.opacity = this.ap;
  }
}
