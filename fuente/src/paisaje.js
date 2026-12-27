// El paisaje de cada pista: lo que se ve a lo lejos cuenta de qué energía se trata. Es solo decorado (nada se toca ni choca).
// Lo que se repite va en mallas instanciadas y lo quieto se funde con el resto, así suma muy pocos pedidos a la placa de video.
import * as THREE from 'three';
import { rng } from './util.js';
import { C, Lote, materiales } from './kit.js';

const PI = Math.PI, sen = Math.sin, cos = Math.cos, D = new THREE.Object3D();
// muchas copias de una pieza que se mueven por su cuenta: f(i, D, t) ubica cada una
function bandada(P, n, arma, f, sombra = false) {
  const L = new Lote(null); arma(L); L.fin(sombra); const I = L.o.children.map(m => { const q = new THREE.InstancedMesh(m.geometry, m.material, n); q.castShadow = sombra; q.frustumCulled = false; q.renderOrder = m.renderOrder; P.scene.add(q); return q; });
  const paso = t => { for (let i = 0; i < n; i++) { D.position.set(0, 0, 0); D.rotation.set(0, 0, 0); D.scale.setScalar(1); f(i, D, t); D.updateMatrix(); for (const q of I) q.setMatrixAt(i, D.matrix); } for (const q of I) q.instanceMatrix.needsUpdate = true; };
  paso(0); P.mueve((dt, t) => paso(t)); return I;
}
// parque eólico: torres quietas y rotores que giran, cada uno a su ritmo
function molinos(P, L, col = C.blanco, vel = 1) {
  for (const [x, y, z, h] of L) { P.lejos.cil(h * 0.022, h * 0.05, h, col, x, y + h / 2, z, { n: 16, m: 'mate' }); P.lejos.caja(h * 0.07, h * 0.07, h * 0.16, col, x, y + h, z, { r: h * 0.03, m: 'mate' }); }
  bandada(P, L.length, q => { for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; q.pala(9, col, cos(a) * 0.5, sen(a) * 0.5, 0, { rz: a, m: 'mate' }); } q.esf(0.9, C.nar, 0, 0, 0.2, { m: 'mate', n: 14 }); }, (i, o, t) => { const [x, y, z, h] = L[i]; o.position.set(x, y + h, z + h * 0.11); o.rotation.z = -(t * vel * (0.75 + (i * 7 % 5) * 0.09) + i * 1.3); o.scale.setScalar(h * 0.5 / 9.5); });
}
// globos aerostáticos a franjas
function globos(P, L, a = C.coral, b = C.crema) {
  bandada(P, L.length, q => { q.esf(4, (x, y, z) => Math.floor((Math.atan2(z, x) / PI + 1) * 6) % 2 ? a : b, 0, 0, 0, { n: 24, sy: 1.12, m: 'mate' }); q.cil(1.7, 0.75, 1.6, a, 0, -4.6, 0, { n: 16, m: 'mate' }); q.caja(1.5, 1.2, 1.5, C.madera, 0, -7.1, 0, { r: 0.2, sg: 1, m: 'mate' }); for (const s of [-1, 1]) for (const k of [-1, 1]) q.cil(0.05, 0.05, 1.5, C.maderaD, s * 0.55, -5.9, k * 0.55, { n: 5, m: 'mate' }); },
    (i, o, t) => { const [x, y, z, k] = L[i]; o.position.set(x + sen(t * 0.11 + i * 2) * 5, y + sen(t * 0.42 + i) * 1.3, z); o.rotation.y = t * 0.1 + i; o.scale.setScalar(k); });
}
// palmera yatay, la de los palmares del litoral
const palma = (F, x, y, z, h, r) => { F.cil(0.38, 0.6, h, 0xb98f5e, x, y + h / 2, z, { n: 10, m: 'mate' }); for (let i = 0; i < 9; i++) { const a = i * 0.698 + r() * 0.3; F.esf(1, i % 2 ? 0x5fae5a : 0x7cc46a, x + cos(a) * 1.7, y + h + 0.35 - (i % 3) * 0.3, z + sen(a) * 1.7, { ry: -a, rz: -0.42, sx: 1.9, sy: 0.16, sz: 0.55, n: 8, m: 'mate' }); } };
const casa = (F, x, y, z, k, techo, ry, luz) => { F.caja(3.4 * k, 2.6 * k, 3 * k, luz ? 0x8f9ad6 : C.crema, x, y + 1.3 * k, z, { r: 0.2 * k, ry, sg: 1, m: 'mate' }); F.cono(2.9 * k, 1.8 * k, techo, x, y + 3.4 * k, z, { n: 4, ry: ry + PI / 4, m: 'mate' }); if (luz) for (const s of [-1, 1]) F.caja(0.75 * k, 0.8 * k, 0.1, 0xffc860, x + cos(ry) * s * 0.85 * k + sen(ry) * 1.52 * k, y + 1.4 * k, z - sen(ry) * s * 0.85 * k + cos(ry) * 1.52 * k, { r: 0.04, ry, sg: 1, m: 'luz' }); };
// torre de alta tensión, de juguete
const torre = (F, x, y, z, h, col) => { for (const a of [-1, 1]) for (const b of [-1, 1]) F.cil(0.16, 0.2, h * 1.01, col, x + a * h * 0.045, y + h / 2, z + b * h * 0.045, { n: 6, rz: a * 0.075, rx: -b * 0.075, m: 'mate' }); [0.62, 0.8, 0.96].forEach((q, i) => { const w = h * (0.42 - i * 0.07); F.caja(w, 0.35, 0.5, col, x, y + h * q, z, { r: 0.12, sg: 1, m: 'mate' }); for (const s of [-1, 1]) F.cil(0.22, 0.22, 1.1, C.coral, x + s * w * 0.47, y + h * q - 0.7, z, { n: 8, m: 'mate' }); }); };

