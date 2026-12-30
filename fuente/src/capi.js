// CapiController: modelo 3D de Capi, física, colisiones suaves, detección agua/tierra y máquina de estados de animación.
import * as THREE from 'three';
import { Huellas } from './huellas.js';
import { clamp, lerp, damp, smooth, angDiff, rng } from './util.js';
import { B, BND, POS, CITY_Y } from './terrain.js';
import { canvasTex, Batch } from './world.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { loft, bola, Masa } from './figuras.js';
import { contraluz } from './luz.js';
import { Esqueleto } from './esqueleto.js';
import { mPelaje, pelaje, cabezaCapi, cabezaZ, pintar } from './pelaje.js';
import { gafas, telaAntifaz, gorroNavidad, coronaRey, picoPanuelo } from './gafas.js';

const S = { IDLE: 'idle', RUN: 'run', JUMP: 'jump', SWIM: 'swim', INTERACT: 'interact', CELEBRATE: 'celebrate' };

export class Capi {
  constructor(scene, world, fx, audio) {
    this.world = world; this.fx = fx; this.audio = audio;
    this.pos = new THREE.Vector3(POS.startCapi[0], CITY_Y, POS.startCapi[1]);
    this.vel = new THREE.Vector3(); this.vy = 0; this.heading = Math.PI; this.state = S.IDLE; this.grounded = true; this.swimming = false;
    this.t = 0; this.detour = 0; this.side = 1; this.stuckAll = 0; this.lastGoto = null; this.phase = 0; this.dash = 0; this.busy = 0; this.cele = 0; this.goto = null; this.stuck = 0; this.blink = 2; this.sniff = 3; this.led = 0;
    this.j = { legL: 0, legR: 0, armL: 0, armR: 0, armLz: 0, armRz: 0, tilt: 0, roll: 0, headX: 0, lift: 0, sy: 1 };
    this.build(scene); this.huellas = this.suelas = new Huellas(scene, world);
  }

