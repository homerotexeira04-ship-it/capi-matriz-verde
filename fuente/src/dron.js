// Dron de inspección: Martín, piloto de drones, enseña las reglas (DINACIA, Res. 291/2014: hasta 120 m de altura,
// siempre a la vista, lejos de aeródromos y de la gente) y Capi vuela un dron de verdad por el parque eólico y el
// solar buscando fallas: un rayo en una pala, erosión en el borde de ataque, una góndola recalentada, celdas con puntos
// calientes y un conector flojo (estas últimas solo se ven con la cámara térmica). Después, carrera contrarreloj con aros.
import { SG } from './signos.js';
import * as THREE from 'three';
import { Batch } from './world.js';
import { body as addBody } from './util.js';
import { makePerson } from './actors.js';
import { POS } from './terrain.js';
import { loadRecords, saveRecord } from './u2050.js';
import { T } from './tactil.js';

const $ = id => document.getElementById(id);
const L = (who, text) => ({ who, text });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6, flatShading: true }, o));
export const PAD = [46, -50];
export const M_PER_U = 3.4;                // escala de la maqueta: 1 unidad ≈ 3,4 m (la torre de un molino mide ~75 m)
const CEIL = 120 / M_PER_U, VLOS = 75, BAT_S = 300;   // techo legal 120 m, línea de vista (~250 m) y 5 minutos de batería
const PHOTO_R = 9;

// Fallas a inspeccionar: dónde están, si hacen falta la cámara térmica, y qué se aprende
const FAULTS = [
  { k: 'rayo', turb: 0, blade: 0.88, name: 'Impacto de rayo en la punta de una pala', zone: 'Molino A', thermal: false,
    t: ['Las puntas de las palas son lo más alto del parque y atraen los rayos. Por eso llevan un receptor metálico y un cable por dentro que lleva la descarga a tierra.', 'Si el rayo quema la punta, hay que repararla antes de que el agua entre en la fibra.'] },
  { k: 'erosion', turb: 1, blade: 0.62, name: 'Erosión del borde de ataque', zone: 'Molino B', thermal: false,
    t: ['La punta de una pala gira a más de 250 km/h: la lluvia, el polvo y los bichos la van «lijando».', 'Con la erosión la pala pierde forma y el molino genera menos. Se repara con resinas y cintas protectoras.'] },
  { k: 'gondola', turb: 2, name: 'Góndola recalentada', zone: 'Molino C', thermal: true,
    t: ['En la góndola están la multiplicadora y el generador. Si un rodamiento se gasta, roza y calienta: la cámara térmica lo ve antes de que se rompa.', 'Eso es mantenimiento predictivo: arreglar antes de que falle.'] },
  { k: 'celda1', solar: [25.3, -65], name: 'Panel con punto caliente', zone: 'Parque solar', thermal: true,
    t: ['Una celda rota o sombreada deja de generar y se calienta: en la foto térmica brilla como una brasa.', 'Con drones se revisan miles de paneles en horas, en vez de semanas.'] },
  { k: 'celda2', solar: [1.7, -89], name: 'Panel con diodo quemado', zone: 'Parque solar', thermal: true,
    t: ['Cada panel tiene diodos que dejan pasar la corriente cuando una parte queda a la sombra. Si uno se quema, esa franja del panel se calienta.', 'Desde el suelo no se nota nada: por eso se vuela con cámara térmica.'] },
  { k: 'conector', tx: true, name: 'Conector flojo en la subestación', zone: 'Subestación del parque', thermal: true,
    t: ['Un conector mal apretado tiene más resistencia: por ahí pasa mucha corriente y se calienta.', 'Si no se ajusta a tiempo puede cortar todo el parque. Desde el dron se ve sin acercarse a la alta tensión.'] }
];
// Recorrido de la carrera: [x, z, altura sobre el suelo]
export const RING_PTS = [[50, -40, 7], [61, -31, 6.5], [79, -29, 7], [85, -19, 7], [82, 0, 10], [62, 1, 7], [49, 11, 15], [34, -20, 8], [37, -64, 9], [22, -78, 6], [6, -77, 6], [15, -57, 10]];   // cerca de los molinos, por debajo de las palas

const QUIZ = [
  ['¿Hasta qué altura se puede volar un dron chico sin permiso especial en Uruguay?', [['Hasta 120 metros', 1], ['Hasta 500 metros', 0], ['No hay límite', 0]], 'La DINACIA (Resolución 291/2014) pone el techo en 120 metros sobre el suelo. Más arriba vuelan aviones y helicópteros.'],
  ['¿Dónde tiene que estar el dron mientras volás?', [['Siempre a la vista del piloto', 1], ['Donde quiera, si la cámara anda bien', 0], ['Detrás de los cerros, para que no moleste', 0]], 'Siempre a la vista: se vuela con línea visual directa, de día y con buena visibilidad.'],
  ['¿Se puede volar cerca del aeropuerto de Salto?', [['No, sin autorización de la torre de control', 1], ['Sí, si es temprano', 0], ['Sí, si el dron es chico', 0]], 'Cerca de los aeródromos está prohibido sin autorización: un dron en el camino de un avión es muy peligroso.']
];

