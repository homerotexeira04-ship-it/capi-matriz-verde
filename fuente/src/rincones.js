// Cosas para hacer en los lugares que estaban vacíos: ágatas para encontrar y abrir en la Cuchilla de Haedo, una huerta para sembrar
// y cosechar en el campo, un largavista en el mirador y otro en la cima de la cuchilla, y una pala de aerogenerador acostada para
// medirla caminando. No hay personajes: se lee en pantalla, igual que en rural.js.
// Datos verificados: basaltos de la Formación Arapey, de unos 132 millones de años (ANII/FCE 2019); ágatas y amatistas de Artigas,
// que se exportan (MIEM-DINAMIGE, proyecto Ágatas y Amatistas); parque Campo Palomas, 35 molinos de 110 metros de diámetro (The Wind Power).
import * as THREE from 'three';
import { Batch, textTex, canvasTex, letraDe } from './world.js';
import { sign } from './sectors.js';
import { damp, clamp, lerp } from './util.js';
import { hLoad, hSave } from './arqueo.js';
import { MESAS } from './terrain.js';

const PI = Math.PI, $ = id => document.getElementById(id), HIERRO = 0x8c98a6, MADERA = 0x9a6b3f, TIERRA = 0x6e4c30;
export const RINCONES = [
  { k: 'agatas', x: 206, z: -62, name: 'Ágatas de la cuchilla', short: 'Ágatas', d: 'Seis piedras redondas y feas que adentro guardan cristales de colores. Hay que encontrarlas y abrirlas.' },
  { k: 'huerta', x: 48, z: 190, name: 'La huerta', short: 'Huerta', d: 'Cuatro surcos para sembrar, regar con agua que subió el sol y cosechar.' },
  { k: 'pala', x: 68, z: -22, name: 'Una pala en el piso', short: 'Pala gigante', d: 'La pala de un aerogenerador, acostada, para saber cuánto mide caminando a su lado.' }
];
// ---------- ágatas ----------
const AG = [
  { n: 'Amatista violeta', c: ['#6b3fa0', '#8d5bd6', '#b794f0', '#e2d2ff'], cr: 0x9b6be0, t: 'Estas piedras nacieron adentro de la lava: quedaron burbujas de gas y, con muchísimo tiempo, el agua las fue llenando de cristales.' },
  { n: 'Ágata celeste', c: ['#24507c', '#4f8fc4', '#a9d6f2', '#eef8ff'], cr: 0xdff2ff, t: 'Cada raya es una capa que se formó en un momento distinto. Es como mirar el reloj de la piedra.' },
  { n: 'Ágata naranja', c: ['#8a3b12', '#d8702a', '#f7b267', '#ffe9cf'], cr: 0xffd9a8, t: 'La lava de estos cerros salió hace unos 132 millones de años, en la época de los dinosaurios.' },
  { n: 'Cuarzo blanco', c: ['#8b93a0', '#c3ccd6', '#eef2f6', '#ffffff'], cr: 0xffffff, t: 'El cuarzo es de los minerales más comunes: hay mucho en la arena. Y del cuarzo sale el silicio con el que se hacen los paneles solares.' },
  { n: 'Ágata roja', c: ['#6e1420', '#b3303a', '#e8787a', '#ffdcd6'], cr: 0xffc4bd, t: 'En Artigas, al norte de Salto, hay minas de ágatas y amatistas que se exportan a otros países.' },
  { n: 'Amatista oscura', c: ['#3c1f66', '#6b3fa0', '#8d5bd6', '#cdb4f5'], cr: 0x7a48c4, t: 'El violeta de la amatista viene de una pizca de hierro. Los cerros son chatos porque arriba tienen basalto, una roca dura que protege lo de abajo.' }
];
// ---------- huerta ----------
const HU = [48, 190], CU = [{ n: 'zapallos', f: 0xff9a2a, h: 0x4f9a3a, r: 0.36, sy: 0.75 }, { n: 'morrones', f: 0xe0332a, h: 0x3f8a40, r: 0.2, sy: 1.3 }, { n: 'frutillas', f: 0xf0304a, h: 0x67ad45, r: 0.14, sy: 1.1 }, { n: 'repollos', f: 0xb8e08a, h: 0x7cc46a, r: 0.42, sy: 0.8 }], NP = 11;
const surcoZ = i => HU[1] - 5.1 + i * 3.4, surcoX = j => HU[0] - 6 + j * 1.2;
// ---------- pala ----------
const PA = [59.5, -29.5], PL = 22, PD = [0.74, 0.6726], MT = PL / 55;   // raíz, largo en la maqueta, rumbo y unidades por metro
const PASOS = [[4, '4 metros: lo que mide un auto.'], [12, '12 metros: acá entra un ómnibus entero.'], [25, '25 metros: el largo de una piscina.'], [40, '40 metros: como un edificio de 13 pisos, acostado.']];
// ---------- largavistas ----------
const LE = [
  { k: 'lente0', x: -84, z: -121, name: 'Largavista del lago', ojo: 8, v: [[[-124, 9, -100], 'La represa de Salto Grande', 'Es de los dos países: la mitad de su energía es de Uruguay y la otra mitad, de Argentina.'], [[-205, 6, -300], 'La costa de Federación', 'Del otro lado del lago está Argentina. Casi el 70 % de la vieja Federación quedó bajo el agua en 1979.'], [[-46, 7, -226], 'Villa Constitución', 'También tuvo que mudar una parte cuando se llenó el lago.'], [[76, 22, -18], 'Los molinos del parque eólico', 'Cuando hay viento, la represa guarda agua. Así se ayudan.']] },
  { k: 'lente1', x: 196.4, z: -107.4, name: 'Largavista de la cuchilla', ojo: 3, v: [[[76, 22, -18], 'El parque eólico', 'Los molinos van en las lomas altas porque ahí el viento sopla más fuerte y más parejo.'], [[143, 20, 9], 'La torre de medir el viento', 'Antes de hacer un parque se mide el viento durante un año o más.'], [[150, 7, -246], 'Las termas del Arapey', 'El agua sale caliente sola, del Acuífero Guaraní, a cientos de metros de profundidad.'], [[-20, 12, 34], 'La ciudad de Salto', 'Desde acá se ve chiquita. Toda su luz llega por cables como los que ves cruzar el campo.']] }
];
const BLE = {}; LE.forEach(l => { BLE[l.k] = l; });

