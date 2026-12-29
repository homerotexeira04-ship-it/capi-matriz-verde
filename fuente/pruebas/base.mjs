// Lo que comparten todas las pruebas: un servidor propio, el navegador sin pantalla y el juego manejado a mano, cuadro por cuadro.
// Se prueban los archivos que se publican (la raíz del repositorio) o, si existe, ../web. Con CAPI_DIR se elige otra carpeta.
import http from 'http'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const AQUI = path.dirname(fileURLToPath(import.meta.url));
let pw; for (const d of [import.meta.url, '/opt/npm-tools/node_modules/']) try { pw = createRequire(d)('playwright'); break; } catch { /* probar el siguiente */ }
if (!pw) throw new Error('Falta Playwright: npm i --no-save playwright');
export const leer = f => fs.readFileSync(path.join(AQUI, f), 'utf8');
export const DIR = path.resolve(process.env.CAPI_DIR || (fs.existsSync(path.join(AQUI, '../web/game.js')) ? path.join(AQUI, '../web') : path.join(AQUI, '../..')));
const FG = path.join(AQUI, '../voces/guion.json'), GUION = fs.existsSync(FG) ? JSON.parse(fs.readFileSync(FG, 'utf8')).map(x => x.id) : null;
export async function enGuion(p, de) { if (!GUION) return; const L = await p.evaluate(() => [...(window.SINGUION || [])]); ok(`${de}: toda frase hablada está en el guion de voces`, !L.length, L.slice(0, 4).join(' | ')); }
const CAPT = path.resolve(process.env.CAPTURAS || path.join(AQUI, 'capturas')); fs.mkdirSync(CAPT, { recursive: true });
const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { const f = path.join(DIR, path.normalize(decodeURIComponent(q.url.split('?')[0]))); if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TIPO[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); export const URL0 = `http://127.0.0.1:${srv.address().port}/`;
let fallas = 0, hechas = 0; const abiertas = new Set();
export function ok(que, si, detalle = '') { hechas++; if (!si) fallas++; console.log(`${si ? '  bien ' : '  FALLA'}  ${que}${detalle !== '' ? '  · ' + detalle : ''}`); return !!si; }
export const titulo = t => console.log('\n' + t);
// abre el juego. o.pagina: index.html o kiosco.html; o.titulo: quedarse en la portada; o.vivo: que corra solo
export async function abre(w = 1280, h = 720, o = {}) {
  const b = await pw.chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] }); abiertas.add(b);
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!o.tactil, ...(o.zona ? { timezoneId: o.zona } : {}) }), p = await c.newPage(); p.b = b; p.errores = []; p.afuera = []; if (o.antes) await p.addInitScript(o.antes, o.con);
  p.on('pageerror', e => p.errores.push((e.stack || e.message).slice(0, 500)));
  p.on('console', m => { const t = m.text(); if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|ReadPixels|Automatic fallback|KHR_parallel/.test(t))) p.errores.push(t.slice(0, 500)); });
  // sin internet, como en el museo: lo que el juego pida afuera queda anotado y no sale
  await c.route(u => !u.href.startsWith(URL0) && /^https?:/.test(u.href), r => { p.afuera.push(r.request().url().slice(0, 120)); r.abort(); });
  await p.goto(URL0 + (o.pagina || 'index.html'), { waitUntil: 'commit' }); await p.waitForFunction(() => window.__game && window.__game.loaded, null, { timeout: 420000, polling: 500 });
  if (o.vivo) return p;
  await p.evaluate(leer('robots.js')); await p.evaluate(() => { window.requestAnimationFrame = () => 0; const g = __game; window.TT = g.last; window.CUADROS = (n, dt = 1000 / 60, dibuja) => { const r = g.renderer.render, c = g.renderer.compile; if (!dibuja) { g.renderer.render = () => {}; g.renderer.compile = () => {}; } for (let i = 0; i < n; i++) { TT = Math.max(TT, g.last) + dt; g.frame(TT); } g.renderer.render = r; g.renderer.compile = c; }; window.CHARLA = () => { let n = 0; while (g.ui.dlg && n++ < 80) { g.ui.dlg.n = 1e4; g.ui.advance(); } }; });
  // cada frase que un personaje dice tiene que estar en el guion de voces: si no, nunca va a tener grabación
  if (GUION) await p.evaluate(ids => { const S = new Set(ids), U = __game.ui, d = U.dialog.bind(U); window.SINGUION = new Set(); U.dialog = (L, ...a) => { for (const l of L || []) if (l && l.who && l.text && !S.has(U.idVoz(l.who, l.text))) SINGUION.add(l.who + ': ' + l.text.slice(0, 90)); return d(L, ...a); }; }, GUION);
  if (!o.titulo) await p.evaluate(() => { const g = __game; g.play('corta', 0, null, 'ingeniero'); if (g.tut.on) g.tut.skip(); CHARLA(); g.cine = null; CUADROS(3); });
  return p;
}
export async function foto(p, n) { try { await p.screenshot({ path: path.join(CAPT, n + '.jpg'), type: 'jpeg', quality: 80, timeout: 90000 }); } catch { console.log('  (sin captura ' + n + ')'); } }
export async function sinErrores(p, de) { ok(`${de}: sin errores del navegador`, !p.errores.length, p.errores.slice(0, 2).join(' / ')); if (p.errores.length) await foto(p, 'error-' + de.replace(/[^a-z0-9]+/gi, '-')); }
export async function cierra(p) { abiertas.delete(p.b); await p.b.close(); }
export async function fin() { for (const b of abiertas) await b.close().catch(() => {}); srv.close(); console.log(`\n${hechas - fallas} de ${hechas} comprobaciones bien${fallas ? ` · ${fallas} FALLAS` : ''}`); process.exit(fallas ? 1 : 0); }
process.on('unhandledRejection', async e => { ok('la prueba terminó', false, String(e && e.stack || e).slice(0, 700)); await fin(); });
export const JUEGOS = ['parque', 'grua', 'zanja', 'techo', 'caldera', 'linea', 'escondidos', 'poste', 'dia', 'frecuencia'];
