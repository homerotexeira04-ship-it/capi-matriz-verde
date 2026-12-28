// El lugar que rodea a cada juego: cielo con nubes que pasan, cuchillas hasta el horizonte, pasto que se mueve, árboles, agua con
// reflejos, pueblo a lo lejos y pájaros. Todo lo que se repite va instanciado y nada de esto se toca: es solo ambiente.
import * as THREE from 'three';
import { Lote, C, materiales } from './kit.js';
import { copaGeo, troncoGeo } from './follaje.js';
import { fbm, noise2, rng, smooth, lerp, clamp } from './util.js';

const PI = Math.PI, TAU = PI * 2, sen = Math.sin, cos = Math.cos, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), col = h => new THREE.Color(h);
const RUIDO = `float hR(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float nR(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hR(i), hR(i + vec2(1.0, 0.0)), f.x), mix(hR(i + vec2(0.0, 1.0)), hR(i + vec2(1.0, 1.0)), f.x), f.y); }
`;
const FIN = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;

// ---------- cielo ----------
// arriba y hor: colores; nubes: 0 a 1; noche: 0 a 1 (estrellas y luna); mar: nubes también por debajo (para las pistas, que flotan)
export function cieloVivo(arriba, hor, o = {}) {
  const u = { a: { value: col(arriba) }, h: { value: col(hor) }, s: { value: V(0.4, 0.7, 0.5) }, sc: { value: col(o.solC || 0xfff0cc) }, t: { value: 0 }, nu: { value: o.nubes ?? 0.5 }, no: { value: o.noche || 0 }, mar: { value: o.mar ? 1 : 0 }, luz: { value: 1 } };
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 d; uniform vec3 a, h, s, sc; uniform float t, nu, no, mar, luz;
${RUIDO}float fR(vec2 p){ return nR(p) * 0.5 + nR(p * 2.03 + 3.1) * 0.26 + nR(p * 4.1 + 7.7) * 0.15 + nR(p * 8.3 + 1.3) * 0.09; }
void main(){
  vec3 q = normalize(d); float y = q.y, k = pow(clamp(1.0 - max(y, 0.0), 0.0, 1.0), 2.6); vec3 c = mix(a, h, k); float so = max(dot(q, s), 0.0);
  c += sc * (pow(so, 9.0) * 0.16 + pow(so, 90.0) * 0.35) * (1.0 - no * 0.85) * luz; c += sc * smoothstep(0.99935, 0.99975, so) * mix(7.0, 1.6, no) * luz;
  if (no > 0.02 && y > 0.0) { vec2 g = vec2(atan(q.z, q.x) * 46.0, asin(y) * 60.0), i = floor(g), f = fract(g) - 0.5; float r = hR(i); vec2 w = (vec2(hR(i + 3.7), hR(i + 9.1)) - 0.5) * 0.6; float e = smoothstep(0.13, 0.0, length(f - w)) * step(0.86, r); c += vec3(0.9, 0.95, 1.0) * e * no * (0.55 + 0.45 * sin(t * (1.0 + r * 3.0) + r * 40.0)) * smoothstep(0.02, 0.25, y) * 1.3; }
  float ab = step(y, 0.0) * mar, yy = mix(max(y, 0.0), max(-y, 0.0), ab); if (nu > 0.01 && (y > 0.004 || ab > 0.5)) {
    vec2 p = q.xz / (yy + 0.16) * mix(1.25, 1.7, ab) + vec2(t * 0.012, t * 0.004) + ab * 9.0; float n = fR(p), v = smoothstep(0.62 - nu * 0.32, 0.86 - nu * 0.22, n + ab * 0.16); float n2 = fR(p + s.xz * 0.16), som = clamp((n - n2) * 2.6 + 0.62, 0.0, 1.0);
    vec3 cn = mix(mix(a, h, 0.55) * 0.72, vec3(1.0) * mix(1.0, 0.16, no) * (0.86 + 0.3 * pow(so, 3.0)), som); cn = mix(cn, h, smoothstep(0.32, 0.0, yy) * 0.75); c = mix(c, cn, v * smoothstep(0.0, 0.1, yy) * 0.92); }
  c = mix(c, h, smoothstep(0.03, -0.06, y) * (1.0 - mar)); gl_FragColor = vec4(c, 1.0);${FIN}
}` }); const g = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 20), m); g.renderOrder = 3; g.frustumCulled = false; g.u = u; return g;
}

// ---------- agua con reflejo del cielo, ondas y brillo de sol ----------
export function aguaViva(J, o = {}) {
  const u = { t: { value: 0 }, s: { value: J.solD }, h: { value: col(o.cielo || 0xbfe6ff) }, a: { value: col(o.hondo || 0x1f78c8) }, b: { value: col(o.claro || 0x4fb8f2) }, sc: { value: J.sun.color }, si: { value: 1 }, k: { value: o.escala || 1 }, co: { value: new THREE.Vector2(...(o.corre || [0.25, 0.1])) }, fc: { value: col(0xffffff) }, fa: { value: 60 }, fb: { value: 260 }, al: { value: o.alfa ?? 0.96 } };
  const m = new THREE.ShaderMaterial({ transparent: true, uniforms: u, vertexShader: 'varying vec3 w; varying vec3 nn; void main(){ vec4 q = modelMatrix * vec4(position, 1.0); w = q.xyz; nn = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * q; }', fragmentShader: `varying vec3 w; varying vec3 nn; uniform float t, si, k, fa, fb, al; uniform vec3 s, h, a, b, sc, fc; uniform vec2 co;
${RUIDO}float on(vec2 p){ return nR(p * 1.3 + co * t * 1.6) + nR(p * 2.7 - co.yx * t * 1.9 + 4.0) * 0.5 + nR(p * 6.1 + co * t * 2.6) * 0.22; }
void main(){ vec2 p = w.xz * k; float e = 0.12, z = on(p); vec3 n = normalize(nn + vec3(z - on(p + vec2(e, 0.0)), 0.0, z - on(p + vec2(0.0, e))) * 1.1); vec3 v = normalize(cameraPosition - w); float f = 0.05 + 0.75 * pow(1.0 - max(dot(n, v), 0.0), 3.0);
  vec3 c = mix(mix(a, b, clamp(z * 0.62, 0.0, 1.0)), h, f) * (0.45 + 0.55 * si); vec3 r = reflect(-v, n); float g = pow(max(dot(r, normalize(s)), 0.0), 140.0); c += sc * g * 2.2 * si + sc * smoothstep(1.28, 1.5, z) * 0.16 * si; float d = distance(cameraPosition, w); c = mix(c, fc, smoothstep(fa, fb, d)); gl_FragColor = vec4(c, al);${FIN} }` }); m.vivo = u; (J.aguas = J.aguas || []).push(u); return m;
}

// ---------- materiales con detalle propio ----------
// el pasto, la tierra y las copas llevan un moteado fino que se calcula en la placa: no hacen falta texturas
const moteado = (m, cod, vert = '') => { m.onBeforeCompile = s => { s.uniforms.uT = m.uT = m.uT || { value: 0 }; s.vertexShader = 'uniform float uT; varying vec3 vWp;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vec4 wq = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  wq = instanceMatrix * wq;
  #endif
  wq = modelMatrix * wq; vWp = wq.xyz; ${vert}`); s.fragmentShader = 'varying vec3 vWp;\n' + RUIDO + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + cod).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);'); }; m.customProgramCacheKey = () => 'ent' + cod.length + vert.length; return m; };

