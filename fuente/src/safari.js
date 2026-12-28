// Safari de fotos con Ana: en el modo foto (P) se saca con Espacio y cada foto de un animal recibe puntos según
// cuánto ocupa (sin cortarlo), si mira hacia la cámara, si está centrado y qué está haciendo; suman extras por
// otras especies en la foto, por la luz dorada y por las rarezas. Se guarda la mejor foto de cada especie.
// Ana pide cinco especies con fotos de tres estrellas o más.
import * as THREE from 'three';
import { FAUNA } from './campo.js';
import { clamp, smooth, angDiff } from './util.js';
import { NAMES } from './ui.js';
import { TREE } from './world.js';

const $ = id => document.getElementById(id);
const L = (who, text) => ({ who, text });
const KEY = 'capi-safari', GOAL = 5;
const FBY = Object.fromEntries(FAUNA.map(f => [f.k, f]));
const _v = new THREE.Vector3(), _f = new THREE.Vector3();
// ¿Algo tapa la línea de la cámara a ese punto? El relieve o la copa de un árbol
function blocked(w, ax, ay, az, bx, by, bz) {
  for (let i = 1; i < 24; i++) { const u = i / 24, x = ax + (bx - ax) * u, z = az + (bz - az) * u; if (w.terrainAt(x, z) > ay + (by - ay) * u + 0.15) return true; }
  const x0 = Math.min(ax, bx) - 4, x1 = Math.max(ax, bx) + 4, z0 = Math.min(az, bz) - 4, z1 = Math.max(az, bz) + 4, dx = bx - ax, dy = by - ay, dz = bz - az, L2 = dx * dx + dy * dy + dz * dz;
  for (const t of w.trees) {
    if (t.x < x0 || t.x > x1 || t.z < z0 || t.z > z1) continue; const d = TREE[t.type]; if (!d || !d.crowns) continue;
    for (const cr of d.crowns) {
      const cx = t.x, cy = t.y + d.th * t.s * cr[0] + (d.th ? 0 : 0.4), cz = t.z, r = cr[1] * t.s * 0.85;
      const k = clamp(((cx - ax) * dx + (cy - ay) * dy + (cz - az) * dz) / L2, 0, 0.97), px = ax + dx * k - cx, py = ay + dy * k - cy, pz = az + dz * k - cz;
      if (px * px + py * py + pz * pz < r * r) return true;
    }
  }
  return false;
}
const STARS = n => '★'.repeat(n) + '☆'.repeat(4 - n);
const TIP = {
  size: 'Acercate o usá el zoom (Z): que el animal ocupe más de la foto, pero sin cortarlo.',
  face: 'Esperá a que mire hacia la cámara: de frente o de costado queda mejor que de espaldas.',
  place: 'Poné al animal más cerca del centro de la foto.',
  pose: 'Las mejores fotos son cuando hace algo: comer, correr o mirar alrededor.'
};