  build(scene) {
    // pelaje: mechones finos y largos, con raya oscura y clara
    const fur = canvasTex(256, 256, (g) => {
      g.fillStyle = '#ab7340'; g.fillRect(0, 0, 256, 256); const r = rng(3); g.lineCap = 'round';
      for (let i = 0; i < 5200; i++) { const x = r() * 256, y = r() * 256, L = 7 + r() * 14, k = r(); g.strokeStyle = k < 0.42 ? `rgba(72,40,18,${0.14 + r() * 0.2})` : k < 0.9 ? `rgba(206,150,92,${0.12 + r() * 0.2})` : `rgba(240,200,150,${0.12 + r() * 0.16})`; g.lineWidth = 0.8 + r() * 0.9; const dx = (r() - 0.5) * 5; for (const oy of [0, -256]) for (const ox of [0, -256]) { if ((oy && y + L < 256) || (ox && x + 5 < 256)) continue; g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + dx, y + oy + L * 0.5, x + ox + dx * 0.6, y + oy + L); g.stroke(); } }
    }, { repeat: 2 }); fur.anisotropy = 4;
    const M = (hex, o = {}) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.8, ...o });
    const mFur = new THREE.MeshStandardMaterial({ map: fur, roughness: 1 }), mPiel = new THREE.MeshStandardMaterial({ map: fur, vertexColors: true, roughness: 0.95, bumpMap: fur, bumpScale: 0.6 }), PEL = [], mFurD = M(0x7a4a26, { roughness: 1 }), mBelly = M(0xcfa06c, { roughness: 1 });
    const mDark = M(0x2b1c12), mYellow = M(0xffc420, { roughness: 0.45 }), mVest = M(0x4fc3f7, { roughness: 0.7, side: THREE.DoubleSide });
    this.mats = { helmet: mYellow, vest: mVest };
    const mBand = this.mats.band = M(0xf1ff6b, { emissive: 0xc8d83a, emissiveIntensity: 0.5 }), mSteel = M(0xb6bec7, { metalness: 0.6, roughness: 0.35 }), mPack = M(0x3d4650);
    const add = (geo, m, x, y, z, parent) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
    const root = new THREE.Group(), rig = new THREE.Group(); rig.position.y = 1.0; root.add(rig); this.root = root; this.rig = rig;
    // Torso, chaleco técnico y cinturón (coordenadas relativas al centro del torso)
    const piel = (geo, f, parent) => { const g = pintar(geo, f), o = add(g, mPiel, 0, 0, 0, parent); PEL.push([g, parent]); return o; };
    { const g = new THREE.SphereGeometry(0.62, 28, 20); g.scale(1, 1.12, 0.92); g.translate(0, 0.02, 0);
      piel(g, (x, y, z) => { const v = smooth(0.12, 0.46, z) * (1 - smooth(0.26, 0.5, Math.abs(x))), k = 1 - 0.25 * smooth(-0.3, -0.65, y); return [k * (1 + 0.42 * v), k * (1 + 0.52 * v), k * (1 + 0.72 * v), y > 0.50 || y < -0.36 ? 1 : 0]; }, rig); }   // panza más clara; bajo el chaleco va sin pelo largo
    this.vestM = add(new THREE.CylinderGeometry(0.645, 0.7, 0.74, 36, 8, true), mVest, 0, 0.14, 0, rig); this.vestM.scale.z = 0.94; this.bands = [];
    for (const y of [-0.08, 0.3]) { const b = add(new THREE.CylinderGeometry(0.688 - (y + 0.05) * 0.0743, 0.688 - (y - 0.05) * 0.0743, 0.10, 36, 1, true), mBand, 0, y, 0, rig); b.scale.z = 0.94; b.scale.x = b.scale.z / 0.94 * 1.015; b.scale.z *= 1.015; this.bands.push(b); }
    const emb = canvasTex(64, 64, (g) => { g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.fillStyle = '#12325a'; g.beginPath(); g.moveTo(37, 6); g.lineTo(16, 36); g.lineTo(30, 36); g.lineTo(25, 58); g.lineTo(48, 26); g.lineTo(34, 26); g.closePath(); g.fill(); });
    const em = add(new THREE.CircleGeometry(0.15, 28), new THREE.MeshStandardMaterial({ map: emb, roughness: 0.6 }), -0.3, 0.112, 0.592, rig); em.rotation.y = -0.47; this.emblem = em; this.emb = emb;
    const belt = add(new THREE.TorusGeometry(0.66, 0.05, 8, 36), mDark, 0, -0.34, 0, rig); belt.rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(0.14, 0.12, 0.08), mYellow, 0, -0.34, 0.63, rig);
    this.beltWrench = add(new THREE.BoxGeometry(0.07, 0.42, 0.07), mSteel, 0.62, -0.52, 0.12, rig);
    // Mochila-batería con barra LED
    const pack = new THREE.Group(); pack.position.set(0, 0.12, -0.66); rig.add(pack);
    add(new THREE.BoxGeometry(0.66, 0.8, 0.32), mPack, 0, 0, 0, pack); add(new THREE.BoxGeometry(0.7, 0.1, 0.36), mYellow, 0, 0.4, 0, pack);
    add(new THREE.BoxGeometry(0.44, 0.62, 0.02), M(0x11181d), 0, -0.02, -0.165, pack);
    this.leds = [];
    for (let i = 0; i < 5; i++) { const m = new THREE.MeshStandardMaterial({ color: 0x15201a, emissive: 0x4dffa0, emissiveIntensity: 0 }); this.leds.push(add(new THREE.BoxGeometry(0.36, 0.085, 0.03), m, 0, -0.26 + i * 0.12, -0.18, pack)); this.leds[i].castShadow = false; }
    // Patas y brazos
    const limb = (x, y, z, len, r, hand) => {
      const g = new THREE.Group(); g.position.set(x, y, z); rig.add(g); const yh = -len - r * 1.2, R = r * 1.12, P = [], X = new THREE.Matrix4();
      // brazo o pata de una pieza, más ancha arriba, y la mano con sus dedos (cuatro adelante, tres atrás) y uñas
      const br = loft(hand ? [[0, 0.02, 0, r * 0.92, r * 0.95], [0, -len * 0.3, 0, r * 1.12, r * 1.15], [0, -len * 0.72, 0, r * 0.94, r * 0.98], [0, yh + 0.02, 0, r * 0.86, r * 0.92]] : [[0, 0.06, 0, r * 1.05, r * 1.15], [0, -len * 0.4, 0, r * 1.12, r * 1.18], [0, yh + 0.03, 0.01, r * 0.9, r * 1.0]], { seg: 14, sub: 5, cap: [0.7, 0.2] }); P.push(br);
      const pal = new THREE.SphereGeometry(1, 14, 10); pal.applyMatrix4(X.makeScale(hand ? R * 0.92 : R * 1.02, hand ? R * 0.82 : R * 0.58, hand ? R * 0.9 : R * 1.32)); pal.translate(0, yh, hand ? 0.01 : 0.06); P.push(pal);
      const nd = hand ? 4 : 3, un = new Masa();
      for (let i = 0; i < nd; i++) { const u = nd > 3 ? (i - 1.5) / 1.5 : i - 1, dx = u * R * (hand ? 0.58 : 0.62), d = hand ? loft([[dx * 0.8, yh - R * 0.35, 0.03 + R * 0.35, R * 0.26, R * 0.26], [dx, yh - R * 0.75, 0.03 + R * 0.55, R * 0.25, R * 0.25], [dx * 1.05, yh - R * 1.08, 0.02 + R * 0.55, R * 0.19, R * 0.19]], { seg: 8, sub: 2 }) : loft([[dx * 0.8, yh - 0.01, 0.06 + R * 0.75, R * 0.34, R * 0.32], [dx, yh - R * 0.12, 0.06 + R * 1.3, R * 0.30, R * 0.27], [dx * 1.05, yh - R * 0.24, 0.06 + R * 1.62, R * 0.2, R * 0.18]], { seg: 8, sub: 2 }); P.push(d);
        if (hand) un.add(bola(1, 6, 5), 0x241812, dx * 1.05, yh - R * 1.16, 0.03 + R * 0.66, R * 0.15, R * 0.17, R * 0.13); else un.add(bola(1, 6, 5), 0x241812, dx * 1.06, Math.max(yh - R * 0.24, -0.468), 0.06 + R * 1.76, R * 0.15, R * 0.12, R * 0.2); }
      let n0 = 0; const cta = q => q.index ? q.index.count : q.attributes.position.count; n0 = cta(P[0]) + cta(P[1]);
      const G = mergeGeometries(P.map(q => { const w = q.index ? q.toNonIndexed() : q; const p = w.attributes.position; if (!hand) { for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.492) p.setY(i, -0.492); } const uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = Math.atan2(p.getX(i), p.getZ(i)) * 0.32; uv[i * 2 + 1] = p.getY(i) * 1.1; } w.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return w; }), false);
      const pm = piel(G, (px, py) => { const k = 1 - 0.42 * smooth(yh + (hand ? 0.2 : 0.14), yh, py); return [k, k * 0.97, k * 0.94, py < yh + 0.03 ? 0.18 : 0.62]; }, g);
      const uñ = add(un.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), 0, 0, 0, g); uñ.castShadow = false; (this.dedos = this.dedos || []).push({ m: pm, unas: uñ, n0, mano: !!hand, i: PEL.length - 1 });
      return g;
    };
    this.legL = limb(-0.27, -0.5, 0, 0.22, 0.18); this.legR = limb(0.27, -0.5, 0, 0.22, 0.18);
    this.armL = limb(-0.66, 0.36, 0.05, 0.4, 0.13, true); this.armR = limb(0.66, 0.36, 0.05, 0.4, 0.13, true);
    // Herramientas
    const wr = new THREE.Group(); wr.position.set(0, -0.62, 0.1); wr.rotation.x = -1.2; this.armR.add(wr); this.wrench = wr;
    add(new THREE.BoxGeometry(0.07, 0.6, 0.07), mSteel, 0, 0.25, 0, wr); add(new THREE.TorusGeometry(0.11, 0.045, 5, 8, 4.6), mSteel, 0, 0.6, 0, wr);
    const tb = add(new THREE.BoxGeometry(0.44, 0.32, 0.04), new THREE.MeshStandardMaterial({ color: 0x103040, emissive: 0x4fd6ff, emissiveIntensity: 1.3, transparent: true, opacity: 0.85 }), 0.1, -0.62, 0.22, this.armL); tb.rotation.x = -1.0; this.tablet = tb;
    // Cabeza
    const head = new THREE.Group(); head.position.set(0, 0.86, 0.06); rig.add(head); this.head = head;
    piel(cabezaCapi(), (x, y, z) => {   // hocico más oscuro, antifaz claro alrededor del ojo, mentón claro y un rubor en los cachetes
      const ax = Math.abs(x), h = smooth(0.5, 0.86, z) * smooth(-0.34, -0.1, y), oj = Math.exp(-((ax - 0.40) ** 2 + (y - 0.05) ** 2 + (z - 0.42) ** 2) / 0.03), me = smooth(-0.22, -0.4, y), ru = Math.exp(-((ax - 0.34) ** 2 + (y + 0.13) ** 2 + (z - 0.62) ** 2) / 0.018);
      const k = 1 - 0.34 * h + 0.22 * oj + 0.18 * me + 0.10 * smooth(0.2, 0.5, y); return [k + 0.20 * ru, k * (1 - 0.03 * h) + 0.04 * ru, k * (1 - 0.06 * h) + 0.10 * ru, Math.max(0.05, 1 - 0.80 * smooth(0.55, 0.84, z) - 0.35 * smooth(0.30, 0.45, y) - 0.95 * smooth(0.6, 1, oj))]; }, head);
    const cz = cabezaZ, sua = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }), F = new Masa(), linea = (P, c) => F.add(loft(P.map(q => [q[0], q[1], cz(q[0], q[1]) + (q[3] || 0.002), q[2], q[2]]), { seg: 6, sub: 3 }), c);
    // nariz ancha con dos ollares, surco, boca con sonrisa, dientes de roedor y puntitos de los bigotes
    F.add(bola(1, 16, 12), 0x3a241a, 0, 0.045, 0.835, 0.185, 0.10, 0.062); for (const sx of [-1, 1]) F.add(bola(1, 10, 8), 0x0c0605, sx * 0.082, 0.035, 0.878, 0.040, 0.030, 0.026, 0, sx * 0.35, sx * 0.5).add(bola(1, 8, 6), 0x53382a, sx * 0.075, 0.095, 0.862, 0.055, 0.02, 0.026, 0, 0, -sx * 0.35);
    linea([[0, -0.04, 0.012], [0, -0.12, 0.011], [0, -0.20, 0.010]], 0x2b1a12);
    linea([[-0.215, -0.165, 0.006], [-0.17, -0.215, 0.012], [-0.08, -0.232, 0.014], [0, -0.205, 0.013], [0.08, -0.232, 0.014], [0.17, -0.215, 0.012], [0.215, -0.165, 0.006]], 0x2b1a12);
    for (const sx of [-1, 1]) for (const [px, py] of [[0.19, -0.06], [0.245, -0.03], [0.24, -0.095], [0.30, -0.065], [0.18, -0.125]]) F.add(bola(1, 5, 4), 0x2b1a12, sx * px, py, cz(px, py) + 0.002, 0.0095, 0.0095, 0.006);
    for (const sx of [-1, 1]) for (const [px, py, dy] of [[0.245, -0.03, 0.10], [0.30, -0.065, 0.0], [0.24, -0.095, -0.09]]) { const z0 = cz(px, py); F.add(loft([[sx * px, py, z0, 0.0045, 0.0045], [sx * (px + 0.14), py + dy * 0.6 + 0.02, z0 + 0.02, 0.0035, 0.0035], [sx * (px + 0.27), py + dy, z0 - 0.03, 0.001, 0.001]], { seg: 4, sub: 3 }), 0x4a382c); }
    add(F.geo(), sua, 0, 0, 0, head);
    // mandíbula: se abre al hablar y deja ver la boca, la lengua y los dientes
    const jaw = this.jaw = new THREE.Group(); jaw.position.set(0, -0.26, 0.28); head.add(jaw);
    { const g = new THREE.SphereGeometry(1, 20, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 0.235, Math.min(0.028, p.getY(i) * 0.12), p.getZ(i) * 0.27); g.translate(0, -0.075, 0.245); g.computeVertexNormals(); piel(g, (x, y, z) => [1.12, 1.14, 1.18, 0.3], jaw);
      const J = new Masa(); J.add(bola(1, 12, 8), 0xd9777a, 0, -0.055, 0.30, 0.13, 0.035, 0.18).add(bola(1, 12, 8), 0x6b2320, 0, -0.062, 0.25, 0.20, 0.03, 0.23); for (const sx of [-1, 1]) J.add(new THREE.BoxGeometry(0.048, 0.06, 0.03), 0xf7f1df, sx * 0.027, -0.03, 0.465); add(J.geo(), sua, 0, 0, 0, jaw);
      const I = new Masa(); I.add(bola(1, 14, 10), 0x4a1614, 0, -0.30, 0.52, 0.205, 0.085, 0.235); for (const sx of [-1, 1]) I.add(loft([[sx * 0.036, -0.225, 0.805, 0.031, 0.016], [sx * 0.036, -0.285, 0.808, 0.032, 0.015], [sx * 0.035, -0.325, 0.80, 0.027, 0.010]], { seg: 8, exp: 3.5, cap: [0, 0.2] }), 0xfffaf0); add(I.geo(), sua, 0, 0, 0, head); }
    // ojos: globo con iris y pupila que mira, brillo fijo, reborde y párpados que se cierran
    const ojT = canvasTex(256, 128, (g) => { g.fillStyle = '#21140d'; g.fillRect(0, 0, 256, 128); const X = 64, Y = 64; const rd = g.createRadialGradient(X, Y, 4, X, Y, 46); rd.addColorStop(0, '#0a0503'); rd.addColorStop(0.44, '#0a0503'); rd.addColorStop(0.5, '#5a3010'); rd.addColorStop(0.72, '#9a5a22'); rd.addColorStop(0.92, '#5a3212'); rd.addColorStop(1, '#1a0e08'); g.fillStyle = rd; g.beginPath(); g.ellipse(X, Y, 46, 46, 0, 0, 7); g.fill();
      const r = rng(8); for (let i = 0; i < 70; i++) { const a = r() * 6.283, r0 = 23 + r() * 4, r1 = 34 + r() * 9; g.strokeStyle = r() < 0.5 ? 'rgba(220,150,80,.35)' : 'rgba(50,24,8,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X + Math.cos(a) * r0, Y + Math.sin(a) * r0); g.lineTo(X + Math.cos(a) * r1, Y + Math.sin(a) * r1); g.stroke(); } });
    this.eyes = []; this.lids = []; const mOjo = new THREE.MeshStandardMaterial({ map: ojT, roughness: 0.07, metalness: 0.0 }), mGl = new THREE.MeshBasicMaterial({ color: 0xffffff }), mPar = M(0x855530, { roughness: 0.9 });
    for (const sx of [-1, 1]) {
      const eg = new THREE.Group(); eg.position.set(sx * 0.392, 0.055, 0.405); eg.rotation.set(-0.04, sx * 0.60, 0); head.add(eg);
      const e = add(new THREE.SphereGeometry(0.108, 20, 14), mOjo, 0, 0, 0, eg); this.eyes.push(e); e.castShadow = false;   // el centro de la textura (u = 0,25) mira hacia +z
      const br = add(new THREE.SphereGeometry(0.026, 8, 6), mGl, -0.030, 0.042, 0.096, eg); br.scale.set(0.86, 1.0, 0.3); const b2 = add(new THREE.SphereGeometry(0.011, 6, 5), mGl, 0.034, -0.030, 0.102, eg); b2.scale.z = 0.3; br.castShadow = b2.castShadow = false;
      const up = add(new THREE.SphereGeometry(0.1235, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), mPar, 0, 0, 0, eg), lo = add(new THREE.SphereGeometry(0.1225, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), mPar, 0, 0, 0, eg); up.castShadow = lo.castShadow = false; this.lids.push([up, lo]);
    }
    this.ears = [];
    for (const sx of [-1, 1]) {
      const eg = new THREE.Group(); eg.position.set(sx * 0.47, 0.44, -0.1); head.add(eg); this.ears.push(eg);
      { const g = new THREE.SphereGeometry(0.15, 16, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = Math.max(0, z) / 0.15; p.setXYZ(i, x * 0.86 * (1 - 0.18 * smooth(0.05, 0.15, y)), y * 1.02, z * 0.55 - f * f * 0.14 * Math.max(0, 1 - (x * x + y * y) / 0.0125)); } g.translate(0, 0.075, 0); g.computeVertexNormals(); piel(g, (x, y, z) => [0.78, 0.74, 0.70, z > 0.02 ? 0.1 : 0.45], eg); }   // pabellón con su hueco
      add(new THREE.SphereGeometry(0.085, 10, 8), M(0xb9745c), 0, 0.075, 0.004, eg).scale.set(0.82, 1.02, 0.22); eg.rotation.y = sx * 0.45;
      const rim = add(new THREE.TorusGeometry(0.15, 0.035, 5, 10), mYellow, sx * 0.44, 0.42, -0.1, head); rim.rotation.y = Math.PI / 2; rim.rotation.x = sx * 0.4; (this.rims = this.rims || []).push(rim);
    }
    // Casco con dos aberturas para las orejas
    const helm = new THREE.Group(); helm.position.set(0, 0.2, -0.04); helm.rotation.x = -0.3; head.add(helm); this.helm = helm;   // echado hacia atrás para que se vean los ojos
    // casquete liso con tres nervios, ala fina y visera curva
    const LA = P => new THREE.LatheGeometry(P.map(q => new THREE.Vector2(q[0], q[1])), 36);
    add(LA([[0.595, 0.035], [0.60, 0.06], [0.585, 0.13], [0.545, 0.24], [0.455, 0.36], [0.31, 0.435], [0.15, 0.468], [0.001, 0.475]]), mYellow, 0, 0, 0, helm).scale.set(1, 1, 1.03);
    add(LA([[0.57, 0.015], [0.655, 0.01], [0.668, 0.025], [0.655, 0.045], [0.59, 0.06]]), mYellow, 0, 0, 0, helm);
    add(new THREE.CylinderGeometry(0.585, 0.575, 0.02, 36), mYellow, 0, 0.032, 0, helm);
    { const v = new THREE.CylinderGeometry(0.60, 0.60, 0.03, 24, 1, false, -0.72, 1.44), q = v.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i); q.setXYZ(i, x, q.getY(i) - x * x * 0.14 - Math.max(0, z) * 0.10, z * 0.98); } v.computeVertexNormals(); add(v, mYellow, 0, 0.075, 0.185, helm); }
    const ner = [-1, 0, 1].map(k => { const P = []; for (let i = 0; i <= 14; i++) { const a = -1.12 + 2.24 * i / 14; P.push(new THREE.Vector3(k * 0.17, 0.02 + 0.462 * Math.cos(a) ** 0.72 * (1 - Math.abs(k) * 0.045), Math.sin(a) * 0.60)); } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 22, 0.028, 6, false); return g; });
    for (const g of ner) add(g, mYellow, 0, 0, 0, helm);
    this.lamp = add(new THREE.BoxGeometry(0.16, 0.1, 0.06), new THREE.MeshStandardMaterial({ color: 0xe8fbff, emissive: 0x9ff0ff, emissiveIntensity: 0.6 }), 0, 0.2, 0.57, helm);
    this.wrench.visible = false; this.tablet.visible = false;
    this.helmetParts = [...helm.children];
    this.furM = mFur; this.buildKits(M); this.PEL = PEL;
    // Capa 1 + estarcido: permite dibujar la silueta de Capi cuando queda detrás de un edificio
    // (también lo que se pone o lleva en la mano: sin la marca, la parte del cuerpo que queda atrás se pintaba de naranja)
    root.position.copy(this.pos); scene.add(root);
    this.buildProps(scene, add, M);
    this.buildAccessories(add, M);
    // mate con bombilla (mano derecha) y termo bajo el brazo izquierdo, para los ratos de espera
    const mate = new THREE.Group(); mate.position.set(0.02, -0.66, 0.16); this.armR.add(mate);
    mate.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), M(0x8b5a2b, { roughness: 0.7 }))).scale.set(1, 1.18, 1);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.03, 10), M(0xd9d0bd, { metalness: 0.6, roughness: 0.35 })); ring.position.y = 0.13; mate.add(ring);
    const yerba = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 10), M(0x5f7d2f)); yerba.position.y = 0.14; mate.add(yerba);
    const bomb = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 5), M(0xd8dde3, { metalness: 0.8, roughness: 0.25 })); bomb.position.set(0.03, 0.26, 0); bomb.rotation.z = -0.28; mate.add(bomb);
    const termo = new THREE.Group(); termo.position.set(0.06, -0.34, 0.16); termo.rotation.x = 0.35; this.armL.add(termo);
    termo.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 10), M(0x2e7d4f, { roughness: 0.5, metalness: 0.2 })));
    const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.1, 10), M(0x1d1f24)); tapa.position.y = 0.3; termo.add(tapa);
    this.mate = mate; this.termo = termo; mate.visible = termo.visible = false;
    root.traverse(o => { if (o.isMesh) { o.layers.enable(1); o.renderOrder = 3; const m = o.material; m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = THREE.AlwaysStencilFunc; m.stencilZPass = THREE.ReplaceStencilOp; } });
    // borde de luz: un contorno cálido que despega a Capi del fondo (más marcado de noche)
    this.rimU = { uRim: { value: 0.18 } }; const seen = new Set();
    root.traverse(o => { const m = o.isMesh && o.material; if (!m || !m.isMeshStandardMaterial || seen.has(m)) return; seen.add(m);
      m.onBeforeCompile = sh => { sh.uniforms.uRim = this.rimU.uRim; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRim;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vec3(1.0, 0.93, 0.78) * uRim * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);'); };
      m.customProgramCacheKey = () => 'capiRim'; contraluz(m, 1); });
    const mP = this.mPel = contraluz(mPelaje(fur, this.rimU.uRim), 1); mP.stencilWrite = true; mP.stencilRef = 1; mP.stencilFunc = THREE.AlwaysStencilFunc; mP.stencilZPass = THREE.ReplaceStencilOp;
    this.pelos = PEL.map(([g, pa]) => { const m = pelaje(g, mP); pa.add(m); return m; }); for (const D of this.dedos) D.pelo = this.pelos[D.i]; this.applyKit();
    // El casco era de siete piezas iguales y las bandas del chaleco, dos: van en una sola. Y lo chiquito (luces, párpados, uñas) no
    // hace falta en la silueta ni en la sombra, porque queda adentro del contorno.
    const una = L => { const m = new THREE.Mesh(mergeGeometries(L.map(o => { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); if (g.attributes.uv) g.deleteAttribute('uv'); o.updateMatrix(); g.applyMatrix4(o.matrix); return g; }), false), L[0].material), o0 = L[0]; m.castShadow = o0.castShadow; m.receiveShadow = o0.receiveShadow; m.renderOrder = o0.renderOrder; m.layers.mask = o0.layers.mask; m.visible = o0.visible; o0.parent.add(m); for (const o of L) o.parent.remove(o); return m; };
    { const H = this.helmetParts.filter(o => o !== this.lamp && o.isMesh && o.material === this.helmetParts[0].material); if (H.length > 1) this.helmetParts = [una(H), ...this.helmetParts.filter(o => !H.includes(o))]; if (this.bands.length === 2 && this.bands[0].parent === this.bands[1].parent) this.bands = [una(this.bands)]; }
    const chico = new Set([...this.leds, ...this.rims, ...this.bands, this.emblem, this.lamp, this.beltWrench, ...this.dedos.map(D => D.unas)]), v = new THREE.Vector3(); root.updateMatrixWorld(true);
    root.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const r = g.boundingSphere.radius * Math.max(...o.getWorldScale(v).toArray()); if (chico.has(o) || r < 0.17) { o.layers.disable(1); o.castShadow = false; } });
    this.esq = new Esqueleto(this); this.esq.quieto();
  }
  // Atuendos del vestuario: cada uno trae piezas propias, no solo colores
  buildKits(M) {
    const VCm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
    const K = this.kits = {}, P = { rig: this.rig, head: this.head, helm: this.helm, armL: this.armL, armR: this.armR, legL: this.legL, legR: this.legR };
    const kit = (name, flags = {}) => { const k = K[name] = Object.assign({ parts: [], b: {} }, flags); return k; };
    const bat = (k, part) => k.b[part] || (k.b[part] = new Batch());
    const mesh = (k, part, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, hat = false) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.userData.hat = hat; P[part].add(m); k.parts.push(m); return m; };
    const done = (k, hatParts = []) => { for (const part in k.b) { const m = k.b[part].mesh(VCm); if (!m) continue; m.castShadow = true; m.userData.hat = hatParts.includes(part); P[part].add(m); k.parts.push(m); } delete k.b; };
    const glass = (c, o = 0.55) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: 0.1, metalness: 0.3 });
    const lenses = (k, frame, lens, round, correa = 0) => { const q = gafas({ r: 0.142, seg: round ? 22 : 6, correa }); for (const [g, m] of [[q.marco, new THREE.MeshStandardMaterial({ color: frame, roughness: 0.6 })], [q.cristal, lens]]) mesh(k, 'head', g, m, 0, 0, 0).userData.gafas = true; };   // anteojos sobre los ojos de costado del carpincho
    // ---- Clásico: walkie-talkie y bolsillo ----
    let k = kit('clasico'), b = bat(k, 'rig');
    b.box(0.34, 0.24, 0.6, 0.13, 0.22, 0.07, 0x2b2d33, 0.5); b.box(0.36, 0.42, 0.6, 0.02, 0.2, 0.02, 0x1c1c1e, 0.5); b.box(0.33, 0.28, 0.645, 0.07, 0.05, 0.01, 0x7dffb0, 0.5);
    b.box(0.08, -0.05, 0.66, 0.2, 0.16, 0.03, 0x37474f); b.box(0.08, 0.02, 0.675, 0.21, 0.04, 0.02, 0x263238);
    done(k);
    // ---- Eólico: arnés de altura, mosquetones, antiparras y molinito en el casco ----
    k = kit('eolico'); b = bat(k, 'rig'); const or = 0xff7a1a, steel = 0xc9d1d9;
    b.add(new THREE.TorusGeometry(0.7, 0.05, 6, 22), or, 0, -0.22, 0, 1, 1, 0.94, Math.PI / 2, 0, 0, 0);
    for (const sx of [-1, 1]) { b.box(sx * 0.22, 0.14, 0.6, 0.09, 0.78, 0.035, or, sx * 0.25, -0.2); b.box(sx * 0.3, 0.14, -0.5, 0.09, 0.7, 0.035, or, sx * -0.3, 0.2); b.add(new THREE.TorusGeometry(0.075, 0.02, 4, 10), steel, sx * 0.44, -0.33, 0.48, 1, 1, 1, 0, sx * 0.6, 0, 0); }
    b.box(0, 0.2, 0.64, 0.5, 0.07, 0.035, or); b.box(0, 0.2, 0.67, 0.1, 0.09, 0.03, steel);
    b.add(new THREE.TorusGeometry(0.17, 0.035, 5, 12), 0xf4f1ea, 0.6, -0.36, -0.2, 1, 1, 1, 0, Math.PI / 2, 0, 0);
    for (const leg of ['legL', 'legR']) bat(k, leg).add(new THREE.TorusGeometry(0.21, 0.04, 5, 14), or, 0, -0.05, 0, 1, 1, 1, Math.PI / 2, 0, 0, 0);
    const hb = bat(k, 'helm');
    for (const sx of [-1, 0, 1]) hb.box(sx * 0.22, 0.38 - Math.abs(sx) * 0.05, 0.2, 0.06, 0.03, 0.22, 0x37474f);
    hb.add(new THREE.TorusGeometry(0.6, 0.03, 4, 24), 0x1c1c1e, 0, 0.12, 0.02, 1, 1, 1.04, Math.PI / 2, 0, 0, 0);
    for (const sx of [-1, 1]) mesh(k, 'helm', new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12), glass(0x2ed3c6, 0.7), sx * 0.15, 0.16, 0.6, Math.PI / 2 - 0.3, 0, 0);
    hb.box(0, 0.16, 0.6, 0.1, 0.04, 0.04, 0x1c1c1e);
    hb.cyl(0, 0.48, -0.18, 0.018, 0.03, 0.55, 0xf4f4f4, 6); hb.box(0, 1.03, -0.16, 0.08, 0.08, 0.18, 0xf4f4f4);
    const rotor = this.kitRotor = new THREE.Group(); rotor.position.set(0, 1.03, -0.05); this.helm.add(rotor); k.parts.push(rotor);
    const blade = new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.5 });
    for (let i = 0; i < 3; i++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 0.014), blade); bl.geometry.translate(0, 0.17, 0); bl.rotation.z = i * Math.PI * 2 / 3; bl.castShadow = true; rotor.add(bl); }
    rotor.add(new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), blade));
    done(k);
    // ---- Hidro: chaleco salvavidas inflable, cuello, silbato, gota y botas de goma ----
    k = kit('hidro', { noBands: true }); b = bat(k, 'rig'); const navy = 0x1d3a6e, lifeO = 0xff8a1a;
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; if (Math.abs(Math.sin(a)) > 0.9 && Math.cos(a) < 0) continue; b.add(new THREE.CapsuleGeometry(0.11, 0.42, 3, 8), 0x2a5fb0, Math.sin(a) * 0.69, 0.13, Math.cos(a) * 0.65, 1, 1, 0.75, 0, a, 0, 0.02); }
    b.add(new THREE.TorusGeometry(0.42, 0.12, 8, 18, Math.PI * 1.6), lifeO, 0, 0.55, 0.02, 1, 1, 1, Math.PI / 2, 0, Math.PI * 0.7, 0);
    for (const y of [0.0, 0.26]) b.add(new THREE.TorusGeometry(0.71, 0.03, 4, 22), 0xe8f0f0, 0, y, 0, 1, 1, 0.94, Math.PI / 2, 0, 0, 0);
    b.box(0.2, 0.36, 0.64, 0.06, 0.05, 0.12, lifeO); b.add(new THREE.TorusGeometry(0.16, 0.012, 3, 10), 0x1c1c1e, 0.1, 0.42, 0.6, 1, 1, 1, 0.4, 0.3, 0, 0);
    b.sph(-0.3, 0.3, 0.64, 0.08, 0x5ad1ff, 1.2, 1); b.add(new THREE.ConeGeometry(0.075, 0.12, 8), 0x5ad1ff, -0.3, 0.4, 0.64);
    for (const leg of ['legL', 'legR']) { const lb = bat(k, leg); lb.cyl(0, -0.4, 0, 0.21, 0.2, 0.34, navy, 10); lb.add(new THREE.SphereGeometry(0.23, 10, 6), navy, 0, -0.45, 0.08, 1, 0.55, 1.55, 0, 0, 0, 0); lb.add(new THREE.SphereGeometry(0.235, 10, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0xffc420, 0, -0.45, 0.08, 1, 0.55, 1.55, 0, 0, 0, 0); lb.add(new THREE.TorusGeometry(0.21, 0.025, 4, 12), 0xffc420, 0, -0.24, 0, 1, 1, 1, Math.PI / 2, 0, 0, 0); }
    bat(k, 'helm').sph(0, 0.26, 0.55, 0.07, 0x5ad1ff, 1.2, 1);
    done(k);
    // ---- Solar: lentes de sol, cubrenuca, panelito en el casco y un sol en el pecho ----
    k = kit('solar'); b = bat(k, 'rig');
    lenses(k, 0xff8a2a, new THREE.MeshStandardMaterial({ color: 0x1a1a2e, roughness: 0.15, metalness: 0.5 }), true);
    b.add(new THREE.CircleGeometry(0.1, 12), 0xffc420, 0.28, 0.26, 0.625, 1, 1, 1, 0, 0.45, 0, 0);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.box(0.28 + Math.cos(a) * 0.15 * Math.cos(0.45), 0.26 + Math.sin(a) * 0.15, 0.625 - Math.cos(a) * 0.15 * Math.sin(0.45), 0.05, 0.02, 0.012, 0xff8a2a, 0.45, 0, a); }
    const hs = bat(k, 'helm');
    hs.add(new THREE.CylinderGeometry(0.62, 0.66, 0.34, 14, 1, true, Math.PI * 0.62, Math.PI * 0.76), 0xfff1c4, 0, -0.12, -0.02, 1, 1, 1, 0, 0, 0, 0);
    hs.box(0, 0.5, -0.08, 0.08, 0.12, 0.08, 0x3d4650); hs.box(0, 0.6, -0.06, 0.56, 0.04, 0.4, 0x1f3c88, 0, -0.25);
    for (const dx of [-0.14, 0, 0.14]) hs.box(dx, 0.625, -0.06, 0.012, 0.012, 0.38, 0x8fb5ff, 0, -0.25); hs.box(0, 0.625, -0.06, 0.54, 0.012, 0.012, 0x8fb5ff, 0, -0.25);
    const ps = bat(k, 'rig'); ps.box(0, 0.6, -0.66, 0.6, 0.04, 0.34, 0x1f3c88, 0, -0.35); ps.box(0, 0.55, -0.62, 0.06, 0.1, 0.06, 0x3d4650);
    done(k);
    // ---- Biomasa: casco forestal con orejeras y visera de malla, guantes de cuero y leña en la mochila ----
    k = kit('biomasa'); const hf = bat(k, 'helm'), red = 0xd62828, dark = 0x2f3337;
    for (const sx of [-1, 1]) { hf.cyl(sx * 0.62, -0.05, 0.06, 0.16, 0.16, 0.12, red, 12, 0, 0, Math.PI / 2); hf.box(sx * 0.6, 0.12, 0.06, 0.06, 0.3, 0.06, dark); }
    hf.box(0, 0.3, 0.64, 0.78, 0.03, 0.03, dark, 0, -0.9); hf.box(0, 0.1, 0.5, 0.78, 0.03, 0.03, dark, 0, -0.9);
    for (let i = -3; i <= 3; i++) hf.box(i * 0.11, 0.2, 0.57, 0.012, 0.012, 0.3, 0x6b7076, 0, -0.9);
    for (const sx of [-1, 1]) hf.box(sx * 0.4, 0.2, 0.57, 0.03, 0.03, 0.3, dark, 0, -0.9);
    b = bat(k, 'rig'); b.add(new THREE.SphereGeometry(0.1, 8, 6), 0x4c9a3f, 0.28, 0.26, 0.63, 1.5, 0.75, 0.3, 0, 0.45, 0.6, 0); b.box(0.24, 0.2, 0.64, 0.015, 0.12, 0.015, 0x2f7d32, 0.45, 0, 0.6);
    for (let i = 0; i < 3; i++) { b.cyl(-0.18 + i * 0.18, 0.62, -0.68, 0.07, 0.08, 0.6, 0x8a5a33, 8, 0, 0, Math.PI / 2 + (i - 1) * 0.08); }
    b.sph(0.32, 0.72, -0.68, 0.12, 0x4c9a3f, 1, 0);
    for (const arm of ['armL', 'armR']) { const ab = bat(k, arm); ab.sph(0, -0.556, 0, 0.17, 0x8a6a3a, 1, 1); ab.add(new THREE.TorusGeometry(0.15, 0.04, 4, 12), 0xff8a1a, 0, -0.45, 0, 1, 1, 1, Math.PI / 2, 0, 0, 0); }
    done(k);
    // ---- Guardián: capa, hombreras, visera luminosa y emblema grande ----
    k = kit('guardian', { noEmblem: true }); b = bat(k, 'rig');
    for (const sx of [-1, 1]) { b.add(new THREE.SphereGeometry(0.24, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x6a2c91, sx * 0.6, 0.44, 0.04, 1.1, 0.7, 1, 0, 0, -sx * 0.5, 0); b.add(new THREE.TorusGeometry(0.24, 0.03, 4, 14), 0xffd23f, sx * 0.6, 0.44, 0.04, 1.1, 1, 1, Math.PI / 2, 0, -sx * 0.5, 0); }
    b.add(new THREE.TorusGeometry(0.27, 0.035, 5, 18), 0xffd23f, 0, 0.2, 0.64, 1, 1, 1, 0, 0, 0, 0);
    mesh(k, 'rig', new THREE.CircleGeometry(0.25, 18), new THREE.MeshStandardMaterial({ map: this.emb, emissive: 0xffffff, emissiveMap: this.emb, emissiveIntensity: 0.45, roughness: 0.5 }), 0, 0.2, 0.655);
    this.visorMat = new THREE.MeshStandardMaterial({ color: 0x2ed3c6, emissive: 0x2ed3c6, emissiveIntensity: 1.2, transparent: true, opacity: 0.8 });
    mesh(k, 'helm', new THREE.CylinderGeometry(0.635, 0.635, 0.12, 16, 1, true, -Math.PI * 0.32, Math.PI * 0.64), this.visorMat, 0, 0.13, 0.02);
    const capeG = new THREE.PlaneGeometry(1.45, 1.55, 6, 8); capeG.translate(0, -0.775, 0);
    { const a = capeG.attributes.position; for (let i = 0; i < a.count; i++) { const u = -a.getY(i) / 1.55; a.setX(i, a.getX(i) * (0.6 + 0.4 * u)); } }   // angosta en los hombros, ancha abajo
    const capeM = new THREE.MeshStandardMaterial({ color: 0xe6007e, roughness: 0.7, side: THREE.DoubleSide });
    const cape = mesh(k, 'rig', capeG, capeM, 0, 0.55, -0.9, 0.12, 0, 0); this.cape = { m: cape, base: capeG.attributes.position.array.slice() }; this.capes = { guardian: this.cape };
    const hem = mesh(k, 'rig', new THREE.BoxGeometry(1.46, 0.08, 0.03), new THREE.MeshStandardMaterial({ color: 0x2ed3c6, emissive: 0x2ed3c6, emissiveIntensity: 0.4 }), 0, -1.55, 0, 0, 0, 0); cape.attach(hem); hem.position.set(0, -1.55, 0.01); hem.rotation.set(0, 0, 0);
    bat(k, 'rig').add(new THREE.TorusGeometry(0.12, 0.03, 4, 10), 0xffd23f, 0, 0.55, -0.86, 1, 1, 1, 0, 0, 0, 0);
    done(k);
    // ---- Gaucho: boina, poncho a rayas con flecos y rastra de monedas ----
    k = kit('gaucho', { noHelmet: true, noVest: true });
    mesh(k, 'head', new THREE.SphereGeometry(0.6, 16, 8), new THREE.MeshStandardMaterial({ color: 0x1e1e22, roughness: 0.95 }), 0.04, 0.42, -0.04, 0, 0, 0.14, true).scale.set(1.08, 0.3, 1.08);
    bat(k, 'head').cyl(0.08, 0.58, -0.04, 0.02, 0.03, 0.08, 0x1e1e22, 5);
    const stripes = canvasTex(32, 128, (g) => { g.fillStyle = '#9b2226'; g.fillRect(0, 0, 32, 128); for (const [y, h, c] of [[104, 6, '#f2e4c4'], [111, 4, '#1c1c1e'], [117, 6, '#f2e4c4'], [70, 3, '#1c1c1e'], [44, 3, '#1c1c1e']]) { g.fillStyle = c; g.fillRect(0, y, 32, h); } });
    // poncho que cae desde el cuello sobre el cuerpo redondo (ochavado para que no lo atraviese)
    const poncho = mesh(k, 'rig', new THREE.CylinderGeometry(0.52, 1.02, 0.78, 8, 1, true), new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.95, side: THREE.DoubleSide }), 0, 0.12, 0, 0, Math.PI / 8, 0); poncho.scale.set(1, 1, 0.95);
    b = bat(k, 'rig'); const yb = 0.12 - 0.39;
    b.add(new THREE.TorusGeometry(0.5, 0.05, 5, 16), 0x5a1416, 0, 0.5, 0, 1, 1, 0.95, Math.PI / 2, 0, 0, 0);
    for (let e = 0; e < 8; e++) { const a0 = Math.PI / 8 + e * Math.PI / 4, a1 = a0 + Math.PI / 4; for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6, a = a0 + (a1 - a0) * u, r = 1.02 * Math.cos(Math.PI / 8) / Math.cos(a - (a0 + a1) / 2); b.box(Math.sin(a) * r, yb - 0.07, Math.cos(a) * r * 0.95, 0.025, 0.14, 0.025, 0xf2e4c4); } }
    b.add(new THREE.TorusGeometry(0.64, 0.075, 6, 20), 0x1c1c1e, 0, -0.25, 0, 1, 1, 0.94, Math.PI / 2, 0, 0, 0);
    for (let i = -2; i <= 2; i++) b.cyl(i * 0.12, -0.25, 0.62 - Math.abs(i) * 0.04, 0.05, 0.05, 0.025, 0xd8dde3, 12, Math.PI / 2, 0, 0);
    b.box(0, -0.25, 0.63, 0.5, 0.02, 0.02, 0xb8bec4);
    done(k, ['head']);
    // ---- Chofer: gorra de chofer, cuello de camisa, corbata, bolsillos y charreteras ----
    k = kit('chofer', { noHelmet: true, noBands: true, noEmblem: true }); const hc = bat(k, 'head'), cap = 0x1f2f4f;
    hc.cyl(0, 0.44, -0.04, 0.6, 0.5, 0.28, cap, 36, -0.12, 0, 0); hc.cyl(0, 0.585, -0.06, 0.61, 0.61, 0.04, cap, 36, -0.12, 0, 0);
    hc.add(new THREE.TorusGeometry(0.51, 0.04, 4, 20), 0x2a9d8f, 0, 0.36, -0.03, 1, 1, 1, Math.PI / 2 - 0.12, 0, 0, 0);
    hc.add(new THREE.CylinderGeometry(0.4, 0.42, 0.03, 14, 1, false, -Math.PI / 2, Math.PI), 0x111111, 0, 0.33, 0.36, 1, 1, 0.75, 0.35, 0, 0, 0);
    hc.box(0, 0.47, 0.5, 0.14, 0.1, 0.03, 0xffd23f, 0, -0.12);
    b = bat(k, 'rig');
    for (const sx of [-1, 1]) { b.add(new THREE.ConeGeometry(0.13, 0.24, 3), 0xffffff, sx * 0.12, 0.5, 0.52, 1, 1, 0.3, Math.PI, sx * 0.4, sx * 0.5, 0); b.box(sx * 0.28, 0.22, 0.6, 0.18, 0.16, 0.04, 0x3d8fc6, sx * 0.4); b.box(sx * 0.28, 0.29, 0.61, 0.19, 0.04, 0.03, 0x2f7fb5, sx * 0.4); b.box(sx * 0.58, 0.46, 0.04, 0.26, 0.05, 0.3, cap, 0, 0, -sx * 0.5); b.box(sx * 0.66, 0.43, 0.04, 0.03, 0.055, 0.3, 0xffd23f, 0, 0, -sx * 0.5); }
    b.box(0, 0.47, 0.6, 0.1, 0.09, 0.05, cap); b.add(new THREE.ConeGeometry(0.07, 0.44, 4), cap, 0, 0.22, 0.66, 1, 1, 0.3, Math.PI, Math.PI / 4, 0, 0);
    b.box(-0.28, 0.32, 0.64, 0.12, 0.04, 0.02, 0xffd23f, -0.4);
    for (let i = 0; i < 3; i++) b.sph(0.02, 0.05 - i * 0.12, 0.66, 0.025, 0xf4f4f4, 1, 0);
    done(k, ['head']);
    // ---- Control: auriculares con micrófono, lentes y credencial con cinta ----
    k = kit('control'); const hd = bat(k, 'head'), gray = 0x3a3f4a;
    hd.add(new THREE.TorusGeometry(0.68, 0.035, 5, 20, Math.PI), gray, 0, 0.06, -0.06, 1, 1.05, 1, 0, 0, 0, 0);
    for (const sx of [-1, 1]) { hd.cyl(sx * 0.66, 0.04, -0.06, 0.15, 0.15, 0.1, gray, 12, 0, 0, Math.PI / 2); hd.cyl(sx * 0.71, 0.04, -0.06, 0.11, 0.11, 0.02, 0x9b7fd0, 12, 0, 0, Math.PI / 2); }
    hd.box(-0.5, -0.14, 0.32, 0.03, 0.03, 0.55, gray, 0.6, 0.25); hd.sph(-0.3, -0.24, 0.56, 0.05, 0x1c1c1e, 1, 0);
    lenses(k, 0x23395d, glass(0xcfeaff, 0.35), false);
    b = bat(k, 'rig');
    for (const sx of [-1, 1]) b.box(sx * 0.12, 0.3, 0.63, 0.035, 0.42, 0.015, 0x9b7fd0, 0, -0.15, sx * 0.4);
    b.box(0, 0.02, 0.665, 0.2, 0.26, 0.02, 0xf4f4f4, 0, -0.12); b.box(0, 0.12, 0.672, 0.2, 0.05, 0.02, 0x6a2c91, 0, -0.12); b.box(-0.04, 0.0, 0.676, 0.07, 0.08, 0.01, 0xa56f3e, 0, -0.12); b.box(0.05, -0.02, 0.676, 0.06, 0.015, 0.01, 0x3a3f4a, 0, -0.12);
    for (let i = 0; i < 3; i++) b.cyl(0.26 + i * 0.05, 0.36, 0.58, 0.012, 0.012, 0.16, [0xe5484d, 0x1d6fb8, 0x1c1c1e][i], 5);
    done(k);
    // ---- Viajero: piluso con el Sol de Mayo (está en las dos banderas), cámara de fotos y parches de Uruguay y Argentina ----
    k = kit('viajero', { noHelmet: true }); const hv = bat(k, 'head'), cel = 0x75aadb, sol = 0xfcd116;
    hv.cyl(0, 0.36, -0.04, 0.44, 0.6, 0.36, 0xfbfbf8, 36); hv.cyl(0, 0.37, -0.04, 0.605, 0.615, 0.1, cel, 36); hv.cyl(0, 0.3, -0.04, 0.6, 0.86, 0.07, 0xf2f2ee, 36);
    hv.cyl(0, 0.42, 0.57, 0.07, 0.07, 0.03, sol, 10, Math.PI / 2, 0, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; hv.box(Math.cos(a) * 0.1, 0.42 + Math.sin(a) * 0.1, 0.575, 0.07, 0.022, 0.015, sol, 0, 0, a); }
    b = bat(k, 'rig');
    b.box(0.05, 0.22, 0.62, 0.05, 0.95, 0.025, 0x2b2d33, 0, -0.12, 0.62);                       // correa cruzada
    b.box(-0.2, -0.06, 0.68, 0.27, 0.18, 0.13, 0x1c1c1e, 0, -0.1); b.cyl(-0.2, -0.06, 0.77, 0.065, 0.07, 0.09, 0x3a3f4a, 10, Math.PI / 2 - 0.1, 0, 0); b.box(-0.29, 0.05, 0.68, 0.06, 0.035, 0.08, 0xd8dde3, 0, -0.1);
    for (const [y, c1, c2] of [[0.34, cel, 0xffffff], [0.16, 0xffffff, 0x0038a8]]) { b.box(0.3, y + 0.035, 0.625, 0.15, 0.035, 0.02, c1, 0.4, -0.2); b.box(0.3, y, 0.63, 0.15, 0.035, 0.02, c2, 0.4, -0.2); b.box(0.3, y - 0.035, 0.625, 0.15, 0.035, 0.02, c1, 0.4, -0.2); }
    done(k, ['head']);
    // ---- Arqueólogo: sombrero de ala ancha, pañuelo, chaleco con bolsillos, pincel y libreta ----
    k = kit('arqueologo', { noHelmet: true, noEmblem: true }); const ha = bat(k, 'head'), kh = 0xc9b07a;
    ha.cyl(0, 0.34, -0.04, 0.95, 0.95, 0.05, kh, 36); ha.cyl(0, 0.5, -0.04, 0.46, 0.55, 0.36, kh, 36); ha.cyl(0, 0.4, -0.04, 0.56, 0.56, 0.09, 0x5a3a22, 36);
    b = bat(k, 'rig');
    for (const sx of [-1, 1]) { b.box(sx * 0.27, 0.2, 0.61, 0.18, 0.16, 0.05, 0x9c835a, sx * 0.4); b.box(sx * 0.27, 0.27, 0.635, 0.19, 0.04, 0.02, 0x7d6a48, sx * 0.4); }
    b.add(new THREE.ConeGeometry(0.2, 0.3, 3), 0x2a9d8f, 0, 0.42, 0.56, 1, 1, 0.4, Math.PI, 0, 0, 0);   // pañuelo
    b.cyl(0.42, 0.05, 0.52, 0.025, 0.025, 0.42, 0xc98a3a, 5, 0.3, 0, -0.4); b.box(0.5, -0.14, 0.58, 0.07, 0.12, 0.05, 0x2a2420, 0.3);   // pincel
    b.box(-0.3, -0.08, 0.64, 0.2, 0.26, 0.04, 0x6b8f4e, -0.3); b.box(-0.3, -0.08, 0.665, 0.17, 0.22, 0.01, 0xf2e6c9, -0.3);   // libreta
    done(k, ['head']);
    // ---- Explorador de la selva: sombrero de paja, pañuelo rojo y morral ----
    k = kit('selva', { noHelmet: true }); const hsv = bat(k, 'head'), paja = 0xe8d9a8;
    hsv.cyl(0, 0.34, -0.04, 1.0, 1.0, 0.05, paja, 36); hsv.cyl(0, 0.48, -0.04, 0.48, 0.55, 0.3, paja, 36); hsv.cyl(0, 0.4, -0.04, 0.56, 0.56, 0.08, 0xd62828, 36);
    b = bat(k, 'rig');
    b.add(new THREE.ConeGeometry(0.24, 0.34, 3), 0xd62828, 0, 0.42, 0.56, 1, 1, 0.4, Math.PI, 0, 0, 0);
    b.box(0.05, 0.22, 0.62, 0.05, 0.95, 0.025, 0x7a5a32, 0, -0.12, -0.62); b.box(0.36, -0.12, 0.62, 0.32, 0.3, 0.16, 0x9a7a4a, -0.4); b.box(0.36, -0.01, 0.66, 0.33, 0.08, 0.12, 0x7a5a32, -0.4);
    done(k, ['head']);
    // ---- Liniero: linterna en el casco, arnés con mosquetón, guantes aislantes naranja y cinturón con herramientas ----
    k = kit('liniero'); const hl = bat(k, 'helm');
    hl.box(0, 0.12, 0.6, 0.2, 0.14, 0.1, 0x2b2d33); hl.add(new THREE.CylinderGeometry(0.06, 0.07, 0.04, 10), 0xfff3b0, 0, 0.12, 0.66, 1, 1, 1, Math.PI / 2, 0, 0, 0);
    hl.box(0, 0.12, 0.08, 1.12, 0.05, 0.05, 0x2b2d33);
    b = bat(k, 'rig');
    for (const sx of [-1, 1]) b.box(sx * 0.3, 0.18, 0.6, 0.07, 0.75, 0.03, 0xffc420, 0, 0, sx * 0.18);
    b.cyl(0, -0.3, 0, 0.71, 0.71, 0.1, 0x3a2a1c, 16); b.box(0.42, -0.38, 0.5, 0.16, 0.2, 0.12, 0x5a3a22, 0, -0.6); b.box(-0.42, -0.38, 0.5, 0.16, 0.2, 0.12, 0x5a3a22, 0, 0.6);
    b.box(0.44, -0.24, 0.55, 0.03, 0.18, 0.03, 0xb0b6bd, 0, -0.6); b.box(-0.4, -0.22, 0.56, 0.04, 0.16, 0.04, 0xd62828, 0, 0.6);
    b.add(new THREE.TorusGeometry(0.07, 0.018, 6, 12), 0xc9d1d9, 0, -0.3, 0.73, 1, 1, 1, 0, 0, 0, 0);
    for (const part of ['armL', 'armR']) { const gl = bat(k, part); gl.sph(0, -0.556, 0, 0.17, 0xff7a1a, 1, 1); gl.cyl(0, -0.46, 0, 0.15, 0.17, 0.14, 0xff7a1a, 10); }
    done(k);

    // ======== Trajes especiales (se habilitan desde el modo SuperCapi) ========
    const tex = (w, h, f) => canvasTex(w, h, f), std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75 }, o));
    const boots = (k, c, top) => { for (const part of ['legL', 'legR']) { const bb = bat(k, part); bb.cyl(0, -0.29, 0, 0.205, 0.215, 0.27, c, 12); bb.add(new THREE.SphereGeometry(0.225, 10, 7), c, 0, -0.436, 0.07, 1.05, 0.66, 1.55, 0, 0, 0, 0); if (top) bb.add(new THREE.TorusGeometry(0.205, 0.035, 5, 14), top, 0, -0.155, 0, 1, 1, 1, Math.PI / 2, 0, 0, 0); } };
    const cuffs = (k, c) => { for (const part of ['armL', 'armR']) bat(k, part).add(new THREE.TorusGeometry(0.15, 0.045, 5, 12), c, 0, -0.42, 0, 1, 1, 1, Math.PI / 2, 0, 0, 0); };
    // ---- Cowboy: sombrero de ala ancha con las alas levantadas, pañuelo, chaleco abierto con estrella, lazo, cartuchera y botas con espuelas ----
    k = kit('cowboy', { noHelmet: true, noVest: true }); const leather = 0x7a4a24, hatC = 0x8a5a2b, hh = bat(k, 'head');
    hh.cyl(0, 0.36, -0.03, 0.8, 0.8, 0.05, hatC, 20, -0.12, 0, 0);
    for (const sx of [-1, 1]) hh.box(sx * 0.72, 0.46, -0.03, 0.26, 0.05, 1.12, hatC, 0, 0, sx * 0.55);
    hh.cyl(0, 0.6, -0.06, 0.44, 0.52, 0.46, hatC, 14, -0.12, 0, 0);
    hh.add(new THREE.TorusGeometry(0.515, 0.045, 5, 18), 0x3a2414, 0, 0.42, -0.05, 1, 1, 1, Math.PI / 2 - 0.12, 0, 0, 0);
    b = bat(k, 'rig');
    b.add(new THREE.TorusGeometry(0.6, 0.075, 6, 20), 0xc1272d, 0, 0.52, 0, 1, 1, 0.94, Math.PI / 2, 0, 0, 0);
    b.add(new THREE.ConeGeometry(0.26, 0.42, 3), 0xc1272d, 0, 0.32, 0.62, 1, 1, 0.3, Math.PI + 0.25, 0, 0, 0);
    mesh(k, 'rig', new THREE.CylinderGeometry(0.66, 0.715, 0.72, 16, 1, true, 0.62, Math.PI * 2 - 1.24), std(leather, { side: THREE.DoubleSide }), 0, 0.14, 0).scale.z = 0.95;
    { const sh = new THREE.Shape(); for (let i = 0; i < 12; i++) { const r = i % 2 ? 0.055 : 0.13, a = i / 12 * Math.PI * 2; i ? sh.lineTo(Math.sin(a) * r, Math.cos(a) * r) : sh.moveTo(Math.sin(a) * r, Math.cos(a) * r); }
      mesh(k, 'rig', new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false }), std(0xffd23f, { metalness: 0.6, roughness: 0.35 }), -0.33, 0.3, 0.6, 0, -0.5, 0); }
    b.add(new THREE.TorusGeometry(0.665, 0.06, 6, 18), 0x4a2c14, 0, -0.32, 0, 1, 1, 0.96, Math.PI / 2, 0, 0, 0); b.box(0, -0.32, 0.66, 0.18, 0.13, 0.04, 0xd8dde3);
    b.box(0.6, -0.5, 0.2, 0.12, 0.34, 0.2, 0x5a3a22, 0, -0.5, 0.12); b.box(0.63, -0.3, 0.24, 0.08, 0.18, 0.1, 0x3a2414, 0, -0.5, -0.35); b.cyl(0.62, -0.43, 0.2, 0.035, 0.035, 0.3, 0x2b2d33, 6);   // cartuchera con el revólver guardado
    b.add(new THREE.TorusGeometry(0.17, 0.03, 5, 16), 0xd9c08a, -0.66, -0.34, 0.08, 1, 1, 1, 0, Math.PI / 2, 0, 0); b.add(new THREE.TorusGeometry(0.14, 0.03, 5, 16), 0xd9c08a, -0.68, -0.36, 0.1, 1, 1, 1, 0.3, Math.PI / 2, 0, 0);   // lazo enrollado
    boots(k, 0x6b4226, 0x3a2414);
    for (const part of ['legL', 'legR']) bat(k, part).add(new THREE.TorusGeometry(0.06, 0.018, 4, 8), 0xc9d1d9, 0, -0.42, -0.22, 1, 1, 1, 0, Math.PI / 2, 0, 0);
    done(k, ['head']);
    // ---- Capitán Voltio: súper héroe propio de la energía (capa amarilla, antiparras, insignia del rayo) ----
    k = kit('voltio', { noHelmet: true, noEmblem: true, noBands: true });
    lenses(k, 0xffc420, glass(0x2ed3c6, 0.6), true, 0.03);
    const bolt = tex(64, 64, (g) => { g.fillStyle = '#ffc420'; g.beginPath(); g.arc(32, 32, 31, 0, 7); g.fill(); g.fillStyle = '#0e6f6c'; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(37, 8); g.lineTo(18, 36); g.lineTo(31, 36); g.lineTo(26, 57); g.lineTo(46, 27); g.lineTo(33, 27); g.closePath(); g.fill(); });
    mesh(k, 'rig', new THREE.CircleGeometry(0.27, 20), std(0xffffff, { map: bolt, emissive: 0xffffff, emissiveMap: bolt, emissiveIntensity: 0.35 }), 0, 0.22, 0.655);
    b = bat(k, 'rig'); b.add(new THREE.TorusGeometry(0.665, 0.06, 6, 18), 0xffc420, 0, -0.32, 0, 1, 1, 0.96, Math.PI / 2, 0, 0, 0); b.box(0, -0.32, 0.67, 0.16, 0.14, 0.04, 0x0e6f6c);
    for (const sx of [-1, 1]) b.add(new THREE.SphereGeometry(0.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xffc420, sx * 0.6, 0.44, 0.04, 1.1, 0.6, 1, 0, 0, -sx * 0.5, 0);
    { const cg = new THREE.PlaneGeometry(1.4, 1.5, 6, 8); cg.translate(0, -0.75, 0); const a = cg.attributes.position; for (let i = 0; i < a.count; i++) { const u = -a.getY(i) / 1.5; a.setX(i, a.getX(i) * (0.6 + 0.4 * u)); }
      const cm = mesh(k, 'rig', cg, std(0xffc420, { side: THREE.DoubleSide, roughness: 0.6 }), 0, 0.55, -0.9, 0.12, 0, 0); this.capes.voltio = { m: cm, base: cg.attributes.position.array.slice(), len: 1.5 };
      const hem = mesh(k, 'rig', new THREE.BoxGeometry(1.41, 0.08, 0.03), std(0x0e6f6c), 0, -1.5, 0); cm.attach(hem); hem.position.set(0, -1.5, 0.01); hem.rotation.set(0, 0, 0); }
    cuffs(k, 0xffc420); boots(k, 0x0e6f6c, 0xffc420);
    done(k);
    // ---- Capi Hidrógeno: traje de piloto y mochila a hidrógeno verde (vuela con saltos en el aire) ----
    k = kit('hidrogeno', { noEmblem: true }); b = bat(k, 'rig');
    const h2 = tex(64, 64, (g) => { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(32, 32, 31, 0, 7); g.fill(); g.fillStyle = '#2bb673'; g.beginPath(); g.arc(32, 32, 27, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.font = '900 30px Nunito, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H₂', 32, 34); });
    mesh(k, 'rig', new THREE.CircleGeometry(0.19, 18), std(0xffffff, { map: h2 }), -0.3, 0.3, 0.6, 0, -0.5, 0);
    for (const sx of [-1, 1]) { b.cyl(sx * 0.25, 0.14, -0.98, 0.14, 0.14, 0.78, 0xf4f4f4, 12); b.sph(sx * 0.25, 0.53, -0.98, 0.14, 0x2bb673, 0.6); b.cyl(sx * 0.25, -0.3, -0.98, 0.09, 0.13, 0.12, 0x4a4f57, 10); b.box(sx * 0.25, 0.25, -1.12, 0.05, 0.4, 0.02, 0x2bb673); }
    b.box(0, 0.2, -0.86, 0.36, 0.1, 0.16, 0x9aa3ad); b.box(0, 0.42, 0.62, 0.3, 0.06, 0.04, 0x2bb673);
    for (const part of ['armL', 'armR']) bat(k, part).sph(0, -0.556, 0, 0.17, 0xe8ecf0, 1, 1);
    bat(k, 'helm').box(0, 0.16, 0.56, 0.62, 0.14, 0.08, 0x2ed3c6);   // visera de piloto
    boots(k, 0xe8ecf0, 0x2bb673);
    done(k);
    { const fm = new THREE.MeshBasicMaterial({ color: 0x9be7ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }); this.jetFlames = [];
      for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.55, 10), fm); f.rotation.x = Math.PI; f.position.set(sx * 0.25, -0.63, -0.98); f.visible = false; this.rig.add(f); this.jetFlames.push(f); } }
    // ---- Forzudo de circo: brazos enormes, malla a rayas con tirante, bigote enrulado y pesa ----
    k = kit('forzudo', { noHelmet: true, noVest: true, noBands: true, noEmblem: true, muscle: true });
    const rayas = tex(16, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#d62828'; g.fillRect(0, i * 8, 16, 8); } });
    mesh(k, 'rig', new THREE.CylinderGeometry(0.655, 0.715, 0.8, 18, 1, true), std(0xffffff, { map: rayas, side: THREE.DoubleSide }), 0, 0.1, 0).scale.z = 0.95;
    b = bat(k, 'rig'); b.box(-0.32, 0.52, 0.02, 0.14, 0.05, 1.28, 0xd62828, 0, 0, 0.32); b.add(new THREE.TorusGeometry(0.67, 0.07, 6, 18), 0x2b2d33, 0, -0.3, 0, 1, 1, 0.96, Math.PI / 2, 0, 0, 0); b.box(0, -0.3, 0.68, 0.22, 0.16, 0.04, 0xffd23f);
    { const mh = bat(k, 'head'), P = [[0.012, -0.112, 0.036], [0.10, -0.135, 0.046], [0.20, -0.135, 0.040], [0.285, -0.095, 0.028], [0.325, -0.03, 0.017], [0.30, 0.02, 0.008]]; for (const sx of [-1, 1]) mh.add(loft(P.map(([x, y, r]) => [sx * x, y, cabezaZ(x, y) + 0.022, r, r * 0.8]), { seg: 8, sub: 4 }), 0x1a1210, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0); }   // bigote de manubrio, apoyado en el hocico
    { const db = bat(k, 'armR'); db.cyl(0, -0.62, 0.12, 0.035, 0.035, 0.7, 0x9aa3ad, 8, 0, 0, Math.PI / 2); for (const sx of [-1, 1]) db.sph(sx * 0.33, -0.62, 0.12, 0.15, 0x1c1c1e, 1, 1); }
    for (const part of ['armL', 'armR']) { const bi = mesh(k, part, new THREE.SphereGeometry(0.2, 12, 8), this.furM, 0, -0.2, 0.02); bi.scale.set(1.05, 1.25, 1); }   // bíceps de forzudo
    for (const sx of [-1, 1]) { const pe = mesh(k, 'rig', new THREE.SphereGeometry(0.26, 12, 8), this.furM, sx * 0.3, 0.42, 0.42); pe.scale.set(1.1, 0.7, 0.55); }   // pecho inflado arriba de la malla
    cuffs(k, 0x2b2d33);
    done(k, ['head']);
    for (const key in K) for (const m of K[key].parts) m.visible = false;
    this.kitKey = 'clasico'; this.applyKit();
  }
  // Accesorios de fiesta (vestuario): antifaz, escarapela, gorro navideño, pañuelo criollo y farol
  buildAccessories(add, M) {
    const A = this.accs = {}, side = { side: THREE.DoubleSide };
    const mk = A.antifaz = new THREE.Group(); this.head.add(mk);
    { const q = telaAntifaz(); add(q.tela, M(0x7b2fa8, { side: THREE.DoubleSide, roughness: 0.55 }), 0, 0, 0, mk); add(q.aros, M(0xffd23f, { metalness: 0.4, roughness: 0.4 }), 0, 0, 0, mk);
      for (const [c, l, rx, rz] of [[0xe6007e, 0.62, -0.15, -0.62], [0x2ed3c6, 0.5, 0.05, -0.95], [0xffd23f, 0.42, -0.35, -0.35]]) { const f = add(new THREE.ConeGeometry(0.075, l, 7).scale(1, 1, 0.35).translate(0, l / 2, 0), M(c), 0.56, 0.2, 0.22, mk); f.rotation.set(rx, 0.5, rz); } }   // plumas al costado
    const es = A.escarapela = new THREE.Group(); es.position.set(0.04, 0.1, 0.72); this.rig.add(es);   // en el pecho; applyKit la apoya sobre la ropa que lleve
    { const L = [[0.17, 0x5aa9e6], [0.115, 0xffffff], [0.06, 0x5aa9e6]]; L.forEach(([r, c], i) => add(new THREE.CylinderGeometry(r, r, 0.014, 22).rotateX(Math.PI / 2), M(c), 0, 0, 0.01 + i * 0.01, es)); }
    for (const sx of [-1, 1]) { const t = add(new THREE.BoxGeometry(0.08, 0.22, 0.012), M(sx < 0 ? 0xffffff : 0x5aa9e6), sx * 0.06, -0.2, 0.004, es); t.rotation.z = sx * 0.28; }
    const go = A.gorro = new THREE.Group(); this.helm.add(go);   // va en lugar del casco
    { const q = gorroNavidad(); add(q.copa, M(0xd42a2a, { side: THREE.DoubleSide, roughness: 0.95 }), 0, 0, 0, go); add(q.blanco, M(0xf7f7f7, { roughness: 1 }), 0, 0, 0, go); }
    const pa = A.panuelo = new THREE.Group(); pa.position.set(0, 0.52, 0); this.rig.add(pa);   // sobre el borde del chaleco (Capi casi no tiene cuello)
    const ring = add(new THREE.TorusGeometry(0.635, 0.085, 8, 30), M(0xf4f7fb), 0, 0, 0, pa); ring.rotation.x = Math.PI / 2; ring.scale.y = 0.96;
    for (const [w, h, s, c] of [[0.44, 0.60, 0.012, 0xf4f7fb], [0.36, 0.49, 0.026, 0x3f8fd8]]) add(picoPanuelo(w, h, s), M(c, { side: THREE.DoubleSide }), 0, -0.06, 0, pa);   // celeste con guarda blanca, el pico baja por el pecho
    const fa = A.farol = new THREE.Group(); fa.position.set(0, -0.66, 0.12); this.armL.add(fa);
    const frame = M(0x26262b); add(new THREE.TorusGeometry(0.07, 0.015, 4, 10, Math.PI), frame, 0, -0.02, 0, fa);
    add(new THREE.BoxGeometry(0.2, 0.04, 0.2), frame, 0, -0.06, 0, fa); add(new THREE.BoxGeometry(0.2, 0.04, 0.2), frame, 0, -0.34, 0, fa);
    this.farolGlass = add(new THREE.BoxGeometry(0.15, 0.24, 0.15), new THREE.MeshStandardMaterial({ color: 0xfff1b8, emissive: 0xffc420, emissiveIntensity: 1.4 }), 0, -0.2, 0, fa);
    // Corona de Rey (Noche de Reyes): en lugar del casco, apoyada entre las orejas
    const co = A.corona = new THREE.Group(); this.helm.add(co);
    { const q = coronaRey(); add(q.oro, M(0xffd23f, { metalness: 0.55, roughness: 0.32, side: THREE.DoubleSide }), 0, 0, 0, co); add(q.forro, M(0xa3123a, { roughness: 0.9 }), 0, 0, 0, co); for (const [x, y, z, i] of q.joya) add(new THREE.SphereGeometry(0.036, 8, 6), M([0xd62828, 0x2ed3c6, 0x57e389][i % 3], { roughness: 0.2 }), x, y, z, co); }
    // Banderita uruguaya (Fiestas patrias): en la mano izquierda
    const bd = A.banderita = new THREE.Group(); bd.position.set(0, -0.6, 0.2); this.armL.add(bd);
    add(new THREE.CylinderGeometry(0.02, 0.02, 0.95, 5), M(0x8a6a3a), 0, 0.3, 0, bd);
    const uy = canvasTex(96, 64, (g, W, H) => { for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#1f4fae' : '#ffffff'; g.fillRect(0, i * H / 9, W, H / 9 + 1); } g.fillStyle = '#ffffff'; g.fillRect(0, 0, W * 0.38, H * 5 / 9); g.fillStyle = '#fcd116'; g.beginPath(); g.arc(W * 0.19, H * 2.5 / 9, 9, 0, 7); g.fill(); });
    add(new THREE.PlaneGeometry(0.5, 0.33), new THREE.MeshStandardMaterial({ map: uy, side: THREE.DoubleSide }), -0.26, 0.6, 0, bd);
    // Lentes de laboratorio (Semana de la Ciencia): antiparras transparentes con goma turquesa y correa
    const le = A.lentes = new THREE.Group(); this.head.add(le);
    { const q = gafas({ r: 0.16, grosor: 0.026, correa: 0.03, tapa: 1 }); add(q.marco, M(0x2ed3c6, { side: THREE.DoubleSide }), 0, 0, 0, le); add(q.cristal, new THREE.MeshStandardMaterial({ color: 0xcff4ff, transparent: true, opacity: 0.34, roughness: 0.05, metalness: 0.2 }), 0, 0, 0, le); }
    for (const k in A) A[k].visible = false;
  }
  setAura(on) { this.aura = !!on; }
  setAccessory(k) { for (const key in this.accs) this.accs[key].visible = key === k; this.accKey = k; this.applyKit(); }
  // Objetos de los festejos de cada misión
  buildProps(scene, add, M) {
    const P = this.props = {}, dark = M(0x15151f, { metalness: 0.5, roughness: 0.2 });
    // lentes de sol (Cosecha de Sol)
    const sh = P.shades = new THREE.Group(); this.head.add(sh);
    { const q = gafas({ r: 0.15, grosor: 0.028, seg: 24 }); add(q.marco, M(0xe6007e, { roughness: 0.4 }), 0, 0, 0, sh); add(q.cristal, dark, 0, 0, 0, sh); }
    // bandera a cuadros de largada (Circuito Verde Urbano)
    const fl = P.flag = new THREE.Group(); fl.position.set(0, -0.6, 0.08); this.armR.add(fl);
    add(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 5), M(0xdddddd), 0, -0.35, 0, fl);
    const ck = document.createElement('canvas'); ck.width = 64; ck.height = 44; const cx = ck.getContext('2d'); for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) { cx.fillStyle = (x + y) % 2 ? '#111' : '#fff'; cx.fillRect(x * 11, y * 11, 11, 11); }
    const ct = new THREE.CanvasTexture(ck); ct.colorSpace = THREE.SRGBColorSpace; ct.magFilter = THREE.NearestFilter;
    this.flagCloth = add(new THREE.PlaneGeometry(0.62, 0.42), new THREE.MeshStandardMaterial({ map: ct, side: THREE.DoubleSide, roughness: 0.9 }), 0, -0.75, 0.32, fl); this.flagCloth.rotation.y = Math.PI / 2;
    // lamparita LED (Ciudad que Ahorra)
    const bu = P.bulb = new THREE.Group(); bu.position.set(0, -0.7, 0); this.armR.add(bu);
    add(new THREE.SphereGeometry(0.17, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6c8, emissiveIntensity: 2.2 }), 0, -0.24, 0, bu); add(new THREE.CylinderGeometry(0.08, 0.09, 0.14, 8), M(0xb6bec7, { metalness: 0.6 }), 0, -0.05, 0, bu);
    // paraguas (Sudestada)
    const um = P.umbrella = new THREE.Group(); um.position.set(0, -0.6, 0); this.armR.add(um);
    add(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 5), M(0x3a3230), 0, -0.55, 0, um);
    this.umbTop = add(new THREE.ConeGeometry(0.85, 0.38, 8, 1, true), new THREE.MeshStandardMaterial({ color: 0xe6007e, side: THREE.DoubleSide, flatShading: true, roughness: 0.7 }), 0, -1.25, 0, um); this.umbTop.rotation.x = Math.PI;
    // cometa (Vientos en la Cuchilla): vive en el mundo, atada a la mano de Capi
    const kt = P.kite = new THREE.Group(); scene.add(kt);
    const tri = (pts, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })); kt.add(m); };
    tri([0, 1.1, 0, 0.75, 0, 0, 0, 0, 0], 0xffc420); tri([0, 1.1, 0, -0.75, 0, 0, 0, 0, 0], 0xe6007e); tri([0, -0.9, 0, 0.75, 0, 0, 0, 0, 0], 0x6a2c91); tri([0, -0.9, 0, -0.75, 0, 0, 0, 0, 0], 0x2ed3c6);
    this.kiteTail = []; for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.02), new THREE.MeshBasicMaterial({ color: [0xffc420, 0xe6007e, 0x2ed3c6, 0x6a2c91, 0xffffff][i] })); scene.add(b); this.kiteTail.push(b); }
    this.kiteLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); this.kiteLine.frustumCulled = false; scene.add(this.kiteLine);
    for (const k in P) P[k].visible = false; this.kiteTail.forEach(b => { b.visible = false; }); this.kiteLine.visible = false;
  }
  // festejo propio de cada misión
  celebrateFor(key, t = 3.6) {
    const prop = { viento: 'kite', rio: 'splash', sol: 'shades', urbano: 'flag', ahorro: 'bulb', tormenta: 'umbrella' }[key] || null;
    this.cele = t; this.celeT = 0; this.celeProp = prop; if (!prop) this.celeKind = ((this.celeKind || 0) + 1) % 4;
    if (prop === 'flag') { this.audio.honk(); setTimeout(() => this.audio.honk(), 700); }
    if (prop === 'splash') this.audio.splash(1.4);
  }

  setLed(level, good) {
    const n = Math.round(clamp(level, 0, 1) * 5);
    this.leds.forEach((l, i) => { l.material.emissive.set(good ? 0x4dffa0 : level < 0.4 ? 0xff7a4d : 0xffc93c); l.material.emissiveIntensity = i < n ? 2.2 : 0.05; });
  }
  setOutfit(o) { this.mats.helmet.color.set(o.helmet); this.mats.vest.color.set(o.vest); this.mats.band.color.set(o.band); this.mats.band.emissive.set(o.band).multiplyScalar(0.7); this.kitKey = o.kit || 'clasico'; this.applyKit(); }
  // Muestra las piezas propias del atuendo y esconde lo que tapan (casco, chaleco, bandas)
  applyKit() {
    const K = this.kits; if (!K) return; const k = K[this.kitKey] || K.clasico, hat = this.accKey === 'gorro' || this.accKey === 'corona', ojos = this.deSol || this.accKey === 'lentes' || this.accKey === 'antifaz';   // un solo par de anteojos a la vez
    for (const key in K) for (const m of K[key].parts) m.visible = key === this.kitKey && !(hat && m.userData.hat) && !(ojos && m.userData.gafas);
    if (this.accs) for (const q of ['lentes', 'antifaz']) this.accs[q].visible = this.accKey === q && !this.deSol;
    const helmetOff = k.noHelmet || hat;
    if (this.accKey === 'escarapela' && this.accs) this.apoya(this.accs.escarapela, k);
    for (const m of this.helmetParts) m.visible = !helmetOff; for (const r of this.rims) r.visible = !helmetOff;
    this.vestM.visible = !k.noVest; for (const b of this.bands) b.visible = !k.noVest && !k.noBands; this.emblem.visible = !k.noVest && !k.noEmblem;
    // con botas o guantes puestos, los dedos quedan adentro (y el pelo de esa parte también)
    const bota = ['hidro', 'cowboy', 'voltio', 'hidrogeno'].includes(this.kitKey), guante = ['biomasa', 'liniero', 'hidrogeno'].includes(this.kitKey);
    for (const D of this.dedos) { if (!D.pelo) break; const tapa = D.mano ? guante : bota; for (const g of [D.m.geometry, D.pelo.geometry]) g.setDrawRange(0, tapa ? D.n0 : Infinity); D.unas.visible = !tapa; D.pelo.scale.setScalar(tapa ? 0.001 : 1); }
    for (const a of [this.armL, this.armR]) a.scale.set(k.muscle ? 1.35 : 1, k.muscle ? 1.1 : 1, k.muscle ? 1.35 : 1);
  }
  // apoya la escarapela sobre lo que tenga en el pecho (chaleco, camisa o poncho)
  apoya(e, k) {
    const R = this.rayP || (this.rayP = new THREE.Raycaster()), O = new THREE.Vector3(), D = new THREE.Vector3(0, 0, -1), L = k.parts.filter(m => m.parent === this.rig).concat(k.noVest ? [] : this.vestM); let z = 0.66;
    this.root.updateMatrixWorld(true); D.transformDirection(this.rig.matrixWorld); for (const [x, y] of [[0, 0], [-0.13, 0], [0.13, 0], [0, 0.13], [0, -0.13], [0.11, -0.2], [-0.11, -0.2]]) { R.set(this.rig.localToWorld(O.set(e.position.x + x, e.position.y + y, 2)), D); const h = R.intersectObjects(L, false)[0]; if (h) z = Math.max(z, this.rig.worldToLocal(h.point).z); } e.position.z = z + 0.008;
  }
  // gestos que elige el jugador (botón Gestos o tecla X): se cortan apenas Capi se mueve
  gesture(k) { if (!this.grounded || this.swimming || this.cele > 0 || this.busy > 0) return false; this.gest = { k, t: 0, dur: { saludo: 2.8, baile: 4.6, festejo: 2.6, aplauso: 2.8, susto: 0.95, piensa: 2.4, uf: 1.5, puno: 0.75, no: 1.1 }[k] || 2.5 }; this.idleAct = null; this.idleT = 0;
    if (k === 'festejo') this.audio.cheer && this.audio.cheer(0.6); return true; }
  celebrate(t = 2.4) { this.cele = t; this.celeProp = null; this.celeKind = ((this.celeKind || 0) + 1) % 4; this.celeT = 0; }
  work(t = 1.2) { this.busy = t; }
  red() { return this.pos.x > 1000 ? this.navV : this.nav; }   // la grilla de caminos: la del mapa o la del destino de la Gira donde está
  // vuelve a buscar el camino desde donde está ahora (algo lo desvió, o quedó del otro lado de un cerco)
  rehace(max) { const G = this.goto, p = this.pos; if (!G || !G.path || this.bote || (G.re || 0) >= max) return; const P = this.red().find(p.x, p.z, G.x, G.z); G.re = (G.re || 0) + 1; if (P && P.length) { G.path = P; G.pi = 0; this.stuckAll = this.stuck = this.detour = 0; } }
  // Navegación automática hacia un punto: usa la grilla A* si está disponible
  navigate(x, z, r = 0.6, done = null) {
    const n = this.red(), path = n && !this.bote && n.dentro(x, z) && n.dentro(this.pos.x, this.pos.z) ? n.find(this.pos.x, this.pos.z, x, z) : null;
    if (this.bote) { const p2 = this.bote.ruta(x, z); if (p2) { const u = p2[p2.length - 1]; if (Math.hypot(u.x - x, u.z - z) > 3) { x = u.x; z = u.z; } this.goto = { x, z, r: Math.max(r, 2.4), done, path: p2, pi: 0 }; return; } }   // por agua
    this.goto = { x, z, r, done, path, pi: 0 };
  }
  teleport(x, z) { if (this.bote) this.bote.soltar(); this.huellas.wet = 0; this.pos.set(x, this.world.groundAt(x, z), z); this.vel.set(0, 0, 0); this.vy = 0; this.goto = null; this.swimming = false; this.grounded = true; }

  update(dt, inp) {
    const w = this.world, p = this.pos;
    this.t += dt; this.cele = Math.max(0, this.cele - dt); this.busy = Math.max(0, this.busy - dt); this.dash = Math.max(0, this.dash - dt);
    const locked = inp.locked || this.busy > 0; this.talking = !!inp.talking;
    let wx = 0, wz = 0;
    if (!locked) {
      if (inp.mx || inp.mz) {
        this.goto = null;
        const fx = -Math.sin(inp.yaw), fz = -Math.cos(inp.yaw), rx = Math.cos(inp.yaw), rz = -Math.sin(inp.yaw);
        wx = fx * inp.mz + rx * inp.mx; wz = fz * inp.mz + rz * inp.mx;
        const l = Math.hypot(wx, wz); if (l > 1) { wx /= l; wz /= l; }
      } else if (this.goto) {
        const dx = this.goto.x - p.x, dz = this.goto.z - p.z, d = Math.hypot(dx, dz);
        if (d < (this.goto.r || 0.6)) { const cb = this.goto.done; this.goto = null; if (cb) cb(); }
        else {
          const gp = this.goto.path; let tx = this.goto.x, tz = this.goto.z;
          if (gp) { const sigue = i => { const q = gp[i], d = Math.hypot(q.x - p.x, q.z - p.z); if (this.bote) return d < 4.5; if (d >= 1.0) return false; const n = this.red(), z = gp[i + 1]; return d < 0.4 || n.los(n.idx(p.x, p.z), n.idx(z.x, z.z)); };   // corta la esquina solo si desde ahí ve el punto que sigue: si no, le erraba a la entrada de los muelles
            while (this.goto.pi < gp.length - 1 && sigue(this.goto.pi)) this.goto.pi++; if (this.goto.pi < gp.length) { tx = gp[this.goto.pi].x; tz = gp[this.goto.pi].z; if (this.goto.pi === gp.length - 1 && Math.hypot(tx - p.x, tz - p.z) < 0.5) this.goto.pi++; } }
          const ex = tx - p.x, ez = tz - p.z, el = Math.hypot(ex, ez) || 1;
          wx = ex / el; wz = ez / el;
          if (this.detour > 0) { this.detour -= dt; if (this.detour <= 0 && gp) { const n = this.red(), q = gp[Math.min(this.goto.pi, gp.length - 1)]; if (!n.los(n.idx(p.x, p.z), n.idx(q.x, q.z))) this.rehace(6); } const a = this.side * 1.3, c = Math.cos(a), s = Math.sin(a), tx = wx * c - wz * s; wz = wx * s + wz * c; wx = tx; }
        }
      }
    } else if (inp.locked) this.goto = null;

    if (this.bote) {   // a bordo de la lancha solar: maneja ella (lancha.js)
      if (inp.jump && !locked) this.bote.bocina();
      const prev = this.state; this.bote.mover(Math.max(dt, 1e-4), wx, wz); this.swimming = false; this.grounded = true; this.vy = 0; this.state = this.cele > 0 ? S.CELEBRATE : S.IDLE;
      this.animate(dt, 0, p.y, w.waterAt(p.x, p.z), prev); this.root.position.copy(p); this.root.rotation.y = this.heading; return;
    }
    const wl = w.waterAt(p.x, p.z);
    let speed = this.swimming ? 6.8 : 11.5; if (this.dash > 0) speed *= 2.0;
    const acc = this.swimming ? 4 : this.grounded ? 14 : 5;
    this.vel.x = damp(this.vel.x, wx * speed, acc, dt); this.vel.z = damp(this.vel.z, wz * speed, acc, dt);
    if (inp.jump && !locked) {
      if (this.swimming) { if (this.dash <= 0) { this.dash = 0.55; this.fx.splash(p.x, wl + 0.1, p.z, 10); this.audio.splash(0.5); } }
      else if (this.grounded) { this.vy = 11.2; this.grounded = false; this.audio.jump(); }
      else if (this.kitKey === 'hidrogeno' && this.h2 > 0) { const alto = p.y - this.world.groundAt(p.x, p.z); this.vy = Math.max(this.vy, alto < 12 ? 9.5 : 3); this.h2--; this.thrust = 0.65; this.audio.jump(); }   // mochila a hidrógeno: cada salto en el aire es un impulso
    }
    if (this.grounded || this.swimming) this.h2 = 4;
    // Movimiento horizontal con prueba de pendiente/escalón
    const tryMove = (dx, dz) => {
      const nx = clamp(p.x + dx, BND.minX + 1, BND.maxX - 1), nz = clamp(p.z + dz, BND.minZ + 1, BND.maxZ - 1), dist = Math.hypot(nx - p.x, nz - p.z);
      if (dist < 1e-6) return false;
      const g = w.groundAt(nx, nz, p.y), rise = g - p.y;
      if ((this.grounded || this.swimming) && rise > 0.7 && rise / dist > 2.4) return false;
      if (!this.grounded && !this.swimming && rise > 0.25) return false;
      p.x = nx; p.z = nz; return true;
    };
    const mx = this.vel.x * dt, mzz = this.vel.z * dt, ox = p.x, oz = p.z;
    if (!tryMove(mx, mzz)) { if (!tryMove(mx, 0)) tryMove(0, mzz); }
    w.resolve(p, 0.55, p.y);
    const moved = Math.hypot(p.x - ox, p.z - oz), want = Math.hypot(mx, mzz);
    // Navegación automática: si choca, rodea el obstáculo alternando el lado; si no hay caso, abandona
    if (this.goto) {
      if (this.goto !== this.lastGoto) { this.lastGoto = this.goto; this.stuck = 0; this.stuckAll = 0; this.detour = 0; this.side = 1; }
      if (want > 1e-4 && moved < want * 0.35) { this.stuck += dt; this.stuckAll += dt; if (this.stuck > 0.1 && this.detour <= 0) { this.side = -this.side; this.detour = 0.7; this.stuck = 0; } 
        if (this.stuckAll > 0.9) this.rehace(6);   // el camino era de otro lugar: se calcula de nuevo desde donde está
        if (this.stuckAll > 2.2) this.goto = null; }
      else this.stuck = 0;
    }
    // Vertical: suelo, salto, agua
    const g = w.groundAt(p.x, p.z, p.y), wl2 = w.waterAt(p.x, p.z), deep = g < wl2 - 1.2, floatY = wl2 - 1.1;
    if (this.swimming) {
      if (!deep) { this.swimming = false; this.grounded = true; p.y = Math.max(g, p.y); this.huellas.mojar(7); }   // sale goteando
      else { p.y = damp(p.y, floatY + Math.sin(this.t * 2.4) * 0.05, 8, dt); this.vy = 0; }
    }
    if (!this.swimming) {
      if (this.grounded) {
        if (deep && p.y <= floatY + 0.4) { this.swimming = true; this.grounded = false; this.fx.splash(p.x, wl2 + 0.1, p.z, 18); this.audio.splash(1); }
        else if (g < p.y - 0.9) { this.grounded = false; this.vy = 0; }
        else p.y = g > p.y ? g : damp(p.y, g, 25, dt);
      } else {
        this.vy -= 30 * dt; p.y += this.vy * dt;
        if (deep && p.y <= floatY) { this.swimming = true; p.y = floatY - 0.3; this.fx.splash(p.x, wl2 + 0.1, p.z, 22); this.audio.splash(1); }
        else if (p.y <= g && this.vy <= 0) { p.y = g; this.grounded = true; if (this.vy < -3.5) { this.landSq = clamp(-this.vy / 13, 0.35, 1); this.huellas.land(p.x, p.z); } if (this.vy < -7) { this.fx.puff(p.x, g + 0.15, p.z, 9, g < wl2 ? 0xffffff : 0xd9c9a3); this.audio.land(); } this.vy = 0; }
      }
    }
    const sp = Math.hypot(this.vel.x, this.vel.z);
    if (sp > 0.6) this.heading += angDiff(this.heading, Math.atan2(this.vel.x, this.vel.z)) * Math.min(1, dt * 12);
    if (inp.face != null && sp < 0.6) this.heading += angDiff(this.heading, inp.face) * Math.min(1, dt * 10);
    // Estado
    const prev = this.state;
    this.state = this.swimming ? S.SWIM : this.cele > 0 && this.grounded ? S.CELEBRATE : this.busy > 0 || inp.working ? S.INTERACT : !this.grounded ? S.JUMP : sp > 1 ? S.RUN : S.IDLE;
    // Estela en V al nadar
    if (this.swimming && sp > 1.5 && Math.random() < 40 * dt) {
      const hx = Math.sin(this.heading), hz = Math.cos(this.heading);
      for (const s of [-1, 1]) { const r = Math.random(), q = Math.random() - 0.5, l = 0.5 + q * 0.5, v = 1.0 + Math.random() * 0.9; this.fx.soft.emit(p.x - hx * l + hz * s * (0.38 + q * 0.2), wl2 + 0.07, p.z - hz * l - hx * s * (0.38 + q * 0.2), hz * s * v - hx * 0.4, 0, -hx * s * v - hz * 0.4, 0.8 + r * 0.9, 0.07 + r * r * 0.12, 0.12 + r * 0.26, 0xffffff, 0.34 + 0.4 * (1 - r), 0, 0.6); }   // espuma suelta, no un cordón blanco
    }
    this.animate(dt, sp, g, wl2, prev); this.huellas.update(dt, this);
    // llamitas y vapor de agua de la mochila a hidrógeno
    if (this.jetFlames) { const on = this.kitKey === 'hidrogeno' && (this.thrust || 0) > 0; if (this.thrust > 0) this.thrust -= dt;
      for (const f of this.jetFlames) { f.visible = on; if (on) f.scale.set(1, 0.7 + Math.random() * 0.6, 1); }
      if (on && Math.random() < 30 * dt) { const hx = Math.sin(this.heading), hz = Math.cos(this.heading); this.fx.soft.emit(p.x - hx * 0.95 + (Math.random() - 0.5) * 0.5, p.y + 0.3, p.z - hz * 0.95 + (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.6, -2.5, (Math.random() - 0.5) * 0.6, 0.8, 0.25, 0.9, 0xffffff, 0.6, -1, 1.5); } }
    // aura eléctrica (efecto especial): chispas turquesas y amarillas que suben alrededor de Capi
    if (this.aura && Math.random() < 45 * dt) { const a = Math.random() * 6.283, r = 0.75 + Math.random() * 0.3, y = p.y + 0.3 + Math.random() * 1.9; this.fx.glow.emit(p.x + Math.cos(a) * r, y, p.z + Math.sin(a) * r, -Math.sin(a) * 1.2, 1.4 + Math.random(), Math.cos(a) * 1.2, 0.45 + Math.random() * 0.3, 0.22, 0.04, Math.random() < 0.6 ? 0x2ed3c6 : 0xffd23f, 1, -1, 1); }
    if (this.aura && Math.random() < 1.2 * dt) this.fx.sparks(p.x + (Math.random() - 0.5), p.y + 1 + Math.random(), p.z + (Math.random() - 0.5), 6, 0x9be7ff);
    this.root.position.copy(p); this.root.rotation.y = this.heading;
  }

  animate(dt, sp, ground, wl, prev) {
    const j = this.j, t = this.t, st = this.state;
    let legL = 0, legR = 0, armL = 0, armR = 0, armLz = 0.12, armRz = -0.12, tilt = 0, roll = 0, headX = 0, lift = 0, sy = 1, spin = 0, flip = 0;
    let cL = null, cR = null, kL = 0.05, kR = 0.05, gL = 0, gR = 0, ex = 0, ey = 0, ez = 0, suelo = true;   // codos, rodillas, giro de los brazos y columna. Codo en null: se dobla solo, según cuánto levanta el brazo
    let headY = 0; if (st !== S.IDLE || this.talking || this.dancing || this.flinch > 0) { this.idleT = 0; this.idleAct = null; if (this.gest && st !== S.IDLE) this.gest = null; }
    this.wrench.visible = st === S.INTERACT; this.beltWrench.visible = !this.wrench.visible; this.tablet.visible = st === S.INTERACT;
    if (st === S.RUN) {
      const before = this.phase; this.phase += sp * dt * 1.25;
      if (Math.floor(before / Math.PI) !== Math.floor(this.phase / Math.PI)) {
        const wade = ground < wl, hard = this.world.groundAt(this.pos.x, this.pos.z) - this.world.terrainAt(this.pos.x, this.pos.z) > 0.05;
        this.audio.step(wade ? 'agua' : hard ? 'hormigon' : 'pasto');
        this.huellas.step(this.pos.x, this.pos.z, this.heading, Math.floor(this.phase / Math.PI) % 2 ? 1 : -1);
        if (wade) { this.fx.splash(this.pos.x, wl + 0.05, this.pos.z, 4); this.huellas.mojar(3); }
        else if (sp > 5) this.fx.puff(this.pos.x - Math.sin(this.heading) * 0.4, this.pos.y + 0.12, this.pos.z - Math.cos(this.heading) * 0.4, 2, hard ? 0xd9d3c4 : 0xcdbb8c, 0.5);
      }
      const s = Math.sin(this.phase), k = clamp(sp / 11, 0.3, 1);
      const co = Math.cos(this.phase); kL = 0.10 + k * (0.10 + 1.15 * Math.max(0, -co)); kR = 0.10 + k * (0.10 + 1.15 * Math.max(0, co)); legL = s * 0.92 * k - 0.16 * k; legR = -s * 0.92 * k - 0.16 * k;
      cL = 0.35 + k * (1.0 - s * 0.35); cR = 0.35 + k * (1.0 + s * 0.35); armL = (0.42 - s * 0.95) * k; armR = (0.42 + s * 0.95) * k; armLz = 0.14; armRz = -0.14; gL = 0.22 * k; gR = -0.22 * k;
      lift = Math.abs(co) * 0.10 * k; roll = s * 0.05; tilt = 0.10 * k; ex = 0.09 * k; ey = s * 0.20 * k; ez = -s * 0.05; headX = -0.12 + Math.sin(this.phase * 2) * 0.04;
    } else if (st === S.JUMP) {
      legL = -0.5; legR = 0.35; armL = armR = -2.3; armLz = 0.5; armRz = -0.5; suelo = false; { const u = smooth(-4, 6, this.vy); kL = lerp(0.35, 1.25, u); kR = lerp(0.30, 0.55, u); legL = lerp(-0.45, -0.95, u); legR = lerp(-0.2, 0.15, u); cL = cR = lerp(0.9, 0.3, u); ex = lerp(0.12, -0.10, u); } sy = 1 + clamp(this.vy * 0.018, -0.14, 0.24);   // se estira al subir y se achata al caer, bien de dibujo animado
      tilt = clamp(-this.vy * 0.012, -0.2, 0.25);
    } else if (st === S.SWIM) {
      tilt = 1.12; headX = -0.95; lift = 0; const s = Math.sin(t * (6 + sp * 0.5));
      legL = s * 0.6 - 0.1; legR = -s * 0.6 - 0.1; kL = 0.45 + Math.max(0, Math.cos(t * (6 + sp * 0.5))) * 0.6; kR = 0.45 + Math.max(0, -Math.cos(t * (6 + sp * 0.5))) * 0.6; suelo = false; armL = -1.7 + s * 0.7; armR = -1.7 - s * 0.7; cL = 0.55 - s * 0.45; cR = 0.55 + s * 0.45; ez = s * 0.06; ex = -0.12; roll = Math.sin(t * 2.2) * 0.05;
      // estela en el agua
      if (Math.random() < (4 + sp * 2.2) * dt) { const bx = this.pos.x - Math.sin(this.heading) * (0.5 + Math.random() * 0.6), bz = this.pos.z - Math.cos(this.heading) * (0.5 + Math.random() * 0.6); this.fx.soft.emit(bx + (Math.random() - 0.5) * 0.7, wl + 0.06, bz + (Math.random() - 0.5) * 0.7, 0, 0.04, 0, 1.0 + Math.random() * 0.5, 0.16, 0.75, 0xffffff, 0.3, 0, 1); }
    } else if (st === S.INTERACT) {
      armR = -0.95 + Math.sin(t * 16) * 0.12; cR = 0.75 - Math.sin(t * 16 + 0.6) * 0.35; armL = -0.45; cL = 0.95; armLz = 0.05; gL = 0.35; kL = kR = 0.22; ex = 0.10; headX = 0.12 + Math.sin(t * 5) * 0.08; tilt = 0.08;
      if (Math.random() < 14 * dt) { const hx = Math.sin(this.heading), hz = Math.cos(this.heading); this.fx.sparks(this.pos.x + hx * 0.9, this.pos.y + 1.5, this.pos.z + hz * 0.9, 2, 0xffd23f); }
    } else if (st === S.CELEBRATE) {
      const ck = this.celeKind || 0, ct = this.celeT = (this.celeT || 0) + dt, pr = this.celeProp;
      if (pr === 'kite') { armR = -2.3 + Math.sin(t * 3) * 0.15; armRz = -0.2; armL = -0.5; headX = -0.45; lift = Math.abs(Math.sin(ct * 3)) * 0.08; }
      else if (pr === 'splash') { const u = (ct * 1.1) % 1; lift = Math.sin(u * Math.PI) * 1.6; flip = u * Math.PI * 2; armL = armR = -2.6; legL = legR = -0.6; if (Math.random() < 9 * dt) this.fx.splash(this.pos.x + (Math.random() - 0.5) * 2.4, this.pos.y + 0.1, this.pos.z + (Math.random() - 0.5) * 2.4, 8); }
      else if (pr === 'shades') { armR = -2.1; armRz = -0.9; armL = -0.2; armLz = 0.7; headX = -0.1; roll = Math.sin(ct * 2.4) * 0.08; lift = Math.abs(Math.sin(ct * 4.8)) * 0.12; if (Math.random() < 6 * dt) this.fx.glow.emit(this.pos.x + (Math.random() - 0.5) * 1.6, this.pos.y + 2 + Math.random(), this.pos.z + (Math.random() - 0.5) * 1.6, 0, 1, 0, 0.6, 0.35, 0.05, 0xffe066, 1, 0, 1); }
      else if (pr === 'flag') { armR = -2.7 + Math.sin(ct * 9) * 0.35; armRz = -0.3; armL = -0.4; lift = Math.abs(Math.sin(ct * 6)) * 0.3; headX = -0.2; }
      else if (pr === 'bulb') { armR = -3.05; armRz = -0.1; armL = -0.6; armLz = 0.4; headX = -0.4; lift = Math.abs(Math.sin(ct * 3)) * 0.15; }
      else if (pr === 'umbrella') { armR = -2.55; armRz = -0.15; armL = -0.4; spin = ct * 2.2; lift = Math.abs(Math.sin(ct * 4.4)) * 0.18; }
      else if (pr === 'aspas') { const a = ct * 7; armL = armR = -Math.PI / 2; armL = -a; armR = -a - Math.PI; armLz = 0.25; armRz = -0.25; lift = Math.abs(Math.sin(ct * 5)) * 0.14; headX = -0.2; }   // los brazos giran como un molino
      else if (pr === 'fuerza') { const u = Math.sin(ct * 3.2) > 0 ? 1 : 0; armL = armR = u ? -1.55 : -2.7; armLz = u ? 1.45 : 0.7; armRz = -armLz; cL = cR = u ? 1.75 : 0.25; ex = u ? 0.10 : -0.08; kL = kR = u ? 0.45 : 0.05; sy = u ? 0.95 : 1.05; lift = u ? 0 : 0.1; headX = -0.12; roll = Math.sin(ct * 1.6) * 0.07; }   // muestra los músculos
      else if (pr === 'robot') { const q = Math.floor(ct * 5) % 4; armL = [-1.5, -1.5, -0.2, -2.7][q]; armR = [-0.2, -2.7, -1.5, -1.5][q]; armLz = 0.3; armRz = -0.3; cL = [1.5, 1.5, 0.1, 0.1][q]; cR = [0.1, 0.1, 1.5, 1.5][q]; kL = q % 2 ? 0.6 : 0.1; kR = q % 2 ? 0.1 : 0.6; roll = q < 2 ? 0.12 : -0.12; spin = [0, 0.35, 0, -0.35][q]; lift = q % 2 ? 0.08 : 0; if (Math.random() < 6 * dt) this.fx.sparks(this.pos.x + (Math.random() - 0.5) * 1.4, this.pos.y + 1.4 + Math.random(), this.pos.z + (Math.random() - 0.5), 2, 0x8fe3ff); }   // baile eléctrico
      else if (pr === 'director') { armL = -1.7 + Math.sin(ct * 6.2) * 0.7; armR = -1.7 + Math.sin(ct * 6.2) * 0.7; armLz = 0.55 + Math.cos(ct * 3.1) * 0.45; armRz = -armLz; cL = cR = 0.7 - Math.cos(ct * 6.2) * 0.5; kL = kR = 0.2 + Math.max(0, -Math.sin(ct * 6.2)) * 0.4; headX = -0.1 + Math.sin(ct * 6.2) * 0.1; lift = Math.max(0, Math.sin(ct * 6.2)) * 0.1; roll = Math.sin(ct * 3.1) * 0.06; }   // dirige la orquesta
      else if (ck === 1) {          // giro con los dos brazos arriba
        lift = Math.abs(Math.sin(ct * 6)) * 0.45; armL = armR = -2.8; armLz = 0.35; armRz = -0.35; spin = ct * 9; headX = -0.2;
      } else if (ck === 2) {   // bailecito: brazos alternados y balanceo
        const s2 = Math.sin(ct * 9); armL = -1.6 - s2 * 1.1; armR = -1.6 + s2 * 1.1; armLz = 0.5; armRz = -0.5; roll = s2 * 0.2; lift = Math.abs(s2) * 0.25; legL = s2 * 0.3 - 0.2; legR = -s2 * 0.3 - 0.2; kL = 0.35 + s2 * 0.35; kR = 0.35 - s2 * 0.35; cL = 1.0 + s2 * 0.6; cR = 1.0 - s2 * 0.6; ez = -s2 * 0.12; ey = s2 * 0.15; headX = -0.1;
      } else if (ck === 3) {   // salto mortal
        const u = (ct * 1.25) % 1; lift = Math.sin(u * Math.PI) * 1.5; flip = u * Math.PI * 2; armL = armR = -1.6; cL = cR = 1.3 * Math.sin(u * Math.PI); legL = legR = -1.3 * Math.sin(u * Math.PI); kL = kR = 1.45 * Math.sin(u * Math.PI); ex = 0.3 * Math.sin(u * Math.PI);
      } else {                 // salto con el puño en alto
        { const h = Math.abs(Math.sin(t * 7.5)); lift = h * 0.7; kL = 0.5 + h * 0.8; kR = 0.75 - h * 0.45; legL = -0.25 - h * 0.35; legR = -0.35 + h * 0.35; } armR = -2.9; cR = 0.15; armRz = -0.25; armL = 0.1; cL = 1.45; gL = 0.4; headX = -0.25; sy = 1 + Math.sin(t * 15) * 0.04;
      }
    } else if (this.gest) {   // gesto elegido por el jugador
      const G = this.gest, a = G.t += dt;
      if (G.k === 'saludo') { const hop = Math.max(0, Math.sin(Math.min(a, 0.45) / 0.45 * Math.PI)); lift = hop * 0.35; armR = -1.75; armRz = -1.25; cR = 1.35; gR = 0.15 + Math.sin(a * 11) * 0.55; armL = -0.1; ez = -0.05; headX = -0.12; roll = Math.sin(a * 5.5) * 0.06; }
      else if (G.k === 'baile') { const s2 = Math.sin(a * 6.1), s3 = Math.sin(a * 3.05); armL = -1.2 - s2 * 0.9; armR = -1.2 + s2 * 0.9; armLz = 0.6; armRz = -0.6; roll = s3 * 0.22; lift = Math.abs(s2) * 0.22; legL = s3 * 0.35 - 0.2; legR = -s3 * 0.35 - 0.2; kL = 0.40 + s2 * 0.35; kR = 0.40 - s2 * 0.35; cL = 1.0 + s2 * 0.6; cR = 1.0 - s2 * 0.6; ez = -s3 * 0.14; ey = s2 * 0.18; headX = -0.15 + Math.sin(a * 12.2) * 0.06; spin = Math.sin(a * 1.5) * 0.6;
        if (Math.random() < 3 * dt) this.fx.glow.emit(this.pos.x + (Math.random() - 0.5) * 1.8, this.pos.y + 1.5 + Math.random(), this.pos.z + (Math.random() - 0.5) * 1.8, 0, 0.8, 0, 1, 0.3, 0.05, [0xffd23f, 0x2ed3c6, 0xff8fab][Math.floor(Math.random() * 3)], 1, -0.2, 1); }
      else if (G.k === 'festejo') { { const h = Math.abs(Math.sin(a * 7.5)); lift = h * 0.7; kL = 0.5 + h * 0.8; kR = 0.75 - h * 0.45; legL = -0.25 - h * 0.35; legR = -0.35 + h * 0.35; } armR = -2.9; cR = 0.15; armRz = -0.25; armL = 0.1; cL = 1.45; gL = 0.4; headX = -0.25; sy = 1 + Math.sin(a * 15) * 0.04;
        if (Math.random() < 8 * dt) this.fx.sparks(this.pos.x + (Math.random() - 0.5), this.pos.y + 2.6, this.pos.z + (Math.random() - 0.5), 3, 0xffd23f); }
      else if (G.k === 'aplauso') { const c = Math.sin(a * 13), shut = c > 0.85; armL = armR = -0.95; cL = cR = 0.65; armLz = -0.12 + (0.5 - c * 0.5) * 0.32; armRz = -armLz; gL = 0.55 + c * 0.22; gR = -gL; kL = kR = 0.12 + Math.abs(Math.sin(a * 6.5)) * 0.12; headX = -0.05 + Math.sin(a * 6.5) * 0.04; lift = Math.abs(Math.sin(a * 6.5)) * 0.05;
        if (shut && !G.clap) { G.clap = true; this.audio.noise && this.audio.noise(0.05, 0.1, 'bandpass', 1900, 1.2); } if (c < 0.5) G.clap = false; }
      else if (G.k === 'susto') { const u = smooth(0, 0.07, a) * (1 - smooth(0.55, 0.95, a)); lift = Math.sin(clamp(a / 0.32, 0, 1) * Math.PI) * 0.55; armL = armR = -2.7 * u; armLz = 0.12 + 0.5 * u; armRz = -armLz; cL = cR = 0.3 + 0.5 * u; kL = kR = 0.05 + 0.8 * u; legL = legR = -0.4 * u; ex = -0.12 * u; tilt = -0.12 * u; headX = -0.1 * u; sy = 1 + 0.12 * u; }
      else if (G.k === 'piensa') { const u = smooth(0, 0.3, a) * (1 - smooth(2, 2.4, a)); armR = -1.55 * u; cR = 0.3 + 0.75 * u; armRz = -0.1 + 0.30 * u; gR = -0.35 * u; armL = -0.25 * u; cL = 0.3 + 1.1 * u; gL = 0.9 * u; armLz = 0.12 - 0.1 * u; ex = 0.05 * u; ez = 0.06 * u; headX = 0.06 * u + Math.sin(a * 5) * 0.03; headY = 0.25 * u; roll = 0.05 * u; }
      else if (G.k === 'uf') { const u = smooth(0, 0.25, a) * (1 - smooth(1.15, 1.5, a)); armR = -2.55 * u; armRz = (0.5 - Math.sin(clamp((a - 0.3) / 0.6, 0, 1) * Math.PI) * 0.7) * u; armL = -0.2; headX = -0.18 * u; sy = 1 - 0.05 * u; }
      else if (G.k === 'puno') { const u = smooth(0, 0.12, a) * (1 - smooth(0.45, 0.75, a)); armR = -2.3 * u + Math.sin(a * 24) * 0.12 * u; cR = 0.3 + 0.9 * (1 - smooth(0.12, 0.3, a)) * u; armRz = -0.2; armL = 0.15 * u; cL = 0.3 + 1.2 * u; gL = 0.4 * u; kL = 0.05 + 0.5 * u; legL = -0.3 * u; lift = Math.sin(clamp(a / 0.4, 0, 1) * Math.PI) * 0.28; headX = -0.12 * u; }
      else if (G.k === 'no') { const u = 1 - smooth(0.8, 1.1, a); headY = Math.sin(a * 17) * 0.42 * u; headX = 0.12 * u; armL = armR = -0.55 * u; cL = cR = 0.3 + 0.8 * u; gL = -0.5 * u; gR = 0.5 * u; armLz = 0.12 + 0.25 * u; armRz = -armLz; ey = -headY * 0.25; }
      if (a > G.dur) this.gest = null;
    } else if (this.dancing) {   // baile de candombe en la ceremonia final
      const s2 = Math.sin(t * 6.1), s3 = Math.sin(t * 3.05); armL = -1.2 - s2 * 0.9; armR = -1.2 + s2 * 0.9; armLz = 0.6; armRz = -0.6; roll = s3 * 0.22; lift = Math.abs(s2) * 0.22; legL = s3 * 0.35 - 0.2; legR = -s3 * 0.35 - 0.2; kL = 0.40 + s2 * 0.35; kR = 0.40 - s2 * 0.35; cL = 1.0 + s2 * 0.6; cR = 1.0 - s2 * 0.6; ez = -s3 * 0.14; ey = s2 * 0.18; headX = -0.15 + Math.sin(t * 12.2) * 0.06; spin = Math.sin(t * 1.5) * 0.5;
    } else if (this.talking) {   // discurso: gesticula con los brazos y asiente
      // va cambiando de ademán: abre los brazos, señala, se toca el pecho, marca con la mano, se encoge de hombros
      const H = this.habla = this.habla || { k: 0, t: 0, d: 1.6 }; H.t += dt; if (H.t > H.d) { H.t = 0; H.d = 1.3 + Math.random() * 1.3; H.k = (H.k + 1 + Math.floor(Math.random() * 4)) % 5; }
      const co = Math.sin(t * 7.2) * 0.14, a = H.t, en = smooth(0, 0.3, a); headX = Math.sin(t * 5.3) * 0.05 - 0.05; sy = 1 + Math.sin(t * 7.2) * 0.010; roll = Math.sin(t * 1.7) * 0.020; ez = Math.sin(t * 1.7) * 0.03; ex = 0.02 + Math.sin(t * 2.6) * 0.02; headY = Math.sin(t * 0.9) * 0.10;
      if (H.k === 0) { armL = -0.60 + co; armR = -0.60 - co; armLz = 0.35; armRz = -0.35; cL = 0.95 - co; cR = 0.95 + co; gL = -0.55; gR = 0.55; headX -= 0.04; }
      else if (H.k === 1) { armR = -1.60 + co * 0.8; cR = 0.12 + Math.max(0, co) * 1.5; armRz = -0.10; armL = 0.20; cL = 1.45; gL = 0.95; armLz = 0.45; tilt = 0.03; ex = 0.07; ey = -0.12; headX += 0.05; }
      else if (H.k === 2) { armL = -0.55 + co * 0.2; cL = 1.25 * en + 0.2; gL = 1.0 * en; armLz = 0.05; armR = -0.35 + co; cR = 0.8; gR = 0.4; armRz = -0.25; headX += 0.08 * en; ez += 0.05; }
      else if (H.k === 3) { armR = -1.15 + Math.sin(t * 7.2) * 0.12; cR = 0.95 - Math.sin(t * 7.2 + 0.7) * 0.45; armRz = -0.20; armL = -0.2; cL = 0.7; armLz = 0.25; headX += Math.sin(t * 7.2) * 0.04; }
      else { const u = smooth(0, 0.25, a) * (1 - smooth(H.d - 0.35, H.d, a)); armL = armR = -0.45 * u; armLz = 0.12 + 0.35 * u; armRz = -armLz; cL = cR = 0.3 + 1.05 * u; gL = -0.8 * u; gR = 0.8 * u; ex = -0.04 * u; lift = 0.03 * u; headY = 0.22 * u; roll += 0.09 * u; }
    } else {
      sy = 1 + Math.sin(t * 2.2) * 0.010; headX = Math.sin(t * 0.7) * 0.04; ez = Math.sin(t * 0.55) * 0.025; ex = 0.015 + Math.sin(t * 2.2) * 0.012; { const pe = smooth(-0.35, 0.35, Math.sin(t * 0.37)); kL = 0.03 + 0.20 * pe; kR = 0.23 - 0.20 * pe; legL = -kL * 0.5; legR = -kR * 0.5; roll = (pe - 0.5) * 0.035; }   // reparte el peso de una pata a la otra
      // ratos de espera: un mate, un saludo, una estirada o mirar alrededor
      this.idleT = (this.idleT || 0) + dt;
      if (!this.idleAct && this.idleT > 6.5) { this.idleAct = ['mate', 'saludo', 'estirar', 'mirar', 'mate', 'pie', 'bostezo'][Math.floor(Math.random() * 7)]; this.idleA = 0; }
      const A = this.idleAct, a = A ? (this.idleA += dt) : 0;
      if (A === 'mate') {          // dos sorbos de mate, con el termo bajo el brazo
        const c = a % 3.2, up = smooth(0.2, 0.9, c) * (1 - smooth(2.4, 3.0, c)); armR = lerp(-0.6, -2.35, up); armRz = lerp(-0.15, 0.42, up); headX = -0.12 * up; armL = -0.55; armLz = 0.5;
        if (a > 6.4) this.idleAct = null;
      } else if (A === 'saludo') { armR = -1.75; armRz = -1.25; cR = 1.35; gR = 0.15 + Math.sin(a * 11) * 0.5; headX = -0.08; roll = Math.sin(a * 5.5) * 0.05; if (a > 2.6) this.idleAct = null; }
      else if (A === 'estirar') { const u = smooth(0, 0.6, a) * (1 - smooth(1.9, 2.5, a)); armL = armR = -3.0 * u; armLz = 0.12 + 0.18 * u; armRz = -0.12 - 0.18 * u; cL = cR = 0.3 * (1 - u); ex = -0.16 * u; ez = Math.sin(a * 2.4) * 0.10 * u; sy = 1 + 0.07 * u; headX = -0.3 * u; if (a > 2.6) this.idleAct = null; }
      else if (A === 'pie') { legR = -Math.max(0, Math.sin(a * 9)) * 0.35; kR = 0.05; legL = 0; kL = 0.03; armL = armR = 0.25; armLz = 0.75; armRz = -0.75; cL = cR = 1.45; gL = 1.25; gR = -1.25; headX = Math.sin(a * 4.5) * 0.05; if (a > 2.4) this.idleAct = null; }   // golpecitos con el pie, manos en la cintura
      else if (A === 'bostezo') { const u = smooth(0, 0.7, a) * (1 - smooth(1.8, 2.4, a)); headX = -0.45 * u; armR = -2.2 * u; armRz = -0.3 * u; armL = -0.3 * u; sy = 1 + 0.05 * u; if (a > 2.5) this.idleAct = null; }   // bostezo con la mano en la boca
      else if (A === 'mirar') { headY = Math.sin(a * 1.8) * 0.75 * smooth(0, 0.5, a) * (1 - smooth(3.0, 3.6, a)); if (a > 3.6) this.idleAct = null; }
      else { this.sniff -= dt; if (this.sniff < 0.6) headX = -0.16 + Math.sin(t * 22) * 0.05; if (this.sniff < 0) this.sniff = 3 + Math.random() * 4; }
      if (!this.idleAct && A) this.idleT = Math.random() * 3;
    }
    if (this.ojo && !this.idleAct) { headY += this.ojo.y * 0.72; headX += this.ojo.x * 0.8; }   // mira lo que está pasando
    const mt = this.idleAct === 'mate'; if (this.mate) { this.mate.visible = mt; this.termo.visible = mt; }
    this.landSq = Math.max(0, (this.landSq || 0) - dt * 3.5); if (this.landSq > 0 && this.grounded) { sy *= 1 - 0.16 * this.landSq; kL = Math.max(kL, 1.25 * this.landSq); kR = Math.max(kR, 1.25 * this.landSq); if (st !== S.RUN) { legL = -kL * 0.5; legR = -kR * 0.5; } ex += 0.18 * this.landSq; }
    if (this.flinch > 0 && (st === S.IDLE || st === S.RUN)) { this.flinch -= dt; armL = armR = -2.2; armLz = 0.45; armRz = -0.45; cL = cR = 1.35; gL = 0.5; gR = -0.5; kL = kR = 0.5; ex = 0.12; headX = 0.25; }   // se cubre de los teros
    // objetos de festejo
    const PR = st === S.CELEBRATE ? this.celeProp : null;
    for (const k in this.props) this.props[k].visible = PR === k; if ((PR === 'shades') !== !!this.deSol) { this.deSol = PR === 'shades'; this.applyKit(); }
    this.kiteTail.forEach(b => { b.visible = PR === 'kite'; }); this.kiteLine.visible = PR === 'kite';
    if (PR === 'flag') this.flagCloth.rotation.y = Math.PI / 2 + Math.sin(t * 11) * 0.35;
    if (PR === 'umbrella') this.umbTop.rotation.y += dt * 3;
    if (PR === 'bulb') { const p = this.pos; this.fx.glow.sprite(p.x, p.y + 3.4, p.z, 2.6, 0xfff2a8, 0.7 + 0.2 * Math.sin(t * 9)); }
    if (PR === 'kite') {
      const p = this.pos, k = this.props.kite, hx = Math.sin(this.heading), hz = Math.cos(this.heading), kx = p.x - hx * 4 + Math.sin(t * 0.9) * 1.2, ky = p.y + 7.5 + Math.sin(t * 1.7) * 0.7, kz = p.z - hz * 4 + Math.cos(t * 0.7) * 1.2;
      k.position.set(kx, ky, kz); k.rotation.set(0.25 * Math.sin(t * 2.1), this.heading, 0.35 * Math.sin(t * 1.3));
      this.kiteTail.forEach((b, i) => { b.position.set(kx + Math.sin(t * 3 + i) * 0.25, ky - 1.2 - i * 0.42, kz + Math.cos(t * 2.5 + i) * 0.2); b.rotation.z = Math.sin(t * 5 + i) * 0.6; });
      const a = this.kiteLine.geometry.attributes.position; a.setXYZ(0, p.x + hz * 0.7, p.y + 2.6, p.z - hx * 0.7); a.setXYZ(1, kx, ky - 0.9, kz); a.needsUpdate = true;
    }
    // codos: si nadie dijo cuánto, se doblan solos según lo levantado que esté el brazo, y el hombro compensa la mitad
    const solo = q => 0.30 + 0.45 * smooth(0.3, 1.4, -q) * (1 - 0.6 * smooth(1.9, 2.8, -q)), co2 = (q, c) => c == null ? [q + solo(q) * 0.5, solo(q)] : [q, c], [aL, dL] = co2(armL, cL), [aR, dR] = co2(armR, cR); let dobla = 1; armL = aL; armR = aR;
    if (this.kitKey === 'gaucho' && this.cele <= 0) dobla = 0.4;   // abajo del poncho no hay lugar para el codo
    const r = 16;
    j.legL = damp(j.legL, legL, r, dt); j.legR = damp(j.legR, legR, r, dt); j.armL = damp(j.armL, armL, r, dt); j.armR = damp(j.armR, armR, r, dt);
    j.armLz = damp(j.armLz, armLz, r, dt); j.armRz = damp(j.armRz, armRz, r, dt); j.tilt = damp(j.tilt, tilt, 9, dt); j.roll = damp(j.roll, roll, r, dt);
    j.headX = damp(j.headX, headX, 10, dt); j.lift = damp(j.lift, lift, 22, dt); j.sy = damp(j.sy, sy, 14, dt);
    j.cL = damp(j.cL ?? 0.3, dL * dobla, 15, dt); j.cR = damp(j.cR ?? 0.3, dR * dobla, 15, dt); j.kL = damp(j.kL || 0, kL, 18, dt); j.kR = damp(j.kR || 0, kR, 18, dt); j.gL = damp(j.gL || 0, gL, 14, dt); j.gR = damp(j.gR || 0, gR, 14, dt);
    j.ex = damp(j.ex || 0, ex, 9, dt); j.ey = damp(j.ey || 0, ey, 14, dt); j.ez = damp(j.ez || 0, ez, 9, dt);
    this.legL.rotation.x = j.legL; this.legR.rotation.x = j.legR; this.armL.rotation.set(j.armL, j.gL, -j.armLz); this.armR.rotation.set(j.armR, j.gR, -j.armRz);
    this.esq.pon({ cL: j.cL, cR: j.cR, kL: j.kL, kR: j.kR, x: j.ex, y: j.ey, z: j.ez });
    // con los pies en el piso, la cadera va a la altura justa para que el pie más bajo apoye: no flota ni se hunde
    j.base = damp(j.base ?? 1, suelo && !flip ? this.esq.apoyo(j.tilt, j.sy) : 1, suelo ? 30 : 10, dt);
    this.rig.rotation.x = j.tilt + flip; this.rig.rotation.y = spin; this.rig.rotation.z = j.roll; this.rig.position.y = j.base + j.lift; this.rig.scale.set(1 / Math.sqrt(j.sy), j.sy, 1 / Math.sqrt(j.sy));
    this.esq.panza(dt, this.pos.y + this.rig.position.y, sp, Math.sin(t * 2.2) * 0.012);
    j.headY = damp(j.headY || 0, headY, 6, dt); this.head.rotation.x = j.headX - j.ex * 0.8; this.head.rotation.y = j.headY - j.ey * 0.9; this.head.rotation.z = -j.roll * 1.4 - j.ez * 0.8;   // la cabeza se mantiene mirando al frente
    // Orejas móviles y parpadeo
    const ew = Math.sin(t * 9) * (Math.sin(t * 0.9) > 0.75 ? 0.35 : 0.04) + (st === S.RUN ? Math.sin(this.phase * 2) * 0.12 : 0);
    this.ears[0].rotation.z = 0.25 + ew; this.ears[1].rotation.z = -0.25 - ew;
    // párpados: parpadeo rápido, ojos achinados de contento, caídos al bostezar; la mirada salta de a poco
    this.blink -= dt; if (this.blink < 0) this.blink = Math.random() < 0.18 ? 0.34 : 2 + Math.random() * 3; const bl = this.blink < 0.15 ? Math.sin(this.blink / 0.15 * Math.PI) : 0;
    const feliz = st === S.CELEBRATE || this.dancing || (this.gest && !['aplauso', 'susto', 'no', 'piensa', 'uf'].includes(this.gest.k)) ? 1 : this.talking ? 0.12 : 0, sue = this.idleAct === 'bostezo' ? smooth(0.2, 0.8, this.idleA) * (1 - smooth(1.9, 2.4, this.idleA)) : this.flinch > 0 ? 1 : 0;
    j.feliz = damp(j.feliz || 0, feliz, 8, dt); j.sue = damp(j.sue || 0, sue, 10, dt); const cierra = Math.max(bl, j.sue * 0.9);
    for (const [up, lo] of this.lids) { up.rotation.x = lerp(-0.62 + 0.10 * j.feliz, 0.92, cierra); lo.rotation.x = Math.PI + lerp(0.80, 0.18, Math.max(j.feliz * 0.62, cierra * 0.7)); }
    const G = this.mira = this.mira || { x: 0, y: 0, t: 0 }; if ((G.t -= dt) < 0) { G.t = 0.7 + Math.random() * 2.2; const q = Math.random() < 0.45; G.x = q ? 0 : (Math.random() - 0.5) * 0.5; G.y = q ? 0 : (Math.random() - 0.5) * 0.22; }
    if (this.ojo) { G.x = this.ojo.y * 0.3; G.y = this.ojo.x * 0.35; G.t = Math.max(G.t, 0.2); }
    j.mx = damp(j.mx || 0, G.x + (headY - j.headY) * 0.5, 22, dt); j.my = damp(j.my || 0, G.y, 22, dt); for (const e of this.eyes) { e.rotation.y = j.mx; e.rotation.x = j.my; }
    // boca: sílabas al hablar, bostezo grande y sonrisa abierta al festejar
    const sil = this.talking ? Math.max(0, 0.30 * Math.sin(t * 16.5) + 0.22 * Math.sin(t * 10.3 + 1) + 0.14) * (Math.sin(t * 2.3) > -0.82 ? 1 : 0.1) : 0; j.boca = damp(j.boca || 0, Math.max(sil * 0.85, j.sue * (this.idleAct === 'bostezo' ? 0.62 : 0), this.gest && this.gest.k === 'susto' ? 0.6 : 0, j.feliz > 0.5 && feliz === 1 ? 0.26 : 0), 26, dt); this.jaw.rotation.x = j.boca;
    if (this.mPel) this.mPel.userData.u.uViento.value = t;
    // atuendos con partes móviles: el molinito del casco y la capa del Guardián
    const spd = Math.hypot(this.vel.x, this.vel.z);
    if (this.kitKey === 'eolico' && this.kitRotor) this.kitRotor.rotation.z -= dt * (5 + spd * 2.5);
    const capa = this.capes && this.capes[this.kitKey];
    if (capa) {
      const c = capa, a = c.m.geometry.attributes.position, fl = Math.min(1, spd / 7), LEN = c.len || 1.55;
      c.m.rotation.x = damp(c.m.rotation.x, 0.12 + fl * 0.75 + (this.vy > 1 ? 0.3 : 0), 6, dt);
      for (let i = 0; i < a.count; i++) { const y = c.base[i * 3 + 1], x = c.base[i * 3], u = -y / LEN; a.setZ(i, -Math.sin(u * 4 - t * (4 + fl * 6) + x * 1.5) * 0.09 * u * (0.6 + fl)); }
      a.needsUpdate = true;
    }
  }
}
