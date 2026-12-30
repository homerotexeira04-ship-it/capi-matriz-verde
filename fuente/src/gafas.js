// Lo que Capi se pone en la cara y en la cabeza, calzado sobre su forma real (cabezaD): anteojos, antiparras, antifaz, gorro y corona.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cabezaD, cabezaZ } from './pelaje.js';

const OJO = [0.485, 0.075, 0.54], GIRO = 0.95;   // centro del cristal delante del ojo y hacia dónde mira: apoya en el hocico sin hundirse
const lugar = sx => new THREE.Matrix4().compose(new THREE.Vector3(sx * OJO[0], OJO[1], OJO[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.04, sx * GIRO, 0, 'YXZ')), new THREE.Vector3(1, 1, 1));
// punto de la cabeza a la altura y, mirando desde el centro con ángulo a (0: adelante), separado `s` de la piel
const borde = (a, y, s) => { const dx = Math.sin(a), dz = Math.cos(a); let t = 1.25; for (let i = 0; i < 60; i++) { const d = cabezaD(dx * t, y, dz * t); if (Math.abs(d) < 0.001) break; t -= d * 0.75; } t += s; return new THREE.Vector3(dx * t, y, dz * t); };
const tubo = (P, r, n = 24, seg = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), n, r, seg, false);
const una = L => mergeGeometries(L.map(g => { const q = g.index ? g.toNonIndexed() : g; if (q.attributes.uv) q.deleteAttribute('uv'); return q; }), false);

// marco (una sola pieza) y cristales. redondo: aro o hexágono; correa: banda por atrás en vez de patillas
export function gafas({ r = 0.145, grosor = 0.022, seg = 22, correa = 0, tapa = 0 } = {}) {
  const M = [], C = [], v = new THREE.Vector3();
  for (const sx of [-1, 1]) {
    const m = lugar(sx); M.push(new THREE.TorusGeometry(r, grosor, 7, seg).applyMatrix4(m)); C.push(new THREE.CylinderGeometry(r - 0.005, r - 0.005, 0.02, seg).rotateX(Math.PI / 2).applyMatrix4(m));
    if (tapa) M.push(new THREE.CylinderGeometry(r + 0.012, r + 0.05, 0.12, seg, 1, true).rotateX(Math.PI / 2).translate(0, 0, -0.07).applyMatrix4(m));   // goma de las antiparras
    const o = v.set(sx * r, 0.02, 0).applyMatrix4(m).clone(), P = [o]; const a0 = Math.atan2(Math.abs(o.x), o.z) + 0.22, a1 = correa ? Math.PI : 1.78;
    for (let i = 0; i <= 8; i++) P.push(borde(sx * (a0 + (a1 - a0) * i / 8), 0.09, 0.045)); if (!correa) M.push(tubo(P, 0.017, 26)); else M.push(tubo(P, correa, 34).applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 1)));
  }
  // puente por encima del hocico
  const a = v.set(-r, 0.055, 0).applyMatrix4(lugar(1)).clone(), P = [new THREE.Vector3(-a.x, a.y, a.z)]; for (const x of [-0.2, 0, 0.2]) P.push(new THREE.Vector3(x, 0.155, Math.max(cabezaZ(x, 0.155), cabezaZ(x, 0.12)) + 0.045)); P.push(a); M.push(tubo(P, grosor * 0.85, 20));
  return { marco: una(M), cristal: una(C) };
}

// antifaz: una tela que sigue la frente, el puente del hocico y los costados, con el hueco de cada ojo
export function telaAntifaz() {
  const N = 72, K = 9, A = 1.42, pos = [], idx = [], ok = [], inv = [-1, 1].map(s => lugar(s).invert()), q = new THREE.Vector3();
  const arriba = a => 0.235 + 0.075 * Math.max(0, Math.abs(a) - 0.75) - 0.05 * Math.exp(-((a / 0.16) ** 2)), abajo = a => { const u = Math.abs(a), k = Math.min(1, Math.max(0, (u - 0.36) / 0.24)); return 0.135 - 0.235 * k * k * (3 - 2 * k) + 0.16 * Math.max(0, u - 1.0) ** 0.8; };
  for (let i = 0; i <= N; i++) { const a = -A + 2 * A * i / N, y0 = abajo(a), y1 = arriba(a); for (let j = 0; j <= K; j++) { const y = y0 + (y1 - y0) * j / K, p = borde(a, y, 0.07); pos.push(p.x, p.y, p.z); const s = p.x < 0 ? 0 : 1; q.copy(p).applyMatrix4(inv[s]); ok.push(Math.hypot(q.x, q.y) > 0.135); } }
  const W = K + 1; for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const n = i * W + j, c = [n, n + W, n + W + 1, n + 1]; if (c.some(k => !ok[k])) continue; idx.push(c[0], c[1], c[2], c[0], c[2], c[3]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const aros = una([-1, 1].map(s => new THREE.TorusGeometry(0.146, 0.028, 7, 26).applyMatrix4(lugar(s).multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.03)))));
  return { tela: g, aros };
}

