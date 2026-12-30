// Postproceso del diorama: resplandor de las luces (fuerte de noche), desenfoque de maqueta arriba y abajo
// cuando la cámara se aleja, color según la hora del día y viñeta suave. Además, sombra en los rincones (oclusión
// ambiental hecha solo con la profundidad, a media resolución) y, en el modo foto, profundidad de campo: queda nítido
// lo que está en el centro de la foto y se desenfoca lo que está mucho más cerca o más lejos.
// El juego usa siempre el nivel 2 (completo). Los niveles 1 y 0 quedan solo para pruebas (?post=1 o ?post=0 en la dirección)
// y para equipos sin WebGL 2, que no pueden hacer el antialias en la textura.
import * as THREE from 'three';
import { clamp, lerp } from './util.js';
import { Aire } from './aire.js';

const TONO = `
// Curva de tono neutra: los medios quedan como están y solo lo muy iluminado se redondea, sin cortarse de golpe ni cambiar de color
vec3 tono(vec3 c) {
  float pk = max(c.r, max(c.g, c.b)); const float S = 0.7;
  if (pk <= S) return c;
  float d = 1.0 - S, np = 1.0 - d * d / (pk + d - S); c *= np / pk;
  return mix(c, vec3(np), (1.0 - 1.0 / (0.12 * (pk - np) + 1.0)));
}
`;
// Un cálculo inválido (una división por cero en el borde de una pieza) quedaría en un solo punto, pero el resplandor lo
// desparramaría en un bloque negro: acá se descarta antes de que se mezcle con nada
const SANO = `vec3 sano(vec3 c) { return (any(isnan(c)) || any(isinf(c))) ? vec3(0.0) : clamp(c, 0.0, 64.0); }
`;
// ---- Reconstrucción: el mundo se puede dibujar con menos puntos y llevar al tamaño de la pantalla sin que se note.
// Primer paso: cada punto nuevo mira 12 vecinos, detecta hacia dónde corre el borde y mezcla a lo largo de él, no de través
// (la idea de AMD FSR 1, licencia MIT). Segundo paso: afina el detalle, sin pasarse de los tonos que ya había alrededor.
const SUBIR = `uniform sampler2D t; uniform vec2 uSrc; varying vec2 vUv;
vec3 T(vec2 p){ return texture2D(t, p / uSrc).rgb; }
float L(vec3 c){ return c.g + 0.5 * (c.r + c.b); }
void borde(inout vec2 dir, inout float len, float w, float a, float b, float c, float d, float e){
  float dc = d - c, cb = c - b, lx = max(abs(dc), abs(cb)), dx = d - b; dir.x += dx * w; lx = clamp(abs(dx) / max(lx, 1e-4), 0.0, 1.0); len += lx * lx * w;
  float ec = e - c, ca = c - a, ly = max(abs(ec), abs(ca)), dy = e - a; dir.y += dy * w; ly = clamp(abs(dy) / max(ly, 1e-4), 0.0, 1.0); len += ly * ly * w; }
void toma(inout vec3 ac, inout float aw, vec2 o, vec2 dir, vec2 l2, float lob, float clp, vec3 c){
  vec2 v = vec2(o.x * dir.x + o.y * dir.y, -o.x * dir.y + o.y * dir.x) * l2; float d2 = min(dot(v, v), clp);
  float wB = 0.4 * d2 - 1.0, wA = lob * d2 - 1.0; wB *= wB; wA *= wA; wB = 1.5625 * wB - 0.5625; float w = wB * wA; ac += c * w; aw += w; }
void main(){
  vec2 pp = vUv * uSrc - 0.5, fp = floor(pp); pp -= fp; fp += 0.5;
  vec3 f = T(fp), g = T(fp + vec2(1,0)), j = T(fp + vec2(0,1)), k = T(fp + vec2(1,1)), r = max(max(f, g), max(j, k)) - min(min(f, g), min(j, k));
  if (max(r.r, max(r.g, r.b)) < 0.08) { gl_FragColor = vec4(mix(mix(f, g, pp.x), mix(j, k, pp.x), pp.y), 1.0); return; }   // zona pareja: no hay borde que seguir (la mitad del tiempo, mismo resultado)
  vec3 b = T(fp + vec2(0,-1)), c = T(fp + vec2(1,-1)), e = T(fp + vec2(-1,0)), h = T(fp + vec2(2,0)),
       i = T(fp + vec2(-1,1)), l = T(fp + vec2(2,1)), n = T(fp + vec2(0,2)), o = T(fp + vec2(1,2));
  float bL = L(b), cL = L(c), eL = L(e), fL = L(f), gL = L(g), hL = L(h), iL = L(i), jL = L(j), kL = L(k), lL = L(l), nL = L(n), oL = L(o);
  vec2 dir = vec2(0.0); float len = 0.0;
  borde(dir, len, (1.0 - pp.x) * (1.0 - pp.y), bL, eL, fL, gL, jL); borde(dir, len, pp.x * (1.0 - pp.y), cL, fL, gL, hL, kL);
  borde(dir, len, (1.0 - pp.x) * pp.y, fL, iL, jL, kL, nL); borde(dir, len, pp.x * pp.y, gL, jL, kL, lL, oL);
  float dr = dot(dir, dir); if (dr < 1.0 / 32768.0) dir = vec2(1.0, 0.0); else dir *= inversesqrt(dr);
  len *= 0.5; len *= len; float st = 1.0 / max(abs(dir.x), abs(dir.y)); vec2 l2 = vec2(1.0 + (st - 1.0) * len, 1.0 - 0.5 * len); float lob = 0.5 - 0.29 * len, clp = 1.0 / lob;
  vec3 ac = vec3(0.0); float aw = 0.0;
  toma(ac, aw, vec2(0,-1) - pp, dir, l2, lob, clp, b); toma(ac, aw, vec2(1,-1) - pp, dir, l2, lob, clp, c); toma(ac, aw, vec2(-1,1) - pp, dir, l2, lob, clp, i); toma(ac, aw, vec2(0,1) - pp, dir, l2, lob, clp, j);
  toma(ac, aw, -pp, dir, l2, lob, clp, f); toma(ac, aw, vec2(-1,0) - pp, dir, l2, lob, clp, e); toma(ac, aw, vec2(1,1) - pp, dir, l2, lob, clp, k); toma(ac, aw, vec2(2,1) - pp, dir, l2, lob, clp, l);
  toma(ac, aw, vec2(2,0) - pp, dir, l2, lob, clp, h); toma(ac, aw, vec2(1,0) - pp, dir, l2, lob, clp, g); toma(ac, aw, vec2(1,2) - pp, dir, l2, lob, clp, o); toma(ac, aw, vec2(0,2) - pp, dir, l2, lob, clp, n);
  gl_FragColor = vec4(clamp(ac / aw, min(min(f, g), min(j, k)), max(max(f, g), max(j, k))), 1.0); }`;
