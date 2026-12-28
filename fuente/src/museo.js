// Energimundo: el museo de energías renovables de Salto Grande, en la margen oriental de la represa.
// Armado a partir de fotos reales del lugar (de dron y desde el piso) y de la vista satelital: edificio largo con chapa
// roja y torre negra de puntos, marquesina, caja de vidrio con el isotipo, explanada y cancha de pedregullo, pórtico de
// caños blancos, letras pintadas, domo de lona, Cronomundo, la Luna, semáforo solar, escenario a pedal con membrana y
// gradas, el edificio de Relaciones Públicas de Salto Grande y el sendero con las seis estaciones de energía.
import { encender } from './luz.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { POS, MUSEO_OFF } from './terrain.js';
import { C, Batch, canvasTex } from './world.js';
import { flag } from './sectors.js';
import { argFlag } from './barrios.js';

const $ = id => document.getElementById(id);
const L = (who, text) => ({ who, text });
// La flora al azar no planta dentro del predio (los árboles del museo se plantan a mano)
export const CLEAR4 = [[POS.museo.x0, POS.museo.x1, POS.museo.z0, -68.4], [POS.museo.x0, -44, -68.4, POS.museo.z1], [-50, -2, -106, -97], [-48, -38, -68, -50]];   // y el pasto frente a las letras
// El predio se arma en sus coordenadas de siempre (locales) y main.js lo ubica junto a la represa con una vista desplazada
const [MX, MZ] = MUSEO_OFF, loc = r => ({ x0: r.x0 - MX, x1: r.x1 - MX, z0: r.z0 - MZ, z1: r.z1 - MZ }), lp = p => [p[0] - MX, p[1] - MZ];
const LP = { edificio: loc(POS.edificio), crono: lp(POS.crono), domo: lp(POS.domo), portal: lp(POS.portal), escenario: loc(POS.escenario) };

const MAROON = 0x7a2a27, RED = 0xd23a3f, DARK = 0x2a2a2e, BLACK = 0x1d1d22, ROOF = 0x47474c, CONC = 0xd0cbc2, GRAVEL = 0xb48f66,
  CORTEN = 0x8e4a2a, SILVER = 0xd5d8dd, WHITE = 0xf2f2f0, PATH = 0xd8cfc0, TRAIL = 0xcdbb93;
// Colores del isotipo de Energimundo
const LOGO = { purple: 0x6a2c91, magenta: 0xe6007e, teal: 0x1fb5ad, green: 0x8cc63f, yellow: 0xffc93c, orange: 0xf28c28, blue: 0x2f6fe4, red: 0xe5484d };

