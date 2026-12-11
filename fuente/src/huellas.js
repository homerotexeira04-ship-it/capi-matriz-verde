// Huellas y salpicaduras: Capi deja las marcas de sus patas en la arena y el barro de la orilla, y huellas mojadas
// en la vereda cuando sale del agua (mientras gotea). En el agua baja, cada paso abre una onda que se agranda y se borra.
// Son calcomanías planas (dos InstancedMesh con un grupo fijo de piezas que se reciclan): no suman objetos con el tiempo.
import * as THREE from 'three';
import { coastD, westD } from './terrain.js';

const NP = 90, NR = 28;
const KIND = {   // color de la marca, opacidad y cuánto dura (segundos)
  arena: { c: 0x7a5e34, a: 0.7, life: 16 },
  barro: { c: 0x3e2f1f, a: 0.75, life: 22 },
  mojada: { c: 0x1e2a32, a: 0.62, life: 6 },
};

function pawTex() {   // pata de carpincho: almohadilla y cuatro dedos (las de adelante) en blanco sobre transparente
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 96; const g = cv.getContext('2d');
  g.fillStyle = '#fff';
  g.beginPath(); g.ellipse(32, 64, 17, 21, 0, 0, 7); g.fill();
  for (const [x, y, r] of [[13, 30, 8], [26, 20, 8.5], [39, 20, 8.5], [52, 30, 8]]) { g.beginPath(); g.ellipse(x, y, r, r * 1.25, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t;
}
function ringTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 18, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv);
}
function decalMat(map, add) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, uLight: { value: 1 } },
    vertexShader: 'attribute float aA; attribute vec3 aC; varying float vA; varying vec3 vC; varying vec2 vUv;\n' +
      'void main() { vUv = uv; vA = aA; vC = aC; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; uniform float uLight; varying float vA; varying vec3 vC; varying vec2 vUv;\n' +
      'void main() { float a = texture2D(map, vUv).a * vA; if (a < 0.01) discard; gl_FragColor = vec4(vC * uLight, a); }',
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
}
function pool(scene, n, geo, mat) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.geometry.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(n), 1));
  m.geometry.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
  m.frustumCulled = false; m.renderOrder = 6; m.count = n;
  const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) m.setMatrixAt(i, z);
  scene.add(m);
  return { m, t: new Float32Array(n), max: new Float32Array(n), a0: new Float32Array(n), s: new Float32Array(n), r0: new Float32Array(n), next: 0 };
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _qy = new THREE.Quaternion(), _c = new THREE.Color();

