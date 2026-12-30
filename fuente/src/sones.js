// Instrumentos, temas y efectos de las pistas y los juegos de las misiones. Todo se fabrica acá, por cuenta: cada instrumento
// se calcula una sola vez (cuerda pulsada, placas, caña, lengüeta, parche) y después se toca más agudo o más grave.
// Cada energía tiene su melodía y su color; cuanto mejor va el juego, más instrumentos se suman.
import { clamp } from './util.js';

const TAU = Math.PI * 2, mtof = m => 440 * Math.pow(2, (m - 69) / 12), azar = Math.random;

// ---------- fábrica de muestras ----------
// placas y campanas: [frecuencia relativa, volumen, segundos que dura]
const modal = (f, P, dur, golpe = 0, gb = 0.004) => ({ f, dur, hace(d, sr) { for (const [r, v, t] of P) { const w = TAU * f * r / sr, ph = azar() * 0.4, k = Math.exp(-1 / (t * sr / 4.6)); let e = v; if (f * r > sr * 0.45) continue; for (let i = 0; i < d.length; i++) { d[i] += e * Math.sin(w * i + ph); e *= k; } } if (golpe) { let e = golpe, l = 0; const k = Math.exp(-1 / (gb * sr)); for (let i = 0; i < d.length && e > 1e-4; i++) { l += (azar() * 2 - 1 - l) * 0.5; d[i] += l * e; e *= k; } } } });
// cuerda pulsada: un ruidito que da vueltas y se va suavizando
const cuerda = (f, dur, brillo, dec, pares = 1) => ({ f, dur, hace(d, sr) { for (let c = 0; c < pares; c++) { const N = sr / (f * (1 + (c - (pares - 1) / 2) * 0.0045)) - 0.72, n = Math.floor(N), fr = N - n, b = new Float32Array(n + 1), pu = Math.floor(n * 0.17); let l = 0; for (let i = 0; i <= n; i++) { l += (azar() * 2 - 1 - l) * brillo; b[i] = l; } const q = b.slice(); for (let i = 0; i <= n; i++) b[i] = q[i] - 0.8 * q[(i + pu) % (n + 1)]; let p = 0, z = 0; const g = Math.pow(0.001, 1 / (dec * f)); for (let i = 0; i < d.length; i++) { const a = b[p], s = b[(p + 1) % (n + 1)], y = a * fr + s * (1 - fr); z = y * 0.58 + z * 0.42; b[p] = z * g; d[i] += y; p = (p + 1) % (n + 1); } } } });
// sonido sostenido: armónicos, vibrato que llega de a poco y algo de aire
const caña = (f, dur, H, vib, aire, des = 0) => ({ f, dur, sos: 1, hace(d, sr) { let ph = 0, l = 0, l2 = 0, ph2 = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, v = 1 + vib * Math.sin(TAU * 5.1 * t) * clamp((t - 0.18) * 3, 0, 1); ph += TAU * f * v / sr; ph2 += TAU * f * v * (1 + des) / sr; let s = 0; for (let h = 0; h < H.length; h++) s += H[h] * (Math.sin(ph * (h + 1)) + (des ? Math.sin(ph2 * (h + 1)) : 0)); if (aire) { const r = azar() * 2 - 1; l += (r - l) * 0.34; l2 += (l - l2) * 0.08; s += (l - l2) * aire * (1 + 2.2 * Math.exp(-t * 26)); } d[i] = s; } } });
const parche = (f, baja, dur, ruido, P = [[1, 1], [1.59, 0.5], [2.14, 0.3], [2.65, 0.18]]) => ({ f, dur, hace(d, sr) { const ph = P.map(() => 0); let l = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, b = 1 + baja * Math.exp(-t * 34); let s = 0; P.forEach(([r, v], k) => { ph[k] += TAU * f * r * b / sr; s += v * Math.sin(ph[k]) * Math.exp(-t * (3.2 + k * 5) / dur); }); l += (azar() * 2 - 1 - l) * 0.55; d[i] = s + l * ruido * Math.exp(-t * 90); } } });
const soplo = (dur, a, b, dec, grano = 0) => ({ f: 440, dur, hace(d, sr) { let x = 0, y = 0, g = 1; for (let i = 0; i < d.length; i++) { const t = i / sr, r = azar() * 2 - 1; x += (r - x) * a; y += (x - y) * b; if (grano && azar() < grano / sr) g = 0.3 + azar() * 1.6; g *= 1 - (grano ? 34 / sr : 0); d[i] = (x - y) * Math.exp(-t * dec) * (grano ? g : 1); } } });
const FAB = {
  guitarra: cuerda(196, 1.7, 0.42, 1.5), charango: cuerda(392, 1.1, 0.75, 0.85, 2), bajo: cuerda(82.4, 1.4, 0.16, 1.1),
  marimba: modal(262, [[1, 1, 0.75], [3.93, 0.34, 0.2], [9.2, 0.12, 0.07]], 0.9, 0.25), cajita: modal(880, [[1, 1, 1.5], [2.76, 0.3, 0.7], [5.4, 0.16, 0.3]], 1.6, 0.06),
  quena: caña(523, 1.9, [1, 0.42, 0.2, 0.06, 0.03], 0.0065, 0.5), bandoneon: caña(262, 1.7, [1, 0.72, 0.62, 0.4, 0.34, 0.2, 0.17, 0.1, 0.08, 0.05], 0.0016, 0.03, 0.0032),
  pulso: { f: 220, dur: 0.7, hace(d, sr) { let p = 0, y = 0, z = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; p = (p + 220 / sr) % 1; const s = p < 0.42 ? 1 : -1, a = clamp(0.05 + 0.5 * Math.exp(-t * 13), 0, 1); y += (s - y) * a; z += (y - z) * a; d[i] = z * Math.exp(-t * 5.2); } } },
  piano: parche(92, 0.9, 0.42, 0.25), repique: parche(236, 0.35, 0.2, 0.5), chico: parche(372, 0.3, 0.14, 0.4), bombo: parche(58, 1.5, 0.5, 0.12, [[1, 1], [1.6, 0.2]]),
  palo: modal(1180, [[1, 1, 0.07], [2.4, 0.5, 0.04]], 0.12, 0.3, 0.002), maraca: soplo(0.09, 0.95, 0.35, 46), palma: soplo(0.16, 0.6, 0.12, 26, 260),
  // efectos
  chapa: modal(168, [[1, 0.8, 1.5], [1.48, 0.7, 1.2], [2.09, 0.62, 0.9], [2.92, 0.5, 0.7], [3.76, 0.42, 0.45], [5.13, 0.3, 0.3], [7.4, 0.2, 0.14]], 1.7, 0.9, 0.01), clinc: modal(1320, [[1, 1, 0.42], [2.32, 0.55, 0.3], [3.85, 0.35, 0.16]], 0.5, 0.2, 0.002),
  madera: modal(190, [[1, 1, 0.13], [2.2, 0.6, 0.08], [3.9, 0.35, 0.05]], 0.24, 0.9, 0.007), vidrio: modal(2100, [[1, 1, 0.24], [1.71, 0.5, 0.16], [2.9, 0.3, 0.1]], 0.3, 0.12, 0.001),
  tierra: soplo(0.26, 0.24, 0.03, 13, 190), hojas: soplo(0.5, 0.85, 0.24, 6, 70), agua: { f: 440, dur: 0.6, hace(d, sr) { for (let k = 0; k < 14; k++) { const a = Math.floor(azar() * 0.42 * sr), f = 380 + azar() * 900, n = Math.floor((0.05 + azar() * 0.08) * sr), v = 0.25 + azar() * 0.5; let p = 0; for (let i = 0; i < n && a + i < d.length; i++) { const u = i / n; p += TAU * f * (1 + u * 0.9) / sr; d[a + i] += v * Math.sin(p) * Math.sin(Math.PI * u) * (1 - u); } } } },
  tecla: { f: 440, dur: 0.12, hace(d, sr) { for (const [t0, v, f] of [[0, 0.7, 2300], [0.045, 1, 1500]]) { const a = Math.floor(t0 * sr); for (let i = 0; a + i < d.length; i++) { const t = i / sr; d[a + i] += v * (azar() * 2 - 1) * Math.exp(-t * 420) + v * 0.6 * Math.sin(TAU * f * t) * Math.exp(-t * 210); } } } },
  moneda: modal(1568, [[1, 1, 0.5], [1.335, 0.7, 0.45], [2.67, 0.3, 0.2]], 0.55, 0.05, 0.001)
};

