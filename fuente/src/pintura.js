// Texturas "pintadas a mano" al estilo de los clásicos de 64 bits, pero nítidas: se generan por código al arrancar
// (no pesan nada en la descarga) y se aplican proyectadas según la posición en el mundo, porque la maqueta está hecha
// con piezas fusionadas sin coordenadas de textura. Cada superficie elige su dibujo por su color y su orientación:
// pasto, tierra, revoque, vereda, asfalto, ladrillo, teja, madera, chapa, roca y hojas. El dibujo multiplica el color
// que ya tenía la pieza, así que la paleta del juego no cambia: solo gana textura.
import * as THREE from 'three';
import { lampU, LAMP_PARS, LAMP_FRAG } from './luz.js';

const N = 128;

function hashf(i, j, s) { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 982451653); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
// Ruido de valores que se repite cada N píxeles (P celdas por lado), para que la textura no tenga costuras
function vn(x, y, P, s) {
  const c = N / P, fx = x / c, fy = y / c, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy;
  const a = (i, j) => hashf(((i % P) + P) % P, ((j % P) + P) % P, s);
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  return (a(ix, iy) * (1 - su) + a(ix + 1, iy) * su) * (1 - sv) + (a(ix, iy + 1) * (1 - su) + a(ix + 1, iy + 1) * su) * sv;
}
const fbm = (x, y, s, P0 = 4) => vn(x, y, P0, s) * 0.5 + vn(x, y, P0 * 2, s + 1) * 0.27 + vn(x, y, P0 * 4, s + 2) * 0.15 + vn(x, y, P0 * 8, s + 3) * 0.08;

class Canal {
  constructor() { this.a = new Float32Array(N * N); }
  fill(f) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) this.a[y * N + x] = f(x, y); return this; }
  // mancha elíptica con borde suave; se repite del otro lado si se sale del cuadro
  blob(cx, cy, rx, ry, val, k = 1, rot = 0) {
    const R = Math.ceil(Math.max(rx, ry)) + 1, co = Math.cos(rot), si = Math.sin(rot);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const lx = (dx * co + dy * si) / rx, ly = (-dx * si + dy * co) / ry, d = lx * lx + ly * ly; if (d > 1) continue;
      const x = ((Math.round(cx) + dx) % N + N) % N, y = ((Math.round(cy) + dy) % N + N) % N, i = y * N + x, w = k * Math.min(1, (1 - d) * 3);
      this.a[i] += (val - this.a[i]) * w;
    }
  }
  // lleva el promedio a 0,5 para que la textura no aclare ni oscurezca el color de la pieza
  // y fija cuánto contrasta (desvío): así cada dibujo se nota parejo, sea cual sea cómo se generó
  norm(sd) {
    let m = 0, m2 = 0; for (const v of this.a) { m += v; m2 += v * v; } m /= this.a.length; const k = sd / Math.sqrt(Math.max(1e-6, m2 / this.a.length - m * m));
    for (let i = 0; i < this.a.length; i++) this.a[i] = Math.min(1, Math.max(0, 0.5 + (this.a[i] - m) * k));
    return this;
  }
}

