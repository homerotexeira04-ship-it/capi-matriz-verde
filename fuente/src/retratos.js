// Retratos con los modelos del juego: cada personaje se fotografía una vez en un estudio aparte (cuatro bocas y dos parpadeos)
// y después el retrato se anima dibujando esas fotos, sin trabajo para la placa de video mientras se juega.
import * as THREE from 'three';
import { QUIEN, uGente, artigasGeo, mBronce } from './figuras.js';
import { capas } from './pelaje.js';
import { clamp, lerp } from './util.js';

const N = 224, COLS = 3, ROWS = 2, F = [[0, 0], [0.34, 0], [0.68, 0], [1, 0], [0, 1], [0.68, 1]];   // [boca abierta, ojos cerrados]
export const FONDO = { capi: ['#5fb4ee', '#1f5f9e'], valeria: ['#a184cf', '#50367e'], mateo: ['#a3c47e', '#46652c'], lucia: ['#5cc9bb', '#1b6b62'], pascual: ['#a8505f', '#4a1620'], rosa: ['#6fbd72', '#1f5c25'], beto: ['#62a8cf', '#1c4c69'], sofi: ['#3fa6b8', '#0a4552'], guia: ['#a868cc', '#4a1b69'], mamavieja: ['#ff63b0', '#9d0057'], marta: ['#6fb3ea', '#1d5a92'], papanoel: ['#5db378', '#12532a'], payador: ['#c4935c', '#5d3a18'], nico: ['#7a55bd', '#271148'], melchor: ['#4d64ab', '#10193b'], ines: ['#5e95e8', '#153f86'], clara: ['#3fa9a5', '#084e4b'], graciela: ['#84bdee', '#2f6796'], biologa: ['#86ab70', '#314a25'], estanciero: ['#c4935c', '#5d3a18'], jefa: ['#c26a52', '#54200f'], quiroga: ['#8b9d76', '#333f27'], laura: ['#c9a46a', '#614620'], martin: ['#5fa4e4', '#134f86'], abuela: ['#97b5d1', '#3d5670'], anibal: ['#74a4c2', '#274c64'], hector: ['#4c90ba', '#083a5a'], agus: ['#6fbb95', '#1f5a40'], noelia: ['#56c9cf', '#0a5a62'], tito: ['#a9c46a', '#40591d'], zulma: ['#7fd6db', '#1d6f77'], ramon: ['#c99a62', '#5a3512'], nilda: ['#86bdea', '#2a5f8f'], operadora: ['#6fa3dc', '#1d4478'], guiafb: ['#c26a52', '#54200f'], guarda: ['#86ab70', '#314a25'], elsa: ['#5cc0b5', '#1b5f58'], placa: ['#8a7a5c', '#3a3226'], placa2: ['#8a7a5c', '#3a3226'], secreto: ['#7a4bb0', '#1f0d36'], corte: ['#3f7ba8', '#14304a'] };
const fondo = (g, S, who) => { const [a, b] = FONDO[who] || ['#6f8fc4', '#23395d'], d = g.createRadialGradient(S * 0.36, S * 0.28, S * 0.05, S * 0.5, S * 0.5, S * 0.82); d.addColorStop(0, a); d.addColorStop(1, b); g.fillStyle = d; g.fillRect(0, 0, S, S); };

