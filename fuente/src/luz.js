// Luz del cielo para todos los materiales del juego. three solo reflejaba el sol: acá cada superficie recibe también el
// color del cielo (o del suelo) hacia el que mira, según su brillo. Se calcula con lo que el sombreador ya tiene —la luz
// ambiente y el color del horizonte de esa hora—, así que cambia sola del amanecer a la noche y no ocupa memoria.
import * as THREE from 'three';

const C = THREE.ShaderChunk;
if (!C.lights_pars_begin.includes('capiSky')) {
  C.lights_pars_begin += `
#if NUM_HEMI_LIGHTS > 0
  // color del cielo en una dirección (en el espacio de la cámara): suelo abajo, horizonte y azul arriba
  vec3 capiSky(vec3 d, float rough) {
    float y = dot(d, hemisphereLights[0].direction);
    #ifdef USE_FOG
      vec3 hor = fogColor;
    #else
      vec3 hor = hemisphereLights[0].skyColor * 0.3183;
    #endif
    vec3 top = hemisphereLights[0].skyColor * 0.3183 * vec3(0.62, 0.92, 1.18), gnd = hemisphereLights[0].groundColor * 0.3183;
    float w = 0.06 + rough * 0.6;
    return mix(gnd, mix(hor, top, smoothstep(0.0, 0.75, y)), smoothstep(-w, w, y));
  }
#endif
`;
  C.lights_fragment_maps += `
#if defined( RE_IndirectSpecular ) && NUM_HEMI_LIGHTS > 0
  { vec3 rd = reflect(-geometryViewDir, geometryNormal); rd = normalize(mix(rd, geometryNormal, material.roughness * material.roughness));
    radiance += capiSky(rd, material.roughness); }
#endif
`;
}

