// Base común de los juegos de las misiones: cada uno es un lugar chico en 3D, visto entero, que se juega con el dedo, el mouse,
// el teclado o el joystick. Acá está lo que comparten: la tarjeta, la cámara que encuadra sola en cualquier pantalla, la ayuda
// de Capi (nadie queda trabado), el resultado con tres rayos y las piezas de paisaje. Las reglas de cada uno están en
// juegos1.js, juegos2.js y juegos3.js.
import * as THREE from 'three';
import { Escenario } from './escenario.js';
import { Lote, C, olvidarFormas, soltar } from './kit.js';
import { clamp, damp, lerp, angDiff } from './util.js';
import { Entorno, aguaViva } from './entorno.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const PI = Math.PI, TAU = PI * 2, sen = Math.sin, cos = Math.cos, azar = Math.random;
const _a = V(), _b = V(), _n = new THREE.Vector2(), _rc = new THREE.Raycaster(), _pl = new THREE.Plane();
export const pct = v => Math.round(v * 100) + '\u00a0%';

export class Juego3 extends Escenario {
  constructor(m, def, o) {
    super(m.juego, Object.assign({ radio: 20 }, def.luz)); Object.assign(this, { m, def, o, tres: true, juego3: true, noEase: true, title: def.nombre, ui: m.juego.piUI, au: m.juego.audio, est: 'carga', n0: 0, tj: 0, sinAv: 0, manos: 0, fallas: 0, med: [], bots: [], guia: '', dice: '', teclas: {}, dedos: new Map(), modo: 0, vivas: [] });
    this.tomarCapi(); this.ui.cargaJ(this); this.dof = def.dof ?? 0.6; this.acerca = 0;
  }
  // ---------- carga por pasos, con la tarjeta a la vista ----------
  cargar(dt) {
    const n = this.n0++; if (n < 2) return;
    if (n === 2) { this.cielo(...this.def.cielo, this.def.estrellas || 0); this.arma(); this.ui.barra(0.5); return; }
    if (n === 3) { this.fijo.fin(); this.acomoda(this.ancho = innerWidth > innerHeight * 1.15); this.inicio(); this.ui.barra(0.75); return; }
    if (n === 4) { this.encuadre(0); const r = this.g.renderer; if (r.compile) r.compile(this.scene, this.cam); this.ui.barra(0.92); return; }
    if (n === 5) { olvidarFormas(); this.lista = true; this.vive(1 / 60); this.ui.barra(1); return; }
    this.est = 'tarjeta'; this.ui.lista(this);
  }
  empezar(m) { this.modo = m; this.paseo = !!(this.def.modos ? this.def.modos[m].paseo : m); this.facil = this.paseo || this.m.base < 1; Object.assign(this, { tj: 0, sinAv: 0, manos: 0, fallas: 0 }); this.dedos.clear(); this.est = 'juega'; if (this.sucio) this.inicio(); this.sucio = true; if (this.alEmpezar) this.alEmpezar(); this.ui.jugarJ(this); }
  otra() { this.ui.limpio(); const c = this.cap.c; c.cele = 0; this.empezar(this.modo); }