// ---------- Cartelería: un solo atlas y una sola malla para todos los carteles del predio ----------
const AW = 1024, AH = 1536;
const CELL = {
  logo: [0, 0, 1024, 224], word: [0, 224, 640, 96], pedal: [640, 224, 384, 96],
  totem: [0, 320, 256, 224], crono: [256, 320, 256, 224], domo: [512, 320, 256, 224], cafe: [768, 320, 256, 224],
  solar: [0, 544, 256, 240], eolica: [256, 544, 256, 240], hidro: [512, 544, 256, 240], bio: [768, 544, 256, 240],
  mareo: [0, 784, 256, 240], geo: [256, 784, 256, 240], iso: [512, 784, 256, 240], luna: [768, 784, 256, 240],
  deco: [0, 1024, 512, 256], portal: [512, 1024, 512, 112], rrpp: [512, 1136, 512, 80], wcM: [512, 1216, 64, 64], wcH: [576, 1216, 64, 64],
  semaf: [0, 1280, 384, 256], sgLogo: [384, 1280, 256, 256], pedalS: [640, 1280, 256, 240]
};
const STATIONS = [['solar', 'SOLAR', '#f2a71b'], ['eolica', 'EÓLICA', '#3aa6c9'], ['hidro', 'HIDRÁULICA', '#2f6fe4'], ['bio', 'BIOMASA', '#4f9a3f'], ['mareo', 'MAREOMOTRIZ', '#1fb5ad'], ['geo', 'GEOTÉRMICA', '#d2552b']];
function drawAtlas(g) {
  const li = $('logoLargo'), ii = $('logoIso'), ok = im => im && im.naturalWidth;
  const font = (px, w = 900) => `${w} ${px}px Nunito,"Arial Black",sans-serif`, disp = px => `${px}px "Lilita One","Arial Black",sans-serif`;
  const fit = (im, x, y, w, h) => { const k = Math.min(w / im.naturalWidth, h / im.naturalHeight); g.drawImage(im, x + (w - im.naturalWidth * k) / 2, y + (h - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k); };
  const txt = (s, x, y, px, col, f = disp) => { g.fillStyle = col; g.font = f(px); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  const rings = (cx, cy, r) => { const cols = ['#6a2c91', '#e6007e', '#1fb5ad', '#8cc63f', '#ffc93c']; cols.forEach((c, i) => { g.strokeStyle = c; g.lineWidth = r * 0.11; g.beginPath(); g.arc(cx, cy, r * (1 - i * 0.17), 0.3 + i * 0.9, 0.3 + i * 0.9 + 4.6); g.stroke(); }); g.fillStyle = '#f28c28'; g.beginPath(); g.arc(cx, cy, r * 0.2, 0, 7); g.fill(); g.fillStyle = '#2f6fe4'; g.beginPath(); g.arc(cx, cy, r * 0.08, 0, 7); g.fill(); };
  g.clearRect(0, 0, AW, AH);
  // logo largo sobre azul, con borde amarillo (pórtico, fachada y escenario)
  let [x, y, w, h] = CELL.logo; g.fillStyle = '#0f2140'; g.fillRect(x, y, w, h); g.strokeStyle = '#ffc93c'; g.lineWidth = 12; g.strokeRect(x + 6, y + 6, w - 12, h - 12);
  if (ok(li)) fit(li, x + 40, y + 24, w - 80, h - 48); else { rings(x + 120, y + h / 2, 80); txt('ENERGIMUNDO', x + 590, y + h / 2, 120, '#fff7e6'); }
  // palabra blanca sobre fondo transparente (para el vidrio)
  [x, y, w, h] = CELL.word; txt('ENERGIMUNDO', x + w / 2, y + h / 2 + 4, 82, '#ffffff');
  [x, y, w, h] = CELL.pedal; g.fillStyle = '#ffc420'; g.fillRect(x, y, w, h); txt('ESCENARIO A PEDAL', x + w / 2, y + h / 2 + 2, 40, '#2a1a00');
  // tótem negro con el isotipo
  [x, y, w, h] = CELL.totem; g.fillStyle = '#16161a'; g.fillRect(x, y, w, h); if (ok(ii)) fit(ii, x + 48, y + 12, 160, 150); else rings(x + 128, y + 88, 70); txt('ENERGIMUNDO', x + 128, y + 190, 34, '#ffffff');
  // cartel del Cronomundo (como el de verdad: fondo pizarra, ícono celeste)
  [x, y, w, h] = CELL.crono; g.fillStyle = '#2b2f36'; g.fillRect(x, y, w, h); g.strokeStyle = '#8fe3f0'; g.lineWidth = 5; g.strokeRect(x + 10, y + 10, w - 20, h - 20);
  g.strokeStyle = '#2ed3c6'; g.lineWidth = 5; g.beginPath(); g.arc(x + 128, y + 82, 50, 0, 7); g.stroke(); g.lineWidth = 3;
  for (const k of [0.35, 0.7, 1]) { g.beginPath(); g.ellipse(x + 128, y + 82, 50 * k, 50, 0.5, 0, 7); g.stroke(); }
  g.beginPath(); g.ellipse(x + 128, y + 82, 50, 16, 0.5, 0, 7); g.stroke(); txt('CRONOMUNDO', x + 128, y + 172, 36, '#ffffff');
  // domo
  [x, y, w, h] = CELL.domo; g.fillStyle = '#16161a'; g.fillRect(x, y, w, h); g.strokeStyle = '#d5d8dd'; g.lineWidth = 4;
  g.beginPath(); g.arc(x + 128, y + 130, 80, Math.PI, 0); g.lineTo(x + 48, y + 130); g.stroke();
  for (let i = 1; i < 6; i++) { const a = Math.PI + i * Math.PI / 6; g.beginPath(); g.moveTo(x + 128, y + 130); g.lineTo(x + 128 + Math.cos(a) * 80, y + 130 + Math.sin(a) * 80); g.stroke(); }
  g.beginPath(); g.arc(x + 128, y + 130, 46, Math.PI, 0); g.stroke(); txt('DOMO', x + 128, y + 180, 46, '#ffffff');
  // cafetería
  [x, y, w, h] = CELL.cafe; g.fillStyle = '#1fb5ad'; g.fillRect(x, y, w, h); g.fillStyle = '#fff7e6'; g.fillRect(x + 88, y + 52, 64, 70); g.fillRect(x + 82, y + 118, 92, 10);
  g.strokeStyle = '#fff7e6'; g.lineWidth = 9; g.beginPath(); g.arc(x + 158, y + 86, 18, -1.2, 1.2); g.stroke(); txt('CAFETERÍA', x + 128, y + 180, 40, '#fff7e6');
  // estaciones del sendero: seis energías renovables, cada una con su ícono
  for (const [k, name, col] of STATIONS) {
    [x, y, w, h] = CELL[k]; g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + h - 62, w, 62);
    const cx = x + 128, cy = y + 92; g.fillStyle = '#ffffff'; g.strokeStyle = '#ffffff'; g.lineCap = 'round'; g.lineJoin = 'round';
    if (k === 'solar') { g.beginPath(); g.arc(cx, cy, 34, 0, 7); g.fill(); g.lineWidth = 10; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; g.beginPath(); g.moveTo(cx + Math.cos(a) * 48, cy + Math.sin(a) * 48); g.lineTo(cx + Math.cos(a) * 66, cy + Math.sin(a) * 66); g.stroke(); } }
    if (k === 'eolica') { g.lineWidth = 9; g.beginPath(); g.moveTo(cx, cy - 6); g.lineTo(cx, cy + 74); g.stroke(); g.lineWidth = 14; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.094; g.beginPath(); g.moveTo(cx, cy - 6); g.lineTo(cx + Math.cos(a) * 62, cy - 6 + Math.sin(a) * 62); g.stroke(); } g.beginPath(); g.arc(cx, cy - 6, 10, 0, 7); g.fill(); }
    if (k === 'hidro') { g.beginPath(); g.moveTo(cx, cy - 70); g.quadraticCurveTo(cx + 62, cy + 6, cx, cy + 62); g.quadraticCurveTo(cx - 62, cy + 6, cx, cy - 70); g.fill(); }
    if (k === 'bio') { g.save(); g.translate(cx, cy); g.rotate(0.7); g.beginPath(); g.ellipse(0, 0, 36, 68, 0, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 64); g.lineTo(0, -56); g.stroke(); g.restore(); }
    if (k === 'mareo') { g.lineWidth = 11; for (const dy of [-26, 6, 38]) { g.beginPath(); for (let i = 0; i <= 20; i++) { const xx = cx - 70 + i * 7, yy = cy + dy + Math.sin(i * 0.62) * 12; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); } }
    if (k === 'geo') { g.beginPath(); g.moveTo(cx - 72, cy + 64); g.lineTo(cx - 20, cy - 26); g.lineTo(cx + 20, cy - 26); g.lineTo(cx + 72, cy + 64); g.closePath(); g.fill(); g.fillStyle = col; g.fillRect(cx - 14, cy - 26, 28, 30); g.lineWidth = 8; for (const dx of [-22, 0, 22]) { g.beginPath(); g.moveTo(cx + dx, cy - 38); g.bezierCurveTo(cx + dx - 12, cy - 52, cx + dx + 12, cy - 62, cx + dx, cy - 76); g.stroke(); } }
    txt(name, x + 128, y + h - 31, name.length > 10 ? 30 : 36, '#ffffff');
  }
  // isotipo con fondo transparente (calco grande sobre el vidrio de la entrada)
  [x, y, w, h] = CELL.iso; if (ok(ii)) fit(ii, x + 8, y + 4, w - 16, h - 8); else rings(x + 128, y + 120, 110);
  // carteles del parque: fondo pizarra, borde celeste e ícono en un círculo (como el del Cronomundo)
  const board = (cell, title, icon) => { [x, y, w, h] = CELL[cell]; g.fillStyle = '#2b2f36'; g.fillRect(x, y, w, h); g.strokeStyle = '#8fe3f0'; g.lineWidth = 5; g.strokeRect(x + 10, y + 10, w - 20, h - 20); g.strokeStyle = '#2ed3c6'; g.lineWidth = 5; g.beginPath(); g.arc(x + w / 2, y + 80, 50, 0, 7); g.stroke(); icon(x + w / 2, y + 80); txt(title, x + w / 2, y + 176, title.length > 10 ? 26 : 34, '#ffffff'); };
  board('luna', 'LA LUNA', (cx, cy) => { g.fillStyle = '#e8e2c8'; g.beginPath(); g.arc(cx, cy, 34, 0, 7); g.fill(); g.fillStyle = '#2b2f36'; g.beginPath(); g.arc(cx + 14, cy - 6, 30, 0, 7); g.fill(); });
  board('pedalS', 'ESCENARIO A PEDAL', (cx, cy) => { g.strokeStyle = '#2ed3c6'; g.lineWidth = 5; for (const dx of [-20, 20]) { g.beginPath(); g.arc(cx + dx, cy + 10, 15, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(cx - 20, cy + 10); g.lineTo(cx - 4, cy - 14); g.lineTo(cx + 20, cy + 10); g.moveTo(cx - 4, cy - 14); g.lineTo(cx + 8, cy - 14); g.stroke(); });
  // la caja de vidrio: arcos de colores del isotipo sobre blanco lechoso
  [x, y, w, h] = CELL.deco; g.fillStyle = 'rgba(240,244,246,.92)'; g.fillRect(x, y, w, h);
  // anillos concéntricos cortados, como el isotipo agrandado sobre el vidrio
  const ring2 = (cx, cy, list) => list.forEach(([col, r, a0, a1, lw]) => { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.arc(x + cx, y + cy, r, a0, a1); g.stroke(); });
  ring2(330, 140, [['#e5484d', 46, 0, 7, 28], ['#1fb5ad', 82, 3.6, 5.9, 18], ['#e6007e', 82, 0.5, 2.2, 18], ['#6a2c91', 116, 4.3, 5.6, 16], ['#8cc63f', 116, 0.9, 1.9, 16], ['#e6007e', 150, 2.6, 3.6, 14], ['#1fb5ad', 150, -0.6, 0.35, 14]]);
  ring2(90, 120, [['#e6007e', 110, 1.7, 4.4, 26], ['#6a2c91', 78, 3.9, 5.4, 18], ['#1fb5ad', 78, 1.2, 2.4, 18]]);
  for (const [col, ax, ay, r] of [['#1fb5ad', 330, 140, 13], ['#6a2c91', 222, 188, 13], ['#8cc63f', 468, 92, 11], ['#e6007e', 420, 226, 10], ['#ffc93c', 150, 40, 9]]) { g.fillStyle = col; g.beginPath(); g.arc(x + ax, y + ay, r, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(30,34,40,.75)'; g.fillRect(x, y, w, 8); g.fillRect(x, y + h - 8, w, 8);
  // malla del pórtico con las letras negras
  [x, y, w, h] = CELL.portal; g.fillStyle = 'rgba(235,238,240,.5)'; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(150,155,160,.6)'; g.lineWidth = 1;
  for (let k = 0; k < w; k += 8) { g.beginPath(); g.moveTo(x + k, y); g.lineTo(x + k, y + h); g.stroke(); }
  g.fillStyle = '#16161a'; g.font = font(60); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ENERGIMUNDO', x + w / 2, y + h / 2 + 4);
  // cartel de Relaciones Públicas
  [x, y, w, h] = CELL.rrpp; g.fillStyle = '#e9e6df'; g.fillRect(x, y, w, h); g.fillStyle = '#1b3f6b'; g.font = font(34); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SALTO GRANDE', x + w / 2, y + 28); g.font = font(24, 700); g.fillText('Relaciones Públicas', x + w / 2, y + 60);
  // íconos de los baños
  for (const [cell, man] of [['wcM', 0], ['wcH', 1]]) { [x, y, w, h] = CELL[cell]; g.fillStyle = '#2b2f36'; g.beginPath(); g.arc(x + 32, y + 32, 31, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + 32, y + 16, 6, 0, 7); g.fill(); if (man) g.fillRect(x + 25, y + 24, 14, 28); else { g.beginPath(); g.moveTo(x + 32, y + 23); g.lineTo(x + 43, y + 46); g.lineTo(x + 21, y + 46); g.fill(); g.fillRect(x + 27, y + 46, 4, 9); g.fillRect(x + 33, y + 46, 4, 9); } }
  // semáforo solar: abanico verde, amarillo y rojo con las líneas de las horas
  [x, y, w, h] = CELL.semaf; g.fillStyle = '#ffffff'; g.fillRect(x, y, w, h); g.fillStyle = '#16161a'; g.font = font(30); g.textAlign = 'center'; g.fillText('SEMÁFORO SOLAR', x + w / 2, y + 26);
  const fx = x + w / 2, fy = y + 70; g.save(); g.beginPath(); g.rect(x + 6, y + 60, w - 12, h - 66); g.clip();
  for (const [col, a] of [['#5fc75a', 1.45], ['#f2e23a', 0.55], ['#e5484d', 0.36]]) { g.fillStyle = col; g.beginPath(); g.moveTo(fx, fy); g.arc(fx, fy, 300, PI / 2 - a, PI / 2 + a); g.fill(); }
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1.5; for (let k = -14; k <= 14; k++) { const a = PI / 2 + k * 0.1; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + Math.cos(a) * 300, fy + Math.sin(a) * 300); g.stroke(); }
  g.restore(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(fx, fy, 28, 0, PI); g.fill();
  // frente del semáforo: Energimundo y Salto Grande
  [x, y, w, h] = CELL.sgLogo; g.fillStyle = '#f4f5f6'; g.fillRect(x, y, w, h); if (ok(ii)) fit(ii, x + 20, y + 20, 70, 70); else rings(x + 55, y + 55, 34);
  g.fillStyle = '#16161a'; g.font = font(26); g.textAlign = 'left'; g.fillText('ENERGIMUNDO', x + 96, y + 58);
  g.strokeStyle = '#d23a3f'; g.lineWidth = 4; g.beginPath(); g.arc(x + 128, y + 200, 50, PI * 1.15, PI * 1.85); g.stroke();
  g.strokeStyle = '#2f6fe4'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + 86, y + 168 + k * 8); g.quadraticCurveTo(x + 128, y + 150 + k * 8, x + 170, y + 168 + k * 8); g.stroke(); }
  g.fillStyle = '#2a2a2e'; g.font = font(28, 700); g.textAlign = 'center'; g.fillText('SALTO GRANDE', x + w / 2, y + 220);
}

// ---------- Letras gigantes: cada letra es un trazo grueso (tramos + uniones redondeadas) ----------
const PI = Math.PI;
const arc = (cx, cy, rx, ry, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const GLYPH = {
  E: [0.62, [[[0.56, 0.9], [0.1, 0.9], [0.1, 0.1], [0.56, 0.1]], [[0.1, 0.5], [0.48, 0.5]]]],
  N: [0.7, [[[0.1, 0.1], [0.1, 0.9], [0.6, 0.1], [0.6, 0.9]]]],
  R: [0.68, [[[0.1, 0.1], [0.1, 0.9], [0.36, 0.9], ...arc(0.36, 0.7, 0.22, 0.2, PI / 2, -PI / 2), [0.1, 0.5]], [[0.36, 0.5], [0.6, 0.1]]]],
  G: [0.76, [[...arc(0.38, 0.5, 0.28, 0.4, 0.62, 2 * PI, 18), [0.43, 0.5]]]],
  I: [0.2, [[[0.1, 0.1], [0.1, 0.9]]]],
  M: [0.86, [[[0.1, 0.1], [0.1, 0.9], [0.43, 0.36], [0.76, 0.9], [0.76, 0.1]]]],
  U: [0.7, [[[0.1, 0.9], [0.1, 0.4], ...arc(0.35, 0.4, 0.25, 0.3, PI, 2 * PI), [0.6, 0.9]]]],
  D: [0.72, [[[0.32, 0.1], [0.1, 0.1], [0.1, 0.9], [0.32, 0.9], ...arc(0.32, 0.5, 0.3, 0.4, PI / 2, -PI / 2)]]],
  O: [0.78, [arc(0.39, 0.5, 0.29, 0.4, 0, 2 * PI, 22)]]
};
const JOINT = new THREE.CylinderGeometry(1, 1, 1, 10);
function stroke(b, pts, X, Y, z, S, t, d, color) {
  const col = i => Array.isArray(color) ? color[(i >> 1) % color.length] : color;
  for (let i = 0; i < pts.length; i++) {
    const [u, v] = pts[i], x = X + u * S, y = Y + v * S;
    if (i) { const [u0, v0] = pts[i - 1], x0 = X + u0 * S, y0 = Y + v0 * S, len = Math.hypot(x - x0, y - y0); if (len > 1e-4) b.box((x + x0) / 2, (y + y0) / 2, z, len, t, d, col(i), 0, 0, Math.atan2(y - y0, x - x0)); }
    b.add(JOINT, col(i), x, y, z, t / 2, d, t / 2, PI / 2, 0, 0, 0.02);
  }
}
// Las letras gigantes del parque están pintadas a mano, cada una con sus colores y figuritas: acá, dos tonos por letra
const LETTER_PAINT = [[0xf4f4f0, 0x2a2a2e], [0x2f6fe4, 0xffc93c], [0x2f6fe4, 0x6a2c91], [0xd8453c, 0xffc93c], [0x2f8fe4, 0xffd23f], [0xf4f4f0, 0xd8453c], [0xe07aa0, 0x7a2a3a], [0xffc93c, 0xd8453c], [0xffc93c, 0x1f9a6a], [0x2f6fe4, 0x7a2a3a], [0xf4f4f0, 0x2a2a2e]];
function word(b, text, cx, y, z, S, color) {
  const gap = 0.14, wd = [...text].reduce((s, c) => s + GLYPH[c][0], 0) + gap * (text.length - 1);
  let x = cx - wd * S / 2;
  [...text].forEach((c, i) => { const [gw, lines] = GLYPH[c], cc = color === LETTER_PAINT ? LETTER_PAINT[i % LETTER_PAINT.length] : color; for (const p of lines) stroke(b, p, x, y, z, S, 0.2 * S, 0.34, cc); x += (gw + gap) * S; });
  return wd * S;
}

// Bicicleta fija con generador, mirando hacia +x
function bike(b, x, y, z) {
  const fr = LOGO.magenta, dk = 0x26262b, seg = (a, c, r = 0.035) => { const len = Math.hypot(c[0] - a[0], c[1] - a[1]); b.box(x + (a[0] + c[0]) / 2, y + (a[1] + c[1]) / 2, z, len, r * 2, r * 2, fr, 0, 0, Math.atan2(c[1] - a[1], c[0] - a[0])); };
  b.boxB(x, y, z, 1.7, 0.06, 0.56, DARK);
  const wheel = new THREE.TorusGeometry(0.34, 0.04, 5, 16);
  for (const dx of [-0.55, 0.55]) b.add(wheel, dk, x + dx, y + 0.4, z, 1, 1, 1, 0, 0, 0, 0);
  seg([-0.55, 0.4], [0, 0.46]); seg([0, 0.46], [0.55, 0.4]); seg([0, 0.46], [-0.2, 0.98]); seg([-0.2, 0.98], [0.4, 0.98]); seg([0.4, 0.98], [0.55, 0.4]); seg([0.4, 0.98], [0.45, 1.2]);
  b.boxB(x - 0.24, y + 0.98, z, 0.3, 0.07, 0.16, dk); b.box(x + 0.45, y + 1.2, z, 0.05, 0.05, 0.52, dk);
  b.box(x, y + 0.46, z, 0.06, 0.44, 0.05, LOGO.yellow, 0, 0, 0.8);
  b.boxB(x - 0.88, y + 0.06, z, 0.26, 0.26, 0.26, 0x2a4374); b.box(x - 0.88, y + 0.36, z, 0.05, 0.05, 0.05, 0x57e389);
}

// Caño entre dos puntos (mástiles, tensores, el pórtico de caños blancos)
const _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), UPV = new THREE.Vector3(0, 1, 0), ROD = new THREE.CylinderGeometry(1, 1, 1, 7);
function rodB(bb, ax, ay, az, bx, by, bz, r, col) {
  _d.set(bx - ax, by - ay, bz - az); const L = _d.length(); _q.setFromUnitVectors(UPV, _d.normalize()); _e.setFromQuaternion(_q);
  bb.add(ROD, col, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, r, L, r, _e.x, _e.y, _e.z, 0.01);
}
// Marco local: una pieza se dibuja en sus coordenadas de siempre y queda girada (th), achicada en planta (k) y ubicada
// en (ox, oz) del predio. Así cada cosa conserva su forma y se acomoda donde está en la foto satelital.
function frame(w, glow, led, quads, lines, quad, o, outerB, bollardW, lightsB) {
  const { ox, oz, th, k = 1 } = o, c = Math.cos(th), s = Math.sin(th), P = (x, z) => [ox + k * (x * c + z * s), oz + k * (-x * s + z * c)];
  const qY = new THREE.Quaternion().setFromAxisAngle(UPV, th), q = new THREE.Quaternion(), e = new THREE.Euler();
  const wrap = base => { const ob = Object.create(base); ob.add = function (geo, color, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, j = 0.03) { const [X, Z] = P(x, z); e.set(rx, ry, rz); q.setFromEuler(e).premultiply(qY); e.setFromQuaternion(q); base.add(geo, color, X, y, Z, sx * k, sy, sz * k, e.x, e.y, e.z, j); return ob; }; return ob; };
  const rect = (x0, x1, z0, z1) => { const A = P(x0, z0), B = P(x1, z1), C2 = P(x0, z1), D2 = P(x1, z0), xs = [A[0], B[0], C2[0], D2[0]], zs = [A[1], B[1], C2[1], D2[1]]; return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; };
  const grp = new THREE.Group(); grp.position.set(ox, 0, oz); grp.rotation.y = th; grp.scale.set(k, 1, k); w.scene.add(grp);
  const over = {
    batch: wrap(w.batch), glassBatch: wrap(w.glassBatch), glow: wrap(glow), led: wrap(led), lights: wrap(lightsB), scene: grp,
    terrainAt: (x, z) => w.terrainAt(...P(x, z)), groundAt: (x, z, y) => w.groundAt(...P(x, z), y),
    addSolid: (x0, x1, z0, z1, top, walk) => w.addSolid(...rect(x0, x1, z0, z1), top, walk),
    addPlatform: (x0, x1, z0, z1, top) => w.addPlatform(...rect(x0, x1, z0, z1), top),
    addOcc: (x0, x1, z0, z1, y1) => w.addOcc(...rect(x0, x1, z0, z1), y1),
    addCircle: (x, z, r) => w.addCircle(...P(x, z), r * k),
    addInter: (id, x, z, o2) => w.addInter(id, ...P(x, z), o2),
    quad: (cell, x, y, z, qw, qh, ry) => { const [X, Z] = P(x, z); quad(cell, X, y, Z, qw * k, qh, ry + th); },
    line: (ax, ay, az, bx, by, bz) => { const [A0, A1] = P(ax, az), [B0, B1] = P(bx, bz); lines.push(A0, ay, A1, B0, by, B1); },
    rod: (ax, ay, az, bx, by, bz, r, col) => { const [A0, A1] = P(ax, az), [B0, B1] = P(bx, bz); rodB(outerB, A0, ay, A1, B0, by, B1, r, col); },
    bollard: (x, z) => bollardW(...P(x, z)),
    plant: (type, x, z, s2 = 1) => { const [X, Z] = P(x, z); w.trees.push({ type, x: X, z: Z, s: s2, y: w.groundAt(X, Z) }); w.addCircle(X, Z, type === 'bush' ? 0 : 0.4); }
  };
  over.ctx = { w: null, b: over.batch, gb: over.glassBatch, glow: over.glow, led: over.led, lights: over.lights, quad: over.quad, line: over.line, plant: over.plant, gy: over.terrainAt, rod: over.rod, bollard: over.bollard };
  const px = new Proxy(w, { get: (t, kk) => (kk in over ? over[kk] : t[kk]), set: (t, kk, v) => { t[kk] = v; return true; } });
  over.ctx.w = px; return px;
}
// Dónde va cada pieza (coordenadas del predio, medidas sobre la foto satelital; el norte del juego es el lado de la represa)
// Orientación: el Acceso CTM es el camino del sur del predio, el camino vecinal el del este y la represa queda al norte.
const BLD = { ox: 104.5, oz: -83, th: Math.PI, k: 1 };
const DOMO_F = { ox: 79, oz: -91.5, th: Math.PI / 2 }, STAGE_F = { ox: 57.4, oz: -88.5, th: Math.PI / 2 }, RRPP_F = { ox: 163.75, oz: -44.25, th: Math.PI / 2, k: 1.25 };
const LETRAS_F = { ox: 72.8, oz: -72.4, th: 0 }, PORTAL_F = { ox: 59.0, oz: -55.4, th: 0 };

export function buildMuseo(w) {
  const b = w.batch, gb = w.glassBatch, R = w.rand, M = w.mats, gy = (x, z) => w.terrainAt(x, z);
  const glow = new Batch(), led = new Batch(), lights = new Batch(), quads = [], lines = [];
  M.museoWin = encender(new THREE.MeshStandardMaterial({ color: 0x34495e, emissive: 0xfff0c8, emissiveIntensity: 0, roughness: 0.4 }));
  M.museoLed = new THREE.MeshBasicMaterial({ vertexColors: true });
  M.museoStage = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x555555 });
  const quad = (cell, x, y, z, qw, qh, ry) => {
    const g = new THREE.PlaneGeometry(qw, qh), uv = g.attributes.uv, [cx, cy, cw, ch] = CELL[cell];
    for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, (cx + u * cw) / AW, 1 - (cy + (1 - v) * ch) / AH); }
    g.rotateY(ry); g.translate(x, y, z); quads.push(g);
  };
  const plant = (type, x, z, s = 1) => { w.trees.push({ type, x, z, s, y: w.groundAt(x, z) }); w.addCircle(x, z, type === 'bush' ? 0 : 0.4); };
  // caño entre dos puntos (mástiles, tensores, el pórtico de caños blancos)
  const rod = (ax, ay, az, bx, by, bz, r, col) => rodB(b, ax, ay, az, bx, by, bz, r, col);
  const line = (ax, ay, az, bx, by, bz) => lines.push(ax, ay, az, bx, by, bz);
  const bollard = (x, z) => { const y = gy(x, z); b.cyl(x, y, z, 0.09, 0.1, 0.5, 0xd9d6cf, 8); led.box(x, y + 0.42, z, 0.12, 0.05, 0.12, 0xfff3d6); w.addCircle(x, z, 0.12); };

  const inF = o => frame(w, glow, led, quads, lines, quad, o, b, bollard, lights).ctx;
  // ---------- Edificio de Energimundo, según la foto satelital y las fotos de la fachada ----------
  // Se arma en su marco: la fachada de entrada mira a +z y el largo va sobre x, desde la torre (x = 0) hasta el bloque
  // bajo del otro extremo. Girado 180°, la entrada queda al norte, hacia la explanada de pedregullo, y la torre al este,
  // del lado del camino vecinal. De este a oeste: torre negra, marquesina con los mástiles, caja de vidrio, pared roja,
  // galería gris con su talud y el bloque bajo negro. Medidas del satélite (unos 44 × 10 m más los agregados) a la mitad.
  { const { w, b, gb, glow, led, quad, line, plant, gy, rod } = inF(BLD);
    const y = gy(11, -2.7), yb = y + 0.2, H = 3.4, L0 = 2.8, L1 = 22, D = 5.4, cx = (L0 + L1) / 2;
    const reds = [0xb42a30, 0x9a2127, 0xc6363b, 0xa8262c], RED_L = 0xe0676b, GROOVE = 0x7a1a1f;
    // chapa roja: paneles de varios tonos (es policarbonato), ondas horizontales claras y la franja de arriba más clara
    const clad = (x0, x1, z, ylo, yhi, out = 1) => {
      const n = Math.max(1, Math.round((x1 - x0) / 1.4)), pw = (x1 - x0) / n, rows = 3, rh = (yhi - ylo) / rows;
      for (let i = 0; i < n; i++) for (let r = 0; r < rows; r++) b.box(x0 + (i + 0.5) * pw, ylo + (r + 0.5) * rh, z + out * 0.04, pw, rh, 0.08, reds[(i * 3 + r * 5 + (i >> 1)) % 4]);
      for (let v = ylo + 0.17; v < yhi - 0.05; v += 0.17) b.box((x0 + x1) / 2, v, z + out * 0.09, x1 - x0, 0.03, 0.025, (Math.round(v * 6) % 2) ? GROOVE : 0xe8a0a3);
      b.box((x0 + x1) / 2, yhi - 0.13, z + out * 0.1, x1 - x0, 0.24, 0.03, RED_L);
    };
    b.boxB(cx, y - 0.35, -D / 2, L1 - L0 + 0.3, 0.55, D + 0.3, CONC);
    b.boxB(cx, yb, -D / 2, L1 - L0, H, D, 0x2a2a2e);
    clad(L0, 15.4, 0, yb, yb + H);                                         // fachada de entrada: roja entera
    clad(15.4, 19.6, -0.02, yb + 2.15, yb + H);                            // sobre la galería, solo la franja roja
    b.box(17.5, yb + 1.05, -0.05, 4.2, 2.1, 0.08, 0x1d1d22);
    // bloque bajo del extremo oeste: chapa negra abajo y la franja roja retirada arriba
    b.boxB(20.8, yb, -D / 2, 2.4, 2.3, D + 0.04, 0x17171b); for (let v = yb + 0.15; v < yb + 2.3; v += 0.17) { b.box(20.8, v, 0.03, 2.4, 0.03, 0.02, 0x2a2a30); b.box(L1 + 0.03, v, -D / 2, 0.02, 0.03, D, 0x2a2a30); }
    clad(19.6, L1, -0.35, yb + 2.3, yb + H);
    for (const wx of [20.2, 21.4]) { gb.box(wx, yb + 1.3, 0.05, 0.5, 0.6, 0.03, 0xffffff); glow.box(wx, yb + 1.3, 0.0, 0.45, 0.55, 0.02, 0xffffff); }
    // fachada de atrás (al camino): zócalo negro con ventanitas y la chapa roja arriba; el otro extremo, rojo
    b.box(cx, yb + 1.1, -D - 0.05, L1 - L0, 2.2, 0.1, 0x17171b);
    for (let x = L0 + 1.4; x < L1 - 1; x += 2.6) { gb.box(x, yb + 1.3, -D - 0.11, 0.9, 0.55, 0.03, 0xffffff); glow.box(x, yb + 1.3, -D - 0.06, 0.85, 0.5, 0.02, 0xffffff); }
    clad(L0, L1, -D, yb + 2.2, yb + H, -1);
    // techo plateado con lucernarios y equipos
    b.boxB(cx, yb + H, -D / 2, L1 - L0 + 0.3, 0.12, D + 0.3, 0xc6cacd);
    for (let x = L0 + 0.2; x < L1; x += 0.42) b.box(x, yb + H + 0.15, -D / 2, 0.05, 0.05, D + 0.2, 0xaab0b5);
    for (const lx of [6.4, 10.2, 14.0, 17.8]) { gb.box(lx, yb + H + 0.32, -1.3, 2.0, 0.34, 1.3, 0xffffff); b.box(lx, yb + H + 0.5, -1.3, 2.1, 0.04, 1.4, 0xdfe5ea); }
    b.boxB(12.5, yb + H + 0.12, -4.2, 1.6, 0.6, 1.0, 0xa9aeb5); b.boxB(16.4, yb + H + 0.12, -4.2, 1.2, 0.5, 0.9, 0xa9aeb5);
    w.addSolid(L0, L1, -D, 0, yb + H + 0.2); w.addOcc(L0, L1, -D, 0, yb + H + 0.2);
    // galería: pórtico gris con columnas cuadradas, vidrio oscuro detrás, muro de contención y talud de pasto delante
    const gx0 = 15.4, gx1 = 19.6, gd = 1.4;
    b.box((gx0 + gx1) / 2, yb + 2.05, gd, gx1 - gx0 + 0.2, 0.24, 0.3, 0x4a4d53); b.boxB((gx0 + gx1) / 2, yb + 2.17, gd / 2, gx1 - gx0 + 0.2, 0.08, gd + 0.3, 0x4a4d53);
    for (let x = gx0 + 0.1; x <= gx1 + 0.01; x += (gx1 - gx0 - 0.2) / 4) { b.boxB(x, yb, gd, 0.2, 2.05, 0.22, 0x4a4d53); w.addCircle(x, gd, 0.16); }
    gb.box((gx0 + gx1) / 2, yb + 1.05, 0.06, gx1 - gx0, 2.0, 0.04, 0xffffff); glow.box((gx0 + gx1) / 2, yb + 1.05, -0.02, gx1 - gx0 - 0.2, 1.9, 0.03, 0xffffff);
    b.boxB((gx0 + gx1) / 2 + 0.6, y, gd + 0.75, gx1 - gx0 + 2.6, 0.5, 0.2, 0x6b6e73);
    b.add(new THREE.BoxGeometry(1, 1, 1), 0x6f9a47, (gx0 + gx1) / 2 + 0.6, y + 0.18, gd + 1.6, gx1 - gx0 + 2.6, 0.32, 1.5, -0.25, 0, 0, 0.02);
    w.addSolid(gx0 - 0.4, L1 + 0.6, gd + 0.65, gd + 0.85, y + 0.5);
    // ---------- Torre negra: paneles con puntos blancos; en su cara del extremo, la otra entrada con ENERGIMUNDO ----------
    { const t0 = 0, t1 = L0, tz0 = -D - 0.3, tz1 = 0.7, TH = 5.6, tcz = (tz0 + tz1) / 2;
      b.boxB((t0 + t1) / 2, yb, tcz, t1 - t0, TH, tz1 - tz0, 0x16161a); b.boxB((t0 + t1) / 2, yb + TH, tcz, t1 - t0 + 0.06, 0.08, tz1 - tz0 + 0.06, 0x2b2b30);
      for (let v = yb + 0.7; v < yb + TH; v += 0.7) { b.box(t0 - 0.02, v, tcz, 0.03, 0.03, tz1 - tz0, 0x33333a); b.box((t0 + t1) / 2, v, tz1 + 0.02, t1 - t0, 0.03, 0.03, 0x33333a); }
      for (let u = tz0 + 1.15; u < tz1; u += 1.15) b.box(t0 - 0.02, yb + TH / 2, u, 0.03, TH, 0.03, 0x33333a);
      for (let u = t0 + 0.93; u < t1; u += 0.93) b.box(u, yb + TH / 2, tz1 + 0.02, 0.03, TH, 0.03, 0x33333a);
      let k = 0;   // un punto blanco por panel, corrido para que no se vea en grilla
      for (let v = yb + 0.35; v < yb + TH - 0.2; v += 0.35) for (let u = tz0 + 0.3; u < tz1 - 0.2; u += 0.575) { k++; if (k % 2 || (v < yb + 3.3 && Math.abs(u - tcz) < 1.7)) continue; led.box(t0 - 0.03, v, u + ((k * 7) % 5) * 0.07, 0.03, 0.07, 0.07, 0xf4f4f4); }
      for (let v = yb + 0.35; v < yb + TH - 0.2; v += 0.35) for (let u = t0 + 0.25; u < t1 - 0.1; u += 0.465) { k++; if (k % 2) continue; led.box(u + ((k * 3) % 4) * 0.05, v, tz1 + 0.03, 0.07, 0.07, 0.03, 0xf4f4f4); }
      // entrada del extremo: hueco oscuro, banda negra con ENERGIMUNDO en blanco, isotipo arriba y vidrios de colores
      b.box(t0 - 0.05, yb + 1.4, tcz, 0.12, 2.8, 3.0, 0x0e0e11); b.box(t0 - 0.16, yb + 3.05, tcz, 0.22, 0.65, 3.2, 0x121216);
      quad('word', t0 - 0.28, yb + 3.05, tcz, 2.7, 0.42, -PI / 2); quad('iso', t0 - 0.06, yb + 3.95, tcz - 0.4, 0.62, 0.58, -PI / 2);
      const vid = [0xd8453c, 0x2f6fe4, 0xffc93c, 0xd8453c, 0x1fb5ad, 0xe6007e];
      for (let i = 0; i < 6; i++) { b.box(t0 - 0.08, yb + 1.15, tcz - 1.25 + i * 0.5, 0.03, 2.2, 0.44, vid[i]); b.box(t0 - 0.1, yb + 1.15, tcz - 1.5 + i * 0.5, 0.04, 2.3, 0.05, 0x0b0b0e); }
      glow.box(t0 + 0.05, yb + 1.15, tcz, 0.04, 2.1, 2.8, 0xffffff);
      w.addSolid(t0, t1, tz0, tz1, yb + TH); w.addOcc(t0, t1, tz0, tz1, yb + TH);
    }
    clad(L0, 3.6, 0, yb, yb + H);
    // ---------- Entrada principal: puertas de vidrio, marquesina curva sobre columnas en V y dos mástiles con tensores ----------
    { const ex0 = 3.9, ex1 = 7.5, my = yb + 2.95, mz1 = 3.4;
      b.boxB((ex0 + ex1) / 2, yb, 0.3, ex1 - ex0, 2.55, 0.6, 0x1b1b20);
      gb.box((ex0 + ex1) / 2, yb + 1.15, 0.62, ex1 - ex0 - 0.3, 2.2, 0.04, 0xffffff); glow.box((ex0 + ex1) / 2, yb + 1.15, 0.55, ex1 - ex0 - 0.4, 2.1, 0.03, 0xffffff);
      for (let x = ex0 + 0.15; x <= ex1 - 0.1; x += 0.66) b.box(x, yb + 1.15, 0.64, 0.06, 2.3, 0.06, 0x101014);
      b.box((ex0 + ex1) / 2, yb + 0.95, 0.66, ex1 - ex0 - 0.2, 0.05, 0.05, 0xcfd3d8);
      for (let i = 0; i < 4; i++) { const zz = 0.1 + (i + 0.5) * (mz1 - 0.1) / 4, yy = my + Math.sin((i + 0.5) / 4 * PI) * 0.22 - i * 0.07; b.box((ex0 + ex1) / 2, yy, zz, ex1 - ex0 + 1.2, 0.07, (mz1 - 0.1) / 4 + 0.05, 0xece6d6, 0, 0.06 - i * 0.04); }
      for (let x = ex0 - 0.5; x <= ex1 + 0.6; x += 0.5) b.box(x, my - 0.06, (0.1 + mz1) / 2, 0.05, 0.08, mz1 - 0.1, 0xcfc8b6);
      for (const bx of [ex0 + 0.3, ex1 - 0.3]) { rod(bx - 0.45, y, mz1 - 0.5, bx, my - 0.05, mz1 - 0.2, 0.08, WHITE); rod(bx + 0.45, y, mz1 - 0.5, bx, my - 0.05, mz1 - 0.2, 0.08, WHITE); w.addCircle(bx, mz1 - 0.5, 0.55); }
      for (const mx of [ex0 - 0.2, ex1 + 0.3]) {
        rod(mx, yb + H, -0.5, mx + 0.2, yb + H + 5.0, -0.9, 0.09, WHITE);
        for (let j = 0; j < 5; j++) line(mx + 0.18, yb + H + 4.8 - j * 0.3, -0.85, mx + (mx < 5 ? -0.3 + j * 0.7 : 0.3 - j * 0.7), my + 0.15, 0.6 + j * 0.6);
      }
      w.addSolid(ex0, ex1, 0, 0.6, yb + 2.55);
      w.addInter('museo:entrada', (ex0 + ex1) / 2, 2.2, { console: false, y, h: 4.4 });
      // araucaria en su cantero de pasto con cordón curvo, entre la torre y la marquesina
      b.boxB(1.8, y, 2.3, 3.2, 0.08, 3.0, 0x6f9a47); b.add(new THREE.CylinderGeometry(1, 1, 1, 20, 1, true, 0, PI), CONC, 1.8, y + 0.07, 2.3, 1.65, 0.14, 1.55, 0, -PI / 2, 0, 0);
      plant('arauca', 1.8, 2.6, 1.15);
    }
    // ---------- Caja de vidrio con los anillos del isotipo, sobre un deck de madera, y los tres mástiles ----------
    { const px0 = 8.1, px1 = 11.9, pd = 2.5, ph = 2.75, pcx = (px0 + px1) / 2;
      b.boxB(pcx, y, 1.55, px1 - px0 + 1.0, 0.22, 3.1, C.wood); w.addPlatform(px0 - 0.5, px1 + 0.5, 0, 3.1, y + 0.22);
      for (let x = px0 - 0.4; x < px1 + 0.5; x += 0.3) b.box(x, y + 0.225, 1.55, 0.02, 0.01, 3.0, 0x7a5a3c);
      const fy = y + 0.22;
      for (const sx of [px0, px1]) for (const sz of [0.05, pd]) b.boxB(sx, fy, sz, 0.11, ph, 0.11, 0x1b1b20);
      b.boxB(pcx, fy + ph - 0.18, pd / 2, px1 - px0 + 0.14, 0.22, pd + 0.12, 0x1b1b20);
      b.box(pcx, fy + 2.0, pd, px1 - px0, 0.06, 0.08, 0x1b1b20); b.box(pcx, fy + 0.05, pd, px1 - px0, 0.1, 0.08, 0x1b1b20); b.box(pcx, fy + 0.95, pd, 0.06, 1.8, 0.08, 0x1b1b20);
      gb.box(pcx, fy + ph / 2, pd, px1 - px0, ph - 0.2, 0.04, 0xffffff); for (const sx of [px0, px1]) gb.box(sx, fy + ph / 2, pd / 2, 0.04, ph - 0.2, pd, 0xffffff);
      quad('deco', pcx, fy + 1.0, pd + 0.045, px1 - px0 - 0.1, 1.85, 0); quad('deco', px0 - 0.045, fy + 1.0, pd / 2, pd - 0.1, 1.85, -PI / 2);
      quad('word', pcx - 0.9, fy + 1.85, pd + 0.05, 1.3, 0.2, 0);
      glow.box(pcx, fy + 1.3, pd / 2, px1 - px0 - 0.4, 2.2, pd - 0.4, 0xffffff);
      w.addSolid(px0, px1, 0, pd, fy + ph);
      flag(w, pcx - 1.4, y, 4.4, 1.4, 0.95, 6.6); argFlag(w, pcx, y, 4.4, 1.4, 0.95, 6.9); b.cyl(pcx + 1.4, y, 4.4, 0.06, 0.08, 5.9, WHITE, 6);
      for (const fx of [pcx - 1.4, pcx, pcx + 1.4]) w.addCircle(fx, 4.4, 0.22);
    }
  }

  // ---------- Explanada de pedregullo rojizo, cordones y caminos ----------
  const py = gy(49, -68);
  {
    const PX0 = 89.6, PX1 = 108.4, PZ0 = -95.4, PZ1 = -83.0;
    b.boxB((PX0 + PX1) / 2, py, (PZ0 + PZ1) / 2, PX1 - PX0, 0.05, PZ1 - PZ0, GRAVEL, 0);
    for (let i = 0; i < 110; i++) { const x = PX0 + 0.3 + R() * (PX1 - PX0 - 0.6), z = PZ0 + 0.3 + R() * (PZ1 - PZ0 - 0.6); b.box(x, py + 0.055, z, 0.4 + R() * 0.9, 0.012, 0.3 + R() * 0.7, R() < 0.5 ? 0xa8754f : 0xc39a72, R() * 3); }
    for (const [x, z, sx, sz] of [[(PX0 + PX1) / 2, PZ1, PX1 - PX0 + 0.2, 0.2], [(PX0 + PX1) / 2, PZ0, PX1 - PX0 + 0.2, 0.2], [PX0, (PZ0 + PZ1) / 2, 0.2, PZ1 - PZ0]]) b.boxB(x, py, z, sx, 0.1, sz, CONC);
    // la cancha grande de pedregullo, entre el Acceso CTM y las letras (girada como en la foto satelital)
    const FX = 55.5, FZ = -60.6, FR2 = 0.25;
    b.boxB(FX, py - 0.012, FZ, 19.0, 0.05, 11.0, GRAVEL, FR2);
    for (let i = 0; i < 110; i++) { const u = (R() - 0.5) * 18.2, v = (R() - 0.5) * 10.2, x = FX + u * Math.cos(FR2) + v * Math.sin(FR2), z = FZ - u * Math.sin(FR2) + v * Math.cos(FR2); b.box(x, py + 0.045, z, 0.4 + R() * 0.8, 0.012, 0.3 + R() * 0.6, R() < 0.5 ? 0xa8754f : 0xc39a72, R() * 3); }
    for (const [x, z, ry] of [[90.2, -94.8, 0], [107.8, -94.8, PI], [68.4, -54.0, 0], [46.6, -54.0, 0]]) w.lamp(x, z, ry);
  }
  // ---------- Cronomundo: esfera armilar de acero corten, con el eje paralelo al de la Tierra ----------
  {
    const [x, z] = LP.crono, y = py, R0 = 1.1, cy = y + 0.22 + R0, lat = 31.4 * PI / 180;
    b.cyl(x, y, z, 2.2, 2.25, 0.07, 0x6f6861, 28);   // pedregullo oscuro alrededor
    b.cyl(x, y, z, 1.4, 1.48, 0.2, CONC, 24); b.add(new THREE.TorusGeometry(1.18, 0.045, 4, 40), CORTEN, x, y + 0.22, z, 1, 1, 1, PI / 2, 0, 0, 0.04);
    b.box(x, y + 0.22, z + 0.15, 0.12, 0.03, 2.0, 0x6e3a22, 0, 0.05);   // escala de fechas sur-norte
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.boxB(x + s * (1.5 + k * 0.2), y, z, 0.2, 0.2 - k * 0.06, 0.6, CONC);   // escalera en cada punta
    const A = new THREE.Vector3(0, Math.sin(lat), Math.cos(lat)), U = new THREE.Vector3(1, 0, 0), V = new THREE.Vector3().crossVectors(A, U).normalize();
    const tor = new THREE.TorusGeometry(R0, 0.045, 4, 44), q = new THREE.Quaternion(), e = new THREE.Euler(), Zv = new THREE.Vector3(0, 0, 1), Yv = new THREE.Vector3(0, 1, 0);
    const ring = (n, s = 1, off = 0) => { q.setFromUnitVectors(Zv, n.clone().normalize()); e.setFromQuaternion(q); b.add(tor, CORTEN, x + A.x * off, cy + A.y * off, z + A.z * off, s, s, s, e.x, e.y, e.z, 0.06); };
    for (let k = 0; k < 4; k++) { const a = k * PI / 4; ring(U.clone().multiplyScalar(Math.cos(a)).addScaledVector(V, Math.sin(a))); }
    ring(A); const tr = 23.44 * PI / 180; ring(A, Math.cos(tr), R0 * Math.sin(tr)); ring(A, Math.cos(tr), -R0 * Math.sin(tr));
    q.setFromUnitVectors(Yv, A); e.setFromQuaternion(q);
    b.add(new THREE.CylinderGeometry(0.04, 0.04, R0 * 2 + 0.5, 6), CORTEN, x, cy, z, 1, 1, 1, e.x, e.y, e.z);
    const tip = A.clone().multiplyScalar(R0 + 0.32); b.add(new THREE.ConeGeometry(0.17, 0.44, 4), CORTEN, x + tip.x, cy + tip.y, z + tip.z, 1, 1, 0.35, e.x, e.y, e.z);
    const tail = A.clone().multiplyScalar(-R0 - 0.2); b.add(new THREE.BoxGeometry(0.34, 0.3, 0.03), CORTEN, x + tail.x, cy + tail.y, z + tail.z, 1, 1, 1, e.x, e.y, e.z);
    b.cyl(x, y + 0.2, z, 0.08, 0.12, 0.25, CORTEN, 6);
    // banquitos de hormigón alrededor
    for (let k = 0; k < 6; k++) { const a = 0.5 + k * PI / 3, bx = x + Math.cos(a) * 2.7, bz = z + Math.sin(a) * 2.7; b.cyl(bx, y, bz, 0.34, 0.28, 0.38, CONC, 6); w.addCircle(bx, bz, 0.34); }
    // cartel del Cronomundo
    b.boxB(x - 2.6, y, z + 2.1, 1.0, 1.4, 0.12, 0x23262c); quad('crono', x - 2.6, y + 0.98, z + 2.17, 0.9, 0.79, 0); w.addSolid(x - 3.1, x - 2.1, z + 2.02, z + 2.18, y + 1.4);
    w.addCircle(x, z, 1.45); w.addInter('museo:crono', x, z, { console: false, y, h: 3.9 });
  }
  // ---------- Semáforo solar (reloj de sombra que avisa cuánto daña el sol) ----------
  {
    const x = 96.0, z = -93.6, y = py;
    b.boxB(x, y, z, 0.9, 0.95, 0.5, 0xeef0f2); b.box(x, y + 1.1, z + 0.08, 0.92, 0.04, 0.66, 0xf4f4f4, 0, 0.55);
    { const gq = new THREE.PlaneGeometry(0.86, 0.6), uv = gq.attributes.uv, [cx0, cy0, cw, ch] = CELL.semaf; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, (cx0 + u * cw) / AW, 1 - (cy0 + (1 - v) * ch) / AH); } gq.rotateX(-PI / 2 + 0.55); gq.translate(x, y + 1.135, z + 0.08); quads.push(gq); }
    quad('sgLogo', x, y + 0.5, z + 0.255, 0.8, 0.8, 0);
    b.cyl(x, y + 1.2, z - 0.05, 0.02, 0.03, 0.16, 0x111111, 5);
    w.addSolid(x - 0.45, x + 0.45, z - 0.25, z + 0.25, y + 1.3); w.addInter('museo:semaforo', x, z + 0.9, { console: false, y, h: 2.4 });
  }

  // ---------- Pórtico de caños blancos y boletería, sobre su cancha de pedregullo ----------
  { const { w, b, glow, quad, gy, rod } = inF(PORTAL_F);   // en el borde de la cancha de pedregullo, junto al Acceso CTM
    const [x, z] = [0, 0], y = gy(x, z), hw = 2.7, hd = 0.95, H = 4.3, H2 = 3.5;
    b.boxB(x + 0.2, y, z + 0.1, 3.4, 0.07, 0.8, 0x6f9a47);   // isla de pasto bajo el pórtico
    const posts = [-hw, -hw / 3, hw / 3, hw], P = (i, s) => [x + posts[i] + (i === 0 ? -0.15 : i === 3 ? 0.15 : 0) * 0, z + s * hd];
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const [px, pz] = P(i, s), tall = i === 3 || i === 0; b.cyl(px, y, pz, 0.08, 0.09, tall ? H + 0.35 : H2 + 0.2, WHITE, 7); b.cyl(px, y, pz, 0.15, 0.15, 0.1, 0xcfd3d8, 7); w.addCircle(px, pz, 0.16); }
    for (const s of [-1, 1]) { b.box(x, y + H, z + s * hd, hw * 2, 0.08, 0.08, WHITE); b.box(x, y + H2, z + s * hd, hw * 2, 0.08, 0.08, WHITE); b.box(x, y + H2 - 1.0, z + s * hd, hw * 2, 0.07, 0.07, WHITE); }
    for (const i of [0, 1, 2, 3]) { const px = x + posts[i]; b.box(px, y + H2, z, 0.08, 0.08, hd * 2, WHITE); if (i === 0 || i === 3) b.box(px, y + H, z, 0.08, 0.08, hd * 2, WHITE); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const ax = x + posts[i], bx2 = x + posts[i + 1]; rod(ax, y + H2, z + s * hd, bx2, y + H - (i === 1 ? 0.0 : 0.0), z + s * hd, 0.03, 0xe8e8e8); }
    // malla con las letras (se leen de los dos lados) y el isotipo en las puntas
    for (const s of [-1, 1]) { b.box(x, y + (H + H2) / 2, z + s * (hd + 0.02), hw * 2 - 0.2, H - H2 - 0.1, 0.02, 0xdfe3e6); quad('portal', x, y + (H + H2) / 2, z + s * (hd + 0.05), hw * 2 - 0.3, (H - H2) * 0.85, s > 0 ? 0 : PI); }
    for (const s of [-1, 1]) { b.box(x + s * hw, y + (H + H2) / 2, z, 0.02, H - H2 - 0.1, hd * 2 - 0.1, 0xdfe3e6); quad('iso', x + s * (hw + 0.04), y + (H + H2) / 2, z, 0.7, 0.66, s * PI / 2); }
    // boletería negra con los matafuegos rojos
    const kx = x + 0.4, kz = z; b.boxB(kx, y, kz, 1.1, 1.9, 0.9, 0x131317); b.boxB(kx, y + 1.9, kz, 1.25, 0.07, 1.05, 0x1d1d22);
    for (let v = y + 0.2; v < y + 1.85; v += 0.16) b.box(kx, v, kz + 0.46, 1.1, 0.03, 0.02, 0x26262b);
    glow.box(kx + 0.25, y + 1.3, kz + 0.47, 0.42, 0.42, 0.02, 0xffffff); b.box(kx - 0.32, y + 0.9, kz + 0.47, 0.3, 1.5, 0.02, 0x0b0b0e);
    for (const dx of [-0.05, 0.17]) b.box(kx + dx, y + 0.7, kz + 0.49, 0.2, 0.3, 0.05, 0xd42a2a);
    w.addSolid(kx - 0.55, kx + 0.55, kz - 0.45, kz + 0.45, y + 2.0);
    // bolardos blancos a lo largo del pedregullo
  }
  // ---------- Letras gigantes ENERGIMUNDO, pintadas a mano con figuras de colores ----------
  { const { w, b, plant, gy } = inF(LETRAS_F);   // miran a la cancha y al Acceso; detrás, arbustos; a la derecha y atrás, el domo
    const x = 0, z = 0, y = gy(x, z), S = 0.62;
    b.boxB(x, y - 0.2, z, 5.6, 0.3, 0.7, CONC);
    const wd = word(b, 'ENERGIMUNDO', x, y + 0.1, z, S, LETTER_PAINT);
    w.addSolid(x - wd / 2 - 0.1, x + wd / 2 + 0.1, z - 0.3, z + 0.3, y + 0.8);
    for (let xx = x - 2.8; xx <= x + 2.8; xx += 0.9) plant('bush', xx + (R() - 0.5) * 0.3, z - 1.4 + (R() - 0.5) * 0.4, 0.75 + R() * 0.25);   // arbustos detrás de las letras
    for (const lx of [x - 2.4, x - 0.8, x + 0.8, x + 2.4]) { const ly = gy(lx, z + 0.55); b.boxB(lx, ly, z + 0.55, 0.14, 0.1, 0.12, 0x1d1d22); }   // reflectores
    // cinco cipreses altos en fila, la marca del parque que se ve desde lejos
      }
  for (let i = 0; i < 5; i++) plant('cipres', 71.2 + i * 0.6, -85.4 - i * 1.4, 1.5 + (i === 1 || i === 3 ? 0.3 : 0) + R() * 0.12);   // los cinco cipreses, entre las gradas y el domo
  // ---------- Domo geodésico de lona gris pardo (cine), con su vestíbulo de chapa negra ----------
  { const { w, b, quad, plant, gy, bollard } = inF(DOMO_F);   // el vestíbulo mira al sur, hacia el edificio y las letras
    const [x, z] = [0, 0], y = gy(x, z) + 0.12, Rd = 2.6, el = [0, 0.32, 0.64, 0.96, 1.22], n = 15, apex = [0, Rd, 0];
    const P = (i, j) => { const f = el[i], a = (j + (i % 2) * 0.5) * 2 * PI / n; return [Math.cos(f) * Math.cos(a) * Rd, Math.sin(f) * Rd, Math.cos(f) * Math.sin(a) * Rd]; };
    const tris = [];
    for (let i = 0; i < el.length - 1; i++) for (let j = 0; j < n; j++) {
      const a = P(i, j), a2 = P(i, j + 1), c = P(i + 1, j), c2 = P(i + 1, j + 1), up = i % 2 === 0;
      if (up) { tris.push([a, a2, c], [c, a2, c2]); } else { tris.push([a, a2, c2], [a, c2, c]); }
    }
    for (let j = 0; j < n; j++) tris.push([P(el.length - 1, j), P(el.length - 1, j + 1), apex]);
    const sets = [[], [], []], dl = [];
    tris.forEach((t, k) => { const s = sets[(k * 7 + (k >> 2)) % 3]; for (const p of [t[0], t[2], t[1]]) s.push(...p); for (let m = 0; m < 3; m++) dl.push(...t[m].map(v => v * 1.004), ...t[(m + 1) % 3].map(v => v * 1.004)); });
    sets.forEach((s, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(s, 3)); g.computeVertexNormals(); b.add(g, [0x4a443f, 0x413c38, 0x524b45][k], x, y, z, 1, 1, 1, 0, 0, 0, 0.02); });
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(dl, 3));
    const lm = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2f2b28 })); lm.position.set(x, y, z); w.scene.add(lm);
    // de noche las costuras del domo se iluminan con tiras de color que cambian despacio
    const base = new THREE.Color(0x2f2b28), ledc = new THREE.Color(); let tt = 0;
    w.updaters.push((dt, st) => { tt += dt; const k = Math.min(1, Math.max(0, (st.night - 0.2) / 0.5)); ledc.setHSL((tt * 0.035) % 1, 0.85, 0.6); lm.material.color.copy(base).lerp(ledc, k); });
    b.cyl(x, y - 0.3, z, Rd + 0.06, Rd + 0.06, 0.82, 0x1b1b1f, 30);   // zócalo de chapa negra
    for (let k = 0; k < 40; k++) { const a = k * 2 * PI / 40; b.box(x + Math.cos(a) * (Rd + 0.08), y + 0.1, z + Math.sin(a) * (Rd + 0.08), 0.04, 0.78, 0.04, 0x2a2a30, -a); }
    b.cyl(x, gy(x, z), z, Rd + 1.25, Rd + 1.3, 0.06, 0x58524c, 30);   // anillo de pedregullo oscuro
    const vx = x - Rd - 0.35;
    b.boxB(vx, y - 0.12, z, 1.8, 2.45, 2.1, 0x1b1b20); b.box(vx - 0.91, y + 0.95, z, 0.04, 2.05, 1.25, 0x070709);
    for (let v = y + 0.1; v < y + 2.3; v += 0.2) b.box(vx, v, z + 1.06, 1.8, 0.035, 0.03, 0x2c2c32);
    b.box(vx - 0.4, y + 0.9, z - 1.07, 0.28, 0.5, 0.06, 0xd42a2a);   // matafuego
    b.boxB(vx - 1.2, gy(vx - 1.2, z), z, 1.6, 0.06, 2.3, 0xb9b5ac);   // césped-bloque en la entrada
    for (const dz of [-0.75, 0, 0.75]) for (const dx of [-0.5, 0, 0.5]) b.box(vx - 1.2 + dx, gy(vx, z) + 0.065, z + dz, 0.26, 0.01, 0.26, 0x6f9a47);
    quad('domo', vx - 0.93, y + 2.75, z + 0.5, 0.75, 0.66, -PI / 2);
    for (const az of [z + 2.6, z + 3.25]) { b.boxB(x + 1.6, y - 0.1, az + 0.4, 0.8, 0.6, 0.32, 0xf2f2f0); b.cyl(x + 1.6, y + 0.2, az + 0.57, 0.2, 0.2, 0.02, 0x8b9097, 12, PI / 2); }   // aires acondicionados
    w.addCircle(x, z, Rd + 0.15); w.addSolid(vx - 0.9, vx + 0.9, z - 1.05, z + 1.05, y + 2.4);
    w.addInter('museo:domo', vx - 1.7, z, { console: false, y: y - 0.12, h: 3.9 });
    for (const [bx, bz] of [[vx - 2.2, z - 1.3], [vx - 2.2, z + 1.3], [x + 1.5, z - 4.8], [x + 4.6, z + 1.4], [x - 2.6, z + 4.4]]) bollard(bx, bz);
    plant('native', x + 5.2, z + 3.6, 1.1);
  }
  // ---------- La Luna, a escala del Cronomundo, en lo alto de un poste ----------
  {
    const x = 43.5, z = -63.8, y = gy(x, z), Hp = 4.2, Rl = 0.34;
    b.cyl(x, y, z, 0.07, 0.09, Hp, 0x2a2a2e, 8); w.addCircle(x, z, 0.15);
    const cy = y + Hp + Rl, tor = new THREE.TorusGeometry(Rl, 0.018, 3, 26);
    for (let k = 0; k < 4; k++) b.add(tor, CORTEN, x, cy, z, 1, 1, 1, 0, k * PI / 4, 0, 0.04);
    for (const f of [-0.55, 0, 0.55]) { const r = Math.cos(f) * Rl; b.add(new THREE.TorusGeometry(r, 0.016, 3, 22), CORTEN, x, cy + Math.sin(f) * Rl, z, 1, 1, 1, PI / 2, 0, 0, 0.04); }
    // la medialuna de chapa adentro de la jaula
    const moon = new THREE.SphereGeometry(Rl * 0.94, 14, 10, PI * 0.15, PI * 0.7, PI * 0.35, PI * 0.6); b.add(moon, 0x6e3a22, x, cy, z, 1, 1, 1, 0, -0.3, 0, 0.02);
    b.boxB(x + 1.4, y, z + 1.0, 0.9, 1.35, 0.1, 0x23262c); quad('luna', x + 1.4, y + 0.95, z + 1.06, 0.82, 0.77, 0);
    w.addSolid(x + 0.95, x + 1.85, z + 0.95, z + 1.05, y + 1.35);
    w.addInter('museo:luna', x + 0.4, z + 1.4, { console: false, y, h: 5.6 });
    // contenedores negros de los baños, con su cartel rosado
    for (const [bx, sign] of [[42.8, 0], [45.4, 1]]) { const bz = -67.8, by = gy(bx, bz); b.boxB(bx, by, bz, 2.5, 2.45, 1.15, 0x18181c); for (let u = bx - 1.2; u <= bx + 1.2; u += 0.22) b.box(u, by + 1.22, bz + 0.585, 0.04, 2.4, 0.03, 0x26262b); b.box(bx + 0.5, by + 1.35, bz + 0.6, 0.75, 1.5, 0.02, 0xd9a7bd); quad(sign ? 'wcH' : 'wcM', bx + 0.5, by + 1.55, bz + 0.62, 0.6, 0.6, 0); w.addSolid(bx - 1.25, bx + 1.25, bz - 0.58, bz + 0.58, by + 2.45); }
    plant('jaca', 48.4, -66.6, 1.0);
  }

  // ---------- Escenario a pedal: tarima, fondo negro, membrana blanca tensada y gradas de hormigón ----------
  { const { w, b, quad, line, gy, rod, lights } = inF(STAGE_F);   // la tarima mira al este, hacia las gradas y el domo; detrás queda Relaciones Públicas
    const { x0: s0, x1: s1, z0: t0, z1: t1 } = { x0: -3, x1: 3, z0: -1.6, z1: 1.4 }, sx = (s0 + s1) / 2, y = gy(sx, t1), top = y + 0.82, fz = t1, hw = (s1 - s0) / 2;
    // tarima con frente curvo, pollera de chapa oscura y seis medallones de las energías
    b.boxB(sx, y, (t0 + fz) / 2, s1 - s0, 0.76, fz - t0, 0x2b3038); b.add(new THREE.CylinderGeometry(1, 1, 1, 26), 0x2b3038, sx, y + 0.38, fz - 0.3, hw, 0.76, 1.25, 0, 0, 0, 0.02);
    b.boxB(sx, y + 0.76, (t0 + fz) / 2, s1 - s0 + 0.12, 0.08, fz - t0 + 0.1, 0x8f8c86); b.add(new THREE.CylinderGeometry(1, 1, 1, 26), 0x8f8c86, sx, y + 0.8, fz - 0.3, hw + 0.06, 0.08, 1.31, 0, 0, 0, 0.02);
    for (let v = y + 0.1; v < y + 0.72; v += 0.12) b.add(new THREE.CylinderGeometry(1, 1, 1, 26, 1, true, -PI / 2, PI), 0x23272e, sx, v, fz - 0.3, hw + 0.015, 0.025, 1.265, 0, 0, 0, 0);
    STATIONS.forEach(([k], i) => { const a = -1.05 + i * 0.42, mx = sx + Math.sin(a) * (hw + 0.03), mz = fz - 0.3 + Math.cos(a) * 1.28; b.cyl(mx, y + 0.42, mz, 0.17, 0.17, 0.03, 0x111317, 14, PI / 2, a, 0); quad(k, mx + Math.sin(a) * 0.025, y + 0.42, mz + Math.cos(a) * 0.025, 0.27, 0.25, a); });
    w.addPlatform(s0, s1, t0, fz + 0.9, top); w.addSolid(s0, s1, t0, t0 + 0.4, top + 2.7);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const stx = sx + s * (hw + 0.2 + k * 0.32); b.boxB(stx, y, t0 + 1.0, 0.32, 0.27 * (3 - k), 1.2, 0x8f8c86); w.addPlatform(stx - 0.16, stx + 0.16, t0 + 0.4, t0 + 1.6, y + 0.27 * (3 - k)); }
    b.boxB(sx, top, t0 + 0.2, s1 - s0 - 1.2, 2.6, 0.4, 0x121216);   // fondo negro
    for (let v = top + 0.2; v < top + 2.6; v += 0.22) b.box(sx, v, t0 + 0.41, s1 - s0 - 1.2, 0.035, 0.02, 0x1f1f24);
    quad('pedal', sx, top + 2.25, t0 + 0.43, 3.0, 0.75, 0);
    w.addInter('museo:bici', sx, fz + 1.6, { console: false, y, h: 3.4 });
    // membrana: cuatro mástiles blancos inclinados, tensores al piso y la lona blanca en silla de montar
    const C4 = [[sx - hw - 1.3, top + 3.9, fz + 0.5], [sx + hw + 1.3, top + 3.9, fz + 0.5], [sx - hw - 0.7, top + 3.4, t0 - 0.9], [sx + hw + 0.7, top + 3.4, t0 - 0.9]];
    const B4 = [[sx - hw - 0.8, y, fz + 1.4], [sx + hw + 0.8, y, fz + 1.4], [sx - hw - 0.2, y, t0 - 1.5], [sx + hw + 0.2, y, t0 - 1.5]];
    C4.forEach((c, i) => { const bb = B4[i]; rod(bb[0], bb[1], bb[2], c[0], c[1] + 0.25, c[2], 0.085, WHITE); b.boxB(bb[0], y, bb[2], 0.7, 0.45, 0.7, 0x3a3d43); w.addCircle(bb[0], bb[2], 0.45);
      const ox = Math.sign(c[0] - sx), oz = i < 2 ? 1 : -0.35; line(c[0], c[1] + 0.2, c[2], c[0] + ox * 1.2, y + 0.05, c[2] + oz * 2.2); line(c[0], c[1] + 0.2, c[2], c[0] + ox * 2.0, y + 0.05, c[2] + oz * 0.6); });
    for (const i of [0, 1]) { const c = C4[i]; rod(c[0] - Math.sign(c[0] - sx) * 0.1, top + 0.05, c[2] - 0.8, c[0], c[1], c[2], 0.06, WHITE); }
    const N = 12, pos = [], idx = [];
    const S4 = (u, v) => { const lerp = (p, q, t) => p + (q - p) * t, f = C4[0], g2 = C4[1], h = C4[2], k = C4[3];
      const X = lerp(lerp(f[0], g2[0], u), lerp(h[0], k[0], u), v) * 0 + lerp(lerp(f[0], g2[0], u), lerp(h[0], k[0], u), v), Z = lerp(lerp(f[2], g2[2], u), lerp(h[2], k[2], u), v);
      const Y = lerp(lerp(f[1], g2[1], u), lerp(h[1], k[1], u), v) + 0.95 * Math.sin(PI * u) * Math.sin(PI * v) - 0.35 * Math.sin(PI * u) * (1 - Math.sin(PI * v)) * (v < 0.5 ? -0.9 : 1); return [X, Y, Z]; };
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) pos.push(...S4(i / N, j / N));
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, c = a + N + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mg.setIndex(idx); mg.computeVertexNormals();
    const memb = new THREE.Mesh(mg, new THREE.MeshStandardMaterial({ color: 0xf6f0e0, emissive: 0x2a2822, roughness: 0.95, side: THREE.DoubleSide })); memb.castShadow = true; memb.receiveShadow = true; memb.userData.noPaint = true; w.scene.add(memb);
    for (let i = 0; i < N; i++) { const a = S4(i / N, 0), c = S4((i + 1) / N, 0), d = S4(i / N, 1), e2 = S4((i + 1) / N, 1); line(...a, ...c); line(...d, ...e2); }
    w.addOcc(s0 - 1, s1 + 1, t0 - 1, fz + 1, top + 4.2);
    // luces del show (se encienden con el pedaleo)
    for (let k = 0; k < 6; k++) lights.box(sx - 2.5 + k, top + 2.75, t0 + 0.5, 0.26, 0.26, 0.26, [LOGO.magenta, LOGO.yellow, LOGO.teal, LOGO.green, LOGO.orange, LOGO.purple][k]);
    const cone = new THREE.ConeGeometry(0.9, 3.0, 12, 1, true); cone.translate(0, -1.5, 0);
    const beams = [];
    for (let k = 0; k < 3; k++) {
      const m = new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ color: [LOGO.magenta, LOGO.teal, LOGO.yellow][k], transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
      m.position.set(sx - 2 + k * 2, top + 2.8, t0 + 0.6); m.rotation.x = -0.45; m.visible = false; w.scene.add(m); beams.push(m);
    }
    w.museoBeams = beams;
    // gradas: bancos de hormigón en tres arcos, con un pasillo al medio
    const acx = sx, acz = fz - 0.6;
    for (const [r, span] of [[6.6, 0.95], [9.3, 0.9], [12.0, 0.85]]) {
      for (const side of [-1, 1]) {
        const a0 = 0.12, a1 = span, n2 = Math.max(2, Math.round((a1 - a0) * r / 1.6));
        for (let i = 0; i < n2; i++) {
          const a = side * (a0 + (i + 0.5) * (a1 - a0) / n2), bx = acx + Math.sin(a) * r, bz = acz + Math.cos(a) * r, by = gy(bx, bz), len = (a1 - a0) * r / n2 - 0.12;
          b.box(bx, by + 0.44, bz, len, 0.09, 0.5, 0xc9c1b0, a); for (const s of [-0.36, 0.36]) b.box(bx + Math.cos(a) * s * len, by + 0.2, bz - Math.sin(a) * s * len, 0.12, 0.4, 0.42, 0xbdb5a3, a);
          w.addCircle(bx + Math.cos(a) * len * 0.25, bz - Math.sin(a) * len * 0.25, 0.32); w.addCircle(bx - Math.cos(a) * len * 0.25, bz + Math.sin(a) * len * 0.25, 0.32);
        }
      }
    }
    // cartel "Escenario a pedal" como los del parque
    b.boxB(sx - hw - 2.6, y, fz + 1.0, 0.95, 1.35, 0.1, 0x23262c); quad('pedalS', sx - hw - 2.6, y + 0.95, fz + 1.06, 0.86, 0.8, 0); w.addSolid(sx - hw - 3.1, sx - hw - 2.1, fz + 0.95, fz + 1.05, y + 1.35);
  }
  // ---------- Edificio de Relaciones Públicas de Salto Grande (noroeste): ladrillo, viga de hormigón y tanque redondo ----------
  { const { w, b, gb, glow, quad } = inF(RRPP_F);   // detrás del escenario: el alero de la entrada a la derecha y el tanque a la izquierda, como en la foto
    const rx0 = 29.0, rx1 = 41.0, rz0 = -98.6, rz1 = -92.6, y = gy((rx0 + rx1) / 2, (rz0 + rz1) / 2), rh = 2.9, rcx = (rx0 + rx1) / 2, rcz = (rz0 + rz1) / 2;
    const BRICK = 0x8a4634, BRK2 = 0x7a3c2d, CONC2 = 0x8d8983;
    b.boxB(rcx, y, rcz, rx1 - rx0, rh, rz1 - rz0, BRICK);
    for (let v = y + 0.18; v < y + rh; v += 0.18) { b.box(rcx, v, rz1 + 0.02, rx1 - rx0, 0.025, 0.02, BRK2); b.box(rx1 + 0.02, v, rcz, 0.02, 0.025, rz1 - rz0, BRK2); }
    b.boxB(rcx, y + rh, rcz, rx1 - rx0 + 0.9, 0.7, rz1 - rz0 + 0.9, CONC2);   // la viga de hormigón que corona todo
    b.boxB(rcx, y + rh + 0.7, rcz, rx1 - rx0 + 0.7, 0.06, rz1 - rz0 + 0.7, 0x6f6c67);
    // ventanas bajo la viga, del lado del escenario
    for (const x of [30.6, 32.4, 34.2, 36.0, 37.8]) { gb.box(x, y + 1.6, rz1 + 0.04, 1.2, 0.9, 0.04, 0xffffff); b.box(x, y + 1.6, rz1 + 0.03, 1.3, 1.0, 0.02, 0x2a2a2e); glow.box(x, y + 1.6, rz1 - 0.03, 1.1, 0.8, 0.02, 0xffffff); }
    // alero profundo de hormigón sobre la entrada (lado este), con dos pilares de ladrillo
    const az0 = -97.4, az1 = -93.6, ax = rx1 + 2.3;
    b.boxB((rx1 + ax) / 2 + 0.2, y + rh, (az0 + az1) / 2, ax - rx1 + 0.4, 0.6, az1 - az0, CONC2);
    for (const pz of [az0 + 0.3, az1 - 0.3]) { b.boxB(ax - 0.1, y, pz, 0.55, rh, 0.55, BRICK); w.addCircle(ax - 0.1, pz, 0.38); }
    gb.box(rx1 + 0.04, y + 1.2, (az0 + az1) / 2, 0.04, 2.2, az1 - az0 - 0.8, 0xffffff); glow.box(rx1 - 0.04, y + 1.2, (az0 + az1) / 2, 0.04, 2.1, az1 - az0 - 1.0, 0xffffff);
    for (let z = az0 + 0.5; z <= az1 - 0.4; z += 0.7) b.box(rx1 + 0.06, y + 1.2, z, 0.06, 2.3, 0.06, 0x1b1b20);
    quad('rrpp', ax + 0.26, y + rh + 0.33, (az0 + az1) / 2, 3.6, 0.5, PI / 2);
    // tanque de agua redondo de ladrillo, con baranda arriba (se ve detrás del escenario, a la izquierda)
    const tx = 33.4, tz = -95.6, TT = 6.6;
    b.cyl(tx, y, tz, 1.15, 1.2, TT, BRICK, 20); for (let v = y + 0.4; v < y + TT; v += 0.36) b.cyl(tx, v, tz, 1.205, 1.205, 0.03, BRK2, 20);
    b.cyl(tx, y + TT, tz, 1.3, 1.3, 0.18, CONC2, 20); b.cyl(tx, y + TT + 0.18, tz, 1.05, 1.15, 0.5, 0xe8e6e1, 20);
    for (let k = 0; k < 20; k++) { const a = k * PI / 10; b.box(tx + Math.cos(a) * 1.25, y + TT + 0.45, tz + Math.sin(a) * 1.25, 0.03, 0.55, 0.03, 0xd8dbe0); }
    b.add(new THREE.TorusGeometry(1.25, 0.025, 3, 24), 0xd8dbe0, tx, y + TT + 0.72, tz, 1, 1, 1, PI / 2, 0, 0, 0);
    w.addSolid(rx0, rx1, rz0, rz1, y + rh + 0.7); w.addOcc(rx0, rx1, rz0, rz1, y + rh + 0.7);
    // cantero de agapantos blancos al frente y las dos banderas
    for (let x = rx0 + 0.6; x < rx1 - 0.4; x += 0.42) { b.sph(x, y + 0.35, rz1 + 0.6, 0.16, 0x3f7f3a, 1.5, 0); if ((x * 10 | 0) % 3) b.sph(x + 0.1, y + 0.62, rz1 + 0.56, 0.09, 0xf6f6f2, 1, 0); }
    flag(w, 30.4, y, -90.6, 1.3, 0.9, 6.0); argFlag(w, 31.8, y, -90.6, 1.3, 0.9, 6.0); for (const fx of [30.4, 31.8]) w.addCircle(fx, -90.6, 0.22);
    w.addInter('museo:rrpp', ax + 1.0, (az0 + az1) / 2, { console: false, y, h: 4.2 });
  }
  // ---------- Estacionamiento con cocheras solares y un ómnibus de excursión (oeste) ----------
  {
    const qx0 = 28.4, qx1 = 40.6, qz0 = -69.6, qz1 = -60.6, y = gy((qx0 + qx1) / 2, (qz0 + qz1) / 2);
    b.boxB((qx0 + qx1) / 2, y, (qz0 + qz1) / 2, qx1 - qx0, 0.06, qz1 - qz0, 0xb08a66);   // tosca, como en las fotos
    w.road([[34.0, -60.6], [34.0, -51.6]], 2.6, 0xb08a66);
    // cochera solar: estructura metálica con paneles inclinados
    for (let zz = qz0 + 0.6; zz <= qz1 - 0.5; zz += 3.4) { b.cyl(qx1 - 0.35, y, zz, 0.07, 0.07, 2.5, 0x6d7178, 6); b.cyl(qx1 - 3.3, y, zz, 0.07, 0.07, 2.1, 0x6d7178, 6); b.box(qx1 - 1.8, y + 2.3, zz, 3.3, 0.07, 0.07, 0x6d7178, 0, 0, 0.12); w.addCircle(qx1 - 0.35, zz, 0.12); w.addCircle(qx1 - 3.3, zz, 0.12); }
    b.box(qx1 - 1.8, y + 2.36, (qz0 + qz1) / 2, 3.6, 0.06, qz1 - qz0 - 0.6, 0x1f2c4a, 0, 0, 0.12);
    for (let zz = qz0 + 0.8; zz < qz1 - 0.5; zz += 1.05) b.box(qx1 - 1.8, y + 2.4, zz, 3.62, 0.02, 0.04, 0x8aa0c8, 0, 0, 0.12);
    for (const [zz, col] of [[-67.6, LOGO.red], [-65.0, 0xf4f1ea], [-62.4, 0x2ed3c6]]) {
      const x = qx1 - 1.9; b.boxB(x, y + 0.2, zz, 3.6, 0.58, 1.7, col); b.boxB(x + 0.2, y + 0.78, zz, 1.9, 0.52, 1.46, 0x22303c); b.boxB(x + 0.2, y + 1.3, zz, 1.96, 0.07, 1.5, col);
      for (const dx of [-1.15, 1.15]) for (const dz of [-0.8, 0.8]) b.cyl(x + dx, y + 0.32, zz + dz, 0.32, 0.32, 0.22, 0x1c1e22, 10, PI / 2);
      w.addSolid(x - 1.8, x + 1.8, zz - 0.85, zz + 0.85, y + 1.4);
    }
    // ómnibus blanco con franja azul
    const bx = qx0 + 1.25, bz = -65.1; b.boxB(bx, y + 0.4, bz, 2.3, 2.5, 8.6, 0xf4f4f2); b.box(bx, y + 2.0, bz, 2.32, 0.9, 8.4, 0x22303c); b.box(bx, y + 1.0, bz, 2.34, 0.22, 8.62, 0x2f6fe4); b.box(bx, y + 2.92, bz, 2.1, 0.06, 8.2, 0xdcdcdc);
    for (const dz of [-2.9, 2.6]) for (const s of [-1, 1]) b.cyl(bx + s * 1.1, y + 0.45, bz + dz, 0.45, 0.45, 0.3, 0x1c1e22, 10, 0, 0, PI / 2);
    w.addSolid(bx - 1.15, bx + 1.15, bz - 4.3, bz + 4.3, y + 2.9); w.addOcc(bx - 1.15, bx + 1.15, bz - 4.3, bz + 4.3, y + 2.9);
  }
  // ---------- Cocheras solares a los costados del escenario (como en las fotos) ----------
  for (const [cx0, cz0] of [[51.2, -82.0], [51.6, -97.6]]) {
    const y = gy(cx0, cz0); b.boxB(cx0 + 1.6, y, cz0 + 2.0, 3.6, 0.05, 4.6, 0xb08a66);
    for (const dz of [0.3, 3.7]) { b.cyl(cx0, y, cz0 + dz, 0.06, 0.06, 2.3, 0x6d7178, 6); b.cyl(cx0 + 3.2, y, cz0 + dz, 0.06, 0.06, 2.0, 0x6d7178, 6); w.addCircle(cx0, cz0 + dz, 0.1); w.addCircle(cx0 + 3.2, cz0 + dz, 0.1); }
    b.box(cx0 + 1.6, y + 2.2, cz0 + 2.0, 3.6, 0.06, 4.2, 0x1f2c4a, 0, 0, 0.1);
  }
  // ---------- Sendero de pedregullo oscuro que serpentea por el parque (al norte y al este, hacia el lago), con las seis estaciones ----------
  {
    const TR = 0x6e665d;
    w.road([[82.0, -74.6], [88.0, -73.0], [94.0, -73.6], [100.0, -72.8], [106.6, -73.4]], 1.2, TR);   // detrás del edificio, junto al camino
    w.road([[82.0, -75.4], [76.6, -73.8]], 1.1, TR);                              // a las letras
    w.road([[74.6, -75.4], [76.8, -80.8], [78.6, -85.8], [79.0, -87.4]], 1.1, TR);   // de las letras al domo, al lado de los cipreses
    w.road([[89.6, -90.4], [85.0, -89.8], [80.6, -88.6]], 1.1, TR);               // de la explanada al domo
    w.road([[52.4, -66.4], [53.6, -74.0], [55.0, -79.2]], 1.1, TR);               // de la cancha a las gradas
    w.road([[46.0, -63.8], [48.6, -62.4]], 1.0, TR);
    const ST = [[84.6, -75.6], [88.8, -71.6], [93.0, -75.4], [97.2, -71.4], [101.4, -75.2], [105.6, -71.6]];
    STATIONS.forEach(([k, , col], i) => {
      const [x, z] = ST[i], y = gy(x, z), ry = i % 2 ? PI : 0;
      b.boxB(x, y, z, 0.14, 1.1, 0.14, DARK); b.box(x, y + 1.5, z, 0.95, 0.92, 0.09, new THREE.Color(col).getHex(), ry);
      quad(k, x, y + 1.5, z + (ry ? -0.055 : 0.055), 0.86, 0.8, ry); w.addSolid(x - 0.48, x + 0.48, z - 0.09, z + 0.09, y + 2.0);
    });
    for (const [x, z] of [[98.4, -99.0], [88.6, -99.2], [62.0, -99.2], [30.4, -97.6], [36.0, -98.6], [106.6, -98.6]]) plant('pino', x, z, 1.0 + R() * 0.15);
    for (const [x, z] of [[84.0, -97.6], [94.4, -98.0], [66.4, -77.4], [48.6, -76.4], [30.6, -74.4], [68.0, -97.8], [86.6, -84.6], [83.4, -95.0], [108.4, -80.2]]) plant('native', x, z, 1.1 + R() * 0.2);
    plant('jaca', 79.0, -72.0, 1.0); plant('jaca', 66.4, -71.2, 0.95); plant('jaca', 108.2, -76.4, 1.0);
    for (const [x, z, ry] of [[86.6, -92.6, 0], [99.6, -97.4, PI], [73.0, -78.6, 0], [50.2, -74.6, 0]]) w.lamp(x, z, ry);
  }

  // ---------- Mallas propias: carteles, luces interiores, puntos de la torre, tensores y luces del escenario ----------
  const tex = canvasTex(AW, AH, drawAtlas); tex.anisotropy = 4;
  const sm = new THREE.Mesh(mergeGeometries(quads), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.32, roughness: 0.8, alphaTest: 0.35, side: THREE.DoubleSide }));
  sm.receiveShadow = true; w.scene.add(sm); M.museoSigns = sm.material;
  const lgm = new THREE.BufferGeometry(); lgm.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  w.scene.add(new THREE.LineSegments(lgm, new THREE.LineBasicMaterial({ color: 0xd8dbe0 })));
  const s = w.scene, gm = glow.mesh(M.museoWin); if (gm) s.add(gm);
  const lm = led.mesh(M.museoLed); if (lm) s.add(lm);
  const st = lights.mesh(M.museoStage); if (st) s.add(st);
}

