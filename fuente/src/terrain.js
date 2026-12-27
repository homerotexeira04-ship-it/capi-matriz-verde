// Relieve analítico del diorama y posiciones clave de los cinco sectores.
import { clamp, lerp, smooth, fbm, distPoly } from './util.js';
import { RX, RZ0, railNear, railY } from './rail.js';
const _rn = {};

// Diorama "como en la realidad": el río Uruguay corre de norte a sur por el oeste; la represa de Salto Grande lo cruza
// al norte (lago arriba), Salto queda en la orilla oriental y Concordia (Argentina) enfrente, en la occidental.
// La maqueta era un cuadrado de 520 × 520. El norte nuevo (el lago de Salto Grande) suma 145 filas de la misma grilla del
// relieve, así todo lo que ya estaba queda exactamente en su lugar.
export const VIEJO_N = -150;
export const B = { minX: -230, maxX: 290, minZ: VIEJO_N - 145 * 520 / 289, maxZ: 370 };
// Ampliación de la maqueta (todo lo nuevo queda al este de x 130 o al sur de z 210, así lo de antes no se mueve):
// la Cuchilla de Haedo con sus cerros chatos de basalto (noreste), los Potreros de Arerunguá con su arroyo y su monte de
// quebrada (este), las Termas y el río Daymán, que desemboca en el río Uruguay (sur)
export const B1 = { maxX: 130, maxZ: 210 };
export const MESAS = [[198, -106, 22, 11], [254, -56, 18, 9], [240, -128, 13, 7], [170, -44, 11, 5.5], [262, 10, 12, 6],
  [212, -196, 17, 9], [262, -226, 19, 11], [206, -342, 18, 9], [262, -374, 16, 8]];   // x, z, radio, altura
export const ARROYO = [[288, -86], [262, -40], [226, -14], [196, 22], [186, 62], [198, 106], [218, 148], [210, 196], [184, 236], [166, 272], [150, 300]];
export const DAYMAN = [[300, 324], [262, 312], [220, 318], [176, 304], [130, 314], [84, 326], [36, 318], [-10, 330], [-52, 326], [-100, 334]];
export const TAJAMAR = [160, 122, 9];
export const ESTACION = [-78.9, 111];                // andén de la estación de Salto, junto al río (la vía está en rail.js)
export const newMask = (x, z) => Math.max(smooth(124, 140, x), smooth(204, 218, z));
// Área original: se usa para sembrar la flora de siempre en los mismos lugares
export const B0 = { minX: -125, maxX: 110, minZ: -110, maxZ: 125 };
export const LAND = 2, PLATEAU = 6, RES = 5, CITY_Y = 2.15;
// Represa (de orilla a orilla) y desplazamientos de los sectores que se mudaron (se construyen con sus coordenadas de antes)
export const DAM_Z = -100, HYDRO_OFF = [-114, -45], SOLAR_OFF = [80, 0], MUSEO_OFF = [-114, 2];

// Arroyo al norte de la ciudad (antes era un canal): nace en la meseta y desemboca en el río
export const CHANNEL = [[12, -44], [-2, -36], [-28, -29], [-66, -26], [-104, -25]];
export const HILLS = [[52, -28, 6], [72, -36, 7], [90, -12, 6.5], [66, -4, 5.5], [86, 16, 6]];