// pico del pañuelo: un triángulo curvado que sigue la vuelta del pecho
export function picoPanuelo(w, h, sep) {
  const N = 14, K = 8, pos = [], idx = []; for (let j = 0; j <= K; j++) { const t = j / K; for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, x = w * u * (1 - t * 0.985); pos.push(x, -h * t - 0.05 * (1 - u * u) * (1 - t) * 0.4, 0.95 * Math.sqrt(Math.max(0, 0.7 * 0.7 - x * x)) + sep); } }
  for (let j = 0; j < K; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// gorro navideño: ribete de piel, copa que se va afinando y se dobla, y pompón. Va en lugar del casco (coordenadas del casco)
export function gorroNavidad() {
  const eje = [[0, 0.02, 0, 0.605], [0, 0.22, -0.02, 0.56], [0.03, 0.46, -0.06, 0.42], [0.13, 0.68, -0.12, 0.29], [0.32, 0.80, -0.17, 0.19], [0.52, 0.74, -0.18, 0.11], [0.62, 0.60, -0.17, 0.05]], C = new THREE.CatmullRomCurve3(eje.map(e => new THREE.Vector3(e[0], e[1], e[2]))), n = 30, m = 24, pos = [], idx = [];
  const rad = t => { const u = t * (eje.length - 1), i = Math.min(eje.length - 2, Math.floor(u)), f = u - i; return eje[i][3] * (1 - f) + eje[i + 1][3] * f; };
  for (let i = 0; i <= n; i++) { const t = i / n, c = C.getPoint(t), d = C.getTangent(t), z = new THREE.Vector3(0, 0, 1), x = new THREE.Vector3().crossVectors(d, z).normalize(); z.crossVectors(x, d).normalize(); const r = rad(t); for (let j = 0; j <= m; j++) { const a = j / m * Math.PI * 2, k = r * (1 + 0.025 * Math.sin(a * 5 + t * 9) * Math.min(1, t * 4)); pos.push(c.x + (x.x * Math.cos(a) + z.x * Math.sin(a)) * k, c.y + (x.y * Math.cos(a) + z.y * Math.sin(a)) * k, c.z + (x.z * Math.cos(a) + z.z * Math.sin(a)) * k); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; idx.push(a, a + m + 1, a + m + 2, a, a + m + 2, a + 1); }
  const copa = new THREE.BufferGeometry(); copa.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); copa.setIndex(idx); copa.computeVertexNormals();
  const T = new THREE.TorusGeometry(0.615, 0.085, 10, 40).rotateX(Math.PI / 2), p = T.attributes.position; for (let i = 0; i < p.count; i++) { const h = Math.sin(i * 12.9898) * 43758.5453, f = 1 + (h - Math.floor(h) - 0.5) * 0.045; p.setXYZ(i, p.getX(i) * f, p.getY(i) * 1.1 + 0.03, p.getZ(i) * f); } T.computeVertexNormals();
  const B = new THREE.IcosahedronGeometry(0.125, 2), b = B.attributes.position; for (let i = 0; i < b.count; i++) { const h = Math.sin(Math.round(b.getX(i) * 400) * 3.1 + Math.round(b.getY(i) * 400) * 7.7 + Math.round(b.getZ(i) * 400) * 5.3) * 43758.5453, f = 1 + (h - Math.floor(h) - 0.5) * 0.12; b.setXYZ(i, b.getX(i) * f + 0.64, b.getY(i) * f + 0.52, b.getZ(i) * f - 0.17); }
  return { copa, blanco: una([T, B]) };
}

// corona de Rey: chica, apoyada entre las orejas, con forro de terciopelo
export function coronaRey() {
  const R = 0.37, Y = 0.36, oro = [], joya = []; const n = 48, H = a => 0.17 + 0.17 * Math.abs(Math.cos(a * 4)) ** 1.6, pos = [], idx = [];
  for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, h = H(a), f = 1.12; pos.push(Math.sin(a) * R, Y - 0.07, Math.cos(a) * R, Math.sin(a) * R * f, Y + h, Math.cos(a) * R * f); }
  for (let i = 0; i < n * 2; i++) { const a = i * 2; idx.push(a, a + 2, a + 3, a, a + 3, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); oro.push(g);
  for (const [y, r] of [[-0.06, 0.03], [0.09, 0.02]]) oro.push(new THREE.TorusGeometry(R * (1 + (y + 0.07) * 0.3) + 0.005, r, 7, 40).rotateX(Math.PI / 2).translate(0, Y + y, 0));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; oro.push(new THREE.SphereGeometry(0.036, 9, 7).translate(Math.sin(a) * R * 1.13, Y + H(a) + 0.02, Math.cos(a) * R * 1.13)); joya.push([Math.sin(a + 0.3927) * (R * 1.03 + 0.012), Y + 0.015, Math.cos(a + 0.3927) * (R * 1.03 + 0.012), i]); }
  return { oro: una(oro), joya, forro: new THREE.SphereGeometry(R * 1.0, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1).translate(0, Y + 0.0, 0) };
}
