// Lo que se lee y se toca durante las pistas y las maniobras en 3D: tarjeta de entrada, puesto, avance, avisos y resultado.
import { reloj } from './pista.js';
import { clamp, cuantos } from './util.js';
import { ICONOS, PISTAS } from './pistas.js';
import { EQUIPOS } from './copa.js';
import { Mano } from './mano.js';
import { T, tac } from './tactil.js';

const $ = id => document.getElementById(id), ver = (id, on) => $(id).classList.toggle('hidden', !on), txt = (id, s) => { const e = $(id); s = T(s); if (e._s !== s) { e._s = s; e.textContent = s; } };
const RAYO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 1 4 14h6.5L9 23l11-14h-7z"/></svg>';
export class PiUI {
  constructor(g) {
    this.g = g; const L = $('piToca'), P = new Map(); this.a = null; const jug = () => this.a, dentro = e => { e.preventDefault(); L.setPointerCapture(e.pointerId); };
    // dedo o mouse apretado: Capi va hacia ahí. Segundo dedo: salta. Botón derecho: gira la cámara.
    L.addEventListener('pointerdown', e => { const a = jug(); if (!a) return; dentro(e); if (e.button === 2) { P.set(e.pointerId, { r: 1, x: e.clientX }); return; } if (a.est === 'corre' && [...P.values()].some(q => !q.r)) { P.set(e.pointerId, { s: 1 }); a.saltar(); return; } P.set(e.pointerId, { x: e.clientX }); a.puntero('baja', e.clientX, e.clientY, e.pointerId); });
    L.addEventListener('pointermove', e => { const a = jug(), q = P.get(e.pointerId); if (!a) return; if (!q) { if (e.pointerType === 'mouse' && a.est !== 'corre') a.puntero('mueve', e.clientX, e.clientY, e.pointerId); return; } if (q.r) { if (a.est === 'corre') a.puntero('gira', e.clientX - q.x, 0); q.x = e.clientX; return; } if (!q.s) a.puntero('mueve', e.clientX, e.clientY, e.pointerId); });
    const up = e => { const a = jug(), q = P.get(e.pointerId); P.delete(e.pointerId); if (a && q && !q.r && !q.s) a.puntero('sube', e.clientX, e.clientY, e.pointerId); }; L.addEventListener('pointerup', up); L.addEventListener('pointercancel', up); L.addEventListener('contextmenu', e => e.preventDefault());
    $('piSalto').addEventListener('pointerdown', e => { e.preventDefault(); const a = jug(); if (a && a.saltar) a.saltar(); $('piSalto').classList.add('ya'); setTimeout(() => $('piSalto').classList.remove('ya'), 130); });
    const b = (id, f) => $(id).addEventListener('click', e => { e.currentTarget.blur(); const a = jug(); if (a) { g.audio.click(); f(a); } });
    b('piIr', a => a.lista && a.empezar(a.juego3 ? 0 : false)); b('piPaseo', a => a.lista && a.empezar(a.juego3 ? 1 : true)); b('piMan', a => a.lista && (a.juego3 ? a.empezar(2) : a.aManiobra())); b('piNo', () => g.mg.cancel()); b('piSalir', () => g.mg.cancel()); b('piOtra', a => { this.limpio(); a.otra(a.paseo); }); b('piSeguir', a => this.seguir(a)); b('prSeguir', a => g.mg.fin3(true, a));
    this.dots = [...$('piVec').children]; this.mano = new Mano(); b('piQue', () => this.que($('piAyu').classList.contains('hidden')));
  }
  limpio() { for (const i of ['piCard', 'piFin', 'piPreg', 'piHud', 'piSec', 'piSalto', 'piAv', 'piNota', 'piNum', 'piMani', 'piExtra', 'piSalir', 'jgBar']) ver(i, false); this.notaT = 0; this.secT = 0; this.avT = 0; this.sel = 0; }
  // la explicación en tres pasos queda a mano, pero no es obligación: el gesto lo muestra la mano (mano.js)
  que(on) { ver('piAyu', on); $('piQue').setAttribute('aria-expanded', on ? 'true' : 'false'); txt('piQue', on ? 'Menos' : '¿Cómo se juega?'); }
  nada() { this.mano.limpia(null); this.a = null; this.limpio(); ver('pista', false); document.body.classList.remove('enpista'); }
  abre(a) { this.a = a; this.limpio(); this.que(false); this.mano.limpia(a); $('pista').classList.toggle('juego', !!a.juego3); ver('pista', true); document.body.classList.add('enpista'); }

