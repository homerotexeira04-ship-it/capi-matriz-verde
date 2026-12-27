// Saca del código todas las frases que dicen los personajes y arma el guion para generar las voces.
// Uso: node tools/guion.mjs  →  voces/guion.json  (id, quién, texto)
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const NM = path.resolve(process.env.ACORN_DIR || (fs.existsSync('node_modules/acorn') ? 'node_modules' : '/tmp/voz/node_modules'));
const acorn = require(path.join(NM, 'acorn')), walk = require(path.join(NM, 'acorn-walk'));
import { vozId } from '../src/vozid.js';
import { DICHOS } from '../src/dichos.js';

const SRC = 'src', files = fs.readdirSync(SRC).filter(f => /^[a-z].*\.js$/.test(f));
// quiénes hablan: claves de NAMES + las que se agregan en otros módulos
const ui = fs.readFileSync('src/ui.js', 'utf8'); const NAMES = eval('(' + ui.match(/export const NAMES = (\{[^\n]*\});/)[1] + ')');
const soc = fs.readFileSync('src/social.js', 'utf8'); const SOCIAL = eval('(' + soc.match(/export const SOCIAL_NAMES = (\{[^\n]*\});/)[1] + ')');
const SPK = new Set([...Object.keys(NAMES), ...Object.keys(SOCIAL), 'biologa', 'estanciero', 'jefa', 'pascual']);
const via = fs.readFileSync('src/viajes.js', 'utf8'); for (const m of via.matchAll(/id: '([a-z0-9]+)', name: '/g)) SPK.add(m[1]);

let K = {};   // constantes de texto del módulo (por ejemplo N = espacio fino antes del %)
const st = n => { if (!n) return null; if (n.type === 'Literal' && typeof n.value === 'string') return n.value;
  if (n.type === 'TemplateLiteral') { let r = n.quasis[0].value.cooked; for (let i = 0; i < n.expressions.length; i++) { const e = n.expressions[i]; if (e.type !== 'Identifier' || !(e.name in K)) return null; r += K[e.name] + n.quasis[i + 1].value.cooked; } return r; }
  if (n.type === 'BinaryExpression' && n.operator === '+') { const a = st(n.left), b = st(n.right); return a != null && b != null ? a + b : null; } return null; };
// todas las variantes fijas que puede tomar un texto (condicionales, sumas, elegir de una lista fija); null si depende de algo del momento
const vals = n => { if (!n) return null; const s1 = st(n); if (s1 != null) return [s1];
  if (n.type === 'ConditionalExpression') { const a = vals(n.consequent), b = vals(n.alternate); if (!a && !b) return null; return [...(a || []), ...(b || [])]; }
  if (n.type === 'BinaryExpression' && n.operator === '+') { const a = vals(n.left), b = vals(n.right); if (!a || !b) return null; const r = []; for (const x of a) for (const y of b) r.push(x + y); return r.length <= 16 ? r : null; }
  if (n.type === 'TemplateLiteral') { let r = [n.quasis[0].value.cooked]; for (let i = 0; i < n.expressions.length; i++) { const v = vals(n.expressions[i]); if (!v) return null; const q = n.quasis[i + 1].value.cooked, nr = []; for (const x of r) for (const y of v) nr.push(x + y + q); r = nr; if (r.length > 16) return null; } return r; }
  if (n.type === 'MemberExpression' && n.computed && n.object.type === 'ArrayExpression') { const r = []; for (const e of n.object.elements) { const v = vals(e); if (!v) return null; r.push(...v); } return r; }
  if (n.type === 'Identifier' && n.name in K) return [K[n.name]];
  return null; };
const spoken = s => s && s.length >= 4 && /[a-záéíóúñ]/i.test(s) && /[.!?…»)"”:]$/.test(s.trim()) && !/^(#|rgba?\(|\d)/.test(s);
const out = new Map(), dyn = [];
const add = (who, text, src) => { text = text.trim(); if (!text) return; const id = vozId(who, text); if (!out.has(id)) out.set(id, { id, who, text, src }); };
for (const f of files) {
  const code = fs.readFileSync(path.join(SRC, f), 'utf8'); let ast;
  try { ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module', locations: true }); } catch (e) { console.error('no se pudo leer', f, e.message); continue; }
  const used = new Set(); K = {};
  for (const d of ast.body) if (d.type === 'VariableDeclaration' && d.kind === 'const') for (const v of d.declarations) if (v.id.type === 'Identifier' && v.init && v.init.type === 'Literal' && typeof v.init.value === 'string') K[v.id.name] = v.init.value;
  walk.fullAncestor(ast, (n, _s, anc) => {
    // L('quien', 'texto')
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'L' && n.arguments.length >= 2) {
      let continue_ = false;
      const who = st(n.arguments[0]); let t = st(n.arguments[1]);
      if (t == null && who && SPK.has(who)) { const vs = vals(n.arguments[1]); if (vs) { used.add(n.arguments[1]); walk.full(n.arguments[1], q => used.add(q)); for (const x of vs) add(who, x, f + ':' + n.loc.start.line); continue_ = true; } }
      if (t != null) { used.add(n.arguments[1]); if (who && SPK.has(who)) add(who, t, f + ':' + n.loc.start.line); else { // quién se decide en el momento: lo busco en la tabla que lo contiene
        let k = null; for (let i = anc.length - 1; i >= 0; i--) { const a = anc[i]; if (a.type === 'Property' && a.key && SPK.has(a.key.name || a.key.value)) { k = a.key.name || a.key.value; break; } }
        if (k) add(k, t, f + ':' + n.loc.start.line); else dyn.push(f + ':' + n.loc.start.line + ' ' + t.slice(0, 60)); } }
      else if (!continue_) dyn.push(f + ':' + n.loc.start.line + ' (texto armado en el momento)');
    }
    // extras.choose(NAMES.x, 'saludo', ...)
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.property.name === 'choose' && n.arguments.length >= 2) {
      const a0 = n.arguments[0]; let who = a0.type === 'MemberExpression' && a0.object.name === 'NAMES' && !a0.computed ? a0.property.name : null;
      const t = st(n.arguments[1]); if (t && who) { used.add(n.arguments[1]); add(who, t, f + ':' + n.loc.start.line); }
      if (a0.type === 'MemberExpression' && a0.object.name === 'NAMES' && n.arguments[1].type === 'ConditionalExpression') for (const b of [n.arguments[1].consequent, n.arguments[1].alternate]) { const s = st(b); if (s && who) { used.add(b); add(who, s, f + ':' + n.loc.start.line); } }
    }
  });
  // tablas con la clave del personaje: { beto: { hi: '...', q: [['¿pregunta?', 'respuesta']] } }
  walk.fullAncestor(ast, (n, _s, anc) => {
    if (!(n.type === 'Literal' || n.type === 'TemplateLiteral') || used.has(n)) return; const s = st(n); if (!spoken(s)) return;
    if (/^¿[^]*\?$/.test(s.trim())) return;                         // las preguntas son botones de Capi, no se dicen
    let k = null, inArr = null; for (let i = anc.length - 2; i >= 0; i--) { const a = anc[i]; if (!inArr && a.type === 'ArrayExpression') inArr = { a, child: anc[i + 1] }; if (a.type === 'Property' && a.key && SPK.has(a.key.name || a.key.value)) { k = a.key.name || a.key.value; break; } if (a.type === 'CallExpression' || a.type === 'FunctionExpression' || a.type === 'ArrowFunctionExpression') break; }
    if (!k && f === 'secretos.js' && anc.some(a => a.type === 'Property' && a.key && a.key.name === 't')) k = 'secreto';
    if (!k) return;
    const P = anc.find(a => a.type === 'Property' && a.value && a.value.start <= n.start && a.value.end >= n.end && ['label', 'name', 'title', 'sub', 'tag', 'scene'].includes(a.key && (a.key.name || a.key.value)));
    if (P) return;
    add(k, s, f + ':' + n.loc.start.line);
  });
}
// Tablas de datos que el juego convierte en diálogo con una plantilla fija (se reproducen acá igual que en el juego)
const tabla = (file, name) => { const code = fs.readFileSync(path.join(SRC, file), 'utf8'), ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' }); const env = {};
  for (let d of ast.body) { if (d.type === 'ExportNamedDeclaration') d = d.declaration; if (!d || d.type !== 'VariableDeclaration') continue;
    for (const v of d.declarations) { if (v.id.type !== 'Identifier' || !v.init) continue; try { env[v.id.name] = new Function(...Object.keys(env), 'return (' + code.slice(v.init.start, v.init.end) + ')')(...Object.values(env)); } catch (e) { /* no es un dato fijo */ } } }
  if (!(name in env)) throw new Error('no encontré la tabla ' + name + ' en ' + file); return env[name]; };
const T = (who, text, src) => add(who, text, src + ' (tabla)');
for (const fi of tabla('arqueo.js', 'FINDS')) { if (fi.name && fi.age && fi.place) T('laura', `${fi.name} · ${fi.age.toLowerCase()}. Lo encontramos en ${fi.place}.`, 'arqueo.js:183'); for (const t of fi.t || []) T('laura', t, 'arqueo.js:183'); }
for (const c of tabla('dron.js', 'FAULTS')) { T('martin', `${c.name}. ` + c.t[0], 'dron.js:385'); T('martin', c.t[1], 'dron.js:385'); }
for (const [, , why] of tabla('dron.js', 'QUIZ')) { T('martin', '¡Bien! ' + why, 'dron.js:306'); T('martin', 'Mmm, no. ' + why, 'dron.js:306'); }
for (const P of Object.values(tabla('preguntas.js', 'PREG'))) { T(P.who, `¡Exacto! ${P.why}`, 'preguntas.js:81'); for (const op of P.ops) if (op[1]) T(P.who, `Mmm, no. ${op[2]}`, 'preguntas.js:87'); T(P.who, `La respuesta es: «${P.ops.find(o => !o[1])[0]}». ${P.why}`, 'preguntas.js:87'); }
for (const D of tabla('sgrande.js', 'DILEMAS')) for (const o of D.o || []) for (const [who, t] of o[3] || []) T(who, t, 'sgrande.js:164');
for (const D of tabla('lago.js', 'DECIDE')) for (const o of D.o) T('valeria', o[3], 'lago.js:80');
for (const P of Object.values(tabla('lago.js', 'PLACAS'))) for (const t of P.t) T('placa2', t, 'lago.js:60');
// Lo que faltaba para que ninguna frase quede sin voz (regalos de las fiestas, vitrinas, despedidas y frases con números)
const Z = (who, text) => add(who, text, 'zz-final (tabla)');
for (const [who, , t] of DICHOS) Z(who, t);
for (const A of Object.values(tabla('fiestas.js', 'ACCS'))) Z(A.npc, A.gift);
for (const f of tabla('arqueo.js', 'FINDS')) Z('guia', `${f.name}: ${f.t[0]}`);
for (const f of tabla('campo.js', 'FAUNA')) Z('guia', `${f.name}: ${f.fact}`);
for (const r of Object.values(tabla('vitrinas.js', 'RECUERDO'))) Z('guia', `${r.name}: ${r.fact}`);
for (const t of ['Hallazgos arqueológicos', 'Fauna en fotos', 'Recuerdos de la Gira']) Z('guia', `¡La vitrina «${t}» quedó completa!`);
for (const P of Object.values(tabla('viajes.js', 'GENTE'))) for (const t of ['¡Gracias por la visita, Capi! Ya tenés el sello en el pasaporte.', 'Seguí con lo que charlamos, Capi: te marqué el camino con las flechas amarillas.']) Z(P.id, t);
for (const who of Object.keys(tabla('social.js', 'FAV'))) Z(who, 'Primero terminá el favor que ya empezaste, y después volvé por acá.');
for (const t of ['Anotado. Con el lago más bajo, el agua cae desde menos altura y cada turbina rinde menos.', 'Cada vez hay menos agua para turbinar. Andá por la que falta, que tenemos que decidir qué hacer.', 'Es una bajante grande, Capi. En 2023 pasó algo así: el agua dio apenas el 28 % de la electricidad del país, lo más bajo en dos décadas.']) Z('valeria', t);
for (const [a, b] of [['ROJO', 'radiación altamente perjudicial: buscá la sombra, gorro y protector'], ['AMARILLO', 'radiación potencialmente perjudicial: cuidate igual'], ['VERDE', 'radiación no perjudicial']]) Z('capi', `Ahora la punta de la sombra cae en el ${a}: ${b}.`);
// control: los textos copiados acá a mano tienen que seguir estando tal cual en el código del juego
{ const todo = files.map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n'); for (const t of ['Anotado. Con el lago más bajo', 'Es una bajante grande, Capi. En 2023 pasó algo así: el agua dio apenas el 28 % de', 'radiación altamente perjudicial: buscá la sombra, gorro y protector', 'Primero terminá el favor que ya empezaste, y después volvé por acá.', 'te marqué el camino con las flechas amarillas.', "title: 'Fauna en fotos'"]) if (!todo.includes(t)) throw new Error('cambió en el juego: ' + t); }
const norte = l => /^zz/.test(l.src) ? 2 : /^lago\.js/.test(l.src) ? 1 : 0;   // las del norte van al final: primero se terminan las que ya estaban en marcha
const list = [...out.values()].sort((a, b) => norte(a) - norte(b) || a.who.localeCompare(b.who) || a.src.localeCompare(b.src, undefined, { numeric: true }));
fs.mkdirSync('voces', { recursive: true });
fs.writeFileSync('voces/guion.json', JSON.stringify(list, null, 1));
const by = {}; for (const l of list) { by[l.who] = by[l.who] || { n: 0, c: 0 }; by[l.who].n++; by[l.who].c += l.text.length; }
console.log('frases', list.length, 'caracteres', list.reduce((s, l) => s + l.text.length, 0));
console.log(Object.entries(by).sort((a, b) => b[1].c - a[1].c).map(([k, v]) => `${k}:${v.n}/${v.c}`).join('  '));
console.log('armadas en el momento (sin audio fijo):', dyn.length); fs.writeFileSync('voces/dinamicas.txt', dyn.join('\n'));