// ---------- los temas ----------
// a: acordes [bajo, notas…]; m: melodía por compás [paso, nota, cuánto dura]; n: pasos por compás (16 o 12); b: bajo [paso, intervalo]
const Am = [45, 57, 60, 64], G = [43, 55, 59, 62], F = [41, 57, 60, 65], E7 = [40, 56, 59, 62], Dm = [50, 57, 62, 65], C = [48, 55, 60, 64], Em = [40, 55, 59, 64], D = [50, 57, 62, 66], A = [45, 57, 61, 64], Bm = [47, 54, 59, 62], Gm = [43, 58, 62, 67], Eb = [51, 58, 63, 67], Bb = [46, 58, 62, 65], Cm = [48, 55, 60, 63], D7 = [50, 54, 60, 66], A7 = [45, 55, 61, 64], B7 = [47, 57, 63, 66], G2 = [43, 55, 59, 62];
export const TEMAS = {
  viento: { bpm: 92, n: 16, voz: 'quena', vv: 0.2, sos: 0.92, ac: 'guitarra', av: 0.2, seg: 'guitarra', per: 'milonga', a: [Am, G, F, E7, Am, Dm, E7, Am], b: [[0, 0], [6, 7], [12, 12]], arp: [[2, 1], [4, 2], [6, 3], [8, 2], [10, 3], [12, 1], [14, 2]],
    m: [[[0, 76, 6], [6, 74, 2], [8, 72, 4], [12, 71, 2], [14, 69, 2]], [[0, 71, 6], [6, 74, 2], [8, 79, 7]], [[0, 77, 6], [6, 76, 2], [8, 72, 4], [12, 69, 4]], [[0, 71, 4], [4, 68, 4], [8, 71, 7]], [[0, 81, 6], [6, 79, 2], [8, 76, 4], [12, 72, 4]], [[0, 74, 3], [3, 77, 3], [6, 81, 6], [12, 77, 4]], [[0, 76, 4], [4, 74, 4], [8, 71, 4], [12, 68, 4]], [[0, 69, 12]]] },
  agua: { g: 1.5, bpm: 80, n: 12, voz: 'marimba', vv: 0.34, ac: 'guitarra', av: 0.15, seg: 'cajita', per: 'suave', a: [D, A, Bm, G, D, Em, A, D], b: [[0, 0], [6, 7]], arp: [[1, 1], [2, 2], [3, 3], [4, 2], [5, 1], [7, 2], [8, 3], [9, 2], [10, 3], [11, 1]],
    m: [[[0, 78, 4], [4, 81, 2], [6, 78, 3], [9, 74, 3]], [[0, 76, 4], [4, 73, 2], [6, 76, 6]], [[0, 74, 3], [3, 78, 3], [6, 83, 4], [10, 81, 2]], [[0, 79, 6], [6, 74, 3], [9, 71, 3]], [[0, 78, 2], [2, 81, 2], [4, 86, 5], [9, 81, 3]], [[0, 79, 4], [4, 76, 2], [6, 83, 6]], [[0, 81, 3], [3, 79, 3], [6, 76, 3], [9, 73, 3]], [[0, 74, 10]]] },
  sol: { g: 1.45, bpm: 104, n: 16, voz: 'charango', vv: 0.46, ac: 'charango', av: 0.13, seg: 'marimba', per: 'palmas', a: [C, F, C, G, Am, F, G, C], b: [[0, 0], [4, 7], [8, 12], [12, 7]], arp: [[2, 9], [3, 9], [6, 9], [10, 9], [11, 9], [14, 9]],
    m: [[[0, 76, 3], [3, 79, 3], [6, 84, 4], [10, 83, 2], [12, 79, 4]], [[0, 81, 6], [6, 79, 2], [8, 77, 4], [12, 76, 2], [14, 77, 2]], [[0, 79, 4], [4, 76, 4], [8, 72, 4], [12, 76, 4]], [[0, 74, 8], [8, 79, 3], [11, 81, 3], [14, 83, 2]], [[0, 84, 6], [6, 83, 2], [8, 81, 4], [12, 76, 4]], [[0, 77, 3], [3, 81, 3], [6, 84, 6], [12, 81, 4]], [[0, 83, 4], [4, 81, 2], [6, 79, 2], [8, 74, 4], [12, 77, 2], [14, 74, 2]], [[0, 72, 4], [4, 76, 2], [6, 79, 2], [8, 84, 8]]] },
  biomasa: { g: 1.5, bpm: 100, n: 16, voz: 'bandoneon', vv: 0.075, sos: 0.8, ac: 'guitarra', av: 0.13, seg: 'marimba', per: 'candombe', a: [Em, A7, Em, A7, C, D, Em, B7], b: [[0, 0], [3, 0], [6, 7], [10, 10], [12, 12]], arp: [[4, 9], [7, 9], [12, 9], [15, 9]],
    m: [[[0, 71, 2], [3, 74, 2], [6, 76, 5], [12, 74, 2], [14, 71, 2]], [[0, 73, 3], [3, 76, 3], [6, 79, 5], [12, 76, 4]], [[0, 83, 2], [3, 81, 2], [6, 79, 2], [8, 76, 5], [14, 74, 2]], [[0, 73, 5], [6, 69, 2], [8, 73, 7]], [[0, 72, 3], [3, 76, 3], [6, 79, 5], [12, 76, 4]], [[0, 78, 3], [3, 81, 3], [6, 78, 2], [8, 74, 7]], [[0, 76, 2], [2, 79, 2], [4, 83, 5], [10, 81, 2], [12, 79, 4]], [[0, 78, 4], [4, 75, 4], [8, 71, 7]]] },
  red: { bpm: 108, n: 16, voz: 'pulso', vv: 0.2, ac: 'pulso', av: 0.075, seg: 'cajita', per: 'maquina', a: [Gm, Eb, Bb, F, Gm, Cm, D7, Gm], b: [[0, 0], [3, 0], [6, 12], [8, 0], [11, 7], [14, 12]], arp: [[0, 1], [2, 2], [4, 3], [6, 2], [8, 1], [10, 2], [12, 3], [14, 2]],
    m: [[[0, 79, 3], [3, 77, 1], [4, 79, 4], [8, 82, 4], [12, 79, 4]], [[0, 75, 7], [8, 79, 4], [12, 82, 4]], [[0, 86, 6], [6, 84, 2], [8, 82, 7]], [[0, 81, 4], [4, 77, 4], [8, 72, 4], [12, 77, 4]], [[0, 74, 2], [2, 79, 2], [4, 82, 2], [6, 86, 6], [12, 82, 4]], [[0, 84, 6], [6, 79, 2], [8, 75, 7]], [[0, 78, 4], [4, 81, 4], [8, 84, 4], [12, 81, 4]], [[0, 79, 12]]] },
  noche: { g: 1.4, bpm: 70, n: 12, voz: 'cajita', vv: 0.2, ac: 'guitarra', av: 0.12, seg: 'quena', per: 'grillo', a: [Dm, Bb, F, C, Dm, Gm, A7, Dm], b: [[0, 0], [6, 7]], arp: [[2, 1], [4, 2], [6, 3], [8, 2], [10, 1]],
    m: [[[0, 77, 4], [4, 76, 2], [6, 74, 6]], [[0, 74, 3], [3, 77, 3], [6, 82, 6]], [[0, 81, 6], [6, 77, 3], [9, 72, 3]], [[0, 76, 8], [8, 79, 4]], [[0, 81, 4], [4, 86, 2], [6, 81, 3], [9, 77, 3]], [[0, 79, 6], [6, 82, 3], [9, 79, 3]], [[0, 76, 3], [3, 73, 3], [6, 81, 6]], [[0, 74, 12]]] },
  dia: { g: 1.5, bpm: 108, n: 16, voz: 'marimba', vv: 0.34, ac: 'charango', av: 0.11, seg: 'quena', per: 'palmas', a: [G2, Em, C, D, G2, Em, D, G2], b: [[0, 0], [8, 7]], arp: [[4, 9], [12, 9], [14, 9]],
    m: [[[0, 79, 2], [4, 83, 2], [8, 86, 2], [10, 83, 2], [12, 79, 4]], [[0, 76, 2], [4, 79, 2], [8, 83, 4], [12, 81, 2], [14, 79, 2]], [[0, 84, 3], [3, 83, 1], [4, 79, 4], [8, 76, 4], [12, 72, 4]], [[0, 74, 2], [4, 78, 2], [8, 81, 8]], [[0, 83, 2], [2, 84, 2], [4, 86, 4], [8, 91, 4], [12, 86, 4]], [[0, 88, 3], [3, 86, 1], [4, 83, 4], [8, 79, 8]], [[0, 81, 4], [4, 78, 4], [8, 74, 2], [10, 76, 2], [12, 78, 4]], [[0, 79, 8]]] },
  pico: { g: 1.4, bpm: 112, n: 16, voz: 'bandoneon', vv: 0.075, sos: 0.72, ac: 'pulso', av: 0.08, seg: 'marimba', per: 'candombe', a: [Dm, Dm, Bb, C, Dm, F, A7, Dm], b: [[0, 0], [2, 0], [4, 12], [6, 0], [8, 0], [10, 7], [12, 12], [14, 7]], arp: [[0, 1], [3, 2], [6, 3], [8, 1], [11, 2], [14, 3]],
    m: [[[0, 74, 2], [2, 77, 2], [4, 81, 4], [8, 79, 2], [10, 77, 2], [12, 74, 4]], [[0, 81, 6], [6, 82, 2], [8, 81, 4], [12, 77, 4]], [[0, 82, 4], [4, 77, 4], [8, 74, 4], [12, 77, 4]], [[0, 79, 6], [6, 76, 2], [8, 72, 4], [12, 76, 4]], [[0, 86, 6], [6, 84, 2], [8, 81, 7]], [[0, 84, 4], [4, 81, 4], [8, 77, 4], [12, 81, 4]], [[0, 76, 4], [4, 79, 4], [8, 85, 6], [14, 81, 2]], [[0, 86, 4], [4, 81, 4], [8, 74, 8]]] }
};
// percusión: [instrumento, pasos, volumen, desde qué momento del juego (0 a 1)]
const PER = {
  nada: [],
  milonga: [['bombo', [0, 6, 12], 0.34, 0.12], ['palo', [3, 6, 10, 14], 0.07, 0.4], ['maraca', [0, 2, 4, 6, 8, 10, 12, 14], 0.05, 0.6]],
  suave: [['maraca', [0, 2, 4, 6, 8, 10], 0.045, 0.2], ['bombo', [0, 6], 0.26, 0.4], ['palo', [3, 9], 0.06, 0.65]],
  palmas: [['palma', [4, 12], 0.16, 0.15], ['maraca', [0, 2, 3, 4, 6, 8, 10, 11, 12, 14], 0.05, 0.3], ['bombo', [0, 8, 10], 0.3, 0.45]],
  candombe: [['chico', [1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15], 0.1, 0], ['piano', [0, 6, 10], 0.32, 0.2], ['repique', [3, 7, 10, 14], 0.15, 0.45], ['palo', [0, 3, 6, 10, 12], 0.11, 0.1]],
  maquina: [['bombo', [0, 4, 8, 12], 0.3, 0.15], ['maraca', [2, 6, 10, 14], 0.07, 0.3], ['palo', [3, 11, 14], 0.07, 0.55]],
  grillo: [['maraca', [3, 9], 0.03, 0.2], ['palo', [6], 0.05, 0.5], ['bombo', [0], 0.2, 0.6]]
};