// Fichas que no son personas: placa de bronce, maqueta en corte y secreto
const FICHA = {
  placa2(g, S) { const u = S / 100; g.fillStyle = '#6d5128'; g.beginPath(); g.roundRect(13 * u, 21 * u, 74 * u, 60 * u, 5 * u); g.fill(); const d = g.createLinearGradient(0, 20 * u, 0, 80 * u); d.addColorStop(0, '#e9c67c'); d.addColorStop(0.45, '#b98a3e'); d.addColorStop(1, '#8a6228'); g.fillStyle = d; g.beginPath(); g.roundRect(13 * u, 18 * u, 74 * u, 60 * u, 5 * u); g.fill(); g.strokeStyle = 'rgba(70,46,14,.65)'; g.lineWidth = 1.6 * u; g.beginPath(); g.roundRect(18 * u, 23 * u, 64 * u, 50 * u, 3 * u); g.stroke();
    g.fillStyle = '#5b3f16'; [[27, 30, 46, 5], [27, 41, 46, 3], [27, 48, 42, 3], [27, 55, 46, 3], [27, 62, 28, 3]].forEach(([x, y, w, h]) => { g.beginPath(); g.roundRect(x * u, y * u, w * u, h * u, h * u / 2); g.fill(); }); for (const [x, y] of [[22, 27], [78, 27], [22, 69], [78, 69]]) { g.fillStyle = '#f4dda0'; g.beginPath(); g.arc(x * u, y * u, 2 * u, 0, 7); g.fill(); } },
  secreto(g, S, t) { const u = S / 100; g.save(); g.translate(50 * u, 50 * u); for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillStyle = 'rgba(255,211,63,.10)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-8 * u, -70 * u); g.lineTo(8 * u, -70 * u); g.fill(); } g.restore(); g.save(); g.shadowColor = '#ffb020'; g.shadowBlur = (10 + 4 * Math.sin(t * 2.4)) * u; g.fillStyle = '#ffd23f'; g.strokeStyle = '#3a2500'; g.lineWidth = 6 * u; g.lineJoin = 'round'; g.font = `${66 * u}px "Lilita One","Arial Black",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText('?', 50 * u, 54 * u); g.fillText('?', 50 * u, 54 * u); g.restore(); },
  corte(g, S, t) { const u = S / 100, R = (x, y, w, h, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x * u, y * u, w * u, h * u, r * u); g.fill(); }; R(0, 66, 100, 34, '#3f9ad8'); R(0, 66, 100, 2, '#bfe9fb'); R(8, 60, 84, 8, '#a9a294', 1); R(20, 16, 60, 24, '#2f6f5f', 4); R(25, 21, 50, 14, '#b87333', 2); for (let i = 0; i < 8; i++) R(27.5 + i * 6, 21, 2, 14, '#8a5322'); R(38, 9, 24, 8, '#4f8f7f', 3); R(46.5, 39, 7, 34, '#c8d0d8'); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect((47.5 + ((t * 5) % 4)) * u, 39 * u, 1.2 * u, 34 * u); g.save(); g.translate(50 * u, 78 * u); for (let i = -2; i <= 2; i++) { g.fillStyle = i % 2 ? '#e0ad4a' : '#c8913a'; g.beginPath(); g.ellipse((i * 8 + 3 * Math.sin(t * 3)) * u, 0, 5 * u, 11 * u, 0.5, 0, 7); g.fill(); } g.restore(); R(30, 68, 40, 5, '#c8913a', 2); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.4 * u; for (let i = 0; i < 3; i++) { const x = ((t * 18 + i * 33) % 110) - 8; g.beginPath(); g.moveTo(x * u, (84 + i * 5) * u); g.lineTo((x + 9) * u, (84 + i * 5) * u); g.stroke(); } }
};