  // ---------- cada cuadro ----------
  update(dt) {
    if (this.est === 'carga') return this.cargar(dt); if (dt < 1e-4) return; this.t += dt;
    if (this.est === 'juega') { this.tj += dt; this.sinAv += dt; this.juega(dt); }
    if (!this.cap) return; if (this.est === 'gana') { this.dice = this.dFin; this.bots = []; for (const m of this.med) m.reg = null; } const an = innerWidth > innerHeight * 1.15; if (an !== this.ancho) { this.ancho = an; this.acomoda(an); } this.vive(dt); if (this.ent) this.ent.vive(dt); this.capi(dt);
    if (this.est === 'gana' && (this.cola -= dt) <= 0) { this.est = 'fin'; this.ui.finalJ(this); }
    this.encuadre(dt); this.ui.tic(this, dt);
  }
  ver(dt) { this.dibujar(dt, this.foco); }
  juega() {} vive() {} acomoda() {} toca() {} tecla() {} inicio() {}
  // hubo un avance de verdad: el reloj de la ayuda vuelve a cero
  avanza() { this.sinAv = 0; }
  get pideMano() { return this.est === 'juega' && !!this.ayuda && this.sinAv > (this.facil ? 14 : 26); }
  mano() { if (this.est !== 'juega' || !this.ayuda) return; this.manos++; this.ayuda(); this.sinAv = this.facil ? 8 : 16; this.au.ok(); }
  falla(t) { this.fallas++; this.au.bad(); if (t) this.ui.nota(t, true); }
  nota(t, f) { this.ui.nota(t, f); }
  // res: tres renglones [título, detalle, ¿rayo?]
  gana(res, t) { if (this.est !== 'juega') return; this.res = res; this.dice = this.dFin = t || '¡Muy bien!'; this.est = 'gana'; this.cola = 2.1; this.bots = []; this.dedos.clear(); this.teclas = {}; const c = this.cap.c; c.celebrate(40); this.destino = null; this.fx.confetti(c.pos.x, c.pos.y + 4, c.pos.z, 110); this.au.fanfare(); }
  resAyuda() { return ['Sin pedir una mano', this.manos ? (this.manos === 1 ? 'Capi ayudó una vez' : `Capi ayudó ${this.manos} veces`) : 'todo con tu cabeza', !this.manos]; }

