// Piezas de juguete para las pistas y las maniobras en 3D: todo redondeado, de colores plenos y brillo suave.
// Cada grupo de piezas que se mueve junto es un «Lote»: se funde en una sola malla con el color en los vértices, así una
// pista entera se dibuja con pocas decenas de pedidos a la placa de video.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const C = { teal: 0x23c9b8, tealD: 0x0f8f86, crema: 0xfff4dc, arena: 0xffe6a8, sol: 0xffc62e, nar: 0xff8a2b, coral: 0xff5d5d, azul: 0x2f8df0, azulD: 0x1a4fa8, cel: 0x8fd8ff, viol: 0x8d5bd6, violD: 0x5c35a8, verde: 0x5fcf4a, verdeD: 0x2f9d3c, ok: 0x57e389, noche: 0x18305e, blanco: 0xffffff, gris: 0xc9d3e0, grisD: 0x6d7fa6, madera: 0xd9a160, maderaD: 0xb5793b, negro: 0x232a3c };

// Lo que tapa a Capi se deshace: todo lo que quede entre la cámara y él se dibuja con agujeritos (se prende solo en las pistas).
// xyz: dónde está Capi visto desde la cámara; w: 0 apagado, 1 prendido
export const despeje = { value: new THREE.Vector4(0, 0, -1, 0) };
const RU = `varying vec3 vWp; float hK(vec3 p){ p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float nK(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hK(i), hK(i + vec3(1, 0, 0)), f.x), mix(hK(i + vec3(0, 1, 0)), hK(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hK(i + vec3(0, 0, 1)), hK(i + vec3(1, 0, 1)), f.x), mix(hK(i + vec3(0, 1, 1)), hK(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
`;
const conDespeje = (m, det) => {
  m.onBeforeCompile = s => { s.uniforms.uDesp = despeje; if (det) { s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vec4 wq = vec4(transformed, 1.0);\n  #ifdef USE_INSTANCING\n  wq = instanceMatrix * wq;\n  #endif\n  vWp = (modelMatrix * wq).xyz;'); s.fragmentShader = RU + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  float ve = smoothstep(0.02, 0.16, diffuseColor.g - max(diffuseColor.r, diffuseColor.b)), ce = 1.0 - smoothstep(30.0, 110.0, length(vViewPosition)); diffuseColor.rgb *= 1.0 + (nK(vWp * 0.55) - 0.5) * mix(0.1, 0.42, ve) + ce * ve * (nK(vWp * 3.1) - 0.5) * 0.42; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.35, 1.12, 0.7), ve * smoothstep(0.45, 0.8, nK(vWp * 0.17 + 7.0)) * 0.6);'); } s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform vec4 uDesp;
void main() {
  if (uDesp.w > 0.0) { vec3 q = -vViewPosition, c = uDesp.xyz; float t = dot(q, c) / dot(c, c); if (t < 0.88) { float d = length(q - c * t), R = mix(3.0, 1.15, smoothstep(0.15, 0.75, t)), k = smoothstep(R * 0.62, R, d) + smoothstep(0.78, 0.88, t); if (k < 0.96 && k * 0.85 + 0.1 < fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))))) discard; } }`); };
  m.customProgramCacheKey = () => 'despeje' + (det ? 1 : 0); return m;
};

let M = null;
export function materiales() {
  if (M) return M;
  M = {
    plas: conDespeje(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0 })),        // plástico inflable
    mate: conDespeje(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }), true),        // lomas, nubes, tierra
    luz: new THREE.MeshBasicMaterial({ vertexColors: true }),                                            // cosas que brillan solas
    vid: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.24, depthWrite: false })   // aire, vidrio, haces de luz
  };
  for (const k in M) M[k].userData.fijo = true; return M;
}
const _c = new THREE.Color(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
// La receta de cada forma se guarda: muchas piezas repiten medidas
const memo = new Map(); const forma = (k, f) => { let g = memo.get(k); if (!g) { g = f(); if (g.attributes.uv) g.deleteAttribute('uv'); if (!g.index) { const n = g.attributes.position.count, ix = new Uint32Array(n); for (let i = 0; i < n; i++) ix[i] = i; g.setIndex(new THREE.BufferAttribute(ix, 1)); } memo.set(k, g); } return g; };
export const olvidarFormas = () => { for (const g of memo.values()) g.dispose(); memo.clear(); };

export class Lote {
  constructor(padre) { this.o = new THREE.Group(); if (padre) padre.add(this.o); this.P = {}; }
  // g: geometría; col: color (o función que lo da según la posición); T: { rx, ry, rz, s, sx, sy, sz, m: material }
  add(g, col, x = 0, y = 0, z = 0, T = {}) {
    const k = g.clone(); if (k.attributes.uv) k.deleteAttribute('uv'); if (!k.index) k.setIndex([...Array(k.attributes.position.count).keys()]); const n = k.attributes.position.count, a = new Float32Array(n * 3);
    if (typeof col === 'function') { const p = g.attributes.position; for (let i = 0; i < n; i++) { _c.setHex(col(p.getX(i), p.getY(i), p.getZ(i))); a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; } }
    else { _c.setHex(col); const e = T.brillo || 1; for (let i = 0; i < n; i++) { a[i * 3] = _c.r * e; a[i * 3 + 1] = _c.g * e; a[i * 3 + 2] = _c.b * e; } }
    k.setAttribute('color', new THREE.BufferAttribute(a, 3)); const s = T.s || 1;
    k.applyMatrix4(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(T.rx || 0, T.ry || 0, T.rz || 0, 'YXZ')), _s.set(s * (T.sx || 1), s * (T.sy || 1), s * (T.sz || 1))));
    (this.P[T.m || 'plas'] = this.P[T.m || 'plas'] || []).push(k); return this;
  }
  caja(w, h, d, col, x, y, z, T = {}) { const r = Math.min(T.r ?? 0.3, w / 2.02, h / 2.02, d / 2.02), sg = T.sg || 3; return this.add(forma(`c${w},${h},${d},${r},${sg}`, () => new RoundedBoxGeometry(w, h, d, sg, r)), col, x, y, z, T); }
  cil(a, b, h, col, x, y, z, T = {}) { const n = T.n || 32; return this.add(forma(`y${a},${b},${h},${n}`, () => new THREE.CylinderGeometry(a, b, h, n)), col, x, y, z, T); }
  caps(r, L, col, x, y, z, T = {}) { return this.add(forma(`p${r},${L}`, () => new THREE.CapsuleGeometry(r, L, 5, 16)), col, x, y, z, T); }
  toro(R, t, col, x, y, z, T = {}) { return this.add(forma(`t${R},${t},${T.n || 40}`, () => new THREE.TorusGeometry(R, t, 12, T.n || 40)), col, x, y, z, T); }
  esf(r, col, x, y, z, T = {}) { return this.add(forma(`e${r},${T.n || 20}`, () => new THREE.SphereGeometry(r, T.n || 20, Math.round((T.n || 20) * 0.65))), col, x, y, z, T); }
  cono(r, h, col, x, y, z, T = {}) { return this.add(forma(`k${r},${h},${T.n || 28}`, () => new THREE.ConeGeometry(r, h, T.n || 28)), col, x, y, z, T); }
  chato(R, col, x, y, z, T = {}) { return this.add(forma(`d${R},${T.n || 48}`, () => new THREE.CircleGeometry(R, T.n || 48).rotateX(-Math.PI / 2)), col, x, y, z, T); }   // disco apoyado en el piso
  anillo(r0, r1, col, x, y, z, T = {}) { return this.add(forma(`a${r0},${r1}`, () => new THREE.RingGeometry(r0, r1, 56).rotateX(-Math.PI / 2)), col, x, y, z, T); }
  // cilindro con franjas a lo largo de su eje: acostado (eje x) o parado (eje: 'y')
  rayas(r, L, c1, c2, n, x, y, z, T = {}) { const Y = T.eje === 'y', Z = T.eje === 'z'; for (let i = 0; i < n; i++) { const d = (i + 0.5 - n / 2) * L / n; this.cil(r, r, L / n, i % 2 ? c2 : c1, x + (Y || Z ? 0 : d), y + (Y ? d : 0), z + (Z ? d : 0), { n: 28, rz: Y || Z ? 0 : Math.PI / 2, rx: Z ? Math.PI / 2 : 0, m: T.m, brillo: T.brillo }); } return this; }
  // pala de molino, con su forma: ancha cerca del buje y fina en la punta
  pala(L, col, x, y, z, T = {}) { return this.add(forma(`w${L}`, () => { const s = new THREE.Shape(); s.moveTo(0, -0.42); s.bezierCurveTo(L * 0.15, -1.12, L * 0.35, -1.0, L, -0.16); s.quadraticCurveTo(L + 0.35, 0.02, L, 0.2); s.bezierCurveTo(L * 0.5, 0.5, L * 0.2, 0.55, 0, 0.42); const g = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.2, bevelThickness: 0.2, bevelSegments: 3, curveSegments: 12 }); g.translate(0, 0, -0.15); return g; }), col, x, y, z, T); }
  flecha(w, h, col, x, y, z, T = {}) { return this.add(forma(`f${w},${h}`, () => { const s = new THREE.Shape(); s.moveTo(0, h / 2); s.lineTo(w / 2, -h * 0.1); s.lineTo(w / 2, -h / 2); s.lineTo(0, 0); s.lineTo(-w / 2, -h / 2); s.lineTo(-w / 2, -h * 0.1); s.closePath(); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); }), col, x, y, z, T); }   // punta hacia −z
  rayo(k, col, x, y, z, T = {}) { return this.add(forma(`r${k}`, () => { const s = new THREE.Shape(); [[0.12, 1], [-0.55, -0.12], [-0.06, -0.12], [-0.2, -1], [0.55, 0.2], [0.06, 0.2]].forEach(([a, b], i) => i ? s.lineTo(a * k, b * k) : s.moveTo(a * k, b * k)); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: k * 0.22, bevelEnabled: true, bevelSize: k * 0.05, bevelThickness: k * 0.05, bevelSegments: 2 }); g.translate(0, 0, -k * 0.11); return g; }), col, x, y, z, T); }
  nube(x, y, z, k = 1, col = 0xffffff) { [[0, 0, 0, 3], [3, -0.4, 0.5, 2.3], [-3, -0.5, 0.2, 2.2], [1.2, 1.4, -0.4, 2.2], [-1.4, 1, 0.4, 1.9], [5.2, -0.9, 0, 1.4], [-5, -1, 0, 1.3]].forEach(([a, b, c, R]) => this.esf(R, col, x + a * k, y + b * k, z + c * k, { s: k, m: 'mate', n: 16 })); return this; }
  // funde las piezas; cs: hace sombra
  fin(cs = true) {
    for (const k in this.P) { const g = mergeGeometries(this.P[k], false); for (const q of this.P[k]) q.dispose(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, materiales()[k]); m.castShadow = cs && (k === 'plas' || k === 'mate'); m.receiveShadow = k === 'plas' || k === 'mate'; if (k === 'vid') m.renderOrder = 4; m.name = k; this.o.add(m); }
    this.P = {}; return this.o;
  }
}

// Cartel con texto: una textura de lienzo; devuelve la malla y una función para cambiar lo que dice
export function letrero(w, h, dibuja, o = {}) {
  const c = document.createElement('canvas'), k = o.res || 64; c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (o.vivo) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.pinta = (...a) => { g.clearRect(0, 0, c.width, c.height); dibuja(g, c.width, c.height, ...a); t.needsUpdate = true; }; m.pinta(...(o.args || [])); return m;
}
export const hex = c => '#' + c.toString(16).padStart(6, '0');
// achica la letra hasta que entre en el ancho
export const letra = (g, s, x, y, px, max, col, fam = '"Lilita One"', peso = '400') => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; do { g.font = `${peso} ${px}px ${fam}, sans-serif`; px -= 2; } while (px > 8 && g.measureText(s).width > max); g.fillText(s, x, y); };
export const cartelFondo = (g, W, H, col, r = 0.22) => { g.fillStyle = hex(col); g.beginPath(); g.roundRect(0, 0, W, H, H * r); g.fill(); };

// Suelta la memoria de la placa de todo lo que cuelga de un objeto (menos los materiales compartidos)
export function soltar(o) {
  o.traverse(q => { if (!q.isMesh && !q.isPoints && !q.isLine) return; if (q.userData.ajeno) return; if (q.geometry) q.geometry.dispose(); for (const m of Array.isArray(q.material) ? q.material : [q.material]) if (m && !m.userData.fijo) { for (const k in m) if (m[k] && m[k].isTexture && !m[k].userData.fijo) m[k].dispose(); m.dispose(); } if (q.isInstancedMesh) q.dispose(); });
}
