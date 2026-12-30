// El Centro de Control en 3D: el día se construye hora por hora con cubos, uno por cada energía. A la izquierda, el embalse con su
// palanca; a la derecha, la batería; por la ventana, la ciudad y el cielo de esa hora. Las reglas están en despacho-sim.js y arcade.js.
import * as THREE from 'three';
import { clamp, damp } from './util.js';
import { Lote, C, letrero, letra, cartelFondo } from './kit.js';
import { mat, malla, luzM, prende } from './maniobras.js';
import { luzDia } from './taller.js';
import { demand, wind, sun, pct, BIO, WATER, BATE } from './despacho-sim.js';

const X0 = -3.3, W1 = 8 / 24, Y0 = 1.95, K = 0.0168, CO = { bio: 0x7fb84f, viento: 0x7fd4ff, sol: 0xffd23f, agua: 0x2f8df0, bat: 0x57e389, fosil: 0xff5040 }, TX = -5.3, BX = 5.95, YA = 1.35, HA = 3.9;
const LEY = [['Biomasa', CO.bio], ['Viento', CO.viento], ['Sol', CO.sol], ['Agua', CO.agua], ['Batería', CO.bat], ['Fósil', CO.fosil]];
const rotulo = (o, w, h, x, y, z, args, res = 80) => { const q = letrero(w, h, (g, W, H, a, b, c) => { cartelFondo(g, W, H, 0x0f2140, 0.26); if (b == null) return letra(g, a, W / 2, H * 0.55, H * 0.68, W * 0.9, '#fff7e6'); g.textAlign = 'center'; g.textBaseline = 'middle'; letra(g, a, W / 2, H * 0.27, H * 0.36, W * 0.92, '#c9d8f2', 'Nunito', '900'); letra(g, b, W / 2, H * 0.68, H * 0.58, W * 0.92, c || '#fff7e6'); }, { vivo: 1, res, args }); q.position.set(x, y, z); o.add(q); return q; };

