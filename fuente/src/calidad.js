// Los agregados gráficos (reflejos del río, sombras de 4096, copas detalladas) se adaptan a la PC. La calidad de base
// —resolución, sombras de 2048 y efectos completos— no baja nunca: es el piso. Si el juego no llega a 30 cuadros por
// segundo de forma sostenida, los agregados bajan un escalón y eso queda recordado hasta el día siguiente.
// ?calidad=2, 1 o 0 la fija para probar.
const KEY = 'capi-calidad', HOY = () => new Date().toDateString();
export class Calidad {
  constructor(g) {
    this.g = g; this.level = 2; this.t = 0; this.n = 0; this.bad = 0; this.wait = 6;
    const q = new URLSearchParams(location.search).get('calidad');
    if (q != null && q !== '') { this.fixed = true; this.level = Math.max(0, Math.min(2, +q || 0)); }
    else try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && o.d === HOY()) this.level = o.l; } catch (e) { /* sin memoria */ }
    this.apply();
  }
  apply() {
    const g = this.g, l = this.level, w = g.world, sh = w.sun.shadow, sz = l === 2 && g.renderer.capabilities.maxTextureSize >= 8192 ? 4096 : 2048;
    if (sh.mapSize.x !== sz) { sh.mapSize.set(sz, sz); sh.normalBias = sz === 4096 ? 0.28 : 0.5; if (sh.map) { sh.map.dispose(); sh.map = null; } }
    if (w.follaje) { w.follaje.R = [0, 42, 66][l]; w.follaje.dirty = true; }
    g.refN = [0, 22, 36][l];
  }
  // real: segundos desde el cuadro anterior. Solo cuenta jugando y sin pausas; un tirón suelto no alcanza para bajar
  frame(real, playing) {
    if (this.fixed || this.level === 0) return;
    if (!playing || real > 1) { this.t = this.n = 0; return; }
    if (this.wait > 0) { this.wait -= real; return; }
    this.t += real; this.n++;
    if (this.t < 4) return;
    const ms = this.t / this.n * 1000; this.t = this.n = 0; this.bad = ms > 34 ? this.bad + 1 : 0;
    if (this.bad >= 2) { this.bad = 0; this.level--; this.wait = 4; this.apply(); try { localStorage.setItem(KEY, JSON.stringify({ d: HOY(), l: this.level })); } catch (e) { /* nada */ } }
  }
}