// copa simple para los árboles de lejos: redonda pero irregular
export function copaLejana() { const ig = new THREE.IcosahedronGeometry(1, 2), ip = ig.attributes.position, ic = new Float32Array(ip.count * 3); for (let i = 0; i < ip.count; i++) { _p.fromBufferAttribute(ip, i); const w = 0.8 + 0.34 * noise2(_p.x * 2.4 + 5, _p.z * 2.4 + _p.y * 2.1 + 9); ip.setXYZ(i, _p.x * w, _p.y * w, _p.z * w); const c = 0.6 + 0.5 * smooth(-0.75, 0.85, _p.y); ic.set([c, c, c], i * 3); } ig.setAttribute('color', new THREE.BufferAttribute(ic, 3)); ig.deleteAttribute('uv'); const nn = ig.attributes.normal; for (let i = 0; i < ip.count; i++) { _p.fromBufferAttribute(ip, i).normalize(); nn.setXYZ(i, _p.x, _p.y, _p.z); } return ig; }
export class Entorno {
  // o: alt(x, z) altura cerca; medio [x, z] y radio [cerca, lejos]: dónde el terreno del juego se vuelve paisaje; verdes; cerros; tinte(x, z)
  constructor(J, o = {}) {
    this.J = J; this.o = o = Object.assign({ alt: () => 0, radio: [15, 34], medio: [0, 0], est: [1, 1], cerros: 7, base: 0, verdes: [0x6fb23f, 0x93c953, 0xc3cf6a], pasto: 3600, rp: 30, arboles: 170, molinos: 5, pueblo: null, rio: null, pajaros: 12, semilla: 5, nubes: 0.5 }, o); this.R = rng(o.semilla); this.mov = []; this.S = J.scene; const n = J.noche || 0;
    if (J.domo) { J.scene.remove(J.domo); J.domo.geometry.dispose(); J.domo.material.dispose(); } J.domo = cieloVivo(o.cielo ? o.cielo[0] : J.def.cielo[0], o.cielo ? o.cielo[1] : J.def.cielo[1], { nubes: o.nubes, noche: n, solC: o.solC }); this.S.add(J.domo); this.hor = col(o.cielo ? o.cielo[1] : J.def.cielo[1]); this.S.fog = new THREE.Fog(this.hor.clone(), o.niebla ? o.niebla[0] : 60, o.niebla ? o.niebla[1] : 250);
    this.lejos = new Lote(this.S); if (o.suelo !== false) { this.terreno(); if (o.pasto) this.hierba(); } if (o.arboles) this.monte(); if (o.rio) this.elrio(); if (o.molinos) this.parque(); if (o.pueblo) this.caserio(); if (o.pajaros) this.bandada(); this.lejos.fin(false);
  }
  dist(x, z) { const o = this.o; return Math.hypot((x - o.medio[0]) / o.est[0], (z - o.medio[1]) / o.est[1]); }
  alt(x, z) {
    const o = this.o, d = this.dist(x, z), k = smooth(o.radio[0], o.radio[1], d); if (k <= 0) return o.alt(x, z); const f = o.base + (fbm(x * 0.021 + 5, z * 0.021 + 9) - 0.42) * o.cerros * 2.1 * smooth(o.radio[0], o.radio[1] * 3, d) + Math.max(0, d - 70) * 0.045 * (0.5 + noise2(x * 0.012 + 3, z * 0.012)) * (o.cerros / 7); let y = lerp(o.alt(x, z), f, k); if (o.rio) { const r = this.orilla(x, z); y = lerp(o.rio.y - 1.1, y, smooth(-0.5, o.rio.playa || 5, r)); } return y;
  }
  // distancia a la orilla del río (negativa: adentro)
  orilla(x, z) { const r = this.o.rio, c = r.z + sen(x * 0.035 + (r.f || 0)) * (r.curva ?? 7) + sen(x * 0.011) * 9; return Math.abs(z - c) - r.w / 2; }
  verde(x, z, out) { const o = this.o, a = noise2(x * 0.09, z * 0.09), b = fbm(x * 0.02 + 40, z * 0.02); out.set(o.verdes[0]).lerp(_c2.set(o.verdes[1]), a).lerp(_c2.set(o.verdes[2]), clamp((b - 0.48) * 2.2, 0, 0.75)); if (o.rio) { const r = this.orilla(x, z); if (r < 3.4) out.lerp(_c2.set(0xd9c48e), 1 - smooth(0.6, 3.4, r)); } const t = o.tinte && o.tinte(x, z); if (t) out.lerp(_c2.set(t[0]), t[1]); return out; }
  terreno() {
    const N = 132, g = new THREE.PlaneGeometry(2, 2, N, N).rotateX(-PI / 2), p = g.attributes.position, c = new Float32Array(p.count * 3), w = q => q * (32 + 236 * Math.pow(Math.abs(q), 2.6)), k = _c1; for (let i = 0; i < p.count; i++) { const x = w(p.getX(i)) + this.o.medio[0], z = w(p.getZ(i)) + this.o.medio[1]; p.setXYZ(i, x, this.alt(x, z), z); this.verde(x, z, k); c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); g.computeVertexNormals();
    const m = moteado(new THREE.MeshLambertMaterial({ vertexColors: true }), 'float dW = 1.0 - smoothstep(35.0, 110.0, length(vViewPosition)); float g1 = nR(vWp.xz * 1.9), g2 = nR(vWp.xz * 7.3), g3 = nR(vWp.xz * vec2(23.0, 17.0)); diffuseColor.rgb *= 0.9 + 0.18 * g1 + dW * (0.2 * (g2 - 0.5) + 0.2 * (g3 - 0.5));'); this.ter = new THREE.Mesh(g, m); this.ter.receiveShadow = true; this.ter.frustumCulled = false; this.S.add(this.ter);
  }
  hierba() {
    const o = this.o, R = this.R, P = [], K = [], n = 6; for (let i = 0; i < n; i++) { const a = i * TAU / n + R() * 0.7, r = 0.05 + R() * 0.1, h = 0.26 + R() * 0.26, w = 0.026 + R() * 0.016, x = cos(a) * r, z = sen(a) * r, tx = x + cos(a) * h * 0.42, tz = z + sen(a) * h * 0.42; P.push(x - sen(a) * w, 0, z + cos(a) * w, x + sen(a) * w, 0, z - cos(a) * w, tx, h, tz); K.push(0.8, 0.8, 0.76, 0.8, 0.8, 0.76, 1.3, 1.28, 1.05); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0.001), 3));
    const m = this.mp = moteado(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'diffuseColor.rgb *= 0.94 + 0.16 * nR(vWp.xz * 1.9);', 'float yh = position.y * position.y * 3.2; float vi = sin(uT * 2.1 + wq.x * 0.55 + wq.z * 0.4) + 0.5 * sin(uT * 3.7 + wq.x * 1.7); transformed.x += yh * vi * 0.16; transformed.z += yh * vi * 0.07;'); m.uT = { value: 0 }; const M = new THREE.InstancedMesh(g, m, o.pasto); M.frustumCulled = false; M.receiveShadow = true; let k = 0, f = 0; while (k < o.pasto && f++ < o.pasto * 5) { const a = R() * TAU, r = Math.sqrt(R()) * o.rp, x = o.medio[0] + cos(a) * r * o.est[0], z = o.medio[1] + sen(a) * r * o.est[1]; if ((o.libre && o.libre(x, z)) || (o.rio && this.orilla(x, z) < 2.5) || noise2(x * 0.3 + 9, z * 0.3) < 0.3) continue; const s = (0.75 + R() * 0.7) * (o.alto || 1); _m.compose(_p.set(x, this.alt(x, z) - 0.02, z), _q.setFromAxisAngle(_y, R() * TAU), _s.set(s, s * (0.8 + R() * 0.5), s)); M.setMatrixAt(k, _m); this.verde(x, z, _c1); M.setColorAt(k, _c1.multiplyScalar(0.92 + R() * 0.22)); k++; } M.count = k; this.S.add(M); this.pas = M;
    // flores del campo
    if (o.flores !== 0) { const F = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.075, 0), new THREE.MeshStandardMaterial({ roughness: 0.8 }), 150); F.frustumCulled = false; let j = 0; f = 0; while (j < 150 && f++ < 900) { const a = R() * TAU, r = Math.sqrt(R()) * o.rp * 0.9, x = o.medio[0] + cos(a) * r * o.est[0], z = o.medio[1] + sen(a) * r * o.est[1]; if ((o.libre && o.libre(x, z)) || (o.rio && this.orilla(x, z) < 3) || noise2(x * 0.22, z * 0.22 + 7) < 0.52) continue; _m.makeTranslation(x, this.alt(x, z) + 0.3 + R() * 0.12, z); F.setMatrixAt(j, _m); F.setColorAt(j++, _c1.set([0xffffff, 0xffd84a, 0xc58be8, 0xff9ab0][Math.floor(noise2(x * 0.1, z * 0.1) * 3.99)])); } F.count = j; this.S.add(F); }
  }
  // árboles: los de cerca con hojas; los de lejos, más simples
  monte() {
    const o = this.o, R = this.R, L = [], N = []; let f = 0; while (L.length < o.arboles && f++ < o.arboles * 12) { const a = R() * TAU, r = o.radio[0] * 1.1 + Math.pow(R(), 1.5) * 150, x = o.medio[0] + cos(a) * r * o.est[0], z = o.medio[1] + sen(a) * r * o.est[1]; if (noise2(x * 0.045 + 20, z * 0.045 + 4) < 0.42 || (o.rio && this.orilla(x, z) < 3.5) || (o.vista && o.vista(x, z))) continue; L.push([x, z, 1.5 + R() * 1.6 + r * 0.008, R()]); } for (const q of o.arbolitos || []) L.push([q[0], q[1], q[2], R(), true]);
    const cer = L.filter(q => q[4] || Math.hypot(q[0] - o.medio[0], q[1] - o.medio[1]) < 46), le = L.filter(q => !cer.includes(q)); const mc = this.mc = moteado(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'diffuseColor.rgb *= 0.88 + 0.26 * nR(vWp.xy * 3.1 + vWp.z);', 'float vh = 0.05 * sin(uT * 1.3 + wq.x * 0.4 + wq.z * 0.7); transformed.x += vh * (position.y + 1.0); '); mc.uT = { value: 0 }; const mt = new THREE.MeshLambertMaterial({ color: 0x7a5a3c }), tg = troncoGeo();
    const VE = [0x4f9a3a, 0x67ad45, 0x3f8a40, 0x86b54a]; const pone = (G, Q, so) => { if (!Q.length) return; const M = new THREE.InstancedMesh(G, mc, Q.length); M.castShadow = so; M.receiveShadow = so; M.frustumCulled = false; Q.forEach(([x, z, h, u], i) => { const y = this.alt(x, z), c = h * 0.62; _m.compose(_p.set(x, y + h * 0.42 + c * 0.72, z), _q.setFromAxisAngle(_y, u * TAU), _s.set(c, c * (0.86 + u * 0.3), c)); M.setMatrixAt(i, _m); M.setColorAt(i, _c1.set(VE[Math.floor(u * 3.99)]).multiplyScalar(0.92 + (u * 7 % 1) * 0.2)); }); this.S.add(M); };
    [11, 23, 47].forEach((s, k) => pone(copaGeo(s), cer.filter((_, i) => i % 3 === k), true)); const ig = copaLejana(); pone(ig, le, false);
    const T = new THREE.InstancedMesh(tg, mt, L.length); T.frustumCulled = false; T.castShadow = true; L.forEach(([x, z, h], i) => { _m.compose(_p.set(x, this.alt(x, z) + h * 0.28, z), _q.identity(), _s.set(h * 0.06, h * 0.62, h * 0.06)); T.setMatrixAt(i, _m); }); this.S.add(T); if (!L.length) T.count = 0;
  }
  elrio() { const r = this.o.rio, m = aguaViva(this.J, { cielo: this.o.cielo ? this.o.cielo[1] : this.J.def.cielo[1], escala: 0.55, corre: [0.5, 0.05], hondo: r.hondo, claro: r.claro }), q = new THREE.Mesh(new THREE.PlaneGeometry(560, r.w + 50, 1, 1).rotateX(-PI / 2), m); m.vivo.fc.value = this.hor; q.position.set(0, r.y, r.z); q.renderOrder = 2; this.S.add(q); }
  // molinos que giran a lo lejos
  parque() {
    const o = this.o, R = this.R, L = []; for (let i = 0; i < o.molinos; i++) { const x = (o.mx ? o.mx[0] : -60) + (i + R() * 0.6) * ((o.mx ? o.mx[1] : 26)), z = -78 - R() * 46, h = 15 + R() * 6; L.push([x, this.alt(x, z), z, h, R() * 6]); } for (const [x, y, z, h] of L) { this.lejos.cil(h * 0.018, h * 0.04, h, 0xf2f5f8, x, y + h / 2, z, { n: 12, m: 'mate' }); this.lejos.caja(h * 0.06, h * 0.055, h * 0.14, 0xf2f5f8, x, y + h, z, { r: h * 0.02, m: 'mate' }); }
    const A = new Lote(null); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; A.pala(9, 0xf6f8fa, cos(a) * 0.5, sen(a) * 0.5, 0, { rz: a, m: 'mate' }); } A.fin(false); const g = A.o.children[0], M = new THREE.InstancedMesh(g.geometry, g.material, L.length); M.frustumCulled = false; this.S.add(M); this.mov.push((dt, t) => { L.forEach(([x, y, z, h, f], i) => { _m.compose(_p.set(x, y + h, z + h * 0.09), _q.setFromAxisAngle(_z, -(t * (0.7 + f * 0.05) + f)), _s.setScalar(h * 0.05)); M.setMatrixAt(i, _m); }); M.instanceMatrix.needsUpdate = true; });
  }
  // casas a lo lejos; de noche, con las ventanas prendidas
  caserio() {
    const [cx, cz, n, an] = this.o.pueblo, R = this.R, F = this.lejos, no = this.J.noche || 0, T = [C.coral, 0xc9603f, 0x8c5a3a, 0x4a6a9a, 0xb84c33]; for (let i = 0; i < n; i++) { const x = cx + (R() - 0.5) * an, z = cz + (R() - 0.5) * an * 0.34, y = this.alt(x, z) - 0.2, k = 1.2 + R() * 0.8, w = 2.6 * k, d = 2.2 * k, h = (1.7 + R() * 0.7) * k, ry = (R() - 0.5) * 0.5; F.caja(w, h, d, no > 0.4 ? 0x7f8bb5 : [0xfff4dc, 0xf1e2c4, 0xe9ecef, 0xf7d9b8][i % 4], x, y + h / 2, z, { r: 0.06, sg: 1, ry, m: 'mate' }); F.cono(w * 0.78, h * 0.62, T[i % 5], x, y + h * 1.3, z, { n: 4, ry: ry + PI / 4, sz: d / w * 1.05, m: 'mate' }); if (no > 0.2) for (const s of [-0.24, 0.24]) if (R() < 0.75) F.caja(w * 0.17, h * 0.3, 0.08, 0xffc860, x + cos(ry) * s * w + sen(ry) * d * 0.51, y + h * 0.52, z - sen(ry) * s * w + cos(ry) * d * 0.51, { ry, r: 0.02, sg: 1, m: 'luz', brillo: 1.6 }); }
  }
  bandada() {
    const n = this.o.pajaros, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.1, 0, 0, 0.12, 0.46, 0, 0.01], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); const M = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: this.J.noche > 0.4 ? 0x1a2240 : 0x3a4152, side: THREE.DoubleSide }), n * 2); M.frustumCulled = false; this.S.add(M); const B = [...Array(n)].map((_, i) => ({ a: i < n * 0.6 ? 0 : 1, x: (i % 5 - 2) * 1.6 + this.R(), z: Math.abs(i % 5 - 2) * 1.5 + this.R(), f: this.R() * 6 }));
    this.mov.push((dt, t) => { B.forEach((b, i) => { const v = t * 0.085 + b.a * 3.1, r = 30 + b.a * 16, x = cos(v) * r + b.x, z = -22 + sen(v) * r * 0.55 + b.z, y = 13 + b.a * 5 + sen(t * 0.5 + b.f) * 0.8, h = Math.atan2(-sen(v) * r, cos(v) * r * 0.55), u = sen(t * 7 + b.f) * 0.6 * (sen(t * 0.4 + b.f) > -0.2 ? 1 : 0.12) + 0.12; for (const s of [0, 1]) { _q.setFromEuler(_e.set(0, h, s ? u : -u, 'YXZ')); _m.compose(_p.set(x, y, z), _q, _s.set(s ? 1 : -1, 1, 1)); M.setMatrixAt(i * 2 + s, _m); } }); M.instanceMatrix.needsUpdate = true; });
  }
  vive(dt) { const t = this.J.t; for (const f of this.mov) f(dt, t); for (const m of [this.mp, this.mc]) if (m) m.uT.value = t; const u = this.J.domo.u; u.t.value = t; u.s.value.copy(this.J.solD); u.sc.value.copy(this.J.sun.color); }
  // oscurece o aclara todo el lugar (0 día, 1 noche o tormenta)
  luz(k, tono) { const J = this.J, u = J.domo.u, d = J.def.cielo, o = this.o.cielo || d; u.a.value.set(o[0]).lerp(_c1.set(tono ? tono[0] : 0x0a1638), k); u.h.value.set(o[1]).lerp(_c1.set(tono ? tono[1] : 0x2c3f78), k); J.scene.fog.color.copy(u.h.value); this.hor.copy(u.h.value); if (!tono) u.no.value = k; u.luz.value = 1 - k * (tono ? 0.9 : 0.3); }
}
const _c1 = col(0), _c2 = col(0), _m = new THREE.Matrix4(), _p = V(), _q = new THREE.Quaternion(), _s = V(), _y = V(0, 1, 0), _z = V(0, 0, 1), _e = new THREE.Euler();
void materiales;
