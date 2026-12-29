// Utilidades matemáticas compartidas por todos los módulos.
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (cur, target, rate, dt) => lerp(cur, target, 1 - Math.exp(-rate * dt));
export const TAU = Math.PI * 2;
// «1 rayo», «3 rayos»
export const cuantos = (n, uno, varios = uno + 's') => `${n} ${n === 1 ? uno : varios}`;
// Lo guardado en la computadora puede faltar, estar prohibido o venir roto (un corte de luz, otra versión): siempre se lee como objeto
export const obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
export const leido = k => { try { return obj(JSON.parse(localStorage.getItem(k) || 'null')); } catch (e) { return {}; } };
// el joystick puede estar prohibido por la página que muestra el juego: ahí el navegador da error en vez de una lista vacía
export const mandos = () => { try { return navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { return []; } };
export const diaLocal = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(ix, iz) {
  let h = Math.imul(ix, 374761393) + Math.imul(iz, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise2(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hash(ix, iz), hash(ix + 1, iz), u), lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), u), v);
}
export const fbm = (x, z) => noise2(x, z) * 0.6 + noise2(x * 2.1 + 7.3, z * 2.1 + 3.1) * 0.3 + noise2(x * 4.3 + 1.7, z * 4.3 + 9.2) * 0.1;

export function distSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  let t = l2 > 0 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
  t = clamp(t, 0, 1);
  const qx = ax + dx * t - px, qz = az + dz * t - pz;
  return Math.sqrt(qx * qx + qz * qz);
}
export function distPoly(px, pz, pts) {
  let d = 1e9;
  for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, distSeg(px, pz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]));
  return d;
}
export function angDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }

// Interpolación de tablas [t, v1, v2, ...] ordenadas por t.
export function keyAt(table, t) {
  let i = 0;
  while (i < table.length - 2 && t > table[i + 1][0]) i++;
  const a = table[i], b = table[i + 1];
  return { a, b, k: clamp((t - a[0]) / (b[0] - a[0]), 0, 1) };
}
export function fmtHour(h) {
  h = ((h % 24) + 24) % 24;
  const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}
// Cuerpos que se mueven (personas, caballos, vehículos): se registran al crearlos y el mundo les da colisión
// cada cuadro, estén donde estén. r: radio en metros (a escala 1); len: largo a lo largo de su eje z local.
export const BODIES = [];
export function body(o, r, opt = {}) { BODIES.push({ o, r, len: opt.len || 0, h: opt.h || 2.2, ax: opt.ax || 'z' }); return o; }

// Botón que se mantiene apretado (girar, acercar, regar): arranca con el primer dedo y para cuando se va el último, aunque el
// botón desaparezca en el medio. Antes, con dos dedos sobre el mismo botón, la cámara quedaba girando sola
export function sostener(b, on, off) {
  const D = new Set(); let t = null; const fin = () => { D.clear(); if (t == null) return; clearInterval(t); t = null; off(); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); D.add(e.pointerId); if (t != null) return; on(); t = setInterval(() => { if (b.checkVisibility && !b.checkVisibility({ checkVisibilityCSS: true })) fin(); }, 150); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) b.addEventListener(ev, e => { D.delete(e.pointerId); if (!D.size) fin(); });
  window.addEventListener('blur', fin);
}