export function despacho(R, o, F) {
  const E = R.E, L = R.L; F.caja(8.9, 5.5, 0.5, C.noche, 0.7, 4.05, -0.6, { r: 0.3 }); F.caja(9.4, 6.0, 0.4, C.crema, 0.7, 4.05, -0.85, { r: 0.4 }); F.caja(13.4, 0.5, 2.6, 0x3d4f86, 0.3, 0.26, 0, { r: 0.2 }); F.caja(8.2, 0.1, 0.5, C.crema, 0.7, Y0 - 0.06, -0.1, { r: 0.04 });
  for (let mw = 60; mw <= 240; mw += 60) F.caja(8.1, 0.02, 0.02, 0x3a5490, 0.7, Y0 + mw * K, -0.33, { r: 0.005, sg: 1 });
  // un cubo por hora y por energía: el pronóstico se ve transparente y lo que ya pasó, macizo
  const g = new THREE.BoxGeometry(W1 * 0.86, 1, 0.42).translate(0, 0.5, 0), M = new THREE.Matrix4(), hacer = (c, op) => { const m = new THREE.InstancedMesh(g, op ? new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false }) : mat(c, { emissive: c, emissiveIntensity: 0.32 }), 24); m.frustumCulled = false; m.castShadow = !op; if (op) m.renderOrder = 2; o.add(m); return m; };
  const pon = (m, i, y, h) => { M.makeScale(1, Math.max(0.0001, h * K), 1); M.setPosition(X0 + (i + 0.5) * W1, Y0 + y * K, -0.1); m.setMatrixAt(i, M); }, real = {}, previo = {}; for (const k of ['bio', 'viento', 'sol', 'agua', 'bat', 'fosil']) real[k] = hacer(CO[k]); for (const k of ['bio', 'viento', 'sol']) previo[k] = hacer(CO[k], 0.3);
  const H = Array.from({ length: 24 }, () => null);
  // la demanda: un tubo blanco que hay que alcanzar
  const P = []; for (let h = 0; h <= 24; h += 0.5) P.push(new THREE.Vector3(X0 + h * W1, Y0 + demand(h) * K, 0.2)); malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 120, 0.055, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, 0, 0, o, false);
  const cur = malla(new THREE.BoxGeometry(0.06, 4.3, 0.06), new THREE.MeshBasicMaterial({ color: 0xff8fab }), 0, Y0 + 2.1, 0.24, o, false), astro = malla(new THREE.SphereGeometry(0.24, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd23f }), 0, Y0 + 4.08, 0.24, o, false);
  for (const h of [0, 6, 12, 18, 24]) { const t = letrero(0.8, 0.36, (q, W, Hh) => letra(q, h + ' h', W / 2, Hh * 0.55, Hh * 0.92, W, '#c9d8f2', 'Nunito', '900')); t.position.set(X0 + h * W1 + (h ? h === 24 ? -0.2 : 0 : 0.14), Y0 - 0.32, 0.02); o.add(t); }
  const ley = letrero(8.3, 0.42, (q, W, Hh) => { q.font = `900 ${Hh * 0.7}px Nunito, sans-serif`; const an = LEY.map(([n]) => q.measureText(n).width + Hh * 0.82), sep = (W - 4 - an.reduce((a, b) => a + b, 0)) / (LEY.length - 1); let x = 2; LEY.forEach(([n, c], i) => { q.fillStyle = '#' + c.toString(16).padStart(6, '0'); q.beginPath(); q.roundRect(x, Hh * 0.18, Hh * 0.64, Hh * 0.64, Hh * 0.14); q.fill(); q.textAlign = 'left'; q.textBaseline = 'middle'; q.font = `900 ${Hh * 0.7}px Nunito, sans-serif`; q.fillStyle = '#fff7e6'; q.fillText(n, x + Hh * 0.8, Hh * 0.54); x += an[i] + sep; }); }, { res: 84 }); ley.position.set(0.7, 6.4, -0.32); o.add(ley);
  const ren = rotulo(o, 1.95, 1.0, X0 + 1.05, 5.5, 0.34, ['RENOVABLE', '100 %', '#57e389']);
  // el embalse y la palanca
  F.caja(2.0, 0.3, 1.7, C.crema, TX, YA - 0.15, 0, { r: 0.12 }); F.caja(0.22, HA + 0.2, 1.5, C.crema, TX - 0.95, YA + HA / 2, 0, { r: 0.08 }); F.caja(0.22, HA + 0.2, 1.5, C.crema, TX + 0.95, YA + HA / 2, 0, { r: 0.08 }); malla(new THREE.BoxGeometry(1.7, HA, 0.05), mat(0x24407c), TX, YA + HA / 2, -0.72, o, false);
  const agua = malla(new THREE.BoxGeometry(1.66, 1, 1.3).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x3aa6f0, roughness: 0.12, transparent: true, opacity: 0.88 }), TX, YA, 0, o, false), cae = malla(new THREE.BoxGeometry(0.5, 0.9, 0.3), new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.85 }), TX, 0.75, 0.9, o, false);
  F.caja(0.22, HA, 0.16, 0x14284e, TX, YA + HA / 2, 0.82, { r: 0.08 }); for (let i = 0; i <= 10; i += 5) F.caja(0.6, 0.06, 0.1, C.crema, TX, YA + 0.25 + i * (HA - 0.5) / 10, 0.84, { r: 0.02 }); const pal = new Lote(o); pal.caps(0.24, 0.9, C.sol, 0, 0, 0, { rz: Math.PI / 2 }); pal.esf(0.42, C.nar, 0, 0, 0.1); pal.fin(); const ra = rotulo(o, 2.15, 1.0, TX, YA + HA + 0.62, 0.3, ['EMBALSE', '100 %', '#9be7ff']), rt = rotulo(o, 2.15, 0.5, TX, 0.5, 1.32, ['TURBINA 30 %']);
  // la batería
  F.caja(1.9, 0.3, 1.7, C.crema, BX, YA - 0.15, 0, { r: 0.12 }); F.caja(1.6, HA + 0.1, 1.2, 0x24345f, BX, YA + HA / 2, -0.12, { r: 0.2 }); F.caja(0.7, 0.3, 0.7, C.gris, BX, YA + HA + 0.16, -0.12, { r: 0.1 }); const ce = Array.from({ length: 10 }, (_, i) => malla(new THREE.BoxGeometry(1.24, 0.28, 0.3), luzM(CO.bat), BX, YA + 0.3 + i * 0.366, 0.46, o, false)), rb = rotulo(o, 2.0, 1.0, BX, YA + HA + 0.62, 0.5, ['BATERÍA', '35 %', '#57e389']);
  const bo = [['CARGAR', -1], ['REPOSO', 0], ['DESCARGAR', 1]].map(([n, m], i) => { const G = new THREE.Group(); G.position.set(0.7 + (i - 1) * 2.72, 0.86, 1.1); o.add(G); const a = luzM(C.sol); malla(new THREE.BoxGeometry(2.5, 0.92, 0.5), a, 0, 0, 0, G); const t = letrero(2.4, 0.66, (q, W, Hh) => letra(q, n, W / 2, Hh * 0.55, Hh * 0.82, W * 0.94, '#0f2140')); t.position.z = 0.27; G.add(t); return { G, a, m }; });
  let nt = 0, v = '', hu = 0;
  const palanca = (y, son) => { const q = Math.round(clamp((y - YA - 0.25) / (HA - 0.5), 0, 1) * 10) / 10; if (q !== L.lever) { L.lever = q; if (son) L.m.audio.click(); } };
  const lug = (px, py, me) => { const p = me.punto(px, py); return p && [(p[0] - 280) * 0.022, (262 - p[1]) * 0.022 + 1]; };
  return {
    cap: [-7.35, 1.9],
    toque(l, px, py, me) { const q = lug(px, py, me); if (!q) return; const [x, y] = q; if (y < 1.5 && x > -3.8 && x < 5.2) { l.mode = clamp(Math.round((x - 0.7) / 2.72), -1, 1); l.m.audio.click(); } else if (x < -3.7) { this.dedo = true; palanca(y, true); } },
    arrastra(l, px, py, me) { if (!this.dedo) return; const q = lug(px, py, me); if (q) palanca(q[1], true); }, suelta() { this.dedo = false; },
    upd(dt, l) {
      const s = l.s, q = s.out, h = Math.min(23.99, s.h), i = Math.floor(h); if (q.d) { const a = H[i] || (H[i] = { n: 0, bio: 0, viento: 0, sol: 0, agua: 0, bat: 0, fosil: 0 }); a.n++; for (const [k, w] of [['bio', BIO], ['viento', q.w], ['sol', q.su], ['agua', q.hy], ['bat', Math.max(0, q.bat)], ['fosil', q.fossil]]) a[k] += (w - a[k]) / a.n; }
      for (let j = 0; j < 24; j++) { const a = H[j], f = a && (j < i || a.n > 3); let y = 0, z = 0; for (const k in real) { const w = f ? a[k] : 0; pon(real[k], j, y, w); y += w; } const t = j + 0.5; for (const [k, w] of [['bio', BIO], ['viento', wind(t)], ['sol', sun(t)]]) { pon(previo[k], j, z, f ? 0 : w); z += w; } } for (const m of [...Object.values(real), ...Object.values(previo)]) m.instanceMatrix.needsUpdate = true;
      cur.position.x = astro.position.x = X0 + s.h * W1; astro.material.color.setHex(h > 6.5 && h < 19.5 ? 0xffd23f : 0xdfe8ff); agua.scale.y = damp(agua.scale.y, Math.max(0.03, s.water / WATER * (HA - 0.1)), 8, dt); cae.scale.set(0.3 + l.lever * 2, 1, 1); cae.visible = l.lever > 0 && s.water > 1; pal.o.position.set(TX, damp(pal.o.position.y || YA, YA + 0.25 + l.lever * (HA - 0.5), 18, dt), 1.0);
      const n = s.soc / BATE * 10; ce.forEach((m, k) => { const on = n > k + 0.15; m.material.color.setHex(on ? CO.bat : 0x2c4373); prende(m.material, on, 0.55 + (q.bat < -0.5 && k === Math.floor(n) ? 0.6 * Math.sin(l.s.h * 40) : 0)); }); bo.forEach(b => { const on = b.m === l.mode; b.a.color.setHex(on ? C.sol : 0x93a6cf); prende(b.a, on, 0.45); b.G.position.z = damp(b.G.position.z, on ? 0.95 : 1.15, 18, dt); });
      if ((nt -= dt) <= 0) { nt = 0.2; const p = Math.round(pct(s)), w = [p, Math.round(s.water / WATER * 100), Math.round(s.soc / BATE * 100), Math.round(l.lever * 100)], c = w.join(); if (c !== v) { v = c; ren.pinta('RENOVABLE', p + ' %', p >= 95 ? '#57e389' : p >= 85 ? '#ffd23f' : '#ff8f7a'); ra.pinta('EMBALSE', w[1] + ' %', w[1] < 15 ? '#ff8f7a' : '#9be7ff'); rb.pinta('BATERÍA', w[2] + ' %', w[2] < 10 ? '#ff8f7a' : '#57e389'); rt.pinta('TURBINA ' + w[3] + ' %'); } }
      if (E.ventanas) luzDia(E, h); if (q.fossil > 1 && (hu -= dt) <= 0) { hu = 0.09; R.v = (R.v || new THREE.Vector3()).set(X0 + h * W1, Y0 + q.d * K + 0.1, 0.3); o.localToWorld(R.v); E.fx.soft.emit(R.v.x, R.v.y, R.v.z, (Math.random() - 0.5) * 0.3, 0.8, 0, 0.9, 0.14, 0.42, 0x5a5560, 0.7, -0.1, 0.4); }
    },
    estado(l) { const s = l.s, q = s.out, h = `${String(Math.floor(s.h) % 24).padStart(2, '0')}:${String(Math.floor((s.h % 1) * 60)).padStart(2, '0')}`; return h + ' · ' + (q.fossil > 1 ? 'Falta energía: entra el respaldo fósil' : q.waste > 1 ? 'Sobra energía: cargá baterías o cerrá agua' : 'Red en equilibrio'); }
  };
}
