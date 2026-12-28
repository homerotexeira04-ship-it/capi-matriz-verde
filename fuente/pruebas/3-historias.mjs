// Las historias completas, jugadas de punta a punta: que ninguna se trabe y que duren lo que dice el botón
import { abre, leer, ok, titulo, foto, enGuion, sinErrores, cierra, fin } from './base.mjs'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const src = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/vozid.js'), D = Object.fromEntries(leer('duracion-voces.txt').trim().split('\n').map(l => l.split(' ')).map(([a, b]) => [a, +b]));
const F = { lee: 3.3, voz: 0.8, dec: 2.4, cam: 1.4, tar: 0.75, pis: 1.5, man: 11, car: 3 };   // una persona de ritmo medio
const p = await abre(960, 540); await p.evaluate(`window.vozId = (() => { ${fs.readFileSync(src, 'utf8').replace(/export /g, '')}; return vozId; })()`); await p.evaluate(leer('jugador.js'));
const bot = await p.evaluate(() => Object.fromEntries(['bQuick', 'bShort', 'bLong'].map(i => [i, document.getElementById(i).textContent])));
const juega = async (n, a, min) => { const t = Date.now(), r = await p.evaluate(a => JUGADOR(a), a); const mal = r.faltas.join(' '); if (!ok(`${n}: llega al final`, !mal && r.v < 9000, mal || `${r.min} minutos de juego (${Math.round((Date.now() - t) / 1000)} s de prueba)`)) await foto(p, 'historia-' + n.replace(/[^a-z0-9]+/gi, '-')); if (min) ok(`${n}: dura lo que dice (${min} min)`, Math.abs(r.min - min) <= Math.max(1, min * 0.2), r.min + ' min'); return r; };
titulo('Historias'); const num = s => +(s.match(/(\d+) minutos/) || [])[1];
await juega('visita rápida', ['rapida', F, D], num(bot.bQuick)); await juega('historia corta', ['corta', F, D], num(bot.bShort));
const L = await juega('historia larga', ['larga', F, D]), c = num(bot.bLong); ok(`cada capítulo dura cerca de lo que dice (${c} min)`, L.caps.every(m => Math.abs(m - c) <= c * 0.25), L.caps.join(' y '));
await juega('capítulo 2 solo', ['larga', F, D, 4]); await juega('historia corta en grupo de 3', ['corta', F, D, 0, 3]);
await enGuion(p, 'historias'); await sinErrores(p, 'historias'); await cierra(p); await fin();
