// Cierre de la Copa Renovable y de los turnos por equipos: un podio de verdad, con la copa, las luces y los vecinos.
import * as THREE from 'three';
import { damp } from './util.js';
import { makePerson } from './actors.js';
import { Escenario } from './escenario.js';
import { RIVALES } from './pista.js';
import { PISTAS, ORDEN } from './pistas.js';
import { Lote, C, letrero, letra, cartelFondo } from './kit.js';

export const EQUIPOS = [{ n: 'Viento', css: '#23c9b8', c: C.teal }, { n: 'Agua', css: '#4aa8ff', c: C.azul }, { n: 'Sol', css: '#ffc62e', c: C.sol }, { n: 'Biomasa', css: '#6fdc58', c: C.verde }];
// primero los rayos; si empatan, el menor tiempo
export const tabla = res => res.map((r, i) => Object.assign({ e: EQUIPOS[i] }, r)).sort((a, b) => b.rayos - a.rayos || (a.t || 1e9) - (b.t || 1e9));
export const metal = t => t >= 15 ? ['oro', 0xffc62e] : t >= 10 ? ['plata', 0xd5deea] : ['bronce', 0xd98a4a];

export class Podio extends Escenario {
  constructor(m, o) {
    super(m.juego, { hora: 18.6, solC: 0xffd2a0, solI: 2.5, hemi: 0xffe6ff, hemiB: 0x8a7fc0, hemiI: 1.6 }); this.m = m; this.o = o; this.tres = true; this.noEase = true; this.est = 'podio'; this.ui = m.juego.piUI; this.radio = 16; Object.assign(this.sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 }); this.cielo(0x5a4fc4, 0xffc2a8, 120); const F = this.fijo, S = this.scene, eq = !!o.res, T = eq ? tabla(o.res) : null, tot = eq ? 0 : o.rayos.reduce((a, b) => a + (b || 0), 0), me = eq ? 0xffc62e : metal(tot)[1];
    F.cil(11, 10.4, 1.6, C.violD, 0, -0.82, 0, { n: 64 }); F.toro(11, 0.5, C.crema, 0, -0.4, 0, { rx: Math.PI / 2, n: 72 }); for (let i = 0; i < 16; i++) F.add(new THREE.CircleGeometry(10.8, 5, i * Math.PI / 8, Math.PI / 8).rotateX(-Math.PI / 2), i % 2 ? 0xf0dcff : C.crema, 0, 0.02, 0); F.anillo(7.6, 8.1, C.viol, 0, 0.035, 0); [[-26, -7, -30, 2], [28, -8, -26, 2.2], [0, -10, -44, 2.6], [-40, 14, -70, 2], [44, 20, -80, 2.2]].forEach(a => F.nube(...a));
    // podio y copa
    const alt = [2.4, 1.6, 1.0], xs = [0, -3.1, 3.1]; alt.forEach((h, i) => { const c = eq && T[i] ? T[i].e.c : [C.sol, C.gris, 0xd98a4a][i]; F.caja(2.9, h, 2.7, c, xs[i], h / 2, -1, { r: 0.22 }); F.caja(3.0, 0.2, 2.8, C.crema, xs[i], h - 0.02, -1, { r: 0.09 }); const q = letrero(1.3, Math.min(1.3, h * 0.8), (g, W, H) => letra(g, String(i + 1), W / 2, H * 0.55, H * 0.95, W, '#0f2140')); q.position.set(xs[i], h * 0.5, 0.37); S.add(q); if (eq && T[i]) { const n = letrero(2.8, 0.6, (g, W, H) => { cartelFondo(g, W, H, 0x0f2140, 0.3); letra(g, T[i].e.n, W / 2, H * 0.55, H * 0.74, W * 0.9, T[i].e.css); }); n.position.set(xs[i], h + (i ? 3.7 : 4.0), -1.9); S.add(n); } });
    const cp = this.copa = new Lote(S); cp.cil(0.62, 0.75, 0.3, C.maderaD, 0, 0.15, 0); cp.cil(0.14, 0.3, 0.55, me, 0, 0.55, 0); cp.add(new THREE.LatheGeometry([[0.05, 0], [0.42, 0.12], [0.66, 0.5], [0.74, 1.05], [0.78, 1.1], [0.7, 1.12], [0.6, 0.6], [0.1, 0.3]].map(p => new THREE.Vector2(...p)), 32), me, 0, 0.8, 0); for (const s of [-1, 1]) cp.toro(0.34, 0.08, me, s * 0.86, 1.5, 0, { n: 24 }); cp.rayo(0.4, C.crema, 0, 1.42, 0.68); cp.o.position.set(6, 0, 1.4); cp.fin();
    // una columna por pista (o por equipo): sube según los rayos
    const col = eq ? T.map(t => ({ c: t.e.c, k: t.rayos / 3, n: t.rayos })) : ORDEN.map((k, i) => ({ c: PISTAS[k].color, k: (o.rayos[i] || 0) / 3, n: o.rayos[i] || 0 })); this.col = col.map((q, i) => { const a = (i - (col.length - 1) / 2) * 0.36, x = Math.sin(a) * 9, z = -Math.cos(a) * 9 + 1.4, m2 = new THREE.MeshStandardMaterial({ color: q.c, emissive: q.c, emissiveIntensity: 0.25, roughness: 0.4 }), b = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1, 28).translate(0, 0.5, 0), m2); b.position.set(x, 0, z); b.castShadow = true; S.add(b); F.cil(0.8, 0.9, 0.4, C.crema, x, 0.18, z); F.cil(0.68, 0.68, 6.2, 0xffffff, x, 3.2, z, { m: 'vid' }); return { b, k: q.k, h: 0.02, m: m2 }; });
    this.espejar({ y: 0.045, geo: new THREE.CircleGeometry(10.7, 48), r: 10.7, bo: 0.5, k: 0.7, b: 1.2 });
    F.fin(); this.ri = RIVALES.map((d, i) => { const p = makePerson(Object.assign({ noBody: true }, d.o)); p.group.scale.setScalar(1.08); p.group.position.set([-3.1, 3.1, -5.6][i], [alt[1], alt[2], 0][i], [-1, -1, 1.6][i]); p.group.rotation.y = i === 2 ? 0.5 : 0; S.add(p.group); return p; });
    const c = this.tomarCapi(); c.pos.set(0, alt[0] + 0.08, -1); c.root.position.copy(c.pos); c.heading = 0; c.root.rotation.y = 0; c.celebrate(1e4); this.piso = c.pos.y; this.foco.set(0, 2, 0); this.camara(0); this.fw = 0.6; this.g.audio.fanfare(); this.ui.podio(this, eq ? { T, pista: o.pista } : { tot, metal: metal(tot)[0] });
  }
  camara(dt) { const asp = innerWidth / innerHeight, d = asp < 0.75 ? 30 : asp < 1.2 ? 23 : 17, a = Math.sin(this.t * 0.22) * 0.24; this.cam.position.set(Math.sin(a) * d, 5.6 + Math.sin(this.t * 0.3) * 0.5, Math.cos(a) * d); this.cam.lookAt(0, asp < 1 ? -3.2 : 0.2, 0); void dt; }
  key(c, d) { if (d) this.ui.tecla(c); }
  puntero() { /* solo se mira */ }
  sonido() { return { title: false, amb: null, windNear: 0, wind: 0.3, festSoft: 0, carnaval: false, pista: { tr: 3, bpm: 118, capa: 3, final: true } }; }
  update(dt) {
    if (dt < 1e-4) return; const t = this.t += dt, c = this.cap.c, prev = c.state; c.t += dt; c.state = 'celebrate'; c.animate(dt, 0, this.piso, -1e4, prev); c.root.position.copy(c.pos); this.copa.o.rotation.y += dt * 0.8; this.copa.o.position.y = Math.abs(Math.sin(t * 2.2)) * 0.12;
    this.col.forEach((q, i) => { q.h = damp(q.h, t > 0.5 + i * 0.25 ? Math.max(0.03, q.k) * 6 : 0.02, 2.6, dt); q.b.scale.y = q.h; q.m.emissiveIntensity = 0.25 + 0.2 * Math.sin(t * 4 + i); });
    this.ri.forEach((p, i) => { const u = Math.sin(t * 6.5 + i * 2); p.armL.rotation.set(-2.7 + u * 0.25, 0, -0.3); p.armR.rotation.set(-2.7 - u * 0.25, 0, 0.3); p.group.position.y = [1.68, 1.08, 0][i] + Math.abs(u) * 0.3; });
    if ((this.fw -= dt) <= 0) { this.fw = 0.7 + Math.random() * 0.9; const x = (Math.random() - 0.5) * 22; this.fx.firework(x, 9 + Math.random() * 5, -13, [0xffc62e, 0x23c9b8, 0xff5d9d, 0x8fd8ff, 0x6fdc58][Math.floor(Math.random() * 5)]); this.fx.confetti((Math.random() - 0.5) * 8, 5, 0, 26); this.g.audio.noise(0.35, 0.05, 'lowpass', 420, 0.6); }
    this.camara(dt); this.ui.tic(this, dt);
  }
  ver(dt) { this.dibujar(dt, this.foco); }
  cerrar() { this.ui.nada(); const c = this.cap && this.cap.c; if (c) c.cele = 0; super.cerrar(); }
}