export class Retratos {
  constructor(game) {
    this.g = game; this.L = new Map(); const s = this.s = new THREE.Scene(), h = new THREE.HemisphereLight(0xdcecff, 0x8a6f5a, 1.35), k = new THREE.DirectionalLight(0xfff0dc, 2.5), b = new THREE.DirectionalLight(0xbfe0ff, 1.7);
    k.position.set(2.2, 3.4, 4.2); b.position.set(-3.2, 3.2, -3.4); s.add(h, k, k.target, b, b.target); this.k = k; this.b = b; this.cam = new THREE.PerspectiveCamera(17, 1, 0.5, 40);
    this.rt = new THREE.WebGLRenderTarget(N * COLS, N * ROWS, { samples: 4, colorSpace: THREE.SRGBColorSpace, depthBuffer: true, stencilBuffer: true }); this.px = new Uint8Array(N * COLS * N * ROWS * 4);
    const d = this.dec = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; d[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }
  }
  // encuadre: de los hombros hasta arriba del sombrero
  encuadra(y0, y1, dx = 0) { const h = y1 - y0, c = this.cam, y = (y0 + y1) / 2, D = h / 2 / Math.tan(c.fov * Math.PI / 360); c.position.set(dx, y + 0.10 * h, D); c.lookAt(dx, y, 0); c.updateMatrixWorld(); for (const l of [this.k, this.b]) l.target.position.set(0, y, 0); this.k.position.set(2.2, y + 1.6, 4.2); this.b.position.set(-3.2, y + 1.4, -3.4); }
  // dibuja las fotos en una sola tira y las trae a un lienzo común
  tira(n, pinta, cols = COLS, lado = N) {
    const r = this.g.renderer, rt = this.rt, pr = r.getRenderTarget(), ac = r.autoClear, cc = new THREE.Color(), ca = r.getClearAlpha(), sm = r.shadowMap.autoUpdate, sn = r.shadowMap.needsUpdate; r.getClearColor(cc);
    const filas = Math.ceil(n / cols), W = cols * lado, H = filas * lado; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; r.autoClear = false; r.setClearColor(0x000000, 0);
    rt.scissorTest = false; rt.viewport.set(0, 0, rt.width, rt.height); r.setRenderTarget(rt); r.clear();
    try { for (let i = 0; i < n; i++) { const x = (i % cols) * lado, y = Math.floor(i / cols) * lado; rt.viewport.set(x, y, lado, lado); rt.scissor.set(x, y, lado, lado); rt.scissorTest = true; r.setRenderTarget(rt); pinta(i); r.render(this.s, this.cam); } r.setRenderTarget(null); r.readRenderTargetPixels(rt, 0, 0, W, H, this.px); }
    finally { rt.scissorTest = false; rt.viewport.set(0, 0, rt.width, rt.height); r.setRenderTarget(pr); r.autoClear = ac; r.setClearColor(cc, ca); r.shadowMap.autoUpdate = sm; r.shadowMap.needsUpdate = sn; }
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), im = g.createImageData(W, H), o = im.data, p = this.px, D = this.dec;
    for (let f = 0; f < filas; f++) for (let j = 0; j < lado; j++) { let a = ((f * lado + (lado - 1 - j)) * W) * 4, q = ((f * lado + j) * W) * 4; for (let i = 0; i < W; i++, a += 4, q += 4) { const al = p[a + 3]; if (!al) continue; if (al === 255) { o[q] = p[a]; o[q + 1] = p[a + 1]; o[q + 2] = p[a + 2]; } else { const k = 255 / al; for (let c = 0; c < 3; c++) { const v = Math.min(1, D[p[a + c]] * k); o[q + c] = 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); } } o[q + 3] = al; } }
    g.putImageData(im, 0, 0); return cv;
  }
  // copia quieta de una persona: mismas geometrías y materiales, brazos bajos y sin lo que esté escondido
  copia(p) {
    const G = new THREE.Group(), J = ['armL', 'armR', 'legL', 'legR', 'head'].map(k => p[k]).filter(Boolean), R = J.map(j => j.rotation.clone()); for (const j of J) if (j !== p.head) j.rotation.x *= 0.25; else j.rotation.set(0, 0, 0);
    p.group.updateMatrixWorld(true); const inv = p.group.matrixWorld.clone().invert(), libre = new Set(p.rig || []);
    const ve = o => { for (let q = o; q && q !== p.group; q = q.parent) if (!q.visible && !libre.has(q)) return false; return true; };
    p.group.traverse(o => { if (!o.isMesh || o === p.statue || o === p.umb || !ve(o)) return; const m = new THREE.Mesh(o.geometry, o.material); m.matrixAutoUpdate = false; m.matrix.multiplyMatrices(inv, o.matrixWorld); m.frustumCulled = false; G.add(m); });
    let top = 2.4; { const b = new THREE.Box3(), t = new THREE.Box3(), hi = p.head.matrixWorld.clone().premultiply(inv); p.head.traverse(o => { if (o.isMesh && o.visible) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); t.copy(o.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); b.union(t); } }); if (!b.isEmpty()) top = b.max.y; void hi; }
    J.forEach((j, i) => j.rotation.copy(R[i])); p.group.updateMatrixWorld(true); G.userData.top = top; return G;
  }
  persona(who) {
    const p = QUIEN[who], G = this.copia(p), H = uGente.uHabla.value, h0 = H.clone(), t0 = uGente.uT.value; G.rotation.y = 0.30; this.s.add(G);
    const top = Math.min(2.74, G.userData.top + 0.07); this.encuadra(Math.min(1.42, top - 1.24), top, 0.0); H.set(0, 0, 0, 0);
    const cv = this.tira(F.length, i => { H.w = F[i][0] * 3.1; uGente.uT.value = F[i][1] ? 0.0589 : 1.5; }); this.s.remove(G); H.copy(h0); uGente.uT.value = t0; return cv;
  }
  // Capi posa con el atuendo puesto; al terminar vuelve a quedar como estaba
  posa(fn, giro = 0.40) {
    const c = this.g.capi, root = c.root, par = root.parent, S = [], sv = (o) => { if (o) S.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone(), o.visible]); };
    [root, c.rig, c.head, c.jaw, c.armL, c.armR, c.legL, c.legR, c.wrench, c.tablet, c.mate, c.termo, c.beltWrench, ...c.eyes, ...c.ears, ...c.lids.flat(), ...Object.values(c.accs || {}), ...(c.pelos || [])].forEach(sv);
    this.s.add(root); root.visible = true; root.position.set(0, 0, 0); root.rotation.set(0, giro, 0); c.rig.position.y = 1; c.rig.rotation.set(0, 0, 0); c.rig.scale.set(1, 1, 1); c.head.rotation.set(-0.03, -0.06, 0.03); for (const o of [c.armL, c.armR]) o.rotation.set(0, 0, o === c.armL ? -0.12 : 0.12); for (const o of [c.legL, c.legR]) o.rotation.set(0, 0, 0); c.ears[0].rotation.z = 0.25; c.ears[1].rotation.z = -0.25;
    for (const o of [c.wrench, c.tablet, c.mate, c.termo]) if (o) o.visible = false; for (const e of c.eyes) e.rotation.set(0, 0, 0); capas(c.pelos, 400); if (c.esq) c.esq.quieto(); const rim = c.rimU.uRim.value; c.rimU.uRim.value = 0.10;
    try { return fn((boca, cierra, feliz = 0) => { c.jaw.rotation.x = boca * 0.52; for (const [up, lo] of c.lids) { up.rotation.x = lerp(-0.62 + 0.1 * feliz, 0.92, cierra); lo.rotation.x = Math.PI + lerp(0.80, 0.18, Math.max(feliz * 0.6, cierra * 0.7)); } }); }
    finally { c.rimU.uRim.value = rim; if (par) par.add(root); else this.s.remove(root); for (const [o, p, q, e, v] of S) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(e); o.visible = v; } root.updateMatrixWorld(true); }
  }
  capi(frente) { return this.posa(cara => { this.encuadra(1.06, 2.84, frente ? 0 : 0.10); return this.tira(F.length, i => cara(F[i][0], F[i][1])); }, frente ? 0.03 : 0.40); }
  // todas las caras del vestuario de una vez: atuendos = lista de { helmet, vest, band, kit }
  vestuario(lista) {
    const X = this.g.extras, c = this.g.capi, acc = c.accKey, lado = 128, por = 15, R = []; c.setAccessory(null);
    try { for (let a = 0; a < lista.length; a += por) { const T = lista.slice(a, a + por), cv = this.posa(cara => { this.encuadra(1.06, 2.86, 0.10); return this.tira(T.length, i => { c.setOutfit(T[i]); for (const o of [c.wrench, c.tablet, c.mate, c.termo]) if (o) o.visible = false; cara(0.12, 0, 0.35); }, 5, lado); }); T.forEach((o, i) => R.push({ cv, x: (i % 5) * lado, y: Math.floor(i / 5) * lado, lado })); } }
    finally { c.setAccessory(acc || null); X.setOutfit(X.outfit); }
    return R;
  }
  clave(col) { const c = this.g.capi; return 'capi|' + [col && col.helmet, col && col.vest, col && col.band, c.kitKey, c.accKey || ''].join('|'); }
  // fotos del personaje, sacadas la primera vez que hacen falta (quedan guardadas las últimas)
  de(who, col, frente) {
    if (!this.listo || this.falla) return null; if (who !== 'capi' && who !== 'placa' && !QUIEN[who]) return null;
    const k = who === 'capi' ? this.clave(col) + (frente ? '|f' : '') : who; let e = this.L.get(k); if (e) { this.L.delete(k); this.L.set(k, e); return e; }
    try { e = who === 'capi' ? this.capi(frente) : who === 'placa' ? this.bronce() : this.persona(who); } catch (er) { this.falla = er; return null; }
    this.L.set(k, e); while (this.L.size > 9) this.L.delete(this.L.keys().next().value); return e;
  }
  bronce() { const m = new THREE.Mesh(artigasGeo(), mBronce); m.rotation.y = 0.75; this.s.add(m); this.encuadra(1.25, 3.35, 0.12); const cv = this.tira(1, () => {}, 3); this.s.remove(m); m.geometry.dispose(); return cv; }
  // compila los sombreadores del estudio durante la carga, así la primera charla no traba
  calentar(sub) {
    this.listo = true; this.de('capi', this.g.extras.colors()); if (this.falla) return; this.de('valeria'); const G = [];
    for (const k in QUIEN) { const C = this.copia(QUIEN[k]); this.s.add(C); G.push(C); } this.encuadra(0.5, 3); this.tira(1, () => {}, 3, 32); for (const C of G) this.s.remove(C);
  }
}
let R = null; export const usarRetratos = r => { R = r; };
// Dibuja el retrato en su lienzo. Devuelve false si todavía no hay estudio (queda el dibujo sencillo de antes).
export function retrato(g, who, t, talking, col, frente) {
  const cv = g.canvas, S = +cv.dataset.n || 160, fi = FICHA[who], im = fi ? null : R && R.de(who, col, frente); if (!fi && !im) return false;
  if (cv.width !== S) cv.width = cv.height = S; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.setTransform(1, 0, 0, 1, 0, 0); fondo(g, S, who); if (fi) { fi(g, S, t); return true; }
  if (who === 'placa') { g.drawImage(im, 0, 0, N, N, 0, 0, S, S); return true; }
  const v = talking ? clamp(0.62 * Math.sin(t * 16.5) + 0.45 * Math.sin(t * 10.3 + 1) + 0.30, 0, 1) * (Math.sin(t * 2.3) > -0.85 ? 1 : 0.1) : 0, bl = (t + who.length * 0.7) % 3.4 < 0.13, i = bl ? (v > 0.4 ? 5 : 4) : v > 0.72 ? 3 : v > 0.42 ? 2 : v > 0.14 ? 1 : 0;
  const m = talking ? 1 : 0.35, r = (Math.sin(t * 2.1) * 0.020 + Math.sin(t * 5.3) * 0.010) * m, y = Math.sin(t * (talking ? 5.8 : 1.9)) * S * 0.006 * (talking ? 1.4 : 0.8), k = 1.045;
  g.save(); g.translate(S / 2, S * 1.05); g.rotate(r); g.scale(k, k); g.drawImage(im, (i % COLS) * N, Math.floor(i / COLS) * N, N, N, -S / 2, -S * 1.0 + y, S, S); g.restore(); return true;
}
export const caraVestuario = (g, f) => { const S = +g.canvas.dataset.n || 128; g.canvas.width = g.canvas.height = S; fondo(g, S, 'capi'); g.drawImage(f.cv, f.x, f.y, f.lado, f.lado, 0, 0, S, S); };
export const vestuario = l => { try { return R && R.listo && !R.falla ? R.vestuario(l) : null; } catch (e) { return null; } };
