// Lo que hace la gente y no está en ningún manual: tocar dos veces, irse en el medio, dejar la pantalla sola, un guardado roto, la placa de video que se cae.
import { abre, ok, titulo, sinErrores, cierra, fin } from './base.mjs';
const CLAVES = ['capi-escuela', 'capi-obras', 'capi-vitrinas', 'capi-hallazgos', 'capi-safari', 'capi-viento', 'capi-gira', 'capi-liniero', 'capi-records', 'capi-estacion', 'capi-fauna', 'capi-pista', 'capi-ajustes', 'capi-estadisticas', 'capi-carga-v1', 'capi-matriz-verde', 'capi-calidad'];
const visible = id => `(() => { const e = document.getElementById('${id}'); return !!e && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }); })()`;

titulo('Dos toques seguidos, ventanas y diálogos que se cruzan');
{
  const p = await abre(1366, 768);
  let r = await p.evaluate(() => { const g = __game, W = g.capi.world; g.social.openArcade(); const b = document.querySelector('#arJue button'); b.click(); b.click(); let e = ''; try { CUADROS(20); } catch (x) { e = x.message; } g.mg.cancel(); try { CUADROS(20); } catch (x) { e = e || x.message; } if (g.extras.open) g.extras.close(); return { e, mundo: g.capi.world === W }; });
  ok('dos toques sobre un juego abren uno solo y Capi vuelve al mapa', !r.e && r.mundo, r.e);
  r = await p.evaluate(() => { const g = __game; g.toggleHelp(true); dispatchEvent(new KeyboardEvent('keydown', { code: 'Tab' })); CUADROS(2); const a = g.panel && g.help; g.togglePanel(false); g.toggleHelp(true); g.extras.choose('¿Seguimos?', 'Prueba', [['Sí', '']], () => {}); CUADROS(2); const b = g.help; g.extras.pick.go(0); g.toggleHelp(false); CUADROS(2); return { a, b }; });
  ok('la ayuda se cierra sola si se abre otra ventana', !r.a && !r.b, JSON.stringify(r));
  r = await p.evaluate(() => { const g = __game, L = [{ who: 'capi', text: 'Uno.' }], F = []; g.ui.dialog(L, () => F.push('a')); g.ui.dialog(L, () => F.push('b')); for (let i = 0; i < 40; i++) { if (g.ui.dlg) g.ui.advance(); CUADROS(3); } return F.join(''); });
  ok('dos charlas que caen juntas se dicen las dos, una después de la otra', r === 'ab', r);
  r = await p.evaluate(() => { const g = __game, v = () => document.getElementById('dialog').checkVisibility({ checkVisibilityCSS: true }); g.toTitle(); g.play('larga', 4, null, 'explorador', { grupo: 3 }); CUADROS(30); const a = g.extras.open === 'turno' && !v(); g.turnos.t0 = -1e4; g.turnos.ya(); CUADROS(3); const b = v() && !!g.ui.dlg; document.getElementById('bHelp').click(); CUADROS(2); const c = !v(); g.toggleHelp(false); CUADROS(2); const d = v(); g.toTitle(); return { a, b, c, d }; });
  ok('el cartel de turnos y la ayuda nunca quedan encima de una charla', Object.values(r).every(Boolean), JSON.stringify(r));
  // termina una misión y vuelve al inicio antes de que hablen: nadie tiene que aparecer sobre la portada ni avanzar la partida del que sigue
  r = await p.evaluate(async () => { const g = __game, M = g.missions; g.play('corta', 0, null, 'ingeniero'); if (g.tut.on) g.tut.skip(); CHARLA(); CUADROS(5); M.steps = () => [{ text: 'x', done: true }]; CUADROS(3); const fin = !!M.pending; delete M.steps; g.toTitle(); await new Promise(r => setTimeout(r, 3400)); CUADROS(3); return { fin, d: !!g.ui.dlg, m: g.mode }; });
  ok('al volver al inicio no queda nadie hablando sobre la portada', r.fin && !r.d && r.m === 'title', JSON.stringify(r));
  r = await p.evaluate(async () => { const g = __game, M = g.missions; g.play('corta', 0, null, 'ingeniero'); if (g.tut.on) g.tut.skip(); CHARLA(); CUADROS(5); M.steps = () => [{ text: 'x', done: true }]; CUADROS(3); delete M.steps; g.toTitle(); g.play('corta', 0, null, 'ingeniero'); if (g.tut.on) g.tut.skip(); CHARLA(); await new Promise(r => setTimeout(r, 3400)); CUADROS(3); CHARLA(); CUADROS(3); return M.phase; });
  ok('el visitante que sigue empieza en la misión 1, no en la 2', r === 0, 'fase ' + r);
  r = await p.evaluate(async () => { const g = __game; g.toTitle(); g.play('corta', 0, null, 'ingeniero'); if (g.tut.on) g.tut.skip(); CHARLA(); CUADROS(5); g.extras.from = -1; g.extras.travel(2); g.toTitle(); const f = g.extras.fading || document.getElementById('fade').classList.contains('on'); await new Promise(r => setTimeout(r, 1400)); const n = document.getElementById('note'); return { f, n: !!n && n.classList.contains('on') && /Llegaste/.test(n.textContent) }; });
  ok('irse en medio de un viaje no deja la pantalla oscura', !r.f && !r.n, JSON.stringify(r));
  await sinErrores(p, 'cruces'); await cierra(p);
}
titulo('Un doble toque no atraviesa ventanas');
for (const pagina of ['kiosco.html', 'index.html']) {
  const p = await abre(1366, 768, { titulo: 1, tactil: 1, pagina }), dos = async (s, n = 0) => { const r = await p.locator(s).nth(n).boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2; await p.touchscreen.tap(x, y); await p.touchscreen.tap(x, y); await p.waitForTimeout(50); return p.evaluate(() => { CUADROS(1); const g = __game; return [g.mode, g.extras.open, document.getElementById('chTitle').textContent, !!g.mg.active].join('|'); }); };
  { const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: 6 }); }   // como en una PC lenta: el segundo toque se procesa bastante después
  let r = await dos('#bShort'); ok(`${pagina}: queda la pregunta del nivel, sin elegir`, r === 'title|choice|¿Cómo querés jugar?|false', r);
  await p.waitForTimeout(450); const b = await p.locator('#chList .btn').first().boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await p.waitForFunction(() => __game.mode === 'play', null, { polling: 100, timeout: 15000 }).catch(() => {}); r = await p.evaluate(() => __game.mode); ok(`${pagina}: un toque normal elige y empieza`, r === 'play', r);
  if (pagina === 'kiosco.html') { await p.evaluate(() => { __game.toTitle(); CUADROS(2); }); await p.waitForTimeout(450); { const m = await p.locator('#bMas').boundingBox(); await p.touchscreen.tap(m.x + m.width / 2, m.y + m.height / 2); } await p.waitForFunction(() => __game.extras.open === 'choice', null, { polling: 100, timeout: 20000 }); await p.waitForTimeout(500); r = await dos('#chList .btn'); ok('«Más juegos»: la feria queda abierta, sin entrar a un juego', r.startsWith('title|arcade') && r.endsWith('false'), r); }
  await sinErrores(p, 'doble toque ' + pagina); await cierra(p);
}
titulo('Dedos de más y lo que deja el visitante anterior');
{
  const p = await abre(1366, 768, { tactil: 1, pagina: 'kiosco.html' }), c = await p.context().newCDPSession(p), T = (type, ...P) => c.send('Input.dispatchTouchEvent', { type, touchPoints: P.map(([x, y, id]) => ({ x, y, id })) });
  const b = await p.locator('#cL').boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  await T('touchStart', [x - 6, y, 1]); await T('touchStart', [x - 6, y, 1], [x + 6, y, 2]); await p.waitForTimeout(300); await T('touchEnd', [x + 6, y, 2]); await T('touchEnd'); await p.waitForTimeout(150);
  const a0 = await p.evaluate(() => __game.cam.yawT); await p.waitForTimeout(700); const a1 = await p.evaluate(() => __game.cam.yawT); ok('dos dedos en el botón de girar: al soltar, la cámara para', Math.abs(a1 - a0) < 1e-6, (a1 - a0).toFixed(2));
  await T('touchStart', [x, y, 3]); await p.waitForTimeout(150); await p.evaluate(() => __game.toTitle()); await p.waitForTimeout(400); const b0 = await p.evaluate(() => __game.cam.yawT); await p.waitForTimeout(600); const b1 = await p.evaluate(() => __game.cam.yawT); await T('touchEnd'); ok('si el botón desaparece con el dedo apoyado, también para', Math.abs(b1 - b0) < 1e-6, (b1 - b0).toFixed(2));
  const r = await p.evaluate(() => { const g = __game, F = () => [...document.querySelectorAll('#bmFil [data-f]')]; g.play('corta', 0, null, 'ingeniero'); if (g.tut.on) g.tut.skip(); CHARLA(); g.cine = null; CUADROS(3); g.mapa.open(); F().forEach(b => b.click()); g.mapa.close(); g.toTitle(); g.play('corta', 0, null, 'ingeniero'); return Object.values(g.mapa.show).concat(F().map(b => b.getAttribute('aria-pressed') === 'true')); });
  ok('los filtros del mapa vuelven prendidos para el que sigue', r.length === 6 && r.every(Boolean), r.join()); await sinErrores(p, 'dedos'); await cierra(p);
}
if (process.env.CORTA) await fin(); titulo('Un cuadro que falla y la placa de video que se cae');
{
  const p = await abre(1280, 720, { pagina: 'kiosco.html' }); await p.evaluate(() => { __game.capi.world = { groundAt: () => 0, terrainAt: () => -1, waterAt: () => -1e4 }; for (let i = 0; i < 40; i++) try { CUADROS(1); } catch { /* sigue */ } });
  const r = await p.evaluate(() => { const g = __game; let e = ''; try { g.play('corta', 0, null, 'ingeniero'); if (g.tut.on) g.tut.skip(); CHARLA(); CUADROS(10); } catch (x) { e = x.message; } return { e, m: g.mode }; });
  ok('si los cuadros fallan, el juego vuelve solo a la portada y se puede jugar', !r.e && r.m === 'play', r.e); ok('la falla queda anotada una sola vez', p.errores.filter(e => /resolve/.test(e)).length === 1, p.errores.length); await cierra(p);
}
for (const pagina of ['kiosco.html', 'index.html']) {
  const p = await abre(1280, 720, { titulo: 1, pagina, vivo: 1 }); await p.evaluate(() => { window.VIEJA = 1; const c = document.getElementById('gl'), x = c.getContext('webgl2') || c.getContext('webgl'); x.getExtension('WEBGL_lose_context').loseContext(); });
  await p.waitForTimeout(700); ok(`${pagina}: avisa que la imagen se está reiniciando`, await p.evaluate(visible('carga')).catch(() => true));
  const v = await p.waitForFunction(() => !window.VIEJA && window.__game && window.__game.loaded, null, { timeout: 240000, polling: 500 }).then(() => true, () => false); ok(`${pagina}: arranca de nuevo sin que nadie la toque`, v); await cierra(p);
}
titulo('Guardado roto, prohibido, y la fecha de noche');
for (const [n, v] of [['otra cosa', '[1,2,3]'], ['campos cambiados', '{"v":1,"medals":5,"d":7,"seen":3,"foto":"x","best":9,"sellos":2,"phase":3,"mode":"larga","sparks":"x","outfit":8,"favors":{"a":1},"logros":[1],"turnos":[99,"x"],"days":4,"buckets":"x","mg":0,"missions":2,"tut":5,"level":"zz","scenes":1,"_rest":"x","descarga":"y","fest":"nada","l":99,"k":"x"}'], ['prohibido', null]]) {
  const p = await abre(1280, 720, { titulo: 1, con: [CLAVES, v], antes: ([K, v]) => { if (v === null) return Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('no', 'SecurityError'); } }); if (!sessionStorage.ya) { sessionStorage.ya = 1; for (const k of K) localStorage.setItem(k, v); } } });
  const E = await p.evaluate(() => { const g = __game, E = [], $ = i => document.getElementById(i), van = (n, f) => { try { f(); CUADROS(4); } catch (e) { E.push(n + ': ' + e.message); } }, cierra = () => { if (g.extras.open === 'guide') g.guide.close(); if (g.extras.open) g.extras.close(); if (g.mg.active) g.mg.cancel(); g.toggleHelp(false); if (g.panel) g.togglePanel(false); };
    van('escuela', () => $('bSchool').click()); cierra(); van('feria', () => g.social.openArcade()); cierra(); if (!$('bCont').classList.contains('hidden')) van('continuar', () => { $('bCont').click(); if (g.tut.on) g.tut.skip(); CHARLA(); CUADROS(10); }); if (g.mode !== 'play') van('jugar', () => { g.play('corta', 0, null, 'ingeniero'); if (g.tut.on) g.tut.skip(); CHARLA(); });
    van('álbum', () => g.social.openAlbum()); cierra(); van('ropa', () => g.extras.toggleWardrobe()); cierra(); van('viento', () => g.viento.open()); cierra(); van('mapa', () => g.mapa.toggle()); cierra(); van('fauna', () => g.campo.fauna ? g.campo.fauna.openAlbum() : g.campo.openAlbum && g.campo.openAlbum()); cierra(); van('vitrinas', () => g.vitrinas.open()); cierra(); van('safari', () => g.safari.openGallery()); cierra(); van('pasaporte', () => g.viajes.openPasaporte()); cierra(); van('2050', () => g.u2050.open()); cierra(); van('panel del personal', () => { g.guide.openPanel ? g.guide.openPanel() : g.guide.show && g.guide.show(); }); cierra();
    van('pista', () => { g.mg.start('pista:sol', {}, () => {}); CUADROS(40); }); cierra(); van('guardar', () => { g.missions.save(); g.stats.endSession(); g.stats.dirty = true; g.stats.flush(); }); van('portada', () => g.toTitle()); return E; });
  ok(`guardado ${n}: todas las ventanas abren igual`, !E.length, E.slice(0, 5).join(' · ')); await sinErrores(p, 'guardado ' + n); await cierra(p);
}
{
  const p = await abre(1280, 720, { titulo: 1, antes: () => { const D = Date, H = new D(2026, 11, 29, 22, 30).getTime() - D.now(); window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + H); } static now() { return D.now() + H; } }; }, zona: 'America/Montevideo' });
  const f = await p.evaluate(() => { const g = __game; g.escuela.empieza('viento'); g.escuela.complete('viento'); return g.escuela.medals.viento; }); ok('la medalla ganada a las 22:30 lleva la fecha de ese día', f === '2026-12-29', f); await cierra(p);
}
await fin();
