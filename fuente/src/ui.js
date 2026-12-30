// UIManager: HUD de telemetría, tarjeta de misión, diálogos con retratos, minimapa-brújula y panel de red.
import { clamp, lerp, fmtHour } from './util.js';
import { B, ZONES, terrainH, waterAt, coastD, westD, POS } from './terrain.js';
import { CAP } from './grid.js';
import { retrato } from './retratos.js';

const $ = id => document.getElementById(id);
import { vozId } from './vozid.js';
import { VOCES } from './voces-lista.js';
import { dicho } from './dichos.js';
import { T, nb } from './tactil.js';
// Las voces grabadas de los personajes suenan solas (si el sonido del juego está prendido)
const VOZ_AUTO = true;
// Además de las que conoce el juego, valen las de voces/lista.js: alcanza con copiar la carpeta «voces» nueva, sin rearmar nada
const tiene = id => VOCES.has(id) || (Array.isArray(window.CAPI_VOCES) && (tiene.s || (tiene.s = new Set(window.CAPI_VOCES))).has(id));
export const NAMES = { martin: 'Martín, piloto de drones', abuela: 'Doña Elsa, de Belén', anibal: 'Don Aníbal, de Federación', hector: 'Ing. Héctor, jubilado de Salto Grande', agus: 'Agus, estudiante de liceo', noelia: 'Noelia, de la lancha solar', tito: 'Tito, pescador de Constitución', zulma: 'Zulma, de las Termas del Arapey', ramon: 'Ramón, maestro de Belén', nilda: 'Nilda, de Federación', corte: 'Maqueta en corte · una unidad de Salto Grande', capi: 'Capi', pascual: 'Don Pascual, viñatero', valeria: 'Ing. Valeria', mateo: 'Don Mateo', lucia: 'Lucía', rosa: 'Doña Rosa', beto: 'Beto, el pescador', sofi: 'Sofía', guia: 'Pepe, guía de Energimundo', mamavieja: 'Mama Vieja', marta: 'Marta, guía del Patrimonio', papanoel: 'Papá Noel', payador: 'El payador', nico: 'Nico, guía nocturno', melchor: 'Melchor, Rey Mago', ines: 'Maestra Inés', clara: 'Profe Clara', graciela: 'Graciela, maestra de Concordia', placa: 'Placa del monumento', placa2: 'Placa', quiroga: 'Horacio Quiroga', laura: 'Laura, arqueóloga', secreto: 'Secreto' };
// Un dato corto por zona para el cartel de «lugar nuevo» (los mismos datos que ya cuenta el juego en el mapa y en los carteles)
const ZDATO = {
  plago: 'Desde el muelle sale la lancha solar de Noelia. El lago guarda agua como una batería guarda energía.',
  constitucion: 'Cuando subió el lago, parte del pueblo se construyó de nuevo más arriba. Ahora tiene un parque frente al agua.',
  belen: 'Nació en 1801 a orillas del río. Hoy mira al lago desde su costanera, unos 90 km al norte de Salto.',
  arapeyt: 'Buscaban petróleo y salió agua a 39 °C: el calor viene de adentro de la Tierra.',
  arapey: 'Baja del este y desemboca en el lago. El monte que lo acompaña sujeta la barranca y da sombra al agua.',
  fedcosta: 'Enfrente, bajo el lago, están las calles de la vieja Federación. Cuando el agua baja mucho, vuelven a verse.',
  ciudad: 'De la Terminal del Bulevar salen los ómnibus eléctricos: andan con electricidad, sin quemar gasoil.',
  hidro: 'La represa es binacional: Uruguay y Argentina la comparten y se reparten su energía.',
  eolica: 'Lleva el nombre de Campo Palomas, el parque eólico real de Salto: 35 molinos de 2 MW, funcionando desde 2017.',
  solar: 'Junto a la represa está Asahi, la primera planta solar del país, inaugurada en 2013.',
  biomasa: 'Con los restos de los montes de eucalipto da energía firme, aunque no haya viento ni sol.',
  hidrogeno: 'En la maqueta, un electrolizador separa el agua en hidrógeno y oxígeno con el viento que sobra de noche.',
  norte: 'La bicisenda de la costanera: en bici, la energía la ponés vos.',
  puerto: 'El río Uruguay que pasa frente al puerto es el mismo que mueve las turbinas de Salto Grande, río arriba.',
  sur: 'Acá cambian las lamparitas viejas por LED, que dan la misma luz gastando mucho menos.',
  jardin: 'Con paneles solares en el techo, cada casa genera parte de la electricidad que usa.',
  orilla: 'Concordia, en la otra orilla: la represa de Salto Grande da energía a los dos lados del río.',
  museo: 'El museo de las energías renovables: el sendero de las seis energías empieza acá.',
  estacion: 'En la fachada quedó la marca de la creciente de 1959, la más grande que se recuerda en Salto.',
  bodega: 'Al lado de la bodega, el orujo que sobra de la uva se usa como biomasa.',
  termas: 'El agua sube sola desde unos 2.000 m del Acuífero Guaraní y sale a unos 46 °C: es calor de la Tierra.',
  quiroga: 'La casa de la familia de Horacio Quiroga es museo y centro cultural, y Monumento Histórico Nacional.',
  campamento: 'Entre 1976 y 1978, una misión de la UNESCO rescató sitios arqueológicos antes de que el lago los tapara.',
  drones: 'Con cámara térmica, un dron encuentra desde el aire qué panel o molino tiene una falla.',
  mirador: 'El lago que formó la represa tiene unos 783 km²: la energía también cambia el paisaje.',
};

