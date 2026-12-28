// Uruguay 2050: juego de estrategia para adolescentes. Se arranca con la matriz eléctrica real de hoy y, en cinco
// turnos de cinco años, se invierte en eólica, solar, baterías, hidrógeno, interconexión, eficiencia… El clima
// (años secos o lluviosos), el petróleo y los vecinos hacen lo suyo. Cada período se simula hora por hora en cuatro
// semanas típicas (una por estación) y se ve una semana de invierno con todas las fuentes apiladas.
// Datos de partida reales (MIEM, UTE, ADME, Monitor del sector eléctrico UCU); las inversiones y precios futuros
// son valores aproximados y simplificados para el juego, y así se dice en pantalla.
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (v, d = 0) => v.toLocaleString('es-UY', { minimumFractionDigits: d, maximumFractionDigits: d });

// Colores de cada fuente (los mismos en todos los gráficos)
export const SRC = {
  hidro: ['Hidráulica', '#3d8ff0'], bio: ['Biomasa', '#b5874a'], eol: ['Eólica', '#57e389'], sol: ['Solar', '#ffd23f'],
  bat: ['Baterías', '#c77dff'], gas: ['Gas', '#ff9f43'], ter: ['Térmica vieja', '#8d8d8d'], imp: ['Importación', '#ff5fa2'],
  exp: ['Exportación', '#7fd1ff'], h2: ['Hidrógeno', '#2ed3c6'], vert: ['Vertida', '#4a5873'], falla: ['Apagón', '#e5484d']
};
const PERIODS = ['2026–2030', '2031–2035', '2036–2040', '2041–2045', '2046–2050'];
const YEAR = [2030, 2035, 2040, 2045, 2050];

// Inversiones posibles. cost(p): millones de dólares en el período p (0..4). Valores aproximados para el juego.
const OPTS = [
  { k: 'eol', name: 'Parque eólico', unit: '+300 MW', cost: p => [390, 360, 340, 320, 300][p], icon: '🌬️', d: 'Mucha energía y barata, pero sopla cuando quiere: a veces de madrugada, cuando nadie la usa.' },
  { k: 'sol', name: 'Parque solar', unit: '+300 MW', cost: p => [210, 180, 160, 140, 130][p], icon: '☀️', d: 'Cada vez más barato. Produce al mediodía y nada de noche.' },
  { k: 'bat', name: 'Baterías', unit: '+200 MW · 4 h', cost: p => [240, 190, 150, 120, 100][p], icon: '🔋', d: 'Guardan lo que sobra y lo devuelven en la hora pico. No generan: mueven energía en el tiempo.' },
  { k: 'bio', name: 'Biomasa', unit: '+100 MW', cost: () => 220, max: 3, icon: '🌲', d: 'Firme, con residuos forestales. Pero los residuos son limitados: hasta 3 en toda la partida.' },
  { k: 'gas', name: 'Turbinas a gas', unit: '+300 MW', cost: () => 270, icon: '🔥', d: 'Respaldo rápido y barato de construir. Pero quema combustible importado y emite CO₂.' },
  { k: 'ic', name: 'Interconexión', unit: '+500 MW', cost: () => 320, max: 2, icon: '🔌', d: 'Más cable con Brasil y Argentina: vender lo que sobra y comprar si falta… si ellos pueden.' },
  { k: 'ef', name: 'Eficiencia', unit: '−4 % demanda', cost: () => 150, max: 3, icon: '💡', d: 'Aislar casas, LED, motores eficientes. La energía más limpia es la que no se usa.' },
  { k: 'dr', name: 'Red inteligente', unit: 'demanda flexible', cost: () => 120, max: 3, icon: '📶', d: 'Termotanques y autos que se cargan cuando sobra energía y no en la hora pico.' },
  { k: 'ev', name: 'Autos y ómnibus eléctricos', unit: '+1 nivel', cost: () => 180, max: 4, icon: '🚌', d: 'Menos petróleo en el transporte. Sube la demanda eléctrica (+3 % por nivel).' },
  { k: 'h2', name: 'Hidrógeno verde', unit: '+100 MW', cost: p => [200, 170, 150, 140, 130][p], icon: '💧', d: 'Usa la energía que sobra para hacer hidrógeno para camiones. Si no sobra, queda parado.' },
  { k: 'ext', name: 'Extender parques viejos', unit: '1.500 MW, 10 años más', cost: () => 350, only: p => p >= 1 && p <= 2, icon: '🔧', d: 'Los primeros parques eólicos cumplen 20 años. Cambiando piezas pueden durar hasta 30.' }
];

// Eventos. pre: se anuncia antes de invertir; los otros aparecen al simular.
const EVENTS = {
  sequia: { t: 'Sequía histórica', d: 'Como en 2022-2023, la peor en un siglo: los embalses se vacían.', rain: 'seco' },
  lluvia: { t: 'Año muy lluvioso', d: 'El Niño trae lluvias: las represas trabajan a pleno y sobra agua.', rain: 'lluvioso' },
  calor: { t: 'Ola de calor', d: 'Todos prenden el aire acondicionado: los picos de verano suben 15 %.', heat: 1.15 },
  petroleo: { t: 'El petróleo por las nubes', d: 'El combustible cuesta 70 % más: la térmica y el gas salen carísimos.', fuel: 1.7 },
  brasil: { t: 'Sequía en Brasil', d: 'Como en 2021: Brasil compra todo lo que sobra, a buen precio. Pero no puede vender.', exp: 3, noImp: true },
  argentina: { t: 'Crisis de gas en Argentina', d: 'Argentina no puede vender energía este período.', noImp: true },
  tormenta: { t: 'Temporal de viento', d: 'Un temporal daña aerogeneradores: 10 % del parque eólico fuera de servicio.', windLoss: 0.1 },
  paneles: { pre: true, t: 'Paneles y baterías más baratos', d: 'Bajan los precios mundiales: solar y baterías cuestan 30 % menos este período.', cheap: 0.7 },
  datos: { pre: true, ask: true, t: 'Un centro de datos quiere instalarse', d: 'Traería inversión (+300 millones de presupuesto) pero consume 200 MW las 24 horas. ¿Lo aceptás?' },
  autos: { pre: true, t: 'Boom de autos eléctricos', d: 'La gente se pasa sola al auto eléctrico: +4 % de demanda desde este período.' }
};
// Probabilidad de lluvia según el pronóstico
const FORECAST = [['Pronóstico: año normal', [0.25, 0.5, 0.25]], ['Pronóstico: probable año seco (La Niña)', [0.55, 0.35, 0.1]], ['Pronóstico: probable año lluvioso (El Niño)', [0.1, 0.35, 0.55]]];
const HYDRO = { seco: 3400, normal: 5600, lluvioso: 7200 };   // GWh por año (UTE + Salto Grande: 2023 seco ≈ 3.400; 2024 lluvioso ≈ 7.200)

