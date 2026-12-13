// Arma voces/generador-voces.html con el guion y el reparto adentro (un solo archivo, se abre con doble clic).
import fs from 'fs';
const G = JSON.parse(fs.readFileSync('voces/guion.json', 'utf8')).map(({ id, who, text, src }) => ({ id, who, text, src }));
const R = JSON.parse(fs.readFileSync('voces/reparto.json', 'utf8'));
const ui = fs.readFileSync('src/ui.js', 'utf8'); const N = eval('(' + ui.match(/export const NAMES = (\{[^\n]*\});/)[1] + ')');
Object.assign(N, { biologa: 'Ana, bióloga de campo', estanciero: 'Don Ramón, el estanciero', jefa: 'Inés, jefa de estación', pascual: 'Don Pascual, viñatero' });
const via = fs.readFileSync('src/viajes.js', 'utf8'); for (const m of via.matchAll(/id: '([a-z0-9]+)', name: '([^']+)'/g)) N[m[1]] = m[2];
const safe = o => JSON.stringify(o).replace(/</g, '\\u003c');
let h = fs.readFileSync('tools/generador.html', 'utf8');
h = h.replace('/*GUION*/[]', safe(G)).replace('/*REPARTO*/{}', safe(R)).replace('/*NOMBRES*/{}', safe(N));
fs.writeFileSync('voces/generador-voces.html', h); console.log('voces/generador-voces.html', (h.length / 1024).toFixed(0) + ' KB');
