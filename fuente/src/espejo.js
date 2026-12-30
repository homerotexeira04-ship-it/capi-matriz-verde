// Pisos espejados para los lugares chicos (Centro de Control, podio, planta de biomasa). Se dibuja el lugar otra vez desde abajo
// del piso, a la mitad de puntos, y una lámina apoyada en el piso lo muestra: borroso como un piso encerado y más fuerte cuanto
// más de costado se mira. En el mapa grande no se usa: el río refleja con su propio método, más barato.
import * as THREE from 'three';

const _n = new THREE.Vector3(0, 1, 0), _p = new THREE.Vector3(), _c = new THREE.Vector3(), _v = new THREE.Vector3(), _t = new THREE.Vector3(), _pl = new THREE.Plane(), _q = new THREE.Vector4(), _cp = new THREE.Vector4();
const VS = 'uniform mat4 uM; varying vec4 vU; varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vU = uM * w; gl_Position = projectionMatrix * viewMatrix * w; }';
const FS = `uniform sampler2D t; uniform float uK, uB; uniform vec4 uF; varying vec4 vU; varying vec3 vW;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
void main(){
  vec2 u = vU.xy / vU.w, m = (vec2(n(vW.xz * 1.7), n(vW.zx * 1.7 + 9.0)) - 0.5) * 0.006; u += m; vec3 c = vec3(0.0); float lod = uB;   // apenas ondulado, como un piso de verdad
  vec2 e = exp2(lod) / vec2(textureSize(t, 0)) * 0.75; c += textureLod(t, u, lod).rgb * 2.0 + textureLod(t, u + e, lod).rgb + textureLod(t, u - e, lod).rgb + textureLod(t, u + vec2(e.x, -e.y), lod).rgb + textureLod(t, u + vec2(-e.x, e.y), lod).rgb;
  vec3 d = normalize(cameraPosition - vW); float f = 0.30 + 0.70 * pow(1.0 - max(d.y, 0.0), 2.5), gas = 0.82 + 0.36 * n(vW.xz * 0.9), bo = uF.z > 0.0 ? 1.0 - smoothstep(uF.z - uF.w, uF.z, distance(vW.xz, uF.xy)) : 1.0;
  gl_FragColor = vec4(min(c / 6.0, vec3(3.0)), clamp(uK * f * gas * bo, 0.0, 1.0));
}`;
export class Espejo {
  // o: { y, geo, x, z, k: fuerza, b: cuánto se desenfoca, r: radio (para que se apague en el borde) }
  constructor(E, o) {
    this.E = E; this.y = o.y || 0; this.cam = new THREE.PerspectiveCamera(); this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, stencilBuffer: false });
    this.u = { t: { value: this.rt.texture }, uM: { value: new THREE.Matrix4() }, uK: { value: o.k ?? 0.5 }, uB: { value: o.b ?? 1.6 }, uF: { value: new THREE.Vector4(o.x || 0, o.z || 0, o.r || 0, o.bo || 1) } };
    this.m = new THREE.Mesh(o.geo.rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); this.m.position.set(o.x || 0, this.y, o.z || 0); this.m.renderOrder = 1; this.m.visible = false; E.scene.add(this.m);
  }
  // antes de dibujar la escena. Devuelve si dibujó (entonces el mapa de sombras ya quedó hecho)
  mira(r, cam, w, h, on) {
    this.m.visible = false; if (!on || cam.position.y <= this.y + 0.05) return false; const V = this.cam, W = Math.max(1, Math.round(w / 2)), H = Math.max(1, Math.round(h / 2)); if (this.rt.width !== W || this.rt.height !== H) this.rt.setSize(W, H);
    _p.set(0, this.y, 0); _c.setFromMatrixPosition(cam.matrixWorld); _v.subVectors(_p, _c).reflect(_n).negate().add(_p); V.position.copy(_v);
    _t.set(0, 0, -1).applyQuaternion(cam.quaternion).add(_c); _t.subVectors(_p, _t).reflect(_n).negate().add(_p); V.up.set(0, 1, 0).applyQuaternion(cam.quaternion).reflect(_n); V.lookAt(_t); V.near = cam.near; V.far = cam.far; V.updateMatrixWorld(); V.projectionMatrix.copy(cam.projectionMatrix);
    this.u.uM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(V.projectionMatrix).multiply(V.matrixWorldInverse);
    // lo que está abajo del piso no entra: se inclina el plano cercano de la cámara hasta el piso
    _pl.setFromNormalAndCoplanarPoint(_n, _p).applyMatrix4(V.matrixWorldInverse); _cp.set(_pl.normal.x, _pl.normal.y, _pl.normal.z, _pl.constant); const P = V.projectionMatrix, e = P.elements; _q.set((Math.sign(_cp.x) + e[8]) / e[0], (Math.sign(_cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); _cp.multiplyScalar(2 / _cp.dot(_q)); e[2] = _cp.x; e[6] = _cp.y; e[10] = _cp.z + 1 - 0.002; e[14] = _cp.w; V.projectionMatrixInverse.copy(P).invert();
    r.setRenderTarget(this.rt); r.clear(); r.render(this.E.scene, V); r.setRenderTarget(null); this.m.visible = true; return true;
  }
  suelta() { this.rt.dispose(); this.m.material.dispose(); }
}