export const POS = {
  plaza: [-44, 44], stage: [-44, 32.6], fest: [-44, 36.6], substation: [-20, 20], terminal: [-20, 62], tower: [-36, 20],
  mateo: [34, 25], valeria: [-20, 27.8], lucia: [-14.3, 66.3],
  windT: HILLS.map(h => [h[0], h[1]]), windTx: [48, 8],
  dam: { x0: -161, x1: -90, z0: -103, z1: -97, top: 6.6 },
  gates: [-132.66, -127.82, -122.98, -118.14], turbs: [-108.5, -104, -99.5, -95],
  solar: [[6, -68], [21, -68], [6, -87], [21, -87]],
  inverter: [13.5, -77.5], batYard: [37, -69], batConsole: [37, -60.2],
  boiler: [60, 63], chips: [48, 58], bioSub: [73, 56],
  bridge: { x: -46, z0: -42, z1: -12 },
  stops: [[-24, 73.4, 'Terminal del Bulevar'], [-44, 52.3, 'Plaza Artigas'], [-66, -103.6, 'Represa de Salto Grande'], [38.5, 13.5, 'Parque Eólico'], [28, -56.2, 'Parque Solar'], [40.5, 60, 'Planta de Biomasa'],
    [-56, -3.2, 'Barrio Norte'], [-86.4, 52.6, 'Puerto'], [12, 0.4, 'Barrio Jardín'], [-79.5, -55.6, 'Energimundo']],
  // Ciudad ampliada
  norte: { z: 6, xs: [-68, -52, -36, -20] }, hospital: [-68, 6], escuela: [-52, 6], mercado: [-36, 6],
  // Centro según el plano real: el teatro al oeste, cerca de la Plaza 33; la Plaza Artigas (la principal) con la catedral al este
  teatro: [-68, 34], plaza33: [-68, 48], artigas: [-44, 44], catedral: [-20, 48], plazoleta: [-4, 48], cancha: [-6, -15],
  // Puerto de Salto en la costanera oeste: muelle hacia el oeste, escollera con faro y, enfrente, el muelle de Concordia
  puerto: [-89.5, 41.2], muelle: { z: 47.5, x0: -96, x1: -117 }, faro: [-107.5, 62.5], orilla: { z: 47.5, x0: -149, x1: -164 },
  startCapi: [-31.2, 31.4],
  // Energimundo, en la margen oriental de la represa (armado a partir de fotos del lugar)
  museo: { x0: -86, x1: -4, z0: -98, z1: -50 }, edificio: { x0: -31.5, x1: -9.5, z0: -84.6, z1: -75.4 },
  crono: [-8.5, -91.0], domo: [-35, -89.5], portal: [-55, -53.4], escenario: { x0: -58.2, x1: -55.2, z0: -89.5, z1: -83.5 }
};

// Zonas planas (sin ondulación) con borde difuminado: [x0, x1, z0, z1]
const FLAT = [[-90, 24, -12, 104], [-90, -62, 92, 150], [40, 82, 50, 72], [50, 78, 79, 94], [42, 56, 2, 14], [-52, -40, -48, -8], [27, 41, 19, 31], [2, 44, -32, 10], [-18, 6, -24, -6], [-16, 50, -110, -54], [-94, -34, -112, -46], [-48, -2, -106, -64]];
function flatMask(x, z) {
  let m = 0;
  for (const r of FLAT) {
    const d = Math.min(x - r[0], r[1] - x, z - r[2], r[3] - z);
    m = Math.max(m, smooth(-6, 2, d));
  }
  return m;
}

// ---------- El norte: el lago de Salto Grande, de la represa a Belén ----------
// Orillas del lago al norte de la maqueta vieja, por puntos [z, x], unidos con una curva suave. Las distancias están
// comprimidas: en la realidad Constitución queda a unos 40 km de la represa y Belén a unos 90 km de Salto.
const ORILLA_E = [[-128, -91], [-140, -91.6], [-152, -90], [-166, -76], [-182, -66], [-198, -70], [-214, -80], [-232, -81], [-248, -70], [-264, -50], [-282, -32], [-298, -26], [-314, -34], [-332, -58], [-350, -80], [-372, -90], [-392, -88], [-412, -78], [-424, -72]];
const ORILLA_O = [[-120, -196], [-140, -195], [-160, -201], [-200, -206], [-240, -200], [-280, -194], [-310, -194], [-340, -204], [-380, -208], [-412, -202], [-424, -200]];
export const ARAPEY = [[-40, -298], [-14, -299], [10, -300], [42, -291], [78, -297], [112, -285], [150, -293], [196, -281], [240, -289], [300, -277]];
export const ISLAS = [[-112, -204, 11], [-108, -236, 8.5], [-150, -252, 7], [-134, -344, 11]];   // x, z, radio
export const PUEBLO = [-170, -289, 24, 18];   // la vieja Federación, bajo el agua: centro y medio lado
const _curva = pts => { const T = new Float32Array(640), S = new Float32Array(640);   // tabla cada medio metro, de z = -424 a -105
  const P = pts.slice().sort((a, b) => a[0] - b[0]), at = z => { let i = 0; while (i < P.length - 2 && P[i + 1][0] < z) i++; const [z0, x0] = P[i], [z1, x1] = P[i + 1], t = clamp((z - z0) / (z1 - z0), 0, 1), h = z1 - z0;
    const m = k => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * x0 + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * x1 + (t3 - t2) * h * m(i + 1); };
  for (let i = 0; i < 640; i++) T[i] = at(-424 + i / 2); for (let i = 0; i < 640; i++) { const a = T[Math.max(0, i - 1)], b = T[Math.min(639, i + 1)]; S[i] = 1 / Math.hypot(1, b - a); } return { T, S }; };