// Retrato del personaje: sale del modelo 3D del juego (retratos.js). Si el estudio todavía no está listo (o la placa de video
// no lo permite) queda el dibujo sencillo, en una grilla de 24×24, con parpadeo y boca animada.
export function drawFace(g, who, t, talking, col, frente) {
  if (retrato(g, who, t, talking, col, frente)) return;
  g.setTransform(g.canvas.width / 24, 0, 0, g.canvas.height / 24, 0, 0);
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const blink = (t % 3.1) < 0.14, open = talking && Math.sin(t * 18) > 0;
  g.clearRect(0, 0, 24, 24);
  if (who === 'capi') {
    const hc = col ? col.helmet : '#ffc420', vc = col ? col.vest : '#4fc3f7', bc = col ? col.band : '#f1ff6b';
    R(0, 0, 24, 24, '#3f8fd0'); R(4, 17, 16, 7, vc); R(4, 20, 16, 1, bc);
    R(5, 7, 14, 12, '#a56f3e'); R(7, 12, 10, 8, '#b98250'); R(9, 12, 6, 2, '#3a2416'); R(11, 17, 2, 2, '#fff');
    R(3, 8, 3, 3, '#7a4a26'); R(18, 8, 3, 3, '#7a4a26');
    R(5, 3, 14, 5, hc); R(4, 7, 16, 1, hc); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(4, 7, 16, 1); R(11, 2, 2, 2, hc);
    if (!blink) { R(7, 10, 2, 2, '#1a100a'); R(15, 10, 2, 2, '#1a100a'); } else { R(7, 11, 2, 1, '#1a100a'); R(15, 11, 2, 1, '#1a100a'); }
    if (open) R(10, 19, 4, 2, '#5a2a1a');
    const k = col && col.kit;   // detalles de cada atuendo en el retrato
    if (k === 'gaucho') { R(4, 0, 16, 7, '#3f8fd0'); R(3, 7, 18, 1, '#3f8fd0'); R(3, 4, 18, 3, '#1e1e22'); R(5, 3, 13, 1, '#1e1e22'); R(13, 2, 2, 1, '#1e1e22'); R(3, 17, 18, 7, '#9b2226'); R(3, 21, 18, 1, '#f2e4c4'); R(3, 23, 18, 1, '#1c1c1e'); R(11, 17, 2, 2, '#fff'); }
    else if (k === 'chofer') { R(4, 0, 16, 8, '#3f8fd0'); R(5, 2, 14, 4, '#1f2f4f'); R(5, 5, 14, 1, '#2a9d8f'); R(4, 6, 16, 2, '#111'); R(11, 3, 2, 2, '#ffd23f'); R(9, 17, 6, 2, '#fff'); R(11, 19, 2, 5, '#1f2f4f'); }
    else if (k === 'solar') { R(6, 9, 4, 3, '#1a1a2e'); R(14, 9, 4, 3, '#1a1a2e'); R(10, 9, 4, 1, '#ff8a2a'); R(6, 2, 12, 1, '#1f3c88'); R(18, 18, 3, 3, '#ffc420'); }
    else if (k === 'eolico') { R(11, 0, 2, 3, '#f4f4f4'); R(8, 0, 8, 1, '#f4f4f4'); R(7, 18, 2, 6, '#ff7a1a'); R(15, 18, 2, 6, '#ff7a1a'); R(6, 7, 4, 1, '#2ed3c6'); R(14, 7, 4, 1, '#2ed3c6'); }
    else if (k === 'hidro') { R(6, 16, 12, 2, '#ff8a1a'); R(6, 19, 2, 2, '#5ad1ff'); R(15, 18, 2, 2, '#ff8a1a'); }
    else if (k === 'biomasa') { R(2, 7, 3, 4, '#d62828'); R(19, 7, 3, 4, '#d62828'); R(5, 2, 14, 1, '#2f3337'); R(17, 19, 3, 2, '#4c9a3f'); }
    else if (k === 'guardian') { R(0, 14, 4, 10, '#e6007e'); R(20, 14, 4, 10, '#e6007e'); R(6, 7, 12, 1, '#2ed3c6'); R(10, 19, 4, 3, '#ffd23f'); }
    else if (k === 'viajero') { R(4, 0, 16, 8, '#3f8fd0'); R(6, 1, 12, 5, '#ffffff'); R(6, 5, 12, 1, '#75aadb'); R(3, 6, 18, 2, '#ffffff'); R(11, 5, 2, 1, '#fcd116'); R(7, 19, 4, 3, '#1c1c1e'); R(8, 20, 2, 1, '#5a6070'); R(15, 17, 1, 7, '#2b2d33'); }
    else if (k === 'control') { R(3, 6, 2, 6, '#3a3f4a'); R(19, 6, 2, 6, '#3a3f4a'); R(5, 14, 4, 1, '#3a3f4a'); R(6, 9, 4, 3, 'rgba(207,234,255,.45)'); R(14, 9, 4, 3, 'rgba(207,234,255,.45)'); R(11, 20, 3, 4, '#f4f4f4'); }
    else if (k === 'arqueologo') { R(1, 5, 22, 2, '#c9b07a'); R(5, 0, 14, 6, '#c9b07a'); R(5, 4, 14, 1, '#5a3a22'); R(9, 17, 6, 3, '#2a9d8f'); R(17, 18, 2, 5, '#c98a3a'); }
    else if (k === 'selva') { R(0, 5, 24, 2, '#e8d9a8'); R(5, 0, 14, 6, '#e8d9a8'); R(5, 4, 14, 1, '#d62828'); R(9, 17, 6, 3, '#d62828'); R(16, 19, 5, 4, '#9a7a4a'); }
    else if (k === 'cowboy') { R(4, 0, 16, 8, '#3f8fd0'); R(6, 1, 12, 5, '#8a5a2b'); R(6, 4, 12, 1, '#3a2414'); R(1, 5, 22, 2, '#8a5a2b'); R(1, 3, 2, 2, '#8a5a2b'); R(21, 3, 2, 2, '#8a5a2b'); R(4, 17, 16, 7, '#c9a46a'); R(4, 17, 4, 7, '#7a4a24'); R(16, 17, 4, 7, '#7a4a24'); R(8, 17, 8, 2, '#c1272d'); R(6, 20, 2, 2, '#ffd23f'); }
    else if (k === 'voltio') { R(4, 0, 16, 8, '#3f8fd0'); R(5, 3, 14, 5, '#a56f3e'); R(4, 7, 16, 1, '#a56f3e'); R(5, 8, 6, 4, '#ffc420'); R(13, 8, 6, 4, '#ffc420'); R(6, 9, 4, 2, '#2ed3c6'); R(14, 9, 4, 2, '#2ed3c6'); R(0, 15, 3, 9, '#ffc420'); R(21, 15, 3, 9, '#ffc420'); R(10, 18, 4, 4, '#ffd23f'); R(11, 19, 2, 2, '#0e6f6c'); }
    else if (k === 'hidrogeno') { R(5, 5, 14, 2, '#2ed3c6'); R(1, 15, 3, 8, '#f4f4f4'); R(20, 15, 3, 8, '#f4f4f4'); R(1, 15, 3, 1, '#2bb673'); R(20, 15, 3, 1, '#2bb673'); R(6, 18, 3, 3, '#2bb673'); }
    else if (k === 'forzudo') { R(4, 0, 16, 8, '#3f8fd0'); R(5, 3, 14, 5, '#a56f3e'); R(4, 7, 16, 1, '#a56f3e'); R(7, 15, 10, 2, '#1a1210'); R(6, 14, 2, 2, '#1a1210'); R(16, 14, 2, 2, '#1a1210'); R(11, 17, 2, 2, '#fff'); R(4, 17, 16, 7, '#ffffff'); for (const y of [18, 21]) R(4, y, 16, 2, '#d62828'); R(6, 17, 2, 7, '#d62828'); }
    else if (k === 'clasico' || !k) R(16, 18, 2, 4, '#2b2d33');
    return;
  }
  if (who === 'corte') {   // la unidad generadora en corte: generador arriba, eje y turbina abajo, agua celeste
    R(0, 0, 24, 24, '#1c3d5a'); R(0, 15, 24, 9, '#3f9ad8'); R(4, 4, 16, 5, '#2f6f5f'); R(6, 5, 12, 3, '#b87333'); R(11, 9, 2, 6, '#b8bec6');
    R(6, 15, 12, 2, '#c8913a'); R(4, 17, 4, 1, '#c8913a'); R(16, 17, 4, 1, '#c8913a'); R(10, 17, 4, 3, '#c8913a'); R(1, 20, 4, 1, '#bfe9fb'); R(18, 21, 4, 1, '#bfe9fb');
    return;
  }
  if (who === 'secreto') {   // un signo de pregunta que brilla
    R(0, 0, 24, 24, '#2a1440'); R(2, 2, 20, 20, '#3d1f5e'); const c = '#ffd23f';
    R(8, 5, 8, 2, c); R(15, 6, 2, 5, c); R(11, 10, 5, 2, c); R(11, 11, 2, 4, c); R(11, 17, 2, 2, c); R(5, 4, 1, 1, '#fff'); R(19, 16, 1, 1, '#fff'); R(4, 18, 1, 1, '#9be7ff');
    return;
  }
  if (who === 'placa2') {   // placa de bronce con renglones
    R(0, 0, 24, 24, '#3a3226'); R(2, 2, 20, 20, '#cfa24a'); R(3, 3, 18, 18, '#5b4a33'); for (const y of [6, 9, 12, 15, 18]) R(6, y, y === 6 ? 12 : y === 18 ? 7 : 11, 1, '#e3c06a');
    return;
  }
  if (who === 'placa') {   // placa de bronce con un jinete
    R(0, 0, 24, 24, '#3a3226'); R(2, 2, 20, 20, '#cfa24a'); R(3, 3, 18, 18, '#5b4a33'); const c = '#e3c06a';
    R(7, 12, 10, 4, c); R(7, 16, 1, 4, c); R(10, 16, 1, 4, c); R(14, 16, 1, 4, c); R(16, 16, 1, 4, c); R(16, 9, 2, 4, c); R(17, 8, 3, 2, c); R(6, 13, 1, 3, c); R(11, 7, 3, 5, c); R(11, 5, 3, 2, c); R(10, 5, 5, 1, c);
    return;
  }
  const P = {
    valeria: { bg: '#7b5ea7', skin: '#d9a17a', hair: '#3b2314', body: '#23395d', hat: '#f4f4f4' },
    mateo: { bg: '#6b8f4e', skin: '#c58b62', hair: '#555', body: '#a5522d', hat: '#1e1e22' },
    lucia: { bg: '#2a9d8f', skin: '#e0ac86', hair: '#1a1412', body: '#4aa3d8', hat: '#1f2f4f' },
    pascual: { bg: '#5a1f2a', skin: '#e2b896', hair: '#9a9590', body: '#5a1f2a', hat: '#2b2d33' },
    rosa: { bg: '#2f7d32', skin: '#d9a17a', hair: '#5a4636', body: '#f2a93b', hat: '#e9dcc0' },
    beto: { bg: '#2c6f95', skin: '#c58b62', hair: '#555', body: '#3f7d8c', hat: '#d4483b' },
    sofi: { bg: '#0d5c6b', skin: '#e0ac86', hair: '#1a1412', body: '#35c9d2', hat: '#35c9d2' },
    guia: { bg: '#6a2c91', skin: '#c58b62', hair: '#3b2314', body: '#e6007e', hat: '#e6007e' },
    mamavieja: { bg: '#e6007e', skin: '#6b4a33', hair: '#1a1412', body: '#f7f7f7', hat: '#f4f1ea' },
    marta: { bg: '#2f7fc1', skin: '#c58b62', hair: '#3b2a1e', body: '#2f7fc1', hat: '#ffffff' },
    papanoel: { bg: '#1f7a3a', skin: '#f1c9a5', hair: '#f4f4f4', body: '#d42a2a', hat: '#d42a2a' },
    payador: { bg: '#8a5a2b', skin: '#c58b62', hair: '#1a1412', body: '#f2efe8', hat: '#1c1c1e' },
    nico: { bg: '#3a1f6b', skin: '#e0ac86', hair: '#3b2a1e', body: '#ffc420', hat: '#3b2a1e' },
    melchor: { bg: '#1b2a5a', skin: '#f1c9a5', hair: '#f4f4f4', body: '#b0302a', hat: '#ffd23f' },
    ines: { bg: '#1f5fbf', skin: '#e0ac86', hair: '#3b2a1e', body: '#ffffff', hat: '#3b2a1e' },
    clara: { bg: '#0e6f6c', skin: '#d9a17a', hair: '#5a3a22', body: '#f4f4f4', hat: '#5a3a22' },
    graciela: { bg: '#4a8fc8', skin: '#f1c9a5', hair: '#6b4a2a', body: '#f8f8f8', hat: '#6b4a2a' },
    biologa: { bg: '#4a6b3a', skin: '#e0ac86', hair: '#3b2314', body: '#6b8f4e', hat: '#2f5a3a' },
    estanciero: { bg: '#8a5a2b', skin: '#c58b62', hair: '#9a9a9a', body: '#f2efe8', hat: '#1c1c1e' },
    jefa: { bg: '#7a2e1d', skin: '#d9a17a', hair: '#2a1c12', body: '#1d4f8a', hat: '#1d4f8a' },
    quiroga: { bg: '#4a5a3a', skin: '#e2b896', hair: '#1a1412', body: '#3a3430', hat: '#1a1412' },
    laura: { bg: '#8a6a3a', skin: '#e0ac86', hair: '#5a3a22', body: '#b59a6a', hat: '#c9b07a' },
    martin: { bg: '#1d6fb8', skin: '#c58b62', hair: '#2a2018', body: '#ff8f1f', hat: '#1d6fb8' },
    abuela: { bg: '#5a7a9a', skin: '#e8c2a0', hair: '#e8e4dc', body: '#8a5a8a', hat: '#e8e4dc' },
    anibal: { bg: '#3a6b8a', skin: '#c58b62', hair: '#bdbdbd', body: '#74acdf', hat: '#2a2a2a' },
    hector: { bg: '#0b4f7a', skin: '#e0ac86', hair: '#d8d8d8', body: '#f2efe8', hat: '#ffffff' },
    noelia: { bg: '#0e8c96', skin: '#d9a17a', hair: '#3a2418', body: '#2ed3c6', hat: '#ffffff' },
    tito: { bg: '#5a7a2e', skin: '#b87a50', hair: '#6a6a6a', body: '#c9d64a', hat: '#d9b45a' },
    zulma: { bg: '#35a0a8', skin: '#e0ac86', hair: '#8a4a2a', body: '#ffffff', hat: '#8a4a2a' },
    ramon: { bg: '#7a4a1d', skin: '#e0b48e', hair: '#e4e4e4', body: '#7a5a3a', hat: '#e4e4e4' },
    nilda: { bg: '#4a8fc8', skin: '#f0c4a0', hair: '#b8b0a8', body: '#74acdf', hat: '#b8b0a8' },
    agus: { bg: '#2e7d5a', skin: '#d9a17a', hair: '#2a1c12', body: '#1d4f8a', hat: '#2a1c12' }
  }[who] || { bg: '#23395d', skin: '#d9a17a', hair: '#2a1c12', body: '#4aa3d8', hat: '#4aa3d8' };
  R(0, 0, 24, 24, P.bg); R(3, 18, 18, 6, P.body); R(10, 16, 4, 3, P.skin);
  R(6, 6, 12, 11, P.skin); R(5, 7, 2, 8, P.hair); R(17, 7, 2, 8, P.hair);
  if (who === 'valeria') { R(5, 2, 14, 5, P.hat); R(4, 6, 16, 1, '#cfcfcf'); R(10, 18, 4, 6, '#f4f1ea'); }
  if (who === 'mateo') { R(4, 3, 16, 4, P.hat); R(3, 5, 6, 2, P.hat); R(8, 13, 8, 2, '#d8d8d8'); R(3, 19, 18, 1, '#e9dcc0'); }
  if (who === 'rosa' || who === 'beto' || who === 'pascual') { R(5, 3, 14, 4, P.hat); if (who === 'beto' || who === 'pascual') R(8, 13, 8, 2, who === 'pascual' ? '#d8d4ce' : '#666'); }
  if (who === 'lucia') { R(5, 2, 14, 5, P.hat); R(5, 6, 16, 1, P.hat); R(19, 8, 2, 9, P.hair); R(9, 19, 6, 1, '#fff'); }
  if (who === 'biologa') { R(5, 3, 14, 4, P.hat); R(12, 6, 8, 1, P.hat); R(19, 8, 2, 8, P.hair); }
  if (who === 'estanciero') { R(3, 3, 18, 4, P.hat); R(9, 2, 6, 1, P.hat); R(8, 13, 8, 2, '#d8d8d8'); }
  if (who === 'quiroga') { R(5, 4, 14, 3, P.hair); R(6, 12, 12, 8, P.hair); R(8, 20, 8, 4, P.hair); R(9, 13, 6, 1, '#7a5a48'); R(10, 18, 4, 6, '#f2ede2'); }   // barba larga y oscura
  if (who === 'martin') { R(4, 3, 16, 4, P.hat); R(13, 5, 8, 2, P.hat); R(4, 19, 16, 2, '#ffd23f'); }
  if (who === 'abuela') { R(5, 3, 14, 4, P.hair); R(4, 6, 3, 6, P.hair); R(17, 6, 3, 6, P.hair); R(8, 9, 3, 1, '#7a6a5a'); R(13, 9, 3, 1, '#7a6a5a'); R(4, 21, 16, 1, '#e8d8c8'); }
  if (who === 'anibal') { R(5, 3, 14, 3, P.hat); R(3, 5, 18, 1, P.hat); R(8, 13, 8, 2, '#bdbdbd'); }
  if (who === 'hector') { R(4, 3, 16, 4, P.hat); R(4, 6, 16, 1, '#cfcfcf'); R(8, 9, 3, 2, '#3a3a3a'); R(13, 9, 3, 2, '#3a3a3a'); R(11, 9, 2, 1, '#3a3a3a'); }
  if (who === 'agus') { R(5, 3, 14, 5, P.hair); R(15, 4, 5, 4, P.hair); R(3, 18, 18, 2, '#ffffff'); }
  if (who === 'laura') { R(3, 3, 18, 3, P.hat); R(7, 1, 10, 3, P.hat); R(6, 5, 12, 1, '#5a3a22'); R(18, 8, 3, 9, P.hair); R(9, 19, 6, 5, '#7d6a48'); }
  if (who === 'jefa') { R(5, 3, 14, 4, P.hat); R(4, 6, 16, 1, '#ffd23f'); R(11, 4, 2, 2, '#ffd23f'); }
  if (who === 'guia') { R(5, 3, 14, 4, '#ffc420'); R(12, 6, 8, 1, '#ffc420'); }
  if (who === 'mamavieja') { R(4, 2, 16, 6, P.hat); R(7, 4, 1, 1, '#e6007e'); R(12, 3, 1, 1, '#e6007e'); R(16, 5, 1, 1, '#e6007e'); R(5, 13, 1, 2, '#ffd23f'); R(18, 13, 1, 2, '#ffd23f'); }
  if (who === 'marta') { R(5, 3, 14, 4, P.hat); R(12, 6, 9, 1, P.hat); }
  if (who === 'payador') { R(3, 3, 18, 4, P.hat); R(9, 3, 6, 1, P.hat); R(8, 13, 8, 2, '#2a1c12'); R(9, 18, 6, 2, '#5aa9e6'); }
  if (who === 'graciela') { R(5, 4, 14, 3, P.hair); R(18, 7, 3, 10, P.hair); R(9, 18, 6, 2, '#75aadb'); R(7, 9, 4, 3, 'rgba(32,36,44,.55)'); R(13, 9, 4, 3, 'rgba(32,36,44,.55)'); }
  if (who === 'melchor') { R(5, 2, 14, 4, P.hat); R(5, 0, 2, 2, P.hat); R(11, 0, 2, 2, P.hat); R(17, 0, 2, 2, P.hat); R(11, 3, 2, 2, '#d62828'); R(6, 13, 12, 8, P.hair); R(9, 13, 6, 1, '#c98a70'); }
  if (who === 'ines') { R(5, 3, 14, 4, P.hair); R(4, 6, 3, 8, P.hair); R(17, 6, 3, 8, P.hair); R(7, 18, 4, 3, '#1f5fbf'); R(13, 18, 4, 3, '#1f5fbf'); R(11, 19, 2, 2, '#173f80'); }
  if (who === 'clara') { R(5, 3, 14, 4, P.hair); R(17, 6, 3, 10, P.hair); R(5, 8, 14, 1, '#2ed3c6'); R(6, 9, 5, 3, 'rgba(191,233,255,.75)'); R(13, 9, 5, 3, 'rgba(191,233,255,.75)'); R(3, 18, 4, 6, '#e8ecf0'); R(17, 18, 4, 6, '#e8ecf0'); }
  if (who === 'nico') { R(5, 3, 14, 4, P.hair); R(6, 9, 5, 4, '#20242c'); R(13, 9, 5, 4, '#20242c'); R(11, 10, 2, 1, '#20242c'); }
  if (who === 'papanoel') { R(5, 1, 14, 5, P.hat); R(18, 0, 4, 4, '#ffffff'); R(4, 6, 16, 2, '#ffffff'); R(6, 13, 12, 6, '#f4f4f4'); R(3, 21, 18, 1, '#ffffff'); }
  if (!blink) { R(8, 10, 2, 2, '#20242c'); R(14, 10, 2, 2, '#20242c'); } else { R(8, 11, 2, 1, '#20242c'); R(14, 11, 2, 1, '#20242c'); }
  if (open) R(10, 14, 4, 2, '#7a2f2f'); else R(10, 14, 4, 1, '#8a4a3a');
}