const AFINAR = `uniform sampler2D t; uniform float uFil;
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy), m = textureSize(t, 0) - 1;
  vec3 b = texelFetch(t, max(p + ivec2(0,-1), ivec2(0)), 0).rgb, d = texelFetch(t, max(p + ivec2(-1,0), ivec2(0)), 0).rgb, e = texelFetch(t, p, 0).rgb, f = texelFetch(t, min(p + ivec2(1,0), m), 0).rgb, h = texelFetch(t, min(p + ivec2(0,1), m), 0).rgb;
  vec3 mn = min(min(b, d), min(f, h)), mx = max(max(b, d), max(f, h));
  vec3 hMin = min(mn, e) / (4.0 * mx + 1e-4), hMax = (1.0 - max(mx, e)) / (4.0 * mn - 4.0 - 1e-4), lb = max(-hMin, hMax);
  float lob = max(-0.1875, min(max(lb.r, max(lb.g, lb.b)), 0.0)) * uFil;
  vec3 c = (lob * (b + d + f + h) + e) / (4.0 * lob + 1.0);
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0); }`;
// Bordes suaves para las PC con gráficos integrados. El antialias de la placa (4 muestras por punto) les come casi la mitad
// del tiempo de cada cuadro. Este hace el mismo trabajo sobre la imagen ya armada: busca cada borde, mide hasta dónde
// llega de los dos lados y corre el color lo justo para que el escalón quede parejo. Lo que no es borde no se toca.
const BORDES = `uniform sampler2D t; uniform vec2 px; uniform float uDit; varying vec2 vUv;
float L(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
float S(vec2 u){ return L(textureLod(t, u, 0.0).rgb); }
void main(){
  vec3 c = textureLod(t, vUv, 0.0).rgb; float m = L(c), n = S(vUv + vec2(0.0, px.y)), s = S(vUv - vec2(0.0, px.y)), e = S(vUv + vec2(px.x, 0.0)), w = S(vUv - vec2(px.x, 0.0));
  float mx = max(m, max(max(n, s), max(e, w))), mn = min(m, min(min(n, s), min(e, w))), r = mx - mn;
  if (r > max(0.03, mx * 0.09)) {
    float ne = S(vUv + px), sw = S(vUv - px), nw = S(vUv + vec2(-px.x, px.y)), se = S(vUv + vec2(px.x, -px.y));
    float eh = 2.0 * abs(n + s - 2.0 * m) + abs(ne + se - 2.0 * e) + abs(nw + sw - 2.0 * w), ev = 2.0 * abs(e + w - 2.0 * m) + abs(ne + nw - 2.0 * n) + abs(se + sw - 2.0 * s);
    bool hor = eh >= ev; float a = hor ? s : w, b = hor ? n : e, ga = abs(a - m), gb = abs(b - m), st = hor ? px.y : px.x; bool neg = ga >= gb; if (neg) st = -st;
    float lm = 0.5 * (m + (neg ? a : b)), g = 0.25 * max(ga, gb); vec2 o = hor ? vec2(px.x, 0.0) : vec2(0.0, px.y), u = vUv + (hor ? vec2(0.0, st * 0.5) : vec2(st * 0.5, 0.0));
    vec2 uA = u, uB = u; float dA = 0.0, dB = 0.0, k = 1.0; bool fA = false, fB = false;
    for (int i = 0; i < 9; i++) { k = i < 4 ? 1.0 : i < 7 ? 2.0 : 4.0; if (!fA) { uA -= o * k; dA = S(uA) - lm; fA = abs(dA) >= g; } if (!fB) { uB += o * k; dB = S(uB) - lm; fB = abs(dB) >= g; } if (fA && fB) break; }
    float lA = hor ? vUv.x - uA.x : vUv.y - uA.y, lB = hor ? uB.x - vUv.x : uB.y - vUv.y; bool dir = lA < lB; float off = ((dir ? dA : dB) < 0.0) != (m - lm < 0.0) ? 0.5 - min(lA, lB) / (lA + lB) : 0.0;
    float sb = clamp(abs((2.0 * (n + s + e + w) + ne + nw + se + sw) / 12.0 - m) / r, 0.0, 1.0); sb = sb * sb * (3.0 - 2.0 * sb); off = max(off, sb * sb * 0.6);
    c = textureLod(t, vUv + (hor ? vec2(0.0, off * st) : vec2(off * st, 0.0)), 0.0).rgb;
  }
  if (uDit > 0.5) c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0); }`;
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const DOWN = `${SANO}uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
vec3 m(vec2 o){ return sano(texture2D(t, vUv + px * o).rgb); }
void main(){ gl_FragColor = vec4(0.25 * (m(vec2(-0.5, -0.5)) + m(vec2(0.5, -0.5)) + m(vec2(-0.5, 0.5)) + m(vec2(0.5, 0.5))), 1.0); }`;
// La misma escena a la mitad sirve para dos cosas: la base del resplandor y lo que refleja el agua en el cuadro siguiente. Para el
// agua se agrega, en el cuarto canal, la distancia a la cámara. Antes eran dos pasos iguales.
const DOWN_AGUA = `${SANO}uniform sampler2D t; uniform sampler2D tD; uniform vec2 px; uniform float uNear; uniform float uFar; varying vec2 vUv;
vec3 m(vec2 o){ return sano(texture2D(t, vUv + px * o).rgb); }
void main(){ float z = texture2D(tD, vUv).x * 2.0 - 1.0; gl_FragColor = vec4(0.25 * (m(vec2(-0.5, -0.5)) + m(vec2(0.5, -0.5)) + m(vec2(-0.5, 0.5)) + m(vec2(0.5, 0.5))), 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear))); }`;
const BRIGHT = `uniform sampler2D t; uniform vec2 px; uniform float thr; uniform float knee; varying vec2 vUv;
void main(){
  vec3 c = 0.25 * (texture2D(t, vUv + px * vec2(-0.5, -0.5)).rgb + texture2D(t, vUv + px * vec2(0.5, -0.5)).rgb + texture2D(t, vUv + px * vec2(-0.5, 0.5)).rgb + texture2D(t, vUv + px * vec2(0.5, 0.5)).rgb);
  float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(thr, thr + knee, l), 1.0); }`;