export function buildRincones(w) {
  const G = (x, z) => w.groundAt(x, z), P = w.rincones = {}, D = 0.45;
  w.noTrees = (w.noTrees || []).concat([[HU[0] - 15, HU[0] + 16, HU[1] - 11, HU[1] + 20], [PA[0] - 4, PA[0] + PL * PD[0] + 4, PA[1] - 4, PA[1] + PL * PD[1] + 5], [-88, -80, -125, -117]]);
  const lote = f => { const b = new Batch(); f(b); const m = b.mesh(w.mats.solid); m.castShadow = m.receiveShadow = true; w.scene.add(m); return m; };
  { // ---- ágatas: seis lugares libres al pie del cerro más alto ----
    const [mx, mz, r] = MESAS[0], S = []; for (let k = 0; k < 400 && S.length < 6; k++) { const an = 0.12 + (k * 0.618 % 1) * 2.9, d = r + 9 + (k * 0.383 % 1) * 13, x = mx + Math.cos(an) * d, z = mz + Math.sin(an) * d, y = G(x, z); if (Math.abs(G(x + 1.5, z) - y) > 0.6 || Math.abs(G(x, z + 1.5) - y) > 0.6 || w.waterAt(x, z) > y - 0.3 || w.circles.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 1.9) || w.boxes.some(q => x > q.x0 - 1.5 && x < q.x1 + 1.5 && z > q.z0 - 1.5 && z < q.z1 + 1.5) || S.some(q => Math.hypot(q[0] - x, q[1] - z) < 7) || (w.nearRoad && w.nearRoad(x, z, 2.5))) continue; S.push([x, z, y]); }
    P.ag = S.map(([x, z, y], i) => {
      const q = AG[i], g = new THREE.Group(); g.position.set(x, y, z); w.scene.add(g); const ce = new Batch(); ce.add(new THREE.DodecahedronGeometry(0.82, 1), 0x7a6a5c, 0, 0.55, 0, 1, 0.92, 1, i, i * 2, 0, 0.09); ce.sph(0.75, 0.14, 0.4, 0.22, 0x5c4a3e); ce.sph(-0.62, 0.12, 0.55, 0.17, 0x6b5444); const cm = ce.mesh(w.mats.solid); cm.castShadow = true; g.add(cm);
      const ab = new THREE.Group(), tex = canvasTex(160, 160, (c, W) => { const R = W / 2; c.fillStyle = '#5c4a3e'; c.fillRect(0, 0, W, W); for (let n = 0; n < 9; n++) { c.fillStyle = n === 8 ? '#fff' : q.c[(n * 3 + (n >> 1)) % 4]; c.beginPath(); for (let a = 0; a <= 48; a++) { const t = a / 48 * PI * 2, k = R * (0.93 - n * 0.082) * (1 + 0.05 * Math.sin(t * 3 + i) + 0.03 * Math.sin(t * 7 + i * 2)); c.lineTo(R + Math.cos(t) * k, R + Math.sin(t) * k); } c.fill(); } }), mt = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.18, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.22 });
      for (const s of [-1, 1]) { const h = new THREE.Group(), o = new THREE.Mesh(new THREE.SphereGeometry(0.8, 18, 9, 0, PI * 2, PI / 2, PI / 2), new THREE.MeshStandardMaterial({ color: 0x7a6a5c, roughness: 0.95, flatShading: true })), f = new THREE.Mesh(new THREE.CircleGeometry(0.79, 32).rotateX(-PI / 2), mt); o.castShadow = true; h.add(o, f); const cr = new Batch(); for (let n = 0; n < 9; n++) { const a = n * 2.4, d = 0.07 + n * 0.022; cr.add(new THREE.ConeGeometry(0.075, 0.26 + (n % 3) * 0.08, 6), q.cr, Math.cos(a) * d, 0.1, Math.sin(a) * d, 1, 1, 1, Math.sin(a) * 0.3, a, -Math.cos(a) * 0.3); } const crm = cr.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, flatShading: true, emissive: q.cr, emissiveIntensity: 0.25 })); h.add(crm); h.position.set(s * 0.95, 0.62, 0); h.rotation.set(0.62, 0, -s * 0.34); ab.add(h); }
      ab.visible = false; g.add(ab); w.addCircle(x, z, 0.95); w.addInter('rin:a' + i, x, z, { console: false, y, h: 2.4, r: 2.6 }); return { x, y, z, cm, ab };
    });
    sign(w, 'BUSCÁ LAS SEIS ÁGATAS', RINCONES[0].x, G(RINCONES[0].x, RINCONES[0].z), RINCONES[0].z, 0.1, 6.4, 1.1, { bg: '#5c4a3e', border: '#b794f0' });
  }
  { // ---- huerta ----
    const [hx, hz] = HU, pl = []; lote(b => {
      for (let i = 0; i < 4; i++) { const z = surcoZ(i); for (let j = -1; j <= NP; j++) { const x = surcoX(j); b.boxB(x, G(x, z) - 0.22, z, 1.24, 0.42, 1.5, j % 2 ? TIERRA : 0x7a5536); } b.box(hx, G(hx, z) + 0.5, z - 1.0, 15.4, 0.07, 0.07, 0x2b3038, 0); for (let j = 0; j < 5; j++) { const x = hx - 6 + j * 3; b.boxB(x, G(x, z - 1), z - 1.0, 0.07, 0.55, 0.07, 0x2b3038); } }
      // el tanque con su panel, el espantapájaros, cajones y cerco
      const tx = hx + 10.6, tz = hz - 6.4, ty = G(tx, tz); for (const a of [-1, 1]) for (const c of [-1, 1]) b.boxB(tx + a, ty - 0.2, tz + c, 0.2, 2.9, 0.2, MADERA); b.boxB(tx, ty + 2.6, tz, 2.6, 0.16, 2.6, MADERA); b.cyl(tx, ty + 2.75, tz, 1.15, 1.15, 1.6, 0xb8bfc6, 20); b.cyl(tx, ty + 4.35, tz, 1.22, 1.22, 0.14, 0x8f979f, 20); b.box(tx - 1.4, ty + 1.4, tz + 0.2, 0.1, 2.8, 0.1, 0x2b3038); for (let i = 0; i < 2; i++) { const x = tx + 3.4, z = tz - 1.3 + i * 2.6, y = G(x, z); b.boxB(x, y, z, 0.16, 1.3, 0.16, HIERRO); b.box(x, y + 1.45, z, 2.4, 0.1, 1.6, 0xc3ccd6, 0, -0.5); b.box(x, y + 1.52, z - 0.03, 2.24, 0.08, 1.46, 0x24539c, 0, -0.5); }
      const ex = hx + 9.4, ez = hz + 6.6, ey = G(ex, ez); b.boxB(ex, ey, ez, 0.14, 2.3, 0.14, MADERA); b.box(ex, ey + 1.65, ez, 2.0, 0.12, 0.12, MADERA); b.boxB(ex, ey + 0.95, ez, 0.75, 0.95, 0.4, 0x3f6aa8); for (const s of [-1, 1]) b.box(ex + s * 0.72, ey + 1.65, ez, 0.75, 0.3, 0.3, 0xd9483b); b.sph(ex, ey + 2.25, ez, 0.34, 0xf0d9a8); b.cyl(ex, ey + 2.5, ez, 0.62, 0.62, 0.07, 0xd9b45a, 14); b.cyl(ex, ey + 2.55, ez, 0.3, 0.36, 0.3, 0xd9b45a, 12);
      for (let i = 0; i < 4; i++) { const x = hx - 6 + i * 1.7, z = hz - 9.2, y = G(x, z); b.boxB(x, y, z, 1.4, 0.12, 1.0, MADERA); for (const s of [-1, 1]) { b.boxB(x, y, z + s * 0.5, 1.4, 0.55, 0.08, 0xb98a55); b.boxB(x + s * 0.68, y, z, 0.08, 0.55, 1.0, 0xb98a55); } }
      for (let x = hx - 10; x <= hx + 8; x += 2) for (const z of [hz + 8.4]) { const y = G(x, z); b.boxB(x, y, z, 0.12, 1.0, 0.12, MADERA); if (x < hx + 8) for (const h of [0.4, 0.8]) b.box(x + 1, y + h, z, 2, 0.08, 0.06, 0xb98a55); }
      // adentro de los invernáculos
      for (const s of [-1, 1]) { const x = hx + s * 6.4, z = hz + 14.4; for (const c of [-1.1, 1.1]) for (let j = 0; j < 9; j++) { const u = x - 4.8 + j * 1.2, y = G(u, z + c); b.sph(u, y + 0.55, z + c, 0.55, j % 2 ? 0x4f9a3a : 0x5fae4a, 1.25); if (j % 2) b.sph(u + 0.3, y + 0.7, z + c + 0.35, 0.15, s < 0 ? 0xe0332a : 0xffc62e); } }
      w.addCircle(tx, tz, 1.7); w.addCircle(tx + 3.4, tz, 1.6); w.addCircle(ex, ez, 0.4); w.addSolid(hx - 6.8, hx - 0.2, hz - 9.8, hz - 8.6); w.addSolid(hx - 10, hx + 8, hz + 8.3, hz + 8.5);
    });
    const na = new THREE.MeshStandardMaterial({ color: 0xf2fbff, transparent: true, opacity: 0.42, roughness: 0.25, side: THREE.DoubleSide, depthWrite: false }); for (const s of [-1, 1]) { const x = hx + s * 6.4, z = hz + 14.4, y = G(x, z) - 0.1, m = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 11.6, 18, 1, true, 0, PI).rotateZ(PI / 2), na); m.position.set(x, y, z); m.renderOrder = 3; m.userData.noPaint = true; w.scene.add(m); const ar = new Batch(); for (let i = 0; i <= 5; i++) ar.add(new THREE.TorusGeometry(2.6, 0.05, 6, 20, PI), 0xe3e8ee, x - 5.8 + i * 2.32, y, z, 1, 1, 1, 0, PI / 2, 0); ar.box(x, y + 2.6, z, 11.6, 0.07, 0.07, 0xe3e8ee); const am = ar.mesh(w.mats.solid); am.castShadow = true; w.scene.add(am); w.addSolid(x - 5.8, x + 5.8, z - 2.6, z + 2.6); }
    const gh = new THREE.IcosahedronGeometry(0.42, 1), gf = new THREE.IcosahedronGeometry(1, 2); for (let i = 0; i < 4; i++) { const q = CU[i], ho = new THREE.InstancedMesh(gh, new THREE.MeshStandardMaterial({ color: q.h, roughness: 0.85, flatShading: true }), NP * 3), fr = new THREE.InstancedMesh(gf, new THREE.MeshStandardMaterial({ color: q.f, roughness: 0.45 }), NP * 2), cj = new THREE.InstancedMesh(gf, fr.material, 9); for (const m of [ho, fr, cj]) { m.castShadow = true; m.frustumCulled = false; m.visible = false; m.userData.noPaint = true; w.scene.add(m); } const M = new THREE.Matrix4(), cx = hx - 6 + i * 1.7, cz = hz - 9.2, cy = G(cx, cz); for (let k = 0; k < 9; k++) { const s = Math.min(0.24, q.r); M.makeScale(s, s * q.sy, s); M.setPosition(cx - 0.42 + (k % 3) * 0.42, cy + 0.3 + (k % 2) * 0.12, cz - 0.28 + Math.floor(k / 3) * 0.28); cj.setMatrixAt(k, M); } pl.push({ ho, fr, cj, y: Array.from({ length: NP }, (_, j) => G(surcoX(j), surcoZ(i)) + 0.2) }); w.addInter('rin:h' + i, hx - 8.6, surcoZ(i), { console: false, y: G(hx - 8.6, surcoZ(i)), h: 2.2, r: 1.9 }); }
    P.hu = pl; sign(w, 'LA HUERTA', hx - 11.4, G(hx - 11.4, hz - 8.6), hz - 8.6, 0.2, 4.4, 1.1, { bg: '#2f5a33', border: '#ffd23f' });
  }
  { // ---- la pala ----
    const [ax, az] = PA, bx = ax + PL * PD[0], bz = az + PL * PD[1], ya = G(ax, az) + 1.3, yb = G(bx, bz) + 1.15, s = new THREE.Shape(), L = PL; s.moveTo(0, -0.5); s.lineTo(0.9, -0.5); s.bezierCurveTo(L * 0.1, -0.7, L * 0.14, -1.25, L * 0.22, -1.2); s.bezierCurveTo(L * 0.5, -0.95, L * 0.8, -0.5, L, -0.1); s.quadraticCurveTo(L + 0.12, 0.05, L, 0.14); s.bezierCurveTo(L * 0.6, 0.42, L * 0.2, 0.6, 0.9, 0.5); s.lineTo(0, 0.5); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.14, bevelSegments: 3, curveSegments: 18 }); g.translate(0, 0, -0.18); g.rotateX(-PI / 2); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.5 })), ry = -Math.atan2(PD[1], PD[0]); m.position.set(ax, ya, az); m.rotation.order = 'YXZ'; m.rotation.y = ry; m.rotation.z = Math.asin((yb - ya) / PL); m.castShadow = m.receiveShadow = true; w.scene.add(m);
    lote(b => { for (const t of [0.05, 0.36, 0.7]) { const x = lerp(ax, bx, t), z = lerp(az, bz, t), y = G(x, z), h = lerp(ya, yb, t) - y - 0.3; b.boxB(x, y - 0.1, z, 0.5, Math.max(0.2, h + 0.1), 2.0 - t, 0xffc42e, ry); b.boxB(x, y - 0.05, z, 1.5, 0.18, 2.6 - t, 0x5b646d, ry); } b.cyl(ax - 0.1 * PD[0], ya, az - 0.1 * PD[1], 0.6, 0.6, 0.3, 0x5b646d, 18, 0, ry, PI / 2);
      for (let k = 0; k <= 5; k++) { const t = k * 10 * MT, x = ax + PD[0] * t - PD[1] * 2.3, z = az + PD[1] * t + PD[0] * 2.3; b.boxB(x, G(x, z), z, 0.1, 0.95, 0.1, 0x3b4456); } });
    for (let k = 0; k <= 5; k++) { const t = k * 10 * MT, x = ax + PD[0] * t - PD[1] * 2.3, z = az + PD[1] * t + PD[0] * 2.3, tx = textTex(k * 10 + ' m', { f: letraDe('m'), w: 192, h: 96, bg: '#12325a', fg: '#ffffff', border: '#ffc93c', size: 58 }), q = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.65), new THREE.MeshStandardMaterial({ map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.3, side: THREE.DoubleSide })); q.position.set(x, G(x, z) + 1.2, z + 0.06); w.scene.add(q); }
    for (let i = 0; i < 12; i++) { const t = i * PL / 11.5; w.addCircle(ax + PD[0] * t, az + PD[1] * t, i < 7 ? 0.95 : 0.6); } w.addInter('rin:pala', ax - PD[1] * 2.2 - PD[0] * 1.4, az + PD[0] * 2.2 - PD[1] * 1.4, { console: false, y: G(ax - 2, az + 1), h: 2.4, r: 2.4 }); sign(w, 'UNA PALA DE VERDAD', ax - 3.4, G(ax - 3.4, az - 2.6), az - 2.6, 0.5, 5.4, 1.1, { bg: '#1d4f8a', border: '#ffffff' });
  }
  // ---- largavistas ----
  for (const l of LE) { const y = w.groundAt(l.x, l.z, 1e3) || G(l.x, l.z); l.y = y; const m = lote(b => { b.boxB(l.x, y - 0.1, l.z, 0.7, 0.16, 0.7, 0x5b646d); b.cyl(l.x, y, l.z, 0.12, 0.17, 1.25, 0x2f6f9a, 12); b.box(l.x, y + 1.42, l.z, 0.62, 0.36, 0.85, 0x2f8df0, 0.5, 0.12); for (const s of [-0.16, 0.16]) b.cyl(l.x + s + 0.24, y + 1.5, l.z + 0.4, 0.12, 0.12, 0.16, 0x14284e, 12, PI / 2, 0.5); b.box(l.x, y + 1.66, l.z, 0.66, 0.06, 0.9, 0xffc42e, 0.5, 0.12); }); m.name = l.k; w.addCircle(l.x, l.z, 0.4); w.addInter('rin:' + l.k, l.x, l.z, { console: false, y, h: 2.3, r: 2.3 }); }
  void D;
}