// Color del terreno para los mapas (minimapa y mapa grande)
export function mapColor(x, z) {
  const h = terrainH(x, z), wl = waterAt(x, z); let r, gg, b;
  if (h < wl - 0.15) { r = 40; gg = 120 + (wl > 1 ? 40 : 0); b = 200; }
  else if ((coastD(x, z) < 5 || (westD(x, z) > -2 && westD(x, z) < 5)) && h < 2.6) { r = 232; gg = 214; b = 164; }
  else { const t = clamp((h - 2) / 8, 0, 1); r = lerp(96, 150, t); gg = lerp(178, 205, t); b = lerp(72, 96, t); }
  if (x > -84 && x < 22 && z > 11 && z < 94.4 || x > -84 && x < -9 && z > -8 && z < 11) { r = 176; gg = 170; b = 160; }
  if (x > -12 && x < 48 && z > -106 && z < -58 && h > 5) { r = 205; gg = 198; b = 172; }
  if (westD(x, z) > 9 && h >= wl - 0.15 && x < -166 && z > -84) { r = lerp(r, 196, 0.35); gg = lerp(gg, 186, 0.35); b = lerp(b, 170, 0.35); }
  return [r, gg, b];
}

// qué datos del tablero usa cada misión: gd = generación y demanda, hz = frecuencia, bat = baterías
const USO = { rio: ['gd', 'hz'], sol: ['gd', 'bat'], urbano: ['gd', 'bat'], ahorro: ['gd'], tormenta: ['gd', 'bat', 'hz'], transicion: ['gd', 'bat'], pico: ['gd', 'bat', 'hz'], libre: ['gd', 'bat', 'hz'] };
const TXE = { gd: 'la energía que se genera y la que pide la ciudad', hz: 'el pulso de la red (tiene que andar en 50 Hz)', bat: 'la carga de las baterías' };
export class UI {
  constructor(game) {
    this.g = game; this.t = 0; this.acc = 0; this.dlg = null; this.cola = []; this.toastT = 0; this.noteT = 0; this.zoneId = ''; this.zoneT = 0;
    this.gc = $('gauge').getContext('2d'); this.pc = $('phase').getContext('2d'); this.mc = $('mini').getContext('2d'); this.fc = $('capiFace').getContext('2d'); this.dc = $('dFace').getContext('2d'); this.sc = $('pCv').getContext('2d');
    this.buildMap(); this.keysT = 0; this.cardT = 0;
    this.zoneSeen = new Set(); this.initObj(); this.initBanner(); this.initVoz();
    const card = $('card');
    card.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { this.cardHover = true; this.cardWake(); } });
    card.addEventListener('pointerleave', () => { this.cardHover = false; });
    card.addEventListener('pointerdown', () => this.cardWake());
    $('dialog').addEventListener('click', () => this.advance());
    // Mochila: abre y cierra el grupo de chispas, álbum, vestuario, fauna y vitrina; se cierra sola al elegir algo
    { const mb = $('bMoch'), mo = $('mochila'), set = on => { mo.classList.toggle('hidden', !on); mb.setAttribute('aria-expanded', on ? 'true' : 'false'); };
      mb.onclick = () => set(mo.classList.contains('hidden')); mo.addEventListener('click', e => { if (e.target.closest('button')) setTimeout(() => set(false), 0); }); this.mochila = set; }
    // Gestos: el botón abre un menú con saludar, bailar, festejar y aplaudir
    this.cierraMenus = () => { $('mochila').classList.add('hidden'); $('bMoch').setAttribute('aria-expanded', 'false'); if (this.gestMenu) this.gestMenu(false); };
    { const gb = $('bGest'), gm = $('gestMenu');
      this.gestMenu = on => { on = on == null ? gm.classList.contains('hidden') : on; gm.classList.toggle('hidden', !on); gb.setAttribute('aria-expanded', on ? 'true' : 'false'); };
      this.gestPick = k => { this.gestMenu(false); if (game.capi.gesture(k)) game.audio.click && game.audio.click(); };
      gb.onclick = () => this.gestMenu(); gm.addEventListener('click', e => { const b = e.target.closest('button[data-g]'); if (b) this.gestPick(b.dataset.g); }); }
    $('bPanel').onclick = () => game.togglePanel(); $('pClose').onclick = () => game.togglePanel(false);
    $('bHelp').onclick = () => game.toggleHelp(true); $('hClose').onclick = () => game.toggleHelp(false);
    $('bMute').onclick = () => game.toggleMute(); $('hTitle').onclick = () => game.toTitle();
    $('prompt').addEventListener('click', () => { if (game.cand && !game.locked) game.interact(game.cand.id); });
    $('cJump').addEventListener('pointerdown', () => { game.jump = true; this.learned('Space'); });
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b) b.blur(); });
    $('batMode').querySelectorAll('button').forEach(b => b.onclick = () => { if (!game.grid.bat.connected) return; game.grid.bat.mode = b.dataset.m; game.audio.click(); game.missions.event('batmode'); this.panelDom(); });
    const sl = (id, fn) => { $(id).oninput = e => { fn(+e.target.value); this.sandboxOut(); }; };
    sl('sWind', v => { game.grid.windTarget = v / 100; }); sl('sCloud', v => { game.grid.cloudTarget = v / 100; });
    sl('sHour', v => { game.grid.hour = v / 4; }); sl('sDem', v => { game.grid.demandMul = v / 100; });
    sl('sRate', v => { game.grid.clockRate = [0, 1 / 20, 1 / 8, 1 / 3, 1][v]; });
    $('sFault').onclick = () => { game.missions.randomFault(true); game.audio.click(); };
    $('pCv').addEventListener('click', e => { const r = e.target.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 760, y = (e.clientY - r.top) / r.height * 510; for (const n of this.nodes || []) if (Math.hypot(x - n.x, y - n.y) < 58 && n.zone) { game.inspect(n.zone); } });
  }

  // Mapa pre-renderizado para el minimapa
  buildMap() {
    const W = B.maxX - B.minX, D = B.maxZ - B.minZ, S = 256, H = Math.round(S * D / W), c = document.createElement('canvas'); c.width = S; c.height = H; const g = c.getContext('2d'), img = g.createImageData(S, H), d = img.data;
    for (let j = 0; j < H; j++) for (let i = 0; i < S; i++) { const k = (j * S + i) * 4, c = mapColor(B.minX + (i + 0.5) / S * W, B.minZ + (j + 0.5) / H * D); d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; }
    g.putImageData(img, 0, 0);
    const X = x => (x - B.minX) / W * S, Z = z => (z - B.minZ) / D * H;
    g.strokeStyle = 'rgba(70,70,80,.9)'; g.lineWidth = 1.6;
    for (const l of this.g.world.roads) { g.beginPath(); l.forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))); g.stroke(); }
    const Dm = POS.dam, Mu = POS.muelle, O = POS.orilla;
    g.fillStyle = '#9a948a'; g.fillRect(X(Dm.x0), Z(Dm.z0), X(Dm.x1) - X(Dm.x0), Math.max(4, Z(Dm.z1) - Z(Dm.z0))); g.fillRect(X(POS.bridge.x - 2), Z(POS.bridge.z0), 4, Z(POS.bridge.z1) - Z(POS.bridge.z0));
    g.fillRect(X(-96), Z(38), X(-83.4) - X(-96), Z(60) - Z(38));
    g.fillRect(X(Mu.x1), Z(Mu.z - 1.7), X(Mu.x0) - X(Mu.x1), 3); g.fillRect(X(O.x1), Z(O.z - 1.7), X(O.x0) - X(O.x1), 3); g.fillRect(X(-88), Z(POS.faro[1] - 1.3), X(-88) - X(POS.faro[0]) > 0 ? X(-88) - X(POS.faro[0]) : 1, 2);
    for (const z of [69, 77.6]) g.fillRect(X(-104), Z(z - 1.2), X(-84) - X(-104), 2);
    { const E = POS.edificio; g.fillStyle = '#b8865e'; g.fillRect(X(-24.4), Z(-93.4), X(-5.6) - X(-24.4), Z(-81) - Z(-93.4)); g.fillRect(X(-68), Z(-64), X(-49) - X(-68), Z(-53) - Z(-64)); g.fillStyle = '#8a4634'; g.fillRect(X(-73.5), Z(-93.5), X(-66) - X(-73.5), Z(-78.5) - Z(-93.5)); g.fillStyle = '#8b2f2a'; g.fillRect(X(E.x0), Z(E.z0), X(E.x1) - X(E.x0), Z(E.z1) - Z(E.z0)); g.fillStyle = '#2d2d33'; g.beginPath(); g.arc(X(POS.domo[0]), Z(POS.domo[1]), 3.3 / W * S, 0, 7); g.fill(); }
    g.fillStyle = '#1f3f9a'; for (const [x, z] of POS.solar) g.fillRect(X(x - 6), Z(z - 5.5), 13, 12);
    g.fillStyle = '#fff'; for (const [x, z] of POS.windT) { g.beginPath(); g.arc(X(x), Z(z), 2.2, 0, 7); g.fill(); }
    this.map = c; this.mapScale = S / W;
  }

  show() { $('hud').classList.remove('hidden'); }
  // HUD liviano: la barra de teclas se va sola después de un rato de juego (vuelve al cerrar la Ayuda) y la tarjeta de misión
  // se achica a lo esencial (título y paso actual) cuando no hay novedades; se agranda sola con cada cambio o al tocarla
  keysFor(t) { if (this.learnedAll && t > 20) return; this.keysT = t; document.body.classList.remove('keysOff'); }
  // la ayuda de teclas se va sola cuando el jugador ya se movió, saltó y usó algo al menos una vez
  learned(k) {
    const L = this.learnt || (this.learnt = new Set());
    if (/^(Key[WASD]|Arrow)/.test(k) || k === 'move') L.add('move'); else if (k === 'Space') L.add('jump'); else if (k === 'use') L.add('use');
    if (L.size === 3 && !this.learnedAll) { this.learnedAll = true; this.keysT = 0; document.body.classList.add('keysOff'); }
  }
  cardWake(t = 9) { this.cardT = t; $('card').classList.remove('quiet'); }
  hudLite(dt) {
    const g = this.g, busy = this.dlg || (g.tut && g.tut.on) || g.cine;
    if (this.keysT > 0 && !busy) { this.keysT -= dt; if (this.keysT <= 0) document.body.classList.add('keysOff'); }
    this.sigT = (this.sigT || 0) - dt;
    if (this.sigT <= 0) { this.sigT = 0.25; const sig = this._mk + '|' + $('sparkCount').textContent + '|' + $('favLine').textContent + '|' + $('mSub').textContent; if (sig !== this._sig) { this._sig = sig; this.cardWake(); } }
    if (this.cardT > 0 && !busy && !this.cardHover) { this.cardT -= dt; if (this.cardT <= 0) $('card').classList.add('quiet'); }
  }
  hide() { $('hud').classList.add('hidden'); this.prompt(null); this.timer(null); $('toast').classList.remove('on'); $('note').classList.remove('on'); }
  toast(title, sub = '', t = 3.2) { sub = T(sub); const el = $('toast'); el.querySelector('h2').textContent = title; el.querySelector('p').textContent = sub; el.classList.add('on'); this.toastT = t; this.placeToast(); }
  // Fila de arriba: tarjeta de misión a la izquierda, tablero de la red (más chico) en el medio y botones a la derecha,
  // los tres en la misma fila para que se vea más mapa y más juego. Si la pantalla es muy angosta, queda como antes.
  layoutTop() {
    const tele = $('tele'), card = $('card'), tr = $('tr'); if (!tele || !card || !tr) return;
    if (!this._ro && window.ResizeObserver) { const f = () => { this.layoutTop(); if (!this._rc) this._rc = requestAnimationFrame(() => { this._rc = 0; this.recorta(); }); }; /* en el cuadro siguiente: cambiar el tamaño adentro del aviso lo dispara de nuevo */ this._ro = new ResizeObserver(f); this._ro.observe(card); this._ro.observe(tr); window.addEventListener('resize', f); }
    tele.style.left = tele.style.top = tele.style.transform = tele.style.transformOrigin = ''; card.style.top = ''; tr.style.top = '';
    if (getComputedStyle(tele).display === 'none' || document.body.classList.contains('dron')) return;
    const W = innerWidth, wide = W >= 640 && innerHeight >= 330; tele.classList.toggle('lleno', !$('teBars').classList.contains('off')); if (!wide) { tele.classList.add('chico'); if (W < 640 && innerHeight > W) card.style.top = tele.offsetTop + tele.offsetHeight + 9 + 'px'; return; }
    card.style.top = '10px'; tr.style.top = '10px';
    tele.classList.remove('chico');
    const c = card.getBoundingClientRect(), t = tr.getBoundingClientRect(), L = c.width ? c.right + 10 : 10, R = t.width ? t.left - 10 : W - 10;
    // si no entra completo, primero deja las cifras sin las barritas y recién después se achica un poco
    let nat = tele.offsetWidth; if (nat > R - L) { tele.classList.add('chico'); nat = tele.offsetWidth; } const s = Math.min(1, (R - L) / nat);
    if (s < 0.9) {   // no entran los tres: la tarjeta baja (como antes) y el tablero queda arriba, sin pisar los botones
      tele.classList.remove('chico'); nat = tele.offsetWidth; if (nat > R - 20) { tele.classList.add('chico'); nat = tele.offsetWidth; }
      card.style.top = 14 + tele.offsetHeight + 'px'; const s2 = Math.min(1, (R - 20) / nat); if (s2 < 0.5) return;
      const half = nat * s2 / 2, cx = W / 2 + half <= R ? W / 2 : 10 + half; tele.style.left = cx + 'px'; tele.style.top = '6px'; tele.style.transformOrigin = 'top center'; tele.style.transform = `translateX(-50%) scale(${s2.toFixed(3)})`; return;
    }
    const half = nat * s / 2, cx = W / 2 - half >= L && W / 2 + half <= R ? W / 2 : (L + R) / 2; tele.style.left = cx + 'px'; tele.style.top = '10px'; tele.style.transformOrigin = 'top center'; tele.style.transform = `translateX(-50%) scale(${s.toFixed(3)})`;
  }
  // Los avisos flotantes (dato, nota y cartel grande) no se enciman con la tarjeta de misión, el tablero, los botones,
  // el minimapa ni entre ellos: si en su lugar de siempre pisan algo, se busca el lugar libre más cercano.
  placeToast() { this.placeFloats(); }
  placeFloats() {
    const base = ['card', 'tele', 'tr', 'timer', 'cam', 'mini', 'bMap', 'zone', 'dialog', 'prompt'], placed = [];
    // orden de prioridad: el dato, después el cartel grande (si no entran, se achican un poco) y por último la nota,
    // que espera escondida mientras no haya lugar libre
    // el cartel de lugar nuevo va último: si no hay lugar libre, espera escondido como la nota
    for (const id of ['fact', 'toast', 'note', 'zBan']) { const el = $(id); if (el) this.placeFloat(el, id === 'zBan' ? base.concat('prompt', 'keys', 'gestMenu', 'mochila', 'objArr') : base, placed, id === 'note' ? [1] : id === 'zBan' ? [1, 0.9, 0.8] : [1, 0.9, 0.8, 0.72], id === 'note' || id === 'zBan'); }
  }
  placeFloat(el, ids, placed, scales, hideIfFull) {
    if (!el.classList.contains('on')) return;   // mientras se apaga queda donde estaba
    const st = el.style; st.left = st.top = st.right = st.bottom = st.transform = st.visibility = '';
    const vis = e => e && e !== el && !e.classList.contains('hidden') && getComputedStyle(e).display !== 'none';
    const avoid = ids.map(id => $(id)).filter(vis).map(e => e.getBoundingClientRect()).concat(placed).filter(b => b.width > 0);
    const r0 = el.getBoundingClientRect(), W = innerWidth, H = innerHeight, cx0 = r0.left + r0.width / 2, cy0 = r0.top + r0.height / 2;
    for (const k of scales) {
      const w = r0.width * k, h = r0.height * k;
      const hits = (cx, cy) => { const L = cx - w / 2, T = cy - h / 2; if (L < 6 || T < 6 || L + w > W - 6 || T + h > H - 6) return Infinity; let a = 0; for (const b of avoid) { const x = Math.min(L + w, b.right) - Math.max(L, b.left), y = Math.min(T + h, b.bottom) - Math.max(T, b.top); if (x > 0 && y > 0) a += x * y; } return a; };
      if (k === 1 && !hits(cx0, cy0)) { placed.push(r0); return; }
      let best = null, bestD = Infinity;
      for (let x = w / 2 + 6; x <= W - w / 2 - 6; x += 16) for (let y = h / 2 + 6; y <= H - h / 2 - 6; y += 10) { if (hits(x, y)) continue; const d = Math.abs(x - cx0) * 2 + Math.abs(y - cy0); if (d < bestD) { bestD = d; best = [x, y]; } }
      if (best) {
        st.right = st.bottom = 'auto'; st.transform = `translate(-50%,-50%)${k < 1 ? ` scale(${k})` : ''}`; st.left = best[0] + 'px'; st.top = best[1] + 'px';
        placed.push({ left: best[0] - w / 2, right: best[0] + w / 2, top: best[1] - h / 2, bottom: best[1] + h / 2, width: w }); return;
      }
    }
    if (hideIfFull) st.visibility = 'hidden'; else placed.push(r0);   // sin lugar: la nota espera; lo demás queda en su lugar de siempre
  }
  note(text, t = 3.5) { const el = $('note'); el.textContent = nb(T(text)); el.classList.add('on'); this.noteT = t; this.placeFloats(); }
  prompt(text) { const el = $('prompt'); if (!text) { el.classList.add('hidden'); return; } el.classList.remove('hidden'); text = T(text); if (this._p !== text) { el.innerHTML = '<kbd>E</kbd> ' + text; this._p = text; } }
  timer(text, warn) { const el = $('timer'); if (!text) { el.classList.add('hidden'); return; } el.classList.remove('hidden'); el.textContent = text; el.classList.toggle('warn', !!warn); }
  mission(title, sub, items) {
    if (this._mt !== title) { this._mt = title; const [k0, ...b] = title.split(' · '), a = b.length > 1 && b[b.length - 1].startsWith('Juega') ? k0 + ' · ' + b.pop() : k0, el = $('mTitle'); el.textContent = b.length ? b.join(' · ') : a; if (b.length) { const k = document.createElement('small'); k.textContent = a; el.prepend(k); } }   // «Misión 2 de 5» chico, y abajo el nombre
    $('mSub').textContent = T(sub);
    const key = items.map(i => T(i.text) + i.state).join('|'); if (key === this._mk) return; this._mk = key;
    const ul = $('mList'); ul.textContent = '';
    for (const it of items) { const li = document.createElement('li'); li.className = it.state; li.textContent = nb(T(it.text)); ul.appendChild(li); }
    this.recorta();
  }
  // con letra grande y una misión de muchos pasos la lista llegaba hasta los botones de abajo: muestra los que entran y cuenta el resto
  recorta() {
    const card = $('card'), cam = $('cam'), ul = $('mList'), L = [...ul.children].filter(e => !e.classList.contains('mas')); let mas = ul.querySelector('.mas'); for (const e of L) e.style.display = ''; if (mas) mas.remove();
    const cb = card.getBoundingClientRect(), b = cam && !cam.classList.contains('hidden') ? cam.getBoundingClientRect() : null, tope = () => (b && b.width && b.left < card.getBoundingClientRect().right ? b.top : innerHeight) - 8; if (!cb.width || card.getBoundingClientRect().bottom <= tope()) return;
    if (!mas) { mas = document.createElement('li'); mas.className = 'next mas'; } ul.appendChild(mas); const oc = []; const fila = L.filter(e => e.classList.contains('done')).concat(L.filter(e => e.classList.contains('next')).reverse());
    for (const e of fila) { e.style.display = 'none'; oc.push(e); const n = oc.filter(q => q.classList.contains('next')).length; mas.textContent = n ? `y ${n} ${n === 1 ? 'paso' : 'pasos'} más` : ''; mas.style.display = n ? '' : 'none'; if (card.getBoundingClientRect().bottom <= tope()) break; }
  }

  // ---- Flecha al objetivo: cuando la misión queda fuera de la pantalla, una flecha en el borde apunta hacia ella ----
  initObj() {
    const el = document.createElement('div'); el.id = 'objArr'; el.className = 'hidden'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<i><svg viewBox="0 0 40 40" width="40" height="40"><path d="M20 3 36 34 20 26 4 34Z"/></svg></i><span></span>';
    $('hud').appendChild(el); this.oa = el; this.oaI = el.firstChild; this.oaS = el.lastChild; this.oaR = []; this.oaT = 0;
  }
  objArrow(dt, st) {
    const g = this.g, el = this.oa; if (!el) return;
    const busy = this.dlg || g.cine || g.panel || g.help || g.extras.open || g.extras.fading || (g.mg && g.mg.active) || g.riding || g.photo || g.paused || (g.tut && g.tut.on) || !g.capi.root.visible;
    let best = null, bd = Infinity; const c = st.capi;
    if (!busy) for (const it of st.inter) if (it.target && it.group.visible) { const d = Math.hypot(it.x - c.x, it.z - c.z); if (d < bd) { bd = d; best = it; } }
    const hide = () => { if (!el.classList.contains('hidden')) el.classList.add('hidden'); };
    if (!best || bd < 9) return hide();
    // proyección del objetivo con la cámara del juego
    const cam = g.camera, e = cam.matrixWorldInverse.elements, P = cam.projectionMatrix.elements, x = best.x, y = best.group.position.y, z = best.z;
    const vx = e[0] * x + e[4] * y + e[8] * z + e[12], vy = e[1] * x + e[5] * y + e[9] * z + e[13], vz = e[2] * x + e[6] * y + e[10] * z + e[14];
    const cx = P[0] * vx + P[4] * vy + P[8] * vz + P[12], cy = P[1] * vx + P[5] * vy + P[9] * vz + P[13], cw = P[3] * vx + P[7] * vy + P[11] * vz + P[15];
    let nx = cx / cw, ny = cy / cw; if (cw > 0 && Math.abs(nx) < 0.86 && Math.abs(ny) < 0.8) return hide();   // se ve en pantalla: alcanza con la flecha amarilla de arriba
    if (cw <= 0) { nx = -nx; ny = -ny; if (Math.abs(nx) < 1e-3 && Math.abs(ny) < 1e-3) ny = -1; }   // detrás de la cámara: apunta para el otro lado
    const W = innerWidth, H = innerHeight, m = 50; let dx = nx, dy = -ny; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    const t = Math.min((W / 2 - m) / Math.max(1e-4, Math.abs(dx)), (H / 2 - m) / Math.max(1e-4, Math.abs(dy)));
    let px = W / 2 + dx * t, py = H / 2 + dy * t;
    // que no pise la tarjeta, el tablero, los botones ni el minimapa: se corre hacia el centro hasta quedar libre
    if ((this.oaT -= dt) <= 0) { this.oaT = 0.15; const vis = q => q && !q.classList.contains('hidden') && getComputedStyle(q).display !== 'none' && getComputedStyle(q).visibility !== 'hidden'; this.oaR = ['card', 'tele', 'tr', 'timer', 'cam', 'mini', 'bMap', 'zone', 'prompt', 'keys', 'zBan', 'fact', 'note', 'toast', 'mochila', 'gestMenu', 'boteHud'].map(id => $(id)).filter(q => vis(q) && (!['zBan', 'fact', 'note', 'toast'].includes(q.id) || q.classList.contains('on'))).map(q => q.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0); }
    const hw = 34, hh = 40, hit = (a, b) => this.oaR.some(r => a - hw < r.right + 4 && a + hw > r.left - 4 && b - hh < r.bottom + 4 && b + hh > r.top - 4);
    for (let k = 0; k < 40 && hit(px, py); k++) { px -= dx * 12; py -= dy * 12; }
    if (hit(px, py)) return hide();
    if (el.classList.contains('hidden')) el.classList.remove('hidden');
    el.style.left = px.toFixed(1) + 'px'; el.style.top = py.toFixed(1) + 'px';
    this.oaI.style.transform = `rotate(${(Math.atan2(dy, dx) * 180 / Math.PI + 90).toFixed(1)}deg)`;
    const txt = Math.round(bd) + ' m'; if (this.oaS.textContent !== txt) this.oaS.textContent = txt;
  }
  // ---- Cartel de lugar nuevo: la primera vez que Capi entra a cada zona, abajo, con un dato de energía (sin pausar) ----
  initBanner() {
    const el = document.createElement('div'); el.id = 'zBan'; el.className = 'pane'; el.setAttribute('role', 'status'); el.innerHTML = '<small>Lugar nuevo</small><b></b><span></span>';
    $('hud').appendChild(el); this.zb = el; this.zbT = 0; this.zbQ = null;
  }
  banner(dt, z) {
    const g = this.g, el = this.zb; if (!el) return;
    if (z && !this.zoneSeen.has(z.id) && !g.cine) { this.zoneSeen.add(z.id); if (ZDATO[z.id]) { this.zbQ = z; this.zbT = 0; el.classList.remove('on'); } }   // si ya había otro cartel, lo reemplaza el del lugar donde está ahora
    const busy = this.dlg || g.cine || g.panel || g.extras.open || (g.mg && g.mg.active) || g.riding || (g.tut && g.tut.on);
    if (this.zbQ && !busy && this.zbT <= 0) { const q = this.zbQ; this.zbQ = null; el.children[1].textContent = q.name; el.children[2].textContent = nb(ZDATO[q.id]); el.style.setProperty('--c', q.color || '#ffd166'); el.classList.add('on'); this.zbT = 7.5; this.placeFloats(); }
    if (this.zbT > 0) { this.zbT -= dt; if (this.zbT <= 0 || busy) { this.zbT = 0; el.classList.remove('on'); } }
  }
  // ---- Diálogos ----
  // si justo está hablando otro o hay una ventana abierta, espera su turno: pisarlo borraba lo que tenía que pasar después (y la misión no seguía)
  dialog(lines, done) { if (this.dlg || this.g.extras.open || this.g.mg.active) { this.cola.push([lines, done]); return; } if (this.g.panel) this.g.togglePanel(false); if (this.g.help) this.g.toggleHelp(false); this.dlg = { lines, i: 0, n: 0, done, acc: 0 }; $('dialog').classList.remove('hidden'); $('dName').textContent = NAMES[lines[0].who]; this.frase(lines[0].text, 0); this.g.audio.click(); this.vozBtn(); this.pop(); this.leer(); }
  // lo que falta escribir ya ocupa su lugar (transparente): el cuadro toma la medida justa de la frase y no salta al escribirse
  frase(t, n) { t = nb(t); const p = $('dText'); if (!this._fr) { p.textContent = ''; p.append(this._fr = document.createElement('span'), this._fs = document.createElement('i')); this._fs.setAttribute('aria-hidden', 'true'); } this._fr.textContent = t.slice(0, n); this._fs.textContent = t.slice(n); }
  // el retrato entra con un saltito cada vez que cambia quién habla
  pop() { const f = $('dFace'); if (!f) return; const who = this.dlg && this.dlg.lines[this.dlg.i].who; if (who === this._popWho && this.dlg.i) return; this._popWho = who; f.classList.remove('pop'); void f.offsetWidth; f.classList.add('pop'); }
  get talking() { return this.dlg ? this.dlg.lines[this.dlg.i].who : null; }
  // mientras se escribe la frase o suena la voz grabada: ahí se mueven las bocas
  get hablando() { const d = this.dlg; return !!d && (this.speaking || d.n < d.lines[d.i].text.length); }
  advance() {
    const d = this.dlg; if (!d) return;
    const full = d.lines[d.i].text;
    if (d.n < full.length) { d.n = full.length; this.frase(full, d.n); return; }
    d.i++; d.n = 0; this.g.audio.click();
    if (d.i >= d.lines.length) { this.dlg = null; this._popWho = null; this.callar(); $('dialog').classList.add('hidden'); if (d.done) d.done(); return; }
    $('dName').textContent = NAMES[d.lines[d.i].who]; this.frase(d.lines[d.i].text, 0); this.pop(); this.leer();
  }
  // ---- Leer en voz alta: solo con las voces en español que ya trae el equipo (sin internet) ----
  initVoz() {
    const b = $('dVoz'); this.readOn = false; if (!b) return;
    b.addEventListener('click', e => { e.stopPropagation(); this.readOn = !this.readOn; b.setAttribute('aria-pressed', String(this.readOn)); b.classList.toggle('on', this.readOn); if (this.readOn) this.leer(true); else this.callar(); this.g.audio.click(); });
    const S = window.speechSynthesis; if (S && S.addEventListener) S.addEventListener('voiceschanged', () => { this._voz = undefined; if (this.dlg) this.vozBtn(); });
  }
  voz() {
    if (this._voz !== undefined) return this._voz; const S = window.speechSynthesis; let v = null;
    try { if (S && window.SpeechSynthesisUtterance) { const all = S.getVoices().filter(q => /^es([-_]|$)/i.test(q.lang) && q.localService !== false); const rank = q => { const i = ['es-UY', 'es-AR', 'es-419', 'es-US', 'es-MX', 'es-CL', 'es-ES'].indexOf(q.lang.replace('_', '-')); return i < 0 ? 9 : i; }; all.sort((a, b) => rank(a) - rank(b)); v = all[0] || null; } } catch (e) { v = null; }
    if (v || (S && S.getVoices().length)) this._voz = v;   // si las voces todavía no cargaron, se vuelve a mirar más tarde
    return v;
  }
  vozBtn() { const b = $('dVoz'); if (b) b.classList.toggle('hidden', !this.voz() && !(VOCES.size && !VOZ_AUTO)); }
  // Voz grabada del personaje (siempre la misma, en cualquier computadora). Si la frase no tiene audio grabado,
  // solo se lee con la voz de la computadora cuando el visitante apretó «Leer».
  idVoz(who, text) { return vozId(who, dicho(who, text)); }
  grabada(who, text) { const id = this.idVoz(who, text); return tiene(id) ? id : null; }
  sonar(id) {
    this.callar(); if (this.g.audio.muted) return false;
    // en el artefacto las voces vienen juntas en paquetes (tools/paquetes-voces.mjs): si el suyo no llegó, la frase suena apenas llegue, salvo que ya hayan pasado a otra
    this._audId = id; const src = window.CAPI_AUDIO && window.CAPI_AUDIO(id);
    if (src && src.then) { src.then(u => { if (this._audId === id && !this.g.audio.muted) this.toca(id, u); }, () => { /* sin conexión: queda el texto */ }); return true; }
    return this.toca(id, src || 'voces/' + id + '.mp3');
  }
  // con la pestaña tapada, el personaje espera; al volver termina la frase
  vozPausa(on) { const a = this._aud; if (!a) return; if (on) { this._enPausa = !a.paused && !a.ended; if (this._enPausa) a.pause(); } else if (this._enPausa) { this._enPausa = false; const p = a.play(); if (p && p.catch) p.catch(() => {}); } }
  toca(id, src) {
    try { const a = this._aud || (this._aud = new Audio()); a.src = src; a.volume = 1; a.onended = a.onerror = () => { if (this._audId === id) this.speaking = false; }; this.speaking = true; const p = a.play(); if (p && p.catch) p.catch(() => { if (this._audId === id) this.speaking = false; }); return true; } catch (e) { this.speaking = false; return false; }
  }
  saludo(title, text) { if (!VOZ_AUTO || !VOCES.size) return; const w = Object.keys(NAMES).find(k => NAMES[k] === title); const id = w && this.grabada(w, text); if (id) this.sonar(id); }
  leer(force) {
    const d = this.dlg; if (!d) return; const L0 = d.lines[d.i], rec = this.grabada(L0.who, L0.text);
    if (!rec && globalThis.__vozFalta) globalThis.__vozFalta.add(L0.who + '|' + L0.text);   // solo para la auditoría del guion
    if (rec && (VOZ_AUTO || this.readOn || force)) { this.sonar(rec); return; }
    const v = this.voz(); if (!v || (!this.readOn && !force)) { this.callar(); return; } const S = window.speechSynthesis;
    try { S.cancel(); const L = d.lines[d.i], u = new SpeechSynthesisUtterance(L.text.replace(/[«»«»"]/g, '')); u.voice = v; u.lang = v.lang; u.rate = 0.98; u.pitch = L.who === 'capi' ? 1.25 : 1; u.onend = u.onerror = () => { if (this._utt === u) this.speaking = false; }; this._utt = u; this.speaking = true; S.speak(u); } catch (e) { this.speaking = false; }
  }
  callar() { this.speaking = false; this._utt = null; this._audId = null; if (this._aud) { try { this._aud.pause(); } catch (e) { /* nada */ } } try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* nada */ } }
  wipeSeen() { this.zoneSeen.clear(); this.readOn = false; const b = $('dVoz'); if (b) { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); } for (const it of (this.g.world && this.g.world.interList) || []) { it.seen = false; it.seenLabel = null; } if (this.g.mapa && this.g.mapa.visited) this.g.mapa.visited.clear(); }

  update(dt, st) {
    this.t += dt; const G = this.g.grid, o = G.out; this.hudLite(dt); if (this.cola.length && !this.g.ocupado && this.g.mode === 'play') this.dialog(...this.cola.shift());
    if ((this.topT = (this.topT || 0) - dt) <= 0) { this.topT = 0.5; this.layoutTop(); }
    // mientras hablan, los avisos esperan escondidos (no tapan las caras) y siguen después
    const calla = !!this.dlg && !this.g.cine; if (calla !== this._calla) { this._calla = calla; document.body.classList.toggle('hablan', calla); }
    if (this.toastT > 0 && !calla) { this.toastT -= dt; if (this.toastT <= 0) $('toast').classList.remove('on'); }
    if ((this.toastP = (this.toastP || 0) - dt) <= 0) { this.toastP = 0.25; this.placeFloats(); }
    if (this.noteT > 0 && !calla) { this.noteT -= dt; if (this.noteT <= 0) $('note').classList.remove('on'); }
    const d = this.dlg;
    if (d) {
      const full = d.lines[d.i].text; d.acc += dt * 48;
      if (d.n < full.length && d.acc >= 1) { const add = Math.floor(d.acc); d.acc -= add; const before = d.n; d.n = Math.min(full.length, d.n + add); this.frase(full, d.n); if (!this.speaking && Math.floor(before / 3) !== Math.floor(d.n / 3)) this.g.audio.blip({ capi: 3, valeria: 6, mateo: 0, lucia: 8 }[d.lines[d.i].who]); }
      drawFace(this.dc, d.lines[d.i].who, this.t, this.hablando, this.g.extras ? this.g.extras.colors() : null);
    }
    this.objArrow(dt, st);
    this.acc += dt; if (this.acc < 0.09) { this.drawMini(st); return; } this._bAcc = this.acc; this.acc = 0;
    // Telemetría
    const max = 270, ren = Math.max(0, o.gen - o.fossil);
    $('bGen').style.width = (ren / max * 100) + '%'; $('bFos').style.width = (o.fossil / max * 100) + '%'; $('bDem').style.width = (o.demand / max * 100) + '%';
    $('vGen').textContent = Math.round(o.gen) + ' MW'; $('vDem').textContent = Math.round(o.demand) + ' MW';
    $('bBat').style.width = (G.bat.connected ? G.bat.soc * 100 : 0) + '%';
    $('vBat').textContent = G.bat.connected ? Math.round(G.bat.soc * 100) + '\u00a0%' + (o.bat > 0.5 ? ' ▼' : o.bat < -0.5 ? ' ▲' : '') : 'sin red';
    $('vClock').textContent = fmtHour(G.hour);
    const hz = $('vHz'); hz.textContent = G.freq.toFixed(1).replace('.', ',') + ' Hz' + (G.freq < 49.85 ? ' ▼' : ''); hz.classList.toggle('low', G.freq < 49.85);
    this.etapas(); this.drawGauge(o.pct); this.drawPhase(G.hour); drawFace(this.fc, 'capi', this.t, st.capiTalk, st.colors);
    if (!this.ffc) { const fc = document.getElementById('fadeFace'); this.ffc = fc ? fc.getContext('2d') : null; this.fadeEl = document.getElementById('fade'); }
    if (this.ffc && this.fadeEl.classList.contains('on')) drawFace(this.ffc, 'capi', this.t, false, st.colors);   // la cara de Capi en el iris de las transiciones
    this.drawMini(st);
    // Cartel de sector
    let z = null; for (const q of ZONES) if (q.rect ? (st.capi.x > q.rect[0] && st.capi.x < q.rect[1] && st.capi.z > q.rect[2] && st.capi.z < q.rect[3]) : Math.hypot(st.capi.x - q.x, st.capi.z - q.z) < (q.id === 'ciudad' ? 46 : 34)) z = q;
    if (z && z.id !== this.zoneId) { this.zoneId = z.id; $('zone').textContent = z.name; this.zoneT = 5; } else if (!z) { this.zoneId = ''; this.zoneT = Math.min(this.zoneT, 0.6); }
    this.banner(this._bAcc || 0.09, z); if (this.g.mapa) this.g.mapa.track(st.capi);
    if (this.zoneT > 0) { this.zoneT -= dt * 1.6; $('zone').style.opacity = clamp(this.zoneT, 0, 1); }
    if (st.panel) { this.drawPanel(); if ((this._pd = (this._pd || 0) + 1) % 4 === 0) this.panelDom(); }
  }

  // Tablero por etapas: al empezar se ve solo el porcentaje renovable; la generación, la demanda, los hertz y las baterías
  // aparecen cuando la misión los usa (o cuando Valeria los nombra), con un aviso corto. En modo libre está todo.
  etapas() {
    const g = this.g, M = g.missions; let nuevo = false; if (this._etRun !== g.runId) { this._etRun = g.runId; this.et = new Set(); this._etN = null; nuevo = true; }
    const need = new Set(), usa = k => (USO[k] || []).forEach(q => need.add(q));
    if (M.free || M.ceremony || g.cine) usa('libre'); else if (M.school) usa(M.key); else for (let i = 0; i <= Math.min(M.phase, M.seq.length - 1); i++) usa(M.seq[i]);
    if (this.dlg && /Generación contra Demanda/.test(this.dlg.lines[this.dlg.i].text)) { need.add('gd'); need.add('hz'); }
    const add = [...need].filter(k => !this.et.has(k)); if (!add.length && !nuevo) { if (this._etN && !this.dlg && !g.cine && !g.locked && this.noteT <= 0) { this.note(this._etN, 7); this._etN = null; } return; }
    add.forEach(k => this.et.add(k)); const el = $('tele');
    el.querySelectorAll('[data-e]').forEach(q => { const on = this.et.has(q.dataset.e), era = !q.classList.contains('off'); q.classList.toggle('off', !on); q.classList.remove('nuevo'); if (on && !era && !nuevo) { void q.offsetWidth; q.classList.add('nuevo'); } });
    $('teBars').classList.toggle('off', !this.et.has('gd') && !this.et.has('bat')); if (add.length && !nuevo) this._etN = 'Nuevo en el tablero de arriba: ' + add.map(k => TXE[k]).join(', ').replace(/, ([^,]*)$/, ', y $1') + '.'; this.layoutTop();
  }
  drawGauge(pct) {
    const g = this.gc, S = 184, c = S / 2, r = 70;
    g.clearRect(0, 0, S, S);
    g.lineWidth = 18; g.lineCap = 'round'; g.strokeStyle = '#07142b'; g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke();
    const t = clamp(pct / 100, 0, 1), col = pct >= 100 ? '#2fe38a' : `rgb(${Math.round(lerp(255, 120, t * t))},${Math.round(lerp(150, 215, t))},${Math.round(lerp(40, 90, t))})`;
    g.strokeStyle = col; g.beginPath(); g.arc(c, c, r, -Math.PI / 2, -Math.PI / 2 + Math.max(0.02, t) * Math.PI * 2); g.stroke();
    g.fillStyle = '#fff7e6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = (pct >= 99.5 ? 50 : 58) + 'px "Lilita One","Arial Black",sans-serif'; g.fillText(Math.round(pct) + '\u2009%', c, c + 3);
  }
  drawPhase(h) {
    const g = this.pc; g.clearRect(0, 0, 68, 68); const day = h > 6 && h < 19;
    g.fillStyle = day ? (h < 7.5 ? '#ff9fb0' : h > 17.5 ? '#ff9a4a' : '#ffd23f') : '#dfe8ff'; g.beginPath(); g.arc(34, 34, 17, 0, 7); g.fill();
    if (day) { g.strokeStyle = g.fillStyle; g.lineWidth = 4; g.lineCap = 'round'; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + this.t * 0.4; g.beginPath(); g.moveTo(34 + Math.cos(a) * 23, 34 + Math.sin(a) * 23); g.lineTo(34 + Math.cos(a) * 30, 34 + Math.sin(a) * 30); g.stroke(); } }
    else { g.fillStyle = '#0f2140'; g.beginPath(); g.arc(42, 28, 14, 0, 7); g.fill(); }
  }

  drawMini(st) {
    const g = this.mc, S = 352, c = S / 2, R = 80, k = c / R, yaw = st.yaw, W = B.maxX - B.minX;
    g.save(); g.clearRect(0, 0, S, S); g.beginPath(); g.arc(c, c, c, 0, 7); g.clip();
    g.fillStyle = '#0b1830'; g.fillRect(0, 0, S, S);
    g.translate(c, c); g.rotate(yaw); g.scale(k, k); g.translate(-st.capi.x, -st.capi.z);
    g.imageSmoothingEnabled = false; g.drawImage(this.map, B.minX, B.minZ, W, B.maxZ - B.minZ);
    g.restore();
    const P = (x, z) => { const dx = x - st.capi.x, dz = z - st.capi.z, cs = Math.cos(yaw), sn = Math.sin(yaw); return [(dx * cs - dz * sn) * k, (dx * sn + dz * cs) * k]; };
    const mark = (x, z, col, r, ring, sig) => {
      let [px, py] = P(x, z); const d = Math.hypot(px, py), lim = c - 16; const out = d > lim; if (out) { px *= lim / d; py *= lim / d; }
      g.beginPath(); g.arc(c + px, c + py, r, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 3; g.strokeStyle = '#0f2140'; g.stroke();
      if (sig) { g.fillStyle = '#fff'; g.font = '900 13px Nunito,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sig, c + px, c + py + 1); }
      if (ring) { g.beginPath(); g.arc(c + px, c + py, r + 6 + (this.t * 14 % 12), 0, 7); g.strokeStyle = col; g.globalAlpha = 1 - (this.t * 14 % 12) / 12; g.stroke(); g.globalAlpha = 1; }
    };
    for (const z of ZONES) if (!z.area) mark(z.x, z.z, z.color, 8, false);
    // paradas de ómnibus (si la flota ya anda) y chispas cercanas todavía sin juntar
    if (st.buses) for (const s of POS.stops) { const [px, py] = P(s[0], s[1]); if (Math.hypot(px, py) < c - 12) { g.fillStyle = '#35b3e8'; g.strokeStyle = '#0f2140'; g.lineWidth = 2; g.fillRect(c + px - 6, c + py - 6, 12, 12); g.strokeRect(c + px - 6, c + py - 6, 12, 12); } }
    for (const s of st.sparks || []) { if (Math.hypot(s.x - st.capi.x, s.z - st.capi.z) > 42) continue; const [px, py] = P(s.x, s.z); g.save(); g.translate(c + px, c + py); g.rotate(Math.PI / 4 + this.t * 2); g.fillStyle = '#ffe066'; g.strokeStyle = '#0f2140'; g.lineWidth = 2; g.fillRect(-6, -6, 12, 12); g.strokeRect(-6, -6, 12, 12); g.restore(); }
    for (const it of st.inter) { if (it.state === 'need' && !it.target) mark(it.x, it.z, '#ff4d4d', 8, false, '!'); }
    for (const it of st.inter) if (it.target) mark(it.x, it.z, '#ffd23f', 9, true);
    const fm = this.g.fiestas && this.g.fiestas.mark(); if (fm) mark(fm.x, fm.z, '#e6007e', 8, true);   // las llamadas, en el minimapa
    // Capi y norte
    g.save(); g.translate(c, c); g.rotate(Math.PI - st.heading + yaw); g.fillStyle = '#fff7e6'; g.strokeStyle = '#0f2140'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -17); g.lineTo(11, 12); g.lineTo(0, 5); g.lineTo(-11, 12); g.closePath(); g.stroke(); g.fill(); g.restore();
    const nx = c + Math.sin(yaw) * -(c - 23) * -1, ny = c - Math.cos(yaw) * (c - 23);
    g.fillStyle = '#0f2140'; g.beginPath(); g.arc(nx, ny, 20, 0, 7); g.fill(); g.fillStyle = '#ffc93c'; g.font = '33px "Lilita One","Arial Black",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', nx, ny + 1);
  }

  // ---- Panel de red (Tab) ----
  sandboxOut() { const G = this.g.grid; $('oWind').textContent = Math.round(G.windTarget * 100) + '\u00a0%'; $('oCloud').textContent = Math.round(G.cloudTarget * 100) + '\u00a0%'; $('oHour').textContent = fmtHour(G.hour); $('oDem').textContent = Math.round(G.demandMul * 100) + '\u00a0%'; $('oRate').textContent = ['pausa', '×1', '×2.5', '×7', '×20'][+$('sRate').value]; }
  openPanel(free) { $('panel').classList.remove('hidden'); $('sandbox').classList.toggle('hidden', !free); if (free) { const G = this.g.grid; $('sWind').value = Math.round(G.windTarget * 100); $('sCloud').value = Math.round(G.cloudTarget * 100); $('sHour').value = Math.round(G.hour * 4); this.sandboxOut(); } this.panelDom(); this.drawPanel(); }
  closePanel() { $('panel').classList.add('hidden'); }
  panelDom() {
    const G = this.g.grid, o = G.out;
    $('batMode').querySelectorAll('button').forEach(b => { b.classList.toggle('on', G.bat.connected && G.bat.mode === b.dataset.m); b.disabled = !G.bat.connected; });
    $('batInfo').textContent = !G.bat.connected ? 'El banco todavía no está conectado a la red. Se habilita en el Parque Solar.' : `Carga ${Math.round(G.bat.soc * 100)}\u00a0% (${Math.round(G.bat.soc * CAP.batE)} MWh). ` + (o.bat > 0.5 ? `Descargando ${Math.round(o.bat)} MW hacia la ciudad.` : o.bat < -0.5 ? `Cargando ${Math.round(-o.bat)} MW con excedentes.` : G.bat.mode === 'hold' ? 'En reserva: no entrega energía aunque falte.' : 'En espera.');
    const cnt = (arr) => arr.filter(u => u.on && !u.fault).length, bad = (arr) => arr.some(u => u.fault);
    const rows = [
      ['hidro', 'Central Hidroeléctrica', o.hydro, `${cnt(G.hydro.t)}/4 turbinas · salto ${Math.round(G.head() * 100)}\u00a0%`, bad(G.hydro.t) ? 'bad' : cnt(G.hydro.t) ? 'ok' : 'off'],
      ['eolica', 'Parque Eólico', o.wind, `${cnt(G.windP.t)}/5 molinos · viento ${Math.round(G.wind * 100)}\u00a0%`, bad(G.windP.t) || G.windP.txFault ? 'bad' : G.windP.tx ? 'ok' : 'off'],
      ['solar', 'Parque Solar', o.solar, `${cnt(G.solar.a)}/4 matrices · sol ${Math.round(G.sun() * (1 - 0.65 * G.cloud) * 100)}\u00a0%`, bad(G.solar.a) ? 'bad' : cnt(G.solar.a) ? 'ok' : 'off'],
      ['biomasa', 'Planta de Biomasa', o.bio, `caldera ${Math.round(G.bio.pressure * 100)}\u00a0%`, G.bio.fault ? 'bad' : G.bio.on ? 'ok' : 'off']
    ];
    const key = rows.map(r => Math.round(r[2]) + r[3] + r[4]).join('|'); if (key === this._pk) return; this._pk = key;
    const box = $('plantList'); box.textContent = '';
    for (const r of rows) {
      const div = document.createElement('div'); div.className = 'plant';
      const lab = { ok: 'en línea', bad: 'falla', off: 'fuera de servicio' }[r[4]];
      div.innerHTML = `<div>${r[1]}<span class="pill ${r[4]}">${lab}</span><em>${r[3]}</em></div><b>${Math.round(r[2])} MW</b>`;
      const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Ver'; b.onclick = () => this.g.inspect(r[0]); div.appendChild(b); box.appendChild(div);
    }
  }
  drawPanel() {
    const g = this.sc, W = 760, H = 510, G = this.g.grid, o = G.out, t = this.t;
    g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, W, H);
    g.strokeStyle = '#102a52'; g.lineWidth = 1; for (let x = 0; x < W; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    const city = { x: 380, y: 268 };
    const N = this.nodes = [
      // ubicados como en la maqueta: la represa al noroeste, el sol y las baterías al norte, el viento y la biomasa al este
      { zone: 'hidro', x: 128, y: 96, name: 'HIDRO', mw: o.hydro, cap: 144, col: '#4cc9f0' },
      { zone: 'eolica', x: 666, y: 212, name: 'EÓLICA', mw: o.wind, cap: 40, col: '#e8f1f2' },
      { zone: 'biomasa', x: 640, y: 376, name: 'BIOMASA', mw: o.bio, cap: 40, col: '#90be6d' },
      { zone: 'solar', x: 372, y: 88, name: 'SOLAR', mw: o.solar, cap: 48, col: '#ffb703' },
      { zone: 'solar', x: 556, y: 88, name: 'BATERÍAS', mw: o.bat, cap: 50, col: '#5ad1ff', bat: true },
      { zone: null, x: 178, y: 402, name: 'RESPALDO FÓSIL', mw: o.fossil, cap: 140, col: '#b08a7a' }
    ];
    if (G.h2.on) N.push({ zone: 'hidrogeno', x: 96, y: 250, name: 'HIDRÓGENO', mw: -o.h2, cap: 14, col: '#57e389', h2: true });
    for (const n of N) {
      const act = Math.abs(n.mw) > 0.5, lv = clamp(Math.abs(n.mw) / n.cap, 0, 1);
      g.strokeStyle = act ? n.col : '#27406b'; g.lineWidth = act ? 3 + lv * 5 : 3; g.setLineDash(act ? [10, 9] : []); g.lineDashOffset = (n.mw < 0 ? 1 : -1) * t * (20 + lv * 90);
      g.beginPath(); g.moveTo(n.x, n.y); g.lineTo(city.x, city.y); g.stroke(); g.setLineDash([]);
    }
    const node = (x, y, r, col, name, val, sub) => {
      g.fillStyle = '#0f2140'; g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
      g.fillStyle = col; g.font = '19px "Lilita One","Arial Black",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, x, r > 60 ? y + r + 17 : y - r - 14);
      g.fillStyle = '#fff7e6'; g.font = `900 ${r > 60 ? 27 : 21}px Nunito,sans-serif`; g.fillText(val, x, y - (sub ? 10 : 0));
      if (sub) { g.font = '800 17px Nunito,sans-serif'; g.fillStyle = '#c0cfe4'; g.fillText(sub, x, y + 14); }
    };
    for (const n of N) node(n.x, n.y, 53, n.col, n.name, (n.bat && !G.bat.connected) ? '—' : Math.round(n.h2 ? -n.mw : n.mw) + ' MW', n.bat ? (G.bat.connected ? Math.round(G.bat.soc * 100) + '\u00a0% carga' : 'sin red') : n.h2 ? Math.round(G.h2.kg) + ' kg' : Math.round(clamp(Math.abs(n.mw) / n.cap, 0, 1) * 100) + '\u00a0%');
    const ok = o.pct >= 100;
    node(city.x, city.y, 74, ok ? '#57e389' : '#ffc93c', 'CIUDAD · DEMANDA', Math.round(o.demand) + ' MW', G.freq.toFixed(1).replace('.', ',') + ' Hz · ' + Math.round(o.pct) + ' %');
    if (G.ev.on) { g.textAlign = 'center'; g.font = '800 17px Nunito,sans-serif'; g.fillStyle = '#c0cfe4'; g.fillText(`incluye autos eléctricos: ${Math.round(o.ev)} MW`, city.x, city.y + 112); }
    g.textAlign = 'left'; g.font = '800 17px Nunito,sans-serif'; g.fillStyle = '#c0cfe4';
    g.fillText('G total = hidro + eólica + solar + biomasa + baterías = ' + Math.round(o.ren + Math.max(0, o.bat)) + ' MW', 14, H - 15);
    g.textAlign = 'right'; g.fillStyle = ok ? '#57e389' : '#ff6b4a'; g.fillText(ok ? 'EQUILIBRIO ÓPTIMO' : 'DÉFICIT RENOVABLE: ' + Math.round(o.fossil + o.unmet) + ' MW', W - 14, H - 38);
  }
}