function pasto() {
  const c = new Canal().fill((x, y) => 0.25 + fbm(x, y, 11, 2) * 0.5), r = rngp(3);
  for (let i = 0; i < 2400; i++) {   // matas: pinceladas cortas, oscuras abajo y claras en la punta
    const x = r() * N, y = r() * N, a = -1.35 + r() * 0.7, L = 3 + r() * 5, t = vn(x, y, 4, 12);
    c.blob(x + 0.8, y + 1.2, 1.8, 1.0, 0.15, 0.55);
    c.blob(x + Math.cos(a) * L * 0.5, y + Math.sin(a) * L * 0.5, L * 0.5, 0.8, 0.55 + t * 0.4 + r() * 0.1, 0.8, a);
  }
  return c.norm(0.18);
}
function tierra() {
  const c = new Canal().fill((x, y) => 0.3 + fbm(x, y, 21, 4) * 0.45), r = rngp(7);
  for (let i = 0; i < 160; i++) { const x = r() * N, y = r() * N, s = 0.8 + r() * 2.2; c.blob(x + 0.6, y + 0.8, s, s * 0.8, 0.12, 0.7); c.blob(x, y, s, s * 0.75, 0.72 + r() * 0.25, 0.95); }   // piedritas
  for (let i = 0; i < 1400; i++) c.blob(r() * N, r() * N, 0.6, 0.6, r() < 0.5 ? 0.15 : 0.85, 0.35);
  return c.norm(0.17);
}
function revoque() {
  const c = new Canal().fill((x, y) => 0.25 + fbm(x, y, 31, 2) * 0.55 + (hashf(x, y, 5) - 0.5) * 0.08), r = rngp(9);
  for (let i = 0; i < 24; i++) { const x = r() * N, y = r() * N; c.blob(x, y, 6 + r() * 10, 4 + r() * 8, r() < 0.5 ? 0.3 : 0.7, 0.25, r() * 3); }   // manchas de humedad y de pintura vieja
  return c.norm(0.1);
}
function piedra() {   // asfalto, hormigón y roca: grano fino y manchas
  const c = new Canal().fill((x, y) => 0.3 + fbm(x, y, 41, 8) * 0.4 + (hashf(x, y, 7) - 0.5) * 0.3), r = rngp(13);
  for (let i = 0; i < 70; i++) c.blob(r() * N, r() * N, 1 + r() * 2.5, 1 + r() * 2, r() < 0.5 ? 0.2 : 0.8, 0.6);
  return c.norm(0.14);
}
function ladrillo() {   // 8 hiladas de 16 px; junta clara de 2 px; cada ladrillo con su tono y borde de luz arriba
  const c = new Canal(), H = 16, W = 32;
  return c.fill((x, y) => {
    const row = Math.floor(y / H), off = row % 2 ? W / 2 : 0, col = Math.floor((x + off) / W), lx = (x + off) % W, ly = y % H;
    if (ly < 2 || lx < 2) return 0.86;
    const base = 0.38 + hashf(col, row, 3) * 0.24 + (fbm(x, y, 51, 8) - 0.5) * 0.18;
    return base + (ly < 4 ? 0.1 : 0) - (ly > H - 3 ? 0.12 : 0) - (lx > W - 3 ? 0.06 : 0);
  }).norm(0.2);
}
function teja() {   // tejas tipo francesa: hileras con el borde de abajo redondeado y sombreado
  const c = new Canal(), H = 16, W = 16;
  return c.fill((x, y) => {
    const row = Math.floor(y / H), off = row % 2 ? W / 2 : 0, lx = ((x + off + 0.5) % W) / W * 2 - 1, ly = ((y % H) + 0.5) / H;
    const round = Math.sqrt(Math.max(0, 1 - lx * lx)), edge = 0.62 + 0.38 * round;   // borde de abajo en arco
    if (ly > edge) return 0.16 + ly * 0.1;   // hueco: se ve la sombra de la hilera de abajo
    const sh = 0.22 + 0.5 * round * (0.55 + 0.45 * ly) + hashf(Math.floor((x + off) / W), row, 9) * 0.12 - (ly < 0.15 ? 0.12 : 0) - (edge - ly < 0.07 ? 0.1 : 0);
    return sh + (fbm(x, y, 61, 8) - 0.5) * 0.1;
  }).norm(0.2);
}
function madera() {   // tablas horizontales con veta y juntas oscuras
  const c = new Canal(), H = 16;
  return c.fill((x, y) => {
    const row = Math.floor(y / H), ly = y % H;
    if (ly < 1.5) return 0.12;
    const vet = Math.sin((y + vn(x * 0.25, y, 8, row + 70) * 18) * 1.3) * 0.5 + 0.5;
    return 0.42 + vet * 0.16 + hashf(row, 0, 71) * 0.16 - (ly > H - 3 ? 0.08 : 0) + (ly < 4 ? 0.06 : 0) + (vn(x, y, 16, row + 90) - 0.5) * 0.12;
  }).norm(0.18);
}
function hojas() {   // matas de hojas: cada hoja clara arriba a la izquierda y con sombra abajo
  const c = new Canal().fill((x, y) => 0.32 + fbm(x, y, 81, 4) * 0.3), r = rngp(17);
  for (let i = 0; i < 1300; i++) {
    const x = r() * N, y = r() * N, s = 2.0 + r() * 2.4, a = r() * 6.28;
    c.blob(x + 1, y + 1.5, s, s * 0.6, 0.12, 0.65, a);
    c.blob(x, y, s, s * 0.55, 0.62 + r() * 0.2, 0.95, a);
    c.blob(x - s * 0.25, y - s * 0.2, s * 0.45, s * 0.25, 0.92, 0.8, a);
  }
  return c.norm(0.2);
}
function rngp(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function pack(chs) {
  const d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) for (let k = 0; k < 4; k++) d[i * 4 + k] = Math.round(chs[k].a[i] * 255);
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

let U = null;
export function paintUniforms() {
  if (U) return U;
  let k = 1;
  try { const q = new URLSearchParams(location.search).get('pintura'); if (q === '0') k = 0; } catch (e) { }
  const t0 = pack([pasto(), tierra(), revoque(), piedra()]), t1 = pack([ladrillo(), teja(), madera(), hojas()]);
  // las dos láminas juntas, en capas: así paredes y pisos leen una sola vez y la placa calcula la pendiente sola
  const da = new Uint8Array(N * N * 8); da.set(t0.image.data); da.set(t1.image.data, N * N * 4); const ta = new THREE.DataArrayTexture(da, N, N, 2);
  ta.format = THREE.RGBAFormat; ta.wrapS = ta.wrapT = THREE.RepeatWrapping; ta.magFilter = THREE.LinearFilter; ta.minFilter = THREE.LinearMipmapLinearFilter; ta.generateMipmaps = true; ta.anisotropy = 4; ta.needsUpdate = true;
  U = { uPT0: { value: t0 }, uPT1: { value: t1 }, uPTA: { value: ta }, uPK: { value: k }, uREL: { value: 1 } };
  return U;
}

// Partes del shader. mode: 'city' (casas y obras), 'terrain' (suelo), 'leaf' (copas de árboles)
// Las lecturas que están adentro de un «si» llevan la pendiente calculada antes (TG): así la placa de verdad se saltea las que
// no hacen falta. Con la lectura común hacía todas, siempre, en cada punto de la pantalla (hasta catorce) para usar una o dos.
const HSV = `vec3 p64hsv(vec3 c) { vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0); vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g)); vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r)); float d = q.x - min(q.w, q.y); return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1e-5)), d / (q.x + 1e-5), q.x); }`;
const FRAG_HEAD = `
#if __VERSION__ >= 300
#define TG(t, u, gx, gy) textureGrad(t, u, gx, gy)
#else
#define TG(t, u, gx, gy) texture2D(t, u)
#endif
uniform sampler2D uPT0; uniform sampler2D uPT1; uniform float uPK; uniform float uREL; varying vec3 vPW; varying float vLY;
// relieve: hacia dónde y cuánto se inclina la superficie en este punto (en el mundo), y qué tan áspera y metálica es
vec3 rInc = vec3(0.0); float rAsp = -1.0, rMet = 0.0;
#ifndef HV_VERT
${HSV}
#endif
`;
// Paredes, techos y pisos: qué dibujo lleva cada cara depende de su color y de hacia dónde mira, que es igual en toda la cara.
// Se decide una vez por vértice y llega sin mezclar ('flat'); el punto solo lee el dibujo y lo aplica.
// vCh: canal · vPp: 1/tamaño, ganancia, base, fuerza · vPl: capa, agregado (1 girado, 2 baldosa, 3 chapa, 4 tablero), hondura del
// relieve (negativa: lo claro es lo hundido, como la junta del ladrillo) y aspereza (0 espejo, 1 mate)
const FLAT = `
#if __VERSION__ >= 300
#define FL flat
#else
#define FL
#endif
`;
const ELIGE = `
      vec3 kn = mat3(modelMatrix) *
      #ifdef USE_INSTANCING
        mat3(instanceMatrix) *
      #endif
        normal;
      float ny = abs(kn.y) / max(length(kn), 1e-6), hue = hv.x * 360.0, sat = hv.y, val = hv.z, sc = 4.0, ka = 1.0, kb = 0.0, amp = 0.0, p1 = 0.0, ex = 0.0; vec4 ch = vec4(0.0);
      bool green = hue > 62.0 && hue < 175.0 && sat > 0.2, gray = sat < 0.15;
      bool brown = hue >= 22.0 && hue < 50.0 && sat > 0.28 && val < 0.62, warm = !brown && hue > 4.0 && hue < 30.0 && sat > 0.3 && val < 0.86;   // teja y ladrillo: rojo anaranjado, no el rojo de un auto
      float re = 0.02, ro = 0.93;
      if (ny > 0.75) {
        if (green) { ch.r = 1.0; sc = 3.4; amp = 0.8; re = 0.06; ro = 1.0; }
        else if (gray && val < 0.42) { ch.a = 1.0; sc = 3.0; amp = 0.55; re = 0.035; ro = 0.80; }                              // asfalto
        else if (gray) { ex = 2.0; ch.a = 1.0; sc = 3.0; ka = 0.7; kb = 0.08; amp = 0.65; re = 0.05; ro = 0.62; }          // baldosas
        else if (warm) { p1 = 1.0; ch.g = 1.0; sc = 3.0; amp = 0.75; re = 0.11; ro = 0.66; }
        else if (brown) { p1 = 1.0; ex = 1.0; ch.b = 1.0; sc = 2.6; amp = 0.75; re = 0.07; ro = 0.60; }   // bancos, muelles y decks
        else if (hue >= 30.0 && hue < 62.0 && sat > 0.15) { ch.g = 1.0; amp = 0.75; re = 0.06; ro = 1.0; }
        else { ch.b = 1.0; amp = 0.7; }
      } else if (ny > 0.3) {
        if (green) { p1 = 1.0; ch.a = 1.0; sc = 2.6; amp = 0.75; re = 0.08; ro = 0.85; }
        else if (gray) { ex = 3.0; ch.a = 1.0; sc = 3.0; ka = 0.5; kb = 0.25; amp = 0.6; re = 0.14; ro = 0.42; }           // chapa
        else { p1 = 1.0; ch.g = 1.0; sc = 3.0; amp = 0.8; re = 0.13; ro = 0.62; }                                          // tejas
      } else {
        if (green) { p1 = 1.0; ch.a = 1.0; sc = 2.6; amp = 0.75; re = 0.08; ro = 0.85; }
        else if (warm) { p1 = 1.0; ch.r = 1.0; sc = 2.6; amp = 0.8; re = -0.06; ro = 0.84; }                               // ladrillo
        else if (brown) { p1 = 1.0; ch.b = 1.0; sc = 2.6; amp = 0.8; re = 0.07; ro = 0.60; }
        else if (gray && val < 0.66) { ex = 4.0; ch.a = 1.0; sc = 3.0; ka = 0.8; kb = 0.03; amp = 0.6; re = 0.045; ro = 0.80; }
        else { ch.b = 1.0; amp = 0.7 * mix(1.0, 0.35, smoothstep(0.5, 0.72, sat)); re = 0.035 * mix(1.0, 0.3, smoothstep(0.5, 0.72, sat)); }   // revoque
      }
      vCh = ch; vPp = vec4(1.0 / sc, ka, kb, amp); vPl = vec4(p1, ex, re, ro);`;
function fragBody(mode) {
  const leaf = mode === 'leaf', terr = mode === 'terrain';
  return `
  if (uPK > 0.001) {
    vec3 gX = dFdx(vPW), gY = dFdy(vPW), pn = cross(gX, gY); pn = dot(pn, pn) > 1e-20 ? normalize(pn) : vec3(0.0, 1.0, 0.0);
    float ny = abs(pn.y), dist = length(vPW - cameraPosition), fade = 1.0 - smoothstep(${terr ? '160.0, 420.0' : '120.0, 340.0'}, dist);
    vec3 uT = vec3(1.0, 0.0, 0.0), uB = vec3(0.0, 0.0, 1.0);
    if (ny <= 0.92) { uT = normalize(vec3(-pn.z, 0.0, pn.x)); uB = cross(pn, uT); if (uB.y > 0.0) uB = -uB; }   // v crece hacia abajo, como en la imagen
    vec2 uv = vec2(dot(vPW, uT), dot(vPW, uB)), gXu = vec2(dot(gX, uT), dot(gX, uB)), gYu = vec2(dot(gY, uT), dot(gY, uB));
${leaf || terr ? `    vec3 hv = p64hsv(pow(max(diffuseColor.rgb, vec3(0.0)), vec3(0.4545)));
    float hue = hv.x * 360.0, sat = hv.y, val = hv.z;
    bool green = hue > 62.0 && hue < 175.0 && sat > 0.2;` : ''}
    float g = 0.5, amp = 0.0;
    ${leaf ? `g = texture2D(uPT1, uv / 3.4).a; amp = 0.8; rAsp = 0.78 - 0.2 * g;
    if (uREL > 0.01 && dist < 90.0) { float e = max(0.03, 0.5 * (length(gX) + length(gY))) / 3.4, k = 0.10 * uREL * (1.0 - smoothstep(45.0, 90.0, dist)) / (e * 3.4); vec2 a = uv / 3.4, x = gXu / 3.4, y = gYu / 3.4; rInc = (uT * (TG(uPT1, a + vec2(e, 0.0), x, y).a - g) + uB * (TG(uPT1, a + vec2(0.0, e), x, y).a - g)) * k; }
    diffuseColor.rgb *= 0.62 + 0.38 * smoothstep(-1.0, 0.8, vLY);   // la copa más oscura abajo, como pintada` : terr ? `
    vec3 nm = normalize(inverseTransformDirection(normalize(vNormal), viewMatrix));   // normal suave: sin los triángulos del terreno
    float g1 = texture2D(uPT0, vPW.xz / 3.6).r, gr = g1 * 0.75 + texture2D(uPT0, vPW.xz / 13.0 + 0.37).r * 0.25, ti = texture2D(uPT0, vPW.xz / 4.2).g;
    float gA = green ? gr : ti, aA = green ? 0.8 : 0.75, rot = texture2D(uPT0, vPW.xz / 9.0).b, bar = 1.0 - smoothstep(0.70, 0.86, nm.y + (rot - 0.5) * 0.16 + (gr - 0.5) * 0.14);
    if (bar > 0.002) {   // barranca: capas de greda y piedra, con grietas; más oscura y mojada junto al agua
      vec3 an = pow(abs(nm), vec3(4.0)); an /= an.x + an.y + an.z; float yy = vPW.y, wv = (TG(uPT0, vPW.xz / 21.0, gX.xz / 21.0, gY.xz / 21.0).b - 0.5) * 0.9;
      const vec2 s1 = vec2(2.6, 2.1), s2 = vec2(0.95, 0.8);
      float r1 = TG(uPT0, vPW.zy / s1, gX.zy / s1, gY.zy / s1).a * an.x + TG(uPT0, vPW.xy / s1, gX.xy / s1, gY.xy / s1).a * an.z + TG(uPT0, vPW.xz / 2.6, gX.xz / 2.6, gY.xz / 2.6).a * an.y;
      float r2 = TG(uPT0, vPW.zy / s2 + 0.31, gX.zy / s2, gY.zy / s2).a * an.x + TG(uPT0, vPW.xy / s2 + 0.31, gX.xy / s2, gY.xy / s2).a * an.z + TG(uPT0, vPW.xz / 0.95, gX.xz / 0.95, gY.xz / 0.95).a * an.y;
      float e = (yy + wv + (r1 - 0.5) * 0.35) * 1.9, es = fract(e), id = fract(sin(floor(e) * 57.3) * 4375.5), junta = smoothstep(0.0, 0.10, es) * smoothstep(1.0, 0.86, es);
      vec3 capa = mix(vec3(0.78, 0.50, 0.33), mix(vec3(0.90, 0.72, 0.50), vec3(0.62, 0.56, 0.49), step(0.62, id)), step(0.34, id)); capa = pow(capa, vec3(2.2));
      float roca = r1 * 0.55 + r2 * 0.45, ag = vPW.y > 0.0 ? smoothstep(1.05, 0.12, vPW.y + (r1 - 0.5) * 0.5) * step(vPW.y, 1.3) : 0.0;
      vec3 bc = mix(diffuseColor.rgb, capa, 0.62) * (0.45 + 1.10 * roca) * mix(0.62, 1.06, junta) * mix(1.0, 0.55, ag);
      bc = mix(bc, vec3(0.060, 0.105, 0.028) * (0.6 + r2), ag * smoothstep(0.52, 0.68, r1) * 0.7);   // musgo en la línea de agua
      diffuseColor.rgb = mix(diffuseColor.rgb, bc, bar * mix(0.55, 1.0, fade)); 
    }
    g = gA; amp = aA * (1.0 - bar);
    if (uREL > 0.01 && dist < 80.0 && bar < 0.9) {
      float s = green ? 3.6 : 4.2, e = max(0.03, 0.5 * (length(gX) + length(gY))), k = (green ? 0.045 : 0.055) * uREL * (1.0 - bar) * (1.0 - smoothstep(40.0, 80.0, dist)) / e, h0 = green ? g1 : ti; vec2 x = gX.xz / s, y = gY.xz / s;
      vec2 hx = TG(uPT0, (vPW.xz + vec2(e, 0.0)) / s, x, y).rg, hz = TG(uPT0, (vPW.xz + vec2(0.0, e)) / s, x, y).rg; rInc = vec3((green ? hx.r : hx.g) - h0, 0.0, (green ? hz.r : hz.g) - h0) * k;
    }` : `
    amp = vPp.w; { vec2 q; float kb = trama(uv, q); g = dot(LEE(q), vCh) * vPp.y + kb; }
    if (uREL > 0.01 && dist < 110.0) {
      float e = max(0.03, 0.5 * (length(gX) + length(gY))), k = vPl.z * uREL * (1.0 - smoothstep(55.0, 110.0, dist)) / e; vec2 gx = gXu * vPp.x, gy = gYu * vPp.x; if (vPl.y > 0.5 && vPl.y < 1.5) { gx = gx.yx; gy = gy.yx; }
      rInc = (uT * (dibujo(uv + vec2(e, 0.0), gx, gy) - g) + uB * (dibujo(uv + vec2(0.0, e), gx, gy) - g)) * k;
    }
    rAsp = clamp(vPl.w + (0.5 - g) * 0.3 * sign(vPl.z), 0.2, 1.0); rMet = vPl.y > 2.5 && vPl.y < 3.5 ? 0.3 : 0.0;
`}
    float lo = texture2D(uPT0, vPW.xz / 37.0).b;   // variación suave de tono, como pintada a pincel
    diffuseColor.rgb *= mix(1.0, 0.42 + 1.16 * g, amp * uPK * fade) * mix(vec3(1.0), mix(vec3(1.05, 1.0, 0.93), vec3(0.95, 1.0, 1.06), lo), 0.7 * uPK);
  }`;
}

// El dibujo de paredes, techos y pisos en un punto: se lee una vez para el color y dos más, al costado, para saber la inclinación
const DIBUJO = `
// dónde cae en el dibujo (q) y lo que se agrega encima: juntas de baldosa, ondas de chapa, tableros del hormigón
float trama(vec2 uv, out vec2 q) {
  q = uv * vPp.x; float kb = vPp.z;
  if (vPl.y > 0.5) {
    if (vPl.y < 1.5) q = q.yx;
    else if (vPl.y < 2.5) { vec2 f = fract(uv / 1.6); kb += 0.35 * smoothstep(0.0, 0.05, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y))); }
    else if (vPl.y < 3.5) kb += 0.22 * sin(uv.x * 18.85);
    else { float pl = fract(uv.y / 2.4); kb += 0.25 * smoothstep(0.0, 0.03, min(pl, 1.0 - pl)); }
  }
  return kb;
}
#if __VERSION__ >= 300
#define LEE(q) texture(uPTA, vec3(q, vPl.x))
#define LEEG(q, da, db) textureGrad(uPTA, vec3(q, vPl.x), da, db)
#else
#define LEE(q) mix(texture2D(uPT0, q), texture2D(uPT1, q), vPl.x)
#define LEEG(q, da, db) LEE(q)
#endif
float dibujo(vec2 uv, vec2 gx, vec2 gy) { vec2 q; float kb = trama(uv, q); return dot(LEEG(q, gx, gy), vCh) * vPp.y + kb; }
`;
// Después de la normal de siempre: se inclina según el relieve. El agua de lluvia tapa los huecos y lo alisa
const RELIEVE = `
  if (uREL > 0.01) {
    #ifdef CON_MOJADO
    rInc *= 1.0 - 0.7 * wetK;
    #endif
    normal = normalize(normal - (viewMatrix * vec4(rInc, 0.0)).xyz);
  }
`;
const ASPERO = `
  if (rAsp >= 0.0) roughnessFactor = min(rAsp, 1.0);
`;

// Agrega la pintura a un material de MeshStandard que ya pasó por su propio onBeforeCompile (sh ya modificado)
export function paintShader(sh, mode) {
  const u = paintUniforms(); sh.uniforms.uPT0 = u.uPT0; sh.uniforms.uPT1 = u.uPT1; if (mode === 'city') sh.uniforms.uPTA = u.uPTA; sh.uniforms.uPK = u.uPK; sh.uniforms.uREL = u.uREL; Object.assign(sh.uniforms, lampU);
  if (mode === 'city') {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 diffuse;\n' + FLAT + 'FL varying vec4 vCh; FL varying vec4 vPp; FL varying vec4 vPl;\n' + HSV).replace('#include <color_vertex>', `#include <color_vertex>
    { vec3 k = diffuse;
      #if defined( USE_COLOR_ALPHA ) || defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
        k *= vColor.rgb;
      #endif
      vec3 hv = p64hsv(pow(max(k, vec3(0.0)), vec3(0.4545)));` + ELIGE + ' }');
    sh.fragmentShader = '#define HV_VERT\n' + FLAT + 'FL varying vec4 vCh; FL varying vec4 vPp; FL varying vec4 vPl;\n#if __VERSION__ >= 300\nuniform highp sampler2DArray uPTA;\n#endif\n' + sh.fragmentShader;
  }
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPW; varying float vLY;').replace('#include <begin_vertex>', `#include <begin_vertex>
    vLY = transformed.y; { vec4 pw = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        pw = instanceMatrix * pw;
      #endif
      vPW = (modelMatrix * pw).xyz; }`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_HEAD + (mode === 'city' ? DIBUJO : '') + LAMP_PARS).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + ASPERO).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = max(metalnessFactor, rMet);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + RELIEVE).replace('#include <color_fragment>', '#include <color_fragment>\n' + fragBody(mode)).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + LAMP_FRAG);
}

// Pinta de una vez todo lo fijo de la maqueta que usa un material común (sin agregados propios, sin imagen y opaco).
// Se llama cuando el mundo está armado y antes de que aparezcan Capi, los vecinos y los animales, que no se pintan.
// Segunda pasada (o.big): lo que se arma más tarde (destinos de la Gira, fiestas, ruinas). Para no pintar autos, gente
// ni animales, ahí solo entran piezas con color por vértice que miden al menos 6 unidades.
const _b = new THREE.Box3();
export function paintStatic(root, o2 = {}) {
  const proto = THREE.MeshStandardMaterial.prototype.onBeforeCompile, done = new Set(); let n = 0;
  root.traverse(o => {
    if (!o.isMesh || o.userData.noPaint) return;
    if (o2.big) { if (o.isInstancedMesh) return; const ge = o.geometry; if (!ge.boundingBox) ge.computeBoundingBox(); _b.copy(ge.boundingBox).applyMatrix4(o.matrixWorld); if (Math.max(_b.max.x - _b.min.x, _b.max.z - _b.min.z) < 6) return; }
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || !m.isMeshStandardMaterial || done.has(m) || m.onBeforeCompile !== proto || m.map || m.transparent || m.alphaTest > 0 || m.userData.noPaint) continue;
      if (o2.big && !m.vertexColors) continue;
      if (m.emissive && m.emissive.getHex() !== 0 && m.emissiveIntensity > 0.05) continue;   // pantallas y luces, tal cual
      done.add(m); n++;
      m.onBeforeCompile = sh => paintShader(sh, 'city'); m.customProgramCacheKey = () => 'painted-auto'; m.needsUpdate = true;
    }
  });
  return n;
}
