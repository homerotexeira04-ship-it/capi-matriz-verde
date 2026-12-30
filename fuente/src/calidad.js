// Fluidez sin perder detalle. El juego arranca con todo: resolución completa, reflejos, sombras de 4096 y árboles
// detallados. Si la PC no llega a 30 cuadros por segundo de forma sostenida, el mundo 3D se dibuja con menos puntos y se
// reconstruye al tamaño de la pantalla (post.js: SUBIR y AFINAR). Los textos, botones y el mapa siguen siempre a
// resolución completa, y las fotos también. Se baja de a un escalón y se comprueba que haya servido: si no mejora (el
// freno es otro), la definición vuelve. Recién si con eso no alcanza se simplifican los
// agregados, y también vuelven si sacarlos no acelera.
// Lo primero que se apaga son los adornos de luz (rayos y pisos espejados, y después el relieve): el juego sigue nítido y se juega igual.
// Para probar: ?adornos=2, 1 o 0; ?calidad=2, 1 o 0 fija los agregados, y ?nitidez=100 (o 87, 77, 67) fija los puntos.
import { leido } from './util.js';
import { paintUniforms } from './pintura.js';
const KEY = 'capi-calidad', HOY = () => new Date().toDateString(), ESC = [1, 0.87, 0.77, 0.67];
export class Calidad {
  constructor(g) {
    this.g = g; this.level = 2; this.k = 0; this.ad = 2; this.max = 9; this.wait = 5; this.bad = 0; this.good = 0; this.reset();
    const p = new URLSearchParams(location.search), q = p.get('calidad'), z = p.get('nitidez'), ad = p.get('adornos');
    if (q) { this.fixed = true; this.level = Math.max(0, Math.min(2, +q || 0)); }
    else if (!z) { const o = leido(KEY); if (o.d === HOY()) { this.level = Math.max(0, Math.min(2, o.l | 0)); this.k = Math.max(0, Math.min(ESC.length - 1, o.k | 0)); if (o.a != null) this.ad = Math.max(0, Math.min(2, o.a | 0)); if (o.b) g.post.muestras(false); } }
    if (z) { this.fixed = true; this.zf = Math.max(0.5, Math.min(1, +z / 100 || 1)); }
    if (ad) this.ad = Math.max(0, Math.min(2, +ad || 0));
    this.apply();
  }
  reset() { this.t = this.n = 0; }
  // nunca menos de 640 líneas de alto: en pantallas chicas se notaría
  get piso() { return Math.min(1, Math.max(0.67, 640 / this.g.renderer.domElement.height)); }
  get nitidez() { return this.zf || Math.max(this.piso, ESC[this.k]); }
  get abajo() { return this.k < ESC.length - 1 && this.nitidez > this.piso + 0.01; }   // ¿queda escalón?
  apply() {
    const g = this.g, l = this.level, w = g.world, sh = w.sun.shadow, sz = l === 2 && g.renderer.capabilities.maxTextureSize >= 8192 ? 4096 : 2048;
    if (sh.mapSize.x !== sz) { sh.mapSize.set(sz, sz); sh.normalBias = sz === 4096 ? 0.28 : 0.5; if (sh.map) { sh.map.dispose(); sh.map = null; } }
    if (w.follaje) { w.follaje.R = [0, 42, 66][l]; w.follaje.dirty = true; }
    const a = g.adornos = l === 2 ? this.ad : 0; if (g.post.aire) g.post.aire.pasos = a > 1 ? 12 : 0; paintUniforms().uREL.value = a ? 1 : 0;   // 2: todo; 1: sin luz en el aire ni pisos espejados; 0: tampoco el relieve
    g.refN = [0, 20, g.post.msaa ? 36 : 24][l];
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify({ d: HOY(), l: this.level, k: this.k, a: this.ad, b: !this.g.post.msaa })); } catch (e) { /* nada */ } }
  // real: segundos desde el cuadro anterior. Solo cuenta jugando y sin pausas; un tirón suelto no alcanza para bajar
  frame(real, playing) {
    const s = this.g.photo ? 1 : this.nitidez; if (this.g.post.scale !== s) { this.g.post.scale = s; this.g.resize(); }
    if (this.fixed) return;
    if (!playing || this.g.photo || real > 1) { this.reset(); return; }
    if (this.wait > 0) { this.wait -= real; return; }
    this.t += real; this.n++; if (this.t < 2.5) return;
    const ms = this.t / this.n * 1000; this.reset();
    if (this.prev) {   // recién se bajó un escalón: ¿sirvió?
      const p = this.prev; this.prev = null;
      if (ms > p.ms * 0.95 && ms > 34) { if (p.a !== this.ad) { this.ad = p.a; this.apply(); this.inutilA = true; } else if (p.l !== this.level) { this.level = p.l; this.apply(); this.inutilL = true; } else { this.k = p.k; this.inutil = true; } this.wait = 1; this.save(); return; }
    }
    this.bad = ms > 34 ? this.bad + 1 : 0; this.good = ms < 19 ? this.good + 1 : 0;
    if (this.bad >= 2) {
      this.bad = 0; this.wait = 1;
      if (this.g.post.msaa && !this.g.post.fijo && this.g.post.gl2) this.g.post.muestras(false);   // primero, los bordes: es lo que más pesa y lo que menos se nota
      else if (this.subioA) { this.subioA = false; this.ad--; this.topeA = true; this.apply(); }
      else if (this.ad > 0 && this.level === 2 && !this.inutilA) { this.prev = { ms, k: this.k, l: this.level, a: this.ad }; this.ad = ms > 44 ? 0 : this.ad - 1; this.apply(); }
      else if (this.subio) { this.subio = false; this.k++; this.tope = true; }   // se había probado subir y no dio: queda ahí
      else if (this.abajo && !this.inutil) { this.prev = { ms, k: this.k, l: this.level, a: this.ad }; this.k = Math.min(ESC.length - 1, this.k + (ms > 44 ? 2 : 1)); }   // si anda muy lejos de los 30, baja dos escalones de una
      else if (this.level > 0 && !this.inutilL) { this.prev = { ms, k: this.k, l: this.level, a: this.ad }; this.level--; this.apply(); }
      this.save();
    } else if (this.good >= 10 && this.k > 0 && !this.tope) { this.good = 0; this.k--; this.subio = true; this.wait = 1; this.save(); }   // sobra tiempo: se recupera definición
    else if (this.good >= 10 && this.k === 0 && this.ad < 2 && this.level === 2 && !this.topeA) { this.good = 0; this.ad++; this.subioA = true; this.wait = 1; this.apply(); this.save(); }
  }
}