  // ---------- Capi: camina hasta donde se le pide ----------
  pon(x, z, rumbo = 0, y = 0) { const c = this.cap.c; c.pos.set(x, y, z); this.piso = y; c.heading = this.rumbo = rumbo; this.destino = null; c.root.position.copy(c.pos); c.root.rotation.y = rumbo; }
  ve(x, z, llega, v = 6) { this.destino = { x, z, llega, v }; }
  capi(dt) {
    const c = this.cap.c, prev = c.state, d = this.destino; let sp = 0; c.t += dt; c.cele = Math.max(0, c.cele - dt); this.trabaja = Math.max(0, (this.trabaja || 0) - dt);
    if (this.camina) { sp = this.camina.v; if (sp > 0.1) this.rumbo = Math.atan2(this.camina.x, this.camina.z); }
    else if (d && !this.trabaja) { const x = d.x - c.pos.x, z = d.z - c.pos.z, D = Math.hypot(x, z), p = Math.min(D, d.v * dt); if (D > 0.03) { c.pos.x += x / D * p; c.pos.z += z / D * p; this.rumbo = Math.atan2(x, z); sp = d.v; } if (D - p < 0.05) { this.destino = null; sp = 0; if (d.llega) d.llega(); } }
    if (this.suelo) { this.piso = this.suelo(c.pos.x, c.pos.z); } c.pos.y = damp(c.pos.y, this.piso, 14, dt);
    c.heading += angDiff(c.heading, this.rumbo) * Math.min(1, dt * 11); c.state = c.cele > 0 ? 'celebrate' : this.trabaja > 0 ? 'interact' : sp > 0.3 ? 'run' : 'idle'; if (c.state === 'idle') c.idleT = 0; c.animate(dt, sp, c.pos.y, -1e4, prev); c.root.position.copy(c.pos); c.root.rotation.y = c.heading;
  }
  // teclado o palanca: camina libre dentro de un rectángulo
  libre(dt, v, r) { const k = this.teclas, x = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0), z = (k.ArrowDown || k.KeyS ? 1 : 0) - (k.ArrowUp || k.KeyW ? 1 : 0); if (!x && !z) { this.camina = null; return false; } const L = Math.hypot(x, z), p = this.cap.c.pos; this.destino = null; p.x = clamp(p.x + x / L * v * dt, r[0], r[1]); p.z = clamp(p.z + z / L * v * dt, r[2], r[3]); this.camina = { x: x / L, z: z / L, v }; return true; }

  // ---------- dedo, mouse, teclado ----------
  puntero(k, x, y, id = 0) {
    if (this.est !== 'juega') return; if (k === 'baja') this.dedos.set(id, { x, y, x0: x, y0: y, t: this.t }); const q = this.dedos.get(id); if (k !== 'baja' && k !== 'mueve' && !q) return; if (q) { q.x = x; q.y = y; if (Math.hypot(x - q.x0, y - q.y0) > 12) q.arr = true; }
    this.toca(k === 'mueve' && !q ? 'pasa' : k, x, y, id, q); if (k === 'sube') this.dedos.delete(id);
  }
  key(c, d) { if (this.est === 'tarjeta' || this.est === 'fin') { if (d) this.ui.tecla(c); return; } if (this.est !== 'juega') return; this.teclas[c] = d; this.tecla(c, d); }
  rayo(x, y) { _n.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); _rc.setFromCamera(_n, this.cam); return _rc.ray; }
  piso3(x, y, h = 0) { _pl.normal.set(0, 1, 0); _pl.constant = -h; return this.rayo(x, y).intersectPlane(_pl, V()); }
  frente(x, y, z = 0) { _pl.normal.set(0, 0, 1); _pl.constant = -z; return this.rayo(x, y).intersectPlane(_pl, V()); }
  px(v) { _a.copy(v).project(this.cam); return { x: (_a.x + 1) / 2 * innerWidth, y: (1 - _a.y) / 2 * innerHeight }; }
  // lo más cercano al dedo, medido en la pantalla. L: [{ p: Vector3, … }]; r: radio en píxeles
  cerca(L, x, y, r = 0) { const R = r || Math.max(46, Math.min(innerWidth, innerHeight) * 0.085); let b = null, bd = R; for (const q of L) { const s = this.px(q.p), d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; b = q; } } return b; }

  // ---------- cámara: encuadra una lista de puntos en el lugar que dejan libre los carteles ----------
  marco(dir, pts, fov = 34, vert) { this.mk = { d: V(...(vert && innerWidth < innerHeight * 0.9 ? vert : dir)).normalize(), al: () => this.marco(dir, pts, fov, vert), ap: innerWidth < innerHeight * 0.9, p: pts.map(q => q.isVector3 ? q : V(...q)), v: (this.mk ? this.mk.v : 0) + 1 }; if (this.cam.fov !== fov) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); } }
  caja(a, b) { const L = []; for (const x of [a[0], b[0]]) for (const y of [a[1], b[1]]) for (const z of [a[2], b[2]]) L.push([x, y, z]); return L; }
  encuadre(dt) {
    const cam = this.cam; if (this.mk && this.mk.ap !== innerWidth < innerHeight * 0.9) this.mk.al(); const M = this.mk; if (!M) return; if ((this.mgT = (this.mgT || 0) - dt) <= 0 || !this.mg4) { this.mgT = 0.25; this.mg4 = this.est === 'juega' || this.est === 'gana' ? this.ui.margenes() : [0.06, 0.06]; }
    const k = [innerWidth, innerHeight, M.v, ...this.mg4].join();
    if (k !== this.mkk) {
      this.mkk = k; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); const x1 = 0.95, y1 = 1 - 2 * this.mg4[0], y0 = -1 + 2 * this.mg4[1], T = V(), th = Math.tan(cam.fov * PI / 360), der = V(), arr = V(), q0 = cam.quaternion.clone(), p0 = cam.position.clone(); for (const p of M.p) T.addScaledVector(p, 1 / M.p.length); let D = 30;
      for (let i = 0; i < 16; i++) { cam.position.copy(T).addScaledVector(M.d, D); cam.lookAt(T); cam.updateMatrixWorld(); let a = 9, b = -9, c = 9, d = -9; for (const p of M.p) { _b.copy(p).project(cam); a = Math.min(a, _b.x); b = Math.max(b, _b.x); c = Math.min(c, _b.y); d = Math.max(d, _b.y); } const s = Math.max((b - a) / (2 * x1), (d - c) / Math.max(0.3, y1 - y0)); der.setFromMatrixColumn(cam.matrixWorld, 0); arr.setFromMatrixColumn(cam.matrixWorld, 1); T.addScaledVector(der, (a + b) / 2 * th * cam.aspect * D).addScaledVector(arr, ((c + d) / 2 - (y0 + y1) / 2 * s) * th * D); D *= clamp(s, 0.5, 2); }
      this.cT = T; this.cD = D; cam.quaternion.copy(q0); cam.position.copy(p0);
    }
    if (!this.cP || dt === 0) { this.cP = this.cT.clone(); this.cR = this.cD; this.dV = M.d.clone(); } const s = 1 - Math.exp(-5 * dt); this.cP.lerp(this.cT, s); this.cR += (this.cD - this.cR) * s; this.dV.lerp(M.d, s).normalize();
    // de cine: mientras se lee la tarjeta la cámara anda baja y cerca; al empezar sube a su lugar, y al ganar vuelve a acercarse girando
    const j = this.est === 'juega', g = this.est === 'gana' || this.est === 'fin'; this.cine = damp(this.cine ?? 1, j ? 0 : g ? 0.62 : 1, j ? 2.1 : 1.5, dt); const q = this.cine, L = this.def.paseo || {}; _a.copy(this.dV); _a.y = lerp(_a.y, Math.min(_a.y, L.y ?? 0.24), q); _a.normalize().applyAxisAngle(_b.set(0, 1, 0), sen(this.t * 0.22) * (0.012 + q * (L.a ?? 0.34)));
    this.tem = Math.max(0, (this.tem || 0) - dt * 1.6); const te = this.tem * this.tem * 0.5; cam.position.copy(this.cP).addScaledVector(_a, this.cR * lerp(1, L.r ?? 0.78, q)); cam.position.x += sen(this.t * 47) * te; cam.position.y += sen(this.t * 53 + 1) * te; cam.lookAt(_b.copy(this.cP).setY(this.cP.y + q * (L.s ?? 0.6))); if (!this.focoFijo) this.foco.copy(this.cP).setY(0); this.enfoque = this.cP;
  }

  // los carteles que van por encima de todo también marcan su distancia: así el desenfoque del fondo no los toca
  encima(m, n = 8) { Object.assign(m.material, { depthTest: true, depthFunc: THREE.AlwaysDepth, depthWrite: true, alphaTest: 0.35, fog: false }); m.renderOrder = n; return m; }
  // un cartelito que mira a la cámara y se ve siempre del mismo tamaño (alto en píxeles)
  cara(o, h, px) { o.quaternion.copy(this.cam.quaternion); const d = this.cam.position.distanceTo(o.position), q = clamp(Math.min(innerHeight / 720, innerWidth / 640), 0.62, 1.5) * px; o.scale.setScalar(q / innerHeight * 2 * Math.tan(this.cam.fov * PI / 360) * d / h); }

  // ---------- piezas ----------
  lote(x = 0, y = 0, z = 0, padre) { const L = new Lote(padre || this.scene); L.o.position.set(x, y, z); return L; }
  // copias de una misma forma que se mueven: pon(i, x, y, z, sx, sy, sz, ry, rz)
  copias(geo, mat, n, sombra) { const M = new THREE.InstancedMesh(geo, mat, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = V(), p = V(); M.frustumCulled = false; M.castShadow = !!sombra; M.count = 0; this.scene.add(M); M.pon = (i, x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, rz = 0, rx = 0) => { m.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), s.set(sx, sy, sz)); M.setMatrixAt(i, m); }; M.va = n2 => { M.count = n2; M.instanceMatrix.needsUpdate = true; }; return M; }
  mat(col, o = {}) { return new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.45 }, o)); }
  brillo(col, o = {}) { return new THREE.MeshBasicMaterial(Object.assign({ color: col }, o)); }
  malla(geo, mat, x = 0, y = 0, z = 0, padre, cs = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cs; m.receiveShadow = cs; (padre || this.scene).add(m); return m; }
  lugar(o) { this.ent = new Entorno(this, o); return this.ent; }
  agua(o) { return aguaViva(this, o); }
  tiembla(k) { this.tem = Math.max(this.tem || 0, k); }
  suelta(o) { if (!o) return; if (o.parent) o.parent.remove(o); soltar(o); }
  arbol(F, x, y, z, k = 1, t = 0) { F.cil(0.12 * k, 0.17 * k, 0.8 * k, C.maderaD, x, y + 0.4 * k, z, { n: 8 }); if (t === 1) { F.cono(0.75 * k, 1.5 * k, C.verdeD, x, y + 1.35 * k, z, { n: 9, m: 'mate' }); F.cono(0.58 * k, 1.2 * k, 0x3bb04a, x, y + 2.05 * k, z, { n: 9, m: 'mate' }); } else { F.esf(0.72 * k, 0x3fa648, x, y + 1.25 * k, z, { n: 10, m: 'mate' }); F.esf(0.5 * k, 0x59bf55, x + 0.34 * k, y + 1.62 * k, z + 0.16 * k, { n: 9, m: 'mate' }); F.esf(0.45 * k, 0x4db350, x - 0.38 * k, y + 1.5 * k, z - 0.1 * k, { n: 9, m: 'mate' }); } }
  casita(F, x, y, z, k = 1, col = C.coral, pared = C.crema, ry = 0) { const c = cos(ry), s = sen(ry), P = (a, b) => [x + (a * c + b * s) * k, z + (-a * s + b * c) * k]; F.caja(1.6 * k, 1.1 * k, 1.3 * k, pared, x, y + 0.55 * k, z, { ry, r: 0.07 * k }); F.cono(1.28 * k, 0.8 * k, col, x, y + 1.48 * k, z, { n: 4, ry: ry + PI / 4, sz: 0.88 }); let q = P(-0.38, 0.66); F.caja(0.34 * k, 0.62 * k, 0.06 * k, C.maderaD, q[0], y + 0.33 * k, q[1], { ry, r: 0.03 }); q = P(0.32, 0.66); return q; }
  // molino que gira: devuelve { G, R, w }
  molino(padre, k = 1, col = C.blanco, alto = 3.4) { const G = new THREE.Group(); (padre || this.scene).add(G); const F = new Lote(G); F.cil(0.09 * k, 0.17 * k, alto * k, col, 0, alto * k / 2, 0, { n: 18 }); F.cil(0.36 * k, 0.42 * k, 0.12 * k, C.crema, 0, 0.06 * k, 0, { n: 20 }); F.fin(); const N = new THREE.Group(); N.position.y = alto * k; G.add(N); const B = new Lote(N); B.caja(0.28 * k, 0.28 * k, 0.62 * k, C.crema, 0, 0, 0.02 * k, { r: 0.1 * k }); B.fin(); const R = new Lote(N); R.o.position.z = 0.38 * k; R.esf(0.17 * k, C.nar, 0, 0, 0, { n: 14 }); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; R.pala(9, col, cos(a) * 0.1 * k, sen(a) * 0.1 * k, 0, { rz: a, s: 0.165 * k }); } R.fin(); return { G, N, R: R.o, w: 0 }; }
  sonido() { const s = this.def.son || {}, j = this.est === 'juega'; const A = this.def.amb; return { title: false, amb: A ? Object.assign({ city: 0, night: this.noche > 0.4 ? 1 : 0, plaza: 0, hour: 11, green: 0, field: 0, water: 0 }, A) : null, windNear: this.viento ?? s.viento ?? 0.06, waterNear: s.agua || 0, wind: 0.8, festSoft: 0, carnaval: false, pista: { tr: s.tr || 0, bpm: s.bpm || 96, capa: this.est === 'gana' ? 3 : j ? (this.calor > 0.5 ? 3 : 2) : 1, final: false } }; }
  cerrar() { this.ui.nada(); const c = this.cap && this.cap.c; if (c) c.cele = 0; super.cerrar(); }
}