function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

export function newState(seed = Math.floor(Math.random() * 1e9)) {
  return {
    seed, p: 0, budget: 1400, done: false, hist: [],
    cap: { hidro: 1538, eolOld: 1500, eol: 0, solOld: 300, sol: 0, bio: 700, ter: 1185, gas: 0, bat: 0, ic: 570, h2: 0 },
    lv: { bio: 0, ic: 0, ef: 0, dr: 0, ev: 0, ext: 0 }, extra: 0, autos: 0, cart: {}, events: [], answers: {}
  };
}

// ---- Simulación de un año representativo: 4 semanas (verano, otoño, invierno, primavera) hora por hora ----
export function simulate(S, ctx) {
  const R = rng(S.seed * 7 + S.p * 131 + 17), yr = YEAR[S.p], c = S.cap, ev = ctx.ev || {};
  const scale = 8760 / 672, growth = Math.pow(1.016, yr - 2025);
  const dTWh = (12300 * growth * (1 - 0.04 * S.lv.ef) * (1 + 0.03 * S.lv.ev) * (1 + 0.04 * S.autos)) / 1000;   // TWh/año
  const avgMW = dTWh * 1e6 / 8760 + S.extra;
  const SEAS = [   // [demanda media relativa, forma del pico, viento medio (factor de planta), sol (horas de luz)]
    { d: 1.0, eve: 1.18, aft: 1.18 * (ev.heat || 1), w: 0.27, sun: [6, 19.5, 1.0] },
    { d: 0.96, eve: 1.22, aft: 1.04, w: 0.29, sun: [7, 18.5, 0.72] },
    { d: 1.06, eve: 1.45, aft: 1.0, w: 0.33, sun: [7.8, 17.6, 0.5] },
    { d: 0.98, eve: 1.22, aft: 1.05, w: 0.32, sun: [6.5, 19, 0.82] }];
  const N = 672, D = new Float32Array(N), SOL = new Float32Array(N), WIND = new Float32Array(N);
  const eolCap = (c.eolOld + c.eol) * (1 - (ev.windLoss || 0)), solCap = c.solOld + c.sol;
  let wv = 0.3;
  for (let s = 0; s < 4; s++) {
    const se = SEAS[s];
    for (let day = 0; day < 7; day++) {
      const cloud = R() < 0.3 ? 0.25 + R() * 0.4 : 0.85 + R() * 0.15, we = day >= 5 ? 0.93 : 1;
      for (let h = 0; h < 24; h++) {
        const i = s * 168 + day * 24 + h;
        // demanda: valle de madrugada, mañana, siesta (aire en verano) y pico de la noche
        const shape = 0.74 + 0.22 * smoothBump(h, 7, 11) + (se.aft - 1) * smoothBump(h, 13, 17) + (se.eve - 0.96) * smoothBump(h, 19, 22) + 0.16 * smoothBump(h, 9, 18);
        D[i] = avgMW * se.d * shape * we;
        // sol: curva de campana entre la salida y la puesta
        const [a, b, k] = se.sun; SOL[i] = h > a && h < b ? solCap * k * Math.pow(Math.sin(Math.PI * (h - a) / (b - a)), 1.4) * cloud * 0.95 : 0;
        // viento: frentes que van y vienen (proceso aleatorio con memoria) y algo más de noche
        wv = clamp(wv + (se.w - wv) * 0.06 + (R() - 0.5) * 0.16, 0.02, 0.95); WIND[i] = eolCap * clamp(wv * (1 + 0.12 * Math.cos((h - 3) / 24 * 6.283)), 0, 1);
      }
    }
  }
  // la forma diaria no cambia el total del año: se ajusta para que el promedio sea el de la demanda anual
  { const SD = [1.0, 0.96, 1.06, 0.98]; let m = 0; for (let i = 0; i < N; i++) m += D[i]; m /= N; const target = avgMW * SD.reduce((a, b) => a + b, 0) / 4; for (let i = 0; i < N; i++) D[i] *= target / m; }
  // demanda flexible: una parte del pico de la noche pasa a la madrugada
  const flex = 0.06 * S.lv.dr;
  if (flex > 0) for (let d0 = 0; d0 < N; d0 += 24) { let mv = 0; for (let h = 17; h < 23; h++) { const x = D[d0 + h] * flex; D[d0 + h] -= x; mv += x; } for (let h = 0; h < 6; h++) D[d0 + h] += mv / 6; }
  // biomasa: pareja todo el día (los residuos se queman de a poco)
  const BIO = c.bio * 0.5;
  // agua: presupuesto del año según la lluvia; 30 % pasa sí o sí (caudal del río), el resto se guarda para cuando más falta
  const budget = HYDRO[ctx.rain] * 1000 / scale, base = Math.min(c.hidro, budget * 0.3 / N), resid = new Float32Array(N);
  for (let i = 0; i < N; i++) resid[i] = D[i] - SOL[i] - WIND[i] - BIO - base;
  const room = c.hidro - base; let lo = -3000, hi = 6000;
  const use = T => { let s = 0; for (let i = 0; i < N; i++) s += clamp(resid[i] - T, 0, room); return s; };
  if (use(lo) <= budget * 0.7) hi = lo; else for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (use(m) > budget * 0.7) lo = m; else hi = m; }
  const T = hi;
  // despacho hora por hora
  const E = { hidro: 0, bio: 0, eol: 0, sol: 0, bat: 0, gas: 0, ter: 0, imp: 0, exp: 0, h2: 0, vert: 0, falla: 0, demand: 0 };
  const week = []; let soc = c.bat * 4 * 0.5, fallaH = 0, peak = 0;
  const batE = c.bat * 4, eta = 0.9, fuel = ev.fuel || 1, impP = 120, expP = 40 * (ev.exp || 1);
  const impDay = []; for (let d = 0; d < 28; d++) impDay.push(!ev.noImp && R() < 0.65);   // los vecinos no siempre tienen para vender
  for (let i = 0; i < N; i++) {
    const impOK = impDay[i / 24 | 0], hyd = base + clamp(resid[i] - T, 0, room); let net = D[i] - SOL[i] - WIND[i] - BIO - hyd;
    const r = { d: D[i], hidro: hyd, bio: BIO, eol: WIND[i], sol: SOL[i], bat: 0, gas: 0, ter: 0, imp: 0, exp: 0, h2: 0, vert: 0, falla: 0, ch: 0 };
    if (net < 0) {   // sobra: cargar baterías, hacer hidrógeno, exportar y, si no, verter
      let s = -net; const ch = Math.min(s, c.bat, (batE - soc) / eta); soc += ch * eta; s -= ch; r.ch = ch;
      const h2 = Math.min(s, c.h2); s -= h2; r.h2 = h2; const ex = Math.min(s, c.ic); s -= ex; r.exp = ex; r.vert = s;
    } else {   // falta: baterías, gas, importación (si se puede), térmica vieja y, si no alcanza, apagón
      let s = net; const dis = Math.min(s, c.bat, soc); soc -= dis; s -= dis; r.bat = dis;
      const g = Math.min(s, c.gas); s -= g; r.gas = g;
      if (impOK && impP < 180 * fuel) { const im = Math.min(s, c.ic); s -= im; r.imp = im; }
      const t = Math.min(s, c.ter); s -= t; r.ter = t;
      if (!(impOK && impP < 180 * fuel)) { const im = impOK ? Math.min(s, c.ic) : 0; s -= im; r.imp += im; }
      if (s > 1) { r.falla = s; fallaH++; }
    }
    for (const k of ['hidro', 'bio', 'eol', 'sol', 'bat', 'gas', 'ter', 'imp', 'exp', 'h2', 'vert', 'falla']) E[k] += r[k];
    E.demand += D[i]; peak = Math.max(peak, D[i]);
    if (i >= 336 && i < 504) week.push(r);   // la semana de invierno, para el gráfico
  }
  for (const k in E) E[k] *= scale / 1e6;   // TWh por año
  // ---- costos (millones de USD por año) ----
  const vint = S.p, eNew = (S.cap.eol > 0 ? S.cap.eol / (S.cap.eol + S.cap.eolOld) : 0), sNew = solCap > 0 ? c.sol / solCap : 0;
  const eolAvail = E.eol + E.vert * (eolCap / Math.max(1, eolCap + solCap)), solAvail = E.sol + E.vert * (solCap / Math.max(1, eolCap + solCap));   // lo vertido también se paga (contratos “tomá o pagá”)
  const pEolNew = [42, 38, 35, 33, 32][vint], pSolNew = [34, 28, 24, 22, 20][vint];   // licitaciones nuevas: mucho más baratas que los primeros contratos
  const cost = {
    hidro: E.hidro * 6, bio: E.bio * 92, eol: eolAvail * ((1 - eNew) * 80 + eNew * pEolNew), sol: solAvail * ((1 - sNew) * 104 + sNew * pSolNew),
    gas: E.gas * 110 * fuel, ter: E.ter * 180 * fuel, imp: E.imp * impP, exp: -E.exp * expP, h2: -E.h2 * 50,   // el hidrógeno se vende
    fijo: (c.bat * 0.03 + c.gas * 0.02 + c.h2 * 0.03 + (c.ic - 570) * 0.01)   // mantenimiento de lo construido (la obra se pagó con el presupuesto)
  };
  const total = Object.values(cost).reduce((a, b) => a + b, 0);
  const renov = clamp((E.demand - E.gas - E.ter - E.imp - E.falla) / E.demand, 0, 1);
  const co2 = E.gas * 0.42 + E.ter * 0.75;   // Mt de CO₂ por año (t/MWh × TWh)
  return { yr, rain: ctx.rain, ev: ctx.evKey, E, cost, total, usd: total / E.demand, renov, co2, fallaH: Math.round(fallaH * scale), peak, week, h2t: E.h2 * 1e6 / 55 / 1000 };   // ~55 kWh por kg de H₂
}
// lienzo nítido al ancho real de la pantalla
// cada fuente tiene, además del color, su trama: así se distinguen en los gráficos aunque no se vean los colores
const TRAMA = { hidro: '~', bio: '.', eol: '/', sol: '+', bat: '=', gas: '\\', ter: 'x', imp: '|', exp: '-', h2: 'o', vert: '', falla: 'X' }, tramas = {};
function trama(k) {
  if (tramas[k]) return tramas[k]; const c = document.createElement('canvas'); c.width = c.height = 12; const g = c.getContext('2d'), t = TRAMA[k], l = (...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 4) { g.moveTo(p[i], p[i + 1]); g.lineTo(p[i + 2], p[i + 3]); } g.stroke(); }; g.fillStyle = SRC[k][1]; g.fillRect(0, 0, 12, 12); g.strokeStyle = g.fillStyle = 'rgba(15,33,64,.5)'; g.lineWidth = 1.6;
  if (t === '/') l(-3, 3, 3, -3, 0, 12, 12, 0, 9, 15, 15, 9); if (t === '\\') l(-3, 9, 3, 15, 0, 0, 12, 12, 9, -3, 15, 3); if (t === '|') l(3, 0, 3, 12, 9, 0, 9, 12); if (t === '-') l(0, 6, 12, 6); if (t === '=') l(0, 3, 12, 3, 0, 9, 12, 9); if (t === '+') l(6, 3, 6, 9, 3, 6, 9, 6); if (t === 'x' || t === 'X') { if (t === 'X') g.lineWidth = 3; l(0, 0, 12, 12, 12, 0, 0, 12); } if (t === '~') { g.beginPath(); g.moveTo(0, 6); g.quadraticCurveTo(3, 1.5, 6, 6); g.quadraticCurveTo(9, 10.5, 12, 6); g.stroke(); } if (t === '.') for (const [x, y] of [[3, 3], [9, 9]]) { g.beginPath(); g.arc(x, y, 1.7, 0, 7); g.fill(); } if (t === 'o') { g.beginPath(); g.arc(6, 6, 3, 0, 7); g.stroke(); }
  return tramas[k] = { c, css: `url(${c.toDataURL()})` };
}
function fit(cv, h) { const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth || 600; cv.width = Math.round(W * dpr); cv.height = Math.round(h * dpr); const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); return { g, W, H: h }; }
function smoothBump(h, a, b) { if (h <= a - 2 || h >= b + 2) return 0; if (h >= a && h <= b) return 1; return h < a ? (h - a + 2) / 2 : (b + 2 - h) / 2; }