export class Huellas {
  constructor(scene, world) {
    this.w = world;
    const pg = new THREE.PlaneGeometry(0.42, 0.56); pg.rotateX(-Math.PI / 2);
    const rg = new THREE.PlaneGeometry(1, 1); rg.rotateX(-Math.PI / 2);
    this.P = pool(scene, NP, pg, decalMat(pawTex(), false));
    this.R = pool(scene, NR, rg, decalMat(ringTex(), true));
    this.wet = 0; this.drip = 0; this.ringT = 0;
  }
  // qué deja un paso en (x, z): arena o barro en la orilla, huella mojada en piso firme si Capi gotea, onda si hay agua
  surface(x, z) {
    const w = this.w, g = w.groundAt(x, z), t = w.terrainAt(x, z), wl = w.waterAt(x, z);
    if (g < wl + 0.02) return 'agua';
    const hard = g - t > 0.05;
    if (!hard && x < 1000) { const d = Math.max(coastD(x, z), westD(x, z)); if (t < wl + 0.45) return 'barro'; if (d < 5.2 && t < 2.6) return 'arena'; }
    return this.wet > 0 ? (hard || x >= 1000 ? 'mojada' : null) : null;
  }
  step(x, z, heading, side) {
    const k = this.surface(x, z); if (!k) return;
    if (k === 'agua') { this.ring(x, z, 0.25, 1.5, 1.1, 0.55); return; }
    const K = KIND[k], P = this.P, i = P.next; P.next = (i + 1) % NP;
    const hx = Math.sin(heading), hz = Math.cos(heading), px = x + hz * 0.22 * side, pz = z - hx * 0.22 * side;
    const w = this.w, y = w.groundAt(px, pz), e = 0.25;   // se apoya inclinada como el suelo
    _n.set(w.groundAt(px - e, pz) - w.groundAt(px + e, pz), 2 * e, w.groundAt(px, pz - e) - w.groundAt(px, pz + e)).normalize();
    _q.setFromUnitVectors(_up, _n).multiply(_qy.setFromAxisAngle(_up, heading + side * 0.12));
    _m.compose(_p.set(px, y + 0.03, pz), _q, _s.set(side > 0 ? 1 : -1, 1, 1)); P.m.setMatrixAt(i, _m); P.m.instanceMatrix.needsUpdate = true;
    _c.set(K.c); const C = P.m.geometry.attributes.aC; C.setXYZ(i, _c.r, _c.g, _c.b); C.needsUpdate = true;
    P.t[i] = P.max[i] = K.life * (k === 'mojada' ? 0.4 + 0.6 * Math.min(1, this.wet / 6) : 1); P.a0[i] = K.a * (k === 'mojada' ? 0.5 + 0.5 * Math.min(1, this.wet / 6) : 1);
  }
  ring(x, z, r0, r1, life, a) {
    const R = this.R, i = R.next, y = this.w.waterAt(x, z); R.next = (i + 1) % NR;
    _m.compose(_p.set(x, y + 0.04, z), _q.identity(), _s.set(r0, 1, r0)); R.m.setMatrixAt(i, _m); R.m.instanceMatrix.needsUpdate = true;
    const C = R.m.geometry.attributes.aC; C.setXYZ(i, 0.85, 0.95, 1); C.needsUpdate = true;
    R.t[i] = R.max[i] = life; R.a0[i] = a; R.s[i] = r1; R.r0[i] = r0;
  }
  // Capi salió del agua: queda mojado unos segundos (gotea y deja huellas mojadas)
  mojar(s = 7) { this.wet = Math.max(this.wet, s); }
  land(x, z, hard) {   // al caer de un salto: las dos patas juntas
    const k = this.surface(x, z); if (!k) return;
    if (k === 'agua') { this.ring(x, z, 0.3, 2.2, 1.4, 0.7); this.ring(x, z, 0.2, 1.3, 1.0, 0.5); return; }
    this.step(x, z, 0, 1); this.step(x, z, 0, -1);
  }
  update(dt, capi) {
    const w = this.w, light = 1 - 0.55 * (w.night || 0);
    this.P.m.material.uniforms.uLight.value = light; this.R.m.material.uniforms.uLight.value = 0.35 + 0.65 * light;
    // gotitas mientras está mojado
    if (this.wet > 0) {
      this.wet -= dt;
      if (!capi.swimming && (this.drip -= dt) <= 0) { this.drip = 0.05 + Math.random() * 0.12 * (1.6 - Math.min(1, this.wet / 6));
        const p = capi.pos; capi.fx.soft.emit(p.x + (Math.random() - 0.5) * 0.6, p.y + 0.5 + Math.random() * 0.5, p.z + (Math.random() - 0.5) * 0.6, 0, -0.4, 0, 0.45, 0.09, 0.05, 0xd8f2ff, 0.9, 14, 0); }
    }
    // ondas suaves cuando flota quieto o está parado en el agua baja
    if ((capi.swimming || capi.pos.y < w.waterAt(capi.pos.x, capi.pos.z)) && (this.ringT -= dt) <= 0) { this.ringT = 0.9 + Math.random() * 0.6; this.ring(capi.pos.x, capi.pos.z, 0.4, 1.6, 1.6, 0.35); }
    this.fade(this.P, dt, false); this.fade(this.R, dt, true);
  }
  fade(P, dt, grow) {
    const A = P.m.geometry.attributes.aA; let any = false;
    for (let i = 0; i < P.t.length; i++) {
      if (P.t[i] <= 0) { if (A.array[i] !== 0) { A.array[i] = 0; any = true; } continue; }
      P.t[i] -= dt; const u = 1 - Math.max(0, P.t[i]) / P.max[i];   // 0 recién hecha, 1 borrada
      A.array[i] = P.a0[i] * (grow ? (1 - u) : Math.min(1, (1 - u) / 0.4)); any = true;
      if (grow) { P.m.getMatrixAt(i, _m); _m.decompose(_p, _q, _s); const r0 = P.r0[i], r = r0 + (P.s[i] - r0) * (1 - (1 - u) * (1 - u)); _m.compose(_p, _q, _s.set(r, 1, r)); P.m.setMatrixAt(i, _m); P.m.instanceMatrix.needsUpdate = true; }
    }
    if (any) A.needsUpdate = true;
  }
  clear() { for (const P of [this.P, this.R]) { P.t.fill(0); const A = P.m.geometry.attributes.aA; A.array.fill(0); A.needsUpdate = true; } this.wet = 0; }
}
