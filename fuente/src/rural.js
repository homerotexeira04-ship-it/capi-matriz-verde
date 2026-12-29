// Energía en el campo: cinco lugares lejos de la ciudad donde la energía también es renovable. En cada uno hay algo para
// poner en marcha, y después queda andando. No hay personajes: se lee en pantalla.
// Datos verificados: programa de bombas solares para productores familiares (MIEM, emergencia agropecuaria de 2022);
// biogás de tambo que genera electricidad y vuelca lo que sobra a la red (proyecto Rincón de Albano, Biovalor, 2019);
// el viento se mide un año o más antes de hacer un parque (Wind Energy Science, 2026); kits solares de UTE para casas
// lejos de la red (Presidencia: inauguró el número 800).
import * as THREE from 'three';
import { Batch } from './world.js';
import { damp } from './util.js';
import { hLoad, hSave } from './arqueo.js';

const PI = Math.PI, HIERRO = 0x8c98a6, HIERROC = 0xc3ccd6, CREMA = 0xfff1d6, AZUL = 0x24539c, MADERA = 0x9a6b3f, AGUA = 0x3f9fe0;
export const RURAL = [
  { k: 'molino', x: 100, z: -196, name: 'Molino de agua', short: 'Molino de agua', d: 'Un molino de muchas palas que saca agua del pozo para los animales.', label: 'Soltar el freno del molino de agua', hecho: 'El molino saca agua del pozo',
    t: 'Este molino no hace electricidad: el viento mueve una bomba que sube el agua del pozo. Así se le dio de beber al ganado en el campo mucho antes de que llegara la luz.' },
  { k: 'mastil', x: 143, z: 9, name: 'Torre de medir el viento', short: 'Medir el viento', d: 'Una torre finita con medidores a tres alturas: sirve para saber si conviene hacer un parque eólico.', label: 'Leer los medidores de viento', hecho: 'La torre sigue midiendo el viento',
    t: 'Antes de levantar un parque eólico se mide el viento en el lugar, en general durante un año o más. Así se sabe cuánta energía va a dar y a qué altura conviene poner los molinos.' },
  { k: 'bomba', x: 240, z: 62, name: 'Bomba solar', short: 'Bomba solar', d: 'Unos paneles que mueven una bomba de agua, lejos de los cables.', label: 'Poner en marcha la bomba solar', hecho: 'La bomba solar llena el tanque',
    t: 'Los paneles mueven la bomba sin cables ni combustible. El tanque hace de «batería»: se llena con sol y da agua de noche. Con la sequía de 2022, el Ministerio de Industria ayudó a productores familiares a poner bombas así.' },
  { k: 'biogas', x: 93, z: 208, name: 'Biodigestor del tambo', short: 'Biodigestor', d: 'Una bolsa cerrada donde la bosta de las vacas se transforma en gas.', label: 'Mirar el biodigestor', hecho: 'El biodigestor da gas para el motor',
    t: 'Adentro no hay aire: unas bacterias comen la bosta y largan un gas que se puede quemar, el biogás. En Uruguay hay tambos que lo usan para hacer electricidad, y lo que sobra va a la red.' },
  { k: 'rancho', x: 262, z: 211, name: 'Casa con kit solar', short: 'Kit solar', d: 'Una casa muy lejos de los cables, con su panel y su batería.', label: 'Pasar la noche en la casa del kit solar', hecho: 'La casa tiene luz con el sol que guardó',
    t: 'Llevar cables hasta una casa tan alejada cuesta muchísimo. Por eso UTE instala kits con panel y batería: ya van unos 800 en todo el país. Con poca energía guardada, se aprende rápido qué gasta más.' }
];
const BK = {}; RURAL.forEach(r => { BK[r.k] = r; });
const PILAS = [[-7.5, 5], [-9.5, -3], [-3, 8.5]];   // bosta para juntar, alrededor del biodigestor