// ---- Luz de los faroles: un mapa del mundo visto de arriba con cuánta luz cae en cada lugar y a qué altura está el farol.
// Lo leen el suelo, las paredes, los techos y los árboles (pintura.js), sin agregar ni una luz de verdad.
const N = 1024;
export const lampU = { uLamp: { value: null }, uLampD: { value: null }, uLampB: { value: new THREE.Vector4(0, 0, 1, 1) }, uLampK: { value: 0 }, uVM: { value: 0 }, uV: { value: [...Array(16)].map(() => new THREE.Vector3(0, 0, -20)) } };
// Vista aérea del final (vista.js): con uVM en 1 solo hay luz adentro de los círculos uV (centro y radio); en el borde, la onda brilla más
export const ENC_PARS = `uniform float uVM; uniform vec3 uV[16];
float encendido(vec2 p) { if (uVM < 0.5) return 1.0; float m = 0.0, o = 0.0; for (int i = 0; i < 16; i++) { float d = distance(p, uV[i].xy), r = uV[i].z; if (r < 0.0) continue; m = max(m, smoothstep(r, r - 7.0, d)); float q = (d - r + 5.0) / 3.5; o = max(o, exp(-q * q) * step(d, r)); } return m * (1.0 + 1.3 * o); }
`;
// para las lámparas y los vidrios que no pasan por la pintura
export function encender(m) {
  const o = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { if (o) o.call(m, sh, r); sh.uniforms.uVM = lampU.uVM; sh.uniforms.uV = lampU.uV; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vEn;').replace('#include <project_vertex>', `#include <project_vertex>
    { vec4 pe = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        pe = instanceMatrix * pe;
      #endif
      vEn = (modelMatrix * pe).xz; }`); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vEn;\n' + ENC_PARS).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= encendido(vEn);'); if (m.isMeshBasicMaterial) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= min(1.6, encendido(vEn));'); };
  const k = m.customProgramCacheKey; m.customProgramCacheKey = () => 'enc|' + (k === THREE.Material.prototype.customProgramCacheKey ? o.toString() : k.call(m)); return m;
}
{ const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; lampU.uLamp.value = lampU.uLampD.value = t; }
// agua: (x, z) => [cuánta agua hay cerca, de 0 a 1, altura del agua]. Va en los dos canales que sobraban, para la neblina (aire.js)
export function bakeLamps(lamps, B, R = 8.5, agua) {
  const W = B.maxX - B.minX, D = B.maxZ - B.minZ, I = new Float32Array(N * N), Y = new Float32Array(N * N), L = new Uint8Array(N * N).fill(255), d = new Uint8Array(N * N * 4);
  for (const l of lamps) {
    const lx = l.x + Math.sin(l.ry) * 0.9, lz = l.z + Math.cos(l.ry) * 0.9, top = l.y + 4.1;
    const px = (lx - B.minX) / W * N, pz = (lz - B.minZ) / D * N, rx = R / W * N, rz = R / D * N;
    for (let j = Math.max(0, Math.floor(pz - rz)); j <= Math.min(N - 1, Math.ceil(pz + rz)); j++) for (let i = Math.max(0, Math.floor(px - rx)); i <= Math.min(N - 1, Math.ceil(px + rx)); i++) {
      const q = Math.hypot((i + 0.5 - px) / rx, (j + 0.5 - pz) / rz); if (q >= 1) continue;
      L[j * N + i] = Math.min(L[j * N + i], 255 * q); const m = q * R, v = (1 - q * q) ** 2 * 17 / (17 + m * m), k = j * N + i;   // cae con la distancia al farol, que está a 4 m de alto
      Y[k] = (Y[k] * I[k] + top * v) / (I[k] + v); I[k] += v;
    }
  }
  for (let k = 0; k < N * N; k++) { d[k * 4] = 255 * (1 - Math.exp(-I[k] * 1.1)); d[k * 4 + 1] = Math.min(255, Math.max(0, (Y[k] + 10) * 4)); d[k * 4 + 3] = 255; }
  if (agua) { const n = N / 4, g = new Float32Array((n + 1) * (n + 1) * 2); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const q = agua(B.minX + i / n * W, B.minZ + j / n * D), k = (j * (n + 1) + i) * 2; g[k] = q[0]; g[k + 1] = q[1]; } for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / 4, z = j / 4, a = Math.floor(x), b = Math.floor(z), u = x - a, v = z - b, m = c => (g[(b * (n + 1) + a) * 2 + c] * (1 - u) + g[(b * (n + 1) + a + 1) * 2 + c] * u) * (1 - v) + (g[((b + 1) * (n + 1) + a) * 2 + c] * (1 - u) + g[((b + 1) * (n + 1) + a + 1) * 2 + c] * u) * v, k = (j * N + i) * 4; d[k + 2] = 255 * m(0); d[k + 3] = Math.min(255, Math.max(0, (m(1) + 10) * 4)); } }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  const td = new THREE.DataTexture(L, N, N, THREE.RedFormat); td.magFilter = td.minFilter = THREE.LinearFilter; td.needsUpdate = true; lampU.uLampD.value = td;
  lampU.uLamp.value = t; lampU.uLampB.value.set(B.minX, B.minZ, W, D);
}
export const LAMP_PARS = '#if __VERSION__ < 300\n#define textureLod(t, u, l) texture2D(t, u)\n#endif\nuniform sampler2D uLamp; uniform vec4 uLampB; uniform float uLampK;\n' + ENC_PARS;
// pw: posición en el mundo; up: cuánto mira la superficie hacia arriba (0 pared, 1 piso)
export const LAMP_FRAG = `
  if (uLampK > 0.001) {
    vec2 lu = (vPW.xz - uLampB.xy) / uLampB.zw;
    if (lu.x > 0.0 && lu.x < 1.0 && lu.y > 0.0 && lu.y < 1.0) {
      vec4 lt = textureLod(uLamp, lu, 0.0); float ly = lt.g * 63.75 - 10.0, over = vPW.y - ly;
      float hk = mix(1.0, 0.35 * exp(-max(over, 0.0) * 1.6), smoothstep(-1.1, 0.25, over));      // por encima del farol casi no llega
      totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.72, 0.38) * lt.r * uLampK * encendido(vPW.xz) * hk;
    }
  }`;
// para materiales sin pintura (las palmeras): solo la luz de los faroles
export function lampShader(sh) {
  Object.assign(sh.uniforms, lampU);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPW;').replace('#include <begin_vertex>', `#include <begin_vertex>
    { vec4 pw = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        pw = instanceMatrix * pw;
      #endif
      vPW = (modelMatrix * pw).xyz; }`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPW;\n' + LAMP_PARS).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + LAMP_FRAG.replace('* hk;', '* hk * 0.5;'));
}

// ---- Contraluz: un filo de luz del lado de atrás y de arriba, que despega a Capi, a la gente y a los animales de lo que tienen
// detrás. No es otro sol (no hace sombras ni pide otra pasada): se calcula en el borde de cada figura, mirando desde la cámara.
export const contraU = { uCoC: { value: new THREE.Color(0.5, 0.45, 0.36) }, uCoD: { value: new THREE.Vector3(0.42, 0.72, -0.55).normalize() }, uCoF: { value: new THREE.Color(0, 0, 0) } };   // uCoF: de noche, una luz suave de frente para que no quede todo negro
export const CONTRA = f => `
  { vec3 cv = normalize(vViewPosition); float bo = 1.0 - clamp(dot(normal, cv), 0.0, 1.0); totalEmissiveRadiance += uCoC * (diffuseColor.rgb * 0.8 + 0.2) * ${f.toFixed(2)} * pow(smoothstep(0.12, 1.0, bo), 1.5) * smoothstep(-0.15, 0.6, dot(normal, uCoD));
    totalEmissiveRadiance += diffuseColor.rgb * uCoF * ${f.toFixed(2)} * (0.3 + 0.7 * max(dot(normal, vec3(0.21, 0.45, 0.868)), 0.0)); }`;
export function contraluz(m, f = 1) {
  const o = m.onBeforeCompile, k = m.customProgramCacheKey, propia = k !== THREE.Material.prototype.customProgramCacheKey;
  m.onBeforeCompile = (sh, r) => { o.call(m, sh, r); sh.uniforms.uCoC = contraU.uCoC; sh.uniforms.uCoD = contraU.uCoD; sh.uniforms.uCoF = contraU.uCoF; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uCoC; uniform vec3 uCoD; uniform vec3 uCoF;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + CONTRA(f)); };
  m.customProgramCacheKey = () => 'contra' + f + '|' + (propia ? k.call(m) : o.toString()); return m;
}
// Color y lado según la hora: de día, el color del sol y del lado de donde viene; de noche, claro de luna
const _cd = new THREE.Vector3(), _luna = new THREE.Color(0.62, 0.80, 1.15);
export function giraContraluz(cam, w, night) {
  const U = contraU, k = w.storm || 0; _cd.copy(w.sunDir).transformDirection(cam.matrixWorldInverse); const s = Math.max(-1, Math.min(1, _cd.x * 1.6));
  U.uCoD.value.x += (s * 0.55 - U.uCoD.value.x) * 0.05; U.uCoD.value.y = 0.70; U.uCoD.value.z = -0.52; U.uCoD.value.normalize();
  U.uCoC.value.copy(w.sun.color).multiplyScalar(1.15 * (1 - 0.5 * k)).lerp(_luna, night); U.uCoF.value.setRGB(0.40, 0.35, 0.29).multiplyScalar(night);
}
