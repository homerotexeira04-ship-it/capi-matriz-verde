// Las pistas: carreras de obstáculos hechas con energías renovables. Cada una es un lugar aparte (escenario.js) con su
// recorrido, sus aparatos que se mueven de verdad (fisica.js), vecinos que corren al lado y, al final, la maniobra de siempre
// en 3D (maniobras.js). Nadie queda afuera: el que se cae vuelve al último punto de control.
import { paisaje } from './paisaje.js';
import * as THREE from 'three';
import { clamp, lerp, damp, angDiff, rng } from './util.js';
import { makePerson } from './actors.js';
import { Escenario } from './escenario.js';
import { Aparato } from './maniobras.js';
import { Solido, Corredor } from './fisica.js';
import { Lote, C, letrero, letra, cartelFondo, olvidarFormas, soltar } from './kit.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), UNO = V(1, 1, 1);
const TEMA3 = { viento: ['viento', 1.22], agua: ['agua', 1.3], sol: ['sol', 1.12], biomasa: ['biomasa', 1.12], red: ['red', 1.1], noche: ['noche', 1.5] };   // la melodía de cada energía, a paso de carrera
export const mover = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), UNO);
const hoy = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
export const reloj = s => { const m = Math.floor(s / 60), r = Math.floor(s % 60), d = Math.floor(s * 10 % 10); return m + ':' + String(r).padStart(2, '0') + ',' + d; };
let MARCAS = null;   // fantasma del día: solo tiempos y posiciones, nada de quién jugó
const marcas = () => { if (!MARCAS) { try { MARCAS = JSON.parse(localStorage.getItem('capi-pista') || 'null'); } catch (e) { /* sin guardado */ } } if (!MARCAS || MARCAS.d !== hoy()) MARCAS = { d: hoy(), p: {} }; return MARCAS; };
const guardar = () => { try { localStorage.setItem('capi-pista', JSON.stringify(MARCAS)); } catch (e) { /* sin guardado */ } };

export const RIVALES = [
  { n: 'Lucía', col: '#4aa3d8', car: -0.55, r: 0.94, tor: 0.06, o: { trenza: true, gomita: 0xf4f1ea, skin: 0xe0ac86, shirt: 0x4aa3d8, pants: 0x1f2f4f, hair: 0x1a1412, pony: true, hat: 'gorra', hatColor: 0x1f2f4f } },
  { n: 'Mateo', col: '#d98a5a', car: 0.5, r: 0.88, tor: 0.16, o: { skin: 0xc58b62, shirt: 0xe9dcc0, poncho: 0xa5522d, pants: 0x50623a, hat: 'boina', hatColor: 0x1e1e22, bigote: true, sleeve: 0xe9dcc0 } },
  { n: 'Valeria', col: '#f4f1ea', car: 0.05, r: 0.91, tor: 0.1, o: { fem: true, peinado: 'melena', skin: 0xd9a17a, shirt: 0xf4f1ea, jacket: 0x23395d, pants: 0x2b2d42, hair: 0x3b2314, hat: 'casco', hatColor: 0xf4f4f4 } }
];

// Recorrido: puntos unidos por rectas. Sirve para saber cuánto falta, hacia dónde mira la cámara y por dónde van los vecinos.
class Ruta {
  constructor() { this.n = []; }
  add(x, y, z, o = {}) { const N = this.n, p = N[N.length - 1], q = Object.assign({ x, y, z, w: 2 }, o); q.s = p ? p.s + Math.hypot(x - p.x, y - p.y, z - p.z) : 0; q.i = N.length; N.push(q); return q; }
  get L() { return this.n[this.n.length - 1].s; }
  tramo(s) { const N = this.n; let i = 0; while (i < N.length - 2 && s > N[i + 1].s) i++; return i; }
  en(s, out) { const N = this.n, i = this.tramo(s), a = N[i], b = N[i + 1], t = clamp((s - a.s) / (b.s - a.s || 1), 0, 1); return out.set(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t)); }
  dir(s, out) { this.en(Math.min(this.L, s + 3), _a); this.en(Math.max(0, s - 1), _b); out.subVectors(_a, _b); out.y = 0; return out.lengthSq() < 1e-4 ? out.set(0, 0, -1) : out.normalize(); }
  // proyecta a un corredor: solo mira los tramos vecinos, para no saltear partes
  proyecta(a) { const N = this.n, p = a.p; let bd = 1e9; const k = a.k || 0; for (let i = Math.max(0, k - 1); i <= Math.min(N.length - 2, k + 2); i++) { const A = N[i], B = N[i + 1], dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, l = dx * dx + dy * dy + dz * dz || 1, t = clamp(((p.x - A.x) * dx + (p.y - A.y) * dy + (p.z - A.z) * dz) / l, 0, 1), ex = A.x + dx * t - p.x, ey = (A.y + dy * t - p.y) * 0.6, ez = A.z + dz * t - p.z, d = ex * ex + ey * ey + ez * ez + (i > k + 1 ? 4 : 0); if (d < bd) { bd = d; a.k2 = i; a.s = A.s + (B.s - A.s) * t; a.ry = A.y + dy * t; a.lat = Math.hypot(ex, ez); a.rx = ex; a.rz = ez; } } a.k = a.k2; }
}

export class Pista extends Escenario {
  constructor(m, def, o = {}) {
    super(m.juego, def.luz || {}); this.m = m; this.tres = true; this.mar = !def.estrellas; this.def = def; this.o = o; this.title = def.nombre; this.noEase = true; this.est = 'carga'; this.paso0 = 0; this.ui = m.juego.piUI; this.au = m.audio;
    this.ruta = new Ruta(); this.mov = []; this.din = []; this.aires = []; this.zonas = []; this.luces = []; this.cps = []; this.rand = rng(def.semilla || 7); this.nivel = m.base < 1 ? 'explorador' : 'ingeniero'; this.esc = m.base < 1 ? 0.8 : 1; this.rayos = [0, 0, 0]; this.tiempo = 0; this.caidas = 0; this.giro = 0; this.giroT = 0; this.ent = { mx: 0, mz: 0, k: {}, p: null };
    this.W = { solidos: this.solidos, viento: a => this.aire(a), ev: (n, a, d) => this.evento(n, a, d) }; this.vv = V(); this.foco.set(0, 0, 0); this.ui.carga(this);
  }