export function buildRural(w) {
  const G = (x, z) => w.groundAt(x, z), P = w.rural = {}; w.noTrees = (w.noTrees || []).concat(RURAL.map(r => [r.x - 11, r.x + 11, r.z - 10, r.z + 11]));
  const lote = f => { const b = new Batch(); f(b); const m = b.mesh(w.mats.solid); m.castShadow = m.receiveShadow = true; w.scene.add(m); return m; };
  const agua = new THREE.MeshStandardMaterial({ color: AGUA, roughness: 0.18 }), disco = (x, y, z, r, sx = 1) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28).rotateX(-PI / 2), agua); m.position.set(x, y, z); m.scale.x = sx; m.receiveShadow = true; w.scene.add(m); return m; };
  const tanque = (b, x, y, z, r, h) => { b.cyl(x, y, z, r, r, h, 0xb8bfc6, 22); b.cyl(x, y + h, z, r + 0.12, r + 0.12, 0.14, 0x8f979f, 22); };
  const bebedero = (b, x, y, z) => { b.boxB(x, y, z, 4.4, 0.6, 1.3, 0xb8bfc6); b.boxB(x, y + 0.52, z, 4.0, 0.1, 0.95, 0x5b646d); };
  const panel = (b, x, y, z, s = 1) => { b.boxB(x, y, z, 0.16, 1.2 * s, 0.16, HIERRO); b.box(x, y + 1.35 * s, z, 2.3 * s, 0.1, 1.5 * s, HIERROC, 0, -0.5); b.box(x, y + 1.42 * s, z - 0.03, 2.14 * s, 0.08, 1.36 * s, AZUL, 0, -0.5); b.box(x, y + 1.475 * s, z - 0.055, 0.05, 0.02, 1.34 * s, 0x9cc4ff, 0, -0.5); };
  { // ---- molino de agua ----
    const { x, z } = BK.molino, y = G(x, z), H = 6.9; lote(b => {
      for (const a of [-1, 1]) for (const c of [-1, 1]) b.cyl(x + a * 0.72, y - 0.2, z + c * 0.72, 0.09, 0.12, H + 0.3, HIERRO, 6, 0, 0, 0).list.at(-1);
      for (let i = 1; i < 5; i++) for (const s of [-1, 1]) { b.box(x, y + i * 1.65, z + s * 0.72, 1.5, 0.09, 0.09, HIERROC); b.box(x + s * 0.72, y + i * 1.65, z, 0.09, 0.09, 1.5, HIERROC); b.box(x, y + i * 1.65 - 0.8, z + s * 0.72, 0.07, 0.07, 2.2, HIERROC, PI / 2, 0.82 * s); }
      b.boxB(x, y + H - 0.1, z, 1.9, 0.16, 1.9, MADERA); b.cyl(x, y, z, 0.07, 0.07, H, 0x5b646d, 6); b.boxB(x, y, z, 1.1, 0.5, 1.1, 0xb8bfc6);
      tanque(b, x + 5.2, y - 0.1, z + 1.2, 2.5, 1.5); b.box(x + 1.9, y + 0.9, z + 0.4, 3.4, 0.14, 0.14, HIERRO, -0.25); bebedero(b, x + 4.4, y, z + 6.2); });
    const r = new Batch(); for (let i = 0; i < 16; i++) { const a = i * PI / 8; r.box(Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0, 1.35, 0.42, 0.05, i % 2 ? 0xf2f5f8 : 0xdfe6ec, 0, 0.35, a); } r.add(new THREE.TorusGeometry(1.45, 0.05, 6, 28), HIERRO, 0, 0, 0); r.cyl(0, 0, 0, 0.24, 0.24, 0.4, 0xd62828, 12, PI / 2); const rm = r.mesh(w.mats.solid); rm.castShadow = true;
    const t = new Batch(); t.box(0, 0, -0.9, 0.14, 0.14, 2.6, HIERRO); t.box(0, 0.05, -2.5, 0.06, 1.05, 1.5, 0xd62828); t.box(0.04, 0.05, -2.5, 0.05, 0.3, 1.1, CREMA); const tm = t.mesh(w.mats.solid); tm.castShadow = true; const cab = new THREE.Group(); cab.position.set(x, y + H + 0.75, z); rm.position.z = 0.75; cab.add(rm, tm); w.scene.add(cab);
    P.molino = { cab, rot: rm, v: 0, a: disco(x + 5.2, y + 1.2, z + 1.2, 2.3), y0: y + 1.2, y1: y + 1.7, bomba: [x + 3.4, y + 2.1, z + 0.8] }; w.addCircle(x, z, 1.3); w.addCircle(x + 5.2, z + 1.2, 2.7); w.addCircle(x + 3.4, z + 6.2, 1); w.addCircle(x + 5.4, z + 6.2, 1); w.addInter('rur:molino', x - 1.6, z + 2.0, { console: false, y, h: 2.6, r: 3 });
  }
  { // ---- torre de medición ----
    const { x, z } = BK.mastil, y = G(x, z), H = 23; P.mastil = { vasos: [] }; lote(b => {
      for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; b.cyl(x + Math.cos(a) * 0.34, y, z + Math.sin(a) * 0.34, 0.05, 0.06, H, i ? 0xf2f5f8 : 0xf2f5f8, 5); }
      for (let i = 0; i < 15; i++) b.box(x, y + 0.8 + i * 1.5, z, 0.72, 0.1, 0.72, i % 4 < 2 ? 0xe0533a : 0xf2f5f8, i * 0.5);
      for (const [h, q] of [[H * 0.52, 8], [H * 0.94, 9.6]]) for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3 + 0.5, L = Math.hypot(h, q), tx = Math.cos(a) * q, tz = Math.sin(a) * q, g = G(x + tx, z + tz) - y; const c = new THREE.CylinderGeometry(0.025, 0.025, 1, 4); const m = new THREE.Matrix4(), A = new THREE.Vector3(x, y + h, z), B = new THREE.Vector3(x + tx, y + g, z + tz); void L; m.compose(A.clone().lerp(B, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), A.clone().sub(B).normalize()), new THREE.Vector3(1, A.distanceTo(B), 1)); c.applyMatrix4(m); b.add(c, 0x5b646d, 0, 0, 0); b.boxB(x + tx, y + g - 0.1, z + tz, 0.6, 0.4, 0.6, 0xb8bfc6); }
      [[6, 0], [14, 1], [H - 0.4, 2]].forEach(([h]) => b.box(x + 0.85, y + h, z, 1.7, 0.08, 0.08, HIERRO)); b.boxB(x - 1.3, y, z + 1.2, 0.9, 1.3, 0.5, 0xf2f5f8); b.box(x - 1.3, y + 0.95, z + 1.46, 0.6, 0.36, 0.03, 0x173a30); b.box(x - 1.3, y + 1.5, z + 1.2, 1.1, 0.06, 0.8, AZUL, 0, -0.45); });
    [6, 14, H - 0.4].forEach((h, i) => { const v = new Batch(); for (let j = 0; j < 3; j++) { const a = j * PI * 2 / 3; v.box(Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24, 0.48, 0.05, 0.05, HIERRO, -a); v.sph(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5, 0.17, 0xffc420); } const m = v.mesh(w.mats.solid); m.position.set(x + 1.7, y + h + 0.3, z); w.scene.add(m); P.mastil.vasos.push({ m, v: [4, 6.2, 7.8][i] }); });
    w.addCircle(x, z, 0.8); w.addCircle(x - 1.3, z + 1.2, 0.7); w.addInter('rur:mastil', x - 1.3, z + 2.4, { console: false, y, h: 2.8, r: 3 });
  }
  { // ---- bomba solar ----
    const { x, z } = BK.bomba, y = G(x, z); lote(b => { for (let i = 0; i < 4; i++) panel(b, x - 5 + i * 2.6, G(x - 5 + i * 2.6, z - 1) - 0.05, z - 1, 1.1); b.boxB(x + 5.4, y, z - 0.4, 1.0, 1.1, 0.8, 0x2f8f4e); b.box(x + 5.4, y + 0.8, z + 0.02, 0.6, 0.3, 0.04, 0xffc420); b.cyl(x + 6.4, y - 0.1, z - 0.4, 0.28, 0.28, 0.7, HIERRO, 10);
      for (const a of [-1, 1]) for (const c of [-1, 1]) b.boxB(x + 2.6 + a * 1.1, y - 0.2, z + 5.4 + c * 1.1, 0.24, 3.0, 0.24, MADERA); b.boxB(x + 2.6, y + 2.75, z + 5.4, 2.9, 0.18, 2.9, MADERA); tanque(b, x + 2.6, y + 2.9, z + 5.4, 1.35, 1.7); b.boxB(x + 5.4, y, z + 2.4, 0.13, 0.13, 5.2, HIERRO); b.boxB(x + 4.2, y, z + 5.4, 2.5, 0.13, 0.13, HIERRO); bebedero(b, x - 2.6, y, z + 6); });
    P.bomba = { a: disco(x - 2.6, y + 0.4, z + 6, 0.46, 4.2), y0: y + 0.36, y1: y + 0.66, chorro: [x - 0.9, y + 1.1, z + 6], n: 0 }; for (let i = 0; i < 4; i++) w.addCircle(x - 5 + i * 2.6, z - 1, 1.1); w.addCircle(x + 5.6, z - 0.4, 1); w.addCircle(x + 2.6, z + 5.4, 1.8); w.addCircle(x - 3.6, z + 6, 1); w.addCircle(x - 1.6, z + 6, 1); w.addInter('rur:bomba', x + 5.4, z + 1.4, { console: false, y, h: 2.4, r: 2.8 });
  }
  { // ---- biodigestor ----
    const { x, z } = BK.biogas, y = G(x, z); lote(b => { b.boxB(x, y - 0.3, z - 2, 8.6, 0.75, 5.6, 0xb8bfc6); b.boxB(x, y + 0.36, z - 2, 7.8, 0.12, 4.8, 0x3a4149); b.cyl(x - 5.6, y - 0.2, z + 0.6, 1.0, 1.0, 1.15, 0xb8bfc6, 18); b.cyl(x - 5.6, y + 0.85, z + 0.6, 0.86, 0.86, 0.14, 0x5a4330, 18); b.box(x - 4.7, y + 0.35, z - 0.6, 0.3, 0.3, 2.4, HIERRO, -0.7);
      b.boxB(x + 6.8, y, z - 2, 2.4, 1.9, 2.0, 0x2f8f4e); b.boxB(x + 6.8, y + 1.9, z - 2, 2.7, 0.16, 2.3, HIERROC); b.box(x + 6.8, y + 1.1, z - 0.97, 1.5, 0.9, 0.05, 0x1d5a33); b.cyl(x + 7.6, y + 2.0, z - 2.6, 0.13, 0.13, 1.4, HIERRO, 8); b.boxB(x + 4.6, y + 1.55, z - 2, 2.4, 0.16, 0.16, 0xffc420); b.boxB(x + 3.4, y + 0.4, z - 2, 0.16, 1.3, 0.16, 0xffc420); });
    const bo = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, PI * 2, 0, PI / 2), new THREE.MeshStandardMaterial({ color: 0x3f8f5a, roughness: 0.55 })); bo.position.set(x, y + 0.45, z - 2); bo.scale.set(3.6, 0.35, 2.15); bo.castShadow = bo.receiveShadow = true; w.scene.add(bo);
    const pil = PILAS.map(([a, c], i) => { const b = new Batch(), px = x + a, pz = z + c, py = G(px, pz); b.sph(px, py + 0.12, pz, 0.62, 0x5a4330, 0.45, 1); b.sph(px + 0.3, py + 0.3, pz - 0.12, 0.4, 0x6b5138, 0.5, 1); b.sph(px - 0.24, py + 0.26, pz + 0.2, 0.36, 0x4d3828, 0.5, 1); const m = b.mesh(w.mats.solid); m.castShadow = true; m.visible = false; w.scene.add(m); w.addInter('rurb:' + i, px, pz, { console: false, y: py, h: 1.9, r: 2.2 }); return m; });
    P.biogas = { bo, pil, sale: [x + 7.6, y + 3.5, z - 2.6] }; for (const a of [-3, -1, 1, 3]) w.addCircle(x + a, z - 2, 2.7); w.addCircle(x - 5.6, z + 0.6, 1.2); w.addCircle(x + 6.8, z - 2, 1.6); w.addInter('rur:biogas', x - 5.6, z + 2.2, { console: false, y, h: 2.6, r: 2.8 });
  }
  { // ---- casa con kit solar ----
    const { x, z } = BK.rancho, y = G(x, z); lote(b => { b.boxB(x, y - 0.4, z - 2, 7.2, 3.1, 4.6, 0xfbf3e2); b.boxB(x, y - 0.42, z - 2, 7.5, 0.7, 4.9, 0xb56a45); for (const s of [-1, 1]) b.box(x, y + 3.35, z - 2 + s * 1.35, 8.2, 0.3, 3.5, 0xb98f4e, 0, s * 0.52); b.box(x, y + 4.16, z - 2, 8.3, 0.26, 0.5, 0x9a7437); for (const s of [-1, 1]) b.box(x + s * 3.5, y + 3.0, z - 2, 0.2, 1.4, 2.6, 0xfbf3e2);
      b.boxB(x, y, z + 0.34, 1.15, 2.0, 0.12, 0x2f6f9a); b.boxB(x + 2.9, y + 3.2, z - 2.9, 0.7, 2.2, 0.7, 0xb56a45); for (let i = 0; i < 2; i++) panel(b, x - 5.6, G(x - 5.6, z - 3.4 + i * 2.2) - 0.1, z - 3.4 + i * 2.2, 1); b.boxB(x - 4.0, y, z - 1.2, 0.6, 1.0, 0.9, 0xe3e8ee); b.box(x - 4.32, y + 0.7, z - 1.2, 0.03, 0.3, 0.5, 0x57e389); b.boxB(x + 2.4, y - 0.05, z + 1.6, 2.2, 0.5, 0.6, MADERA); });
    const ven = new THREE.MeshStandardMaterial({ color: 0x5c7488, emissive: 0xffc860, emissiveIntensity: 0, roughness: 0.3 }), vs = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.0, 0.08), ven); m.position.set(x + s * 2.2, y + 1.55, z + 0.34); w.scene.add(m); return m; }); void vs;
    P.rancho = { ven, humo: [x + 2.9, y + 5.5, z - 2.9] }; for (const a of [-2.4, 0, 2.4]) for (const c of [-3, -1]) w.addCircle(x + a, z + c, 1.9); w.addCircle(x - 5.6, z - 2.3, 1.7); w.addInter('rur:rancho', x, z + 1.7, { console: false, y, h: 3.2, r: 2.8 });
  }
}