let _E = null, _O = null; const _lee = (A, z) => { const f = clamp((z + 424) * 2, 0, 638.999), i = Math.floor(f); return lerp(A[i], A[i + 1], f - i); };
export const norteK = z => smooth(-150, -166, z);   // 0 en la maqueta vieja, 1 en el norte
// Nivel del lago: baja en la misión de la gran bajante
export const LAGO = { y: 5 };

// Orilla oriental del río Uruguay (Salto): positivo = tierra uruguaya
const eastV = z => -90 + 2.5 * Math.sin(z * 0.05) - 5 * Math.exp(-(((z - DAM_Z) / 10) ** 2));   // estribo de la represa
export const eastBank = z => { if (z >= -150) return eastV(z); _E = _E || _curva(ORILLA_E); return lerp(eastV(z), _lee(_E.T, z), norteK(z)); };
export function coastD(x, z) { return (x - eastBank(z)) * (z >= -150 ? 1 : lerp(1, _lee(_E.S, z), norteK(z))); }
// Orilla occidental (Concordia, Argentina): positivo = tierra argentina. Al norte de la represa el lago se ensancha hacia el oeste.
const westV = z => -158 + 3 * Math.sin(z * 0.035 + 1) + 1.6 * Math.sin(z * 0.11) - 40 * smooth(DAM_Z - 4, DAM_Z - 24, z);
export const westBank = z => { if (z >= -150) return westV(z); _O = _O || _curva(ORILLA_O); return lerp(westV(z), _lee(_O.T, z), norteK(z)); };
export function westD(x, z) { return westBank(z) - x; }
export const farD = westD;
export const channelD = (x, z) => distPoly(x, z, CHANNEL);
export function resInside() { return -99; }   // ya no hay embalse aparte: el lago es el propio río
export const inLake = (x, z) => z < DAM_Z - 3 && x < eastBank(z) + 6 && x > westBank(z) - 6;
export function landAdd(x, z) {
  const fm = flatMask(x, z);
  let hill = 0;
  for (const [hx, hz, a] of HILLS) { const dx = x - hx, dz = z - hz; hill += a * Math.exp(-(dx * dx + dz * dz) / 340); }
  const nk = norteK(z);
  if (nk > 0) {   // el norte: lomas suaves lejos de la orilla, y parejo donde hay pueblos
    const pl = 1 - planoN(x, z), lo = (fbm(x * 0.02 + 11, z * 0.02 - 5) - 0.42) * 9 * smooth(8, 60, x - eastBank(z)) * pl + (fbm(x * 0.07 + 40, z * 0.07 + 40) - 0.5) * 1.1 * pl;
    const viejo = nk < 1 ? landViejo(x, z, fm, hill) : 0; return lerp(viejo, PLATEAU - LAND + 0.35 + Math.max(-0.1, lo), nk);
  }
  return landViejo(x, z, fm, hill);
}
// Zonas parejas del norte: Parque del Lago, Constitución, Belén, Termas del Arapey y la ribera de Federación
export const LLANOS = [[-60, -28, -190, -154], [-68, -20, -252, -208], [-78, -28, -402, -352], [120, 182, -274, -230], [-230, -196, -330, -262]];
function planoN(x, z) { let m = 0; for (const r of LLANOS) m = Math.max(m, smooth(-9, 1, Math.min(x - r[0], r[1] - x, z - r[2], r[3] - z))); return m; }
function landViejo(x, z, fm, hill) {
  const east = smooth(22, 44, x);
  const rough = hill + east * (1.0 * Math.sin(x * 0.11 + 1) * Math.cos(z * 0.09) + 0.9) + (fbm(x * 0.06 + 40, z * 0.06 + 40) - 0.5) * 1.6;
  return (PLATEAU - LAND) * smooth(-36, -54, z) + rough * (1 - fm);
}
// Bases niveladas: el terreno se aplana suave alrededor de lo que necesita piso parejo, para que el pasto no tape
// la base del dron, las cuadrículas de excavación, el patio de la bodega, el packing ni la sala de turbinas en corte.
// [x0, x1, z0, z1, borde]: adentro queda a la altura del centro; en el borde se funde con el relieve.
export const LEVEL = [[39.5, 55, -55.5, -44.5, 5], [-24, -1, 224.5, 257.5, 5], [22.5, 46, 110.5, 123, 4], [-84.4, -78.2, -88.5, -73.5, 3], [-86, -73, -70.2, -60, 3],   // estacionamiento del ómnibus de excursión, al borde de la barranca
 
  ...[[-80, -131], [-87.4, 222], [-60, -43], [230, 120], [182, 80], [-35, 290]].map(([x, z]) => [x - 3, x + 3.2, z - 2.6, z + 2.6, 3])];   // las cuadrículas de la Expedición arqueológica
