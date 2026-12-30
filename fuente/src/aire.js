// La luz en el aire: rayos de sol entre edificios y árboles, el cono de cada farol de noche y la neblina baja del río al amanecer.
// No hay conos ni planos pegados: por cada punto de una imagen chica (un cuarto de la pantalla) se recorre el aire que hay entre la
// cámara y lo que se ve, y en cada paso se pregunta al mapa de sombras si ahí pega el sol, y al mapa de faroles (luz.js) si hay luz.
// Como sale de los mismos mapas que ya usa el juego, los rayos caen justo donde tienen que caer.
import * as THREE from 'three';
import { lampU, ENC_PARS } from './luz.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const FS = `#define MEDIA 0.62
precision highp sampler2DShadow;
uniform sampler2D tD; uniform sampler2DShadow tS; uniform sampler2D uLamp; uniform sampler2D uLampD; uniform vec4 uLampB; uniform float uLampK, uSol, uNie, uT, uMax, uAlto; uniform mat4 uInv, uSM; uniform vec3 uCam, uSolD, uSolC, uNieC, uLuzC; varying vec2 vUv;
${ENC_PARS}
float azar(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
void main(){
  vec4 w = uInv * vec4(vUv * 2.0 - 1.0, texture2D(tD, vUv).x * 2.0 - 1.0, 1.0); vec3 d = w.xyz / w.w - uCam; float L = length(d); d /= L;
  // solo se recorre la capa de aire que está cerca del piso: arriba no hay nada que mostrar
  float a = 0.0, b = min(L, uMax); if (uCam.y > uAlto) { if (d.y > -1e-3) { gl_FragColor = vec4(0.0); return; } a = (uAlto - uCam.y) / d.y; } else if (d.y > 1e-3) b = min(b, (uAlto - uCam.y) / d.y);
  if (b <= a) { gl_FragColor = vec4(0.0); return; }
  float dt = (b - a) / float(PASOS), t = a + dt * azar(gl_FragCoord.xy), s = 0.0, f = 0.0, n = 0.0;
  for (int i = 0; i < PASOS; i++) {
    vec3 p = uCam + d * t; t += dt;
    #ifdef SOL
    // se muestra la diferencia entre el aire con sol y el aire a la sombra, no la suma: así se ven los rayos y no un velo parejo
    float luz = MEDIA; { vec4 q = uSM * vec4(p, 1.0); q.xyz /= q.w; vec2 o = abs(q.xy - 0.5); if (max(o.x, o.y) < 0.5 && q.z < 1.0) luz = mix(textureLod(tS, q.xyz, 0.0), MEDIA, smoothstep(0.40, 0.5, max(o.x, o.y))); }
    s += (luz - MEDIA) * exp(-max(p.y, 0.0) * 0.05) * smoothstep(uMax, uMax * 0.35, t);
    #endif
    #if defined(FAROL) || defined(NIEBLA)
    vec2 lu = (p.xz - uLampB.xy) / uLampB.zw; if (lu.x < 0.0 || lu.y < 0.0 || lu.x > 1.0 || lu.y > 1.0) continue; vec4 lt = textureLod(uLamp, lu, 0.0);
    #endif
    #ifdef FAROL
    // el cono: se abre a medida que baja; un segundo mapa guarda a qué distancia está el farol más cercano
    float h = lt.g * 63.75 - 10.0 - p.y; if (h > -0.4 && h < 5.5 && lt.r > 0.02) { float r = textureLod(uLampD, lu, 0.0).r * 8.5, R = 0.35 + max(h, 0.0) * 0.52; f += smoothstep(95.0, 55.0, t) * smoothstep(R * 1.12, R * 0.45, r) * smoothstep(-0.4, 0.1, h) * smoothstep(5.5, 3.0, h) / (0.7 + max(h, 0.0) * 0.55) * encendido(p.xz); }
    #endif
    #ifdef NIEBLA
    // la neblina se apoya en el agua, se deshilacha con la altura y camina con el viento
    float y = max(p.y - (lt.a * 63.75 - 10.0) * step(0.55, lt.b), 0.0); vec2 m = p.xz * 0.05 + vec2(uT * 0.05, uT * 0.02); m += (n2(m * 0.7 + 3.1) - 0.5) * 1.6; float c = n2(m) * 0.62 + n2(m * vec2(2.7, 3.4) - vec2(uT * 0.06, p.y * 0.35)) * 0.38;
    n += smoothstep(0.40, 0.72, c) * smoothstep(0.35, 0.8, lt.b) * exp(-y * 0.5)
      #ifdef SOL
      * (0.55 + 0.45 * luz)
      #endif
      ;
    #endif
  }
  float co = max(dot(d, uSolD), 0.0), fase = 0.55 + 0.5 * co + 1.4 * pow(co, 8.0);   // mirando hacia el sol, el aire brilla más
  gl_FragColor = vec4(uLuzC * f * dt * uLampK + uNieC * (1.0 - exp(-n * dt * uNie)), s * dt * uSol * fase);   // el sol va aparte, en el cuarto canal
}`;
// El recorrido arranca en un lugar distinto en cada punto de un bloque de 4 × 4; acá se promedia ese bloque sin cruzar los bordes
const FB = `uniform sampler2D t; uniform sampler2D tD; uniform vec2 px; uniform float uNear, uFar; varying vec2 vUv;
float lz(vec2 u){ float z = texture2D(tD, u).x * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
void main(){ float z = lz(vUv), k = 1.0 / (0.6 + z * 0.05), w = 1e-4; vec4 c = vec4(0.0); for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) { vec2 u = vUv + px * (vec2(float(i), float(j)) - 1.5); float e = exp(-abs(lz(u) - z) * k); c += texture2D(t, u) * e; w += e; } c /= w;
  // del sol queda lo que se aparta del promedio de alrededor (se lee de una versión muy chica de la misma imagen): así hay rayos y no un velo
  c.a -= 0.25 * (textureLod(t, vUv + vec2(0.05, 0.05), 5.0).a + textureLod(t, vUv + vec2(-0.05, 0.05), 5.0).a + textureLod(t, vUv + vec2(0.05, -0.05), 5.0).a + textureLod(t, vUv - 0.05, 5.0).a); gl_FragColor = c; }`;

const v3 = () => ({ value: new THREE.Vector3() });
export class Aire {
  constructor(post) {
    this.p = post; const o = { type: THREE.HalfFloatType, depthBuffer: false, stencilBuffer: false }; this.a = new THREE.WebGLRenderTarget(1, 1, o); this.b = new THREE.WebGLRenderTarget(1, 1, { ...o, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.pasos = 12; this.M = new Map();
    this.u = { tD: { value: null }, tS: { value: null }, uLamp: lampU.uLamp, uLampD: lampU.uLampD, uLampB: lampU.uLampB, uVM: lampU.uVM, uV: lampU.uV, uLampK: { value: 0 }, uSol: { value: 0 }, uNie: { value: 0 }, uT: { value: 0 }, uMax: { value: 200 }, uAlto: { value: 24 }, uInv: { value: new THREE.Matrix4() }, uSM: { value: new THREE.Matrix4() }, uCam: v3(), uSolD: v3(), uSolC: { value: new THREE.Color() }, uNieC: { value: new THREE.Color() }, uLuzC: { value: new THREE.Color(1, 0.74, 0.42) } };
    this.mB = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FB, uniforms: { t: { value: null }, tD: { value: null }, px: { value: new THREE.Vector2() }, uNear: { value: 1 }, uFar: { value: 1 } }, depthTest: false, depthWrite: false });
  }
  setSize(w, h) { const q = Math.max(1, Math.round(w / 4)), k = Math.max(1, Math.round(h / 4)); this.a.setSize(q, k); this.b.setSize(q, k); }
  // cada combinación (sol, faroles, neblina) es un programa: de día no se paga nada de lo de noche
  mat(k) {
    let m = this.M.get(k); if (!m) { m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: this.u, depthTest: false, depthWrite: false, defines: { PASOS: this.pasos } }); if (k[0] === '1') m.defines.SOL = 1; if (k[1] === '1') m.defines.FAROL = 1; if (k[2] === '1') m.defines.NIEBLA = 1; this.M.set(k, m); } if (m.defines.PASOS !== this.pasos) { m.defines.PASOS = this.pasos; m.needsUpdate = true; } return m;
  }
  // o: { cam, sun, sol, solC, nie, nieC, luz, t, alto, max }. Devuelve la textura, o null si no hay nada para mostrar
  hace(o, depth) {
    if (!this.pasos || !depth) return null; const sh = o.sun && o.sun.shadow, mapa = sh && sh.map && sh.map.texture && sh.map.texture.isDepthTexture ? sh.map.texture : null, sol = mapa && o.sol > 0.004, fa = o.luz > 0.02, ni = o.nie > 0.01; if (!sol && !fa && !ni) return null;
    const U = this.u, c = o.cam; U.tD.value = depth; U.tS.value = mapa; U.uSol.value = sol ? o.sol : 0; U.uLampK.value = fa ? o.luz : 0; U.uNie.value = o.nie || 0; U.uT.value = o.t || 0; U.uAlto.value = sol ? o.alto || 24 : ni ? 9 : 7; U.uMax.value = sol ? o.max || 260 : 95; U.uInv.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); U.uCam.value.setFromMatrixPosition(c.matrixWorld);
    if (sol) { U.uSM.value.copy(sh.matrix); U.uSolD.value.subVectors(o.sun.position, o.sun.target.position).normalize(); U.uSolC.value.copy(o.solC || o.sun.color); } if (ni) U.uNieC.value.copy(o.nieC);
    const P = this.p; P.pass(this.mat((sol ? '1' : '0') + (fa ? '1' : '0') + (ni ? '1' : '0')), this.b); const B = this.mB.uniforms; B.tD.value = depth; B.uNear.value = c.near; B.uFar.value = c.far;
    B.t.value = this.b.texture; B.px.value.set(1 / this.b.width, 1 / this.b.height); P.pass(this.mB, this.a); return this.a.texture;
  }
}