PER.huella = [['maraca', [0, 4, 8, 12], 0.05, 0.05], ['bombo', [0, 6, 12], 0.27, 0.3], ['palo', [3, 6, 10, 14], 0.07, 0.4], ['maraca', [2, 6, 10, 14], 0.05, 0.65]];
PER.andar = [['maraca', [2, 6, 10, 14], 0.05, 0.05], ['palo', [0, 3, 6, 10, 12], 0.05, 0.28], ['bombo', [0, 6, 8], 0.24, 0.3], ['chico', [1, 3, 5, 7, 9, 11, 13, 15], 0.05, 0.6], ['piano', [0, 6, 10], 0.22, 0.75]];

// ---------- la música del mapa y de la portada ----------
// Cinco partes de 8 compases que se combinan. Una vuelta entera dura más de dos minutos y la siguiente cambia de tono y de instrumentos,
// así acompaña sin cansar a quien pasa el día al lado de la pantalla.
const Am7 = [45, 57, 60, 64], Bdis = [47, 57, 62, 65], Bajo3 = [[0, 0], [6, 7], [8, 12], [12, 7]], Punteo = [[2, 1], [4, 2], [6, 3], [8, 2], [10, 3], [12, 1], [14, 2]], Rasgo = [[4, 9], [7, 9], [12, 9], [14, 9]];
export const PARTES = {
  // el tema de Capi
  capi: { a: [Am7, Dm, G, C, F, Dm, E7, Am], b: Bajo3, arp: Punteo, per: 'andar',
    m: [[[0, 76, 5], [8, 72, 3], [12, 74, 3]], [[0, 77, 5], [6, 74, 2], [8, 69, 6]], [[0, 74, 3], [4, 71, 3], [8, 67, 3], [12, 71, 3]], [[0, 72, 6], [8, 76, 7]], [[0, 69, 5], [6, 72, 2], [8, 76, 3], [12, 77, 3]], [[0, 74, 6], [8, 77, 3], [12, 81, 3]], [[0, 76, 5], [6, 80, 2], [8, 83, 3], [12, 80, 3]], [[0, 81, 12]]] },
  // la ciudad de día: más clara
  ciudad: { a: [C, G, Am, Em, F, C, D7, G], b: [[0, 0], [4, 7], [8, 12], [12, 7]], arp: Rasgo, per: 'palmas',
    m: [[[0, 79, 3], [3, 76, 3], [6, 72, 2], [8, 76, 6], [14, 77, 2]], [[0, 79, 6], [6, 74, 2], [8, 71, 4], [12, 74, 4]], [[0, 72, 3], [3, 76, 3], [6, 81, 6], [12, 79, 4]], [[0, 79, 8], [8, 76, 3], [11, 74, 3], [14, 71, 2]], [[0, 72, 3], [3, 77, 3], [6, 81, 6], [12, 84, 4]], [[0, 83, 2], [2, 84, 2], [4, 79, 4], [8, 76, 8]], [[0, 78, 4], [4, 81, 4], [8, 84, 4], [12, 81, 4]], [[0, 83, 3], [3, 81, 3], [6, 79, 10]]] },
  // milonga de campo
  campo: { a: [Am, E7, Am, A7, Dm, Am, E7, Am], b: [[0, 0], [6, 7], [12, 12]], arp: Punteo, per: 'huella',
    m: [[[0, 69, 2], [2, 72, 2], [4, 76, 8], [12, 74, 2], [14, 72, 2]], [[0, 71, 4], [4, 74, 4], [8, 80, 6], [14, 76, 2]], [[0, 72, 6], [6, 71, 2], [8, 69, 8]], [[0, 73, 4], [4, 76, 4], [8, 79, 8]], [[0, 77, 6], [6, 76, 2], [8, 74, 8]], [[0, 76, 6], [6, 74, 2], [8, 72, 8]], [[0, 74, 3], [3, 72, 3], [6, 71, 4], [10, 68, 6]], [[0, 69, 12]]] },
  // candombe: la marimba pregunta y se contesta
  tambor: { a: [Dm, G, C, F, Bdis, E7, Am, Am], b: [[0, 0], [3, 0], [6, 7], [12, 12]], arp: Rasgo, per: 'candombe',
    m: [[[0, 81, 2], [3, 81, 2], [6, 77, 3], [10, 74, 2], [12, 77, 4]], [[0, 79, 2], [3, 77, 2], [6, 74, 6], [12, 71, 4]], [[0, 79, 2], [3, 79, 2], [6, 76, 3], [10, 72, 2], [12, 76, 4]], [[0, 77, 2], [3, 76, 2], [6, 72, 6], [12, 69, 4]], [[0, 74, 2], [3, 77, 2], [6, 81, 4], [10, 79, 2], [12, 77, 4]], [[0, 76, 2], [3, 80, 2], [6, 83, 6], [12, 80, 4]], [[0, 81, 3], [3, 84, 3], [6, 81, 4], [10, 79, 2], [12, 76, 4]], [[0, 81, 10]]] },
  // el río: casi todo aire
  rio: { a: [F, G, Am, Am, F, G, E7, E7], b: [[0, 0], [8, 7]], arp: [[4, 1], [6, 2], [10, 3], [12, 2]], per: null,
    m: [[[0, 81, 8], [8, 84, 8]], [[0, 83, 12]], [[0, 76, 8], [8, 81, 8]], [[8, 88, 6]], [[0, 84, 8], [8, 81, 8]], [[0, 79, 8], [8, 74, 8]], [[0, 80, 12]], [[4, 76, 4], [8, 80, 4], [12, 83, 4]]] }
};
// orden: [parte, quién canta, quién acompaña, segunda voz]
const FORMAS = {
  dia: { bpm: 92, g: 1, v: [[['capi', 'marimba', 'guitarra', 'cajita'], ['ciudad', 'charango', 'charango', 'marimba'], ['campo', 'quena', 'guitarra', 'guitarra'], ['tambor', 'marimba', 'charango', 'charango'], ['rio', 'cajita', 'guitarra', 'quena'], ['capi', 'bandoneon', 'guitarra', 'marimba'], ['ciudad', 'quena', 'charango', 'charango']],
    [['campo', 'bandoneon', 'guitarra', 'guitarra'], ['capi', 'quena', 'guitarra', 'charango'], ['tambor', 'charango', 'charango', 'marimba'], ['ciudad', 'marimba', 'charango', 'quena'], ['rio', 'quena', 'guitarra', 'cajita'], ['capi', 'guitarra', 'guitarra', 'cajita']]], tr: [0, 2, -2, 3] },
  noche: { bpm: 78, g: 0.85, lejos: 1, v: [[['campo', 'guitarra', 'guitarra', 'cajita'], ['rio', 'cajita', 'guitarra', 'quena'], ['capi', 'quena', 'guitarra', 'cajita'], ['rio', 'quena', 'guitarra', 'cajita']]], tr: [0, -2, 3] },
  portada: { bpm: 76, g: 0.9, lejos: 1, v: [[['capi', 'guitarra', 'guitarra', 'cajita'], ['rio', 'cajita', 'guitarra', 'quena'], ['campo', 'quena', 'guitarra', 'cajita'], ['ciudad', 'marimba', 'guitarra', 'cajita'], ['rio', 'quena', 'guitarra', 'cajita'], ['capi', 'cajita', 'guitarra', 'quena']]], tr: [0, 3, -2] }
};
const VOLV = { quena: 0.13, marimba: 0.52, cajita: 0.27, guitarra: 0.5, charango: 0.62, bandoneon: 0.085 }, VOLA = { guitarra: 0.17, charango: 0.11 };