export class Safari {
  constructor(g) {
    this.g = g; this.cardT = 0;
    try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); this.best = (d && d.best) || {}; this.started = !!(d && d.started); this.cert = !!(d && d.cert); } catch (e) { this.best = {}; this.started = false; this.cert = false; }
    const sh = $('bShot'); if (sh) sh.onclick = () => this.shoot();
    for (const [id, k] of [['bZin', -1], ['bZout', 1]]) { const b = $(id); if (!b) continue; const on = e => { e.preventDefault(); g.zoomHold = k; }, off = () => { g.zoomHold = 0; }; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off); }
    const sc = $('sfClose'); if (sc) sc.onclick = () => g.extras.close();
    const bv = $('bView'); if (bv) bv.onclick = () => g.setFp(!g.fp);
    $('bPhNo').onclick = () => { if (g.photo) g.togglePhoto(); }; $('bFoto').onclick = () => { if (!g.locked) { g.ui.cierraMenus(); g.togglePhoto(); } };
  }
  save() { if (this.g.kioskCfg) return; try { localStorage.setItem(KEY, JSON.stringify({ best: this.best, started: this.started, cert: this.cert })); } catch (e) { /* sin almacenamiento: queda en la partida */ } }
  reset() { if (this.g.kioskCfg) { this.best = {}; this.started = false; this.cert = false; } }
  good() { return Object.values(this.best).filter(b => b.st >= 3).length; }
  option() { return this.started ? ['Mostrarle mis fotos', `${this.good()} de ${GOAL} con tres estrellas o más`] : ['¿Me prestás tu cámara?', 'Safari de fotos']; }
  talk() {
    const g = this.g;
    if (!this.started) {
      g.ui.dialog([L('biologa', '¡Claro! Te propongo un safari de fotos. Las fotos también sirven para estudiar la fauna, si están bien sacadas.'),
        L('biologa', 'Entrá al modo foto desde la mochila. Buscá al animal, acercá el zoom y sacá la foto.'),
        L('biologa', 'Le pongo puntos a cada foto: que el animal se vea grande y entero, que mire hacia la cámara, que esté centrado y que esté haciendo algo. Con la luz dorada del amanecer o del atardecer, mejor.'),
        L('biologa', 'Traeme cinco especies con fotos de tres estrellas o más. Y acercate despacio, que se asustan.')], () => { this.started = true; this.save(); g.ui.note('Safari de fotos: modo foto con P, Espacio para sacar, Z y X para el zoom.', 6); });
      return;
    }
    this.openGallery();
    if (this.good() >= GOAL && !this.cert) {
      this.cert = true; this.save();
      setTimeout(() => { g.extras.close(); g.ui.dialog([L('biologa', '¡Cinco especies con fotos de primera! Las voy a usar en el informe de monitoreo.'), L('biologa', 'Te ganaste la credencial de fotógrafo de fauna. ¡Gracias, Capi!')],
        () => g.extras.showDiploma(() => {}, { kicker: 'CREDENCIAL', title: 'Fotógrafo de fauna', desc: 'por fotografiar cinco especies de la pradera salteña con fotos de tres estrellas o más, junto a Ana, bióloga de campo.' })); }, 2500);
    }
  }
  openGallery() {
    const g = this.g, box = $('sfList'); if (!box) return; box.textContent = '';
    for (const f of FAUNA) {
      const b = this.best[f.k], card = document.createElement('div'); card.className = 'sfCard' + (b ? '' : ' unk');
      card.innerHTML = b ? `<img src="${b.img}" alt="Foto de ${f.name}"><b>${f.name}</b><span class="sfSt" aria-label="${b.st} de 4 estrellas">${STARS(b.st)}</span><small>${b.s} puntos · ${b.pose}</small>`
        : `<div class="sfPh" aria-hidden="true">?</div><b>${f.rare ? 'Rareza' : '?'}</b><small>${f.rare ? 'Muy difícil de ver' : 'Todavía sin foto'}</small>`;
      box.appendChild(card);
    }
    $('sfCount').textContent = `${this.good()} de ${GOAL} especies con tres estrellas o más`;
    if (g.extras.open) $(g.extras.open).classList.add('hidden'); g.extras.open = 'safari'; $('safari').classList.remove('hidden');
  }
  // Evalúa lo que ve la cámara en este momento
  evaluate() {
    const g = this.g, cam = g.camera, cp = cam.position, campo = g.campo, night = g.world.night > 0.5;
    if (!campo || !campo.ani) return null;
    cam.getWorldDirection(_f);
    const seen = [];
    for (const a of campo.ani) {
      if (!FBY[a.k] || a.hidden || (a.night && !night)) continue;
      const P = campo.sp[a.k] && campo.sp[a.k].P; if (!P) continue;
      const H = P.pivot[1] * 1.35 + 0.1, dx = a.x - cp.x, dy = a.y + H / 2 - cp.y, dz = a.z - cp.z, dist = Math.hypot(dx, dy, dz);
      if (dist > 90 || dx * _f.x + dy * _f.y + dz * _f.z < 0.5) continue;
      const b = _v.set(a.x, a.y, a.z).project(cam), bx = b.x, by = b.y, t = _v.set(a.x, a.y + H, a.z).project(cam), tx = t.x, ty = t.y;
      const mx = (bx + tx) / 2, my = (by + ty) / 2; if (Math.abs(mx) > 1.05 || Math.abs(my) > 1.05) continue;
      const vis = [0.2, 0.55, 0.9].filter(f => !blocked(g.world, cp.x, cp.y, cp.z, a.x, a.y + H * f, a.z)).length; if (vis === 0) continue;   // tapado por un árbol o una loma
      const frac = Math.abs(ty - by) / 2, wid = frac * 1.6 * (cam.aspect ? 1 / cam.aspect : 1);
      const cut = Math.max(Math.abs(by), Math.abs(ty)) > 1 || Math.abs(mx) + wid > 1;
      let size = frac < 0.03 ? 0 : frac < 0.22 ? (frac - 0.03) / 0.19 * 100 : frac <= 0.6 ? 100 : Math.max(40, 100 - (frac - 0.6) * 160); if (cut) size *= 0.6;
      const dot = (Math.sin(a.h) * -dx + Math.cos(a.h) * -dz) / (Math.hypot(dx, dz) || 1), face = 20 + 80 * smooth(-0.7, 0.55, dot);
      const place = 100 * (1 - smooth(0.12, 0.95, Math.hypot(mx, my * 0.85)));
      const eating = P.graze && a.hp > P.graze * 0.45, alert = Math.abs(a.hy || 0) > 0.15;
      const [pose, pl] = a.st === 'flee' ? [100, 'corriendo'] : a.st === 'trot' ? [88, 'al trote'] : eating ? [76, 'comiendo'] : alert ? [70, 'atento'] : a.st === 'walk' ? [56, 'caminando'] : [40, 'quieto'];
      const s = size * 0.35 + face * 0.2 + place * 0.2 + pose * 0.25;
      seen.push({ a, k: a.k, s, parts: { size, face, place, pose }, pl });
    }
    if (!seen.length) return null;
    seen.sort((p, q) => q.s - p.s);
    const top = seen[0], kinds = new Set(seen.filter(q => q.parts.size > 15).map(q => q.k)); kinds.delete(top.k);
    const h = g.grid.hour, gold = (h > 6.3 && h < 8) || (h > 17.4 && h < 19.1);
    const extra = Math.min(16, kinds.size * 8) + (gold ? 5 : 0) + (FBY[top.k].rare ? 10 : 0);
    const total = clamp(Math.round(top.s + extra), 0, 100), st = total >= 85 ? 4 : total >= 65 ? 3 : total >= 40 ? 2 : 1;
    const low = Object.entries(top.parts).sort((p, q) => p[1] - q[1])[0][0];
    return { k: top.k, name: FBY[top.k].name, total, st, parts: top.parts, extra, gold, others: kinds.size, pose: top.pl, tip: TIP[low] };
  }
  shoot() {
    const g = this.g; if (!g.photo) return;
    const r = this.evaluate();
    g.audio.tone(2200, 0.03, 'square', 0.04); g.audio.noise(0.08, 0.05, 'highpass', 3000, 1, 0.02);
    const fl = $('flash'); if (fl) { fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go'); }
    g.snapCb = cv => {
      const c = document.createElement('canvas'); c.width = 320; c.height = 180; const x = c.getContext('2d');
      const W = cv.width, H = cv.height, ar = 16 / 9; let sw = W, sh = W / ar; if (sh > H) { sh = H; sw = H * ar; }
      x.drawImage(cv, (W - sw) / 2, (H - sh) / 2, sw, sh, 0, 0, 320, 180);
      let img = ''; try { img = c.toDataURL('image/jpeg', 0.72); } catch (e) { img = ''; }
      this.card(r, img);
    };
  }
  card(r, img) {
    const g = this.g, el = $('shotCard'); if (!el) return;
    if (!r) {
      el.innerHTML = `<b>No salió ningún animal</b><small>${g.capi.pos.x > 120 || g.capi.pos.z > 120 ? 'Acercate despacio, que se asustan, o usá el zoom (Z).' : 'Los animales del safari andan por la pradera y el arroyo, al este y al sur.'}</small>`;
    } else {
      const prev = this.best[r.k], better = !prev || r.total > prev.s;
      if (better && img) { this.best[r.k] = { s: r.total, st: r.st, img, pose: r.pose }; this.save(); }
      if (g.campo) g.campo.register(r.k, 'foto');
      const bar = (n, v) => `<span class="sfBar"><i>${n}</i><em style="--v:${Math.round(v)}%"></em></span>`;
      el.innerHTML = `${img ? `<img src="${img}" alt="">` : ''}<b>${r.name} · ${r.total} puntos</b><span class="sfSt">${STARS(r.st)}</span>`
        + bar('Tamaño', r.parts.size) + bar('Mirada', r.parts.face) + bar('Encuadre', r.parts.place) + bar('Pose: ' + r.pose, r.parts.pose)
        + `<small>${r.extra ? `Extras +${r.extra}${r.others ? ' · otras especies' : ''}${r.gold ? ' · luz dorada' : ''}. ` : ''}${better ? (prev ? '¡Tu mejor foto de esta especie!' : '¡Primera foto de esta especie!') : `Tu mejor foto tiene ${prev.s} puntos.`}</small>`
        + (r.st < 4 ? `<small class="sfTip">${NAMES.biologa ? 'Ana' : 'Consejo'}: ${r.tip}</small>` : '');
      if (r.st >= 3) g.audio.ok();
    }
    el.classList.remove('hidden'); this.cardT = 7;
  }
  update(dt) { if (this.cardT > 0 && (this.cardT -= dt) <= 0) { const el = $('shotCard'); if (el) el.classList.add('hidden'); } if (!this.g.photo) { const el = $('shotCard'); if (el && !el.classList.contains('hidden')) el.classList.add('hidden'); } }
}
