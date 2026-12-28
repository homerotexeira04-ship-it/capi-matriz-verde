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
const _a = V(), _b = V(), _d = V(), _n = new THREE.Vector2(), _rc = new THREE.Raycaster(), _pl = new THREE.Plane();
export const pct = v => Math.round(v * 100) + '\u00a0%';

export class Juego3 extends Escenario {
  constructor(m, def, o) {
    super(m.juego, Object.assign({ radio: 20 }, def.luz)); Object.assign(this, { m, def, o, tres: true, juego3: true, noEase: true, title: def.nombre, ui: m.juego.piUI, au: m.juego.audio, est: 'carga', n0: 0, tj: 0, sinAv: 0, manos: 0, fallas: 0, med: [], bots: [], guia: '', dice: '', teclas: {}, dedos: new Map(), modo: 0, vivas: [] });
    this.tomarCapi(); this.ui.cargaJ(this); this.dof = def.dof ?? 0.6; this.acerca = 0; this.mue = []; this.ani = []; this.hs = 0; this.pu = this.puV = 0; this.calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  // ---------- carga por pasos, con la tarjeta a la vista ----------
  cargar(dt) {
    const n = this.n0++; if (n < 2) return;
    if (n === 2) { this.cielo(...this.def.cielo, this.def.estrellas || 0); this.arma(); this.anillos(); this.ui.barra(0.5); return; }
    if (n === 3) { this.fijo.fin(); this.acomoda(this.ancho = innerWidth > innerHeight * 1.15); this.inicio(); this.ui.barra(0.75); return; }
    if (n === 4) { this.encuadre(0); const r = this.g.renderer; if (r.compile) r.compile(this.scene, this.cam); this.ui.barra(0.92); return; }
    if (n === 5) { olvidarFormas(); this.lista = true; this.vive(1 / 60); this.ui.barra(1); return; }
    this.est = 'tarjeta'; this.ui.lista(this);
  }
  empezar(m) { this.modo = m; this.paseo = !!(this.def.modos ? this.def.modos[m].paseo : m); this.fac = this.paseo ? 1 : this.m.fac ?? (this.m.base < 1 ? 1 : 0); Object.assign(this, { tj: 0, sinAv: 0, manos: 0, fallas: 0 }); this.dedos.clear(); this.est = 'juega'; if (this.sucio) this.inicio(); this.sucio = true; if (this.alEmpezar) this.alEmpezar(); this.ui.jugarJ(this); }
  otra() { this.ui.limpio(); const c = this.cap.c; c.cele = 0; this.empezar(this.modo); }

  // ---------- cada cuadro ----------
  update(dt) {
    if (this.est === 'carga') return this.cargar(dt); if (dt < 1e-4) return; const rd = dt; if (this.hs > 0) { this.hs -= dt; dt *= 0.05; }   // micropausa: en el golpe, el mundo se detiene un instante
    this.t += dt; for (const m of this.mue) m.o.scale.divide(m.f);
    if (this.est === 'juega') { this.tj += dt; this.sinAv += dt; this.juega(dt); }
    if (!this.cap) return; if (this.est === 'gana') { this.dice = this.dFin; this.bots = []; for (const m of this.med) m.reg = null; } const an = innerWidth > innerHeight * 1.15; if (an !== this.ancho) { this.ancho = an; this.acomoda(an); } this.vive(dt); this.muelles(rd); if (this.ent) this.ent.vive(dt); this.capi(dt);
    if (this.est === 'gana' && (this.cola -= dt) <= 0) { this.est = 'fin'; this.ui.finalJ(this); }
    this.encuadre(rd); this.ui.tic(this, rd);
  }
  ver(dt) { this.dibujar(dt, this.foco); }
  juega() {} vive() {} acomoda() {} toca() {} tecla() {} inicio() {}
  // hubo un avance de verdad: el reloj de la ayuda vuelve a cero
  // cuánto se afloja: 0 es el desafío completo y 1 lo más tranquilo (ritmo.js). sua da el valor intermedio
  get facil() { return this.fac > 0.5; }
  sua(normal, facil) { return normal + (facil - normal) * this.fac; }
  meta0(normal, facil) { return normal + (facil - normal) * Math.max(0, this.fac); }   // para lo que hay que alcanzar: nunca más que lo normal
  afloja(k) { this.fac = Math.min(1, Math.max(this.fac, 0) + k); }
  muestra() { return null; }   // qué gesto enseña la mano ahora (mano.js)
  avanza() { this.sinAv = 0; this.ui.mano.bien(); this.gesto('puno', 4); }
  get pideMano() { return this.est === 'juega' && !!this.ayuda && this.sinAv > this.sua(26, 14); }
  mano() { if (this.est !== 'juega' || !this.ayuda) return; this.manos++; this.ayuda(); this.sinAv = this.sua(16, 8); this.afloja(0.12); this.s('mano'); this.gesto('saludo', 0); }
  falla(t, son = 'mal') { this.fallas++; this.afloja(0.07); this.s(son); this.gesto('no', 1); this.golpe(-0.5); if (t) this.nota(t, true); }
  // ---------- peso: lo que hace que cada acción se sienta ----------
  s(n, o) { if (o && o.p) { const q = this.px(o.p); o.x = clamp(q.x / innerWidth * 2 - 1, -1, 1); } this.au.so.s(n, o); }
  lz(n, v, f) { this.au.so.lazo(n, this.est === 'juega' || this.est === 'gana' ? clamp(v, 0, 1) : clamp(v, 0, 1) * 0.35, f); }
  para(s) { if (!this.calmo) this.hs = Math.max(this.hs, s); }
  golpe(k) { if (!this.calmo) this.puV += k * 9; }   // la cámara se acerca de golpe y vuelve
  // un resorte sobre un objeto: k negativo lo aplasta, positivo lo estira. y: solo a lo alto (para lo que nace del piso)
  rebota(o, k = -0.25, y) { if (!o) return; let m = this.mue.find(q => q.o === o); if (!m) this.mue.push(m = { o, x: 0, v: 0, f: V(1, 1, 1), y }); m.x = k; m.v = 0; m.y = y; }
  muelles(dt) { for (let i = this.mue.length - 1; i >= 0; i--) { const m = this.mue[i], h = dt / 3; for (let j = 0; j < 3; j++) { m.v += (-420 * m.x - 15 * m.v) * h; m.x += m.v * h; } if (Math.abs(m.x) < 0.004 && Math.abs(m.v) < 0.08) { this.mue.splice(i, 1); continue; } const k = clamp(1 + m.x, 0.3, 1.9), l = m.y ? 1 : 1 / Math.sqrt(k); m.f.set(l, k, l); m.o.scale.multiply(m.f); } for (const a of this.ani) if (a.k > 0) { a.k = Math.max(0, a.k - dt * 2.1); const u = 1 - a.k; a.m.visible = a.k > 0; a.m.scale.setScalar(a.r * (0.25 + 0.75 * (1 - (1 - u) * (1 - u)))); a.m.material.opacity = a.k * a.k * 0.85; if (a.c) a.m.quaternion.copy(this.cam.quaternion); } }
  anillos() { const g = new THREE.RingGeometry(0.82, 1, 44); for (let i = 0; i < 5; i++) { const m = this.malla(g, this.brillo(0xffffff, { transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), 0, -50, 0, null, false); m.renderOrder = 9; m.visible = false; this.ani.push({ m, k: 0, r: 1 }); } }
  anillo(p, r = 2, col = 0xffffff, cara) { const a = this.ani.reduce((x, y) => x.k <= y.k ? x : y); a.k = 1; a.r = r; a.c = cara; a.m.position.set(p.x, p.y, p.z); if (!cara) a.m.rotation.set(-PI / 2, 0, 0); a.m.material.color.setHex(col); a.m.visible = true; }
  // un golpe completo, de una vez: pausa, cámara, temblor, resorte, anillo y polvo
  impacto(p, o = {}) { this.para(o.para ?? 0.05); this.golpe(o.cam ?? 0.5); if (o.t) this.tiembla(o.t); if (o.o) this.rebota(o.o, o.k, o.y); if (o.r !== 0) this.anillo({ x: p.x, y: p.y + (o.cara ? 0 : 0.12), z: p.z }, o.r || 2, o.col, o.cara); if (o.polvo) this.fx.puff(p.x, p.y + 0.15, p.z, o.polvo, o.pc || 0xd8c39a, 1.6); }
  // ---------- Capi actúa ----------
  // un gesto corto, si no está caminando ni trabajando. cada: segundos que tienen que pasar desde el anterior
  gesto(k, cada = 2.5) { const c = this.cap && this.cap.c; if (!c || this.destino || this.camina || this.trabaja > 0 || c.cele > 0 || this.t - (this.gT ?? -9) < cada) return; this.gT = this.t; c.grounded = true; c.gesture(k); if (k === 'susto') this.s('susto'); else if (k === 'uf') this.s('uf'); }
  mirada(p, s = 0.6) { (this.ojo = this.ojo || V()).copy(p); this.ojT = s; }
  av() { return 0; }
  nota(t, f) { this.ui.nota(t, f); }
  // res: tres renglones [título, detalle, ¿rayo?]
  gana(res, t) { if (this.est !== 'juega') return; this.res = res; this.dice = this.dFin = t || '¡Muy bien!'; this.est = 'gana'; this.cola = 2.1; this.bots = []; this.dedos.clear(); this.teclas = {}; const c = this.cap.c, f = this.def.fiesta; c.gest = null; c.celebrate(40); if (f === 'baile') c.celeKind = 2; else if (f === 'mortal') c.celeKind = 3; else if (f) c.celeProp = f; this.destino = null; this.fx.confetti(c.pos.x, c.pos.y + 4, c.pos.z, 110); this.s('gano'); this.para(0.12); this.golpe(1.2); this.anillo({ x: c.pos.x, y: c.pos.y + 0.15, z: c.pos.z }, 4.5, 0xffd23f); }
  resAyuda() { return ['Sin pedir una mano', this.manos ? (this.manos === 1 ? 'Capi ayudó una vez' : `Capi ayudó ${this.manos} veces`) : 'todo con tu cabeza', !this.manos]; }

  // ---------- Capi: camina hasta donde se le pide ----------
  pon(x, z, rumbo = 0, y = 0) { const c = this.cap.c; c.pos.set(x, y, z); this.piso = y; c.heading = this.rumbo = rumbo; this.destino = null; c.root.position.copy(c.pos); c.root.rotation.y = rumbo; }
  ve(x, z, llega, v = 6) { this.destino = { x, z, llega, v }; }
  capi(dt) {
    const c = this.cap.c, prev = c.state, d = this.destino; let sp = 0; c.t += dt; c.cele = Math.max(0, c.cele - dt); this.trabaja = Math.max(0, (this.trabaja || 0) - dt);
    if (this.camina) { sp = this.camina.v; if (sp > 0.1) this.rumbo = Math.atan2(this.camina.x, this.camina.z); }
    else if (d && !this.trabaja) { const x = d.x - c.pos.x, z = d.z - c.pos.z, D = Math.hypot(x, z), p = Math.min(D, d.v * dt); if (D > 0.03) { c.pos.x += x / D * p; c.pos.z += z / D * p; this.rumbo = Math.atan2(x, z); sp = d.v; } if (D - p < 0.05) { this.destino = null; sp = 0; if (d.llega) d.llega(); } }
    if (this.suelo) { this.piso = this.suelo(c.pos.x, c.pos.z); } c.pos.y = damp(c.pos.y, this.piso, 14, dt);
    c.heading += angDiff(c.heading, this.rumbo) * Math.min(1, dt * 11); c.state = c.cele > 0 ? 'celebrate' : this.trabaja > 0 ? 'interact' : sp > 0.3 ? 'run' : 'idle'; if (this.sinAv < 10 || this.dedos.size) { c.idleT = 0; if (c.idleAct) c.idleAct = null; }   // si el jugador se toma su tiempo, Capi se ceba un mate
    this.ojT = (this.ojT || 0) - dt; const m = this.ojT > 0 ? this.ojo : this.dT > 0 && (this.dT -= dt) > 0 ? this.dedo3() : null; if (m && c.state === 'idle') { const x = m.x - c.pos.x, y = m.y - c.pos.y - 1.9, z = m.z - c.pos.z, h = Math.hypot(x, z), a = angDiff(c.heading, Math.atan2(x, z)); c.ojo = { y: clamp(a, -1.05, 1.05), x: clamp(-Math.atan2(y, h + 0.5), -0.6, 0.5) }; if (Math.abs(a) > 1.2 && !this.quieto1) this.rumbo = c.heading + (a - Math.sign(a) * 0.8); } else c.ojo = null;
    c.animate(dt, sp, c.pos.y, -1e4, prev); c.root.position.copy(c.pos); c.root.rotation.y = c.heading;
  }
  // el punto del lugar que está señalando el dedo, más o menos a la distancia de Capi
  dedo3() { const r = this.rayo(this.dX, this.dY); return _d.copy(r.origin).addScaledVector(r.direction, this.cam.position.distanceTo(this.cap.c.pos) * 0.92); }
  // teclado o palanca: camina libre dentro de un rectángulo
  libre(dt, v, r) { const k = this.teclas, x = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0), z = (k.ArrowDown || k.KeyS ? 1 : 0) - (k.ArrowUp || k.KeyW ? 1 : 0); if (!x && !z) { this.camina = null; return false; } const L = Math.hypot(x, z), p = this.cap.c.pos; this.destino = null; p.x = clamp(p.x + x / L * v * dt, r[0], r[1]); p.z = clamp(p.z + z / L * v * dt, r[2], r[3]); this.camina = { x: x / L, z: z / L, v }; return true; }

  // ---------- dedo, mouse, teclado ----------
  puntero(k, x, y, id = 0) {
    if (this.est !== 'juega') return; if (k === 'baja') this.ui.mano.toco(); this.dX = x; this.dY = y; this.dT = 2.6; if (k === 'baja') this.dedos.set(id, { x, y, x0: x, y0: y, t: this.t }); const q = this.dedos.get(id); if (k !== 'baja' && k !== 'mueve' && !q) return; if (q) { q.x = x; q.y = y; if (Math.hypot(x - q.x0, y - q.y0) > 12) q.arr = true; }
    this.toca(k === 'mueve' && !q ? 'pasa' : k, x, y, id, q); if (k === 'sube') this.dedos.delete(id);
  }
  key(c, d) { if (this.est === 'tarjeta' || this.est === 'fin') { if (d) this.ui.tecla(c); return; } if (this.est !== 'juega') return; if (d) this.ui.mano.toco(); this.teclas[c] = d; this.tecla(c, d); }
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
    this.tem = Math.max(0, (this.tem || 0) - dt * 1.6); const te = this.tem * this.tem * 0.5; this.puV += (-150 * this.pu - 17 * this.puV) * Math.min(dt, 0.03); this.pu += this.puV * Math.min(dt, 0.03); cam.position.copy(this.cP).addScaledVector(_a, this.cR * lerp(1, L.r ?? 0.78, q) * (1 - clamp(this.pu, -1, 1) * 0.055)); cam.position.x += sen(this.t * 47) * te; cam.position.y += sen(this.t * 53 + 1) * te; cam.lookAt(_b.copy(this.cP).setY(this.cP.y + q * (L.s ?? 0.6))); if (!this.focoFijo) this.foco.copy(this.cP).setY(0); this.enfoque = this.cP;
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
  sonido() { const s = this.def.son || {}, j = this.est === 'juega'; const A = this.def.amb; return { title: false, amb: A ? Object.assign({ city: 0, night: this.noche > 0.4 ? 1 : 0, plaza: 0, hour: 11, green: 0, field: 0, water: 0 }, A) : null, windNear: this.viento ?? s.viento ?? 0.06, waterNear: s.agua || 0, wind: 0.8, festSoft: 0, carnaval: false, pista: { tema: s.tema || 'viento', voz: s.voz, k: this.lista ? clamp(this.av() || 0, 0, 1) : 0, capa: this.est === 'gana' || this.est === 'fin' ? 2 : j ? 1 : 0 } }; }
  cerrar() { this.ui.nada(); this.au.so.calla(); const c = this.cap && this.cap.c; if (c) { c.cele = 0; c.ojo = null; c.gest = null; c.idleAct = null; } super.cerrar(); }
}