// ---- Turnos (sin pantalla: también los usa la prueba automática de balance) ----
export function planPeriod(S) {
  const R = rng(S.seed + S.p * 977);
  S.cart = {}; S.fc = S.p === 0 ? 0 : Math.floor(R() * 3);
  const pool = ['paneles', 'datos', 'autos'].filter(k => !S.events.includes(k));
  S.pre = S.p > 0 && R() < 0.75 && pool.length ? pool[Math.floor(R() * pool.length)] : null;
}
export function priceOf(S, k) { const o = OPTS.find(q => q.k === k); let c = o.cost(S.p); if ((k === 'sol' || k === 'bat') && S.pre === 'paneles') c = Math.round(c * EVENTS.paneles.cheap); return c; }
export function canBuy(S, k) { const o = OPTS.find(q => q.k === k); return (!o.only || o.only(S.p)) && (!o.max || (S.lv[k] || 0) + (S.cart[k] || 0) < o.max); }
export function answerDatos(S, yes) { S.answers.datos = yes; if (yes) { S.extra += 200; S.budget += 300; } S.events.push('datos'); }
export function runPeriod(S, spent) {
  const R = rng(S.seed + S.p * 3301), c = S.cap, cart = S.cart;
  S.budget -= spent;
  c.eol += (cart.eol || 0) * 300; c.sol += (cart.sol || 0) * 300; c.bat += (cart.bat || 0) * 200; c.bio += (cart.bio || 0) * 100; c.gas += (cart.gas || 0) * 300; c.ic += (cart.ic || 0) * 500; c.h2 += (cart.h2 || 0) * 100;
  for (const k of ['bio', 'ic', 'ef', 'dr', 'ev', 'ext']) S.lv[k] += cart[k] || 0;
  if (S.pre === 'autos') { S.autos += 1; S.events.push('autos'); }
  if (S.pre === 'paneles') S.events.push('paneles');
  if (S.p === 3 && !S.lv.ext) { c.eolOld = 0; }   // retiro de los parques eólicos viejos (fin de 2040)
  if (S.p === 4) { c.eolOld = 0; c.ter = Math.min(c.ter, 600); }   // aun extendidos, a 2046 ya cumplen 30 años; se retiran los motores térmicos viejos
  if (S.p === 3) c.ter = Math.min(c.ter, 900);
  // clima y sorpresa
  const pr = FORECAST[S.fc][1], x = R(); let rain = x < pr[0] ? 'seco' : x < pr[0] + pr[1] ? 'normal' : 'lluvioso';
  const pool = ['calor', 'petroleo', 'brasil', 'argentina', 'tormenta', 'sequia', 'lluvia'].filter(k => !S.events.includes(k));
  const evKey = S.p > 0 && R() < 0.6 && pool.length ? pool[Math.floor(R() * pool.length)] : null, ev = evKey ? EVENTS[evKey] : {};
  if (ev.rain) rain = ev.rain; if (evKey) S.events.push(evKey);
  const res = simulate(S, { rain, ev, evKey });
  res.spent = S.budget; res.invest = Object.assign({}, cart); res.period = PERIODS[S.p];
  S.hist.push(res);
  S.budget = Math.round(S.budget + 1400 + Math.max(0, -res.cost.exp) * 0.5);   // lo que no se gastó + el presupuesto nuevo + la mitad de lo exportado
  return res;
}
export function scoreOf(S) {
  const h = S.hist, avg = f => h.reduce((a, r) => a + f(r), 0) / h.length;
  const ren = avg(r => r.renov), usd = avg(r => r.usd), co2 = h.reduce((a, r) => a + r.co2 * 5, 0), falla = h.reduce((a, r) => a + r.fallaH * 5, 0), lastCo2 = h[h.length - 1].co2;
  const clean = S.lv.ev + (S.cap.h2 > 0 ? 1 : 0) + S.autos;
  const stars = [h.every(r => r.renov >= 0.95), usd <= 50, falla === 0, lastCo2 <= 0.05 && clean >= 3];
  const pts = Math.max(0, Math.round(ren * 600 + (90 - usd) * 8 - co2 * 25 - falla * 0.5 + clean * 25 + stars.filter(Boolean).length * 60));
  return { ren, usd, co2, falla, stars, pts, clean };
}

