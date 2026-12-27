// Sombras del sol, más livianas y con el mismo dibujo.
// 1) three guarda la profundidad empaquetada en colores y, por cada punto de la pantalla, lee 16 veces ese mapa y compara
//    a mano. Acá el mapa es una textura de profundidad de verdad y la placa compara sola, de a cuatro puntos por lectura:
//    con 4 lecturas sale exactamente el mismo borde suave (los mismos 16 puntos con los mismos pesos).
// 2) Al armar el mapa no se escribe color, solo profundidad.
// 3) No se dibuja en el mapa lo que está fuera de cuadro y cuya sombra tampoco entra en el cuadro.
import * as THREE from 'three';

let listo = false;
export function sombrasPlaca(r) {
  if (listo || !r.capabilities.isWebGL2 || /[?&]sombra=vieja/.test(location.search)) return listo;
  const C = THREE.ShaderChunk, a = 'uniform sampler2D directionalShadowMap[', b = 'float getShadow( sampler2D shadowMap,'; let s = C.shadowmap_pars_fragment;
  if (!s.includes(a) || !s.includes(b)) return false;
  s = s.replace(a, 'uniform highp sampler2DShadow directionalShadowMap[').replace(b, `float getShadow( highp sampler2DShadow m, vec2 tam, float shadowBias, float shadowRadius, vec4 q ) {
    q.xyz /= q.w; q.z += shadowBias;
    if ( q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 || q.z > 1.0 ) return 1.0;
    // núcleo de 4 × 4 puntos con pesos (1-f, 1, 1, f) por lado: dos lecturas bilineales por lado, ubicadas para dar esos pesos
    vec2 u = q.xy * tam, n = floor( u + 0.5 ), f = u + 0.5 - n, wa = 2.0 - f, wb = 1.0 + f;
    vec2 pa = ( n - 1.5 + 1.0 / wa ) / tam, pb = ( n + 0.5 + f / wb ) / tam;
    return ( ( textureLod( m, vec3( pa, q.z ), 0.0 ) * wa.x + textureLod( m, vec3( pb.x, pa.y, q.z ), 0.0 ) * wb.x ) * wa.y
           + ( textureLod( m, vec3( pa.x, pb.y, q.z ), 0.0 ) * wa.x + textureLod( m, vec3( pb, q.z ), 0.0 ) * wb.x ) * wb.y ) / 9.0;
  }
  ${b}`);
  C.shadowmap_pars_fragment = s;
  // La luz que no llega no se calcula: la sombra se busca solo donde la cara mira al sol, y el brillo del sol o del farol de
  // Capi solo donde alumbran. El resultado es el mismo (ahí daba cero); la placa se ahorra la cuenta.
  const soloStd = '#if defined( STANDARD ) && ! defined( USE_CLEARCOAT ) && ! defined( USE_SHEEN )', RE = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
  let l = C.lights_fragment_begin; const d0 = 'getDirectionalLightInfo( directionalLight, directLight );';
  if (l.includes(RE) && l.includes(d0)) {
    l = l.replace(d0, d0 + `
		${soloStd}
		if ( dot( geometryNormal, directLight.direction ) <= 0.0 ) directLight.visible = false;
		#endif`).replaceAll(RE, `${soloStd}
		if ( directLight.visible && directLight.color.r + directLight.color.g + directLight.color.b > 0.0 )
		#endif
		${RE}`);
    C.lights_fragment_begin = l;
  }
  return listo = true;
}

// Prepara el mapa de una luz (hay que llamarla antes de dibujar; si ya está, no hace nada)
export function mapaSombra(r, sh) {
  if (!listo || sh.map) return;
  const w = sh.mapSize.x, h = sh.mapSize.y, rt = new THREE.WebGLRenderTarget(w, h, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, stencilBuffer: false });
  const d = rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.format = THREE.DepthFormat; d.minFilter = d.magFilter = THREE.LinearFilter; d.compareFunction = THREE.LessEqualCompare;
  const prev = r.getRenderTarget(), gl = r.getContext(); r.setRenderTarget(rt); gl.drawBuffers([gl.NONE]);   // la placa no escribe color en este mapa
  r.setRenderTarget(prev);
  const color = rt.texture; rt.texture = d;   // lo que leen los materiales es la profundidad
  const soltar = rt.dispose; rt.dispose = function () { rt.texture = color; soltar.call(rt); d.dispose(); rt.dispose = soltar; };
  sh.map = rt; sh.camera.updateProjectionMatrix();
}

// Qué piezas hacen falta en el mapa: la esfera de cada una, corrida a lo largo de los rayos del sol hasta el piso, tiene que
// tocar lo que ve la cámara. Con margen, porque entre un mapa y el siguiente la cámara se mueve un poco.
const _m = new THREE.Matrix4(), _s = new THREE.Sphere(), _p = new THREE.Vector3();
export class RecorteSombra {
  constructor(sun) {
    const F = sun.shadow.getFrustum(), base = F.intersectsObject; this.sun = sun; this.on = false; this.pl = [0, 1, 2, 3].map(() => new THREE.Plane()); this.fr = new THREE.Frustum(); this.e = new THREE.Vector3(); this.d = new THREE.Vector3(); this.n = 0;
    if (/[?&]sombra=/.test(location.search)) return;
    F.intersectsObject = o => base.call(F, o) && (!this.on || this.ve(o));
  }
  mirar(cam) {   // antes de cada cuadro del juego
    this.fr.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); this.e.copy(cam.position);
    this.d.subVectors(this.sun.target.position, this.sun.position).normalize(); this.on = this.d.y < -0.02;
  }
  // Sombras de nubes: primero las que se ven en este cuadro, así el suelo no revisa las nueve en cada punto
  nubes(U) {
    const A = U.uCS.value; let n = 0; if (U.uCSk.value > 0.001) for (let i = 0; i < A.length; i++) { const v = A[i]; _s.center.set(v.x, 15, v.y); _s.radius = Math.max(v.z, v.w) + 40; if (this.fr.intersectsSphere(_s)) { const q = A[n]; A[n++] = v; A[i] = q; } }
    U.uCSn.value = n;
  }
  ve(o) {
    if (o.boundingSphere !== undefined) { if (o.boundingSphere === null) o.computeBoundingSphere(); _s.copy(o.boundingSphere); } else { const g = o.geometry; if (g.boundingSphere === null) g.computeBoundingSphere(); _s.copy(g.boundingSphere); }
    _s.applyMatrix4(o.matrixWorld); const c = _s.center, L = Math.min(300, Math.max(0, c.y + _s.radius + 5) / -this.d.y), R = _s.radius + 3 + 0.1 * c.distanceTo(this.e), P = this.fr.planes;
    for (let i = 0; i < 4; i++) { const p = P[i], a = p.distanceToPoint(c); if (a < -R && a + L * p.normal.dot(this.d) < -R) return false; }   // los cuatro lados del cuadro
    return true;
  }
}
