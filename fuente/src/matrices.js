// Posiciones sin trabajo de más. En cada cuadro, three recalcula la posición de todas las piezas del mundo (más de seis
// mil), aunque casi ninguna se mueva y muchas estén escondidas (otras fiestas, destinos de la Gira, accesorios de Capi).
// Acá se hace solo con lo que se movió desde el cuadro anterior y está a la vista. Lo escondido se marca, y se
// acomoda en cuanto aparece.
import * as THREE from 'three';
const BASE = THREE.Object3D.prototype.updateMatrixWorld;
function subir(o, force) {
  if (o.updateMatrixWorld !== BASE) { o.updateMatrixWorld(force); return; }   // luces, cámaras y piezas con su propia cuenta
  const pa = o.parent;
  if (o.matrixAutoUpdate) {
    const p = o.position, q = o.quaternion, s = o.scale; let c = o._mc;
    if (!c) { c = o._mc = new Float64Array(10); c[0] = NaN; }
    if (c[0] !== p.x || c[1] !== p.y || c[2] !== p.z || c[3] !== q._x || c[4] !== q._y || c[5] !== q._z || c[6] !== q._w || c[7] !== s.x || c[8] !== s.y || c[9] !== s.z) {
      c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q._x; c[4] = q._y; c[5] = q._z; c[6] = q._w; c[7] = s.x; c[8] = s.y; c[9] = s.z; o.updateMatrix();
    }
  }
  if (o._mp !== pa) { o._mp = pa; force = true; }
  if (o.matrixWorldNeedsUpdate || force) {
    if (pa === null) o.matrixWorld.copy(o.matrix); else o.matrixWorld.multiplyMatrices(pa.matrixWorld, o.matrix);
    o.matrixWorldNeedsUpdate = false; force = true;
  }
  const h = o.children;
  for (let i = 0, n = h.length; i < n; i++) { const k = h[i]; if (k.visible) subir(k, force); else if (force) k.matrixWorldNeedsUpdate = true; }
}
export function matricesLivianas(scene) {
  scene.matrixAutoUpdate = false; scene.updateMatrix(); BASE.call(scene, true);
  scene.updateMatrixWorld = function (force) { const h = this.children; for (let i = 0, n = h.length; i < n; i++) { const k = h[i]; if (k.visible) subir(k, !!force); else if (force) k.matrixWorldNeedsUpdate = true; } };
}
