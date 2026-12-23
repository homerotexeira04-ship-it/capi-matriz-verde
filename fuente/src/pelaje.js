// Pelo de verdad para Capi: varias capas finas apenas más afuera que la piel, cada una con los mechones más angostos.
// Es una sola malla repetida (un dibujo por parte del cuerpo) y sólo se usa de cerca; de lejos alcanza con la textura.
import * as THREE from 'three';
const N = 12;
export function mPelaje(mapa, rim) {
  const m = new THREE.MeshStandardMaterial({ map: mapa, vertexColors: true, roughness: 0.92 }); const U = m.userData.u = { uLargo: { value: 0.05 }, uViento: { value: 0 }, uPrim: { value: 1 / N } };
  m.onBeforeCompile = sh => {
    sh.uniforms.uPrim = U.uPrim; sh.uniforms.uLargo = U.uLargo; sh.uniforms.uViento = U.uViento; sh.uniforms.uRim = rim;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCapa; attribute float aPelo; uniform float uLargo, uViento; varying vec3 vP; varying float vCapa, vPelo;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vP = position; vCapa = aCapa; vPelo = aPelo;
  { float L = uLargo * aPelo * aCapa; vec3 cae = vec3(0.0, -0.75, -0.55) + vec3(sin(uViento * 2.1 + position.y * 5.0) * 0.12, 0.0, 0.0); cae -= normal * dot(cae, normal); transformed += normal * L * (1.0 - 0.35 * aCapa) + cae * L * aCapa * 0.95; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uRim, uPrim; varying vec3 vP; varying float vCapa, vPelo;
vec3 ha(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
  if (vPelo < 0.06) discard;
  vec3 q = vP * vec3(60.0, 50.0, 60.0), c0 = floor(q), f = fract(q); float mejor = 9.0, id = 0.0;
  for (int i = 0; i < 8; i++) { vec3 o = vec3(float(i & 1), float((i >> 1) & 1), float(i >> 2)) - step(f, vec3(0.5)); vec3 h = ha(c0 + o + 17.0); float d = length(o + 0.25 + 0.5 * h - f); if (d < mejor) { mejor = d; id = h.x; } }
  float gros = 0.62 * (1.0 - vCapa * (0.72 + 0.28 * id)) ; if (vCapa > uPrim * 1.01 && (mejor > gros || vCapa > 0.45 + 0.55 * id)) discard;
  diffuseColor.rgb *= mix(1.02, mix(0.84, 1.62, vCapa) * (0.86 + 0.30 * id), smoothstep(0.10, 0.60, vPelo));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vec3(1.0, 0.93, 0.78) * uRim * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0) * (0.4 + vCapa);');
  };
  m.customProgramCacheKey = () => 'pelaje4'; return m;
}
export function pelaje(geo, mat) {   // geo trae aPelo (0..1): cuánto pelo lleva cada zona
  const g = geo.clone(), a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = (i + 1) / N; g.setAttribute('aCapa', new THREE.InstancedBufferAttribute(a, 1));
  const m = new THREE.InstancedMesh(g, mat, N), I = new THREE.Matrix4(); for (let i = 0; i < N; i++) m.setMatrixAt(i, I); m.castShadow = false; m.receiveShadow = true; m.renderOrder = 4; m.frustumCulled = false; m.count = 0; m.visible = false; return m;
}
// cuántas capas conviene dibujar según el tamaño con que se ve a Capi (píxeles por metro)
export function capas(L, ppm) { const n = ppm > 150 ? N : ppm > 95 ? 9 : ppm > 62 ? 6 : 0; if (n) L[0].material.userData.u.uPrim.value = 1 / n; for (const m of L) { m.visible = n > 0; m.count = n; if (n && m.userData.n !== n) { m.userData.n = n; const a = m.geometry.attributes.aCapa; for (let i = 0; i < N; i++) a.array[i] = (i + 1) / n; a.needsUpdate = true; } } }

// ---- cabeza modelada como un volumen continuo: cráneo + hocico cuadrado de carpincho + cachetes ----
const L3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z), smin = (a, b, k) => { const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (b - a) / k)); return b * (1 - h) + a * h - k * h * (1 - h); };
const elip = (x, y, z, a, b, c) => { const k0 = L3(x / a, y / b, z / c), k1 = L3(x / a / a, y / b / b, z / c / c); return k1 ? k0 * (k0 - 1) / k1 : -Math.min(a, b, c); };
const caja = (x, y, z, a, b, c, r) => { const X = Math.abs(x) - a + r, Y = Math.abs(y) - b + r, Z = Math.abs(z) - c + r; return L3(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(0, Math.max(X, Y, Z)) - r; };
export const cabezaD = (x, y, z) => { let d = elip(x, y, z, 0.56, 0.515, 0.56); d = smin(d, caja(x * (1 + 0.12 * Math.max(0, z - 0.3)), y + 0.115 + (z - 0.45) * 0.10, z - 0.44, 0.40, 0.285, 0.43, 0.215), 0.14);
  const ax = Math.abs(x); d = smin(d, elip(ax - 0.27, y + 0.17, z - 0.30, 0.22, 0.20, 0.27), 0.10); d = Math.max(d, -elip(ax - 0.44, y - 0.055, z - 0.47, 0.115, 0.10, 0.10)); d = smin(d, elip(ax - 0.33, y - 0.165, z - 0.41, 0.13, 0.045, 0.10), 0.05); return d; };
export const cabezaZ = (x, y) => { let z = 1.1; for (let i = 0; i < 40; i++) { const d = cabezaD(x, y, z); if (d < 0.0008) break; z -= d * 0.8; } return z; };
export function cabezaCapi(w = 44, h = 32) {
  const g = new THREE.SphereGeometry(1, w, h), p = g.attributes.position, O = [0, -0.05, 0.16];
  for (let i = 0; i < p.count; i++) { const dx = p.getX(i), dy = p.getY(i), dz = p.getZ(i); let t = 1.4; for (let k = 0; k < 60; k++) { const d = cabezaD(O[0] + dx * t, O[1] + dy * t, O[2] + dz * t); if (Math.abs(d) < 0.0005) break; t -= d * 0.75; } p.setXYZ(i, O[0] + dx * t, O[1] + dy * t, O[2] + dz * t); }
  const n = new Float32Array(p.count * 3), e = 0.004; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = cabezaD(x + e, y, z) - cabezaD(x - e, y, z), b = cabezaD(x, y + e, z) - cabezaD(x, y - e, z), c = cabezaD(x, y, z + e) - cabezaD(x, y, z - e), l = L3(a, b, c) || 1; n[i * 3] = a / l; n[i * 3 + 1] = b / l; n[i * 3 + 2] = c / l; }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g;
}
// pinta una geometría con f(x,y,z) => [r, g, b, pelo] (r,g,b multiplican la textura del pelo)
export function pintar(g, f) { const p = g.attributes.position, c = new Float32Array(p.count * 3), a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const q = f(p.getX(i), p.getY(i), p.getZ(i)); c[i * 3] = q[0]; c[i * 3 + 1] = q[1]; c[i * 3 + 2] = q[2]; a[i] = q[3]; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aPelo', new THREE.BufferAttribute(a, 1)); return g; }
