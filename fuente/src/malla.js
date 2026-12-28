// Mallas más livianas, idénticas a la vista. En una PC con gráficos integrados, más de la mitad del tiempo de cada cuadro se iba
// en vértices, no en puntos: vértices repetidos y piezas enormes que se dibujaban enteras aunque se viera una esquina.
import * as THREE from 'three';

// Une los vértices exactamente iguales (posición, normal, color y todo lo demás) y arma el índice. Una caja pasa de 36 a 24.
export function soldar(g) {
  if (!g || g.index || Object.keys(g.morphAttributes).length) return g;
  const K = Object.keys(g.attributes), A = K.map(k => g.attributes[k]), n = A.length ? A[0].count : 0;
  if (n < 300 || A.some(a => a.isInterleavedBufferAttribute || !(a.array instanceof Float32Array) || a.count !== n)) return g;
  const V = A.map(a => new Int32Array(a.array.buffer, a.array.byteOffset, a.array.length)), S = A.map(a => a.itemSize), N = 1 << Math.ceil(Math.log2(n * 2)), T = new Int32Array(N).fill(-1), ix = new Uint32Array(n), de = new Uint32Array(n); let m = 0;
  for (let i = 0; i < n; i++) {
    let h = 17; for (let q = 0; q < V.length; q++) { const v = V[q], s = S[q]; for (let j = i * s, e = j + s; j < e; j++) h = Math.imul(h ^ v[j], 0x5bd1e995) ^ (h >>> 13); }
    h = (h ^ (h >>> 15)) & (N - 1);
    for (;;) {
      const u = T[h]; if (u < 0) { T[h] = m; de[m] = i; ix[i] = m++; break; }
      const o = de[u]; let ig = true; for (let q = 0; q < V.length && ig; q++) { const v = V[q], s = S[q]; for (let j = 0; j < s; j++) if (v[i * s + j] !== v[o * s + j]) { ig = false; break; } }
      if (ig) { ix[i] = u; break; } h = (h + 1) & (N - 1);
    }
  }
  if (m > n * 0.9) return g;
  K.forEach((k, q) => { const a = A[q], s = S[q], b = new Float32Array(m * s); for (let i = 0; i < m; i++) for (let j = 0; j < s; j++) b[i * s + j] = a.array[de[i] * s + j]; g.setAttribute(k, new THREE.BufferAttribute(b, s, a.normalized)); });
  g.setIndex(new THREE.BufferAttribute(m < 65536 ? Uint16Array.from(ix) : ix, 1)); return g;
}

// Parte una malla grande (con índice) en baldosas que comparten los mismos vértices: la cámara descarta las que no ve. La malla
// original queda como padre, sin dibujarse: quien la mueva o le cambie los vértices no se entera.
export function trozar(m, lado = 60, aire = 3) {
  const g = m.geometry, P = g.attributes.position, I = g.index; if (!I || I.count < 6000) return 0; const C = new Map(), a = I.array;
  for (let i = 0; i < a.length; i += 3) { const x = P.getX(a[i]), z = P.getZ(a[i]), k = Math.floor(x / lado) + ',' + Math.floor(z / lado); let l = C.get(k); if (!l) C.set(k, l = []); l.push(a[i], a[i + 1], a[i + 2]); }
  for (const l of C.values()) {
    const t = new THREE.BufferGeometry(), b = new THREE.Box3(), v = new THREE.Vector3(); for (const k in g.attributes) t.setAttribute(k, g.attributes[k]); t.setIndex(new THREE.BufferAttribute(P.count < 65536 ? Uint16Array.from(l) : Uint32Array.from(l), 1));
    for (const i of l) b.expandByPoint(v.fromBufferAttribute(P, i)); t.boundingBox = b; t.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); t.boundingSphere.radius += aire;
    const o = new THREE.Mesh(t, m.material); o.renderOrder = m.renderOrder; o.castShadow = m.castShadow; o.receiveShadow = m.receiveShadow; o.layers.mask = m.layers.mask; o.userData.noPaint = m.userData.noPaint; m.add(o);
  }
  m.isMesh = false; return C.size;   // el padre ya no se dibuja
}

// Reparte una lista de lugares (matrices) en varias mallas repetidas, una por zona
export function porZonas(geo, mat, lista, lado = 60) {
  const C = new Map(), out = []; for (const M of lista) { const k = Math.floor(M.elements[12] / lado) + ',' + Math.floor(M.elements[14] / lado); let l = C.get(k); if (!l) C.set(k, l = []); l.push(M); }
  for (const l of C.values()) { const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach((M, i) => m.setMatrixAt(i, M)); m.computeBoundingSphere(); out.push(m); } return out;
}
