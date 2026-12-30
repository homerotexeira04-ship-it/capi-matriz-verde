// El esqueleto de Capi: codos y rodillas que se doblan en curva (no se parten en dos), una columna que se inclina y gira, y una
// panza que rebota. La piel, el pelo, los trajes y la sombra comparten los mismos huesos: cada vértice sabe de qué hueso cuelga
// (aHueso) y la placa lo dobla. Lo que Capi tiene en la mano va colgado del antebrazo, así que acompaña.
import * as THREE from 'three';

// uJ: brazo izquierdo, brazo derecho, pata izquierda, pata derecha → ángulo, altura donde empieza a doblar y largo de la curva
const Y = [[-0.13, 0.27], [-0.13, 0.27], [-0.03, 0.25], [-0.03, 0.25]], PIV = -0.35, U0 = -0.42, U1 = 0.86;
export const huesosU = { uJ: { value: Y.map(([y, l]) => new THREE.Vector3(0, y, l)) }, uEsp: { value: new THREE.Vector3() }, uPan: { value: new THREE.Vector4() } };
const PARS = `
attribute float aHueso; uniform vec3 uJ[4]; uniform vec3 uEsp; uniform vec4 uPan;
void huesos(inout vec3 p, inout vec3 n) {
  if (aHueso < 0.5) return;
  if (aHueso < 4.5) {   // brazo o pata: la parte de abajo sigue un arco
    vec3 J = uJ[int(aHueso + 0.5) - 1]; float d = J.y - p.y; if (d <= 0.0 || abs(J.x) < 1e-3) return;
    float a = J.x * min(d / J.z, 1.0), r = max(d - J.z, 0.0), R = J.z / J.x, s = sin(a), c = cos(a), z = p.z;
    p.y = J.y - R * s + z * s - c * r; p.z = R * (1.0 - c) + z * c + s * r; n.yz = vec2(c * n.y + s * n.z, c * n.z - s * n.y); return;
  }
  vec3 q = p - vec3(0.0, -0.12, 0.40); p += uPan.xyz * exp(-dot(q, q) * 4.5); p.xz *= 1.0 + uPan.w * exp(-(p.y + 0.05) * (p.y + 0.05) * 6.0);
  vec3 e = uEsp * smoothstep(${U0.toFixed(2)}, ${U1.toFixed(2)}, p.y); float s = sin(e.x), c = cos(e.x); p.y -= ${PIV.toFixed(2)};
  p.yz = vec2(c * p.y - s * p.z, s * p.y + c * p.z); n.yz = vec2(c * n.y - s * n.z, s * n.y + c * n.z); s = sin(e.z); c = cos(e.z);
  p.xy = vec2(c * p.x - s * p.y, s * p.x + c * p.y); n.xy = vec2(c * n.x - s * n.y, s * n.x + c * n.y); s = sin(e.y); c = cos(e.y);
  p.xz = vec2(c * p.x + s * p.z, c * p.z - s * p.x); n.xz = vec2(c * n.x + s * n.z, c * n.z - s * n.x); p.y += ${PIV.toFixed(2)};
}
`;
// agrega los huesos a cualquier material (también al de la silueta y al de la sombra)
export function conHuesos(m) {
  if (m.userData.huesos) return m; m.userData.huesos = true; const o = m.onBeforeCompile, k = m.customProgramCacheKey, propia = k !== THREE.Material.prototype.customProgramCacheKey;
  m.onBeforeCompile = (sh, r) => {
    o.call(m, sh, r); Object.assign(sh.uniforms, huesosU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n { vec3 hp = position; huesos(hp, objectNormal); }').replace('#include <project_vertex>', ' { vec3 hn = vec3(0.0); huesos(transformed, hn); }\n#include <project_vertex>');
  };
  m.customProgramCacheKey = () => 'huesos|' + (propia ? k.call(m) : o.toString()); return m;
}
const _e = new THREE.Euler(0, 0, 0, 'YZX'), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export class Esqueleto {
  constructor(c, scene) {
    this.c = c; this.sig = []; const rig = c.rig, miem = [c.armL, c.armR, c.legL, c.legR], pone = (o, i) => { const g = o.geometry, a = new Float32Array(g.attributes.position.count).fill(i); g.setAttribute('aHueso', new THREE.BufferAttribute(a, 1)); if (g.boundingSphere === null) g.computeBoundingSphere(); g.boundingSphere.radius += 0.25; };
    // lo quieto se lleva al sistema de su hueso, para que se doble junto con la piel
    const hornea = o => { o.updateMatrix(); const g = o.geometry = o.geometry.clone(); if (!o.isInstancedMesh) { g.applyMatrix4(o.matrix); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); } g.boundingSphere = null; };
    const fijo = o => o.isMesh && !o.children.length && !(c.jetFlames || []).includes(o) && !Object.values(c.capes || {}).some(q => q.m === o);
    // manos y pies: un grupo al final de cada miembro para lo que se agarra
    this.fin = miem.map((m, i) => { const g = new THREE.Group(); for (const o of [...m.children]) { if (fijo(o)) { hornea(o); pone(o, i + 1); } else g.add(o); } m.add(g); return g; });
    // torso: lo quieto se dobla con la columna; lo que se mueve solo (cabeza, brazos, mochila, capas) cuelga de ella a su altura
    for (const o of [...rig.children]) {
      if (o === c.legL || o === c.legR) continue; if (fijo(o)) { hornea(o); pone(o, 5); continue; }
      const y = o === c.head ? 0.86 : o === c.armL || o === c.armR ? 0.36 : o.position.y, g = new THREE.Group(); rig.add(g); g.add(o); this.sig.push([g, sm((y - U0) / (U1 - U0))]);
    }
    const vis = new Set(), sombra = conHuesos(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })); c.root.traverse(o => { if (!o.isMesh) return; if (!vis.has(o.material)) { vis.add(o.material); conHuesos(o.material); } if (o.geometry.attributes.aHueso) o.customDepthMaterial = sombra; });
    this.j = [0, 0, 0, 0]; this.b = { x: 0, v: 0, z: 0, w: 0, y0: null, v0: 0, s0: 0 }; void scene;
  }
  // d: { cL, cR: codos · kL, kR: rodillas · x, y, z: columna }. Los codos doblan hacia adelante y las rodillas hacia atrás
  pon(d) {
    const A = [d.cL, d.cR, -d.kL, -d.kR]; for (let i = 0; i < 4; i++) {
      const J = huesosU.uJ.value[i], L = Y[i][1], y0 = Y[i][0], t = Math.max(-1.6, Math.min(1.75, A[i])); J.x = t; const g = this.fin[i]; if (Math.abs(t) < 1e-3) { g.position.set(0, 0, 0); g.rotation.x = 0; continue; }
      const s = Math.sin(t), c = Math.cos(t), R = L / t; g.rotation.x = -t; g.position.set(0, y0 - R * s - c * (y0 - L), R * (1 - c) + s * (y0 - L));
    }
    huesosU.uEsp.value.set(d.x, d.y, d.z); for (const [g, u] of this.sig) { _e.set(d.x * u, d.y * u, d.z * u, 'YZX'); g.quaternion.copy(_q.setFromEuler(_e)); g.position.copy(_v.set(0, -PIV, 0).applyQuaternion(_q)).y += PIV; }
  }
  // altura a la que tiene que ir la cadera para que el pie más bajo apoye justo en el piso (t: inclinación del cuerpo, sy: estirón)
  apoyo(t, sy) {
    let m = 9; const ct = Math.cos(t), st = Math.sin(t); for (const i of [2, 3]) { const leg = i === 2 ? this.c.legL : this.c.legR, g = this.fin[i], a = g.rotation.x, ca = Math.cos(a), sa = Math.sin(a), h = leg.rotation.x, ch = Math.cos(h), sh = Math.sin(h);
      for (const z of [-0.10, 0.30]) { const y1 = g.position.y - 0.49 * ca - z * sa, z1 = g.position.z - 0.49 * sa + z * ca, y2 = -0.5 + y1 * ch - z1 * sh, z2 = y1 * sh + z1 * ch; m = Math.min(m, y2 * ct * sy - z2 * st); } } return -m + 0.01;
  }
  // la panza rebota con lo que sube y baja el cuerpo
  panza(dt, y, sp, resp) {
    const b = this.b; if (dt > 1e-4) { const v = b.y0 == null ? 0 : Math.max(-14, Math.min(14, (y - b.y0) / dt)), a = Math.max(-90, Math.min(90, (v - b.v0) / dt)), as = Math.max(-60, Math.min(60, (sp - b.s0) / dt)); b.y0 = y; b.v0 = v; b.s0 = sp; const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (let i = 0; i < n; i++) { b.v += (-260 * b.x - 11 * b.v - a * 0.16) * h; b.x += b.v * h; b.w += (-260 * b.z - 13 * b.w - as * 0.12) * h; b.z += b.w * h; } b.x = Math.max(-0.07, Math.min(0.07, b.x)); b.z = Math.max(-0.05, Math.min(0.05, b.z)); }
    huesosU.uPan.value.set(0, b.x, b.z - Math.abs(b.x) * 0.3, resp);
  }
  quieto() { this.pon({ cL: 0.28, cR: 0.28, kL: 0, kR: 0, x: 0, y: 0, z: 0 }); huesosU.uPan.value.set(0, 0, 0, 0); }
}