const BLUR = `uniform sampler2D t; uniform vec2 dir; varying vec2 vUv;
void main(){
  vec3 c = texture2D(t, vUv).rgb * 0.2270270270;
  c += (texture2D(t, vUv + dir * 1.3846153846).rgb + texture2D(t, vUv - dir * 1.3846153846).rgb) * 0.3162162162;
  c += (texture2D(t, vUv + dir * 3.2307692308).rgb + texture2D(t, vUv - dir * 3.2307692308).rgb) * 0.0702702703;
  gl_FragColor = vec4(c, 1.0); }`;
// Oclusión ambiental con pares opuestos: sobre un plano, 1/z varía en línea recta por la pantalla, así que el promedio
// de 1/z de dos puntos opuestos coincide con el del centro. Si los dos quedan más cerca de la cámara que eso, el
// centro está en un rincón (pared con piso, bajo un alero) y se oscurece. Los saltos grandes (bordes) no cuentan.
const AO = `uniform sampler2D tD; uniform float uNear; uniform float uFar; uniform float uP; uniform float uAsp; uniform float uR; varying vec2 vUv;
float lz(vec2 uv){ float z = texture2D(tD, uv).x * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
void main(){
  float z0 = lz(vUv); if (z0 > 260.0) { gl_FragColor = vec4(1.0); return; }
  float rnd = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2832, rad = uR * uP * 0.5 / z0, occ = 0.0, wsum = 0.0;
  for (int i = 0; i < 4; i++) {
    float a = rnd + float(i) * 0.7854, s = (i < 2 ? 0.55 : 1.0);
    vec2 o = vec2(cos(a) * uAsp, sin(a)) * rad * s;
    float za = lz(vUv + o), zb = lz(vUv - o);
    float edge = step(abs(za - z0), 2.5 + z0 * 0.04) * step(abs(zb - z0), 2.5 + z0 * 0.04);
    float zp = 2.0 / (1.0 / za + 1.0 / zb), dz = z0 - zp;
    occ += edge * smoothstep(0.02, 0.35 + z0 * 0.004, dz); wsum += 1.0;
  }
  float ao = 1.0 - occ / wsum * smoothstep(260.0, 120.0, z0);
  gl_FragColor = vec4(vec3(ao), 1.0); }`;