// ================= Vida del museo: interacciones, función del domo y show del escenario =================
const LABEL = { entrada: 'Entrar a Energimundo', crono: 'Leer la hora en el Cronomundo', domo: 'Ver la función del domo', bici: 'Pedalear para el escenario', luna: 'Mirar la Luna', semaforo: 'Leer el semáforo solar', rrpp: 'Relaciones Públicas de Salto Grande' };
// Función del domo: la historia del universo contada como si fuera un año (calendario cósmico) y, al final, el cuidado del ambiente
const SCENES = [
  { t: 'Si toda la historia del universo entrara en un año, ¿qué pasaría cada mes? Mirá para arriba…' },
  { t: '1 de enero: el Big Bang. Todo lo que existe empieza a expandirse.' },
  { t: 'En los primeros meses se forman las galaxias, como nuestra Vía Láctea, con miles de millones de estrellas.' },
  { t: 'Entre fines de agosto y principios de septiembre nacen el Sol y la Tierra.' },
  { t: 'A fines de septiembre aparecen los primeros seres vivos, diminutos, en el mar.' },
  { t: 'El 25 de diciembre llegan los dinosaurios. El 30 se extinguen.' },
  { t: 'El 31 de diciembre, en los últimos minutos del año, aparecemos los seres humanos.' },
  { t: 'Y en el último segundo empezamos a quemar petróleo y carbón: el aire se calienta y el clima cambia.' },
  { t: 'Nos toca cuidar la casa común: energía del sol, del viento y del agua, y usarla con cabeza. ¡Gracias por venir al domo!' }
];
const SCENE_T = 4.4;

