// El campo que se ve por arriba de la barranca en «Abrile camino al agua»: cuchillas, árboles y molinos detrás del borde.
import * as THREE from 'three';
import { Lote } from './kit.js';
import { copaGeo, troncoGeo } from './follaje.js';
import { copaLejana } from './entorno.js';
import { fbm, noise2, rng, smooth } from './util.js';
export class Ladera {
  constructor(J, y0) {
    const R = rng(8), S = J.scene, h = (x, z) => y0 - 0.05 + smooth(-10, -70, z) * (fbm(x * 0.022 + 5, z * 0.022) * 13 - 1.5) + smooth(-60, -190, z) * 6, c = new THREE.Color(), c2 = new THREE.Color();
    const g = new THREE.PlaneGeometry(420, 200, 90, 50).rotateX(-Math.PI / 2).translate(0, 0, -102), p = g.attributes.position, K = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, h(x, z)); c.set(0x6fb23f).lerp(c2.set(0xa9cf5c), noise2(x * 0.05, z * 0.05)).lerp(c2.set(0xc8cc70), Math.max(0, fbm(x * 0.02 + 40, z * 0.02) - 0.5) * 1.6); K.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.computeVertexNormals(); const M = new THREE.Mesh(g, J.mat(0xffffff, { vertexColors: true, roughness: 1 })); M.receiveShadow = true; S.add(M);
    const L = [[-2.4, -2, 2.6], [0.5, -2.6, 3.1], [2.6, -1.9, 2.1], [-9.6, -2.3, 2.6], [-14, -4, 3.4], [13, -3.4, 3], [17, -6, 3.6], [-20, -7, 4]]; for (let i = 0; i < 700 && L.length < 130; i++) { const x = (R() - 0.5) * 240, z = -14 - Math.pow(R(), 1.4) * 130; if (noise2(x * 0.05 + 20, z * 0.05) > 0.5) L.push([x, z, 2.6 + R() * 2.4]); }
    const mc = J.mat(0xffffff, { vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(), VE = [0x4f9a3a, 0x67ad45, 0x3f8a40, 0x86b54a]; const pone = (G, Q, so) => { const I = new THREE.InstancedMesh(G, mc, Q.length); I.castShadow = so; I.frustumCulled = false; Q.forEach(([x, z, a], i) => { m.compose(v.set(x, h(x, z) + a * 0.86, z), q.setFromAxisAngle(up, i), s.set(a * 0.6, a * 0.58, a * 0.6)); I.setMatrixAt(i, m); I.setColorAt(i, c.set(VE[i % 4]).multiplyScalar(0.94 + (i * 7 % 5) * 0.03)); }); S.add(I); }; pone(copaGeo(11), L.slice(0, 26), true); const ic = copaLejana(); pone(ic, L.slice(26), false);
    const T = new THREE.InstancedMesh(troncoGeo(), J.mat(0x7a5a3c, { roughness: 1 }), L.length); T.frustumCulled = false; T.castShadow = true; L.forEach(([x, z, k], i) => { m.compose(v.set(x, h(x, z) + k * 0.26, z), q.identity(), s.set(k * 0.06, k * 0.6, k * 0.06)); T.setMatrixAt(i, m); }); S.add(T);
    const F = new Lote(S); this.r = []; for (const [x, z, a] of [[-44, -70, 13], [-26, -84, 14], [16, -88, 15], [36, -74, 13], [58, -92, 16]]) { const y = h(x, z); F.cil(a * 0.018, a * 0.04, a, 0xf2f5f8, x, y + a / 2, z, { n: 12, m: 'mate' }); const mo = J.molino(null, 1, 0xf6f8fa, 0.01); mo.G.position.set(x, y + a, z + 0.8); mo.G.scale.setScalar(a * 0.3); this.r.push(mo); } F.fin(false); J.ent.mov.push(dt => { for (const r of this.r) r.R.rotation.z += dt * 1.1; });
  }
}