export class Dron {
  constructor(game) {
    const g = this.g = game, w = g.world, sc = g.scene;
    this.faults = FAULTS; this.flying = false; this.thermal = false; this.fpv = false; this.got = new Set(); this.hits = 0; this.bat = 1; this.t = 0; this.rth = false;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.head = Math.PI; this.camV = new THREE.Vector3();
    // ---- base de despegue ----
    const [px, pz] = PAD, py = w.groundAt(px, pz); this.padY = py;
    const b = new Batch();
    b.boxB(px, py, pz, 6, 0.12, 6, 0x3a3f46); b.boxB(px, py + 0.12, pz, 5.4, 0.02, 5.4, 0x2b2f35);
    b.cyl(px, py + 0.13, pz, 2.2, 2.2, 0.02, 0xffc93c, 24); b.cyl(px, py + 0.14, pz, 1.9, 1.9, 0.02, 0x2b2f35, 24);
    b.boxB(px - 0.55, py + 0.15, pz, 0.25, 0.02, 1.7, 0xffffff); b.boxB(px + 0.55, py + 0.15, pz, 0.25, 0.02, 1.7, 0xffffff); b.boxB(px, py + 0.15, pz, 1.1, 0.02, 0.25, 0xffffff);
    // carpa del equipo y una mesa con baterías
    const cx = px + 6.6, cz = pz + 1.5;   // separada de la base, para que su techo no la tape desde la cámara
    for (const [ox, oz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) b.boxB(cx + ox, py, cz + oz, 0.08, 2.4, 0.08, 0xdedede);
    b.box(cx, py + 2.45, cz, 3, 0.12, 3, 0xe5484d); b.boxB(cx, py, cz, 1.8, 0.85, 0.8, 0x8a6a3a); b.boxB(cx - 0.4, py + 0.85, cz, 0.5, 0.18, 0.35, 0x2b2f35); b.boxB(cx + 0.4, py + 0.85, cz, 0.5, 0.18, 0.35, 0x2b2f35);
    w.addSolid(cx - 0.95, cx + 0.95, cz - 0.45, cz + 0.45, py + 1.0);
    sc.add(b.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.8 })));
    // ---- el dron ----
    const d = this.mesh = new THREE.Group(), dark = std(0x2b2f35), grey = std(0x8a9099), yel = std(0xffc93c); addBody(d, 0.75, { h: 0.9 });
    const box = (w2, h, d2, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w2, h, d2), m); o.position.set(x, y, z); o.castShadow = true; d.add(o); return o; };
    box(0.62, 0.2, 0.8, dark, 0, 0, 0); box(0.5, 0.06, 0.6, yel, 0, 0.13, 0);
    this.props = [];
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const arm = box(0.12, 0.08, 0.95, grey, sx * 0.42, 0.02, sz * 0.42); arm.rotation.y = sx * sz > 0 ? -0.785 : 0.785;
      box(0.18, 0.18, 0.18, dark, sx * 0.72, 0.06, sz * 0.72);
      const pr = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.02, 0.1), grey); pr.position.set(sx * 0.72, 0.17, sz * 0.72); d.add(pr); this.props.push(pr);
      box(0.06, 0.25, 0.06, grey, sx * 0.28, -0.2, sz * 0.32);
    }
    this.cam3 = box(0.2, 0.18, 0.2, dark, 0, -0.18, 0.42); box(0.1, 0.1, 0.04, std(0x0a0a10, { roughness: 0.1 }), 0, -0.18, 0.53);
    this.ledG = box(0.07, 0.07, 0.07, std(0x2ed36a, { emissive: 0x2ed36a, emissiveIntensity: 1.5 }), 0.72, 0.17, -0.85); this.ledR = box(0.07, 0.07, 0.07, std(0xe5484d, { emissive: 0xe5484d, emissiveIntensity: 1.5 }), -0.72, 0.17, -0.85);
    d.scale.setScalar(0.9); sc.add(d); this.home();
    // ---- Martín, piloto de drones ----
    this.martin = makePerson({ quien: 'martin', skin: 0xc58b62, shirt: 0xff8f1f, pants: 0x2e3a4a, hair: 0x2a2018, hat: 'gorra', hatColor: 0x1d6fb8, extra: 'tablet' });
    this.martin.group.position.set(px - 3.6, py, pz + 1.2); this.martin.group.rotation.y = 0.9; sc.add(this.martin.group);
    w.addCircle(px - 3.6, pz + 1.2, 0.5);
    w.addInter('npc:martin', px - 3.6, pz + 2.6, { console: false, h: 3.6 });
    w.addInter('dr:pad', px, pz + 3.2, { console: false, h: 2.6, r: 2.4 });
    // ---- marcas de las fallas (rayo y erosión pegadas a la pala; las térmicas son puntos de calor) ----
    this.fpos = {};
    const T = w.windTurbs || [];
    for (const f of FAULTS) {
      if (f.blade != null && T[f.turb]) {
        const bl = T[f.turb].rotor.children.filter(o => o.geometry && o.geometry.type === 'CylinderGeometry')[0];
        if (bl) {
          const y0 = 0.4 + 10.5 * f.blade; const mk = new THREE.Group(); mk.position.set(0, y0, 0); bl.add(mk); f.obj = mk;
          if (f.k === 'rayo') { const m = std(0x1d1a18); for (const [ox, oy, s] of [[0, 0.5, 0.36], [0.05, 0.1, 0.28], [-0.05, 0.85, 0.22]]) { const o = new THREE.Mesh(new THREE.BoxGeometry(s, s * 1.2, 0.42), m); o.position.set(ox, oy, 0); mk.add(o); } }
          else { const m = std(0x6f6a60); for (let i = 0; i < 5; i++) { const o = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5 + (i % 2) * 0.3, 0.36), m); o.position.set(0.3 - i * 0.05, i * 0.55 - 1.1, 0); mk.add(o); } }
        }
      }
    }
    this.solarY = p => w.groundAt(p[0], p[1]) + 2.15;
    // ---- aros de la carrera ----
    this.rings = RING_PTS.map(([x, z, h], i) => {
      const y = w.groundAt(x, z) + h, m = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.22, 6, 20), std(0x2ed3c6, { emissive: 0x2ed3c6, emissiveIntensity: 0.5 }));
      const [nx, nz] = RING_PTS[(i + 1) % RING_PTS.length], [qx, qz] = i ? RING_PTS[i - 1] : PAD, dir = Math.atan2((nx - qx), (nz - qz));
      m.position.set(x, y, z); m.rotation.y = dir; m.visible = false; sc.add(m);
      return { m, x, y, z, nx: Math.sin(dir), nz: Math.cos(dir), i };
    });
    this.hud();
  }
  // ---- HUD y controles táctiles ----
  hud() {
    const h = document.createElement('div'); h.id = 'drHud'; h.className = 'hidden';
    h.innerHTML = `<div class="drTop"><span id="drAlt">0 m</span><span id="drSpd">0 km/h</span><span id="drDist">0 m</span><span id="drBat"><i></i><b>100 %</b></span><span id="drMode">Cámara normal</span><span id="drTime" class="hidden">0:00.0</span></div>
      <div id="drMsg"></div><div id="drMarks"></div><div id="drRet" class="hidden"></div><div id="drFlash"></div>
      <div class="drKeys">W A S D mover · Espacio subir · Shift bajar · ← → girar · <b>E</b> foto · <b>T</b> térmica · <b>F</b> vista · <b>H</b> volver a la base</div>
      <div id="drTouch"><div id="drStick"><i></i></div><div class="drBtns"><button type="button" data-k="up">▲</button><button type="button" data-k="down">▼</button><button type="button" data-k="yl">⟲</button><button type="button" data-k="yr">⟳</button><button type="button" data-k="photo">${SG.camara}</button><button type="button" data-k="thermal">${SG.termo}</button><button type="button" data-k="view">${SG.video}</button><button type="button" data-k="home">${SG.casa}</button></div></div>`;
    document.body.appendChild(h);
    this.touch = { x: 0, y: 0, up: 0, down: 0, yl: 0, yr: 0 };
    const st = $('drStick'), knob = st.querySelector('i');
    const move = e => { const r = st.getBoundingClientRect(), x = clamp((e.clientX - r.left - r.width / 2) / (r.width / 2), -1, 1), y = clamp((e.clientY - r.top - r.height / 2) / (r.height / 2), -1, 1); this.touch.x = x; this.touch.y = -y; knob.style.transform = `translate(${x * 34}px,${y * 34}px)`; };
    st.addEventListener('pointerdown', e => { st.setPointerCapture(e.pointerId); move(e); }); st.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') move(e); });
    const end = () => { this.touch.x = this.touch.y = 0; knob.style.transform = ''; }; st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
    h.querySelectorAll('.drBtns button').forEach(bt => {
      const k = bt.dataset.k;
      if (['up', 'down', 'yl', 'yr'].includes(k)) { bt.addEventListener('pointerdown', () => { this.touch[k] = 1; }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => bt.addEventListener(ev, () => { this.touch[k] = 0; })); }
      else bt.addEventListener('click', () => this.key({ photo: 'KeyE', thermal: 'KeyT', view: 'KeyF', home: 'KeyH' }[k]));
    });
  }
  get on() { return this.g.missions.mode === 'dron'; }
  reset() { this.stop(); this.got.clear(); this.hits = 0; this.quizOk = false; this.race = null; this.landed = false; this.inspected = false; }
  home() { const [px, pz] = PAD; this.pos.set(px, this.padY + 0.32, pz); this.vel.set(0, 0, 0); this.head = Math.PI; this.mesh.position.copy(this.pos); this.mesh.rotation.set(0, this.head, 0); }
  // ---- despegar / aterrizar ----
  launch() {
    const g = this.g; if (this.flying) return;
    this.flying = true; this.bat = 1; this.rth = false; this.home(); this.landed = false; this.airT = 0;
    $('drHud').classList.remove('hidden'); document.body.classList.add('dron');
    if (this.on) g.world.windHold = new Set([0, 1, 2]);
    g.capi.teleport(PAD[0] - 1.4, PAD[1] + 3.4); g.capi.heading = Math.PI;
    this.msg('Motores en marcha. Espacio (o ▲) para subir.', 4); g.audio.click();
    this.buzz(true);
  }
  stop() {
    this.flying = false; this.thermal = false; this.fpv = false; this.setThermal(false);
    const h = $('drHud'); if (h) h.classList.add('hidden'); document.body.classList.remove('dron');
    const g = this.g; g.cam.follow = null; this.buzz(false); this.home();
    if (this.race) { this.race = null; this.rings.forEach(r => { r.m.visible = false; }); $('drTime').classList.add('hidden'); }
  }
  land() {
    const g = this.g; this.stop(); this.landed = true; g.audio.ok && g.audio.ok();
    this.msg('Dron en la base.', 2);
  }
  // ---- teclas especiales en vuelo ----
  key(c) {
    if (!this.flying) return false;
    if (c === 'KeyE') { this.photo(); return true; }
    if (c === 'KeyT') { this.setThermal(!this.thermal); return true; }
    if (c === 'KeyF') { this.fpv = !this.fpv; this.msg(this.fpv ? 'Vista: cámara del dron' : 'Vista: detrás del dron', 1.6); return true; }
    if (c === 'KeyH') { this.rth = true; this.msg('Volviendo a la base (piloto automático)…', 3); return true; }
    if (c === 'KeyV' || c === 'KeyB' || c === 'KeyP') return true;   // sin vestuario ni álbum en vuelo
    return false;
  }
  setThermal(on) {
    this.thermal = on; document.getElementById('gl').classList.toggle('thermal', on); if (this.flying) $('drMode').textContent = on ? 'Cámara térmica' : 'Cámara normal';
    if (this.flying) { this.g.audio.click(); if (on) this.msg('Cámara térmica: lo caliente brilla. Lo frío se ve oscuro.', 2.5); }
  }
  msg(t, s = 3) { const m = $('drMsg'); if (!m) return; m.textContent = T(t); m.classList.add('on'); this.msgT = s; }
  // ---- física del vuelo ----
  control(dt, k) {
    const g = this.g, w = g.world, p = this.pos, v = this.vel, T = this.touch;
    if (!this.flying || g.locked) { v.multiplyScalar(Math.exp(-4 * dt)); return; }
    let fw = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + T.y, st = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + T.x;
    let up = (k.Space ? 1 : 0) - (k.ShiftLeft || k.ShiftRight || k.KeyZ || k.ControlLeft ? 1 : 0) + T.up - T.down;
    let yaw = (k.ArrowLeft || k.KeyQ ? 1 : 0) - (k.ArrowRight || k.KeyR ? 1 : 0) + T.yl - T.yr;
    // joystick: palanca izquierda mueve, derecha gira y sube/baja; gatillos también
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (const q of pads) if (q && q.connected) {
      const a = i => Math.abs(q.axes[i] || 0) > 0.15 ? q.axes[i] : 0, bt = i => q.buttons[i] ? q.buttons[i].value || (q.buttons[i].pressed ? 1 : 0) : 0;
      fw += -a(1); st += a(0); yaw += -a(2); up += -a(3) + bt(7) - bt(6); yaw += bt(4) - bt(5);
      const S = this.padS = this.padS || {}; const edge = (n, on) => { const was = S[n]; S[n] = on; return on && !was; };
      if (edge('a', !!bt(0))) this.photo(); if (edge('x', !!bt(2))) this.setThermal(!this.thermal); if (edge('y', !!bt(3))) this.key('KeyF'); if (edge('b', !!bt(1))) this.key('KeyH');
      break;
    }
    if (this.rth || this.bat <= 0) {   // vuelta automática: sube, va a la base y baja
      const dx = PAD[0] - p.x, dz = PAD[1] - p.z, dd = Math.hypot(dx, dz), want = Math.atan2(dx, dz);
      this.head = want + Math.atan2(Math.sin(this.head - want), Math.cos(this.head - want)) * Math.exp(-3 * dt);
      const gy = w.groundAt(p.x, p.z); fw = dd > 1.2 ? clamp(dd / 6, 0, 1) : 0; st = 0; yaw = 0;
      up = dd > 2.5 ? clamp((gy + 14 - p.y) * 0.3, -1, 1) : -0.6;
      if (dd < 1.2 && p.y < this.padY + 0.6) { this.land(); if (this.bat <= 0.05) this.msg('Batería agotada: el dron volvió solo. Cambiá la batería en la mesa (E) y seguí.', 5); return; }
    }
    fw = clamp(fw, -1, 1); st = clamp(st, -1, 1); up = clamp(up, -1, 1); yaw = clamp(yaw, -1, 1);
    this.head += yaw * 1.9 * dt;
    const sp = 8.5, sx = Math.sin(this.head), sz = Math.cos(this.head);
    const tx = (sx * fw + sz * st * -1) * sp, tz = (sz * fw - sx * st * -1) * sp;
    v.x = damp(v.x, tx, 2.6, dt); v.z = damp(v.z, tz, 2.6, dt); v.y = damp(v.y, up * 5.5, 3.2, dt);
    // ráfagas de viento cerca del parque eólico
    const G = g.grid, gust = G ? (G.wind || 0.4) : 0.4, near = clamp(1 - Math.hypot(p.x - 72, p.z + 12) / 60, 0, 1);
    if (near > 0) { this.gustT = (this.gustT || 0) - dt; if (this.gustT <= 0) { this.gustT = 0.6 + Math.random() * 1.6; this.gust = (Math.random() - 0.5) * gust * near * 5; } v.x += Math.cos(G ? G.windDir || 0 : 0) * (this.gust || 0) * dt; v.z += Math.sin(G ? G.windDir || 0 : 0) * (this.gust || 0) * dt; }
    // cerca del suelo baja despacio, como los drones de verdad (protección de aterrizaje)
    { const gy0 = w.groundAt(p.x, p.z); if (p.y - gy0 < 2.2 && v.y < -1.4) v.y = damp(v.y, -1.4, 8, dt); }
    p.addScaledVector(v, dt);
    // suelo, techo legal y línea de vista
    const gy = w.groundAt(p.x, p.z), alt = (p.y - gy) * M_PER_U;
    if (p.y < gy + 0.3) { p.y = gy + 0.3; v.y = Math.max(0, v.y); }
    if (p.y > gy + CEIL) { p.y = gy + CEIL; v.y = Math.min(0, v.y); if (!this.ceilT || this.ceilT < 0) { this.msg('Techo legal: 120 m. Más arriba vuelan aviones.', 2.4); this.ceilT = 3; } }
    this.ceilT = (this.ceilT || 0) - dt;
    const dp = Math.hypot(p.x - PAD[0], p.z - PAD[1]);
    if (dp > VLOS) { const k2 = (dp - VLOS) * 2.2; v.x -= (p.x - PAD[0]) / dp * k2 * dt * 4; v.z -= (p.z - PAD[1]) / dp * k2 * dt * 4; if (!this.vlosT || this.vlosT < 0) { this.msg('¡Ojo! Se te va de la vista: hay que volar siempre con el dron a la vista.', 2.6); this.vlosT = 3; } }
    this.vlosT = (this.vlosT || 0) - dt;
    this.collide(dt);
    // batería: 5 minutos de vuelo (subir gasta más)
    if (!this.race) this.bat = Math.max(0, this.bat - dt / BAT_S * (1 + Math.max(0, up) * 0.6));
    if (this.bat < 0.25 && !this.lowWarn) { this.lowWarn = true; this.msg('Batería baja (25 %). Pensá en volver a la base (H).', 4); }
    if (this.bat <= 0 && !this.rth) { this.rth = true; this.msg('¡Batería agotada! Vuelta automática a la base.', 4); }
    if (!this.race && !this.rth && this.airT > 2.5 && Math.hypot(p.x - PAD[0], p.z - PAD[1]) < 1.8 && p.y < this.padY + 0.5 && Math.hypot(v.x, v.z) < 2) { this.land(); return; }   // aterrizaje en la base
    this.airT += dt; this.alt = alt; this.spd = Math.hypot(v.x, v.z) * M_PER_U * 3.6;
  }
  collide() {
    const w = this.g.world, p = this.pos, v = this.vel, r = 0.7;
    for (const b of w.boxes) {
      if (p.x < b.x0 - r || p.x > b.x1 + r || p.z < b.z0 - r || p.z > b.z1 + r) continue;
      const top = b.top > 1e8 ? w.groundAt((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) + 3 : b.top;   // sin altura conocida: paneles, contenedores y casetas rondan los 3 m
      if (p.y > top + 0.25) continue;
      const pen = [p.x - (b.x0 - r), (b.x1 + r) - p.x, p.z - (b.z0 - r), (b.z1 + r) - p.z, top + 0.3 - p.y], m = Math.min(...pen), i = pen.indexOf(m);
      if (i === 4) { p.y = top + 0.3; v.y = Math.max(0, v.y); continue; }
      if (i === 0) p.x = b.x0 - r; else if (i === 1) p.x = b.x1 + r; else if (i === 2) p.z = b.z0 - r; else p.z = b.z1 + r;
      this.bump('¡Golpe contra una construcción!');
    }
    const T = w.windTurbs || [];
    T.forEach((t, i) => {
      const n = t.nac.position, d = Math.hypot(p.x - n.x, p.z - n.z);
      if (p.y < n.y && d < 1.3) { const k = 1.3 / Math.max(d, 0.01); p.x = n.x + (p.x - n.x) * k; p.z = n.z + (p.z - n.z) * k; this.bump('¡Golpe contra la torre!'); }
      // rotor: si gira, el disco de las palas es zona prohibida
      const ax = Math.sin(t.nac.rotation.y), az = Math.cos(t.nac.rotation.y), hx = n.x + ax * 1.5, hz = n.z + az * 1.5, rx = p.x - hx, ry = p.y - n.y, rz = p.z - hz;
      const along = rx * ax + rz * az, rad = Math.hypot(rx - along * ax, ry, rz - along * az);
      if (Math.abs(along) < 1.2 && rad < 11 && t.speed > 0.25) { p.x += ax * (along >= 0 ? 1 : -1) * 1.5; p.z += az * (along >= 0 ? 1 : -1) * 1.5; this.bump('¡Cuidado con las palas! Nunca cerca de un molino que gira.'); }
      if (d < 2.2 && Math.abs(p.y - n.y) < 1.2 && Math.abs(along) < 2.6) { const k = 2.2 / Math.max(d, 0.01); p.x = n.x + (p.x - n.x) * k; p.z = n.z + (p.z - n.z) * k; this.bump('¡Golpe contra la góndola!'); }
    });
    for (const t of w.trees) { if (t.type === 'bush') continue; const d = Math.hypot(p.x - t.x, p.z - t.z), hgt = (t.y || 0) + 5.5 * (t.s || 1); if (d < 1.6 * (t.s || 1) && p.y < hgt) { const k = 1.6 * (t.s || 1) / Math.max(d, 0.01); p.x = t.x + (p.x - t.x) * k; p.z = t.z + (p.z - t.z) * k; this.bump('¡Ramas!'); } }
  }
  bump(t) {
    if ((this.bumpT || 0) > 0) return; this.bumpT = 1.2; this.hits++; this.vel.multiplyScalar(-0.35);
    this.g.audio.tone && this.g.audio.tone(140, 0.12, 'square', 0.12); this.msg(t + (this.race ? ' +3 s' : ''), 2); if (this.race) this.race.pen += 3;
  }
  // ---- fotos ----
  fWorld(f, out) {
    if (f.obj) { f.obj.updateWorldMatrix(true, false); return f.obj.getWorldPosition(out); }
    if (f.solar) return out.set(f.solar[0], this.solarY(f.solar), f.solar[1]);
    if (f.k === 'gondola') { const t = (this.g.world.windTurbs || [])[f.turb]; return out.copy(t.nac.position).add(new THREE.Vector3(0, 0.3, 0)); }
    if (f.tx) { const [tx, tz] = POS.windTx; return out.set(tx + 2.6, this.g.world.groundAt(tx, tz) + 5.6, tz - 1.4); }
    return out.set(0, 0, 0);
  }
  photo() {
    const g = this.g; if (!this.flying) return; const fl = $('drFlash'); fl.classList.remove('on'); void fl.offsetWidth; fl.classList.add('on'); g.audio.tone && g.audio.tone(1800, 0.03, 'square', 0.06);
    if (!this.on || !this.quizOk) return;
    const p = this.pos, v = new THREE.Vector3(); let best = null, bd = 1e9;
    for (const f of FAULTS) {
      if (this.got.has(f.k)) continue; this.fWorld(f, v);
      const dx = v.x - p.x, dz = v.z - p.z, dy = v.y - p.y, d = Math.hypot(dx, dy, dz);
      const ang = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - this.head), Math.cos(Math.atan2(dx, dz) - this.head)));
      if (d < PHOTO_R && (ang < 0.9 || Math.hypot(dx, dz) < 2) && d < bd) { best = f; bd = d; }
    }
    if (!best) { this.msg('En la foto no hay nada raro. Acercate más (menos de 30 m) y apuntá el dron hacia la falla.', 2.6); return; }
    if (best.thermal && !this.thermal) { this.msg('A simple vista se ve todo normal… probá con la cámara térmica (T).', 3); return; }
    this.got.add(best.k); g.audio.ok && g.audio.ok(); g.ui.toast('¡FALLA REGISTRADA!', best.name, 2.6);
    this.card = best; this.cardT = 0.4;
  }
  steps(flag) {
    const n = k => this.got.has(k), sol = ['celda1', 'celda2'].filter(n).length;
    return [
      { text: 'Hablar con Martín, piloto de drones', targets: ['npc:martin'], done: this.quizOk },
      { text: 'Despegar el dron desde la base (E en la base)', targets: ['dr:pad'], done: this.quizOk && (this.flying || this.got.size > 0 || this.inspected) && (this.maxAlt || 0) > 10 },
      { text: 'Molino A: fotografiar el impacto de un rayo en una pala', targets: [], done: n('rayo') },
      { text: 'Molino B: fotografiar la erosión del borde de ataque', targets: [], done: n('erosion') },
      { text: 'Molino C: revisar la góndola con la cámara térmica (T)', targets: [], done: n('gondola') },
      { text: `Parque solar: encontrar los paneles con puntos calientes (${sol}/2)`, targets: [], done: sol === 2 },
      { text: 'Subestación del parque: buscar un conector recalentado', targets: [], done: n('conector') },
      { text: 'Volver y aterrizar en la base (H)', targets: ['dr:pad'], done: this.got.size === FAULTS.length && !this.flying && this.landed }
    ];
  }
  describe(id) {
    if (id === 'npc:martin') return { state: this.on && !this.quizOk ? 'need' : 'ok', label: 'Hablar con Martín, piloto de drones' };
    if (id === 'dr:pad') { if (!this.on && !this.quizOk) return { state: 'ok', label: 'Base de drones (hablá con Martín)' }; return { state: this.on && this.quizOk && !this.flying && this.got.size < FAULTS.length ? 'need' : 'ok', label: this.bat < 0.3 ? 'Cambiar la batería y despegar' : 'Despegar el dron' }; }
    return null;
  }
  interact(id) {
    const g = this.g, U = g.ui;
    if (id === 'npc:martin') {
      if (!this.quizOk) { this.quiz(0); return true; }
      g.extras.choose('Martín, piloto de drones', this.got.size === FAULTS.length ? '¡Inspección completa! ¿Qué hacemos ahora?' : '¿Qué querés hacer?', [
        ['Seguir con la inspección', `${this.got.size} de ${FAULTS.length} fallas registradas`], ['Carrera de drones', 'Doce aros por el parque, contra el reloj'], ['Mejores tiempos', 'En esta computadora'], ['Nada más, ¡gracias!', '']], i => {
        if (i === 0) this.launch(); else if (i === 1) this.startRace(); else if (i === 2) this.records();
      });
      return true;
    }
    if (id === 'dr:pad') {
      if (!this.quizOk) { U.dialog([L('martin', 'Antes de volar, vení que te explico las reglas. ¡Un dron no es un juguete!')]); return true; }
      this.bat = 1; this.lowWarn = false; this.launch(); return true;
    }
    return false;
  }
  quiz(i) {
    const g = this.g, U = g.ui;
    if (i === 0 && !this.quizSaid) { this.quizSaid = true; return U.dialog([L('martin', '¡Hola, Capi! Soy Martín, piloto de drones. Inspeccionamos el parque eólico y el solar desde el aire: lo que antes llevaba horas colgado de una cuerda, con el dron se hace en minutos.'), L('martin', 'Pero antes de volar, tres preguntas. Las reglas las pone la DINACIA, la Dirección Nacional de Aviación Civil.')], () => this.quiz(0)); }
    if (i >= QUIZ.length) {
      this.quizOk = true;
      return U.dialog([L('martin', '¡Perfecto! Ya sabés las reglas. Frené los molinos A, B y C para la inspección: nunca se vuela cerca de un molino que gira.'), L('martin', 'Las fallas que buscamos están marcadas en tu pantalla. Algunas solo se ven con la cámara térmica. Para sacar la foto, acercate despacio a cada una.'), L('martin', 'El dron tiene 5 minutos de batería. Si se agota, vuelve solo. ¡Despegá desde la base!')]);
    }
    const [q, opts, why] = QUIZ[i], order = opts.map((o, k) => [o, Math.sin(k * 7 + i * 3)]).sort((a, b) => a[1] - b[1]).map(o => o[0]);
    g.extras.choose(`Reglas de vuelo · ${i + 1} de 3`, q, order.map(o => [o[0], '']), k => {
      const ok = order[k][1] === 1;
      U.dialog([L('martin', (ok ? '¡Bien! ' : 'Mmm, no. ') + why)], () => this.quiz(ok ? i + 1 : i));
    });
  }
  // ---- carrera ----
  startRace() {
    const g = this.g; this.race = { next: 0, t: -3, pen: 0, done: false };
    this.rings.forEach(r => { r.m.visible = true; r.passed = false; }); this.bat = 1; this.launch(); this.rth = false;
    $('drTime').classList.remove('hidden'); this.msg('Carrera: pasá por los 12 aros en orden y aterrizá en la base. ¡3, 2, 1…!', 3);
    g.world.windHold = new Set(); void g;
  }
  raceStep(dt) {
    const R = this.race, p = this.pos; R.t += dt;
    if (R.t < 0) { this.vel.multiplyScalar(0); $('drTime').textContent = 'Arranca en ' + Math.ceil(-R.t); return; }
    const ring = this.rings[R.next];
    if (ring) {
      const rx = p.x - ring.x, ry = p.y - ring.y, rz = p.z - ring.z, along = rx * ring.nx + rz * ring.nz, rad = Math.hypot(rx - along * ring.nx, ry, rz - along * ring.nz);
      if (Math.abs(along) < 0.9 && rad < 2.4) { ring.passed = true; ring.m.visible = false; R.next++; this.g.audio.ok && this.g.audio.ok(); this.msg(`Aro ${R.next} de ${this.rings.length}`, 1); }
    } else if (Math.hypot(p.x - PAD[0], p.z - PAD[1]) < 2.2 && p.y < this.padY + 1.2 && !R.done) {
      R.done = true; const tt = R.t + R.pen; this.raceEnd(tt); return;
    }
    this.rings.forEach((r, i) => { r.m.material.color.set(i === R.next ? 0xffc93c : 0x2ed3c6); r.m.material.emissive.set(i === R.next ? 0xffc93c : 0x2ed3c6); });
    const tt = R.t + R.pen; $('drTime').textContent = `${Math.floor(tt / 60)}:${(tt % 60).toFixed(1).padStart(4, '0')}${R.pen ? ' (+' + R.pen + ' s)' : ''}`;
  }
  raceEnd(tt) {
    const g = this.g, best = loadRecords('dron'); this.stop();
    const txt = `${Math.floor(tt / 60)}:${(tt % 60).toFixed(1).padStart(4, '0')}`, rec = !best.length || tt < best[0].t;
    g.audio.fanfare && g.audio.fanfare(); if (rec) g.confetti && g.confetti(60);
    g.ui.dialog([L('martin', `${rec ? '¡RÉCORD! ' : ''}Tiempo: ${txt}${this.hits ? ` (con ${this.hits} golpe${this.hits > 1 ? 's' : ''})` : ''}. ${rec ? 'Nadie voló tan rápido en esta computadora.' : best.length ? 'El mejor tiempo es ' + fmtT(best[0].t) + '.' : ''}`)], () => this.saveTime(tt));
    this.hits = 0;
  }
  saveTime(tt) {
    const g = this.g; g.extras.open = 'drRec'; const box = $('drRec'); box.classList.remove('hidden');
    $('drRecT').textContent = fmtT(tt); $('drIni').value = ''; this.records(true);
    $('drSave').onclick = () => { const ini = ($('drIni').value || '???').toUpperCase().replace(/[^A-ZÑ0-9]/g, '').slice(0, 3) || '???'; saveRecord('dron', { ini, t: tt }, (a, b) => a.t - b.t); this.records(true); $('drSaveRow').classList.add('hidden'); };
    $('drSaveRow').classList.remove('hidden'); setTimeout(() => { try { $('drIni').focus(); } catch (e) { /* sin foco */ } }, 50);
  }
  records(keep) {
    const g = this.g, b = loadRecords('dron'); g.extras.open = 'drRec'; $('drRec').classList.remove('hidden'); if (!keep) $('drSaveRow').classList.add('hidden');
    $('drRecL').innerHTML = b.length ? b.map(r => `<li><b>${r.ini}</b><em>${fmtT(r.t)}</em></li>`).join('') : '<li>Todavía no hay tiempos guardados.</li>';
  }
  // ---- sonido del dron ----
  buzz(on) {
    const A = this.g.audio, c = A.ctx; if (!c) return;
    if (on && !this.osc) { const o = c.createOscillator(), f = c.createBiquadFilter(), gn = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 170; f.type = 'lowpass'; f.frequency.value = 900; gn.gain.value = 0; o.connect(f); f.connect(gn); gn.connect(A.master); o.start(); this.osc = { o, gn }; }
    if (!on && this.osc) { const { o, gn } = this.osc; gn.gain.setTargetAtTime(0, c.currentTime, 0.05); setTimeout(() => { try { o.stop(); } catch (e) { /* ya parado */ } }, 300); this.osc = null; }
  }
  // ---- cada cuadro ----
  update(dt, st) {
    const g = this.g, w = g.world, t = this.t += dt, d = this.mesh, p = this.pos;
    this.bumpT = (this.bumpT || 0) - dt;
    // Martín mira a Capi
    { const m = this.martin.group.position, cp = st.capi, dd = Math.hypot(cp.x - m.x, cp.z - m.z); let dh = (dd < 10 ? Math.atan2(cp.x - m.x, cp.z - m.z) : 0.9) - this.martin.group.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); this.martin.group.rotation.y += dh * Math.min(1, dt * 4); this.martin.armR.rotation.x = st.talking === 'martin' ? -1.2 + Math.sin(t * 7) * 0.35 : -0.25; w.dynCircles.push({ x: m.x, z: m.z, r: 0.6 }); }
    if (!this.flying) { for (const pr of this.props) pr.rotation.y += dt * 0.5; if (!this.on) w.windHold = null; return; }
    // el dron
    d.position.copy(p); d.rotation.set(-this.vel.z * Math.cos(this.head) * 0.03 - this.vel.x * Math.sin(this.head) * 0.03, this.head, (this.vel.x * Math.cos(this.head) - this.vel.z * Math.sin(this.head)) * 0.03);
    for (const pr of this.props) pr.rotation.y += dt * 60;
    d.visible = !this.fpv; this.ledG.material.emissiveIntensity = this.ledR.material.emissiveIntensity = (t * 2 % 1) < 0.5 ? 2 : 0.3;
    this.maxAlt = Math.max(this.maxAlt || 0, this.alt || 0);
    const vl = this.vel.length(); if (this.osc && isFinite(vl)) { this.osc.gn.gain.value = 0.025 + Math.min(0.03, vl * 0.004); this.osc.o.frequency.value = 160 + vl * 6; }
    if (!isFinite(p.x + p.y + p.z)) this.home();   // por las dudas: nunca dejar el dron en un lugar imposible
    // cámara: detrás del dron o desde el dron
    const cam = g.cam, f = this.camV.set(p.x, p.y + (this.fpv ? 0 : 0.6), p.z);
    if (this.fpv) f.add(new THREE.Vector3(Math.sin(this.head) * 6, -0.8, Math.cos(this.head) * 6));
    cam.follow = f; cam.followD = this.fpv ? 6 : 10.5; cam.yawT = this.head + Math.PI; cam.lowT = 0.3; cam.lowF = this.fpv ? 0.97 : 0.62;
    // cámara térmica: el cielo frío y los puntos calientes
    if (this.thermal) { const s = g.scene; s.background.set(0x05030a); if (s.fog) s.fog.color.set(0x120a18); }
    const v = new THREE.Vector3();
    for (const fl of FAULTS) {
      if (!this.on || this.got.has(fl.k) || !fl.thermal) continue; this.fWorld(fl, v);
      if (this.thermal) { const a = 0.85 + Math.sin(t * 6) * 0.15; st.fx.glow.sprite(v.x, v.y, v.z, fl.k === 'gondola' ? 3.2 : 1.6, 0xffffff, a); st.fx.glow.sprite(v.x, v.y, v.z, fl.k === 'gondola' ? 5 : 2.6, 0xffe070, 0.5); }
    }
    // marcas en pantalla de las zonas a revisar y de la base
    this.marks();
    if (this.race) this.raceStep(dt);
    // HUD
    const dist = Math.hypot(p.x - PAD[0], p.z - PAD[1]) * M_PER_U;
    $('drAlt').textContent = `Altura ${Math.round(this.alt || 0)} m`; $('drSpd').textContent = `${Math.round(this.spd || 0)} km/h`; $('drDist').textContent = `A ${Math.round(dist)} m del piloto`; $('drDist').classList.toggle('warn', dist > VLOS * M_PER_U * 0.88);
    const bb = $('drBat'); bb.querySelector('i').style.width = Math.round(this.bat * 100) + '%'; bb.querySelector('b').textContent = Math.round(this.bat * 100) + ' %'; bb.classList.toggle('warn', this.bat < 0.25);
    if (this.msgT > 0) { this.msgT -= dt; if (this.msgT <= 0) $('drMsg').classList.remove('on'); }
    if (this.card && (this.cardT -= dt) <= 0) { const c = this.card; this.card = null; g.ui.dialog([L('martin', `${c.name}. ` + c.t[0]), L('martin', c.t[1])]); }
  }
  marks() {
    const g = this.g, box = $('drMarks'), cam = g.camera, v = new THREE.Vector3(), W = window.innerWidth, H = window.innerHeight; let html = '';
    const put = (x, y, z, label, cls) => { v.set(x, y, z).project(cam); if (v.z > 1) return; const sx = (v.x + 1) / 2 * W, sy = (1 - v.y) / 2 * H; if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) return; html += `<i class="${cls}" style="left:${sx.toFixed(0)}px;top:${sy.toFixed(0)}px">${label}</i>`; };
    if (this.on && this.quizOk && !this.race) {
      const zones = {}; for (const f of FAULTS) { if (this.got.has(f.k)) continue; const p = this.fWorld(f, new THREE.Vector3()); const z = zones[f.zone] || (zones[f.zone] = { x: 0, y: 0, z: 0, n: 0 }); z.x += p.x; z.y += p.y; z.z += p.z; z.n++; }
      for (const k in zones) { const z = zones[k]; put(z.x / z.n, z.y / z.n + 3, z.z / z.n, k, 'drZone'); }
      if (this.got.size === FAULTS.length) put(PAD[0], this.padY + 2, PAD[1], 'Base', 'drHome');
    }
    if (this.race) { const r = this.rings[this.race.next]; if (r) put(r.x, r.y + 3.2, r.z, 'Aro ' + (this.race.next + 1), 'drZone'); else put(PAD[0], this.padY + 2, PAD[1], 'Llegada', 'drHome'); }
    box.innerHTML = html;
  }
}
function fmtT(t) { return `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`; }
export const DRON_FAULTS = FAULTS.length;