export class Museo {
  constructor(g) {
    this.g = g; this.t = 0; this.show = 0; this.note = 0; this.dT = -1; this.stars = [];
    for (let i = 0; i < 140; i++) this.stars.push([Math.random() * 6.283, Math.sqrt(Math.random()), 0.6 + Math.random() * 1.6, Math.random() * 6.283]);
    const c = $('domoClose'); if (c) c.onclick = () => g.extras.close();
  }
  describe(id) { const [k, s] = id.split(':'); if (k !== 'museo') return null; return { state: 'ok', label: LABEL[s] }; }
  interact(id) {
    const [k, s] = id.split(':'); if (k !== 'museo') return false;
    if (s === 'entrada') this.entrada(); else if (s === 'crono') this.crono(); else if (s === 'domo') this.openDomo(); else if (s === 'bici') this.bici(); else if (s === 'luna') this.luna(); else if (s === 'semaforo') this.semaforo(); else if (s === 'rrpp') this.rrpp();
    return true;
  }
  entrada() {
    const g = this.g, say = t => g.ui.dialog([L('capi', t)]);
    g.extras.choose('Energimundo', 'Museo de energías renovables de Salto Grande. ¿Qué querés saber?', [
      ['¿Qué hay adentro?', 'Las salas del museo'], ['¿Cuánto sale la entrada?', 'Precio y duración'], ['¿De quién es Energimundo?', 'Dónde queda'], ['Jugar a Uruguay 2050', 'Un simulador de la matriz eléctrica hasta 2050'], g.vitrinas ? g.vitrinas.option() : ['Las vitrinas', ''], ['Nada más, ¡gracias!', '']
    ], i => {
      if (i === 0) say('Salas interactivas sobre las energías renovables: maquetas de la represa, pantallas gigantes, juegos y realidad aumentada. Afuera hay un sendero, el domo, el Cronomundo y el escenario a pedal.');
      if (i === 1) say('¡La entrada es gratis! El recorrido lleva por lo menos una hora, adentro y afuera.');
      if (i === 3 && g.u2050) g.u2050.open();
      if (i === 4 && g.vitrinas) g.vitrinas.visit();
      if (i === 2) say('Es de Salto Grande, la represa que comparten Uruguay y Argentina sobre el río Uruguay. El museo está del lado uruguayo, al lado de la represa.');
    });
  }
  crono() {
    const g = this.g, h = g.grid.hour, night = g.world.night > 0.55;
    if (night) return g.ui.dialog([L('capi', 'De noche no hay sombra: el Cronomundo descansa hasta que salga el sol. Es un reloj de sol de verdad.')]);
    let m = Math.round(h * 12) * 5; const hh = Math.floor(m / 60) % 24, mm = m % 60;
    const ROM = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    g.ui.dialog([L('capi', `La sombra del eje cae sobre el ${ROM[hh % 12]} y marca las ${hh}:${String(mm).padStart(2, '0')}, hora solar. Las marcas van de 5 en 5 minutos.`),
      L('capi', 'Para la hora del reloj hay que sumarle unos minutos según el día: el cartel trae una gráfica con la cuenta. ¡Y la sombra sobre la escala inclinada marca también la fecha!')]);
    g.audio.ok();
  }
  // La Luna del parque: con el Cronomundo como Tierra, Luna y distancia están a escala (cartel del parque)
  luna() {
    const g = this.g;
    g.ui.dialog([L('capi', 'Si el Cronomundo fuera la Tierra, esta esferita sería la Luna. En el Parque de Energimundo están a escala: el tamaño de las dos y también la distancia entre ellas.'),
      L('capi', 'En la realidad, la Luna está en promedio a 384.000 km de la Tierra. Mirando por la mirilla del parque se la ve en su lugar. En el juego la acercamos un poco para que entre en la maqueta.')]);
    g.audio.ok();
  }
  // Semáforo solar: la punta de la sombra cae en verde, amarillo o rojo según el peligro del sol para la piel
  semaforo() {
    const g = this.g, night = g.world.night > 0.55, sd = g.world.sunDir, el = sd ? Math.asin(Math.max(-1, Math.min(1, sd.y))) * 180 / Math.PI : 45;
    if (night) return g.ui.dialog([L('capi', 'De noche no hay sombra, así que el semáforo solar descansa. De día, la punta de la sombra avisa cuánto daña el sol a la piel.')]);
    const z = el > 45 ? ['ROJO', 'radiación altamente perjudicial: buscá la sombra, gorro y protector'] : el > 30 ? ['AMARILLO', 'radiación potencialmente perjudicial: cuidate igual'] : ['VERDE', 'radiación no perjudicial'];
    g.ui.dialog([L('capi', `Ahora la punta de la sombra cae en el ${z[0]}: ${z[1]}.`),
      L('capi', 'Una regla práctica: cuando tu sombra es más corta que vos, el sol está alto y quema más. El semáforo solar es de la campaña "Evitemos melanomas ahora", de la Sociedad de Dermatología del Uruguay.')]);
    g.audio.ok();
  }
  // Edificio de Relaciones Públicas de Salto Grande, del lado uruguayo
  rrpp() {
    const g = this.g;
    g.ui.dialog([L('capi', 'Este es el edificio de Relaciones Públicas de Salto Grande, del lado uruguayo, con su tanque de agua redondo de ladrillo.'),
      L('capi', 'Salto Grande es una obra binacional: la manejan juntos Argentina y Uruguay, a través de la Comisión Técnica Mixta. Organiza visitas guiadas gratuitas a la represa.')]);
    g.audio.ok();
  }
  bici() {
    const g = this.g;
    g.mg.start('bici', { title: 'Escenario a pedal' }, ok => {
      if (!ok) return;
      this.show = 24; this.beat = 0; g.audio.fanfare(); g.capi.celebrate && g.capi.celebrate(2);
      const x = STAGE_F.ox + MX, z = STAGE_F.oz + MZ; g.fx.sparks(x, g.world.groundAt(x, z) + 4, z, 40, 0xffc93c);
      g.ui.note('¡Con tu pedaleo el escenario tiene luz y sonido! En Energimundo el público le pone las piernas al espectáculo.', 6);
    });
  }
  openDomo() {
    const g = this.g; if (g.locked) return;
    g.extras.open = 'domo'; $('domo').classList.remove('hidden'); this.dT = 0; this.sc = -1; g.audio.click();
    g.audio.tone(196, 1.6, 'sine', 0.05); g.audio.tone(294, 1.6, 'sine', 0.04, 0.4);
  }
  update(dt, st) {
    this.t += dt; const g = this.g, w = g.world, M = w.mats, night = st.night;
    if (M.museoWin) M.museoWin.emissiveIntensity = night * 0.95;
    if (M.museoSigns) M.museoSigns.emissiveIntensity = 0.3 + night * 0.35;
    if (M.museoLed) M.museoLed.color.setScalar(0.75 + 0.25 * night + 0.06 * Math.sin(this.t * 3));
    // show del escenario después de pedalear
    if (this.show > 0) {
      this.show -= dt; const on = this.show > 0, k = Math.min(1, this.show / 2);
      M.museoStage.color.setScalar(on ? 0.55 + 0.45 * Math.abs(Math.sin(this.t * 6)) : 0.33);
      (w.museoBeams || []).forEach((m, i) => { m.visible = on; m.material.opacity = on ? k * (0.32 + 0.14 * Math.sin(this.t * 4 + i * 2)) : 0; m.rotation.z = -0.35 + Math.sin(this.t * 1.3 + i) * 0.25; m.rotation.x = Math.sin(this.t * 0.9 + i * 1.7) * 0.3; });
      this.beat -= dt;
      if (on && this.beat <= 0 && !g.locked) { const sc = [60, 62, 64, 67, 69, 72], n = sc[Math.floor(Math.random() * sc.length)]; g.audio.tone(440 * Math.pow(2, (n - 69) / 12), 0.18, 'triangle', 0.05); if (Math.random() < 0.5) g.audio.tone(110, 0.12, 'sine', 0.06); this.beat = 0.25; }
    } else if (M.museoStage) M.museoStage.color.setScalar(0.33 + 0.25 * night);
    // función del domo
    if (this.dT >= 0) {
      const el = $('domo'); if (!el || el.classList.contains('hidden')) { this.endDomo(false); return; }
      this.dT += dt; const i = Math.floor(this.dT / SCENE_T);
      if (i >= SCENES.length) { g.extras.close(); this.endDomo(true); return; }
      if (i !== this.sc) { this.sc = i; $('domoTx').textContent = SCENES[i].t; if (i) g.audio.tone([196, 262, 330, 392, 349, 294, 247, 523][i - 1] || 262, 0.9, 'sine', 0.05); }
      this.drawDomo(i, (this.dT % SCENE_T) / SCENE_T);
    }
  }
  endDomo(full) {
    this.dT = -1; const g = this.g;
    if (full) g.ui.note('¡Qué función! En el domo de Energimundo se proyecta un video sobre la historia del universo y el cuidado del ambiente.', 6);
  }
  drawDomo(i, u) {
    const cv = $('domoCv'); if (!cv) return; const g = cv.getContext('2d'), W = cv.width, c = W / 2, R = c - 4, t = this.dT;
    const fade = Math.min(1, u * 6, (1 - u) * 6), P = Math.PI, T = (s, x, y, px, col = '#fff7e6') => { g.fillStyle = col; g.font = `${px}px "Lilita One","Arial Black",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
    g.save(); g.clearRect(0, 0, W, W); g.beginPath(); g.arc(c, c, R, 0, 7); g.clip();
    const sky = [['#050b1e', '#14244d'], ['#000000', '#1a0f2e'], ['#02040f', '#121a3a'], ['#04060f', '#161a33'], ['#0b3a5a', '#2d8fb5'], ['#3a5a2a', '#9cc77a'], ['#1d3b5c', '#d98b4a'], ['#3a2a28', '#8a5a4a'], ['#0b2b55', '#5fb7ea']][i];
    const gr = g.createRadialGradient(c, c, 0, c, c, R); gr.addColorStop(0, sky[1]); gr.addColorStop(1, sky[0]); g.fillStyle = gr; g.fillRect(0, 0, W, W);
    g.globalAlpha = fade;
    const star = (a, k = 1) => { for (const [ang, r, s, ph] of this.stars) { const q = ang + t * 0.05 * k; g.fillStyle = `rgba(255,255,255,${a * (0.5 + 0.5 * Math.sin(t * 2 + ph))})`; g.fillRect(c + Math.cos(q) * r * R - s / 2, c + Math.sin(q) * r * R - s / 2, s, s); } };
    const cal = (day, mon) => { g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(c - 46, 40, 92, 84); g.fillStyle = '#e5484d'; g.fillRect(c - 46, 40, 92, 24); T(mon, c, 53, 16, '#ffffff'); T(day, c, 96, 40, '#1b2b4a'); };
    if (i === 0) { star(1); for (let m = 0; m < 12; m++) { const a = -P / 2 + m * P / 6 + t * 0.1, on = m <= Math.floor(u * 12); g.fillStyle = on ? '#ffd23f' : 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(c + Math.cos(a) * 150, c + Math.sin(a) * 150, 13, 0, 7); g.fill(); } T('EL UNIVERSO', c, c - 18, 34); T('EN UN AÑO', c, c + 22, 34, '#ffd23f'); }
    if (i === 1) { const r = 10 + u * 230; for (let k = 6; k >= 0; k--) { const rr = r * (0.35 + k * 0.11); g.fillStyle = `rgba(${255},${200 - k * 20},${120 + k * 15},${0.12 + (6 - k) * 0.05})`; g.beginPath(); g.arc(c, c, rr, 0, 7); g.fill(); } g.fillStyle = '#ffffff'; g.beginPath(); g.arc(c, c, 14 + 20 * (1 - u), 0, 7); g.fill(); star(u, 3); cal('1', 'ENERO'); }
    if (i === 2) { star(0.8); g.save(); g.translate(c, c + 20); g.rotate(t * 0.25); for (let arm = 0; arm < 2; arm++) for (let k = 0; k < 220; k++) { const a = arm * P + k * 0.05, r = 12 + k * 0.95, x = Math.cos(a) * r, y = Math.sin(a) * r * 0.62; g.fillStyle = `rgba(${200 + (k % 3) * 20},${190 + (k % 5) * 10},255,${0.95 - k / 300})`; const s2 = 3 + (k % 4 === 0 ? 2 : 0); g.fillRect(x + Math.sin(k * 7) * 9, y + Math.cos(k * 5) * 7, s2, s2); } g.fillStyle = 'rgba(255,240,200,.9)'; g.beginPath(); g.ellipse(0, 0, 30, 19, 0, 0, 7); g.fill(); g.restore(); T('VÍA LÁCTEA', c, c + 190, 24, '#cfe0ff'); }
    if (i === 3) { star(0.6); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(c, c, 40, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2; for (const r of [80, 120, 170]) { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); } [[80, '#c9a37a', 1.6, 6], [120, '#2f86c8', 1.0, 11], [170, '#d0603a', 0.7, 8]].forEach(([r, col, sp, sz], k) => { const a = t * sp + k * 2; g.fillStyle = col; g.beginPath(); g.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, sz, 0, 7); g.fill(); if (k === 1) { g.fillStyle = '#57e389'; g.beginPath(); g.arc(c + Math.cos(a) * r - 3, c + Math.sin(a) * r - 2, 4, 0, 7); g.fill(); } }); cal('1', 'SEPTIEMBRE'); }
    if (i === 4) { for (let k = 0; k < 7; k++) { g.strokeStyle = `rgba(255,255,255,${0.08 + k * 0.02})`; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= W; x += 10) { const y = 120 + k * 50 + Math.sin(x * 0.02 + t * 1.5 + k) * 10; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
      for (let k = 0; k < 14; k++) { const x = c + Math.cos(k * 2.3 + t * 0.3) * (60 + (k * 37) % 150), y = c + Math.sin(k * 1.7 + t * 0.4) * (50 + (k * 29) % 140), r = 7 + (k % 4) * 3; g.fillStyle = 'rgba(140,230,160,.55)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = 'rgba(30,110,60,.8)'; g.beginPath(); g.arc(x + 1, y - 1, r * 0.35, 0, 7); g.fill(); } cal('25', 'SEPTIEMBRE'); }
    if (i === 5) { g.fillStyle = '#3f6b2f'; g.beginPath(); g.arc(c, c + 330, 300, 0, 7); g.fill(); const x0 = c - 120 + u * 120, y0 = c + 70;
      g.fillStyle = '#2d4a22'; g.beginPath(); g.ellipse(x0, y0, 70, 34, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x0 + 50, y0 - 14); g.quadraticCurveTo(x0 + 110, y0 - 110, x0 + 140, y0 - 120); g.lineTo(x0 + 150, y0 - 104); g.quadraticCurveTo(x0 + 110, y0 - 80, x0 + 70, y0 + 4); g.fill(); g.beginPath(); g.moveTo(x0 - 60, y0); g.quadraticCurveTo(x0 - 130, y0 - 10, x0 - 160, y0 + 30); g.lineTo(x0 - 60, y0 + 20); g.fill(); for (const dx of [-38, -12, 18, 42]) g.fillRect(x0 + dx, y0 + 20, 12, 38);
      if (u > 0.55) { const k = (u - 0.55) / 0.45, mx = c + 200 - k * 260, my = 40 + k * 220; g.strokeStyle = 'rgba(255,190,80,.8)'; g.lineWidth = 10; g.beginPath(); g.moveTo(mx + 60, my - 60); g.lineTo(mx, my); g.stroke(); g.fillStyle = '#ffdd88'; g.beginPath(); g.arc(mx, my, 12, 0, 7); g.fill(); } cal(u > 0.6 ? '30' : '25', 'DICIEMBRE'); }
    if (i === 6) { g.fillStyle = '#2d3a28'; g.fillRect(0, c + 90, W, W); for (let k = 0; k < 4; k++) { const x = c - 120 + k * 70, y = c + 90; g.fillStyle = '#1b1410'; g.beginPath(); g.arc(x, y - 66, 12, 0, 7); g.fill(); g.fillRect(x - 9, y - 54, 18, 40); g.fillRect(x - 8, y - 14, 6, 26); g.fillRect(x + 2, y - 14, 6, 26); }
      const fx = c + 150, fy = c + 90; for (let k = 0; k < 5; k++) { g.fillStyle = ['#ffd23f', '#ff8a2a', '#e5484d'][k % 3]; g.beginPath(); g.moveTo(fx - 22 + k * 9, fy); g.quadraticCurveTo(fx - 18 + k * 9, fy - 40 - 20 * Math.abs(Math.sin(t * 6 + k)), fx - 8 + k * 9, fy); g.fill(); } T('23:48', c, 92, 34, '#ffd23f'); T('31 DE DICIEMBRE', c, 128, 18); }
    if (i === 7) { g.fillStyle = '#4a4040'; g.fillRect(0, c + 80, W, W); for (let k = 0; k < 4; k++) { const x = c - 150 + k * 95; g.fillStyle = '#2a2224'; g.fillRect(x, c + 10, 60, 70); g.fillRect(x + 36, c - 50, 14, 60); for (let p = 0; p < 6; p++) { const s = (t * 0.6 + p * 0.33 + k * 0.2) % 2, r = 10 + s * 22; g.fillStyle = `rgba(90,90,95,${0.55 - s * 0.25})`; g.beginPath(); g.arc(x + 43 + s * 30, c - 60 - s * 90, r, 0, 7); g.fill(); } }
      g.fillStyle = `rgba(229,72,77,${0.25 + 0.2 * Math.sin(t * 2)})`; g.beginPath(); g.arc(c, c, R, 0, 7); g.fill(); T('23:59:59', c, 92, 34, '#ffd23f'); }
    if (i === 8) { g.fillStyle = '#2f86c8'; g.beginPath(); g.arc(c, c + 30, 120, 0, 7); g.fill(); g.fillStyle = '#57b85a'; for (const [x, y, rx, ry] of [[-40, -30, 46, 30], [40, 20, 38, 50], [-20, 60, 30, 18]]) { g.beginPath(); g.ellipse(c + x, c + 30 + y, rx, ry, 0.4, 0, 7); g.fill(); }
      g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.beginPath(); g.moveTo(c + 70, c - 70); g.lineTo(c + 70, c - 140); g.stroke(); g.lineWidth = 7; for (let k = 0; k < 3; k++) { const a = t * 2.5 + k * 2.094; g.beginPath(); g.moveTo(c + 70, c - 140); g.lineTo(c + 70 + Math.cos(a) * 34, c - 140 + Math.sin(a) * 34); g.stroke(); }
      g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(c - 110, c - 120, 26, 0, 7); g.fill(); const cols = ['#6a2c91', '#e6007e', '#1fb5ad', '#8cc63f', '#ffc93c']; cols.forEach((cl, k) => { g.strokeStyle = cl; g.lineWidth = 6; g.beginPath(); g.arc(c, c + 30, 150 + k * 9, -P * 0.95 + k * 0.2, -P * 0.95 + k * 0.2 + P * 0.9 * Math.min(1, u * 2)); g.stroke(); }); T('CUIDEMOS LA CASA COMÚN', c, c + 200, 22); }
    g.restore(); g.globalAlpha = 1;
    // borde de la cúpula con los gajos del domo
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1.5; for (let k = 0; k < 15; k++) { const a = k * 2 * P / 15; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a) * R, c + Math.sin(a) * R); g.stroke(); }
    for (const r of [0.33, 0.62, 0.86]) { g.beginPath(); g.arc(c, c, R * r, 0, 7); g.stroke(); }
    g.strokeStyle = '#26262b'; g.lineWidth = 8; g.beginPath(); g.arc(c, c, R, 0, 7); g.stroke();
  }
}