const COMP = `uniform sampler2D tScene; uniform sampler2D tBlur; uniform sampler2D tB1; uniform sampler2D tB2; uniform sampler2D tB3;
uniform sampler2D tAO; uniform float uAO; uniform sampler2D tD; uniform float uDof; uniform float uFz; uniform float uNear; uniform float uFar;
uniform sampler2D tAire; uniform float uAire; uniform vec3 uAireC; uniform float uEnc; uniform float uTilt; uniform float uFocusY; uniform float uBand; uniform float uBloom; uniform float uVig; uniform float uSat; uniform float uCon; uniform vec3 uTint; uniform vec2 uAspect;
varying vec2 vUv;
${TONO}${SANO}
float lzc(vec2 uv){ float z = texture2D(tD, uv).x * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
void main(){
  vec3 c = sano(texture2D(tScene, vUv).rgb);
  float tw = smoothstep(uBand, uBand + 0.34, abs(vUv.y - uFocusY)) * uTilt;
  if (uDof > 0.001) { float z = lzc(vUv), zf = uFz > 0.0 ? uFz : lzc(vec2(0.5)); tw = max(tw, uDof * smoothstep(0.2, 0.75, abs(z - zf) / (zf * 0.7 + 2.0))); }   // foto: foco en Capi (o en el centro, con sus ojos)
  c *= mix(1.0, texture2D(tAO, vUv).r, uAO);
  c = mix(c, texture2D(tBlur, vUv).rgb, tw);
  if (uAire > 0.0) { vec4 a = texture2D(tAire, vUv); c = c * (1.0 + clamp(a.a * 1.2, -0.4, 0.3)) + a.rgb + uAireC * max(a.a, 0.0); }   // la luz en el aire (aire.js)
  c += (texture2D(tB1, vUv).rgb + texture2D(tB2, vUv).rgb * 0.9 + texture2D(tB3, vUv).rgb * 0.75) * uBloom;   // tres tamaños de halo: chico, mediano y amplio
  c *= uTint;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, uSat);
  c = max((c - 0.18) * uCon + 0.18, 0.0);
  vec2 q = (vUv - 0.5) * uAspect; c *= mix(1.0 - uVig, 1.0, smoothstep(0.9, 0.22, length(q)));
  gl_FragColor = vec4(tono(c), 1.0);
  #include <colorspace_fragment>
  if (uEnc > 0.5) { vec3 k = clamp(gl_FragColor.rgb, 0.0, 1.0); gl_FragColor.rgb = mix(pow(k, vec3(0.41666)) * 1.055 - 0.055, k * 12.92, vec3(lessThanEqual(k, vec3(0.0031308)))); }
  else gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
}`;