// ---- Interfaz ----
export class U2050 {
  constructor(game) {
    this.g = game; this.S = null; this.view = 'intro';
    $('u2Close').onclick = () => this.close();
  }
  open() {
    const g = this.g; if (g.extras.open && g.extras.open !== 'u2050') $(g.extras.open).classList.add('hidden');
    g.extras.open = 'u2050'; $('u2050').classList.remove('hidden'); g.audio.click(); if (g.stats) g.stats.inc(g.stats.d, 'u2050');
    if (!this.S || this.S.done) this.intro(); else this.render();
  }
  close() { $('u2050').classList.add('hidden'); if (this.g.extras.open === 'u2050') this.g.extras.open = null; }
  intro() {
    this.view = 'intro';
    $('u2Body').innerHTML = `<div class="u2intro">
      <p class="u2lead">Hoy, casi toda la electricidad de Uruguay sale del agua, el viento, la biomasa y el sol: en 2024, el 99 %. Pero la demanda crece, los molinos envejecen y el clima no avisa. <b>Vos decidís cómo llegar a 2050.</b></p>
      <ul><li><b>5 turnos</b> de cinco años. En cada uno tenés un presupuesto para invertir; lo que no gastás queda para el siguiente.</li>
      <li>Después de invertir, el juego <b>simula el período hora por hora</b>: si sobra energía se guarda, se exporta o se tira; si falta, se quema combustible, se compra afuera… o hay apagón.</li>
      <li>El clima cambia: hay años secos (como la sequía de 2022-2023) y años lluviosos. El pronóstico ayuda, pero no es seguro.</li>
      <li>Al final se mide: <b>% renovable, costo de la energía, CO₂ y apagones</b>. No hay una sola forma de ganar.</li></ul>
      <p class="u2note">Se arranca con datos reales de hoy (UTE, ADME, MIEM). Los precios futuros y las inversiones son aproximados y simplificados para el juego.</p>
      <div class="u2btns"><button class="btn" id="u2Start" type="button">Empezar en 2026</button>${this.best().length ? '<button class="btn ghost" id="u2Rank" type="button">Mejores partidas</button>' : ''}</div></div>`;
    $('u2Start').onclick = () => { this.S = newState(); this.prePeriod(); };
    if ($('u2Rank')) $('u2Rank').onclick = () => this.ranking();
    this.header();
  }
  header() {
    const S = this.S, H = $('u2Head');
    if (!S || this.view === 'intro') { H.innerHTML = '<b>Uruguay 2050</b><span>El simulador de la matriz eléctrica</span>'; return; }
    const spent = this.spent();
    H.innerHTML = `<b>Uruguay 2050</b><span>${S.done ? 'Resultado final' : 'Turno ' + (S.p + 1) + ' de 5 · ' + PERIODS[S.p]}</span>${S.done || this.view !== 'plan' ? '' : `<span class="u2money">Presupuesto: <em>${fmt(S.budget - spent)}</em> de ${fmt(S.budget)} millones de USD</span>`}`;
  }
  // antes de invertir: pronóstico y, a veces, un evento anunciado
  prePeriod() {
    const S = this.S; planPeriod(S);
    this.view = 'plan'; this.render();
    if (S.pre === 'datos') this.ask();
  }
  warn() {
    const S = this.S, w = t => `<div class="u2ev warn"><b>¡Atención!</b><span>${t}</span></div>`;
    if (S.p === 1 && !S.lv.ext) return w('Los primeros parques eólicos (1.500 MW) cumplen 20 años de contrato hacia 2036-2040. Se pueden extender en este turno o en el próximo.');
    if (S.p === 2 && !S.lv.ext) return w('Los 1.500 MW de parques eólicos viejos se retiran al empezar 2041, salvo que los extiendas ahora.');
    if (S.p === 3) return w('Se retiran motores térmicos viejos: quedan 900 MW de respaldo fósil.' + (S.lv.ext ? '' : ' Y los parques eólicos viejos ya no están.'));
    if (S.p === 4) return w('Último turno: los parques eólicos viejos llegan a 30 años y salen de servicio, y la térmica vieja baja a 600 MW. ¡Que no falte potencia!');
    return '';
  }
  ask() {
    const box = $('u2Ask'); if (!box) return; const E = EVENTS.datos;
    box.innerHTML = `<b>${E.t}</b><p>${E.d}</p><div class="u2btns"><button class="btn" type="button" id="u2Yes">Sí, que venga</button><button class="btn ghost" type="button" id="u2No">No, gracias</button></div>`;
    box.classList.remove('hidden');
    $('u2Yes').onclick = () => { answerDatos(this.S, true); box.classList.add('hidden'); this.render(); };
    $('u2No').onclick = () => { answerDatos(this.S, false); box.classList.add('hidden'); this.render(); };
  }
  spent() { const S = this.S; let s = 0; for (const o of OPTS) s += (S.cart[o.k] || 0) * this.price(o); return s; }
  price(o) { const S = this.S; let c = o.cost(S.p); if ((o.k === 'sol' || o.k === 'bat') && S.pre === 'paneles') c = Math.round(c * EVENTS.paneles.cheap); return c; }
  level(o) { const S = this.S; return (S.lv[o.k] || 0) + (S.cart[o.k] || 0); }
  render() {
    const S = this.S; this.header(); if (this.view !== 'plan') return;
    const last = S.hist[S.hist.length - 1], left = S.budget - this.spent();
    const ev = S.pre ? EVENTS[S.pre] : null;
    const cards = OPTS.filter(o => !o.only || o.only(S.p)).map(o => {
      const n = S.cart[o.k] || 0, price = this.price(o), full = o.max && this.level(o) >= o.max, cant = price > left;
      return `<div class="u2card${n ? ' on' : ''}"><div class="u2ct"><span class="u2ic">${o.icon}</span><b>${o.name}</b><small>${o.unit}</small></div><p>${o.d}</p>
        <div class="u2cb"><span class="u2price">${fmt(price)} M</span><button class="btn ghost u2m" data-k="${o.k}" data-d="-1" type="button" ${n ? '' : 'disabled'} aria-label="Quitar ${o.name}">−</button><span class="u2n">${n}</span><button class="btn u2p" data-k="${o.k}" data-d="1" type="button" ${full || cant ? 'disabled' : ''} aria-label="Agregar ${o.name}">+</button></div>
        ${full ? '<em class="u2max">máximo alcanzado</em>' : ''}</div>`;
    }).join('');
    const c = S.cap, capRows = [['hidro', c.hidro], ['eol', c.eolOld + c.eol], ['sol', c.solOld + c.sol], ['bio', c.bio], ['bat', c.bat], ['gas', c.gas], ['ter', c.ter], ['h2', c.h2]];
    const cart = S.cart, add = { eol: (cart.eol || 0) * 300, sol: (cart.sol || 0) * 300, bio: (cart.bio || 0) * 100, bat: (cart.bat || 0) * 200, gas: (cart.gas || 0) * 300, h2: (cart.h2 || 0) * 100 };
    const maxCap = Math.max(...capRows.map(r => r[1] + (add[r[0]] || 0)), 1) * 1.02;
    $('u2Body').innerHTML = `<div class="u2grid">
      <section class="u2left">
        <div class="u2kpis">${last ? this.kpis(last) : '<div class="u2k"><small>Punto de partida (2024)</small><b>99 %</b><span>renovable</span></div><div class="u2k"><small>Demanda</small><b>12,3 TWh</b><span>por año</span></div><div class="u2k"><small>Pico</small><b>2.500 MW</b><span>en 2025</span></div>'}</div>
        <h4>Potencia instalada (MW)</h4>
        <div class="u2caps">${capRows.map(([k, v]) => `<div class="u2cap"><span>${SRC[k][0]}</span><i style="width:${(v / maxCap * 100).toFixed(1)}%;background:${trama(k).css}"></i>${add[k] ? `<i class="u2add" style="width:${(add[k] / maxCap * 100).toFixed(1)}%;margin-left:${(v / maxCap * 100).toFixed(1)}%;background:${trama(k).css}"></i>` : ''}<em>${fmt(v)}${add[k] ? ' +' + fmt(add[k]) : ''}</em></div>`).join('')}</div>
        <p class="u2small">Interconexión con Brasil y Argentina: ${fmt(c.ic)} MW${S.extra ? ' · Centro de datos: +' + S.extra + ' MW de demanda' : ''}</p>
        ${S.hist.length ? '<h4>Tu camino</h4><canvas id="u2Hist" width="460" height="150"></canvas>' : ''}
      </section>
      <section class="u2right">
        <div class="u2fc"><b>${FORECAST[S.fc][0]}</b>${S.p === 0 ? '<span>Empezás con la matriz de hoy. La demanda crece cerca de 1,6 % por año.</span>' : ''}${ev ? `<div class="u2ev"><b>${ev.t}</b><span>${ev.d}</span></div>` : ''}${this.warn()}</div>
        <div id="u2Ask" class="u2ask hidden"></div>
        <div class="u2cards">${cards}</div>
        <div class="u2foot"><span>Te quedan <b>${fmt(left)}</b> millones</span><button class="btn" id="u2Go" type="button">Simular ${PERIODS[S.p]} ▶</button></div>
      </section></div>`;
    $('u2Body').querySelectorAll('.u2m,.u2p').forEach(b => b.onclick = () => { const k = b.dataset.k, d = +b.dataset.d; S.cart[k] = Math.max(0, (S.cart[k] || 0) + d); this.g.audio.click(); this.render(); const f = $('u2Body').querySelector(`[data-k="${k}"][data-d="${d}"]`); if (f && !f.disabled) f.focus({ preventScroll: true }); });
    $('u2Go').onclick = () => this.run();
    if (S.hist.length) this.histChart($('u2Hist'));
  }
  kpis(r) {
    const tile = (lab, val, unit, good) => `<div class="u2k ${good ? 'good' : 'bad'}"><small>${lab}</small><b>${val}</b><span>${unit}</span></div>`;
    return tile('Renovable', fmt(r.renov * 100) + ' %', 'de la demanda', r.renov >= 0.95) + tile('Costo', fmt(r.usd) + ' USD', 'por MWh', r.usd <= 53) + tile('CO₂', fmt(r.co2, 2) + ' Mt', 'por año', r.co2 < 0.3) + tile('Apagones', fmt(r.fallaH) + ' h', 'por año', r.fallaH === 0);
  }
  // aplicar inversiones, retiros y eventos; simular; mostrar resultados
  run() {
    const S = this.S, res = runPeriod(S, this.spent());
    this.g.audio.ok && this.g.audio.ok();
    this.result(res);
  }
  result(r) {
    const S = this.S; this.view = 'result'; this.header();
    const rainTxt = { seco: 'Año seco: poca agua en las represas', normal: 'Año normal de lluvias', lluvioso: 'Año lluvioso: las represas a pleno' }[r.rain];
    const ev = r.ev ? EVENTS[r.ev] : null, last = S.p >= 4;
    $('u2Body').innerHTML = `<div class="u2res">
      <div class="u2news"><small>${r.period} · el diario</small><b>${this.headline(r)}</b></div>
      <div class="u2kpis">${this.kpis(r)}</div>
      <div class="u2row"><div class="u2tag">${rainTxt}</div>${ev ? `<div class="u2tag ev"><b>${ev.t}:</b> ${ev.d}</div>` : ''}</div>
      <h4>Una semana de invierno de ${r.yr}, hora por hora</h4>
      <canvas id="u2Week" width="900" height="250"></canvas>
      <div class="u2legend">${['hidro', 'bio', 'eol', 'sol', 'bat', 'gas', 'ter', 'imp', 'falla', 'exp', 'h2', 'vert'].map(k => `<span><i style="background:${trama(k).css}"></i>${SRC[k][0]}</span>`).join('')}<span><i class="u2line"></i>Demanda</span></div>
      <p class="u2tip">${this.tip(r)}</p>
      <div class="u2btns"><button class="btn" id="u2Next" type="button">${last ? 'Ver el resultado final ▶' : 'Seguir a ' + PERIODS[S.p + 1] + ' ▶'}</button></div></div>`;
    this.weekChart($('u2Week'), r);
    $('u2Next').onclick = () => { if (last) { S.done = true; this.final(); } else { S.p++; this.prePeriod(); } };
    try { $('u2Next').focus({ preventScroll: true }); } catch (e) { /* sin foco */ }
  }
  headline(r) {
    const E = r.E;
    if (r.fallaH > 40) return `Apagones: ${fmt(r.fallaH)} horas sin luz en el año`;
    if (r.renov >= 0.995 && r.usd < 55) return 'Energía 100 % renovable y más barata: el mundo mira a Uruguay';
    if (r.rain === 'seco' && r.renov >= 0.95) return 'Sequía, pero las luces siguieron prendidas: el viento y el sol aguantaron';
    if (r.rain === 'seco') return `La sequía obliga a quemar combustible: ${fmt(r.co2, 2)} millones de toneladas de CO₂`;
    if (E.vert > 1.2) return `Se tiró energía: ${fmt(E.vert, 1)} TWh vertidos porque no había dónde usarla`;
    if (E.exp > 1.5) return `Récord de exportación: ${fmt(E.exp, 1)} TWh vendidos a los vecinos`;
    if (r.usd > 75) return `La factura sube: la energía cuesta ${fmt(r.usd)} USD por MWh`;
    if (E.h2 > 0.3) return `Camiones a hidrógeno verde: ${fmt(r.h2t)} toneladas hechas con energía que sobraba`;
    return `${fmt(r.renov * 100)} % renovable en ${r.yr}`;
  }
  tip(r) {
    const E = r.E, c = this.S.cap;
    if (r.fallaH > 0) return 'Valeria: “Hubo horas sin luz. Faltó potencia firme en la hora pico: baterías, biomasa, gas o más interconexión ayudan.”';
    if (r.rain === 'seco' && r.renov < 0.95) return 'Valeria: “Con poca agua, el hueco lo llenaron la importación y la térmica. Para los años secos sirve tener más viento y sol de los que hacen falta en un año normal, y baterías para la noche.”';
    if (E.imp > 1) return `Valeria: “Compramos ${fmt(E.imp, 1)} TWh afuera. Sirve, pero dependemos de que los vecinos tengan para vender: no siempre pueden.”`;
    if (r.renov < 0.95) return 'Valeria: “La demanda crece más rápido que lo que construimos. Si no sumamos generación, el combustible tapa la diferencia.”';
    if (E.vert > 0.8 && c.bat < 600) return 'Valeria: “Se tiró mucha energía de madrugada y al mediodía. Baterías, hidrógeno o una red inteligente la aprovecharían… y ojo: lo vertido igual se paga.”';
    if (E.ter + E.gas > 1) return 'Valeria: “La térmica trabajó mucho: cara y con CO₂. Fijate qué horas quedan cubiertas con combustible en el gráfico.”';
    if (r.usd > 70) return 'Valeria: “Funciona, pero es cara. Lo más barato hoy es la eólica y la solar nueva; lo vertido y la térmica encarecen todo.”';
    return 'Valeria: “Bien balanceado. Pensá en lo que viene: la demanda sigue creciendo y los parques viejos se retiran.”';
  }
  // ---- gráficos ----
  weekChart(cv, r) {
    const { g, W, H } = fit(cv, 260), pad = 62, n = r.week.length;
    const top = Math.max(...r.week.map(h => Math.max(h.d, h.hidro + h.bio + h.eol + h.sol + h.bat + h.gas + h.ter + h.imp + h.falla))) * 1.08;
    const X = i => pad + (W - pad - 8) * i / (n - 1), Y = v => H - 22 - (H - 34) * v / top;
    g.clearRect(0, 0, W, H); g.fillStyle = '#0f2140'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.fillStyle = '#a9bbd6'; g.font = '700 16px Nunito,sans-serif';
    for (let v = 0; v <= top; v += 500) { g.beginPath(); g.moveTo(pad, Y(v)); g.lineTo(W - 8, Y(v)); g.stroke(); g.fillText(v >= 1000 ? fmt(v / 1000, 1) + ' GW' : v + '', 2, Y(v) + 4); }
    ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'].forEach((d, i) => g.fillText(d, X(i * 24 + 10), H - 6));
    // pila de lo que se consume en el país (de abajo hacia arriba)
    const order = ['hidro', 'bio', 'eol', 'sol', 'bat', 'gas', 'ter', 'imp', 'falla'], base = new Float32Array(n);
    // parte del viento y del sol que se usa en el país (el resto va a baterías, hidrógeno, exportación o se vierte)
    const used = r.week.map(h => { const sur = h.ch + h.h2 + h.exp + h.vert, gen = h.eol + h.sol || 1, k = Math.max(0, 1 - sur / gen); return { eol: h.eol * k, sol: h.sol * k }; });
    for (const k of order) {
      g.beginPath(); g.moveTo(X(0), Y(base[0]));
      const v = r.week.map((h, i) => (k === 'eol' || k === 'sol') ? used[i][k] : h[k]);
      for (let i = 0; i < n; i++) g.lineTo(X(i), Y(base[i] + v[i]));
      for (let i = n - 1; i >= 0; i--) g.lineTo(X(i), Y(base[i]));
      g.closePath(); g.fillStyle = g.createPattern(trama(k).c, 'repeat'); g.fill(); for (let i = 0; i < n; i++) base[i] += v[i];
    }
    // lo que sobra, por encima de la demanda
    for (const k of ['ch', 'h2', 'exp', 'vert']) {
      const col = g.createPattern(trama(k === 'ch' ? 'bat' : k).c, 'repeat'); g.beginPath(); g.moveTo(X(0), Y(base[0]));
      for (let i = 0; i < n; i++) g.lineTo(X(i), Y(base[i] + r.week[i][k]));
      for (let i = n - 1; i >= 0; i--) g.lineTo(X(i), Y(base[i]));
      g.closePath(); g.globalAlpha = 0.55; g.fillStyle = col; g.fill(); g.globalAlpha = 1; for (let i = 0; i < n; i++) base[i] += r.week[i][k];
    }
    g.strokeStyle = '#fff7e6'; g.lineWidth = 2.2; g.beginPath(); r.week.forEach((h, i) => i ? g.lineTo(X(i), Y(h.d)) : g.moveTo(X(i), Y(h.d))); g.stroke();
  }
  histChart(cv) {
    const S = this.S, { g, W, H } = fit(cv, 170), n = 5, bw = Math.min(90, (W - 40) / n - 14);
    g.clearRect(0, 0, W, H); g.fillStyle = '#0f2140'; g.fillRect(0, 0, W, H); g.font = '700 16px Nunito,sans-serif';
    S.hist.forEach((r, i) => {
      const x0 = Math.max(34, (W - n * (bw + 14)) / 2), x = x0 + i * (bw + 14); let y = H - 20; const tot = r.E.demand + r.E.exp + r.E.vert + r.E.h2;
      for (const k of ['hidro', 'bio', 'eol', 'sol', 'gas', 'ter', 'imp']) { const v = r.E[k] / 22 * (H - 34); g.fillStyle = g.createPattern(trama(k).c, 'repeat'); g.fillRect(x, y - v, bw, v); y -= v; }
      g.fillStyle = '#fff7e6'; g.textAlign = 'center'; g.fillText(fmt(r.renov * 100) + '%', x + bw / 2, y - 4); g.fillStyle = '#a9bbd6'; g.fillText(String(r.yr), x + bw / 2, H - 6); g.textAlign = 'left';
      void tot;
    });
    g.fillStyle = '#a9bbd6'; g.fillText('TWh', 2, 12);
  }
  // ---- final ----
  score() { return scoreOf(this.S); }
  final() {
    const S = this.S, sc = this.score(); this.view = 'final'; this.header();
    const names = ['Todo renovable', 'Energía barata', 'Sin apagones', 'Rumbo a la neutralidad'], why = ['≥ 95 % renovable en los cinco períodos', 'costo medio de 50 USD/MWh o menos: más barata que hoy (unos 53)', 'ni una hora sin luz', 'casi sin CO₂ eléctrico en 2050 y transporte limpio (3 niveles entre autos, hidrógeno y boom eléctrico)'];
    const perfil = sc.stars.filter(Boolean).length === 4 ? 'Planificaste como un equipo de ingeniería de primera: limpio, barato y seguro.' : sc.falla > 0 ? 'Te quedaste corto de potencia firme: en el sistema eléctrico la seguridad va primero.' : sc.usd > 65 ? 'Lograste una red limpia, pero cara. Construir de más también se paga.' : sc.co2 > 4 ? 'La red funcionó, pero quemó bastante combustible en los años secos.' : 'Un camino equilibrado, con algunas cosas para ajustar.';
    $('u2Body').innerHTML = `<div class="u2res">
      <div class="u2news big"><small>Uruguay, 2050</small><b>${sc.stars[3] && sc.stars[0] ? 'Uruguay llega a 2050 con electricidad limpia y transporte en camino a la neutralidad de CO₂' : sc.falla > 0 ? 'Uruguay llega a 2050, pero con apagones en el camino' : sc.ren >= 0.95 ? 'Uruguay sostiene su electricidad casi 100 % renovable hasta 2050' : 'Uruguay llega a 2050 con más combustible del que quería'}</b></div>
      <div class="u2kpis">${this.kpis({ renov: sc.ren, usd: sc.usd, co2: sc.co2 / 25, fallaH: Math.round(sc.falla / 25) })}</div>
      <p class="u2small">Promedios por año de toda la partida. CO₂ total 2026-2050: ${fmt(sc.co2, 1)} millones de toneladas.</p>
      <div class="u2stars">${names.map((n, i) => `<div class="${sc.stars[i] ? 'on' : ''}"><b>${sc.stars[i] ? '★' : '☆'} ${n}</b><span>${why[i]}</span></div>`).join('')}</div>
      <p class="u2lead">${perfil}</p>
      <canvas id="u2Hist" width="460" height="150"></canvas>
      <p class="u2note">Uruguay se propuso como meta aspiracional la neutralidad de CO₂ al 2050 (Estrategia Climática de Largo Plazo, 2021). No alcanza con la electricidad: el transporte y la industria también cuentan.</p>
      <div class="u2score"><span>Puntaje: <b>${fmt(sc.pts)}</b></span><input id="u2Ini" maxlength="3" placeholder="ABC" aria-label="Tus iniciales (3 letras)"><button class="btn" id="u2Save" type="button">Guardar</button></div>
      <div class="u2btns"><button class="btn ghost" id="u2Again" type="button">Jugar de nuevo</button><button class="btn ghost" id="u2Rank" type="button">Mejores partidas</button></div></div>`;
    this.histChart($('u2Hist'));
    $('u2Again').onclick = () => { this.S = newState(); this.prePeriod(); };
    $('u2Rank').onclick = () => this.ranking();
    $('u2Save').onclick = () => { const ini = ($('u2Ini').value || '???').toUpperCase().replace(/[^A-ZÑ0-9]/g, '').slice(0, 3) || '???'; saveRecord('u2050', { ini, pts: sc.pts, stars: sc.stars.filter(Boolean).length }, (a, b) => b.pts - a.pts); this.ranking(); };
    this.g.audio.fanfare && this.g.audio.fanfare(); if (sc.stars.filter(Boolean).length >= 3) this.g.confetti && this.g.confetti(60);
  }
  best() { return loadRecords('u2050'); }
  ranking() {
    this.view = 'rank'; this.header(); const b = this.best();
    $('u2Body').innerHTML = `<div class="u2res"><h3>Mejores partidas en esta computadora</h3><ol class="u2rank">${b.length ? b.map(r => `<li><b>${r.ini}</b><span>${'★'.repeat(r.stars)}<i>${'☆'.repeat(4 - r.stars)}</i></span><em>${fmt(r.pts)}</em></li>`).join('') : '<li>Todavía no hay partidas guardadas.</li>'}</ol>
      <div class="u2btns"><button class="btn" id="u2Again" type="button">Jugar</button></div></div>`;
    $('u2Again').onclick = () => { this.S = newState(); this.prePeriod(); };
  }
}

// ---- récords locales (iniciales y puntaje: sin datos personales) ----
const RKEY = 'capi-records';
export function loadRecords(k) { try { const d = JSON.parse(localStorage.getItem(RKEY) || '{}'); return Array.isArray(d[k]) ? d[k] : []; } catch (e) { return []; } }
export function saveRecord(k, rec, cmp) { try { const d = JSON.parse(localStorage.getItem(RKEY) || '{}'); const a = (Array.isArray(d[k]) ? d[k] : []).concat([rec]).sort(cmp).slice(0, 5); d[k] = a; localStorage.setItem(RKEY, JSON.stringify(d)); return a; } catch (e) { return []; } }
export function wipeRecords() { try { localStorage.removeItem(RKEY); } catch (e) { /* sin almacenamiento */ } }