const _lvH = [];
export function terrainH(x, z) {
  let h = terrainBase(x, z);
  for (let i = 0; i < LEVEL.length; i++) {
    const [x0, x1, z0, z1, f] = LEVEL[i], dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1); if (dx > f || dz > f) continue;
    const d = Math.hypot(dx, dz); if (d >= f) continue;
    if (_lvH[i] == null) _lvH[i] = terrainBase((x0 + x1) / 2, (z0 + z1) / 2);
    h = lerp(h, _lvH[i], smooth(f, 0, d));
  }
  return h;
}
function terrainBase(x, z) {
  if (z < -166) return terrainNorte(x, z);
  if (z < -150) return lerp(terrainVieja(x, z), terrainNorte(x, z), norteK(z));
  return terrainVieja(x, z);
}
function terrainVieja(x, z) {
  const d = coastD(x, z);
  let h = lerp(-3.2, LAND + landAdd(x, z), smooth(-5, 2.5, d));
  const fd = westD(x, z);
  if (fd > -6) {   // Argentina: barranca baja frente a la ciudad y meseta al lado de la represa
    const ar = LAND + 0.25 + smooth(14, 30, fd) * 2.2 + (fbm(x * 0.05 + 7, z * 0.05) - 0.5) * 0.9 * smooth(6, 14, fd) + (PLATEAU + 0.4 - LAND) * smooth(DAM_Z + 24, DAM_Z + 6, z);
    h = Math.max(h, lerp(-3.2, ar, smooth(-5, 2.5, fd)));
  }
  if (z < DAM_Z - 2 && d < 3 && fd < 3) h = Math.max(h, 1.0);   // fondo del lago (arriba de la represa)
  const nm = newMask(x, z); if (nm > 0 && d > -6) h = ampliacion(x, z, h, nm);
  if (h > 0.5 && Math.abs(x - RX) < 4 && z > RZ0 - 4) { const rn = railNear(x, z, _rn); if (rn.d < 4) h = lerp(h, railY(rn.s) - 0.3, smooth(4, 1.6, rn.d)); }   // terraplén de la vía
  const dc = channelD(x, z), hw = lerp(3.5, 7.5, smooth(12, -12, x)) + 1.5 * smooth(-50, -100, x);   // angosto en la naciente, ancho en la desembocadura
  if (dc < hw + 4.5 && z > -60) h = Math.min(h, lerp(-2.6, h, smooth(hw, hw + 4.5, dc)));
  return h;
}
// Lago, islas, playas y río Arapey. El agua está a 5; las orillas son más tendidas que las del río, con playa.
export const aguaN = (x, z) => distPoly(x, z, ARAPEY);
function terrainNorte(x, z) {
  const d = coastD(x, z), fd = westD(x, z), nm = newMask(x, z);
  let h = lerp(1.0, LAND + landAdd(x, z), smooth(-11, 5.5, d));
  if (fd > -13) h = Math.max(h, lerp(1.0, LAND + 4.7 + (fbm(x * 0.05 + 7, z * 0.05) - 0.5) * 0.9 * smooth(6, 14, fd) + smooth(16, 30, fd) * 1.2, smooth(-10, 4, fd)));
  if (d < 0 && fd < 0) {
    for (const [ix, iz, r] of ISLAS) { const q = Math.hypot(x - ix, z - iz) + (fbm(x * 0.12 + ix, z * 0.12) - 0.5) * 5; if (q < r + 8) h = Math.max(h, lerp(1.0, 6.5 + 0.5 * smooth(r - 2, 0, q), smooth(r + 7, r - 3, q))); }
    const [px, pz, a, b] = PUEBLO, m = smooth(-9, 1, Math.min(a - Math.abs(x - px), b - Math.abs(z - pz))); if (m > 0) h = Math.max(h, lerp(1.0, 3.35, m));   // el bajo donde estaba el pueblo
    h += (fbm(x * 0.06 - 9, z * 0.06) - 0.5) * 0.5 * smooth(2.4, 1.2, h);
  }
  if (nm > 0 && d > 6) h = ampliacion(x, z, h, nm);
  if (d > 8) h = Math.max(h, 5.75);
  const da = distPoly(x, z, ARAPEY), hw = lerp(6, 12.5, smooth(150, -20, x)) + 1.6 * Math.sin(x * 0.09); if (da < hw + 11 && x > -46) h = Math.min(h, lerp(1.4, h, smooth(hw - 2, hw + 10, da)));
  return h;
}
// Relieve de la ampliación: cerros chatos de basalto, pradera ondulada, quebrada del arroyo, tajamar y río Daymán
export function ampliacion(x, z, h, nm) {
  if (h > 0.5) {
    let add = (fbm(x * 0.025 + 3, z * 0.025 - 7) - 0.5) * 3 * smooth(140, 190, x);   // cuchillas suaves hacia el este
    for (const [mx, mz, r, a] of MESAS) {   // cerro chato: cima plana y ladera de piedra empinada (la cuesta basáltica)
      const d = Math.hypot(x - mx, z - mz) - r * 0.28 * (fbm(x * 0.045 + mx, z * 0.045) - 0.5) * 2;
      add += a * smooth(r + 8, r, d) + 0.6 * smooth(r, r - 6, d) * (fbm(x * 0.2, z * 0.2) - 0.5);
    }
    h += add * nm;
  }
  // arroyo: angosto, encajonado entre piedras arriba (quebrada) y más abierto en la pradera
  const da = distPoly(x, z, ARROYO), q = smooth(40, -60, z), aw = 2.2 + 1.3 * smooth(-40, 300, z);
  if (da < aw + 9) h = Math.min(h, lerp(-1.1, h, smooth(aw, aw + 3 + 6 * (1 - q), da)));
  const [tx, tz, tr] = TAJAMAR, dt = Math.hypot(x - tx, (z - tz) * 1.3);
  if (dt < tr + 3) h = Math.min(h, lerp(-0.9, h, smooth(tr - 3, tr + 2, dt)));
  // río Daymán: se ensancha hacia la desembocadura
  const dd = distPoly(x, z, DAYMAN), hw = lerp(5, 11, smooth(300, -100, x));
  if (dd < hw + 8) h = Math.min(h, lerp(-3, h, smooth(hw, hw + 7, dd)));
  return h;
}
// Nivel del agua: el lago de Salto Grande, elevado, al norte de la represa; río abajo, cota 0.
export const DEST = { water: null };   // los destinos de la Gira (lejos, al este) tienen sus propios niveles de agua
export const BND = { minX: B.minX, maxX: B.maxX, minZ: B.minZ, maxZ: B.maxZ };   // por dónde puede andar Capi (cambia en los viajes)
export function waterAt(x, z) { if (x > 1000 && DEST.water) return DEST.water(x, z); return z < VIEJO_N || (z < DAM_Z - 3 && x < eastBank(z) + 30) ? LAGO.y : 0; }