// Color por hora: [hora, tinte, saturación, contraste, viñeta]
const NIGHT = [[0.93, 0.98, 1.1], 1.0, 1.04, 0.28];
const GRADE = [
  [0, ...NIGHT], [5.2, ...NIGHT],
  [6.4, [1.08, 0.97, 0.95], 1.1, 1.03, 0.28], [8, [1.02, 1.0, 0.98], 1.09, 1.05, 0.2],
  [12, [1, 1, 1], 1.09, 1.06, 0.18], [16.8, [1.03, 1.0, 0.96], 1.11, 1.06, 0.2],
  [18.5, [1.1, 0.99, 0.88], 1.18, 1.06, 0.28], [19.5, [0.98, 0.94, 1.06], 1.0, 1.06, 0.32],
  [20.4, ...NIGHT], [24, ...NIGHT]
];
const _v = new THREE.Vector3();

export class Post {
  constructor(r) {
    this.r = r; this.gl2 = r.capabilities.isWebGL2;
    this.level = this.gl2 ? 2 : 0;
    const force = typeof window !== 'undefined' && (window.CAPI_POST ?? new URLSearchParams(location.search).get('post'));
    if (force != null && force !== '') this.level = clamp(+force, 0, 2);
    const qa = typeof window !== 'undefined' && (window.CAPI_AO ?? new URLSearchParams(location.search).get('ao'));
    if (qa === '0' || qa === 0) this.ao = false;   // ?ao=0 apaga la sombra de los rincones (para comparar)
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.quad);
    const half = { type: this.gl2 ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false, stencilBuffer: false };
    // 11 bits por color en vez de 16: la mitad de memoria y de tránsito en la placa, sin diferencia visible (?hdr=16 vuelve al otro)
    const qh = new URLSearchParams(location.search).get('hdr');
    // rango alto: guarda luces más fuertes que el blanco, para que la curva de tono las redondee en vez de cortarlas
    this.hdr = this.gl2 && r.extensions.has('EXT_color_buffer_float');
    this.rtOpts = this.hdr ? { samples: 4, ...(qh !== '16' ? { internalFormat: 'R11F_G11F_B10F', format: 'RGB', type: 'UNSIGNED_INT_10F_11F_11F_REV' } : { type: THREE.HalfFloatType }), depthBuffer: true, stencilBuffer: true } : { samples: this.gl2 ? 4 : 0, colorSpace: THREE.SRGBColorSpace, depthBuffer: true, stencilBuffer: true };
    this.rt = new THREE.WebGLRenderTarget(1, 1, this.rtOpts);
    this.hist = new THREE.WebGLRenderTarget(1, 1, half); this.vp = new THREE.Matrix4(); this.ssr = this.hdr && this.level >= 2; this.histOk = false;
    if (this.gl2) { const dt = new THREE.DepthTexture(1, 1, THREE.UnsignedInt248Type); dt.format = THREE.DepthStencilFormat; this.rt.depthTexture = dt; }   // profundidad para la oclusión y el foco
    this.h = new THREE.WebGLRenderTarget(1, 1, half); this.hb = new THREE.WebGLRenderTarget(1, 1, half); this.hc = new THREE.WebGLRenderTarget(1, 1, half);
    this.q = new THREE.WebGLRenderTarget(1, 1, half); this.qb = new THREE.WebGLRenderTarget(1, 1, half);
    this.e = new THREE.WebGLRenderTarget(1, 1, half); this.eb = new THREE.WebGLRenderTarget(1, 1, half);
    this.f = new THREE.WebGLRenderTarget(1, 1, half); this.fb = new THREE.WebGLRenderTarget(1, 1, half);
    const sm = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    this.mDown = sm(DOWN, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.mBright = sm(BRIGHT, { t: { value: null }, px: { value: new THREE.Vector2() }, thr: { value: 0.9 }, knee: { value: 0.25 } });
    this.mBlur = sm(BLUR, { t: { value: null }, dir: { value: new THREE.Vector2() } });
    this.mAO = sm(AO, { tD: { value: null }, uNear: { value: 1 }, uFar: { value: 2200 }, uP: { value: 2.7 }, uAsp: { value: 1 }, uR: { value: 0.7 } });
    this.white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.white.needsUpdate = true;
    this.mComp = sm(COMP, { tScene: { value: null }, tBlur: { value: null }, tB1: { value: null }, tB2: { value: null }, tB3: { value: null },
      tAire: { value: null }, uAire: { value: 0 }, uAireC: { value: new THREE.Color() }, uEnc: { value: 0 }, uTilt: { value: 0 }, uFocusY: { value: 0.5 }, uBand: { value: 0.16 }, uBloom: { value: 0.2 }, uVig: { value: 0.2 }, uSat: { value: 1 }, uCon: { value: 1 },
      uTint: { value: new THREE.Color(1, 1, 1) }, uAspect: { value: new THREE.Vector2(1, 1) }, tAO: { value: null }, uAO: { value: 0 }, tD: { value: null }, uDof: { value: 0 }, uFz: { value: 0 }, uNear: { value: 1 }, uFar: { value: 2200 } });
    this.mHist = sm(DOWN_AGUA, { t: { value: null }, tD: { value: null }, px: { value: new THREE.Vector2() }, uNear: { value: 1 }, uFar: { value: 2200 } });
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.black.needsUpdate = true;
    // salida con menos puntos (scale < 1): se compone chico, se reconstruye al tamaño de la pantalla y se afina
    this.scale = 1; this.sharp = 0.5; const o8 = { depthBuffer: false, stencilBuffer: false };
    this.low = new THREE.WebGLRenderTarget(1, 1, o8); this.up = new THREE.WebGLRenderTarget(1, 1, o8);
    this.mUp = sm(SUBIR, { t: { value: null }, uSrc: { value: new THREE.Vector2() } }); this.mSharp = sm(AFINAR, { t: { value: null }, uFil: { value: 1 } });
    this.mFx = sm(BORDES, { t: { value: null }, px: { value: new THREE.Vector2() }, uDit: { value: 0 } }); this.fx = new THREE.WebGLRenderTarget(1, 1, o8);
    // ¿bordes suaves de la placa (4 muestras) o los nuestros? Se elige según la placa de video; ?bordes=placa o ?bordes=imagen lo fija
    const qb = new URLSearchParams(location.search).get('bordes'); let gpu = ''; try { const x = r.getContext(), e = x.getExtension('WEBGL_debug_renderer_info'); gpu = e ? x.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; } catch (e) { /* sin dato */ }
    this.fijo = !!qb; this.msaa = qb ? qb !== 'imagen' : !/intel|uhd|iris|mali|adreno|powervr|swiftshader|llvmpipe|basic render|radeon\(tm\) (graphics|vega)/i.test(gpu) || /arc\(tm\)|arc a|arc b/i.test(gpu);
    if (this.gl2) this.rtOpts.samples = this.rt.samples = this.msaa ? 4 : 0;
    this.w = 1; this.hgt = 1; this.aire = this.gl2 && this.hdr ? new Aire(this) : null;
  }
  // cambia de un modo a otro (lo pide calidad.js si la PC no llega)
  muestras(on) { if (!this.gl2 || this.fijo || on === this.msaa) return; this.msaa = on; this.rtOpts.samples = this.rt.samples = on ? 4 : 0; this.rt.dispose(); this.histOk = false; }
  get on() { return this.level > 0; }
  get aireOn() { return !!(this.aire && this.aire.pasos && this.level >= 2); }   // si está, la neblina de siempre (planos) no hace falta
  setSize(w, h) {
    this.w = w; this.hgt = h; this.rt.setSize(w, h);
    const s = (t, d) => t.setSize(Math.max(1, Math.round(w / d)), Math.max(1, Math.round(h / d)));
    s(this.hist, 2); this.histOk = false; s(this.h, 2); s(this.hb, 2); s(this.hc, 2); s(this.q, 4); s(this.qb, 4); s(this.e, 8); s(this.eb, 8); s(this.f, 16); s(this.fb, 16); if (this.aire) this.aire.setSize(w, h);
    this.mComp.uniforms.uAspect.value.set(w / h, 1);
  }
  // antes de dibujar la escena: todo va a la textura con antialias
  begin() {
    if (!this.on) return; const D = this.r.domElement, k = this.gl2 ? this.scale : 1, w = Math.round(D.width * k), h = Math.round(D.height * k);
    if (this.rt.width !== w || this.rt.height !== h) this.setSize(w, h);
    this.r.setRenderTarget(this.rt);
  }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  blur(src, tmp, s, de = src) { const m = this.mBlur, u = m.uniforms; u.t.value = de.texture; u.dir.value.set(s / src.width, 0); this.pass(m, tmp); u.t.value = tmp.texture; u.dir.value.set(0, s / src.height); this.pass(m, src); }
  // o = { hour, night, storm, dist, focus, camera, title }
  end(o) {
    if (!this.on) return;
    const r = this.r, ac = r.autoClear; r.autoClear = true;
    const U = this.mComp.uniforms, full = this.level >= 2;
    // ---- color por hora (y gris si hay tormenta)
    let i = 0; while (i < GRADE.length - 2 && GRADE[i + 1][0] <= o.hour) i++;
    const A = GRADE[i], B = GRADE[i + 1], k = clamp((o.hour - A[0]) / (B[0] - A[0]), 0, 1), st = o.storm || 0;
    U.uTint.value.setRGB(lerp(A[1][0], B[1][0], k), lerp(A[1][1], B[1][1], k), lerp(A[1][2], B[1][2], k)).lerp(_c.setRGB(0.95, 0.98, 1.04), st * 0.6);
    U.uSat.value = lerp(A[2], B[2], k) * (1 - 0.25 * st); U.uCon.value = lerp(A[3], B[3], k); U.uVig.value = lerp(A[4], B[4], k) + 0.08 * st;
    // ---- resplandor: casi nada de día, fuerte de noche
    const n = o.night || 0, mb = this.mBright.uniforms;
    mb.thr.value = this.hdr ? lerp(1.35, 0.75, n) : lerp(0.92, 0.5, n); mb.knee.value = this.hdr ? lerp(0.6, 0.5, n) : lerp(0.12, 0.3, n); U.uBloom.value = lerp(0.1, 0.85, n) * (full ? 1 : 0.8);
    // mitad de resolución: la escena suavizada (para la maqueta) y la base del resplandor
    const cam = o.camera, dtex = this.rt.depthTexture, agua = this.ssr && dtex && o.agua !== false, mitad = agua ? this.hist : this.h, D0 = (agua ? this.mHist : this.mDown).uniforms;
    if (agua) { D0.tD.value = dtex; D0.uNear.value = cam.near; D0.uFar.value = cam.far; this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); } this.histOk = !!agua;   // la distancia solo hace falta si en este cuadro se vio agua
    D0.t.value = this.rt.texture; D0.px.value.set(1 / this.rt.width, 1 / this.rt.height); this.pass(agua ? this.mHist : this.mDown, mitad);
    mb.t.value = mitad.texture; mb.px.value.set(1 / this.h.width, 1 / this.h.height); this.pass(this.mBright, this.q);
    this.blur(this.q, this.qb, 1); this.blur(this.q, this.qb, 2);
    U.tB1.value = this.q.texture; U.tB2.value = this.black; U.tB3.value = this.black;
    if (full) { this.mDown.uniforms.t.value = this.q.texture; this.mDown.uniforms.px.value.set(1 / this.q.width, 1 / this.q.height); this.pass(this.mDown, this.e); this.blur(this.e, this.eb, 1.5); this.blur(this.e, this.eb, 3); U.tB2.value = this.e.texture;
      this.mDown.uniforms.t.value = this.e.texture; this.mDown.uniforms.px.value.set(1 / this.e.width, 1 / this.e.height); this.pass(this.mDown, this.f); this.blur(this.f, this.fb, 1.5); this.blur(this.f, this.fb, 3); U.tB3.value = this.f.texture; }
    // ---- sombra en los rincones (media resolución) y foco del modo foto, si hay textura de profundidad
    U.tD.value = dtex || this.white; U.uNear.value = cam.near; U.uFar.value = cam.far; this.mAO.uniforms.uNear.value = cam.near; this.mAO.uniforms.uFar.value = cam.far;
    U.uAO.value = 0; U.tAO.value = this.white;
    if (full && dtex && this.ao !== false) {
      const a = this.mAO.uniforms; a.tD.value = dtex; a.uP.value = cam.projectionMatrix.elements[5]; a.uAsp.value = this.hgt / this.w;
      this.pass(this.mAO, this.hc); this.blur(this.hc, this.hb, 1); U.tAO.value = this.hc.texture; U.uAO.value = lerp(0.55, 0.3, n) * (1 - 0.3 * st);
    }
    { const t = full && this.aire && o.aire ? this.aire.hace(Object.assign(o.aire, { cam }), dtex) : null; U.tAire.value = t || this.black; U.uAire.value = t ? 1 : 0; if (t) U.uAireC.value.copy(o.aire.solC); }
    U.uDof.value = full && dtex && o.photo ? o.dof || 1 : 0;
    U.uFz.value = o.photo && o.photo !== 'fp' ? -_v.copy(o.focus).applyMatrix4(cam.matrixWorldInverse).z : 0;
    // ---- maqueta: desenfoque arriba y abajo, más fuerte cuanto más lejos está la cámara
    const tilt = full ? clamp((o.dist - 40) / 120, 0, 1) * (o.title ? 1 : 0.45) : 0;   // jugando, poco desenfoque de maqueta: el mundo se ve entero, como en los 64 bits
    U.uTilt.value = tilt;
    if (tilt > 0.01 || U.uDof.value > 0) {
      if (tilt > 0.01) { _v.copy(o.focus).project(o.camera); U.uFocusY.value = clamp(_v.y * 0.5 + 0.5, 0.25, 0.75); U.uBand.value = lerp(0.22, 0.12, tilt); }
      this.blur(this.h, this.hb, 1.2, mitad); this.blur(this.h, this.hb, 2.4); U.tBlur.value = this.h.texture;
    } else U.tBlur.value = this.rt.texture;
    U.tScene.value = this.rt.texture; const D = r.domElement;
    const full1 = this.rt.width === D.width && this.rt.height === D.height, fx = !this.msaa && this.gl2, F = this.mFx.uniforms;
    if (full1 && !fx) { U.uEnc.value = 0; this.pass(this.mComp, null); }
    else {
      if (this.low.width !== this.w || this.low.height !== this.hgt) this.low.setSize(this.w, this.hgt);
      U.uEnc.value = 1; this.pass(this.mComp, this.low); let src = this.low;
      if (fx) { F.t.value = this.low.texture; F.px.value.set(1 / this.w, 1 / this.hgt); F.uDit.value = full1 ? 1 : 0; if (!full1) { if (this.fx.width !== this.w || this.fx.height !== this.hgt) this.fx.setSize(this.w, this.hgt); src = this.fx; } this.pass(this.mFx, full1 ? null : this.fx); }
      if (!full1) {
        if (this.up.width !== D.width || this.up.height !== D.height) this.up.setSize(D.width, D.height);
        this.mUp.uniforms.t.value = src.texture; this.mUp.uniforms.uSrc.value.set(this.w, this.hgt); this.pass(this.mUp, this.up);
        this.mSharp.uniforms.t.value = this.up.texture; this.mSharp.uniforms.uFil.value = this.sharp; this.pass(this.mSharp, null);
      }
    }
    r.autoClear = ac;
  }
}
const _c = new THREE.Color();