  // ---------- tarjeta de entrada ----------
  carga(a) {
    this.abre(a); this.rotulos([['¡A correr!'], ['Modo Paseo', 'más lento y sin caídas'], ['Solo la maniobra', 'sin la carrera']]); const d = a.def, o = a.o; $('piCard').style.setProperty('--c', d.css); $('pista').classList.add('tapa'); txt('piNom', d.nombre); txt('piSub', o.copa ? `Copa Renovable · pista ${o.copa.i + 1} de ${o.copa.n}` : o.equipo ? `Turno del equipo ${EQUIPOS[o.equipo.i].n} · ${o.equipo.i + 1} de ${o.equipo.n}` : d.sub); $('piSub').style.color = o.equipo ? EQUIPOS[o.equipo.i].css : ''; $('piIco').innerHTML = ICONOS[d.id];
    $('piPasos').innerHTML = ''; d.pasos.forEach((p, i) => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = p[0]; s.textContent = p[1]; li.append(b, s); li.dataset.n = i + 1; $('piPasos').append(li); });
    const t = tac.on || matchMedia('(pointer:coarse)').matches; txt('piComo', t ? 'Tocá hacia donde querés correr. Para saltar, el botón grande.' : 'Flechas o WASD para correr, Espacio para saltar. También podés tocar o hacer clic hacia donde querés ir.');
    this.barra(0.08); ver('piCard', true); this.g.extras.respiro(); $('piCard').classList.remove('lista'); for (const i of ['piIr', 'piPaseo', 'piMan']) $(i).disabled = true; ver('piMan', !o.copa && !o.equipo); this.btns = o.copa || o.equipo ? ['piIr', 'piPaseo', 'piQue', 'piNo'] : ['piIr', 'piPaseo', 'piMan', 'piQue', 'piNo'];
  }
  rotulos(L) { ['piIr', 'piPaseo', 'piMan'].forEach((id, i) => { const e = $(id), t = L[i]; e.textContent = t ? t[0] : ''; if (t && t[1]) { const q = document.createElement('small'); q.textContent = t[1]; e.append(q); } }); }
  // la misma tarjeta para los juegos de las misiones (juego3.js)
  pasos(d) { $('piPasos').innerHTML = ''; d.pasos.forEach((p, i) => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = p[0]; s.textContent = p[1]; li.append(b, s); li.dataset.n = i + 1; $('piPasos').append(li); }); }
  cargaJ(a) {
    this.abre(a); const d = a.def, M = d.modos || [['¡A jugar!'], ['Sin apuro', 'más tiempo y más ayuda']]; $('piCard').style.setProperty('--c', d.css); $('pista').classList.add('tapa'); txt('piNom', d.nombre); txt('piSub', d.sub); $('piSub').style.color = ''; $('piIco').innerHTML = ICONOS[d.ico]; this.pasos(d);
    const t = tac.on || matchMedia('(pointer:coarse)').matches; txt('piComo', t ? d.como[0] : d.como[1]); this.rotulos(M); this.barra(0.08); ver('piCard', true); this.g.extras.respiro(); $('piCard').classList.remove('lista'); const B = ['piIr', 'piPaseo', 'piMan']; for (const i of B) $(i).disabled = true; ver('piMan', M.length > 2); this.btns = B.slice(0, M.length).concat('piQue', 'piNo');
  }
  jugarJ(a) { this.limpio(); this.gu = null; this.btns = null; this.jgF = null; txt('piManT', a.def.nombre); $('piMani').classList.remove('bien', 'corto'); ver('piMani', true); ver('piSalir', true); ver('jgBar', true); this.barraJ(a); }
  // cuánto lugar tapan los carteles de arriba y de abajo (en partes del alto)
  margenes() { const h = innerHeight, m = $('piMani').getBoundingClientRect(), b = $('jgBar').getBoundingClientRect(); $('pista').style.setProperty('--jb', (b.height ? h - b.top : 20) + 'px'); return [Math.min(0.42, ((m.bottom || 0) + 60) / h), Math.min(0.4, b.height ? (h - b.top + 10) / h : 0.05)].map(v => Math.round(v * 50) / 50); }
  // barra de abajo: medidores, botones y la mano de Capi. Se rehace solo cuando cambia qué hay
  barraJ(a) {
    const F = a.med.map(m => m.t + (m.reg ? '#' : '')).join('|') + '/' + a.bots.map(b => b.t + (b.s || '')).join('|') + '/' + a.pideMano, M = $('jgMed'), B = $('jgBot');
    if (F !== this.jgF) {
      this.jgF = F; M.innerHTML = ''; B.innerHTML = ''; a.med.forEach((m, i) => { const e = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); e.className = 'jgM'; b.textContent = m.t; e.append(b, s); if (m.reg) { const r = document.createElement('input'); r.type = 'range'; r.tabIndex = -1; r.min = m.reg[0]; r.max = m.reg[1]; r.step = m.reg[2]; r.setAttribute('aria-label', m.t); r.oninput = () => { const q = a.med[i]; if (q && q.f) q.f(+r.value); }; e.classList.add('reg'); e.append(r); } else e.append(document.createElement('i')); M.append(e); });
      const bo = (t, s, f, c) => { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.className = 'btn ' + c; b.textContent = t; if (s) { const q = document.createElement('small'); q.textContent = s; b.append(q); } b.onclick = () => { b.blur(); if (this.a !== a || a.est !== 'juega') return; this.g.audio.click(); f(); }; B.append(b); return b; };
      a.bots.forEach((q, i) => bo(q.t, q.s, () => { const z = a.bots[i]; if (z && !z.off) z.f(); }, q.pri ? '' : 'ghost')); if (a.pideMano) bo('Una mano, Capi', '', () => a.mano(), 'ghost mano'); ver('jgMed', a.med.length > 0); ver('jgBot', B.children.length > 0); if (a.mgT) a.mgT = 0;
    }
    a.med.forEach((m, i) => { const e = M.children[i], s = e.children[1], r = e.children[2]; if (s._s !== m.v) { s._s = m.v; s.textContent = m.v; } if (m.reg) { if (document.activeElement !== r && +r.value !== m.k) r.value = m.k; return; } const k = `${Math.round(clamp(m.k, 0, 1) * 1000) / 10}%`, z = m.fr ? m.fr : `linear-gradient(90deg,${m.c || 'var(--leaf)'} ${k},#2c4373 0)`; if (r._z !== z) { r._z = z; r.style.background = z; } const w = m.m == null ? '' : Math.round(m.m * 1000) / 10 + '%'; if (r._w !== w) { r._w = w; r.classList.toggle('meta', !!w); r.style.setProperty('--m', w); } e.classList.toggle('llego', !!w && m.c === 'var(--leaf)'); });
    a.bots.forEach((q, i) => { const e = B.children[i]; if (!e) return; if (e.disabled !== !!q.off) e.disabled = !!q.off; e.classList.toggle('sel', !!q.on); });
  }
  finalJ(a) {
    this.limpio(); $('piFin').classList.remove('abajo'); ver('piRay', true); $('piRay').style.gridTemplateColumns = ''; ver('piMarca', false); ver('piCopa', false); ver('piOtra', true); const d = a.def, n = a.res.filter(r => r[2]).length; $('piFin').style.setProperty('--c', d.css); txt('piFinT', n === 3 ? '¡Perfecto!' : '¡Lo lograste!'); txt('piFinD', d.gano); $('piRay').innerHTML = '';
    a.res.forEach((q, i) => { const e = document.createElement('li'); e.className = q[2] ? 'on' : ''; e.style.setProperty('--i', i); e.innerHTML = RAYO; const b = document.createElement('b'), s = document.createElement('span'); b.textContent = q[0]; s.textContent = q[1]; e.append(b, s); $('piRay').append(e); }); txt('piDato', d.dato); txt('piSeguir', 'Seguir'); ver('piFin', true); this.g.extras.respiro(500); this.btns = ['piSeguir', 'piOtra']; this.sel = 0; this.marca(); this.g.audio.cheer(1);
  }
  barra(k) { $('piBarra').style.setProperty('--k', k); }
  lista(a) { $('pista').classList.remove('tapa'); $('piCard').classList.add('lista'); for (const i of ['piIr', 'piPaseo', 'piMan']) $(i).disabled = false; this.sel = 0; this.marca(); void a; }
  marca() { (this.btns || []).forEach((b, i) => $(b).classList.toggle('sel', i === this.sel)); }
  tecla(c) { const B = this.btns; if (!B) return; if (c === 'ArrowRight' || c === 'ArrowDown') this.sel = (this.sel + 1) % B.length; else if (c === 'ArrowLeft' || c === 'ArrowUp') this.sel = (this.sel + B.length - 1) % B.length; else if (c === 'Space' || c === 'Enter' || c === 'KeyE') { const b = $(B[this.sel]); if (!b.disabled) b.click(); return; } this.marca(); }

  // ---------- jugando ----------
  jugar(a) { this.limpio(); this.btns = null; ver('piHud', true); ver('piSalto', true); ver('piSalir', true); $('piLuz').innerHTML = a.luces.map(() => `<i>${RAYO}</i>`).join(''); this.nl = -1; $('piHud').classList.toggle('paseo', !!a.paseo); }
  cuenta(n) { ver('piNum', n > 0); if (n > 0) txt('piNum', String(n)); }
  seccion(s) { txt('piSecT', s[0]); txt('piSecS', s[1]); ver('piSec', true); this.secT = 4.2; }
  nota(s, f) { if (!f && this.notaT > 0.8) return; txt('piNota', s); ver('piNota', true); this.notaT = 2.2; }
  aviso(s, k) { txt('piAvT', s); $('piAv').style.setProperty('--k', k); ver('piAv', true); this.avT = 0.25; }
  extra(s, k, mal) { const on = s != null; ver('piExtra', on); if (on) { txt('piExT', s); $('piExtra').style.setProperty('--k', k); $('piExtra').classList.toggle('mal', !!mal); } }
  enManiobra(a) { for (const i of ['piHud', 'piSec', 'piSalto', 'piAv', 'piNum', 'piExtra']) ver(i, false); this.maniobra(a, true); }
  // maniobra: título, ayuda y estado. a.ap es el aparato
  maniobra(a, sigue) { if (!sigue) this.abre(a); $('pista').classList.remove('tapa'); this.btns = null; $('piMani').classList.remove('corto'); txt('piManT', a.ap.L.title); ver('piMani', true); ver('piSalir', true); }
  tic(a, dt) {
    if (this.a !== a) return; if (this.notaT > 0 && (this.notaT -= dt) <= 0) ver('piNota', false); if (this.secT > 0 && (this.secT -= dt) <= 0) ver('piSec', false); if (this.avT > 0 && (this.avT -= dt) <= 0) ver('piAv', false);
    this.mano.tic(a, dt, a.juego3 ? a.est === 'juega' : a.est === 'cuenta' || a.est === 'corre');
    if (a.juego3) { if (a.est !== 'juega' && a.est !== 'gana') return; txt('piManH', a.guia); if (this.gu !== a.guia) { this.gu = a.guia; this.guT = 0; } this.guT += dt; $('piMani').classList.toggle('corto', innerHeight <= 480 && this.guT > 7); txt('piManE', a.dice); ver('piManE', !!a.dice); $('piMani').classList.toggle('bien', a.est === 'gana'); this.barraJ(a); return; }
    if (a.ap && (a.est === 'maniobra' || !a.def)) { txt('piManH', a.ap.ayudaTxt); const e = a.ap.estado() || ''; txt('piManE', e); ver('piManE', !!e); $('piMani').classList.toggle('bien', !!a.ap.fin); return; }
    if (a.est !== 'corre' && a.est !== 'cuenta') return; txt('piPos', a.paseo ? 'Paseo' : (a.puesto || 1) + '.º'); txt('piDe', a.paseo ? 'sin apuro' : 'de 4'); txt('piT', reloj(a.tiempo)); const L = a.ruta.L; if ((this.dt = (this.dt || 0) - dt) <= 0) { this.dt = 0.1; this.dots.forEach((d, i) => { const q = i ? a.ri[i - 1] : a.yo; d.style.left = Math.min(100, Math.max(0, q.s / L * 100)) + '%'; }); }
    if (this.nl !== a.nl) { this.nl = a.nl; [...$('piLuz').children].forEach((e, i) => e.classList.toggle('on', i < a.nl)); }
  }

  // ---------- podio ----------
  podio(a, d) {
    this.abre(a); $('pista').classList.remove('tapa'); const F = $('piFin'); F.classList.add('abajo'); F.style.setProperty('--c', '#ffc93c'); $('piRay').innerHTML = ''; ver('piMarca', false); ver('piCopa', false); ver('piOtra', false); txt('piSeguir', 'Terminar');
    if (d.T) { txt('piFinT', `¡Ganó el equipo ${d.T[0].e.n}!`); txt('piFinD', `${PISTAS[d.pista].nombre}: primero cuentan los rayos y, si empatan, el tiempo.`); d.T.forEach((q, i) => { const li = document.createElement('li'); li.className = 'eq'; li.style.setProperty('--q', q.e.css); const b = document.createElement('b'), s = document.createElement('span'); b.textContent = `${i + 1}.º ${q.e.n}`; s.textContent = `${q.rayos} ${q.rayos === 1 ? 'rayo' : 'rayos'} · ${q.t ? reloj(q.t) : 'en Modo Paseo'}`; li.append(b, s); $('piRay').append(li); }); a.def = PISTAS[d.pista]; a.podioEq = true; txt('piDato', a.def.dato); $('piRay').style.gridTemplateColumns = `repeat(${Math.min(d.T.length, innerWidth < 640 ? 2 : 4)},1fr)`; }
    else { txt('piFinT', `¡Copa de ${d.metal}!`); txt('piFinD', `Juntaste ${cuantos(d.tot, 'rayo')} de 18 en las seis pistas.`); txt('piDato', 'Viento, agua, sol y biomasa se turnan: cuando una baja, otra sube, y la red las mantiene en equilibrio.'); $('piRay').style.gridTemplateColumns = ''; ver('piRay', false); }
    ver('piFin', true); this.g.extras.respiro(500); this.btns = ['piSeguir']; this.sel = 0; this.marca();
  }
  // en la feria, después de la pista viene una pregunta corta (en las misiones no: ahí la hace un personaje)
  seguir(a) {
    const d = a.def, o = a.o; if (!d || !d.pregunta || a.pregunto || !o.arcade || o.equipo || (!a.podioEq && (this.hechas || (this.hechas = new Set())).has(d.id))) return this.g.mg.fin3(true, a);
    a.pregunto = true; if (!this.hechas) this.hechas = new Set(); txt('prT', a.podioEq ? 'Una pregunta para todos los equipos' : 'Una pregunta'); const q = d.pregunta; this.limpio(); txt('prP', q.p); ver('prX', false); $('piPreg').style.setProperty('--c', d.css); const B = $('prR'); B.innerHTML = ''; this.btns = []; q.r.map(r => [Math.random(), r]).sort((x, y) => x[0] - y[0]).forEach(([, r], i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ghost'; b.id = 'prR' + i; b.textContent = r.t; if (r.ok) b.dataset.ok = 1; b.onclick = () => { b.blur(); if (this.dada) return; this.dada = true; this.hechas.add(d.id); { const S = this.g.stats, D = S.d.q || (S.d.q = {}), e = D[(a.juego3 ? 'juego:' : 'pista:') + d.id] || (D[(a.juego3 ? 'juego:' : 'pista:') + d.id] = { n: 0, ok: 0, pick: {} }); e.n++; if (r.ok) e.ok++; else S.inc(e.pick, q.r.indexOf(r)); S.dirty = true; } [...B.children].forEach((e, j) => { e.disabled = true; e.classList.remove('sel'); if (e.dataset.ok) e.classList.add('bien'); void j; }); b.classList.add(r.ok ? 'bien' : 'mal'); txt('prX', r.x); ver('prX', true); txt('prSeguir', 'Seguir'); if (r.ok) { this.g.audio.ok(); this.g.audio.fanfare(); { const q = a.yo ? a.yo.p : a.cap && a.cap.c.pos; if (a.fx && q) a.fx.confetti(q.x, q.y + 4, q.z, 90); } } else this.g.audio.click(); this.btns = ['prSeguir']; this.sel = 0; this.marca(); }; B.append(b); this.btns.push(b.id); });
    this.dada = false; txt('prSeguir', 'Seguir sin responder'); this.btns.push('prSeguir'); ver('piPreg', true); this.g.extras.respiro(500); this.sel = 0; this.marca();
  }

  // ---------- resultado ----------
  final(a) {
    this.limpio(); $('piFin').classList.remove('abajo'); ver('piRay', true); $('piRay').style.gridTemplateColumns = ''; ver('piMarca', true); ver('piOtra', !a.o.equipo); const d = a.def, o = a.o, r = a.rayos, n = r[0] + r[1] + r[2]; $('piFin').style.setProperty('--c', d.css); txt('piFinT', n === 3 ? '¡Pista completa!' : '¡Llegaste!'); txt('piFinD', d.gano); const li = [['Llegar a la meta', a.paseo ? 'en Modo Paseo' : `${a.lleg}.º de 4 · ${reloj(a.tiempo)}`], ['Juntar las 5 luces', `${a.nl} de ${a.luces.length}`], ['La maniobra sin fallar', r[2] ? 'perfecta' : a.ap.fallos ? (a.ap.fallos === 1 ? '1 falla' : a.ap.fallos + ' fallas') : 'con ayuda']];
    $('piRay').innerHTML = ''; li.forEach((q, i) => { const e = document.createElement('li'); e.className = r[i] ? 'on' : ''; e.style.setProperty('--i', i); e.innerHTML = RAYO; const b = document.createElement('b'), s = document.createElement('span'); b.textContent = q[0]; s.textContent = q[1]; e.append(b, s); $('piRay').append(e); });
    txt('piMarca', a.paseo ? 'El Modo Paseo no cuenta para la marca del día.' : a.record ? (a.antes ? `¡Nueva mejor marca del día! La anterior era ${reloj(a.antes)}.` : 'Es la primera marca del día: quedó como fantasma para el próximo.') : `Mejor marca del día: ${reloj(a.mejor)}`); txt('piDato', d.dato);
    if (o.copa) { o.copa.rayos[o.copa.i] = n; const t = o.copa.rayos.reduce((x, y) => x + (y || 0), 0), u = o.copa.i === o.copa.n - 1; txt('piCopa', u ? `Copa Renovable terminada: ${cuantos(t, 'rayo')} de ${o.copa.n * 3}. ${t >= 15 ? '¡Copa de oro!' : t >= 10 ? '¡Copa de plata!' : '¡Copa de bronce!'}` : `Copa Renovable: ${t === 1 ? 'va' : 'van'} ${cuantos(t, 'rayo')} de ${(o.copa.i + 1) * 3}`); txt('piSeguir', u ? 'Terminar la Copa' : 'Siguiente pista'); } else if (o.equipo) { const q = o.equipo, u = q.i === q.n - 1; txt('piCopa', `Equipo ${EQUIPOS[q.i].n}: ${n} ${n === 1 ? 'rayo' : 'rayos'}. ${u ? '¡Ahora, el podio!' : `Ahora le toca al equipo ${EQUIPOS[q.i + 1].n}.`}`); txt('piSeguir', u ? 'Ver el podio' : `Turno del equipo ${EQUIPOS[q.i + 1].n}`); } else txt('piSeguir', 'Seguir'); ver('piCopa', !!o.copa || !!o.equipo);
    ver('piFin', true); this.g.extras.respiro(500); this.btns = o.equipo ? ['piSeguir'] : ['piSeguir', 'piOtra']; this.sel = 0; this.marca(); this.g.audio.cheer(1);
  }
}