export const ZONES = [
  { id: 'haedo', area: true, name: 'Cuchilla de Haedo · cerros chatos', x: 210, z: -80, color: '#c9a27a', rect: [132, 290, -150, 0] },
  { id: 'arerungua', area: true, name: 'Potreros de Arerunguá', x: 220, z: 120, color: '#d4c36a', rect: [132, 290, 0, 236] },
  { id: 'dayman', area: true, name: 'Río Daymán', x: 90, z: 330, color: '#4cc9f0', rect: [-90, 290, 290, 370] },
  { id: 'rio', area: true, name: 'Río Uruguay', x: -124, z: 40, color: '#4cc9f0', rect: [-150, -90, -84, 370] },
  { id: 'campo', area: true, name: 'Campo salteño y naranjales', x: 40, z: 150, color: '#ff9f2a', rect: [-86, 130, 102, 210] },
  { id: 'ciudad', name: 'Ciudad de Salto', x: -36, z: 50, color: '#ffd166', rect: [-86, 22, 12, 102] },
  { id: 'hidro', name: 'Represa de Salto Grande', x: -124, z: -100, color: '#4cc9f0', rect: [-166, -56, -112, -84] },
  { id: 'campoN', area: true, name: 'Campo del norte', x: 20, z: -210, color: '#b5e48c', rect: [-90, 290, -412, -150] },
  { id: 'lago', area: true, name: 'Lago de Salto Grande', x: -150, z: -128, color: '#4cc9f0', rect: [-230, -56, -150, -112] },
  { id: 'arapey', area: true, name: 'Río Arapey', x: 70, z: -296, color: '#4cc9f0', rect: [-30, 290, -318, -268] },
  { id: 'aguas', area: true, name: 'Lago de Salto Grande', x: -140, z: -220, color: '#4cc9f0', rect: [-200, -62, -412, -150] },
  { id: 'eolica', name: 'Parque Eólico', x: 70, z: -12, color: '#e8f1f2' },
  { id: 'solar', name: 'Parque Solar y Baterías', x: 18, z: -80, color: '#ffb703', rect: [-18, 50, -112, -54] },
  { id: 'biomasa', name: 'Planta de Biomasa', x: 60, z: 62, color: '#90be6d' },
  { id: 'hidrogeno', name: 'Planta de Hidrógeno Verde', x: 64, z: 86, color: '#57e389', rect: [50, 78, 77, 96] },
  { id: 'norte', name: 'Barrio Norte y Costanera', x: -44, z: -3, color: '#f4a261', rect: [-86, 4, -24, 12] },
  { id: 'puerto', name: 'Puerto de Salto', x: -96, z: 50, color: '#5ad1ff', rect: [-120, -84, 30, 70] },
  { id: 'sur', name: 'Barrio Sur', x: -28, z: 118, color: '#f4a261', rect: [-42, -8, 97, 136] },
  { id: 'jardin', name: 'Barrio Jardín', x: 24, z: -10, color: '#b5e48c', rect: [4, 46, -34, 10] },
  { id: 'orilla', name: 'Concordia (Argentina)', x: -190, z: 40, color: '#9be7ff', rect: [-230, -152, -92, 370] },
  { id: 'museo', name: 'Energimundo', x: -67, z: -70, color: '#e6007e', rect: [-86, -48, -98, -49] },
  // al final: ganan sobre las áreas grandes que las rodean (campo, río Daymán, ciudad)
  { id: 'estacion', name: 'Estación del ferrocarril', x: -76, z: 112, color: '#ff8f5a', rect: [-86, -66, 96, 146] },
  { id: 'bodega', name: 'Bodega Harriague y viñedo', x: -30, z: 244, color: '#b03a5b', rect: [-68, -3, 220, 266] },
  { id: 'termas', name: 'Termas del Daymán', x: 40, z: 282, color: '#35c9d2', rect: [6, 100, 256, 301] },
  { id: 'quiroga', name: 'Casa Quiroga', x: -25, z: -53, color: '#c9a24a', rect: [-39, -11, -67, -39] },
  { id: 'campamento', name: 'Campamento arqueológico', x: -62, z: -124, color: '#c9a46a', rect: [-72, -50, -132, -116] },
  { id: 'drones', name: 'Base de drones', x: 46, z: -50, color: '#ff8f1f', rect: [38, 56, -57, -43] },
  { id: 'mirador', name: 'Mirador · lo que el agua tapó', x: -85, z: -139, color: '#5ad1ff', rect: [-92, -78, -146, -126] },
  // el norte
  { id: 'plago', name: 'Parque del Lago', x: -46, z: -172, color: '#5ad1ff', rect: [-72, -26, -192, -152] },
  { id: 'constitucion', name: 'Villa Constitución', x: -48, z: -230, color: '#ffd166', rect: [-84, -18, -254, -207] },
  { id: 'belen', name: 'Belén', x: -56, z: -378, color: '#f4a261', rect: [-94, -26, -410, -350] },
  { id: 'arapeyt', name: 'Termas del Arapey', x: 150, z: -252, color: '#35c9d2', rect: [118, 184, -276, -228] },
  { id: 'federacion', name: 'La vieja Federación (bajo el agua)', x: -170, z: -289, color: '#9be7ff', rect: [-198, -142, -312, -266] },
  { id: 'fedcosta', name: 'Costa de Federación (Argentina)', x: -212, z: -296, color: '#9be7ff', rect: [-230, -198, -334, -258] },
];
