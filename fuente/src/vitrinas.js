// Vitrinas de Energimundo: lo que Capi junta en sus recorridos se dona al museo, como en una colección.
// Tres vitrinas: hallazgos de la Expedición arqueológica, las mejores fotos del safari (dos estrellas o más) y un
// recuerdo de cada destino de la Gira. Pepe, el guía, recibe las donaciones y cuenta un dato de cada pieza.
import { FINDS, drawFind } from './arqueo.js';
import { FAUNA, drawAnimal } from './campo.js';
import { DESTINOS } from './destinos.js';

const $ = id => document.getElementById(id);
const L = (who, text) => ({ who, text });
const KEY = 'capi-vitrinas';
// Recuerdos de la Gira (los datos son los que cuentan los guías de cada destino)
const RECUERDO = {
  negro: { name: 'Placa de Rincón del Bonete', fact: 'La central de Rincón del Bonete empezó a mandar energía el 21 de diciembre de 1945: fue la primera gran hidroeléctrica del país.', icon: 'placa' },
  fray: { name: 'Lata de corned beef del Anglo', fact: 'Al frigorífico Anglo de Fray Bentos le decían «la cocina del mundo». En 2015 la UNESCO lo declaró Patrimonio Mundial.', icon: 'lata' },
  lunarejo: { name: 'Piedra de basalto del Lunarejo', fact: 'Los cerros chatos del Valle del Lunarejo son de basalto: el agua fue cavando quebradas con paredones, cuevas y cascadas.', icon: 'basalto' },
  polonio: { name: 'Panelito solar de Cabo Polonio', fact: 'A Cabo Polonio no llega la red eléctrica: cada casa tiene sus paneles solares, algún molinito y una batería.', icon: 'panel' }
};
const ICON = {
  placa(g, x, y) { g.fillStyle = '#b08d57'; g.fillRect(x - 40, y - 26, 80, 52); g.strokeStyle = '#6b5530'; g.lineWidth = 3; g.strokeRect(x - 36, y - 22, 72, 44); g.fillStyle = '#4a3a20'; g.font = '16px "Lilita One",sans-serif'; g.textAlign = 'center'; g.fillText('1945', x, y + 6); },
  lata(g, x, y) { g.fillStyle = '#c9cdd3'; g.beginPath(); g.moveTo(x - 34, y - 20); g.lineTo(x + 28, y - 20); g.lineTo(x + 38, y + 22); g.lineTo(x - 26, y + 22); g.closePath(); g.fill(); g.fillStyle = '#b8352a'; g.fillRect(x - 28, y - 10, 58, 20); g.fillStyle = '#fff'; g.font = '10px "Lilita One",sans-serif'; g.textAlign = 'center'; g.fillText('CORNED BEEF', x + 1, y + 4); },
  basalto(g, x, y) { g.fillStyle = '#4d4a48'; g.beginPath(); g.moveTo(x - 40, y + 20); g.lineTo(x - 30, y - 18); g.lineTo(x + 6, y - 26); g.lineTo(x + 38, y - 8); g.lineTo(x + 34, y + 22); g.closePath(); g.fill(); g.fillStyle = '#6a6663'; g.fillRect(x - 20, y - 12, 18, 6); g.fillRect(x + 6, y - 2, 20, 5); },
  panel(g, x, y) { g.fillStyle = '#1f3f9a'; g.fillRect(x - 36, y - 24, 72, 40); g.strokeStyle = '#9db4d8'; g.lineWidth = 2; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x - 36 + i * 18, y - 24); g.lineTo(x - 36 + i * 18, y + 16); g.stroke(); } g.beginPath(); g.moveTo(x - 36, y - 4); g.lineTo(x + 36, y - 4); g.stroke(); g.fillStyle = '#8c949c'; g.fillRect(x - 3, y + 16, 6, 14); }
};