const DE = {
  viento(P, F, r) {
    molinos(P, [[-25, -15, -44, 17], [28, -15, -62, 18], [-40, -14, -78, 21], [40, -14, -96, 22], [-24, -14, -112, 22], [27, -14, -134, 25], [-46, -14, -146, 27], [-20, -14, -182, 34], [24, -14, -190, 34], [58, -14, -160, 32]]);
    globos(P, [[-22, 24, -92, 1], [28, 34, -150, 1.2], [-54, 30, -190, 1.5]], C.teal);
    // barriletes con cola
    bandada(P, 5, q => { q.caja(1.9, 1.9, 0.12, C.sol, 0, 0, 0, { r: 0.05, rz: PI / 4, sg: 1, m: 'mate' }); q.caja(0.14, 2.6, 0.2, C.coral, 0, 0, 0, { r: 0.05, sg: 1, m: 'mate' }); for (let i = 0; i < 4; i++) q.caja(0.5, 0.3, 0.08, i % 2 ? C.teal : C.coral, sen(i * 1.4) * 0.35, -1.9 - i * 0.75, 0, { r: 0.04, rz: i, sg: 1, m: 'mate' }); }, (i, o, t) => { o.position.set((i % 2 ? 1 : -1) * (17 + i * 3) + sen(t * 0.7 + i * 2) * 2.4, 13 + i * 2.2 + sen(t * 1.1 + i) * 1.3, -26 - i * 26); o.rotation.set(-0.3, (i % 2 ? -1 : 1) * 0.35, sen(t * 1.6 + i) * 0.3); o.scale.setScalar(1.5); });
  },
  agua(P, F, r) {
    // el agua que cae por el vertedero, a los costados
    bandada(P, 90, q => q.caja(0.5, 3.2, 0.3, 0xf2fbff, 0, 0, 0, { r: 0.14, sg: 1, m: 'mate' }), (i, o, t) => { const s = i % 2 ? 1 : -1, u = (t * 0.42 + i * 0.618) % 1, w = ((i * 7) % 15) / 15; o.position.set(s * (24.5 + w * 14), 15 - u * u * 22, -152 + u * 5.5 + (i % 3) * 0.5); o.scale.set(0.8 + (i % 4) * 0.35, (0.5 + u * 1.1) * (u > 0.94 ? (1 - u) * 16 : 1), 1); });
    for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) F.esf(3 + r() * 1.6, C.blanco, s * (24 + i * 3.8), -7, -145 + r() * 2, { sy: 0.4, n: 14, m: 'mate' }); }
    // arcoíris sobre la caída
    [0xff6b6b, 0xffb14d, 0xffe85c, 0x6fdc7a, 0x5bb8ff, 0xa57bea].forEach((c, i) => F.add(new THREE.TorusGeometry(47 - i * 1.5, 0.8, 6, 64, PI), c, 0, -8, -170, { m: 'vid' }));
    // veleros
    bandada(P, 5, q => { q.caps(0.75, 3.4, C.coral, 0, 0.2, 0, { rz: PI / 2, sy: 1, m: 'mate' }); q.cil(0.1, 0.1, 6.4, C.maderaD, 0, 3.4, 0, { n: 6, m: 'mate' }); q.add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0.2, 1.2, 0, 3, 1.2, 0, 0.2, 6.4, 0, 3, 1.2, 0, 0.2, 1.2, 0, 0.2, 6.4, 0, -0.2, 1.2, 0, -0.2, 5.4, 0, -2, 1.2, 0, -0.2, 5.4, 0, -0.2, 1.2, 0, -2, 1.2, 0], 3)).setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1], 3)), C.blanco); }, (i, o, t) => { const s = i % 2 ? 1 : -1; o.position.set(s * (21 + i * 3.2) + sen(t * 0.12 + i * 3) * 6, -6.7 + sen(t * 1.2 + i) * 0.2, -14 - i * 25); o.rotation.set(sen(t * 0.9 + i) * 0.05, cos(t * 0.12 + i * 3) > 0 ? 0 : PI, sen(t * 1.1 + i * 2) * 0.07); o.scale.setScalar(1.25); }, true);
    for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; palma(F, s * (40 + r() * 9), -5.6, -4 - i * 12, 6 + r() * 3, r); }
    for (const s of [-1, 1]) [0, 1].forEach(i => torre(F, s * (30 + i * 34), i ? 2 : 21, -158 - i * 8, 24, C.grisD));
  },
  sol(P, F, r) {
    // hileras de paneles sobre las lomas
    for (let i = 0; i < 44; i++) { const s = i % 2 ? 1 : -1, f = Math.floor(i / 2) % 4, x = s * (24 + f * 8.5), z = -8 - Math.floor(i / 8) * 26 - f * 3; F.cil(0.24, 0.32, 5, C.crema, x, -12.5, z, { n: 8, m: 'mate' }); F.caja(6.6, 0.3, 4.2, C.grisD, x, -9.9, z, { r: 0.1, rx: 0.6, sg: 1, m: 'mate' }); F.caja(6.2, 0.3, 3.8, 0x2f62d8, x, -9.76, z + 0.1, { r: 0.08, rx: 0.6, sg: 1 }); }
    for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1; palma(F, s * (19 + r() * 8), -15, -6 - i * 10, 10 + r() * 6, r); }
    globos(P, [[26, 26, -84, 1], [-26, 20, -128, 1.1], [58, 32, -170, 1.5]], C.nar, C.sol);
    for (let i = 0; i < 5; i++) casa(F, (i % 2 ? 1 : -1) * (34 + r() * 14), -13.6, -30 - i * 26, 1.7, [C.coral, C.teal, C.viol][i % 3], r() * 0.8 - 0.4);
  },
  biomasa(P, F, r) {
    // pilas de troncos, montañas de chips y silos
    for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, x = s * (17 + r() * 5), z = -12 - i * 21; for (let k = 0; k < 6; k++) { const f = k < 3 ? 0 : k < 5 ? 1 : 2; F.cil(1, 1, 8, k % 2 ? C.madera : 0xc98d4e, x + s * 2, -8.5 + f * 1.75, z + ((k < 3 ? k : k < 5 ? k - 2.5 : k - 4) - 1) * 2, { rz: PI / 2, n: 14, m: 'mate' }); for (const q of [-1, 1]) F.cil(0.8, 0.8, 0.1, 0xf4cd92, x + s * 2 + q * 4.02, -8.5 + f * 1.75, z + ((k < 3 ? k : k < 5 ? k - 2.5 : k - 4) - 1) * 2, { rz: PI / 2, n: 14, m: 'mate' }); } F.cil(8, 6, 6, 0x8fcf6a, x + s * 2, -12.6, z, { n: 24, m: 'mate' }); }
    for (const [x, z, h] of [[-34, -62, 17], [-42, -68, 21], [36, -96, 19], [44, -102, 15], [38, -34, 14]]) { F.cil(4, 4, h, C.gris, x, -14 + h / 2, z, { n: 28, m: 'mate' }); F.cono(4.4, 3.4, C.nar, x, -14 + h + 1.7, z, { n: 28, m: 'mate' }); for (let k = 1; k < 4; k++) F.toro(4.02, 0.14, C.grisD, x, -14 + h * k / 4, z, { rx: PI / 2, n: 28, m: 'mate' }); }
    for (const [x, z] of [[-30, -92], [32, -60], [30, -132]]) { F.cono(8, 7, 0xd9a160, x, -10, z, { n: 24, m: 'mate' }); F.cono(5, 4.6, 0xc48745, x + 7, -11, z + 3, { n: 20, m: 'mate' }); }
    // el vapor de la planta, que sube y se deshace
    bandada(P, 12, q => q.esf(1.5, C.blanco, 0, 0, 0, { n: 12, m: 'mate' }), (i, o, t) => { const u = (t * 0.09 + i / 12) % 1; o.position.set(4.4 + u * 11 + sen(t * 0.5 + i) * 0.6, 30 + u * 24, -185); o.scale.setScalar((0.7 + u * 2.4) * (u > 0.75 ? (1 - u) * 4 : 1)); });
    // pájaros
    bandada(P, 7, q => { for (const s of [-1, 1]) q.caja(1.3, 0.12, 0.4, 0x3a4a52, s * 0.6, 0, 0, { r: 0.05, rz: s * 0.35, sg: 1, m: 'mate' }); }, (i, o, t) => { const a = t * 0.16 + i * 0.13; o.position.set(cos(a) * 34 + (i % 3) * 2, 22 + (i % 4) * 1.4, -80 + sen(a) * 40 + i * 1.6); o.rotation.y = -a; o.scale.set(1, 1 + sen(t * 7 + i * 2) * 2.2, 1); });
  },
  red(P, F, r) {
    // dos líneas de alta tensión que acompañan la pista, con la energía viajando
    const T = [-1, 1].map(s => [0, 1, 2, 3, 4].map(i => [s * (25 + (i % 2) * 2), -20, 4 - i * 44, 25])), cur = []; const M = materiales().mate;
    for (const L of T) for (const [x, y, z, h] of L) { F.nube(x, y - 1, z, 1.9, 0xffeaf6); torre(F, x, y, z, h, 0x7a6fc4); }
    for (const L of T) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const a = L[i], b = L[i + 1], w = 25 * 0.35 * 0.47 * s, y = -20 + 25 * 0.8 - 1.3, c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(a[0] + w, y, a[2]), new THREE.Vector3((a[0] + b[0]) / 2 + w, y - 5, (a[2] + b[2]) / 2), new THREE.Vector3(b[0] + w, y, b[2])); cur.push(c); F.add(new THREE.TubeGeometry(c, 14, 0.13, 5), 0x4a3f8a, 0, 0, 0, { m: 'mate' }); } void M;
    const v = new THREE.Vector3(); bandada(P, cur.length * 2, q => q.esf(0.55, 0xfff07a, 0, 0, 0, { n: 10, m: 'luz' }), (i, o, t) => { cur[i >> 1].getPoint((t * 0.4 + (i & 1) * 0.5) % 1, v); o.position.copy(v); o.scale.setScalar(1 + sen(t * 9 + i) * 0.15); });
    // islas con lo que genera y lo que gasta
    molinos(P, [[-50, -8, -62, 30], [54, -6, -104, 34], [-56, -4, -150, 36]], C.crema); for (const [x, y, z] of [[-50, -8, -62], [54, -6, -104], [-56, -4, -150], [52, -10, -36], [48, -4, -164]]) { F.esf(9, 0x8fd87a, x, y - 3.4, z, { sy: 0.42, n: 22, m: 'mate' }); F.cono(7.6, 10, 0xb794d9, x, y - 9.4, z, { rx: PI, n: 20, m: 'mate' }); }
    for (const [x, y, z] of [[52, -10, -36], [48, -4, -164]]) for (let i = 0; i < 3; i++) casa(F, x - 4 + i * 4, y, z + (i % 2) * 3, 1.05, [C.coral, C.teal, C.sol][i], 0.2 * i);
    globos(P, [[-20, 30, -120, 1], [26, 38, -186, 1.3]], C.viol);
  },
  noche(P, F, r) {
    // el pueblo a lo lejos, con las ventanas prendidas
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; casa(F, s * (30 + r() * 34), -15.4 + r() * 1.5, 2 - i * 6.6 - r() * 4, 1.3 + r() * 0.9, [0x5a4a9a, 0x3f6aa8, 0x7a4a86][i % 3], (r() - 0.5) * 0.7 - s * 0.3, true); }
    molinos(P, [[-34, -14, -58, 20], [38, -14, -92, 22], [-30, -14, -134, 24], [34, -14, -166, 28]], 0x8f9ad6, 0.7);
    // halo de la luna y luciérnagas
    for (let i = 0; i < 3; i++) F.esf(8 + i * 3.2, 0xfff0c0, 38, 42, -150 - i * 2, { n: 24, m: 'vid' }); for (const [x, y, k] of [[-2, 1.6, 1.3], [1.8, -1, 1], [0.4, 2.8, 0.7], [-1.4, -2.4, 0.8]]) F.esf(k, 0xe9d9a8, 38 + x, 42 + y, -144.9 - (x * x + y * y) * 0.09, { sz: 0.4, n: 12, m: 'luz' });
    bandada(P, 46, q => q.esf(0.13, 0xe8ff7a, 0, 0, 0, { n: 8, m: 'luz' }), (i, o, t) => { const s = i % 2 ? 1 : -1, a = t * (0.3 + (i % 5) * 0.07) + i * 2.4; o.position.set(s * (8 + (i * 5 % 13)) + sen(a) * 2.2, 0.5 + (i % 7) + sen(a * 1.7) * 1.1 + (i / 46) * 3, 4 - i * 3.3 + cos(a) * 2); o.scale.setScalar(Math.max(0.01, sen(t * 1.9 + i * 1.7)) * 1.5); });
    // cada tanto, una estrella fugaz
    bandada(P, 1, q => { q.esf(0.7, 0xffffff, 0, 0, 0, { n: 10, m: 'luz' }); q.cono(0.6, 16, 0xcfe0ff, 8, 0, 0, { rz: -PI / 2, n: 10, m: 'vid' }); }, (i, o, t) => { const u = (t % 9) / 1.1, k = Math.floor(t / 9); o.position.set(60 - u * 90 - (k % 3) * 20, 74 - u * 22 + (k % 2) * 8, -200); o.rotation.z = 0.24; o.scale.setScalar(u < 1 ? 1.2 * sen(u * PI) + 0.01 : 0.001); });
  }
};
export function paisaje(P) { const f = DE[P.def.id]; if (!f) return; const F = P.lejos = new Lote(P.scene); f(P, F, rng(71)); F.fin(false); }
