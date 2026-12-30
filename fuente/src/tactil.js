// Pantalla táctil: qué textos cambian y el teclado en pantalla para escribir el nombre.
// El modo táctil se prende en el kiosco, en celulares y tabletas, o apenas alguien toca la pantalla; una tecla de verdad lo apaga
// (menos en el kiosco). Los textos de siempre quedan como están: acá se traducen al dedo justo antes de mostrarse.
import { nino, facil } from './ninos.js';
const $ = id => document.getElementById(id);
const PARES = [
  ['Pulsá Espacio o hacé clic cuando la aguja', 'Tocá la pantalla cuando la aguja'],
  ['pasá el cursor sobre el panel o mantené Espacio.', 'pasá el dedo sobre el panel.'],
  ['Ahora orientá el panel: ←/→ cambia el azimut y ↑/↓ la inclinación (o arrastrá).', 'Ahora orientá el panel arrastrando el dedo: a los costados gira y hacia arriba o abajo se inclina.'],
  ['Ajustá la apertura con ↑/↓ (o arrastrá la compuerta)', 'Subí o bajá la compuerta con el dedo'],
  ['Hacé clic en un tramo para girarlo (o flechas + Espacio).', 'Tocá un tramo para girarlo.'],
  ['Alterná ← y → (o A y D) lo más rápido que puedas para girar la manivela y soltar el freno. En pantalla táctil: tocá un lado y el otro.', 'Tocá un lado y el otro, lo más rápido que puedas, para girar la manivela y soltar el freno.'],
  ['Alterná ← y → (o A y D) para pedalear: el generador transforma tu movimiento en electricidad y se prenden las lamparitas LED. En pantalla táctil: tocá un lado y el otro.', 'Tocá un lado y el otro para pedalear: el generador transforma tu movimiento en electricidad y se prenden las lamparitas LED.'],
  ['repetilo con las flechas (o haciendo clic)', 'repetilo tocándolas'],
  ['Pulsá cada flecha (o A S W D, o tocá su carril) cuando', 'Tocá cada carril cuando'],
  [' o apretá su número para cambiarlas', ' para cambiarlas'],
  ['Mantené apretado Espacio (o el dedo en la pantalla) mientras', 'Mantené el dedo en la pantalla mientras'],
  ['Mantené apretado ESPACIO', 'Mantené el dedo apretado'],
  ['Elegí una represa (1, 2, 3 o tocándola) y subí o bajá sus turbinas con ↑/↓.', 'Tocá la parte de arriba de una represa para abrir sus turbinas y la de abajo para cerrarlas.'],
  ['(tocá o usá las teclas 1 a 6)', '(tocalo)'],
  ['Pasá el pincel arrastrando con el mouse o el dedo:', 'Pasá el pincel con el dedo:'],
  [' Con el teclado: flechas para mover y Espacio para cepillar.', ''],
  ['(o movela con ← →) ', ''], ['y confirmá con Espacio o tocando PROGRAMAR', 'y tocá PROGRAMAR'],
  ['(↑ ↓, o arrastrando)', 'arrastrando el dedo'],
  ['Mové la cometa con las flechas (o arrastrando con el dedo)', 'Arrastrá la cometa con el dedo'],
  ['Apretá Espacio (o tocá la pantalla) cuando', 'Tocá la pantalla cuando'],
  ['Flechas ↑ ↓: cuánta agua turbinar. Flechas ← →: baterías (cargar, reposo, descargar).', 'Subí o bajá la palanca del agua y elegí qué hacen las baterías.'],
  ['En cada piso hay un bulón flojo: parate al lado y apretá Espacio para ajustarlo y abrir la escotilla. Después andá a la escalera y subí con ↑. Flechas ← → para caminar.', 'En cada piso hay un bulón flojo: tocalo y Capi va y lo ajusta, así se abre la escotilla. Después tocá la escalera para subir.'],
  ['Primero ajustá el bulón flojo de este piso: parate al lado y apretá Espacio.', 'Primero tocá el bulón flojo de este piso para ajustarlo.'],
  ['Primero ajustá el bulón: parate al lado y apretá Espacio', 'Primero tocá el bulón flojo'],
  ['Escotilla abierta: a la escalera y ↑', 'Escotilla abierta: tocá la escalera'],
  ['Con teclado: flechas para elegir y Espacio para arreglar. ', ''], ['Tocá o apretá Espacio para seguir', 'Tocá para seguir'],
  ['Espacio (o ▲) para subir', 'Tocá ▲ para subir'],
  ['Moverse con W A S D o las flechas, usar con E.', 'Tocá el piso para caminar y los carteles para usar cosas.'],
  ['← →  Baterías', 'Baterías'], ['Abrí el vestuario con V.', 'Abrí el vestuario desde la mochila.'], ['↑ ↓  Agua que se turbina', 'Agua que se turbina'],
  ['Abrí el vestuario con la tecla V', 'Abrí el vestuario desde la mochila'], ['Queda en el vestuario, tecla V.', 'Queda en el vestuario, en la mochila.'],
  ['tocá E (o el cartel) para amarrar. Espacio: bocina.', 'tocá el cartel para amarrar.'],
  ['modo foto con P, Espacio para sacar, Z y X para el zoom.', 'el botón Foto está en la mochila; con − y + movés el zoom.'],
  ['Tocá la melodía con las flechas (o con W A S D).', 'Tocá la melodía con las flechas de la pantalla.'], 
  ['movelo con las flechas o tocá el piso', 'tocá el piso'], ['Seguí el ritmo con las flechas', 'Seguí el ritmo'],
  ['Apretá E para empezar', 'Tocá el cartel de abajo para empezar']
];
const REGLAS = [[/ \(E en la base\)/g, ''], [/ \((?:tecla )?(?:Tab|[A-Z])\)/g, ''], [/ con Tab\b/g, ' con el botón Red']];
export const tac = { on: false, kiosco: false };
const memo = new Map();
// Espacios que no se cortan: «17 minutos», «150 kV», « · » y las palabras de una letra quedan pegadas a lo suyo al pasar de renglón.
// Cambia un espacio por otro, así que el largo del texto es el mismo (los diálogos se escriben letra por letra).
export const nb = s => typeof s !== 'string' ? s : s.replace(/(\d) (?=(?:minutos?|segundos?|años?|metros?|grados?|km|m|MW|MWh|kWh|kW|GW|GWh|TWh|Hz|kV|V|h|s|de \d+|puntos?|puestos?)(?![\wáéíóúñ])|%|°)/g, '$1\u00a0').replace(/ · /g, '\u00a0· ').replace(/(^|[ (¿¡«])([yoaeuYOAEU]) (?=\S)/g, '$1$2\u00a0');
export function T(s) {
  if (typeof s !== 'string' || !s) return s; if (nino.on) s = facil(s); if (!tac.on) return s; let r = memo.get(s); if (r != null) return r; r = s;
  for (const [a, b] of PARES) if (r.includes(a)) r = r.replace(a, b); for (const [a, b] of REGLAS) r = r.replace(a, b);
  if (memo.size > 400) memo.clear(); memo.set(s, r); return r;
}
// los textos fijos de la página llevan su versión para el dedo en data-tac
function fijos() { for (const e of document.querySelectorAll('[data-tac]')) { if (e._tec == null) e._tec = e.textContent; const t = tac.on ? e.dataset.tac : e._tec; if (e.textContent !== t) e.textContent = t; } }
export function setTactil(on) { on = !!on || tac.kiosco; if (on === tac.on && document.body.classList.contains('tactil') === on) return; tac.on = on; document.body.classList.toggle('tactil', on); fijos(); }
export function iniciaTactil(kiosco) {
  tac.kiosco = !!kiosco; setTactil(kiosco || (window.matchMedia && matchMedia('(hover:none) and (pointer:coarse)').matches));
  window.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') setTactil(true); }, true);
  window.addEventListener('keydown', e => { if (e.isTrusted && !tac.kiosco && !(e.target && e.target.tagName === 'INPUT')) setTactil(false); }, true);
  teclado();
}

// ---------- teclado en pantalla ----------
// Se abre solo en el kiosco, al tocar un campo de texto (en celulares alcanza con el del teléfono). No depende del teclado de Windows, que en pantalla completa a veces no aparece.
const FILAS = ['QWERTYUIOP', 'ASDFGHJKLÑ', 'ZXCVBNM'], TILDES = { A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú' };
function teclado() {
  const K = document.createElement('div'); K.id = 'tecl'; K.className = 'pane hidden'; K.setAttribute('role', 'group'); K.setAttribute('aria-label', 'Teclado en pantalla'); document.body.append(K);
  let campo = null, may = true, til = false; const sigueMay = () => { const v = campo.value; may = !v || / $/.test(v); };
  const pone = c => { const m = campo.maxLength; if (m > 0 && campo.value.length >= m) return; campo.value += may ? c : c.toLowerCase(); til = false; sigueMay(); campo.dispatchEvent(new Event('input', { bubbles: true })); dib(); };
  const boton = (t, f, cls = '', al = '') => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (cls || 'ghost'); b.textContent = t; if (al) b.setAttribute('aria-label', al); b.addEventListener('pointerdown', e => { e.preventDefault(); f(); }); b.addEventListener('click', e => { if (!e.detail) f(); }); return b; };   // con lector de pantalla o teclado llega como clic sin puntero
  function dib() {
    K.textContent = ''; FILAS.forEach((f, i) => { const r = document.createElement('div'); r.className = 'tkF'; if (i === 2) r.append(boton('⇧', () => { may = !may; dib(); }, may ? 'on' : 'ghost', 'Mayúscula'), boton('´', () => { til = !til; dib(); }, til ? 'on' : 'ghost', 'Tilde')); for (const c of f) { const q = til && TILDES[c] ? TILDES[c] : c; r.append(boton(may ? q : q.toLowerCase(), () => pone(q))); } if (i === 2) r.append(boton('⌫', () => { campo.value = campo.value.slice(0, -1); sigueMay(); campo.dispatchEvent(new Event('input', { bubbles: true })); dib(); }, 'ghost', 'Borrar')); K.append(r); });
    const z = document.createElement('div'); z.className = 'tkF'; for (const c of campo.dataset.num != null ? '0123456789' : '') z.append(boton(c, () => pone(c))); const es = boton('espacio', () => pone(' '), 'ghost', 'Espacio'); es.classList.add('tkE'); z.append(es, boton('Listo', () => cierra(), 'tkL')); K.append(z);
  }
  function cierra() { if (!campo) return; campo.readOnly = false; campo = null; K.classList.add('hidden'); document.body.classList.remove('conTecl'); }
  const abre = e => { const c = e.target; if (!tac.kiosco || !c || c.tagName !== 'INPUT' || c.type !== 'text' || c === campo) return; campo = c; c.readOnly = true; til = false; sigueMay(); dib(); K.classList.remove('hidden'); document.body.classList.add('conTecl'); };   // de solo lectura: así no aparece además el teclado del sistema
  document.addEventListener('pointerdown', e => { if (e.target && e.target.tagName === 'INPUT') abre(e); else if (campo && !K.contains(e.target)) cierra(); }, true); document.addEventListener('focusin', abre);
  tac.cierra = cierra; tac.campo = () => campo;
}
