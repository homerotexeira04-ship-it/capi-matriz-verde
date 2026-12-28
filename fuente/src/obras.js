// El mundo recuerda. Al ganar una pista o un juego de la historia, en su lugar del mapa queda un cartel de obra con la foto de
// cómo lo resolvió esa persona, sus rayos y, si juegan en grupo, el número de quien lo hizo. Y los cinco molinos de «Plantá el
// parque» aparecen de verdad en la loma, en el mismo orden en que se plantaron.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, damp } from './util.js';
import { MG_NAMES } from './guia.js';
import { COLT } from './turnos.js';

const $ = id => document.getElementById(id), KEY = 'capi-obras', FW = 320, FH = 200, LOMA = [74, 22], ORILLA = [-83, -107], MAXO = 26, ALT = 9;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const RAYO = 'M13.5 1 4 14h6.5L9 23l11-14h-7z';

export class Obras {
  constructor(g) { this.g = g; this.d = {}; this.C = []; this.donde = null; this.foto = null; this.mol = null; this.giro = 0; $('obCerrar').onclick = () => g.extras.close(); }
  get va() { const M = this.g.missions; return !M.school && (M.mode === 'corta' || M.mode === 'larga') && !M.free; }
  // nueva partida (vacío) o partida guardada (se vuelven a poner)
  reset(guardada) {
    this.d = {}; for (const c of this.C) { c.k = null; c.G.visible = false; c.it.state = 'hidden'; } this.quitaMolinos(); this.foto = null; this.aviso = false;
    if (guardada) try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && typeof o === 'object') for (const k in o) if (MG_NAMES[k] && o[k] && /^data:image\/jpeg/.test(o[k].i)) { this.d[k] = o[k]; this.arma(k); } } catch (e) { /* sin memoria */ }
  }
  guarda() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch (e) { /* no entra o no se puede: queda para esta partida */ } }
  wipe() { try { localStorage.removeItem(KEY); } catch (e) { /* sin memoria */ } }

  // ---------- la foto: se saca en el mismo cuadro en que se dibuja, un ratito después de ganar ----------
  mira(a, dt) {
    if (!this.va || !a.def || this.foto && this.foto.a === a && this.foto.ok) return; const g = a.juego3 ? a.est === 'gana' : a.est === 'meta'; if (!g) return;
    if (!this.foto || this.foto.a !== a) this.foto = { a, t: 0, ok: false }; if ((this.foto.t += dt) < (a.juego3 ? 0.35 : 0.5)) return;
    const s = this.g.renderer.domElement, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = FW; c.height = FH; let w = s.width, h = w * FH / FW; if (h > s.height) { h = s.height; w = h * FW / FH; } x.imageSmoothingQuality = 'high'; x.drawImage(s, (s.width - w) / 2, (s.height - h) * 0.5, w, h, 0, 0, FW, FH); this.foto.ok = true; this.foto.i = c.toDataURL('image/jpeg', 0.78);
  }
  // terminó una actividad ganada; id: la consola donde se jugó
  gano(tipo, id, a) {
    if (!this.va || !this.foto || this.foto.a !== a || !this.foto.i) return; const T = this.g.turnos, it = this.g.world.inter[id]; if (!it) return;
    const r = a.juego3 ? (a.res || []).filter(q => q[2]).length : (a.rayos || []).reduce((n, q) => n + (q ? 1 : 0), 0); this.d[tipo] = { i: this.foto.i, r, n: T.on ? (T.todos ? 0 : T.i + 1) : -1, id }; this.foto = null;
    if (tipo === 'juego:parque' && a.M) this.d[tipo].m = a.M.filter(q => q.s).map(q => [Math.round(q.s.x * 10) / 10, Math.round(q.s.z * 10) / 10]);
    this.arma(tipo, true); this.guarda(); if (!this.aviso) { this.aviso = true; const run = this.g.runId; setTimeout(() => { if (this.g.runId === run && !this.g.locked) this.g.ui.note('Tu obra quedó en el mapa: mirá el cartel con la foto.', 5); }, 6500); }
  }

  // ---------- carteles ----------
  lugar(it) {
    const w = this.g.world; if (/^(gate|turb):/.test(it.id)) it = { x: ORILLA[0], z: ORILLA[1], y: w.groundAt(...ORILLA) };   // la represa es angosta: los carteles van en la orilla, donde llega el camino
    const N = this.g.capi.nav, ok = (x, z, r) => { for (const a of [0, 1.6, 3.1, 4.7]) if (!N.ok[N.idx(x + Math.cos(a) * r, z + Math.sin(a) * r)]) return false; return !w.nearRoad(x, z, 3) && !w.boxes.some(b => x > b.x0 - 1.3 && x < b.x1 + 1.3 && z > b.z0 - 1.3 && z < b.z1 + 1.3) && !w.interList.some(q => q !== it && q.state !== 'hidden' && Math.hypot(q.x - x, q.z - z) < 3.4) && Math.abs(w.groundAt(x, z) - it.y) < 2.2 && !N.water[N.idx(x, z)] && !N.deck[N.idx(x, z)]; };
    for (const R of [...(it.id ? [] : [0, 2.4]), 4.6, 5.2, 5.8, 7.2, 9, 11, 13].filter(r => it.id !== 'wind:tx' || r > 8)) for (let k = 0; k < 14; k++) { const a = -Math.PI / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.449, x = it.x + Math.cos(a) * R, z = it.z + Math.sin(a) * R; if (N.ok[N.idx(x, z)] && ok(x, z, 1.7)) return [x, z]; } return null;
  }
  cartel(j) {
    const w = this.g.world, G = new THREE.Group(), cv = document.createElement('canvas'); cv.width = 512; cv.height = 400; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const ma = this.mad || (this.mad = new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 0.9 })), cj = (a, b, c, x, y, z) => new THREE.BoxGeometry(a, b, c).translate(x, y, z), ge = this.geo || (this.geo = mergeGeometries([cj(0.16, 3.1, 0.16, -1.12, 1.55, 0), cj(0.16, 3.1, 0.16, 1.12, 1.55, 0), cj(2.72, 2.16, 0.1, 0, 2.1, 0.02), cj(2.95, 0.14, 0.34, 0, 3.24, 0.04)]));
    const P = new THREE.Mesh(ge, ma); P.castShadow = P.receiveShadow = true; const F = new THREE.Mesh(this.pl || (this.pl = new THREE.PlaneGeometry(2.56, 2)), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.75, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.22 })); F.position.set(0, 2.1, 0.08); G.add(P, F); G.rotation.y = 0.35; G.visible = false; G.traverse(o => { o.userData.noPaint = true; }); w.scene.add(G);
    const it = w.addInter('obra:' + j, 0, 0, { console: false, y: 0, h: 4.4, r: 3 }); it.state = 'hidden'; const c = { G, cv, tx, it, k: null, cir: { x: 0, z: -9999, r: 0.01 } }; w.circles.push(c.cir); this.C.push(c); return c;
  }
  arma(k, nace) {
    const o = this.d[k], it = this.g.world.inter[o.id]; if (!it) return; let c = this.C.find(q => q.k === k); if (!c) { if (this.C.filter(q => q.k).length >= MAXO) return; const p = this.lugar(it); if (!p) return; c = this.C.find(q => !q.k) || this.cartel(this.C.length); c.k = k; const y = this.g.world.groundAt(p[0], p[1]); c.G.position.set(p[0], y - 0.1, p[1]); Object.assign(c.it, { x: p[0], z: p[1], y, baseY: y + 4.4, seen: false }); c.it.group.position.set(p[0], y + 4.4, p[1]); Object.assign(c.cir, { x: p[0], z: p[1], r: 0.9 }); }
    c.it.state = 'ok'; c.G.visible = true; c.e = nace ? 0 : 1; this.pinta(c, k, o); if (k === 'juego:parque' && o.m) this.molinos(o.m, nace);
  }
  pinta(c, k, o) {
    const x = c.cv.getContext('2d'), im = new Image(), rot = () => { x.fillStyle = '#fff7e6'; x.fillRect(0, 0, 512, 400); x.fillStyle = '#2c4373'; x.fillRect(14, 14, 484, 296); if (im.width) x.drawImage(im, 18, 18, 476, 288); x.fillStyle = '#0f2140'; x.textBaseline = 'middle'; x.textAlign = 'left'; const d = o.n > 0; let f = 40; do { x.font = `900 ${f}px Nunito, sans-serif`; f -= 2; } while (x.measureText(MG_NAMES[k]).width > (d ? 250 : 320) && f > 18); x.fillText(MG_NAMES[k], 20, 354);
      for (let i = 0; i < 3; i++) { x.save(); x.translate((d ? 288 : 356) + i * 46, 328); x.scale(2.15, 2.15); x.fillStyle = i < o.r ? '#ffb400' : '#d8d0bd'; x.fill(new Path2D(RAYO)); x.restore(); } if (d) { x.fillStyle = COLT[o.n - 1]; x.beginPath(); x.arc(464, 354, 32, 0, 7); x.fill(); x.lineWidth = 5; x.strokeStyle = '#0f2140'; x.stroke(); x.fillStyle = '#0f2140'; x.font = '900 38px Nunito, sans-serif'; x.textAlign = 'center'; x.fillText(o.n, 464, 357); } c.tx.needsUpdate = true; };
    im.onload = rot; im.src = o.i; rot();
  }

  // ---------- los molinos de «Plantá el parque», en la loma ----------
  molinos(L, nace) {
    this.quitaMolinos(); const w = this.g.world, b = (g, x, y, z) => g.translate(x, y, z), S = w.scene;
    if (!this.gT) { this.gT = mergeGeometries([b(new THREE.CylinderGeometry(0.16, 0.34, ALT, 12), 0, ALT / 2, 0), b(new THREE.CylinderGeometry(0.8, 0.9, 0.3, 14), 0, 0.12, 0), b(new THREE.BoxGeometry(0.62, 0.6, 1.4), 0, ALT + 0.1, -0.1)].map(g => g.toNonIndexed())); const pa = [b(new THREE.ConeGeometry(0.27, 0.6, 10).rotateX(Math.PI / 2), 0, 0, 0.2).toNonIndexed()]; for (let k = 0; k < 3; k++) { const g = new THREE.CylinderGeometry(0.05, 0.22, 4.1, 6).toNonIndexed(); g.scale(1, 1, 0.32); g.translate(0, 2.2, 0); g.rotateZ(k * Math.PI * 2 / 3); pa.push(g); } this.gR = mergeGeometries(pa); this.mB = new THREE.MeshStandardMaterial({ color: 0xf7f7f2, roughness: 0.55 }); }
    const T = new THREE.InstancedMesh(this.gT, this.mB, L.length), R = new THREE.InstancedMesh(this.gR, this.mB, L.length); T.castShadow = R.castShadow = T.receiveShadow = true; T.frustumCulled = R.frustumCulled = true; T.userData.noPaint = R.userData.noPaint = true;
    const P = L.map(([x, z], i) => { const X = LOMA[0] + x, Z = LOMA[1] + z; const c = { x: X, z: Z, r: 0.7 }; w.circles.push(c); return { x: X, z: Z, y: w.groundAt(X, Z), c, a: i * 1.3 }; }); S.add(T, R); this.mol = { T, R, P, k: nace ? 0 : 1 }; this.ponMolinos(0); for (const m of [T, R]) { m.computeBoundingSphere(); m.boundingSphere.radius += 6; }
  }
  ponMolinos(dt) {
    const M = this.mol, G = this.g.grid; M.k = Math.min(1, M.k + dt * 0.5); this.giro += dt * clamp(G.wind, 0.15, 1.2) * 2.4;
    M.P.forEach((p, i) => { const s = clamp(M.k * 1.8 - i * 0.18, 0.001, 1), e = 1 + Math.sin(s * Math.PI) * 0.12; _q.setFromEuler(_e.set(0, -0.6, 0)); M.T.setMatrixAt(i, _m.compose(_p.set(p.x, p.y - 0.1, p.z), _q, _s.set(s, s * e, s))); _p.set(0, 0, 0.75).applyQuaternion(_q); _p.x += p.x; _p.z += p.z; _p.y = p.y + (ALT + 0.1) * s * e; _q.setFromEuler(_e.set(0, -0.6, -(this.giro + p.a), 'YXZ')); M.R.setMatrixAt(i, _m.compose(_p, _q, _s.setScalar(s))); });
    M.R.instanceMatrix.needsUpdate = true; if (M.k < 1 || !dt) M.T.instanceMatrix.needsUpdate = true;
  }
  quitaMolinos() { const M = this.mol; if (!M) return; const w = this.g.world; for (const m of [M.T, M.R]) { w.scene.remove(m); m.dispose(); } w.circles = w.circles.filter(c => !M.P.some(p => p.c === c)); this.mol = null; }

  // ---------- como los demás módulos con cosas para tocar ----------
  update(dt) { for (const c of this.C) if (c.k && c.e < 1) { c.e = Math.min(1, c.e + dt * 2.2); const s = c.e; c.G.scale.set(1, damp(0, 1, 9, s) * (1 + Math.sin(s * Math.PI) * 0.16), 1); } if (this.mol) this.ponMolinos(dt); }
  describe(id) { if (!id.startsWith('obra:')) return null; const c = this.C[+id.slice(5)]; return c && c.k ? { state: 'ok', label: 'Ver la foto de la obra' } : { state: 'hidden' }; }
  interact(id) {
    if (!id.startsWith('obra:')) return false; const c = this.C[+id.slice(5)], o = c && this.d[c.k]; if (!o) return true;
    $('obFoto').src = o.i; $('obFoto').alt = 'Foto de ' + MG_NAMES[c.k]; $('obT').textContent = MG_NAMES[c.k]; $('obS').textContent = `${o.r} ${o.r === 1 ? 'rayo' : 'rayos'} de 3${o.n > 0 ? ` · lo hizo el número ${o.n}` : o.n === 0 ? ' · lo hicieron entre todos' : ''}`; this.g.extras.open = 'obra'; $('obra').classList.remove('hidden'); this.g.audio.click(); return true;
  }
}