  // ---------- piezas para armar pistas ----------
  lote(x = 0, y = 0, z = 0) { const L = new Lote(this.scene); L.o.position.set(x, y, z); return L; }
  // sólido quieto (o: null) o pegado a un objeto que se mueve
  sol(t, a, b, c, o, M, x) { const s = new Solido(t, a, b, c, o || this.scene, M, x); this.solidos.push(s); if (o) { s.din = true; this.din.push(s); } return s; }
  mueve(f) { this.mov.push(f); }
  // plataforma redonda inflable
  plat(R, x, y, z, c = C.tealD, o = {}) {
    const F = this.fijo, h = o.h || 1.5; F.cil(R, R * 0.93, h, c, x, y - h / 2 - 0.02, z, { n: 56 }); F.toro(R, h * 0.34, o.borde || C.crema, x, y - h * 0.3, z, { rx: Math.PI / 2, n: 60 }); this.gajos(F, R - 0.12, 12, o.c1 || C.crema, o.c2 || C.arena, x, y + 0.02, z); if (o.aro !== 0) F.anillo(R * 0.66, R * 0.72, o.aro || c, x, y + 0.035, z);
    this.sol('cil', R + 0.1, h / 2, 0, null, mover(x, y - h / 2, z)); return this;
  }
  gajos(F, R, n, c1, c2, x, y, z) { for (let i = 0; i < n; i++) F.add(new THREE.CircleGeometry(R, 6, i * Math.PI * 2 / n, Math.PI * 2 / n).rotateX(-Math.PI / 2), i % 2 ? c2 : c1, x, y, z); }
  // camino recto entre dos puntos (A y B son la mitad de cada punta), con dibujo de franjas o flechas
  via(w, A, B, c = C.teal, o = {}) {
    const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], L = Math.hypot(dx, dy, dz), hz = Math.hypot(dx, dz), ry = Math.atan2(-dx, -dz), rx = Math.atan2(dy, hz), P = new Lote(null), h = o.h || 0.95;
    P.caja(w, h, L, c, 0, -h / 2, 0, { r: 0.3 }); for (const s of [-1, 1]) P.caps(0.3, Math.max(0.1, L - 0.6), o.borde || C.crema, s * (w / 2 - 0.02), -0.12, 0, { rx: Math.PI / 2 });
    const c2 = o.c2 || C.crema, n = Math.max(1, Math.round(L / (o.paso || 3.6))); for (let i = 0; i < n; i++) { const z = L / 2 - (i + 0.5) * L / n; if (o.dib === 'rayas') { if (i % 2) P.add(new THREE.PlaneGeometry(w - 0.6, L / n).rotateX(-Math.PI / 2), c2, 0, 0.02, z); } else if (o.dib !== 'liso') P.flecha(Math.min(w * 0.5, 3.4), 1.9, c2, 0, 0.02, z); }
    const M = mover((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2, rx, ry), G = P.fin(); for (const k of [...G.children]) { k.geometry.applyMatrix4(M); (this.fijo.P[k.name] = this.fijo.P[k.name] || []).push(k.geometry); }
    return this.sol('caja', w / 2, h / 2, L / 2, null, M.clone().multiply(mover(0, -h / 2, 0)), o.x);
  }
  // muro bajo a los costados: para tramos donde no se quiere que nadie se caiga
  baranda(w, A, B, alto = 1.1, c = C.crema) { const L = Math.hypot(B[0] - A[0], B[2] - A[2]); for (const s of [-1, 1]) { const x = (A[0] + B[0]) / 2 + s * (w / 2 + 0.2), z = (A[2] + B[2]) / 2; this.fijo.caja(0.6, alto + 0.5, L, c, x, A[1] + alto / 2 - 0.25, z, { r: 0.28 }); this.sol('caja', 0.3, 3, L / 2, null, mover(x, A[1] + 2, z)); } }
  // valla de la largada: cierra el fondo y los costados, para que nadie se caiga antes de empezar
  corral(R, x, y, z, c) { const n = 11, a0 = 0.62, a1 = Math.PI * 2 - a0; for (let i = 0; i < n; i++) { const a = a0 + (i + 0.5) * (a1 - a0) / n, px = x - Math.sin(a) * R, pz = z - Math.cos(a) * R, L = R * (a1 - a0) / n; this.fijo.caps(0.3, L - 0.5, i % 2 ? c : C.crema, px, y + 0.95, pz, { ry: a, rz: Math.PI / 2 }); this.fijo.cil(0.16, 0.2, 1, C.crema, x - Math.sin(a - (a1 - a0) / n / 2) * R, y + 0.5, z - Math.cos(a - (a1 - a0) / n / 2) * R); this.sol('caja', L / 2 + 0.2, 2.6, 0.3, null, mover(px, y + 2.2, pz, 0, a)); } }
  nodo(x, y, z, o) { return this.ruta.add(x, y, z, o); }
  // punto de control: dos postes con una bandera que se pone verde
  control(x, y, z, w = 3.6, o = {}) {
    const n = this.nodo(x, y, z, Object.assign({ cp: true, w: 1.6 }, o)), m = new THREE.MeshStandardMaterial({ color: 0xb8c4d8, roughness: 0.5 }), geo = new THREE.TorusGeometry(0.62, 0.17, 10, 28); for (const s of [-1, 1]) { this.fijo.rayas(0.17, 2.6, C.crema, C.nar, 5, x + s * w, y + 1.3, z, { eje: 'y' }); const q = new THREE.Mesh(geo, m); q.position.set(x + s * w, y + 3.2, z); q.castShadow = true; this.scene.add(q); this.mueve(dt => { q.rotation.y += dt * 1.6; }); }
    this.cps.push({ n, m }); return n;
  }
  luz(x, y, z) { const G = new THREE.Group(), i = this.luces.length; G.position.set(x, y, z); G.add(new THREE.Mesh(this.gL || (this.gL = new THREE.SphereGeometry(0.5, 20, 14)), this.mL || (this.mL = new THREE.MeshStandardMaterial({ color: 0xfff07a, emissive: 0xffb41e, emissiveIntensity: 1.2, roughness: 0.3 })))); const r = new THREE.Mesh(this.gR || (this.gR = new THREE.TorusGeometry(0.86, 0.075, 8, 32)), this.mR || (this.mR = new THREE.MeshBasicMaterial({ color: 0xffffff }))); G.add(r); this.scene.add(G); this.luces.push({ G, y, on: true }); this.mueve((dt, t) => { G.position.y = y + Math.sin(t * 2.4 + i) * 0.16; r.rotation.y += dt * 2.2; }); }
  // corriente de aire (o empuje) dentro de una caja del espacio
  airear(b, v, o = {}) { const z = Object.assign({ b, v: V(...v), k: 1 }, o); this.aires.push(z); return z; }
  aire(a) { const v = this.vv.set(0, 0, 0), p = a.p; let hay = false; for (const z of this.aires) { if (z.k <= 0.01) continue; const b = z.b; if (p.x > b[0] && p.x < b[1] && p.y > b[2] && p.y < b[3] && p.z > b[4] && p.z < b[5]) { hay = true; let k = z.k; if (z.techo != null) k *= clamp(0.46 + (z.techo - p.y) * 0.5, 0, 1); v.addScaledVector(z.v, k); } } return hay ? v : null; }
  // lugar donde hay que quedarse un momento para accionar algo (rueda, botón, cargador)
  zona(x, y, z, r, seg, dura, txt, o = {}) { const q = Object.assign({ x, y, z, r, seg, dura, txt, v: 0, on: 0 }, o); this.zonas.push(q); return q; }
  // cartel de feria
  cartel(t, sub, col, x, y, z, w = 9, ry = 0) { const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = ry; this.scene.add(G); const F = new Lote(G); F.caja(w, 2.7, 0.7, C.crema, 0, 0, 0, { r: 0.35 }); F.fin(); const q = letrero(w - 0.5, 2.2, (g, W, H) => { cartelFondo(g, W, H, col); letra(g, t, W / 2, H * 0.36, H * 0.5, W * 0.92, '#fff'); letra(g, sub, W / 2, H * 0.78, H * 0.25, W * 0.92, '#0f2140', 'Nunito', '900'); }); q.position.z = 0.37; G.add(q); return G; }
  lomas(y, col, cz, n = 24) { const r = this.rand; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, d = 40 + r() * 90, R = 16 + r() * 22; this.fijo.esf(R, col[i % col.length], s * d, y - R * 0.5, 20 + (cz - 40) * r(), { sy: 0.6, m: 'mate', n: 24 }); } }
  nubes(L) { for (const a of L) this.fijo.nube(...a); }

  // ---------- carga por pasos, con la tarjeta a la vista ----------
  cargar(dt) {
    const g = this.g, n = this.paso0++;
    if (n < 2) return;   // primero se ve la tarjeta
    if (n === 2) { this.momento(); this.cielo(this.cie[0], this.cie[1], this.def.estrellas || 0); this.def.arma(this); paisaje(this); this.ui.barra(0.35); return; }
    if (n === 3) {
      this.fijo.fin(); this.nuevaManiobra();
      this.solidos.push(this.muro = new Solido('caja', 7.4, 5, 0.5, this.ap.o, mover(0, 4, -0.4))); this.ui.barra(0.6); return;
    }
    if (n === 4) {
      this.yo = new Corredor(); this.yo.yo = true; this.yo.car = 0; this.yo.tor = 0; this.ri = RIVALES.map(d => { const a = new Corredor(), p = makePerson(Object.assign({ noBody: true }, d.o)); a.d = d; a.pr = p; a.car = d.car; a.tor = d.tor; p.group.scale.setScalar(1.08); this.scene.add(p.group); const m0 = p.head.children[0].material, m = m0.clone(); m.onBeforeCompile = m0.onBeforeCompile; m.customProgramCacheKey = m0.customProgramCacheKey; m.transparent = true; m.userData = {}; p.group.traverse(q => { if (q.isMesh) { q.material = m; q.userData = {}; } }); a.mt = m; return a; }); this.todos = [this.yo, ...this.ri]; this.tomarCapi(); this.fantasma(); this.puenteLuz();
      const S = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.62, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0f2140, transparent: true, opacity: 0.5, depthWrite: false })); S.renderOrder = 5; this.marca = S; this.scene.add(S);
      this.burbuja = new THREE.Mesh(new THREE.SphereGeometry(1.7, 28, 18), new THREE.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.34, roughness: 0.05, depthWrite: false })); this.burbuja.visible = false; this.scene.add(this.burbuja); this.largada(); this.ui.barra(0.8); return;
    }
    if (n === 5) { const r = g.renderer; this.vuelo(0); if (r.compile) r.compile(this.scene, this.cam); this.ui.barra(0.92); return; }
    if (n === 6) { this.lista = true; olvidarFormas(); this.mundo(1 / 60); this.vuelo(0); this.ui.barra(1); return; }
    if (n === 7) this.ui.lista(this);
    this.mundo(dt); this.vuelo(dt);
  }
  // cada vez que se vuelve a jugar una pista en el día, la encuentra a otra hora: mediodía, tardecita o mañana temprano
  momento() {
    const k = this.def.id, D = this.m.dia || (this.m.dia = {}), v = (D[k] = (D[k] ?? -1) + 1) % 3; this.cie = this.def.cielo; if (!v || this.def.estrellas) return; const S = this.sun, H = this.hemi;
    if (v === 1) { this.cie = [0x5f7fd8, 0xffc79a]; S.color.setHex(0xffc083); S.intensity *= 0.95; H.color.setHex(0xffe6d2); H.groundColor.setHex(0xa890a8); this.solD.set(-0.72, 0.5, 0.3).normalize(); this.hora = 18; } else { this.cie = [0x69b6ee, 0xffeccb]; S.color.setHex(0xffe9b8); H.color.setHex(0xf2f8ff); this.solD.set(0.62, 0.62, 0.36).normalize(); this.hora = 8; }
  }
  // mientras se lee la tarjeta, la cámara recorre la pista
  vuelo(dt) { const R = this.ruta; this.vs = ((this.vs || 0) + dt * 9) % (R.L + 14); const s = Math.max(0, this.vs - 14), p = R.en(s, V()), q = R.en(Math.min(R.L, s + 16), V()); if (dt === 0 || this.vs < dt * 9.5) { this.vp = p.clone(); this.vq = q.clone(); } this.vp.lerp(p, 1 - Math.exp(-2 * dt)); this.vq.lerp(q, 1 - Math.exp(-2 * dt)); this.cam.position.set(this.vp.x + 8, this.vp.y + 11, this.vp.z + 17); this.cam.lookAt(this.vq.x, this.vq.y + 1, this.vq.z); this.foco.copy(this.vq); for (const a of this.todos) this.pinta(a, dt); }
  largada() { const s = this.ruta.n[0]; this.todos.forEach((a, i) => { a.nada(); a.golpes = 0; a.p.set(s.x + [-1.5, -4.5, 1.5, 4.5][i], s.y + 0.02, s.z); a.k = 0; a.s = 0; a.smax = 0; a.ni = 1; a.cp = s; a.burb = null; a.fin = 0; a.cd = 0; a.saluda = false; a.ign = null; a.jug = 0; }); this.yo.cam = 0; this.tiempo = 0; this.caidas = 0; this.puente = null; this.repe = {}; this.llegaron = 0; this.grab = []; this.sec = -1; for (const l of this.luces) { l.on = true; l.G.visible = true; } for (const c of this.cps) c.m.color.setHex(0xb8c4d8); for (const z of this.zonas) { z.v = 0; z.on = 0; } this.nl = 0; if (this.def.inicio) this.def.inicio(this); const d = this.ruta.dir(0, V()); this.yaw = Math.atan2(-d.x, -d.z); this.cy = s.y; }

  empezar(paseo) { this.paseo = !!paseo; this.fac = this.m.fac ?? (this.m.base < 1 ? 1 : 0); this.esc = paseo ? 0.6 : 1 - 0.2 * this.fac; this.largada(); this.yo.suave = paseo ? 0.45 : 0; this.est = 'cuenta'; this.ct = 3.2; this.ui.jugar(this); this.camara(0); this.verPuente(); }
  aManiobra() { this.solo = true; this.largada(); const f = this.ruta.n[this.ruta.n.length - 1]; this.yo.p.set(f.x, f.y, f.z); this.ri.forEach((a, i) => { a.p.set(f.x + [-6.5, 6.4, 5][i], f.y, f.z + [1, 1.4, 3.4][i]); a.fin = i + 1; }); this.ui.jugar(this); this.empiezaManiobra(); }
  empiezaManiobra() { this.est = 'maniobra'; this.lugar = V(); this.rum = this.ap.lugar(this.lugar); this.lugar.y = this.ap.o.position.y; this.muro.on = false; this.marca.visible = false; this.ui.enManiobra(this); }

  // ---------- cada cuadro ----------
  update(dt) {
    if (this.est === 'carga') return this.cargar(dt);
    if (dt < 1e-4) { this.quieto = true; return; } this.quieto = false;
    if (this.est === 'cuenta') { this.ct -= dt; this.mundo(dt); this.ui.cuenta(Math.ceil(this.ct - 0.2)); if (this.ct <= 0.2) { this.est = 'corre'; this.ui.cuenta(0); this.au.tone(990, 0.35, 'triangle', 0.12); } else if (Math.ceil(this.ct - 0.2) !== this.cu) { this.cu = Math.ceil(this.ct - 0.2); this.au.tone(495, 0.12, 'triangle', 0.1); } for (const a of this.todos) this.pinta(a, dt); this.camara(dt); }
    else if (this.est === 'corre') { this.tiempo += dt; this.entrada(dt); this.mundo(dt); this.correr(dt); for (const a of this.todos) this.pinta(a, dt); this.camara(dt); this.tapan(dt); this.verFantasma(); }
    else if (this.est === 'meta') {   // la llegada, un instante en cámara lenta y más de cerca
      this.mt0 -= dt; this.yo.sp = 0; this.yo.v.set(0, 0, 0); this.yo.trab = false; this.mundo(dt * 0.4); for (const a of this.todos) this.pinta(a, dt * (a.yo ? 0.8 : 0.4)); this.cd2 = damp(this.cd2 || 1, 0.62, 3.2, dt); this.camara(dt); if (this.mt0 <= 0) { this.cap.c.cele = 0; this.empiezaManiobra(); }
    }
    else {   // maniobra y final
      this.mundo(dt); const A = this.ap; if (this.est === 'maniobra') { A.update(dt); if (A.fin) { if (!this.feliz) { this.feliz = true; this.cola = 1.7; const c = this.cap.c; c.celebrate(60); const p = this.ap.o.position; this.fx.confetti(p.x, p.y + 6, p.z + 2, 130); if (A.fin.ok) this.def.gana && this.def.gana(this); } if ((this.cola -= dt) <= 0) this.terminar(); } }
      if (!this.cap) return;   // «solo la maniobra» ya se cerró
      const a = this.yo; a.p.x = damp(a.p.x, this.lugar.x, 5, dt); a.p.y = damp(a.p.y, this.lugar.y, 8, dt); a.p.z = damp(a.p.z, this.lugar.z, 5, dt); a.sp = Math.hypot(a.p.x - this.lugar.x, a.p.z - this.lugar.z) * 5; a.rumbo += angDiff(a.rumbo, this.rum) * Math.min(1, dt * 7); a.suelo = a.suelo || this.solidos[0]; a.trab = this.est === 'maniobra' && !A.fin && a.sp < 1;
      this.vecinosFin(dt); this.tapan(dt); for (const q of this.todos) this.pinta(q, dt); A.camara(this.cam, false, dt); this.foco.copy(a.p);
    }
    this.ui.tic(this, dt);
  }
  // el mundo se mueve en pasos fijos junto con los corredores: así nada atraviesa a nadie
  mundo(dt) {
    const corre = this.est === 'corre', n = Math.max(1, Math.min(4, Math.round(dt * 60))), h = dt / n, k = h * this.esc;
    for (let i = 0; i < n; i++) {
      this.t += k; for (const f of this.mov) f(k, this.t); for (const s of this.din) s.paso(); for (const z of this.zonas) this.accion(z, h);
      if (corre || this.est === 'maniobra' || this.est === 'meta') for (const a of this.todos) { if (a.burb) { this.flota(a, h); continue; } if (!corre && a.yo) continue; a.paso(h, this.W); if (corre) this.sosten(a, h); }
    }
  }
  accion(z, h) {
    let q = null; if (this.est === 'corre') for (const a of this.todos) if (a.suelo && !a.burb && Math.abs(a.p.y - z.y) < 1.5 && Math.hypot(a.p.x - z.x, a.p.z - z.z) < z.r) { if (!q || a.yo) q = a; }
    if (z.on > 0) { if (z.dura < 900) z.on = Math.max(0, z.on - h * (this.paseo ? 0.5 : this.esc)); if (z.on <= 0) { z.v = 0; if (z.apaga) z.apaga(); } }
    else if (q) { z.v = Math.min(1, z.v + h / z.seg); if (q.yo) { q.trab = true; this.ui.aviso(z.txt, z.v); } if (z.v >= 1) { z.on = z.dura; this.au.ok(); this.fx.sparks(z.x, z.y + 1.6, z.z, 18); if (z.prende) z.prende(q); } } else z.v = Math.max(0, z.v - h * 0.4);
  }
  // Modo Paseo (y ayuda después de varias caídas): un puente de luz sigue el recorrido, no hay forma de caerse
  sosten(a, h) {
    this.ruta.proyecta(a); if (!a.yo) return; const N = this.ruta.n[a.k], hay = !N.libre && (this.paseo || (this.puente && a.k >= this.puente[0] && a.k < this.puente[1])); if (!hay) return;
    const lim = Math.max(1.6, N.w + 0.6); if (this.paseo && a.lat > lim) { const k = (a.lat - lim) / a.lat; a.p.x += a.rx * k; a.p.z += a.rz * k; }
    if ((a.p.y < a.ry - 0.02 || (!a.suelo && a.vy <= 0 && a.p.y < a.ry + (a.enLuz ? 0.3 : 0.04))) && a.lat < lim + 0.6) { a.p.y = Math.min(a.ry, a.p.y + 14 * h); a.enLuz = true; if (a.vy < 0) a.vy = 0; a.suelo = this.luzS || (this.luzS = new Solido('esf', 0.01, 0, 0, this.scene, mover(0, -999, 0))); a.gv.set(0, 0, 0); a.aire = 0; } else a.enLuz = false;
  }
  correr(dt) {
    const R = this.ruta, yo = this.yo, N = R.n;
    for (const a of this.todos) {
      if (a.burb) continue; if (a.s > a.smax) a.smax = a.s; a.trab = a.trab && a.yo;
      for (let i = a.cp.i + 1; i <= a.k; i++) if (N[i].cp && a.s >= N[i].s - 0.2 && Math.abs(a.p.y - N[i].y) < 2.5) { a.cp = N[i]; if (a.yo) { const c = this.cps.find(c => c.n === N[i]); if (c) c.m.color.setHex(C.ok); this.puente = null; this.verPuente(); this.au.tone(784, 0.1, 'triangle', 0.1); this.au.tone(1175, 0.16, 'triangle', 0.09, 0.09); this.fx.sparks(N[i].x, N[i].y + 2, N[i].z, 16, 0x57e389); if (this.def.punto) this.def.punto(this); } }
      if (a.p.y < Math.min(a.ry, a.cp.y) - 8 || a.p.y < this.def.fondo) this.cae(a);
      if (!a.fin && a.k >= N.length - 2 && Math.hypot(a.p.x - N[N.length - 1].x, a.p.z - N[N.length - 1].z) < 3.4 && a.suelo) { a.fin = ++this.llegaron; if (a.yo) return this.llega(); this.ui.nota(a.d.n + (a.d.n === 'Mateo' ? ' llegó primero' : ' llegó primera'), a.fin === 1); }
    }
    for (const a of this.ri) { if (a.burb) continue; if (a.fin) { a.wx = a.wz = 0; const i = this.ri.indexOf(a), f = N[N.length - 1], tx = f.x + [-6.5, 6.4, 5][i], tz = f.z + [1, 1.4, 3.4][i], d = Math.hypot(tx - a.p.x, tz - a.p.z); if (d > 0.5) { a.wx = (tx - a.p.x) / d * 0.6; a.wz = (tz - a.p.z) / d * 0.6; } continue; } const dif = a.s - yo.s; a.ritmo = a.d.r * (this.paseo ? 0.6 : 1 - 0.18 * this.fac) * (dif > 12 ? 0.86 : dif < -30 ? 1.12 : 1); this.guiar(a, dt); }
    // no se pisan: el vecino se corre, a Capi nadie lo empuja
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const a = this.todos[i], b = this.todos[j]; if (a.burb || b.burb) continue; const dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, d = Math.hypot(dx, dz); if (d < 1.15 && Math.abs(a.p.y - b.p.y) < 1.7) { const k = (1.15 - d) / (d || 1), q = a.yo ? 1 : 0.5; b.p.x += dx * k * q; b.p.z += dz * k * q; if (!a.yo) { a.p.x -= dx * k * 0.5; a.p.z -= dz * k * 0.5; } } }
    for (const l of this.luces) if (l.on && !yo.burb && Math.hypot(l.G.position.x - yo.p.x, l.G.position.y - yo.p.y - 1, l.G.position.z - yo.p.z) < 1.75) { l.on = false; l.G.visible = false; this.nl++; this.au.tone(660 + this.nl * 110, 0.14, 'triangle', 0.13, 0, 990 + this.nl * 110); this.fx.sparks(l.G.position.x, l.G.position.y, l.G.position.z, 22); }
    const nk = N[yo.k]; if (nk.i !== this.sec) { this.sec = nk.i; let q = nk; if (q.sec && q.sec !== this.secV) { this.secV = q.sec; this.ui.seccion(q.sec); } }
    this.puesto = 1 + this.ri.filter(a => a.fin || a.s > yo.s).length;
    if ((this.gt = (this.gt || 0) - dt) <= 0) { this.gt = 0.1; this.grab.push(Math.round(yo.p.x * 20), Math.round(yo.p.y * 20), Math.round(yo.p.z * 20)); }
  }
  cae(a) {
    if (a.yo) { this.caidas++; if (!this.paseo) { this.fac = Math.min(1, Math.max(this.fac, 0) + 0.1); this.esc = 1 - 0.2 * this.fac; }   /* cada caída afloja apenas la pista */ this.au.splash(0.6); const k = a.cp.i, r = this.repe[k] = (this.repe[k] || 0) + 1; this.ui.nota(r === 3 ? 'Va una ayuda: seguí el puente de luz' : '¡Casi! Volvés al último punto', true); if (r === 3) { let j = k + 1; while (j < this.ruta.n.length - 1 && !this.ruta.n[j].cp) j++; this.puente = [k, j]; this.verPuente(); } }
    const c = a.cp; a.burb = { t: 0, a: a.p.clone(), b: V(c.x + (a.yo ? 0 : a.car * 2), c.y + 0.1, c.z) }; a.nada(); a.suelo = null; if (this.def.vuelve && a.yo) this.def.vuelve(this, a);
  }
  flota(a, h) { const b = a.burb; b.t += h / (a.yo ? 1.0 : 1.6); const k = clamp(b.t, 0, 1), e = k * k * (3 - 2 * k); a.p.lerpVectors(b.a, b.b, e); a.p.y += Math.sin(k * Math.PI) * 5; if (k >= 1) { a.burb = null; a.p.copy(b.b); a.inmune = 1; a.vy = 0; a.k = Math.min(a.cp.i, this.ruta.n.length - 2); a.s = a.cp.s; a.ry = a.cp.y; a.ni = a.cp.i + 1; a.ign = null; const d = this.ruta.dir(a.s, V()); a.rumbo = Math.atan2(d.x, d.z); } }
  llega() { this.rayos[0] = 1; this.rayos[1] = this.nl >= this.luces.length ? 1 : 0; this.au.fanfare(); this.fx.confetti(this.yo.p.x, this.yo.p.y + 3, this.yo.p.z, 90); const M = marcas(), k = this.def.id, v = M.p[k]; this.antes = v ? v.t : 0; if (!this.paseo && (!v || this.tiempo < v.t)) { M.p[k] = { t: this.tiempo, g: this.grab }; guardar(); this.record = true; } this.lleg = this.yo.fin; const f = this.ruta.n[this.ruta.n.length - 1]; for (const q of [-4, 4]) this.fx.confetti(f.x + q, f.y + 1.5, f.z, 60); this.est = 'meta'; this.mt0 = 1.25; this.ent.p = null; this.ent.k = {}; this.cap.c.celebrate(3); this.ui.nota(this.paseo ? '¡Llegaste!' : ['¡Primer puesto!', '¡Segundo puesto!', '¡Tercer puesto!', '¡Llegaste!'][this.lleg - 1] || '¡Llegaste!', true); }
  terminar() { this.rayos[2] = this.ap.fin.ok && this.ap.fallos === 0 && !this.ap.ayuda ? 1 : 0; if (this.solo) return this.m.fin3(true, this); this.est = 'fin'; this.ui.final(this); if (this.o.equipo) { const q = this.o.equipo, n = this.rayos[0] + this.rayos[1] + this.rayos[2]; q.res[q.i] = { rayos: n, t: this.paseo ? 0 : this.tiempo }; } }
  // otra vuelta sin volver a cargar: solo se arma de nuevo la maniobra
  otra(paseo) { soltar(this.ap.o); this.ap.o.removeFromParent(); this.nuevaManiobra(); this.muro.o = this.ap.o; this.muro.pon(); this.muro.on = true; this.feliz = false; this.record = false; this.solo = false; this.cap.c.cele = 0; this.ri.forEach(a => { a.fies = false; }); if (this.fan) { soltar(this.fan.o); this.fan.o.removeFromParent(); } this.fantasma(); this.empezar(paseo); }
  nuevaManiobra() { this.ap = new Aparato(this, this.def.maniobra[0], V(...this.def.final), this.def.finalR || 0, Object.assign({ base: this.m.base || 1 }, this.def.maniobra[1] || {})); }

  // ---------- quién maneja ----------
  entrada(dt) {
    const a = this.yo, k = this.ent.k, c = this.yaw; if (this.auto) { this.guiar(a, dt); return; }
    let mx = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0), mz = (k.ArrowUp || k.KeyW ? 1 : 0) - (k.ArrowDown || k.KeyS ? 1 : 0); const p = this.ent.p;
    if (p) { _a.copy(a.p); _a.y += 0.4; _a.project(this.cam); const dx = p.x - (_a.x * 0.5 + 0.5) * innerWidth, dy = -(p.y - (-_a.y * 0.5 + 0.5) * innerHeight) * 1.75, l = Math.hypot(dx, dy), q = Math.min(innerWidth, innerHeight) * 0.09; if (l > q * 0.25) { const f = Math.min(1, l / q) / l; mx = dx * f; mz = dy * f; } }
    const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } const fx = -Math.sin(c), fz = -Math.cos(c); a.wx = fx * mz - fz * mx; a.wz = fz * mz + fx * mx; if (k.KeyQ) { this.giro += 1.8 * dt; this.giroT = 2; } if (k.KeyR) { this.giro -= 1.8 * dt; this.giroT = 2; }
    // si se queda contra un escalón queriendo avanzar, también salta solo
    if (this.paseo || this.fac > 0.45) { this.tope = l > 0.5 && a.suelo && a.sp < 1.6 && a.tumba <= 0 ? (this.tope || 0) + dt : 0; if (this.tope > 0.35) { this.tope = 0; a.buf = 0.12; } }
    // con Explorador o Paseo, Capi salta solo en el borde si va para adelante
    if ((this.paseo || this.fac > 0.6) && a.suelo) { const n = this.ruta.n[a.k + 1]; if (n && n.salta && !this.paseo && Math.hypot(n.x - a.p.x, n.z - a.p.z) < 0.9 + n.w * 0.4 && a.wx * (n.x - this.ruta.n[a.k].x) + a.wz * (n.z - this.ruta.n[a.k].z) > 0 && a.s > n.s - 1) a.buf = 0.1; }
  }
  // así corren los vecinos (y el robot que prueba las pistas)
  guiar(a, dt) {
    const N = this.ruta.n; a.cd = Math.max(0, (a.cd || 0) - dt); if (a.ni >= N.length) a.ni = N.length - 1; const q = N[a.ni], b = N[a.ni - 1], dx = q.x - b.x, dz = q.z - b.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l; let lat = a.car * q.w, vel = 1;
    if (a.ign !== a.ni) { a.ign = a.ni; a.dis = Math.random() < a.tor; a.tq = 0; a.td = 2.5; } if (a.dis && (a.td -= dt) <= 0) a.dis = false;
    if (q.esq && !a.dis) { const r = q.esq(a, this, lat); if (r === 'salta') { if (a.suelo && a.cd <= 0) { a.buf = 0.12; a.cd = 0.5; } } else if (r === 'alto') vel = 0; else if (typeof r === 'number') lat = r; }
    const tx = q.x - uz * lat, tz = q.z + ux * lat, ex = tx - a.p.x, ez = tz - a.p.z, d = Math.hypot(ex, ez), pas = (a.p.x - q.x) * ux + (a.p.z - q.z) * uz;
    if ((d < (q.salta ? 0.55 : 0.9) || (pas > -0.25 && d < 2.6)) && Math.abs(a.p.y - q.y) < (q.dy || 2.2)) { const sig = N[a.ni + 1]; if (!a.suelo && !q.aire && (q.salta || q.espera || (sig && sig.salta))) { a.wx = ex * 0.5; a.wz = ez * 0.5; return; } a.tq += dt; a.saluda = false;
      // si van muy adelante, esperan a Capi en el punto de control y lo alientan (como mucho, un rato)
      if (!a.yo && q.cp && !this.paseo && a.suelo && a.s - this.yo.s > 24 && a.tq < 14) { a.wx = ex * 0.4; a.wz = ez * 0.4; if (d < 0.9) { a.wx = a.wz = 0; a.saluda = true; a.rumbo += angDiff(a.rumbo, Math.atan2(this.yo.p.x - a.p.x, this.yo.p.z - a.p.z)) * Math.min(1, dt * 6); } return; }
      if (q.espera && !(a.dis && !q.firme) && !q.espera(a, this)) { if (q.mientras) return q.mientras(a); a.wx = ex * (d > 0.3 ? 0.4 : 0); a.wz = ez * (d > 0.3 ? 0.4 : 0); return; } if (q.salta) { if (!a.suelo) return; a.buf = 0.12; } if (a.ni < N.length - 1) a.ni++; return; }
    if (d < 1e-3) return; a.wx = ex / d * vel; a.wz = ez / d * vel;
  }
  key(c, d) {
    if (this.est === 'carga' || this.est === 'fin') { if (d) this.ui.tecla(c); return; }
    if (this.est === 'maniobra') { this.ap.key(c, d); return; } this.ent.k[c] = d; if (d && this.est === 'corre' && /^(Arrow|Key[WASD])/.test(c)) { this.corrio = true; this.ui.mano.toco(); } if (d && c === 'Space') this.saltar();
  }
  // la mano muestra cómo se corre (el dedo adelante de Capi) y, más adelante, el botón de saltar
  muestra() { if (!this.corrio) return { id: 'corre', k: 'arr', scr: [[0.5, 0.8], [0.5, 0.56], [0.62, 0.52]] }; return this.est === 'corre' && !this.salto && this.tiempo > 5 && this.tiempo < 16 ? { id: 'salto', k: 'toca', el: '#piSalto' } : null; }
  saltar() { if (this.est === 'corre') { this.yo.buf = 0.13; this.salto = true; this.ui.mano.toco(); } }
  puntero(q, x, y, e) { if (this.est === 'maniobra') { this.ap[q === 'baja' ? 'down' : q === 'mueve' ? 'move' : 'up'](x, y); return; } if (q === 'gira') { this.giro = clamp(this.giro - x * 0.006, -2.6, 2.6); this.giroT = 2; return; } this.ent.p = q === 'sube' ? null : { x, y }; if (q === 'baja' && this.est === 'corre') { this.corrio = true; this.ui.mano.toco(); } }

  // ---------- cámara y dibujo de los corredores ----------
  camara(dt) {
    const a = this.yo, d = this.ruta.dir(Math.max(a.s, a.burb ? 0 : 0) + 2, this.cd || (this.cd = V())), asp = innerWidth / innerHeight, N = this.ruta.n[a.k]; if (this.giroT > 0) this.giroT -= dt; else this.giro = damp(this.giro, 0, 1.5, dt);
    const y = Math.atan2(-d.x, -d.z) + this.giro + (N.ry || 0); this.yaw += angDiff(this.yaw, y) * (dt ? 1 - Math.exp(-(this.giroT > 0 ? 9 : 2.4) * dt) : 1); if (this.est !== 'meta') this.cd2 = damp(this.cd2 || 1, N.lejos || 1, 2, dt); const D = (asp < 1 ? 15.5 : 12.4) * this.cd2, H = (asp < 1 ? 9.4 : 7.0) * this.cd2, p = this.pc || (this.pc = a.p.clone()); if (!dt) p.copy(a.p); p.x = damp(p.x, a.p.x, 9, dt); p.z = damp(p.z, a.p.z, 9, dt); this.cy = dt ? damp(this.cy, a.p.y, a.suelo ? 6 : 3.2, dt) : a.p.y;
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw); this.cam.position.set(p.x + s * D, this.cy + H, p.z + c * D); this.cam.lookAt(p.x - s * 4.6, this.cy + 1.1, p.z - c * 4.6); this.foco.set(p.x - s * 8, this.cy, p.z - c * 8);
  }
  pinta(a, dt) {
    a.apl = Math.max(0, (a.apl || 0) - dt * 5); const ap = Math.sin(Math.min(1, a.apl) * Math.PI), ob = a.yo ? this.cap.c.root : a.pr.group, es = a.yo ? 1 : 1.08; ob.scale.set(es * (1 + ap * 0.11), es * (1 - ap * 0.17), es * (1 + ap * 0.11)); if (a.suelo && !a.burb && a.sp > 5.5 && this.est === 'corre' && (a.pol = (a.pol || 0) - dt) <= 0) { a.pol = 0.17 + Math.random() * 0.08; this.fx.soft.emit(a.p.x, a.p.y + 0.08, a.p.z, (Math.random() - 0.5) * 0.8, 0.5, (Math.random() - 0.5) * 0.8, 0.45, 0.16, 0.42, 0xffffff, 0.3, 0.4, 1.5); }
    if (a.yo) {
      const c = this.cap.c, M = this.marca; c.t += dt; c.cele = Math.max(0, c.cele - dt); const prev = c.state; c.pos.copy(a.p); c.vel.set(a.v.x, 0, a.v.z); c.vy = a.vy; c.heading = a.rumbo; this.piso = a.suelo ? a.p.y : a.p.y - 1; c.state = c.cele > 0 ? 'celebrate' : a.trab ? 'interact' : a.suelo && !a.burb ? (a.sp > 1 ? 'run' : 'idle') : 'jump'; c.grounded = !!a.suelo;
      c.animate(dt, a.sp, this.piso, -1e4, prev); c.root.position.copy(a.p); const tu = a.tumba > 0 ? Math.sin(a.tumba / 0.62 * Math.PI) : 0; c.root.rotation.set(-tu * 1.1, a.rumbo, 0, 'YXZ'); if (this.est === 'corre') a.trab = false;
      this.burbuja.visible = !!a.burb; if (a.burb) this.burbuja.position.set(a.p.x, a.p.y + 1.1, a.p.z);
      if (M) { const y = !a.suelo && !a.burb && this.est === 'corre' ? this.abajo(a.p) : null; M.visible = y != null; if (y != null) { M.position.set(a.p.x, y + 0.06, a.p.z); M.scale.setScalar(1 + Math.min(1, (a.p.y - y) * 0.12)); } } return;
    }
    const p = a.pr, g = p.group, on = a.suelo && !a.burb, k = clamp(a.sp / 9, 0, 1); p.phase += a.sp * dt * 1.15; const s = Math.sin(p.phase); g.position.copy(a.p); const tu = a.tumba > 0 ? Math.sin(a.tumba / 0.62 * Math.PI) : 0; g.rotation.set(tu * -1.2, a.rumbo, 0, 'YXZ');
    const T = (o, x, z = 0) => { o.rotation.x = damp(o.rotation.x, x, 18, dt); o.rotation.z = damp(o.rotation.z, z, 18, dt); };
    if (a.saluda && on && a.sp < 0.6) { T(p.armR, -2.75, 0.25 + Math.sin(this.t * 9) * 0.4); T(p.armL, 0, -0.08); T(p.legL, 0); T(p.legR, 0); g.position.y += Math.max(0, Math.sin(this.t * 5 + a.car * 6)) * 0.12; }
    else if (a.fies) { const u = Math.sin(this.t * 7 + a.car * 5); T(p.armL, -2.7 + u * 0.25, -0.3); T(p.armR, -2.7 - u * 0.25, 0.3); T(p.legL, 0); T(p.legR, 0); g.position.y += Math.abs(u) * 0.35; }
    else if (!on) { T(p.legL, -0.6); T(p.legR, 0.5); T(p.armL, -2.4, -0.5); T(p.armR, -2.4, 0.5); } else if (a.sp > 0.6) { T(p.legL, s * 0.95 * k); T(p.legR, -s * 0.95 * k); T(p.armL, -s * 0.9 * k, -0.12); T(p.armR, s * 0.9 * k, 0.12); g.position.y += Math.abs(Math.cos(p.phase)) * 0.1 * k; } else { T(p.legL, 0); T(p.legR, 0); T(p.armL, 0, -0.08); T(p.armR, 0, 0.08); }
  }
  // el vecino que queda entre la cámara y Capi se vuelve casi transparente
  tapan(dt) { const c = this.cam.position, y = this.yo.p, dx = y.x - c.x, dy = y.y + 1 - c.y, dz = y.z - c.z, l = Math.hypot(dx, dy, dz) || 1; for (const a of this.ri) { const ex = a.p.x - c.x, ey = a.p.y + 1.1 - c.y, ez = a.p.z - c.z, t = (ex * dx + ey * dy + ez * dz) / l, d = Math.hypot(ex - dx / l * t, ey - dy / l * t, ez - dz / l * t); a.mt.opacity = damp(a.mt.opacity, this.est === 'corre' && t < l - 1.1 && d < 1.5 ? 0.25 : 1, 9, dt); a.mt.depthWrite = a.mt.opacity > 0.9; } }
  // dónde va a caer: baja midiendo la distancia al sólido más cercano
  abajo(p) { const q = _b.set(p.x, p.y + 0.3, p.z); for (let i = 0; i < 26; i++) { let d = 9; for (const s of this.solidos) { if (!s.on) continue; const cx = q.x - s.cen.x, cz = q.z - s.cen.z; if (cx * cx + cz * cz > s.rad * s.rad + 9) continue; const o = s.mide(q); if (o.d < d) d = o.d; } if (d < 0.05) return q.y; q.y -= Math.max(0.04, d); if (q.y < p.y - 14) return null; } return null; }
  vecinosFin(dt) { this.ri.forEach((a, i) => { if (!a.fin) { a.fin = 9; const f = this.ruta.n[this.ruta.n.length - 1]; a.burb = null; a.p.set(f.x + [-6.5, 6.4, 5][i], f.y + 0.1, f.z + [5, 5.4, 6.4][i]); a.nada(); } const f = this.ruta.n[this.ruta.n.length - 1], tx = f.x + [-6.5, 6.4, 5][i], tz = f.z + [2.6, 3, 5][i], d = Math.hypot(tx - a.p.x, tz - a.p.z); a.wx = d > 0.5 ? (tx - a.p.x) / d * 0.6 : 0; a.wz = d > 0.5 ? (tz - a.p.z) / d * 0.6 : 0; if (d < 0.6) a.rumbo += angDiff(a.rumbo, Math.atan2(this.yo.p.x - a.p.x, this.yo.p.z - a.p.z)) * Math.min(1, dt * 6); a.fies = !!this.feliz && d < 0.8; if (a.p.y < f.y - 5) { a.p.set(tx, f.y + 1, tz); a.nada(); } }); }
  evento(n, a, d) {
    const p = a.p, cer = a.yo ? 1 : 0; if (n === 'salto') { if (cer) this.au.jump(); this.fx.puff(p.x, p.y + 0.1, p.z, 4, 0xffffff, 0.7); }
    else if (n === 'cae') { a.apl = 1; if (cer) this.au.land(); this.fx.puff(p.x, p.y + 0.12, p.z, 7, 0xffffff, 1.1); }
    else if (n === 'golpe') { if (cer) { this.au.noise(0.16, 0.16, 'lowpass', 700); this.au.tone(190, 0.22, 'triangle', 0.13, 0, 90); } this.fx.sparks(d.x, d.y, d.z, 12, 0xffffff); }
    else if (n === 'rebote') { if (cer) this.au.tone(260, 0.3, 'triangle', 0.13, 0, 900); this.fx.puff(p.x, p.y + 0.2, p.z, 10, 0xffffff, 1.6); }
  }

  // ---------- puente de luz y fantasma ----------
  puenteLuz() {
    const N = this.ruta.n, P = [], I = []; for (let i = 0; i < N.length - 1; i++) { const a = N[i], b = N[i + 1], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, w = 1.25, nx = -dz / l * w, nz = dx / l * w, k = P.length / 3; P.push(a.x + nx, a.y + 0.07, a.z + nz, a.x - nx, a.y + 0.07, a.z - nz, b.x + nx, b.y + 0.07, b.z + nz, b.x - nx, b.y + 0.07, b.z - nz); if (a.libre) I.push(k, k, k, k, k, k); else I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); this.pl = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xfff2a0, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide })); this.pl.frustumCulled = false; this.pl.visible = false; this.pl.renderOrder = 5; this.scene.add(this.pl);
  }
  verPuente() { const q = this.paseo ? [0, this.ruta.n.length - 1] : this.puente; this.pl.visible = !!q; if (q) this.pl.geometry.setDrawRange(q[0] * 6, (q[1] - q[0]) * 6); }
  fantasma() { const v = marcas().p[this.def.id]; this.fan = null; if (!v || !v.g || v.g.length < 30) return; const F = new Lote(this.scene); F.caps(0.5, 0.75, 0xd8f3ff, 0, 0.95, 0, { m: 'vid' }); F.esf(0.46, 0xd8f3ff, 0, 1.95, 0.16, { m: 'vid' }); for (const s of [-1, 1]) F.esf(0.14, 0xd8f3ff, s * 0.3, 2.34, 0, { m: 'vid' }); F.fin(false); F.o.visible = false; this.fan = { o: F.o, g: v.g, t: v.t }; }
  verFantasma() { const f = this.fan; if (!f || this.paseo) return; const n = f.g.length / 3 - 1, u = this.tiempo * 10, i = Math.floor(u); f.o.visible = i < n; if (i >= n) return; const k = u - i, g = f.g, q = j => lerp(g[i * 3 + j], g[i * 3 + 3 + j], k) / 20, x = q(0), y = q(1), z = q(2); if (Math.hypot(x - f.o.position.x, z - f.o.position.z) > 0.02) f.o.rotation.y = Math.atan2(x - f.o.position.x, z - f.o.position.z); f.o.position.set(x, y, z); }
  // música propia: cada pista en su tono, y al final apura
  sonido() { const d = this.def.son || {}, c = this.est === 'corre' || this.est === 'cuenta', f = c && this.yo && this.yo.s > this.ruta.L * 0.72; let w = d.viento || 0.08; if (this.def.id === 'viento') for (const z of this.aires) w = Math.max(w, z.k * 0.75); return { title: false, amb: null, windNear: w, waterNear: d.agua || 0, wind: 0.8, festSoft: 0, carnaval: false, pista: { tr: d.tr || 0, bpm: (d.bpm || 114) + (f ? 8 : 0), final: f, tema: (TEMA3[this.def.id] || TEMA3.viento)[0], ap: c ? (TEMA3[this.def.id] || TEMA3.viento)[1] * (f ? 1.06 : 1) : 1, k: c ? (f ? 1 : 0.35 + 0.6 * clamp((this.yo ? this.yo.s : 0) / this.ruta.L, 0, 1)) : this.est === 'maniobra' ? 0.4 : 0, capa: this.est === 'carga' || this.est === 'tarjeta' ? 0 : this.est === 'meta' || this.est === 'fin' ? 2 : 1 } }; }
  get mejor() { const v = marcas().p[this.def.id]; return v ? v.t : 0; }

  despeja() { return this.est === 'corre' ? this.yo.p : null; }
  ver(dt) { if (this.est === 'carga' && !this.lista) return; this.dibujar(this.quieto ? 1e-6 : dt, this.foco); }
  cerrar() { this.ui.nada(); super.cerrar(); }
}