export class Vitrinas {
  constructor(g) {
    this.g = g; this.fresh = new Set();
    try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); this.d = (d && d.d) || {}; this.cert = !!(d && d.cert); } catch (e) { this.d = {}; this.cert = false; }
    for (const k of ['pasado', 'fauna', 'gira']) this.d[k] = new Set(this.d[k] || []);
    const c = $('vtClose'); if (c) c.onclick = () => g.extras.close();
  }
  save() { if (this.g.kioskCfg) return; try { localStorage.setItem(KEY, JSON.stringify({ d: Object.fromEntries(Object.entries(this.d).map(([k, s]) => [k, [...s]])), cert: this.cert })); } catch (e) { /* sin almacenamiento */ } }
  reset() { if (this.g.kioskCfg) { for (const k in this.d) this.d[k].clear(); this.cert = false; } }
  // Qué piezas podría donar Capi ahora
  sets() {
    const g = this.g, best = (g.safari && g.safari.best) || {}, sellos = (g.viajes && g.viajes.sellos) || {}, ever = (g.arqueo && g.arqueo.ever) || new Set();
    return [
      { k: 'pasado', title: 'Hallazgos arqueológicos', hint: 'en la Expedición arqueológica', items: FINDS.map(f => ({ k: f.k, name: f.name, fact: f.t[0], have: ever.has(f.k) })) },
      { k: 'fauna', title: 'Fauna en fotos', hint: 'con una foto de dos estrellas o más en el safari de Ana', items: FAUNA.map(f => ({ k: f.k, name: f.name, fact: f.fact, have: !!(best[f.k] && best[f.k].st >= 2), img: best[f.k] && best[f.k].img })) },
      { k: 'gira', title: 'Recuerdos de la Gira', hint: 'con el sello del destino en el pasaporte', items: DESTINOS.map(d => ({ k: d.k, name: RECUERDO[d.k].name, fact: RECUERDO[d.k].fact, have: !!sellos[d.k] })) }
    ];
  }
  pending() { let n = 0; for (const s of this.sets()) for (const it of s.items) if (it.have && !this.d[s.k].has(it.k)) n++; return n; }
  total() { return this.sets().reduce((a, s) => a + s.items.length, 0); }
  given() { return Object.values(this.d).reduce((a, s) => a + s.size, 0); }
  option() { const p = this.pending(); return p ? ['Donar a las vitrinas', `${p} pieza${p > 1 ? 's' : ''} nueva${p > 1 ? 's' : ''} para el museo`] : ['Ver las vitrinas', `${this.given()} de ${this.total()} piezas donadas`]; }
  // Pepe recibe todo lo nuevo, cuenta el dato de hasta tres piezas y abre las vitrinas
  visit() {
    const g = this.g, news = [], full0 = new Set(this.sets().filter(s => s.items.every(it => this.d[s.k].has(it.k))).map(s => s.k));
    for (const s of this.sets()) for (const it of s.items) if (it.have && !this.d[s.k].has(it.k)) { this.d[s.k].add(it.k); news.push(it); }
    this.fresh = new Set(news.map(n => n.k));
    if (!news.length) { this.open(); return; }
    this.save(); g.audio.ok();
    const lines = [L('guia', news.length === 1 ? '¡Una pieza nueva para el museo! Muchas gracias, Capi.' : `¡${news.length} piezas nuevas para el museo! Muchas gracias, Capi.`)];
    for (const it of news.slice(0, 3)) lines.push(L('guia', `${it.name}: ${it.fact}`));
    if (news.length > 3) lines.push(L('guia', 'Las demás ya están en sus vitrinas, con su cartel.'));
    const done = this.sets().filter(s => !full0.has(s.k) && s.items.every(it => this.d[s.k].has(it.k)));
    for (const s of done) lines.push(L('guia', `¡La vitrina «${s.title}» quedó completa!`));
    g.ui.dialog(lines, () => {
      this.open();
      if (done.length) { g.audio.fanfare(); g.ui.toast('¡VITRINA COMPLETA!', done.map(s => s.title).join(' · '), 3.5); }
      if (!this.cert && this.given() >= this.total()) {
        this.cert = true; this.save();
        setTimeout(() => { g.extras.close(); g.extras.showDiploma(() => {}, { kicker: 'CERTIFICADO', title: 'Curador de Energimundo', desc: 'por completar las tres vitrinas del museo: hallazgos arqueológicos, fauna en fotos y recuerdos de la Gira por el Uruguay.' }); }, 2200);
      }
    });
  }
  open() {
    const g = this.g, box = $('vtList'); if (!box) return; box.textContent = '';
    for (const s of this.sets()) {
      const sec = document.createElement('section'); sec.className = 'vtCase';
      const n = s.items.filter(it => this.d[s.k].has(it.k)).length;
      sec.innerHTML = `<h3>${s.title} <small>${n} de ${s.items.length}</small></h3>`;
      const grid = document.createElement('div'); grid.className = 'vtGrid';
      for (const it of s.items) {
        const on = this.d[s.k].has(it.k), card = document.createElement('button'); card.type = 'button'; card.className = 'vtCard' + (on ? '' : ' unk') + (this.fresh.has(it.k) ? ' new' : '');
        if (on && s.k === 'fauna' && it.img) { const im = document.createElement('img'); im.src = it.img; im.alt = 'Foto de ' + it.name; card.appendChild(im); }
        else {
          const cv = document.createElement('canvas'); cv.width = 120; cv.height = 80; const cg = cv.getContext('2d');
          if (on) { cg.fillStyle = '#efe6d2'; cg.fillRect(0, 0, 120, 80); if (s.k === 'pasado') drawFind(cg, it.k, 60, 42, 0.42); else if (s.k === 'gira') ICON[RECUERDO[it.k].icon](cg, 60, 40); else drawAnimal(cg, it.k, 56, 74, ['venado', 'nandu', 'aguara', 'garza', 'guazubira'].includes(it.k) ? 40 : 60, { main: '#4a3a2a', light: '#ffffff' }); }
          else { cg.fillStyle = '#13274a'; cg.fillRect(0, 0, 120, 80); cg.fillStyle = '#2f4a78'; cg.font = '34px "Lilita One",sans-serif'; cg.textAlign = 'center'; cg.textBaseline = 'middle'; cg.fillText('?', 60, 42); }
          card.appendChild(cv);
        }
        const t = document.createElement('div'); t.innerHTML = on ? `<b>${it.name}</b>` : `<b>?</b>`; card.appendChild(t);
        card.onclick = () => { $('vtFact').innerHTML = on ? `<b>${it.name}.</b> ${it.fact}` : `<b>Falta esta pieza.</b> ${it.have ? '¡Ya la tenés! Donala en la entrada del museo.' : 'Se consigue ' + s.hint + '.'}`; g.audio.click(); };
        grid.appendChild(card);
      }
      sec.appendChild(grid); box.appendChild(sec);
    }
    $('vtCount').textContent = `${this.given()} de ${this.total()} piezas`; $('vtFact').innerHTML = this.fresh.size ? '<b>Piezas nuevas marcadas en amarillo.</b> Tocá una para leer su cartel.' : 'Tocá una pieza para leer su cartel.';
    if (g.extras.open) $(g.extras.open).classList.add('hidden'); g.extras.open = 'vitrinas'; $('vitrinas').classList.remove('hidden');
  }
}