const _d = new THREE.Vector3();
export class Rincones {
  constructor(g) { this.g = g; this.on = new Set(hLoad().rincones || []); if (g.kioskCfg) this.on.clear(); this.t = 0; this.a = new Set(); this.h = [0, 0, 0, 0]; this.ht = [0, 0, 0, 0]; this.cos = new Set(); this.l = null; this.m = null; this.sucio = true; }
  reset() { this.cierra(); this.a.clear(); this.h.fill(0); this.ht.fill(0); this.cos.clear(); this.m = null; this.sucio = true; if (this.g.kioskCfg) this.on.clear(); }
  wipe() { this.on.clear(); this.reset(); }
  describe(id) {
    if (!id.startsWith('rin:')) return null; const k = id.slice(4);
    if (k[0] === 'a') { const i = +k[1]; return { state: 'ok', label: this.a.has(i) ? AG[i].n : 'Abrir la piedra redonda' }; }
    if (k[0] === 'h') { const i = +k[1], q = CU[i], s = this.h[i]; return s === 1 ? { state: 'off', label: `Los ${q.n} están creciendo`.replace('Los frutillas', 'Las frutillas') } : { state: 'ok', label: s === 2 ? 'Cosechar ' + q.n : s === 3 ? 'Sembrar de nuevo' : 'Sembrar y regar ' + q.n }; }
    if (k === 'pala') return { state: 'ok', label: this.m ? 'Caminá hasta la punta' : 'Medir la pala con pasos' };
    return BLE[k] ? { state: 'ok', label: 'Mirar por el largavista' } : null;
  }
  interact(id) {
    if (!id.startsWith('rin:')) return false; const g = this.g, k = id.slice(4), U = g.ui, P = g.world.rincones;
    if (k[0] === 'a') {
      const i = +k[1], q = AG[i], p = P.ag[i]; if (this.a.has(i)) { g.extras.fact(q.n, q.t, 11); return true; } g.capi.work(0.9); g.audio.so.s('piedra');
      g.luego(650, () => { if (this.a.has(i)) return; this.a.add(i); this.sucio = true; g.audio.so.s('encastra', { v: 0.5 }); g.audio.ok(); g.fx.sparks(p.x, p.y + 1, p.z, 22, AG[i].cr); g.fx.puff(p.x, p.y + 0.4, p.z, 10, 0x9a8a7a, 1.2); const n = this.a.size; if (n === 6) this.listo('agatas', 'LAS SEIS ÁGATAS', 'Abriste todas las piedras de la cuchilla'); else U.toast(q.n.toUpperCase(), `Ágatas: ${n} de 6`, 2.4); g.extras.fact(q.n, q.t, 11); }); return true;
    }
    if (k[0] === 'h') { const i = +k[1], s = this.h[i]; if (s === 1) { U.note('Está creciendo. Dale un ratito.', 2.4); return true; } g.capi.work(0.9); if (s === 2) { this.h[i] = 3; this.cos.add(i); g.audio.ok(); g.fx.confetti(HU[0], P.hu[i].y[5] + 1.4, surcoZ(i), 30); const n = this.cos.size; if (n === 4) this.listo('huerta', '¡COSECHA COMPLETA!', 'Los cuatro cajones quedaron llenos'); else U.note(`Un cajón lleno de ${CU[i].n}. ${n === 3 ? 'Falta uno.' : `Faltan ${4 - n}.`}`, 3.4); } else { this.h[i] = 1; this.ht[i] = 0; g.audio.so.s('pala'); U.note('Sembrado. El riego baja solo desde el tanque.', 3.4); } this.sucio = true; return true; }
    if (k === 'pala') { this.m = { i: 0 }; g.audio.click(); U.note('Caminá al lado de la pala, hasta la punta. Los carteles marcan los metros de verdad.', 5); return true; }
    if (BLE[k]) { this.abre(BLE[k]); return true; } return false;
  }
  listo(k, t, s) {
    const g = this.g, nuevo = !this.on.has(k); this.on.add(k); hSave(g, 'rincones', this.on); g.audio.fanfare(); g.fx.confetti(g.capi.pos.x, g.capi.pos.y + 3, g.capi.pos.z, 90); if (g.capi.celebrate) g.capi.celebrate(1.6); if (nuevo && g.stats && g.stats.inc) g.stats.inc(g.stats.d, 'rural'); g.ui.toast(t, s, 3.6);
    if (k === 'huerta') g.extras.fact('El sol trabajó dos veces', 'Movió la bomba que llenó el tanque y alimentó a las plantas. Desde el tanque el agua baja sola: regar no gastó electricidad. Salto es tierra de verduras y frutas, muchas bajo invernáculo.', 14);
    if (k === 'pala') g.extras.fact('Casi 55 metros', 'Así de larga es cada pala de los molinos de Campo Palomas, acá en Salto. Las tres girando dibujan un círculo de 110 metros: más que una cancha de fútbol de 105 metros.', 14);
  }
  // ---------- largavista ----------
  abre(l) {
    const g = this.g, e = $('lente'); if (!e) return; const [x, y, z] = l.v[0][0]; this.l = { l, yaw: Math.atan2(x - l.x, z - l.z) + 0.5, pit: 0, ya: new Set(), foco: 0, t: 0 }; void y; g.extras.open = 'lente'; document.body.classList.add('lente'); e.classList.remove('hidden'); this.pinta(); g.audio.click();
    if (!this.lis) { this.lis = true; let d = null; e.addEventListener('pointerdown', q => { if (q.target.closest('button')) return; d = [q.clientX, q.clientY]; e.setPointerCapture(q.pointerId); }); e.addEventListener('pointermove', q => { if (!d || !this.l) return; const k = 0.42 / innerHeight; this.l.yaw += (q.clientX - d[0]) * k; this.l.pit = clamp(this.l.pit + (q.clientY - d[1]) * k, -0.3, 0.3); d = [q.clientX, q.clientY]; this.l.t = 0; }); for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, () => { d = null; }); $('lenteX').onclick = () => g.extras.close(); }
  }
  pinta() { const L = this.l, n = L.ya.size, N = L.l.v.length; $('lenteT').textContent = L.nom || L.l.name; $('lenteD').textContent = L.txt || 'Deslizá el dedo para mirar alrededor.'; $('lenteL').innerHTML = L.l.v.map((v, i) => `<li class="${L.ya.has(i) ? 'on' : ''}">${L.ya.has(i) ? v[1] : '?'}</li>`).join(''); void n; void N; }
  cierra() { if (!this.l) return; this.l = null; document.body.classList.remove('lente'); const e = $('lente'); if (e) e.classList.add('hidden'); this.g.capi.root.visible = true; }
  camara(cam) {
    const L = this.l, l = L.l, e = _d.set(l.x, l.y + l.ojo, l.z); cam.position.copy(e); cam.lookAt(e.x + Math.sin(L.yaw) * Math.cos(L.pit), e.y + Math.sin(L.pit), e.z + Math.cos(L.yaw) * Math.cos(L.pit)); cam.updateMatrixWorld(); this.g.capi.root.visible = false;
  }
  mira(dt) {
    const L = this.l, l = L.l, g = this.g, k = g.keys || {}; L.t += dt; const kx = (k.ArrowLeft || k.KeyA ? 1 : 0) - (k.ArrowRight || k.KeyD ? 1 : 0), ky = (k.ArrowUp || k.KeyW ? 1 : 0) - (k.ArrowDown || k.KeyS ? 1 : 0); if (kx || ky) { L.yaw += kx * dt * 0.7; L.pit = clamp(L.pit + ky * dt * 0.4, -0.3, 0.3); L.t = 0; }
    let b = -1, bd = 9, cerca = null, cd = 9; l.v.forEach(([p], i) => { const h = Math.hypot(p[0] - l.x, p[2] - l.z), a = Math.atan2(p[0] - l.x, p[2] - l.z) - L.yaw, dy = Math.atan2(Math.sin(a), Math.cos(a)), dp = Math.atan2(p[1] - l.y - l.ojo, h) - L.pit, q = Math.hypot(dy, dp); if (q < bd) { bd = q; b = i; } if (!L.ya.has(i) && Math.abs(dy) < cd) { cd = Math.abs(dy); cerca = dy; } });
    // cuando algo queda cerca del centro, el largavista se acomoda solo y lo nombra
    if (bd < 0.1) { L.foco += dt; if (L.foco > 0.45 && L.en !== b) { L.en = b; const v = l.v[b]; L.nom = v[1]; L.txt = v[2]; if (!L.ya.has(b)) { L.ya.add(b); g.audio.ok(); if (L.ya.size === l.v.length && !this.on.has(l.k)) { this.on.add(l.k); hSave(g, 'rincones', this.on); g.audio.fanfare(); } } this.pinta(); } } else { L.foco = 0; if (L.en != null && bd > 0.16) { L.en = null; L.nom = null; L.txt = L.ya.size === l.v.length ? 'Encontraste los cuatro lugares.' : null; this.pinta(); } }
    const f = $('lenteF'); if (f) { const v = L.t > 2.5 && cerca != null && Math.abs(cerca) > 0.14; f.classList.toggle('hidden', !v); if (v) f.dataset.l = cerca > 0 ? 'izq' : 'der'; }
  }
  // ---------- cada cuadro ----------
  update(dt, st) {
    const g = this.g, P = g.world.rincones; if (!P) return; this.t += dt; const c = g.capi.pos; if (this.l) { if (g.extras.open !== 'lente') this.cierra(); else this.mira(dt); }
    if (Math.hypot(c.x - 200, c.z + 80) < 130) { if (this.sucio) P.ag.forEach((q, i) => { q.ab.visible = this.a.has(i); q.cm.visible = !q.ab.visible; }); if ((this.gt = (this.gt || 0) - dt) <= 0) { this.gt = 0.5; const i = Math.floor(Math.random() * P.ag.length), q = P.ag[i]; if (!this.a.has(i)) g.fx.glow.emit(q.x + (Math.random() - 0.5) * 0.8, q.y + 1 + Math.random() * 0.4, q.z + 0.5, 0, 0.35, 0, 0.9, 0.5, 0.05, AG[i].cr, 0.9, 0, 0); } }
    if (Math.hypot(c.x - HU[0], c.z - HU[1]) < 120) {
      const M = _M; for (let i = 0; i < 4; i++) { const s = this.h[i], q = P.hu[i], ve = s === 1 || s === 2; if (s === 1) { this.ht[i] += dt; if ((q.w = (q.w || 0) + dt) > 0.03 && this.ht[i] < 5) { q.w = 0; const x = HU[0] - 6.5 + Math.random() * 13; g.fx.soft.emit(x, q.y[5] + 0.7, surcoZ(i) - 1, (Math.random() - 0.5) * 0.8, 1.4, 1.5 + Math.random(), 0.7, 0.09, 0.14, 0xcfeeff, 0.85, 7, 0.3); } if (this.ht[i] > 7) { this.h[i] = 2; this.sucio = true; g.audio.so.s('seprende', { v: 0.6 }); g.ui.note(CU[i].n === 'frutillas' ? '¡Las frutillas ya están!' : `¡Los ${CU[i].n} ya están!`, 2.6); } }
        if (!ve) { if (this.sucio) { q.ho.visible = q.fr.visible = false; q.cj.visible = this.cos.has(i); } continue; } if (s === 2 && !this.sucio && q.fijo) continue; q.fijo = s === 2; q.ho.visible = q.fr.visible = true; q.cj.visible = this.cos.has(i); const k = s === 2 ? 1 : clamp(this.ht[i] / 6, 0.02, 1), kf = clamp((k - 0.55) / 0.45, 0, 1), u = CU[i];
        for (let j = 0; j < NP; j++) { const x = surcoX(j), z = surcoZ(i), y = q.y[j]; for (let n = 0; n < 3; n++) { const a = n * 2.1 + j, e = k * (0.8 + (j * 7 % 3) * 0.12); M.makeScale(e, e * 0.75, e); M.setPosition(x + Math.cos(a) * 0.3 * k, y + 0.12 + 0.2 * k, z + Math.sin(a) * 0.3 * k); q.ho.setMatrixAt(j * 3 + n, M); } for (let n = 0; n < 2; n++) { const e = Math.max(0.001, kf * u.r); M.makeScale(e, e * u.sy, e); M.setPosition(x + (n ? 0.32 : -0.26), y + 0.16 + e * 0.6, z + (n ? 0.42 : 0.34)); q.fr.setMatrixAt(j * 2 + n, M); } } q.ho.instanceMatrix.needsUpdate = q.fr.instanceMatrix.needsUpdate = true; }
      this.sucio = false;
    }
    if (this.m && !g.locked) { const t = ((c.x - PA[0]) * PD[0] + (c.z - PA[1]) * PD[1]), l = Math.abs((c.x - PA[0]) * PD[1] - (c.z - PA[1]) * PD[0]), mt = t / MT; if (l > 14 || t < -14) this.m = null; else if (l < 6) { const q = PASOS[this.m.i]; if (q && mt > q[0]) { this.m.i++; g.audio.blip(this.m.i * 2); g.ui.note(q[1], 3); } else if (mt > 53.5) { this.m = null; this.listo('pala', '¡LLEGASTE A LA PUNTA!', 'Casi 55 metros de pala'); } } }
    void st; void damp;
  }
}
const _M = new THREE.Matrix4();
