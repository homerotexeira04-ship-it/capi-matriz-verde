// Modo SuperCapi para el personal (se abre escribiendo "energimundo"), contador de visitas y ajustes de pantalla.
import { vozId } from './vozid.js';
import { drawFace } from './ui.js';
import { quizReport } from './preguntas.js';
import { SEQ } from './missions.js';
const $ = id => document.getElementById(id);
// Cara partida al medio: a la izquierda el Capi de siempre, a la derecha Capi robot (el mismo retrato, en metal)
export function drawSuperFace(g, t, col, scan) {
  drawFace(g, 'capi', t, false, col, true); const S = g.canvas.width; if (S < 60) return;
  const u = S / 100; g.save(); g.beginPath(); g.rect(50 * u, 0, 50 * u, S); g.clip();
  g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'hard-light'; g.fillStyle = 'rgba(120,160,190,.55)'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'source-over';
  g.strokeStyle = 'rgba(46,230,255,.16)'; g.lineWidth = 0.5 * u; g.beginPath(); for (let i = 50; i <= 100; i += 7) { g.moveTo(i * u, 0); g.lineTo(i * u, S); } for (let j = 3; j < 100; j += 7) { g.moveTo(50 * u, j * u); g.lineTo(S, j * u); } g.stroke();
  g.strokeStyle = 'rgba(20,34,54,.7)'; g.lineWidth = 1 * u; g.lineJoin = 'round'; for (const P of [[[52, 41], [66, 40], [74, 47], [73, 60], [62, 66]], [[56, 66], [57, 80], [66, 84]], [[74, 47], [82, 44]], [[66, 40], [68, 31]]]) { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0] * u, p[1] * u) : g.moveTo(p[0] * u, p[1] * u)); g.stroke(); }
  for (const [x, y] of [[66, 40], [74, 47], [73, 60], [62, 66], [57, 80]]) { g.fillStyle = '#e6edf3'; g.beginPath(); g.arc(x * u, y * u, 1.3 * u, 0, 7); g.fill(); g.fillStyle = 'rgba(20,34,54,.6)'; g.fillRect((x - 0.9) * u, (y - 0.2) * u, 1.8 * u, 0.4 * u); }
  const on = 0.65 + 0.35 * Math.sin(t * 9), [ex, ey] = OJO; g.fillStyle = '#0c1626'; g.beginPath(); g.arc(ex * u, ey * u, 5.6 * u, 0, 7); g.fill(); g.save(); g.shadowColor = '#2ee6ff'; g.shadowBlur = 9 * u; g.fillStyle = `rgba(46,230,255,${on})`; g.beginPath(); g.arc(ex * u, ey * u, 3.4 * u, 0, 7); g.fill(); g.restore(); g.fillStyle = '#fff'; g.beginPath(); g.arc((ex - 1) * u, (ey - 1) * u, 1 * u, 0, 7); g.fill();   // ojo LED
  if (scan != null) { const y = ((scan * 100) % 100) * u, d = g.createLinearGradient(0, y - 9 * u, 0, y); d.addColorStop(0, 'rgba(46,230,255,0)'); d.addColorStop(1, 'rgba(46,230,255,.55)'); g.fillStyle = d; g.fillRect(50 * u, y - 9 * u, 50 * u, 9 * u); }
  g.restore(); g.save(); g.shadowColor = '#2ee6ff'; g.shadowBlur = 6 * u; g.fillStyle = 'rgba(235,252,255,.95)'; g.fillRect(49.5 * u, 0, 1 * u, S); g.restore();   // costura luminosa
}
const OJO = [63, 47];
const SKEY = 'capi-estadisticas', AKEY = 'capi-ajustes';
// Entrada del personal: con teclado, una palabra; en la pantalla táctil, el logo apretado 3 segundos y un PIN de cuatro números.
// Acá solo están sus huellas. El paquete del museo puede traer las suyas (CAPI_KIOSCO.pin y .clave, ver tools/paquete-museo.sh).
// El panel no guarda datos personales: esto evita que un visitante lo abra jugando, no es una cerradura.
const KC = window.CAPI_KIOSCO || {}, CLAVE = KC.clave || 'k-ieho9r8pds', LARGO = +KC.largo || 11, PIN = KC.pin || 'k-v2fmt55p2e', huella = s => vozId('k', s), HOLD = 3000;
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const fmtDate = k => { const [y, m, d] = k.split('-'); return `${+d}/${+m}/${y}`; };
const mmss = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60; return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min ${String(r).padStart(2, '0')} s`; };
export const MG_NAMES = { 'juego:parque': 'Plantá el parque', 'juego:grua': 'La grúa y la pala', 'juego:zanja': 'Abrile camino al agua', 'juego:techo': 'El techo justo', 'juego:caldera': 'La caldera no espera', 'juego:linea': 'Tendé la línea', 'juego:escondidos': 'Consumos escondidos', 'juego:poste': 'Que no se corte', 'juego:dia': 'Acomodá el día', 'juego:frecuencia': '50 Hz entre todos', 'pista:viento': 'Pista de viento', 'pista:agua': 'Pista de agua', 'pista:sol': 'Pista solar', 'pista:biomasa': 'Pista de biomasa', 'pista:red': 'Pista de la red', 'pista:noche': 'Pista del ahorro', 'pista:podio': 'Podio de la Copa o de los equipos', cascada: 'Represas en cadena', polonio: 'Una noche sin cables', sync: 'Sincronización de fase', crank: 'Freno del aerogenerador', gates: 'Compuerta del embalse', helio: 'Matriz solar', route: 'Subestación', seq: 'Caldera de biomasa', rhythm: 'Compás de carga', led: 'Cambio a LED', solar: 'Carga con sol', cometa: 'Cometa en la rambla', bici: 'Bicicleta generadora', cinta: 'Cinta de chips', despacho: 'Centro de Control', torre: 'Torre del aerogenerador', casa: 'La casa eficiente', carga: 'Carga programada', h2: 'Electrolizador' };
const MIS = { rapida: 'Visita rápida', gira: 'Gira por el Uruguay', viento: 'Vientos en la Cuchilla', rio: 'La Fuerza del Río', sol: 'Cosecha de Sol', urbano: 'Circuito Verde Urbano', ahorro: 'Ciudad que Ahorra', tormenta: 'Sudestada sobre la Red', transicion: 'La Segunda Transición', pico: 'Desafío 100 % Renovable' };
const BUCKETS = ['menos de 2 min', '2 a 5 min', '5 a 10 min', '10 a 20 min', 'más de 20 min'];

// ---------- Ajustes que valen para todos los visitantes (letra grande) ----------
export const Settings = {
  d: (() => { try { return JSON.parse(localStorage.getItem(AKEY) || '{}') || {}; } catch (e) { return {}; } })(),
  get big() { return this.vis ?? !!this.d.big; },
  get fest() { return this.d.fest || null; },
  get especiales() { return !!this.d.especiales; },
  setEspeciales(on) { this.d.especiales = !!on; try { localStorage.setItem(AKEY, JSON.stringify(this.d)); } catch (e) { /* sin almacenamiento */ } this.apply(); },
  setFest(k) { this.d.fest = k || null; try { localStorage.setItem(AKEY, JSON.stringify(this.d)); } catch (e) { /* sin almacenamiento */ } if (this.onFest) this.onFest(this.fest); },
  // en el kiosco, lo que elige un visitante vale solo para él; lo que se elige en el panel del personal queda guardado
  vuelve() { this.vis = null; this.apply(); },
  setBig(on, personal) { if (window.CAPI_KIOSCO && !personal) { this.vis = !!on; this.apply(); return; } this.vis = null; this.d.big = !!on; try { localStorage.setItem(AKEY, JSON.stringify(this.d)); } catch (e) { /* sin almacenamiento */ } this.apply(); },
  apply() { document.body.classList.toggle('bigText', this.big); document.querySelectorAll('.bigToggle').forEach(b => { b.textContent = 'Letra grande: ' + (this.big ? 'sí' : 'no'); b.setAttribute('aria-pressed', this.big ? 'true' : 'false'); }); document.querySelectorAll('.espToggle').forEach(b => { b.textContent = 'Trajes especiales: ' + (this.especiales ? 'sí' : 'no'); b.setAttribute('aria-pressed', this.especiales ? 'true' : 'false'); }); }
};

// ---------- Contador de visitas: queda guardado en la propia PC, sin datos personales ----------
export class Stats {
  constructor() { this.d = this.load(); this.dirty = false; this.sess = null; this.mg = null; setInterval(() => this.flush(), 15000); window.addEventListener('pagehide', () => { this.endSession(); this.flush(); }); }
  blank() { return { v: 1, since: today(), games: 0, cont: 0, mode: { corta: 0, larga: 0 }, level: { explorador: 0, ingeniero: 0 }, done: { corta: 0, larga: 0 }, missions: {}, sessions: 0, sessionSec: 0, buckets: [0, 0, 0, 0, 0], playSec: 0, days: {}, mg: {}, feria: 0, scenes: {}, sparks: 0, favors: 0, tut: { start: 0, done: 0, skip: 0 } }; }
  load() { try { const d = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (d && d.v === 1) { const b = this.blank(); for (const k in b) if (d[k] == null) d[k] = b[k]; return d; } } catch (e) { /* datos dañados: se empieza de cero */ } return this.blank(); }
  flush() { if (!this.dirty) return; this.dirty = false; try { localStorage.setItem(SKEY, JSON.stringify(this.d)); } catch (e) { /* sin almacenamiento */ } }
  inc(obj, key, n = 1) { obj[key] = (obj[key] || 0) + n; this.dirty = true; }
  reset() { this.d = this.blank(); this.dirty = true; this.flush(); }
  // eventos
  startGame(mode, level, isNew) {
    if (isNew) { this.d.games++; this.inc(this.d.mode, mode); this.inc(this.d.level, level); const k = today(); this.inc(this.d.days, k); const keys = Object.keys(this.d.days).sort(); while (keys.length > 120) delete this.d.days[keys.shift()]; }
    else this.inc(this.d, 'cont');
    this.endSession(); this.sess = performance.now(); this.run = isNew && ['rapida', 'corta', 'larga'].includes(mode) ? { mode, s: 0 } : null;
  }
  endSession() {
    if (!this.sess) return; const s = (performance.now() - this.sess) / 1000; this.sess = null; if (s < 5) return;
    this.d.sessions++; this.d.sessionSec += s; this.d.buckets[s < 120 ? 0 : s < 300 ? 1 : s < 600 ? 2 : s < 1200 ? 3 : 4]++; this.dirty = true;
  }
  mission(key) { this.inc(this.d.missions, key); if (key === 'rapida') this.llego('rapida'); }
  finished(mode) { this.inc(this.d.done, mode); this.llego(mode === 'larga' ? 'cap2' : mode); }
  play(dt) { this.d.playSec += dt; if (this.run) this.run.s += dt; this.dirty = true; }
  // cuánto tarda de verdad cada historia: solo cuentan las empezadas de cero y terminadas, sin las pausas; quedan las últimas 200
  llego(mode) { const R = this.run; if (!R || R.mode !== mode) return; this.run = null; const D = this.d.dur = this.d.dur || {}, l = D[mode] = D[mode] || []; l.push(Math.round(R.s)); if (l.length > 200) l.shift(); this.dirty = true; }
  tarda(mode) { const l = ((this.d.dur || {})[mode] || []).slice().sort((a, b) => a - b), n = l.length; if (!n) return null; const q = f => l[Math.min(n - 1, Math.floor(f * n))]; return { n, med: n % 2 ? l[(n - 1) / 2] : (l[n / 2 - 1] + l[n / 2]) / 2, a: q(0.1), b: q(0.9) }; }
  mgStart(type) { this.mg = { type, t0: performance.now() }; }
  // a: lo que se estaba jugando. Se anota si lo dejaron (y en qué momento), si pidieron una mano y si costó más de un intento: solo números
  mgEnd(ok, a) {
    const m = this.mg; if (!m) return; this.mg = null; const r = this.d.mg[m.type] = this.d.mg[m.type] || { n: 0, won: 0, sec: 0 }, s = (performance.now() - m.t0) / 1000; r.n++; this.dirty = true; if (ok) { r.won++; r.sec += s; }
    if (!a || !a.tres) return; const k = (q, v = 1) => { r[q] = Math.round(((r[q] || 0) + v) * 10) / 10; }, est = a.est; r.v = (r.v || 0) + 1; if (a.manos) { k('ma'); k('mt', a.manos); } if (a.fallas > 1 || a.caidas > 2) k('co'); if (a.paseo) k('fa');
    if (!ok) { if (est === 'carga' || est === 'tarjeta') k('qa'); else { k('qj'); k('qs', a.juego3 ? a.tj || 0 : a.tiempo || 0); if (a.niv != null) { const N = r.qn = r.qn || {}; N[a.niv] = (N[a.niv] || 0) + 1; } } }
  }
  // dónde se traban: un renglón por juego, del más difícil al más llevadero
  trabas() {
    const P = (a, b) => b ? Math.min(100, Math.round(a / b * 100)) : 0; return Object.keys(MG_NAMES).filter(k => /^(juego|pista):/.test(k) && this.d.mg[k] && this.d.mg[k].v).map(k => { const r = this.d.mg[k], e = r.v - (r.qa || 0), N = r.qn ? Object.keys(r.qn).sort((a, b) => r.qn[b] - r.qn[a])[0] : null; return { k, n: r.v, ter: P(e - (r.qj || 0), e), dej: P(r.qj || 0, e), qs: r.qj ? Math.round(r.qs / r.qj) : null, niv: N == null ? null : +N + 1, ma: P(r.ma || 0, e), co: P(r.co || 0, e), qa: r.qa || 0, e, d: P(r.qj || 0, e) * 2 + P(r.ma || 0, e) + P(r.co || 0, e) * 0.5 }; }).sort((a, b) => b.d - a.d);
  }
  // resumen en texto, para copiar a un informe
  text() {
    const d = this.d, avg = d.sessions ? d.sessionSec / d.sessions : 0, L = [];
    L.push(`Capi: Guardián de la Matriz Verde · Museo Energimundo`, `Estadísticas desde el ${fmtDate(d.since)} hasta el ${fmtDate(today())}`, '');
    L.push(`Partidas nuevas: ${d.games} (visita rápida ${d.mode.rapida || 0}, historia corta ${d.mode.corta}, historia larga ${d.mode.larga}, modo escuela ${d.mode.escuela || 0}) · Partidas continuadas: ${d.cont}`);
    L.push(`Medallas del modo escuela entregadas: ${d.medallas || 0}`);
    L.push(`Nivel elegido: Explorador ${d.level.explorador}, Ingeniero ${d.level.ingeniero}`);
    L.push(`Historias terminadas: corta ${d.done.corta}, larga ${d.done.larga}`);
    L.push(`Visitas al juego: ${d.sessions} · Duración media: ${mmss(avg)} · Tiempo total jugado: ${mmss(d.playSec)}`);
    L.push('Duración de las visitas: ' + BUCKETS.map((b, i) => `${b}: ${d.buckets[i]}`).join(' · '));
    for (const [k, t] of [['rapida', 'Visita rápida'], ['corta', 'Historia corta'], ['cap1', 'Historia larga, capítulo 1'], ['cap2', 'Historia larga, capítulo 2']]) { const q = this.tarda(k); if (q) L.push(`${t}, de principio a fin: lo más común ${mmss(q.med)} (casi todos entre ${mmss(q.a)} y ${mmss(q.b)}) · ${q.n} ${q.n === 1 ? 'partida' : 'partidas'}`); }
    L.push(`Tutorial: empezado ${d.tut.start}, completo ${d.tut.done}, salteado ${d.tut.skip}`);
    L.push(`Chispas de saber encontradas: ${d.sparks} · Favores cumplidos: ${d.favors} · Juegos en la feria: ${d.feria}`);
    L.push('', 'Misiones completadas:'); for (const k in MIS) L.push(`  ${MIS[k]}: ${d.missions[k] || 0}`);
    L.push(...quizReport(d));
    L.push('', 'Minijuegos (jugados / completados / tiempo medio):'); for (const k in MG_NAMES) { const r = d.mg[k]; if (r) L.push(`  ${MG_NAMES[k]}: ${r.n} / ${r.won} / ${r.won ? Math.round(r.sec / r.won) + ' s' : '-'}`); }
    { const T = this.trabas(); if (T.length) { L.push('', 'Dónde se traban (del más difícil al más llevadero):'); T.forEach(q => L.push(`  ${MG_NAMES[q.k]}: lo empezaron ${q.e}, terminan ${q.ter} %, lo dejan ${q.dej} %${q.qs != null ? ` (a los ${q.qs} s${q.niv ? `, casi siempre en la parte ${q.niv}` : ''})` : ''}, piden una mano ${q.ma} %, les cuesta más de un intento ${q.co} %${q.qa ? `, se fueron en la tarjeta ${q.qa}` : ''}`)); } }
    L.push('', 'Partidas nuevas por día:'); Object.keys(d.days).sort().forEach(k => L.push(`  ${fmtDate(k)}: ${d.days[k]}`));
    return L.join('\n');
  }
}

// ---------- Panel del modo guía ----------
export class Guide {
  constructor(game) {
    this.g = game; this.keys = []; this.confirm = 0;
    // detector de la palabra secreta: se registra antes que cualquier otro manejador de teclado
    window.addEventListener('keydown', e => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      const ch = (e.key || '').toLowerCase(); if (ch.length !== 1) return;
      const now = performance.now(); this.keys.push([ch, now]); while (this.keys.length > LARGO) this.keys.shift();
      if (this.keys.length === LARGO && huella(this.keys.map(k => k[0]).join('')) === CLAVE && now - this.keys[0][1] < 15000) { const t0 = this.keys[0][1]; this.keys = []; e.preventDefault(); e.stopImmediatePropagation(); this.secret(t0); }
    }, { capture: true });
    $('gClose').onclick = () => this.close();
    $('gRec').onclick = () => { if (Date.now() - (this.confirmR || 0) < 4000) { try { localStorage.removeItem('capi-records'); } catch (e) { /* sin almacenamiento */ } this.confirmR = 0; $('gRec').textContent = 'Récords borrados'; } else { this.confirmR = Date.now(); $('gRec').textContent = '¿Seguro? Tocá de nuevo'; } };
    $('gReset').onclick = () => { if (Date.now() - this.confirm < 4000) { game.stats.reset(); this.confirm = 0; $('gReset').textContent = 'Reiniciar estadísticas'; this.render(); } else { this.confirm = Date.now(); $('gReset').textContent = '¿Seguro? Tocá de nuevo para borrar'; } };
    $('gCopy').onclick = () => { const t = $('gText'); t.value = game.stats.text(); t.classList.remove('hidden'); t.focus(); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } $('gCopy').textContent = ok ? 'Resumen copiado' : 'Seleccionalo y copialo con Ctrl+C'; };
    $('gHour').addEventListener('input', e => { this.g.grid.hour = +e.target.value; this.render(); });
    this.touchAccess();
  }
  // ---------- Acceso sin teclado: mantener apretado el logo 3 segundos y escribir el PIN ----------
  touchAccess() {
    const ring = $('lpRing'); let hold = null;
    const stop = () => { if (!hold) return; cancelAnimationFrame(hold.raf); hold = null; ring.classList.add('hidden'); };
    for (const id of ['logoIso', 'logoLargo']) {
      const el = $(id); if (!el) continue;
      el.addEventListener('contextmenu', e => e.preventDefault()); el.draggable = false;
      el.addEventListener('pointerdown', e => {
        if (this.g.extras.open === 'guide' || this.g.extras.open === 'pinPad' || this.g.extras.open === 'scLoad') return;
        const r = el.getBoundingClientRect(), t0 = performance.now();
        Object.assign(ring.style, { left: (r.left + r.width / 2) + 'px', top: (r.top + r.height / 2) + 'px' }); stop();
        hold = { id: e.pointerId };
        const tick = now => {
          if (!hold) return; const k = Math.min(1, (now - t0) / HOLD);
          if (k > 0.15) ring.classList.remove('hidden'); ring.style.setProperty('--k', (k * 360).toFixed(0) + 'deg');   // el aro aparece recién si se sigue apretando
          if (k >= 1) { stop(); this.openPin(); return; }
          hold.raf = requestAnimationFrame(tick);
        };
        hold.raf = requestAnimationFrame(tick);
      });
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, stop);
    }
    const pad = $('pinPad'), dots = $('pinDots');
    const show = () => { dots.textContent = '●'.repeat(this.pin.length) + '○'.repeat(4 - this.pin.length); };
    const press = k => {
      if (k === 'x') { this.pin = this.pin.slice(0, -1); show(); return; }
      if (this.pin.length >= 4) return; this.pin += k; show(); this.g.audio.click();
      if (this.pin.length < 4) return;
      if (huella(this.pin) === PIN) { this.closePin(); this.pinBad = 0; this.secret(performance.now() + 1e9); return; }
      this.pinBad = (this.pinBad || 0) + 1; pad.classList.remove('bad'); void pad.offsetWidth; pad.classList.add('bad'); this.g.audio.bad();
      if (this.pinBad >= 3) $('pinMsg').textContent = 'El PIN está en la hoja LEEME del museo';   // después de tres intentos
      this.pin = ''; show();   // se vacía enseguida: se puede volver a escribir sin esperar
    };
    pad.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => press(b.dataset.k); });
    $('pinClose').onclick = () => this.closePin();
    window.addEventListener('keydown', e => { if (this.g.extras.open !== 'pinPad') return; const m = /^(?:Digit|Numpad)(\d)$/.exec(e.code); if (m) press(m[1]); else if (e.code === 'Backspace') press('x'); else if (e.code === 'Escape') this.closePin(); e.preventDefault(); e.stopImmediatePropagation(); }, { capture: true });
    this.pin = ''; show();
  }
  openPin() {
    const g = this.g; if (g.attract) g.stopAttract();
    if (g.extras.open) { $(g.extras.open).classList.add('hidden'); g.extras.open = null; }
    this.pin = ''; this.pinBad = 0; $('pinMsg').textContent = 'PIN del personal'; $('pinDots').textContent = '○○○○'; g.extras.open = 'pinPad'; $('pinPad').classList.remove('hidden'); g.audio.click();
  }
  closePin() { if (this.g.extras.open === 'pinPad') this.g.extras.open = null; $('pinPad').classList.add('hidden'); this.pin = ''; }
  // la palabra se escribió: deshacer lo que esas teclas pudieron haber hecho y abrir el panel
  secret(t0) {
    const g = this.g;
    if (g.muteAt && g.muteAt > t0) g.toggleMute();
    if (g.mg.active && g.mg.startedAt > t0) g.mg.cancel();
    if (g.extras.open === 'guide') return this.close();
    if (g.extras.open === 'scLoad') return;
    if (g.attract) g.stopAttract();
    if (g.extras.open && g.extras.open !== 'guide') { const o = g.extras.open; $(o).classList.add('hidden'); g.extras.open = null; }
    this.load();
  }
  // Pantalla de carga de 2,5 segundos con la cara mitad Capi, mitad robot; después aparece el menú
  load() {
    const g = this.g, el = $('scLoad'), cv = $('scFace');
    const x = cv.getContext('2d'), T = this.loadMs || 2500, t0 = performance.now(), col = g.extras.colors(), id = this.loadId = (this.loadId || 0) + 1;
    const msgs = ['Encendiendo circuitos…', 'Sincronizando con la red a 50 Hz…', 'Cargando las herramientas del personal…', '¡SuperCapi listo!'];
    g.extras.open = 'scLoad'; el.classList.remove('hidden'); el.classList.remove('done');
    g.audio.tone(160, 2.3, 'sawtooth', 0.035, 0, 880); [0.4, 0.9, 1.4, 1.9].forEach((w, i) => g.audio.tone(660 + i * 110, 0.08, 'square', 0.04, w));
    const step = now => {
      if (id !== this.loadId || g.extras.open !== 'scLoad') { el.classList.add('hidden'); return; }
      const k = Math.min(1, (now - t0) / T), t = (now - t0) / 1000;
      drawSuperFace(x, t, col, k * 3);
      $('scBar').style.width = (k * 100).toFixed(1) + '%'; $('scPct').textContent = Math.round(k * 100) + ' %'; const m = msgs[Math.min(msgs.length - 1, Math.floor(k * (msgs.length - 1) + (k >= 1 ? 1 : 0)))]; if ($('scMsg').textContent !== m) $('scMsg').textContent = m;
      if (k < 1) return requestAnimationFrame(step);
      el.classList.add('done'); g.audio.tone(523, 0.18, 'square', 0.05); g.audio.tone(784, 0.3, 'square', 0.05, 0.12);
      setTimeout(() => { if (id !== this.loadId || g.extras.open !== 'scLoad') return; el.classList.add('hidden'); g.extras.open = null; this.openPanel(); }, 280);
    };
    requestAnimationFrame(step);
  }
  openPanel() {
    const g = this.g;
    try { const f = $('gFace').getContext('2d'); drawSuperFace(f, 1, g.extras.colors()); } catch (e) { /* sin retrato */ }
    g.extras.open = 'guide'; $('guide').classList.remove('hidden'); g.audio.click(); this.confirm = 0; $('gReset').textContent = 'Reiniciar estadísticas'; $('gCopy').textContent = 'Copiar resumen'; $('gText').classList.add('hidden');
    this.build(); this.render();
  }
  close() { if (this.g.extras.open === 'guide') { $('guide').classList.add('hidden'); this.g.extras.open = null; this.g.stats.flush(); } }
  btn(label, fn, cls = '') { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ghost ' + cls; b.innerHTML = label; b.onclick = () => { fn(); this.render(); }; return b; }
  build() {
    const g = this.g, M = g.missions, G = g.grid, box = $('gActions'); box.textContent = '';
    const sec = (title, ...kids) => { const s = document.createElement('section'); const h = document.createElement('h3'); h.textContent = title; s.appendChild(h); const row = document.createElement('div'); row.className = 'gRow'; kids.forEach(k => row.appendChild(k)); s.appendChild(row); box.appendChild(s); return row; };
    const jump = (mode, phase) => () => { this.close(); g.play(mode, phase, null, M.level || 'ingeniero', { guide: true }); };
    const seqs = SEQ;
    for (const mode of ['corta', 'larga']) sec(mode === 'corta' ? 'Ir a la historia corta' : 'Ir a la historia larga', ...seqs[mode].map((k, i) => this.btn(`<b>${i + 1}</b> ${MIS[k]}`, jump(mode, i), 'gMis')), this.btn('Modo libre', jump(mode, seqs[mode].length), 'gMis'));
    sec('Partida', this.btn('Nueva partida con tutorial', () => { this.close(); g.play('larga', 0, null, M.level || 'ingeniero', { guide: true, tutorial: true }); }), this.btn('Volver al título', () => { this.close(); if (g.mode === 'play') g.toTitle(); }));
    sec('Hora y clima', this.btn('Amanecer con neblina', () => { G.hour = 6.4; }), this.btn('Mediodía', () => { G.hour = 12; }), this.btn('Atardecer', () => { G.hour = 18.4; }), this.btn('Noche', () => { G.hour = 21.5; }),
      this.btn('Tormenta', () => { G.cloudTarget = 0.95; G.cloud = 0.95; G.windTarget = 1; }), this.btn('Despejar', () => { G.cloudTarget = 0; G.cloud = Math.min(G.cloud, 0.3); }),
      this.btn('', () => { if (g.clockStopped != null) { G.clockRate = g.clockStopped; g.clockStopped = null; } else { g.clockStopped = G.clockRate; G.clockRate = 0; } }, 'gClock'));
    sec('Red eléctrica', this.btn('Provocar una avería', () => { if (g.mode === 'play') M.randomFault(); }), this.btn('Reparar todo', () => M.clearFaults()), this.btn('', () => g.setPaused(!g.paused), 'gPause'));
    sec('Pantalla', Object.assign(this.btn('', () => window.__capiSettings.setBig(!window.__capiSettings.big, true), 'bigToggle'), {}), this.btn('', () => g.medidor.toggle(), 'gFps'), this.btn('', () => { g.campo.cycleSeason(); this.render(); }, 'gSeason'));
    sec('Trajes especiales (vestuario de Capi)', this.btn('', () => { window.__capiSettings.setEspeciales(!window.__capiSettings.especiales); if (g.extras) g.extras.checkSpecial(); }, 'espToggle'));
    const S = window.__capiSettings, mark = () => { box.querySelectorAll('.gFest').forEach(b => { const on = (S.fest || '') === b.dataset.fest; b.classList.toggle('gSel', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); const kb = box.querySelector('.gKick'); if (kb) { kb.disabled = !S.fest; kb.title = { carnaval: 'Pone el atardecer y trae las llamadas a la rambla', patrimonio: 'Pone la mañana y arranca la visita guiada en la plaza', fiestas: 'Cuenta regresiva y fuegos de Año Nuevo', criolla: 'Pone la tarde y arranca el desfile de tropillas en el ruedo', museos: 'Pone la noche y arranca la proyección en la torre', reyes: 'Pone la noche y llegan los Reyes Magos con sus camellos a la plaza', patrias: 'Pone la mañana y arranca el desfile escolar con banda por el bulevar', ciencia: 'Pone la mañana y arranca la carrera de autitos solares en la feria de ciencia' }[S.fest] || 'Primero elegí una fiesta'; } };
    const kick = this.btn('¡Empezar la fiesta ahora!', () => { this.close(); g.fiestas.kick(); }, 'gKick');
    sec('Fiestas (decoración de temporada)', ...[['', 'Sin fiesta'], ['carnaval', 'Carnaval'], ['criolla', 'Semana Criolla'], ['patrimonio', 'Día del Patrimonio'], ['museos', 'Museos en la Noche'], ['fiestas', 'Fin de año'], ['reyes', 'Noche de Reyes'], ['patrias', 'Fiestas patrias'], ['ciencia', 'Semana de la Ciencia']].map(([k, label]) => { const b = this.btn(label, () => { S.setFest(k); mark(); }, 'gFest'); b.dataset.fest = k; return b; }), kick);
    mark();
    window.__capiSettings.apply();
  }
  render() {
    const g = this.g, d = g.stats.d, G = g.grid; g.stats.flush();
    $('gHour').value = G.hour; $('gHourV').textContent = `${String(Math.floor(G.hour) % 24).padStart(2, '0')}:${String(Math.floor((G.hour % 1) * 60)).padStart(2, '0')}`;
    document.querySelectorAll('.gClock').forEach(b => { b.textContent = g.clockStopped != null ? 'Reanudar el reloj' : 'Detener el reloj'; });
    document.querySelectorAll('.gPause').forEach(b => { b.textContent = g.paused ? 'Reanudar el juego' : 'Pausar el juego'; });
    document.querySelectorAll('.gSeason').forEach(b => { b.textContent = 'Estación del año: ' + g.campo.seasonLabel(); });
    document.querySelectorAll('.gFps').forEach(b => { b.textContent = g.medidor.on ? 'Ocultar el medidor de cuadros' : 'Mostrar el medidor de cuadros'; });
    $('gSince').textContent = fmtDate(d.since);
    const avg = d.sessions ? d.sessionSec / d.sessions : 0, tiles = [
      ['Partidas nuevas', d.games, `rápida ${d.mode.rapida || 0} · corta ${d.mode.corta} · larga ${d.mode.larga} · gira ${d.mode.gira || 0}`], ['Historias terminadas', d.done.corta + d.done.larga, `corta ${d.done.corta} · larga ${d.done.larga}`],
      ['Duración media de la visita', mmss(avg), `${d.sessions} visitas`], ['Tiempo total jugado', mmss(d.playSec), `${d.cont} partidas continuadas`],
      ['Tutorial', `${d.tut.done} de ${d.tut.start}`, `completos · ${d.tut.skip} salteados`], ['Nivel elegido', `${d.level.explorador} / ${d.level.ingeniero}`, 'Explorador / Ingeniero'],
      ['Chispas encontradas', d.sparks, `${d.favors} favores cumplidos`], ['Feria de minijuegos', d.feria, 'juegos sueltos'],
      ...[['rapida', 'Lo que tarda la rápida'], ['corta', 'Lo que tarda la corta'], ['cap1', 'Lo que tarda el capítulo 1'], ['cap2', 'Lo que tarda el capítulo 2']].map(([k, t]) => { const q = g.stats.tarda(k); return [t, q ? mmss(q.med) : 'sin datos', q ? `de ${Math.round(q.a / 60)} a ${Math.round(q.b / 60)} min · ${q.n} terminadas` : 'se mide al terminarla']; })];
    $('gTiles').innerHTML = tiles.map(([a, b, c]) => `<div class="gTile"><em>${a}</em><b>${b}</b><span>${c}</span></div>`).join('');
    // partidas por día (últimos 14 días)
    const cv = $('gDays'), x = cv.getContext('2d'), W = cv.width, H = cv.height, days = [];
    for (let i = 13; i >= 0; i--) { const t = new Date(Date.now() - i * 864e5), k = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); days.push([k, d.days[k] || 0, t]); }
    const mx = Math.max(1, ...days.map(q => q[1])); x.clearRect(0, 0, W, H); x.font = '700 15px Nunito, sans-serif'; x.textAlign = 'center';
    days.forEach(([k, n, t], i) => { const bw = (W - 20) / 14, bx = 10 + i * bw, bh = (H - 38) * n / mx; x.fillStyle = i === 13 ? '#ffc93c' : '#4fc3f7'; x.fillRect(bx + 3, H - 20 - bh, bw - 6, Math.max(n ? 2 : 0, bh)); x.fillStyle = '#a9bbd6'; x.fillText(String(t.getDate()), bx + bw / 2, H - 6); if (n) { x.fillStyle = '#fff7e6'; x.fillText(String(n), bx + bw / 2, H - 25 - bh); } });
    // misiones y minijuegos
    $('gMis').innerHTML = Object.keys(MIS).map(k => `<tr><td>${MIS[k]}</td><td>${d.missions[k] || 0}</td></tr>`).join('');
    { const T = g.stats.trabas(), c = v => v >= 40 ? 'gMal' : v >= 20 ? 'gOjo' : ''; $('gTra').innerHTML = T.length ? T.map(q => `<tr><td>${MG_NAMES[q.k]}</td><td>${q.e}</td><td>${q.ter} %</td><td class="${c(q.dej)}">${q.dej} %${q.qs != null ? `<small>a los ${q.qs} s${q.niv ? ` · parte ${q.niv}` : ''}</small>` : ''}</td><td class="${c(q.ma)}">${q.ma} %</td><td class="${c(q.co)}">${q.co} %</td></tr>`).join('') : '<tr><td colspan="6">Todavía no hay datos: se anotan a medida que juegan.</td></tr>'; }
    const mgs = Object.keys(MG_NAMES).filter(k => d.mg[k]).sort((a, b) => d.mg[b].n - d.mg[a].n);
    $('gMg').innerHTML = mgs.length ? mgs.map(k => { const r = d.mg[k]; return `<tr><td>${MG_NAMES[k]}</td><td>${r.n}</td><td>${r.won}</td><td>${r.won ? Math.round(r.sec / r.won) + ' s' : '-'}</td></tr>`; }).join('') : '<tr><td colspan="4">Todavía no se jugó ningún minijuego.</td></tr>';
  }
}