export class Rural {
  constructor(g) { this.g = g; this.on = new Set((hLoad().rural || []).filter(k => BK[k])); if (g.kioskCfg) this.on.clear(); this.junta = null; this.t = 0; }
  reset() { this.junta = null; if (this.g.kioskCfg) this.on.clear(); }
  wipe() { this.on.clear(); this.junta = null; }
  describe(id) {
    if (id.startsWith('rurb:')) { const i = +id.slice(5); return this.junta && !this.junta[i] ? { state: 'need', label: 'Juntar la bosta' } : { state: 'hidden' }; }
    if (!id.startsWith('rur:')) return null; const k = id.slice(4), r = BK[k]; if (k === 'biogas' && this.junta) { const n = this.junta.filter(Boolean).length; return { state: n === 3 ? 'need' : 'ok', label: n === 3 ? 'Cargar el biodigestor' : n === 2 ? 'Falta un montón de bosta' : `Faltan ${3 - n} montones de bosta` }; }
    return { state: 'ok', label: this.on.has(k) ? r.hecho : r.label };
  }
  interact(id) {
    const g = this.g;
    if (id.startsWith('rurb:')) { const i = +id.slice(5); if (!this.junta || this.junta[i]) return true; this.junta[i] = true; g.capi.work(0.9); g.audio.ok(); const n = this.junta.filter(Boolean).length; g.ui.note(n < 3 ? `Juntaste ${n} de 3.` : '¡Listo! Llevala a la boca del biodigestor.', 3.5); return true; }
    if (!id.startsWith('rur:')) return false; const k = id.slice(4), r = BK[k]; if (this.on.has(k)) { g.extras.fact(r.name, r.t, 11); return true; }
    if (k === 'molino') g.minigame('crank', { title: 'El freno del molino de agua' }, () => this.listo(k));
    else if (k === 'bomba') g.minigame('helio', { title: 'Los paneles de la bomba' }, () => this.listo(k));
    else if (k === 'rancho') g.minigame('polonio', { title: 'Una noche con el kit solar' }, () => this.listo(k));
    else if (k === 'biogas') { if (!this.junta) { this.junta = [false, false, false]; g.audio.click(); g.ui.note('El biodigestor está vacío. Juntá tres montones de bosta de alrededor y traelos.', 6); } else if (this.junta.every(Boolean)) { g.capi.work(1.2); this.junta = null; this.listo(k); } else g.ui.note(this.junta.filter(Boolean).length === 2 ? 'Falta un montón de bosta: está marcado cerca.' : `Faltan ${3 - this.junta.filter(Boolean).length} montones de bosta: están marcados cerca.`, 4); }
    else this.medir();
    return true;
  }
  // las lecturas de la torre son un ejemplo inventado; que arriba sople más es lo verdadero
  medir() {
    const g = this.g; g.extras.choose('Torre de medir el viento', 'Los medidores marcan: a 10 metros, 4 m/s. A 40 metros, 6 m/s. A 80 metros, 8 m/s. ¿A qué altura pondrías los molinos?', [['A 80 metros', ''], ['A 40 metros', ''], ['A 10 metros', ''], ['Ahora no', '']], i => { if (i === 3) return; if (i === 0) this.listo('mastil'); else { g.audio.tone(220, 0.18, 'triangle', 0.05); g.ui.note(i === 1 ? 'Ahí sopla bien, pero más arriba hay todavía más viento. Mirá de nuevo los medidores.' : 'Cerca del piso los árboles y las casas frenan el viento. Mirá de nuevo los medidores.', 6); } });
  }
  listo(k) {
    const g = this.g, r = BK[k]; if (this.on.has(k)) return; this.on.add(k); hSave(g, 'rural', this.on); const n = this.on.size; if (g.stats && g.stats.inc) g.stats.inc(g.stats.d, 'rural'); g.audio.ok(); g.audio.fanfare(); g.fx.confetti(g.capi.pos.x, g.capi.pos.y + 3, g.capi.pos.z, 90); if (g.capi.celebrate) g.capi.celebrate(1.6);
    g.ui.toast(n === 5 ? '¡TODO EL CAMPO CON ENERGÍA!' : 'ENERGÍA EN EL CAMPO', n === 5 ? 'Pusiste en marcha los cinco lugares' : `${r.name} · ${n} de 5`, 3.6); const c = g.capi.pos, q = RURAL.filter(o => !this.on.has(o.k)).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0];
    g.extras.fact(r.name, r.t + (q ? ` · El más cercano que falta: «${q.name}». Está en el mapa.` : ''), 14);
  }
  update(dt, st) {
    const P = this.g.world.rural; if (!P) return; const t = this.t += dt, c = this.g.capi.pos, cerca = k => Math.hypot(BK[k].x - c.x, BK[k].z - c.z) < 120, V = 0.4 + (this.g.grid.wind || 0.6);
    if (cerca('molino')) { const m = P.molino, on = this.on.has('molino'); m.v = damp(m.v, on ? 2.2 * V : 0, 1.2, dt); m.rot.rotation.z -= m.v * dt; m.cab.rotation.y = 0.5 + Math.sin(t * 0.17) * 0.25; m.a.position.y = damp(m.a.position.y, on ? m.y1 : m.y0, 0.35, dt); if (on && (m.g = (m.g || 0) + dt) > 0.09) { m.g = 0; const [x, y, z] = m.bomba; this.g.fx.soft.emit(x, y, z, 1.6, 0.3, 0.4, 0.5, 0.14, 0.22, 0xbfe6ff, 0.8, 9, 0.4); } }
    if (cerca('mastil')) for (const q of P.mastil.vasos) q.m.rotation.y += q.v * V * dt;
    if (cerca('bomba')) { const m = P.bomba, on = this.on.has('bomba') && !(st && st.night > 0.6); m.a.position.y = damp(m.a.position.y, this.on.has('bomba') ? m.y1 : m.y0, 0.5, dt); if (on && (m.n += dt) > 0.07) { m.n = 0; const [x, y, z] = m.chorro; this.g.fx.soft.emit(x, y, z, -1.7, 0.6, 0, 0.45, 0.13, 0.2, 0xbfe6ff, 0.85, 9, 0.3); } }
    if (cerca('biogas')) { const m = P.biogas, on = this.on.has('biogas'), J = this.junta; m.bo.scale.y = damp(m.bo.scale.y, on ? 2.0 + Math.sin(t * 1.3) * 0.05 : 0.35, 0.9, dt); m.pil.forEach((q, i) => { q.visible = !!J && !J[i]; }); if (on && (m.g = (m.g || 0) + dt) > 0.35) { m.g = 0; const [x, y, z] = m.sale; this.g.fx.soft.emit(x, y, z, 0.2, 0.9, 0.1, 1.6, 0.18, 0.6, 0xe8eef2, 0.32, -0.2, 0.6); } } else P.biogas.pil.forEach(q => { q.visible = false; });
    if (cerca('rancho')) { const m = P.rancho, nt = st && st.night != null ? st.night : 0; m.ven.emissiveIntensity = damp(m.ven.emissiveIntensity, this.on.has('rancho') ? 0.25 + nt * 1.5 : 0, 2, dt); if ((m.g = (m.g || 0) + dt) > 0.5) { m.g = 0; const [x, y, z] = m.humo; this.g.fx.soft.emit(x, y, z, 0.3, 0.8, 0.1, 2.2, 0.22, 0.8, 0xd8dde2, 0.35, -0.15, 0.5); } }
  }
}