export class Sones {
  constructor(au) { this.au = au; this.b = {}; this.cola = Object.keys(FAB); this.lz = new Map(); this.ult = {}; this.step = 0; this.k = 0; }
  // una muestra por cuadro: así prepararlas no se nota
  prepara(todo) { const c = this.au.ctx; if (!c || (!todo && this.eco) || (!todo && (this.pq = (this.pq || 0) + 1) % 12)) return; while (this.cola.length) { this.hace(this.cola.shift()); if (!todo) return; } if (!this.eco) this.sala(); }
  hace(n) {
    if (this.b[n]) return this.b[n]; const c = this.au.ctx, q = FAB[n], sr = c.sampleRate, L = Math.floor(q.dur * sr), B = c.createBuffer(1, L, sr), d = B.getChannelData(0); q.hace(d, sr); let m = 0; for (let i = 0; i < L; i++) m = Math.max(m, Math.abs(d[i])); const g = 0.9 / (m || 1), fin = Math.floor(Math.min(0.05, q.dur * 0.2) * sr);
    for (let i = 0; i < L; i++) d[i] *= g * (i > L - fin ? (L - i) / fin : 1); return this.b[n] = B;
  }
  // la sala: un eco corto y suave para que los instrumentos suenen en un mismo lugar
  sala() { const c = this.au.ctx, sr = c.sampleRate, n = Math.floor(sr * 1.1), B = c.createBuffer(2, n, sr); for (let k = 0; k < 2; k++) { const d = B.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { const t = i / n; l += (azar() * 2 - 1 - l) * (0.7 - 0.55 * t); d[i] = l * Math.pow(1 - t, 3.2) * (i < sr * 0.012 ? 0 : 1); } } const v = this.eco = c.createConvolver(); v.buffer = B; const g = c.createGain(); g.gain.value = 0.28; v.connect(g); g.connect(this.au.master); this.ecoM = c.createGain(); this.ecoM.gain.value = 0.34; this.ecoM.connect(v); }
  // toca una muestra: r es cuánto más agudo, t el momento (del reloj de audio)
  da(n, t, v, r = 1, o = {}) {
    const c = this.au.ctx, B = this.hace(n); if (!B || v < 0.002) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = B; s.playbackRate.value = r; const D = B.duration / r, dur = Math.min(D, o.dur || D);
    g.gain.setValueAtTime(o.at ? 0.0001 : v, t); if (o.at) g.gain.linearRampToValueAtTime(v, t + o.at); if (dur < D) { g.gain.setValueAtTime(v, Math.max(t + (o.at || 0), t + dur - (o.su || 0.04))); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.05); }
    s.connect(g); let f = g; if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(o.pan, -1, 1); g.connect(p); f = p; } f.connect(o.a || this.au.sfx); if (o.eco && this.eco) { const e = c.createGain(); e.gain.value = o.eco; f.connect(e); e.connect(this.eco); } s.start(t); s.stop(t + dur + 0.06);
  }
  nota(n, m, t, v, o) { this.da(n, t, v, mtof(m) / FAB[n].f, o); }

  // ---------- música ----------
  // un paso del tema: k va de 0 a 1 según cómo viene el juego; capa: 0 tarjeta, 1 jugando, 2 ganó
  paso(T, s, t, sd, k, capa, voz) {
    const N = T.n, bar = Math.floor(s / N) % 8, st = s % N, vuelta = Math.floor(s / (N * 8)), ch = T.a[bar], M = this.au.music, bu = { a: M, eco: 0.3 }, j = capa > 0, w = capa === 2 ? 1 : k, vg = T.g || 1;
    // acompañamiento
    for (const [p, q] of T.arp) if (p === st) { const v = T.av * vg * (j ? 1 : 0.75) * (0.86 + azar() * 0.2); if (q === 9) [1, 2, 3].forEach((i, h) => this.nota(T.ac, ch[i] + (T.ac === 'charango' ? 12 : 0), t + h * 0.012, v * (h ? 0.8 : 1), bu)); else this.nota(T.ac, ch[q] + (T.ac === 'pulso' ? 12 : 0), t, v, bu); }
    if (st === 0 && !j) this.nota('guitarra', ch[0] + 12, t, 0.12, bu);
    if (j) for (const [p, i] of T.b) if (p === st) { let b = ch[0] + i; while (b > 52) b -= 12; this.nota('bajo', b, t, 0.34 * Math.sqrt(vg) * (p ? 0.8 : 1), { a: M, dur: sd * 3.4 }); }
    // melodía: siempre está; al principio la canta un solo instrumento y con el avance se suma otro y crece
    const V = voz || T.voz, vv = (V === T.voz ? T.vv : TEMAS_V[V] || 0.2), canta = capa === 2 || !j || vuelta % 2 === 0 || w > 0.45;
    if (canta) for (const [p, m, l] of T.m[bar]) if (p === st) { const d = sd * l, o = FAB[V].sos ? { a: M, eco: 0.5, dur: d * (T.sos || 0.9), at: 0.03, su: 0.07 } : { a: M, eco: 0.5 }; this.nota(V, m, t, vv * vg * (j ? 0.72 + 0.28 * w : 0.55), o); if (j && w > 0.5) this.nota(T.seg, m + (T.seg === 'cajita' ? 12 : T.seg === 'guitarra' ? -12 : 0), t + 0.008, (TEMAS_V[T.seg] || 0.2) * vg * 0.5 * (w - 0.3), FAB[T.seg].sos ? { a: M, eco: 0.5, dur: d * 0.9, at: 0.04 } : { a: M, eco: 0.5 }); }
    // percusión: entra de a una
    if (j) for (const [n, P, v, de] of PER[T.per] || []) if (w >= de && P.includes(st)) this.da(n, t, v * vg * (0.55 + 0.45 * clamp((w - de) * 4, 0, 1)) * (st % 4 ? 0.8 : 1) * (0.88 + azar() * 0.2), 0.985 + azar() * 0.03, { a: M, eco: 0.12, pan: n === 'chico' ? -0.35 : n === 'repique' ? 0.35 : 0 });
    if (j && bar === 7 && w > 0.6 && st >= N - 4 && T.per !== 'nada') this.da(T.per === 'candombe' ? 'repique' : 'bombo', t, 0.13 + (st - N + 4) * 0.03, T.per === 'candombe' ? 1 : 1.5, { a: M });
  }
  sigue(Q, now) {
    const T = TEMAS[Q.tema]; if (this.tema !== Q.tema) { this.tema = Q.tema; this.step = 0; this.k = 0; } if (!this.eco) this.prepara(true); const au = this.au;
    while (au.next < now + 0.25) { this.k += ((Q.k || 0) - this.k) * 0.12; const sd = 60 / ((Q.lento ? 0.94 : 1) * T.bpm * (Q.ap || 1)) / 4; this.paso(T, this.step, au.next, sd, this.k, Q.capa, Q.voz); this.step++; au.next += sd; }
  }

  // forma: 'dia', 'noche' o 'portada'; k: cuánta energía renovable hay (más renovable, más instrumentos); solo: nadie mira la pantalla
  larga(forma, k, solo, now) {
    const au = this.au; if (!this.eco) this.prepara(true); if (this.tema !== 'larga') { this.tema = 'larga'; this.k = k; this.st = 0; }
    while (au.next < now + 0.25) {
      if (!this.st) { this.forma = forma; const F = FORMAS[forma], P = this.lug || (this.lug = {}), q = P[forma] || (P[forma] = { v: 0, i: -1 }); if (++q.i >= F.v[q.v % F.v.length].length) { q.i = 0; q.v++; } this.calla8 = solo && (this.n8 = (this.n8 || 0) + 1) % 3 !== 1; this.T = this.arma(F, q); }   // las decisiones se toman al empezar cada parte: nunca corta una frase
      const F = FORMAS[this.forma], T = this.T, sd = 60 / F.bpm / 4, t = au.next; this.k += (k - this.k) * 0.02;
      if (!this.calla8) { if (this.st % 16 === 0) { const ch = T.a[this.st / 16]; au.pad({ n: ch.slice(1) }, t, sd * 16, F.lejos ? 0.12 : 0.1 + 0.3 * this.k, 0.5); } this.paso(T, this.st, t, sd, F.lejos ? Math.min(this.k, 0.44) : this.k, 1); if (au.soft > 0.05) for (const [n, Q, v] of PER.candombe) if (Q.includes(this.st % 16)) this.da(n, t, v * au.soft * 0.7, 1, { a: au.music, eco: 0.12 }); }   // los tambores del bulevar, de lejos
      au.next += sd; this.st = (this.st + 1) % 128;
    }
  }
  arma(F, q) {
    const [p, voz, ac, seg] = F.v[q.v % F.v.length][q.i], P = PARTES[p], tr = F.tr[q.v % F.tr.length];
    return { g: 1.35 * F.g, n: 16, voz, vv: VOLV[voz], sos: 0.92, ac, av: VOLA[ac], seg, per: F.lejos ? 'nada' : P.per || 'nada', a: P.a.map(c => c.map(x => x + tr)), b: P.b, arp: ac === 'charango' && P.arp !== Rasgo ? Rasgo : P.arp, m: P.m.map(c => c.map(([s, m, l]) => [s, m + tr, l])) };
  }

  // ---------- efectos ----------
  // s('nombre', { x: -1 a 1, v: volumen, r: más agudo o más grave })
  s(n, o = {}) {
    const c = this.au.ctx; if (!c || c.state !== 'running' && !this.prueba) return; const E = EFE[n]; if (!E) return; const now = c.currentTime, cada = E.cada || 0; if (cada && now - (this.ult[n] ?? -9) < cada) return; this.ult[n] = now; if (!this.eco) this.sala(); const v = (o.v ?? 1) * (GAN[n] || 1), r = o.r ?? 1, au = this.au, a = { tone: (f, d, ty, q, ...z) => au.tone(f, d, ty, q * v, ...z), noise: (d, q, ...z) => au.noise(d, q * v, ...z), swell: (d, q, ...z) => au.swell(d, q * v, ...z), thunder: () => au.thunder() };
    E((m, vol, rr = 1, w = 0, q = {}) => this.da(m, now + w, vol * v, rr * r * (0.97 + azar() * 0.06), Object.assign({ pan: (o.x || 0) * 0.7, eco: 0.18 }, q)), a, v, r);
  }
  // sonidos que siguen mientras algo pasa (el fuego, el chorro, la turbina): se crean al usarlos y se cierran con el juego
  lazo(n, v, f) {
    const c = this.au.ctx; if (!c) return; let L = this.lz.get(n); if (!L) { if (v < 0.002) return; const d = LAZ[n], g = c.createGain(), fl = c.createBiquadFilter(); g.gain.value = 0; fl.type = d.t; fl.frequency.value = d.f; fl.Q.value = d.q; let s; if (d.osc) { s = c.createOscillator(); s.type = d.osc; s.frequency.value = d.fo; } else { s = c.createBufferSource(); s.buffer = d.b ? this.hace(d.b) : this.au.noiseBuf; s.loop = true; } s.connect(fl); fl.connect(g); g.connect(this.au.sfx); s.start(); L = { s, g, fl, d }; this.lz.set(n, L); }
    const t = c.currentTime; L.g.gain.setTargetAtTime(v * L.d.v, t, 0.08); if (f != null) { if (L.d.osc) L.s.frequency.setTargetAtTime(L.d.fo * f, t, 0.07); L.fl.frequency.setTargetAtTime(L.d.f * f, t, 0.09); }
  }
  calla() { const c = this.au.ctx; if (!c) return; for (const L of this.lz.values()) { L.g.gain.setTargetAtTime(0, c.currentTime, 0.05); try { L.s.stop(c.currentTime + 0.4); } catch (e) { /* ya estaba parado */ } } this.lz.clear(); }
}
const TEMAS_V = { quena: 0.2, marimba: 0.34, cajita: 0.2, guitarra: 0.24, charango: 0.3, bandoneon: 0.075, pulso: 0.18 };
const LAZ = {
  fuego: { t: 'lowpass', f: 340, q: 0.6, v: 0.16 }, chorro: { t: 'bandpass', f: 900, q: 0.7, v: 0.12 }, turbina: { osc: 'sawtooth', fo: 62, t: 'lowpass', f: 420, q: 2.5, v: 0.05 }, cable: { osc: 'square', fo: 86, t: 'lowpass', f: 520, q: 1, v: 0.022 }, viento: { t: 'bandpass', f: 520, q: 1.6, v: 0.2 }, lluvia: { t: 'highpass', f: 1700, q: 0.3, v: 0.035 }, red: { osc: 'sawtooth', fo: 100, t: 'lowpass', f: 300, q: 1.5, v: 0.06 }, medidor: { osc: 'triangle', fo: 140, t: 'lowpass', f: 700, q: 1, v: 0.03 }, vapor: { t: 'highpass', f: 2600, q: 0.6, v: 0.05 }
};
// cada efecto recibe un «toca» (muestra, volumen, más agudo, espera) y el sintetizador de siempre
const con = (f, cada) => { f.cada = cada; return f; };
const EFE = {
  // de todos
  bien: (d) => { d('marimba', 0.3, 2); d('marimba', 0.34, 2.67, 0.09); }, mal: (d) => { d('madera', 0.5, 0.8); d('bajo', 0.5, 0.94, 0.02); d('bajo', 0.4, 0.75, 0.14); }, gano: (d) => { [2, 2.52, 3, 4].forEach((r, i) => { d('marimba', 0.3, r, i * 0.09); d('charango', 0.24, r / 1.5, i * 0.09); }); d('cajita', 0.16, 1.19, 0.4); d('bombo', 0.4, 1.2, 0.36); d('palma', 0.3, 1, 0.36); },
  elige: (d) => d('palo', 0.2, 0.85), mano: (d) => { d('quena', 0.12, 1, 0, { dur: 0.13, at: 0.01 }); d('quena', 0.14, 1.5, 0.13, { dur: 0.25, at: 0.01 }); },
  // Plantá el parque
  levanta: (d) => { d('madera', 0.3, 1.3); d('clinc', 0.1, 0.7, 0.03); }, planta: (d) => { d('bombo', 0.6, 0.9); d('tierra', 0.5, 0.8); d('madera', 0.4, 0.7, 0.02); d('chapa', 0.16, 1.7, 0.05); }, vueltas: (d, a) => { a.swell(0.9, 0.05, 'bandpass', 260, 1.5, 700); d('clinc', 0.08, 0.6, 0.3); },
  // La grúa y la pala
  malacate: con((d) => { d('palo', 0.1, 0.55); d('clinc', 0.035, 0.42); }, 0.085), rafaga: (d, a) => { a.swell(2.2, 0.16, 'bandpass', 380, 2.2, 1150); d('chapa', 0.09, 0.62, 0.3); d('chapa', 0.07, 0.7, 1.1); }, calma: (d) => { d('quena', 0.08, 1.19, 0, { dur: 0.4, at: 0.05 }); }, llavon: con((d) => { d('clinc', 0.12, 0.5); d('palo', 0.18, 0.6); }, 0.075), encastra: (d, a) => { d('chapa', 0.6, 0.75); d('chapa', 0.4, 1.12, 0.03); d('bombo', 0.7, 0.8); d('madera', 0.4, 0.5); a.noise(0.35, 0.09, 'highpass', 2600, 0.7, 0.14); },
  // Abrile camino al agua
  pala: con((d) => { d('tierra', 0.42, 0.8 + azar() * 0.5); }, 0.07), piedra: con((d) => { d('clinc', 0.2, 1.1 + azar() * 0.3); d('madera', 0.22, 1.8); }, 0.11), gota: con((d) => d('agua', 0.3, 0.8 + azar() * 0.4), 0.22), exclusa: (d, a) => { d('chapa', 0.32, 0.6); a.noise(0.7, 0.07, 'bandpass', 240, 3); d('chapa', 0.4, 0.5, 0.55); d('bombo', 0.4, 0.8, 0.55); }, llena: (d, a) => { a.swell(1.2, 0.12, 'lowpass', 500, 0.7, 1500); d('agua', 0.4, 0.7); d('agua', 0.4, 0.9, 0.35); }, seprende: (d) => { d('cajita', 0.2, 0.75); d('cajita', 0.2, 1, 0.1); d('cajita', 0.24, 1.5, 0.2); },
  // El techo justo
  panel: (d) => { d('vidrio', 0.16, 0.8); d('clinc', 0.09, 0.7, 0.02); }, coloca: (d) => { d('madera', 0.4, 0.9); d('vidrio', 0.16, 0.6, 0.02); d('tecla', 0.4, 0.8, 0.09); d('tecla', 0.35, 0.7, 0.17); }, gira: (d, a) => { a.swell(0.2, 0.06, 'bandpass', 700, 1.2, 1500); d('vidrio', 0.09, 1); }, amanece: (d) => { [0.5, 0.63, 0.75, 1, 1.26, 1.5].forEach((r, i) => d('cajita', 0.11, r, i * 0.11)); d('charango', 0.14, 0.75); },
  // La caldera no espera
  chips: (d) => { for (let i = 0; i < 6; i++) d('madera', 0.22, 1.5 + azar() * 1.1, i * 0.035 + azar() * 0.02); }, alfuego: (d, a) => { d('madera', 0.35, 1); a.swell(0.8, 0.17, 'lowpass', 260, 0.7, 700); for (let i = 0; i < 7; i++) a.noise(0.02, 0.09, 'highpass', 2400 + azar() * 2400, 1, 0.12 + azar() * 0.6); }, balde: (d) => { d('chapa', 0.12, 2.2); d('agua', 0.42, 0.8); }, vuelca: (d, a) => { d('agua', 0.5, 0.65); d('chapa', 0.1, 2.4); a.noise(0.9, 0.09, 'highpass', 2200, 0.6, 0.1); }, ceniza: (d) => { d('chapa', 0.1, 2.6); d('tierra', 0.4, 0.6); d('tierra', 0.3, 0.7, 0.14); }, silbato: (d, a) => { a.tone(880, 0.55, 'triangle', 0.09, 0.03, 932, null, 0.04); a.tone(1108, 0.55, 'triangle', 0.07, 0.03, 1174, null, 0.04); a.noise(0.6, 0.06, 'highpass', 2600, 0.7, 0.02); d('chapa', 0.22, 0.9); }, pide: (d) => { d('clinc', 0.18, 0.8); d('clinc', 0.2, 1.01, 0.12); },
  // Tendé la línea
  tiende: (d, a, v, r) => { a.tone(200 * r, 0.32, 'triangle', 0.05, 0, 520 * r); for (let i = 0; i < 3; i++) { d('madera', 0.34, 0.75 + i * 0.07, 0.05 + i * 0.09); } d('tecla', 0.35, 1, 0.34); }, corta: (d) => { d('clinc', 0.2, 1.2); d('charango', 0.3, 0.5, 0.01, { dur: 0.25 }); }, barrio: (d) => { d('cajita', 0.18, 0.75); d('cajita', 0.18, 1.12, 0.1); }, rayo: (d, a) => { a.thunder(); a.noise(0.12, 0.22, 'highpass', 1800, 0.6); d('chapa', 0.12, 0.5, 0.05); },
  // Consumos escondidos
  apaga: (d, a) => { d('tecla', 0.65, 0.9); a.tone(300, 0.32, 'triangle', 0.06, 0.06, 90); }, apagon: (d, a) => { d('tecla', 0.75, 0.7); a.tone(190, 0.8, 'sawtooth', 0.06, 0.06, 42); d('bombo', 0.4, 0.8, 0.07); }, frio: (d, a) => { d('tecla', 0.4, 1); a.tone(96, 0.5, 'sawtooth', 0.06, 0.05, 84); d('bajo', 0.4, 0.9, 0.06); }, casa: (d) => { [0.75, 1, 1.26].forEach((r, i) => d('cajita', 0.18, r, i * 0.12)); d('quena', 0.08, 1.5, 0.36, { dur: 0.5, at: 0.05 }); },
  // Que no se corte
  rama: (d, a) => { a.tone(105, 0.42, 'sawtooth', 0.09, 0, 150); a.noise(0.4, 0.09, 'bandpass', 1500, 1.2); d('madera', 0.6, 0.6, 0.34); d('hojas', 0.5, 1, 0.3); }, llave: (d, a) => { d('chapa', 0.34, 1.1); d('tecla', 0.9, 0.5); d('bombo', 0.5, 0.9); a.tone(100, 0.5, 'sawtooth', 0.05, 0.04, 34); }, poste: (d) => { d('madera', 0.6, 0.5); d('bombo', 0.55, 0.8); d('madera', 0.65, 0.46, 0.2); d('bombo', 0.65, 0.75, 0.2); d('tierra', 0.4, 0.6, 0.22); }, cable: (d, a) => { for (let i = 0; i < 4; i++) d('palo', 0.16, 0.6 + i * 0.09, i * 0.055); a.noise(0.09, 0.12, 'highpass', 3000, 1, 0.24); d('cajita', 0.16, 0.75, 0.26); }, repuesto: (d) => { d('madera', 0.35, 1); d('chapa', 0.08, 2); }, chispa: (d, a) => { for (let i = 0; i < 5; i++) a.noise(0.04, 0.14, 'highpass', 2600 + azar() * 1600, 1, i * 0.05 + azar() * 0.03); },
  // Acomodá el día
  corre: con((d) => d('marimba', 0.16, 1.5), 0.04), cae: (d) => { d('madera', 0.6, 0.75); d('marimba', 0.24, 0.75, 0.01); d('bombo', 0.4, 1); }, barato: (d) => { d('moneda', 0.18, 1); d('moneda', 0.2, 1.26, 0.09); d('moneda', 0.2, 1.5, 0.18); }, comun: (d) => d('moneda', 0.16, 0.84), caro: (d) => { d('moneda', 0.16, 0.6); d('moneda', 0.15, 0.53, 0.11); d('moneda', 0.15, 0.47, 0.22); }, salta: (d, a) => { d('tecla', 1, 0.45); d('chapa', 0.2, 1.3); a.tone(240, 0.5, 'sawtooth', 0.07, 0.02, 55); }, tic: con((d) => d('palo', 0.12, 1.1), 0.12),
  // 50 Hz entre todos
  muesca: con((d) => { d('palo', 0.14, 0.7); d('clinc', 0.03, 0.6); }, 0.03), agarra: (d) => { d('tecla', 0.35, 0.8); d('madera', 0.2, 1.3); }, aviso: (d) => { d('cajita', 0.17, 0.75); d('cajita', 0.17, 0.56, 0.16); }, tiembla: (d, a) => { a.tone(74, 0.6, 'sawtooth', 0.08, 0, 58); d('chapa', 0.2, 0.5); },
  // Capi
  susto: (d) => d('quena', 0.13, 1.6, 0, { dur: 0.16, at: 0.008 }), uf: (d, a) => a.swell(0.4, 0.04, 'bandpass', 900, 1.2, 420)
};
// volumen de cada efecto, emparejado midiendo el pico: los suaves suben y los golpes bajan
const GAN = { bien: 0.64, mal: 0.58, gano: 0.46, elige: 1.91, mano: 0.95, levanta: 1.35, planta: 0.6, vueltas: 1.21, malacate: 2.7, rafaga: 0.54, calma: 1.35, llavon: 1.35, encastra: 0.44, pala: 0.95, piedra: 1.35, gota: 0.64, exclusa: 0.45, llena: 0.55, seprende: 0.58, panel: 1.56, coloca: 0.56, gira: 1.91, amanece: 0.68, chips: 0.78, alfuego: 0.95, balde: 0.55, vuelca: 0.49, ceniza: 0.65, silbato: 0.81, pide: 0.85, tiende: 0.55, corta: 1.02, barrio: 0.7, rayo: 0.81, apaga: 0.6, apagon: 0.52, frio: 0.75, casa: 0.64, rama: 0.47, llave: 0.41, poste: 0.38, cable: 0.85, repuesto: 1.35, chispa: 0.78, corre: 1.56, cae: 0.72, barato: 0.72, comun: 1.35, caro: 0.75, salta: 0.4, tic: 2.7, muesca: 1.91, agarra: 0.78, aviso: 0.72, tiembla: 0.95, susto: 1.21, uf: 2.7 };
export const EFECTOS = Object.keys(EFE);
