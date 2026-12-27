// Funde piezas: cada pieza suelta es un pedido aparte a la placa de video, y Capi tenía más de cien. Las que comparten padre y
// material, y que nadie más del programa toca (ni se esconden ni se mueven solas), se unen en una sola malla. Se ve igual.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// todo lo que el objeto guarda en sus propiedades: eso se puede mover, esconder o repintar, así que no se toca
function guardadas(due) {
  const S = new Set(), V = new Set(), go = (v, d) => { if (!v || typeof v !== 'object' || V.has(v)) return; if (v.isObject3D) { S.add(v); return; } if (d > 4 || v.isMaterial || v.isBufferGeometry || v.isTexture || ArrayBuffer.isView(v)) return; V.add(v); if (v instanceof Map || v instanceof Set) { for (const x of v.values()) go(x, d + 1); return; } for (const k in v) { if (k === 'world' || k === 'audio' || k === 'fx' || k === 'scene' || k === 'nav') continue; go(v[k], d + 1); } };
  for (const k in due) { if (['world', 'audio', 'fx', 'scene', 'nav', 'root'].includes(k)) continue; go(due[k], 1); } return S;
}
// materiales que el objeto recuerda (se repintan con el vestuario, titilan…): quedan como están
function materiales(due) { const S = new Set(), V = new Set(), go = (v, d) => { if (!v || typeof v !== 'object' || V.has(v) || d > 4) return; if (v.isMaterial) { S.add(v); return; } if (v.isObject3D) { if (v.material) for (const m of [].concat(v.material)) S.add(m); return; } if (v.isBufferGeometry || v.isTexture || ArrayBuffer.isView(v)) return; V.add(v); for (const k in v) if (!['world', 'audio', 'fx', 'scene', 'nav'].includes(k)) go(v[k], d + 1); }; for (const k in due) if (!['world', 'audio', 'fx', 'scene', 'nav', 'root'].includes(k)) go(due[k], 1); return S; }
export function fundir(due) {
  const no = guardadas(due), mno = materiales(due), G = new Map(); let a = 0, b = 0; const r1 = v => Math.round(v * 5) / 5;
  due.root.updateMatrixWorld(true);
  due.root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || no.has(o) || o.children.length || !o.visible || Array.isArray(o.material) || o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender || Object.keys(o.userData).some(k => k[0] !== '_')) return;
    const g = o.geometry, m = o.material; if (Object.keys(g.morphAttributes).length || g.drawRange.count !== Infinity) return;
    // material común, liso y sin imagen: el color pasa a los vértices, y así se juntan piezas de colores distintos
    const lisa = m.isMeshStandardMaterial && !m.map && !m.vertexColors && !g.attributes.color && !m.transparent && !mno.has(m) && !m.normalMap && !m.emissiveMap;
    const mk = lisa ? ['L', r1(m.roughness), r1(m.metalness), m.emissive.getHex() && m.emissiveIntensity ? m.uuid : 0, m.side, m.flatShading, m.customProgramCacheKey()].join() : m.uuid;
    const k = [o.parent.uuid, mk, o.castShadow, o.receiveShadow, o.renderOrder, o.layers.mask, Object.keys(g.attributes).filter(x => x !== 'uv' || m.map).sort().map(x => x + g.attributes[x].itemSize).join()].join('|');
    if (!G.has(k)) G.set(k, []); o._lisa = lisa; G.get(k).push(o);
  });
  const mats = new Map();
  for (const [k, L] of G) {
    a += L.length; if (L.length < 2) { b++; continue; }
    const varios = L[0]._lisa && L.some(o => o.material !== L[0].material);
    const gs = L.map(o => { let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); if (!o.material.map && g.attributes.uv) g.deleteAttribute('uv'); o.updateMatrix(); g.applyMatrix4(o.matrix);
      if (o.matrix.determinant() < 0) for (const n in g.attributes) { const at = g.attributes[n], s = at.itemSize, r = at.array; for (let i = 0; i < at.count; i += 3) for (let q = 0; q < s; q++) { const t = r[i * s + q]; r[i * s + q] = r[(i + 2) * s + q]; r[(i + 2) * s + q] = t; } }
      if (varios) { const n = g.attributes.position.count, c = o.material.color, A = new Float32Array(n * 3); for (let i = 0; i < n; i++) { A[i * 3] = c.r; A[i * 3 + 1] = c.g; A[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(A, 3)); } return g; });
    const m = mergeGeometries(gs, false); if (!m) { b += L.length; continue; }
    let mat = L[0].material; if (varios) { const q = k.split('|')[1]; mat = mats.get(q); if (!mat) { const o = L[0].material; mat = o.clone(); mat.onBeforeCompile = o.onBeforeCompile; mat.customProgramCacheKey = o.customProgramCacheKey; mat.color.set(0xffffff); mat.vertexColors = true; mats.set(q, mat); } }
    const o0 = L[0], M = new THREE.Mesh(m, mat); M.castShadow = o0.castShadow; M.receiveShadow = o0.receiveShadow; M.renderOrder = o0.renderOrder; M.layers.mask = o0.layers.mask; o0.parent.add(M); for (const o of L) o.parent.remove(o); b++;
  }
  return [a, b];
}
