// Un lugar aparte, fuera del mapa grande: tiene su escena, su luz y su cámara, y se dibuja con el mismo acabado del juego.
// Mientras está abierto el mapa grande no se dibuja. Capi viene prestado (el mismo modelo, con el atuendo que tenga puesto)
// y al cerrar vuelve a quedar donde estaba.
import * as THREE from 'three';
import { FX } from './fx.js';
import { capas } from './pelaje.js';
import { mapaSombra } from './sombras.js';
import { Lote, soltar, despeje } from './kit.js';

const _v = new THREE.Vector3(), nada = () => {}, HUELLAS = { step: nada, mojar: nada, land: nada, update: nada, wet: 0 };
export class Escenario {
  constructor(g, o = {}) {
    this.g = g; const S = this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(46, innerWidth / innerHeight, 0.3, 900); this.foco = new THREE.Vector3(); this.hora = o.hora ?? 11; this.noche = o.noche || 0;
    this.hemi = new THREE.HemisphereLight(o.hemi || 0xe8f5ff, o.hemiB || 0x8fb6c9, o.hemiI ?? 1.7); const sun = this.sun = new THREE.DirectionalLight(o.solC || 0xfff2d8, o.solI ?? 3.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    const r = this.radio = o.radio || 30; Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 130 }); sun.shadow.normalBias = 0.06; sun.shadow.bias = -0.0004; this.solD = new THREE.Vector3(...(o.solD || [-0.45, 0.78, 0.42])).normalize(); S.add(this.hemi, sun, sun.target);
    this.fx = new FX(S); this.fx.setLight(this.noche ? 0.5 : 1); this.fijo = new Lote(S); this.moviles = []; this.solidos = []; this.t = 0;
  }
  // cielo en degradé: arriba, horizonte y (de noche) estrellas
  cielo(arriba, hor, estrellas = 0) {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 256), h = x => '#' + x.toString(16).padStart(6, '0'); d.addColorStop(0, h(arriba)); d.addColorStop(0.4, h(arriba)); d.addColorStop(0.53, h(hor)); d.addColorStop(1, h(hor)); g.fillStyle = d; g.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = this.domo = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, depthWrite: false, fog: false })); m.renderOrder = 3; m.frustumCulled = false; this.scene.add(m);
    if (estrellas) { const p = new Float32Array(estrellas * 3); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < estrellas; i++) { const a = r() * 6.28, b = 0.06 + r() * 1.3; p[i * 3] = Math.cos(a) * Math.cos(b) * 460; p[i * 3 + 1] = Math.sin(b) * 460; p[i * 3 + 2] = Math.sin(a) * Math.cos(b) * 460; } const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(p, 3)); const e = new THREE.Points(g2, new THREE.PointsMaterial({ color: 0xffffff, size: 2.4, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.9, depthWrite: false })); e.frustumCulled = false; m.add(e); }
    this.scene.fog = new THREE.Fog(hor, this.nieblaA || 80, this.nieblaB || 330);
  }
  tomarCapi() {
    const c = this.g.capi; if (c.bote) c.bote.soltar();
    this.cap = { c, par: c.root.parent, pos: c.pos.clone(), h: c.heading, st: c.state, gr: c.grounded, sw: c.swimming, w: c.world, fx: c.fx, hu: c.huellas, vis: c.root.visible, busy: c.busy, mask: null };
    this.piso = 0; c.world = { groundAt: () => this.piso, terrainAt: () => this.piso - 1, waterAt: () => -1e4 }; c.fx = this.fx; c.huellas = HUELLAS; c.goto = null; c.vel.set(0, 0, 0); c.vy = 0; c.swimming = false; c.grounded = true; c.cele = 0; c.busy = 0; c.gest = null; c.state = 'idle'; c.talking = false; c.idleT = 0; c.idleAct = null; this.scene.add(c.root); c.root.visible = true; c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(1); return c;
  }
  devolverCapi() {
    const k = this.cap; if (!k) return; this.cap = null; const c = k.c; c.world = k.w; c.fx = k.fx; c.huellas = k.hu; c.pos.copy(k.pos); c.heading = k.h; c.state = k.st === 'swim' ? 'swim' : 'idle'; c.grounded = k.gr; c.swimming = k.sw; c.vel.set(0, 0, 0); c.vy = 0; c.cele = 0; c.busy = 0; c.root.rotation.set(0, c.heading, 0); c.root.scale.setScalar(1); c.root.position.copy(c.pos); c.root.visible = k.vis; (k.par || this.g.scene).add(c.root);
  }
  // la sombra sigue a lo que se mira
  dibujar(dt, foco, o = {}) {
    const g = this.g, r = g.renderer, cam = this.cam, P = g.post; if (cam.aspect !== innerWidth / innerHeight) { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
    const paso = this.radio / 24, f = foco || this.foco; this.sun.target.position.set(Math.round(f.x / paso) * paso, Math.round(f.y / paso) * paso, Math.round(f.z / paso) * paso); this.sun.position.copy(this.sun.target.position).addScaledVector(this.solD, 62); if (this.domo) this.domo.position.copy(cam.position);
    this.fx.setScale(innerHeight * r.getPixelRatio() * (P.scale || 1) / (2 * Math.tan(cam.fov * Math.PI / 360))); this.fx.update(dt);
    const c = this.cap && this.cap.c; if (c && c.pelos) capas(c.pelos, c.root.visible ? innerHeight * (P.scale || 1) / (2 * Math.tan(cam.fov * Math.PI / 360) * Math.max(1, cam.position.distanceTo(c.root.position))) : 0);
    r.autoClear = true; r.shadowMap.autoUpdate = true; r.shadowMap.needsUpdate = false; cam.layers.set(0); r.info.autoReset = false; r.info.reset(); mapaSombra(r, this.sun.shadow); cam.updateMatrixWorld(); { const d = this.despeja && this.despeja(); if (d) { _v.set(d.x, d.y + 1.15, d.z).applyMatrix4(cam.matrixWorldInverse); despeje.value.set(_v.x, _v.y, _v.z, 1); } else despeje.value.w = 0; }
    P.begin(); r.render(this.scene, cam); P.end({ hour: this.hora, night: this.noche, storm: 0, dist: 20, focus: f, camera: cam, agua: false, title: false, photo: 0 });
  }
  cerrar() {
    this.devolverCapi(); const r = this.g.renderer; this.scene.traverse(o => { if (o.isLight && o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } }); soltar(this.scene); this.scene.clear(); if (r.renderLists) r.renderLists.dispose(); this.g.post.histOk = false;
    const sh = this.g.world.sun.shadow; sh.needsUpdate = true;
  }
}
