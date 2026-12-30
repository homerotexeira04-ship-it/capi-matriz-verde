import { sombrasPlaca, mapaSombra, RecorteSombra } from './sombras.js';
import { barrancas, verBarrancas } from './barranca.js';
import { capas } from './pelaje.js';
// Arranque del juego: render, cámara isométrica orbital, entrada (teclado, ratón y táctil) y bucle principal.
import { vidaGente, QUIEN } from './figuras.js';
import * as THREE from 'three';
import { Ritmo } from './ritmo.js';
import { Turnos } from './turnos.js';
import { portadaMuseo } from './portada.js';
import { Obras } from './obras.js';
import { trozar } from './malla.js';
import './luz.js';
import { Calidad } from './calidad.js';
import { fundir } from './fundir.js';
import { matricesLivianas } from './matrices.js';
import { Ahorro } from './ahorro.js';
import { clamp, lerp, damp, angDiff, smooth, mandos, sostener } from './util.js';
import { B, BND, POS, ZONES, CITY_Y, coastD, westD, channelD, MUSEO_OFF, ESTACION } from './terrain.js';
import { EnergyGrid } from './grid.js';
import { World, canvasTex, offsetWorld } from './world.js';
import { buildCity, buildHydro, buildWind, buildSolar, buildBiomass, buildRoads, buildLines, buildFlora, buildStops, buildSur } from './sectors.js';
import { FX } from './fx.js';
import { Capi } from './capi.js';
import { Actors } from './actors.js';
import { AudioSynth } from './audio.js';
import { UI, drawFace } from './ui.js';
import { Retratos, usarRetratos } from './retratos.js';
import { Charla } from './charla.js';
import { Pista } from './pista.js';
import { PISTAS } from './pistas.js';
import { PiUI } from './pistaui.js';
import { ManiobraSola, TIENE3D } from './maniobras.js';
import { JUEGOS, esJuego, crearJuego } from './juegos.js';
import { Podio } from './copa.js';
import { Minigames } from './minigames.js';
import { Missions, SEQ, CAPS } from './missions.js';
import { NavGrid } from './nav.js';
import { Extras } from './extras.js';
import { Vida, buildSalto, CLEAR } from './vida.js';
import { Social, buildSocial, CLEAR2 } from './social.js';
import './arcade.js';
import './casa.js';
import { buildTransicion, CLEAR6 } from './transicion.js';
import { Medidor } from './medidor.js';
import { buildPradera } from './pradera.js';
import { buildNorte } from './norte.js';
import { Rural, buildRural } from './rural.js';
import { Rincones, buildRincones } from './rincones.js';
import { Lago } from './lago.js';
import { buildBodega } from './bodega.js';
import { Arqueo, buildArqueo, CAMP } from './arqueo.js';
import { Secretos } from './secretos.js';
import { U2050 } from './u2050.js';
import { Dron, PAD, RING_PTS } from './dron.js';
import { SGrande, MIRADOR, buildAsahi } from './sgrande.js';
import { paintStatic } from './pintura.js';
import { giraContraluz } from './luz.js';
import { conHuesos } from './esqueleto.js';
import { Viento, buildPiedra } from './viento.js';
import { Limpieza, buildReel } from './limpieza.js';
import { Safari } from './safari.js';
import { Vitrinas } from './vitrinas.js';
import { Preguntas } from './preguntas.js';
import { Vista } from './vista.js';
import { Campo } from './campo.js';
import { buildDestinos } from './destinos.js';
import { Viajes } from './viajes.js';
import { Detalle } from './detalle.js';
import { Stats, Guide, Settings, drawSuperFace } from './guia.js';
import { Tutorial } from './tutorial.js';
import { Vecinos } from './vecinos.js';
import { Fiestas, FIESTAS } from './fiestas.js';
import { buildBarrios, CLEAR3 } from './barrios.js';
import { Urbano } from './urbano.js';
import { buildMuseo, Museo, CLEAR4 } from './museo.js';
import { Escuela } from './escuela.js';
import { Internacional, buildIntlSalto, CLEAR5 } from './intl.js';
import { Mapa } from './mapa.js';
import { Muestras } from './muestras.js';
import { Post } from './post.js';
import { buildCorte, Corte } from './corte.js';
import { Loader, nextFrame } from './carga.js';
import { iniciaTactil, tac } from './tactil.js';
import { nino } from './ninos.js';

const $ = id => document.getElementById(id);
const FOV = 40;

const MINCAP = [23, 28];   // minutos medidos de cada capítulo de la historia larga
// Tomas de la demostración: x, z, distancia, giro, cámara baja (0-1), hora, duración y recorrido de Capi
const SHOTS = [
  { x: -44, z: 40, d: 50, yaw: -0.55, low: 0.12, h: 19.4, t: 10, capi: [-36.4, 47, -47, 37.6] },
  { x: -122, z: -100, d: 76, yaw: 0.18, low: 0.45, h: 10.5, t: 10, rainbow: true },
  { x: -42, z: -4, d: 54, yaw: 2.75, low: 0.5, h: 6.7, t: 10 },
  { x: -46, z: 2, d: 40, yaw: 2.35, low: 0.4, h: 10.5, t: 10, capi: [-49, -4.5, -30, -4.5] },
  { x: 62, z: -8, d: 60, yaw: 0.9, low: 0.55, h: 16, t: 9 },
  { x: 78, z: -73, d: 42, yaw: -0.25, low: 0.35, h: 11.5, t: 10 },
  { x: -30, z: 80, d: 58, yaw: 0.3, low: 0.6, h: 18.4, t: 10, capi: [-22.4, 73.4, -46, 74] },
  { x: -34, z: -19, d: 20, yaw: 2.6, low: 0.3, h: 9, t: 9 },
  { x: -100, z: 56, d: 62, yaw: 1.25, low: 0.5, h: 19.6, t: 10 },
  { x: 26, z: -10, d: 44, yaw: 0.7, low: 0.45, h: 12.5, t: 9 },
  { x: -40, z: 38, d: 70, yaw: 2.6, low: 0.4, h: 17.2, t: 10 },
  { x: 18, z: -80, d: 50, yaw: 0.2, low: 0.4, h: 13, t: 9, capi: [13.5, -66, 13.5, -78] },
  { x: -30, z: 45, d: 96, yaw: -0.5, low: 0.3, h: 21.5, t: 10 },
  { x: -66, z: -68, d: 44, yaw: 0.3, low: 0.45, h: 16.4, t: 10 },
  { x: -4, z: 40, d: 40, yaw: 0.12, low: 0.35, h: 18.8, t: 9 },
  { x: -64, z: 0, d: 150, yaw: -1.05, low: 0.1, h: 11.5, t: 10 }
];
class Game {
  constructor(L) {
    this.L = L; this.loaded = false;
    const canvas = $('gl');
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.reinicia('Se cortó la imagen. El juego se abre de nuevo solo…'); });   // la placa de video se reinició: lo pintado en ella se perdió
    // El postproceso ya suaviza los bordes en su propio búfer (MSAA x4): pedirle antialias también al lienzo solo gasta
    // memoria de video y un paso por cuadro. El lienzo lo hace solo si no hay postproceso (sin WebGL 2, o ?post=0).
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !postWillAA(), stencil: true, powerPreference: 'high-performance' });
    { const e = r.getContext().getExtension('WEBGL_provoking_vertex'); if (e) e.provokingVertexWEBGL(e.FIRST_VERTEX_CONVENTION_WEBGL); }   // en Windows, los datos «sin mezclar» de la pintura salen gratis solo así
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75)); r.shadowMap.enabled = true; r.localClippingEnabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; sombrasPlaca(r);
    this.post = new Post(r);   // resplandor, maqueta y color por hora
    this.medidor = new Medidor(this);   // cuadros por segundo, para el personal (modo SuperCapi)
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 1, 2200);
    this.grid = new EnergyGrid(); this.audio = new AudioSynth(); this.fx = new FX(this.scene); this.fx.glow.mat.uniforms.uTope.value = 0.055;
    // un toque durante la carga ya habilita el sonido (los navegadores lo piden), pero queda en silencio hasta terminar
    this.audio.hold = true;
    for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, () => this.audio.start(), { capture: true, passive: true });
    this.ready = this.init(r);
  }

  // Construcción del diorama por etapas, con la barra de la pantalla de carga (carga.js)
  async init(r) {
    const L = this.L, w = this.world = await L.step('relieve', () => {
      const w = new World(this.scene, r);
      const li = $('logoLargo');
      if (li && li.naturalWidth) w.logoTex = canvasTex(720, 200, (g) => { g.fillStyle = '#0f2140'; g.fillRect(0, 0, 720, 200); g.strokeStyle = '#ffc93c'; g.lineWidth = 10; g.strokeRect(5, 5, 710, 190); const k = Math.min(640 / li.naturalWidth, 150 / li.naturalHeight), iw = li.naturalWidth * k, ih = li.naturalHeight * k; g.drawImage(li, (720 - iw) / 2, (200 - ih) / 2, iw, ih); });
      const ii = $('logoIso');
      if (ii && ii.naturalWidth) w.isoTex = canvasTex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); const k = Math.min(250 / ii.naturalWidth, 250 / ii.naturalHeight), iw = ii.naturalWidth * k, ih = ii.naturalHeight * k; g.drawImage(ii, (256 - iw) / 2, (256 - ih) / 2, iw, ih); });
      w.clear = CLEAR.concat(CLEAR2, CLEAR3, CLEAR4, CLEAR5, CLEAR6);
      return w;
    });
    await L.step('calles', () => { buildRoads(w); buildCity(w); });
    await L.step('represa', () => { buildHydro(w); });
    await L.step('centrales', () => { buildWind(w); buildPiedra(w); buildSolar(w); buildReel(w); buildBiomass(w); buildTransicion(w); buildLines(w); });
    await L.step('barrios', () => { buildBarrios(w); buildStops(w); buildIntlSalto(w); });
    await L.step('museo', () => { buildMuseo(offsetWorld(w, MUSEO_OFF[0], MUSEO_OFF[1])); buildCorte(w); });
    await L.step('flora', () => { buildFlora(w); buildSur(w); buildBodega(w); buildSalto(w); buildSocial(w); buildPradera(w); buildNorte(w); buildRural(w); buildRincones(w); buildArqueo(w); buildAsahi(w); w.noTrees.push([PAD[0] - 9, PAD[0] + 10, PAD[1] - 6, PAD[1] + 7], [MIRADOR[0] - 8, MIRADOR[0] + 7, MIRADOR[1] - 15, MIRADOR[1] + 15], [-84, -77, -117, -109], ...RING_PTS.map(([x, z]) => [x - 4, x + 4, z - 4, z + 4])); });
    await L.step('unir', () => { w.finalize(); paintStatic(this.scene); });   // texturas pintadas de 64 bits en todo lo fijo
    await L.step('luces', () => { w.nightLights(); w.groundShadows(); w.buildPuddles(); });
    await L.step('detalle', () => { this.detalle = new Detalle(w); });
    await L.step('capi', () => { this.capi = new Capi(this.scene, w, this.fx, this.audio); this.fundidas = fundir(this.capi); this.actors = new Actors(w, this.scene); });
    await L.step('barrancas', () => { barrancas(w); });
    await L.step('caminos', () => { this.capi.nav = new NavGrid(w); });
    await L.step('viajes', () => { buildDestinos(w); });
    await L.step('sistemas', () => this.systems());
    await L.step('fiestas', async sub => { const ks = Object.keys(FIESTAS); for (const [i, k] of ks.entries()) { this.fiestas.prebuild(k); await sub((i + 1) / ks.length); } });
    { const agua = []; this.scene.traverse(o => { if (o.isMesh && o.material === w.waterMat) agua.push(o); }); for (const m of agua) trozar(m, 70); }   // el río y el lago, en baldosas
    this.scene.updateMatrixWorld(true); paintStatic(this.scene, { big: true });   // lo fijo que se armó después: destinos, fiestas, ruinas
    await L.step('retratos', () => { usarRetratos(this.retratos = new Retratos(this)); this.retratos.calentar(); this.charla.calentar(); this.vecinos.cartel(); drawFace($('fadeFace').getContext('2d'), 'capi', 0, false, this.extras.colors()); });
    await L.step('mapa', () => { w.liftMarkers(); this.mapa.build(); });   // el mapa grande se termina de dibujar de a poco, mientras se juega
    await L.step('sonidos', sub => { this.muestras.onProgress = u => { sub(u); }; return this.muestras.predecode().then(() => { this.muestras.onProgress = null; }); });
    await L.step('sombreadores', () => this.warmCompile());
    await L.step('placa', () => this.warmGPU());
    await L.step('cuadros', async sub => {   // los primeros cuadros de verdad, todavía tapados por la pantalla de carga
      this.last = performance.now(); requestAnimationFrame(t => this.frame(t));
      const t0 = performance.now();   // al menos 2 cuadros; hasta 8 si salen rápido (en una PC lenta no se alarga de más)
      for (let i = 1; i <= 8; i++) { await nextFrame(); if (i >= 2 && performance.now() - t0 > 700) break; if (i % 2 === 0) await sub(i / 8); }
    });
    this.refreshTitle();
    this.titleIdle = 0; this.lastInput = performance.now();
    this.loaded = true; document.body.classList.remove('loading');
    const t = $('title'); if (t) t.inert = false;
    this.audio.release();
    await L.finish();
  }
  // Todos los sistemas del juego: personajes, misiones, interfaz, fiestas, mapa, sonido…
  systems() {
    const w = this.world;
    this.capiLight = new THREE.PointLight(0xfff0c8, 0, 22, 1.6); this.scene.add(this.capiLight);
    // las luces también en la capa de la silueta de Capi: así cada pasada ve las mismas luces y las sombras usan
    // siempre la misma versión de sus sombreadores (si no, al empezar a jugar se compilaban otras y trababa un cuadro)
    this.scene.traverse(o => { if (o.isLight) o.layers.enable(1); });
    const ring = this.ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.8, 20), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.9, depthWrite: false, fog: false }));
    ring.rotation.x = -Math.PI / 2; ring.visible = false; ring.renderOrder = 9; this.scene.add(ring);
    this.xray = new THREE.MeshBasicMaterial({ color: 0xffc93c, transparent: true, opacity: 0.6, depthFunc: THREE.GreaterDepth, depthWrite: false, fog: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp }); conHuesos(this.xray);
    this.ui = new UI(this); { const ff = $('fadeFace'); if (ff) drawFace(ff.getContext('2d'), 'capi', 0, false, null); } this.mg = new Minigames(this.audio); this.missions = new Missions(this);
    this.stats = new Stats(); window.__capiSettings = Settings; Settings.apply(); this.guide = new Guide(this);
    this.extras = new Extras(this); this.vida = new Vida(this); this.social = new Social(this); this.tut = new Tutorial(this); this.vecinos = new Vecinos(this); this.fiestas = new Fiestas(this); this.urbano = new Urbano(this); this.intl = new Internacional(this); this.mapa = new Mapa(this); this.muestras = new Muestras(this.audio); this.corte = new Corte(this); this.museo = new Museo(this); this.escuela = new Escuela(this); Settings.onFest = k => this.fiestas.set(k); this.fiestas.set(Settings.fest);
    this.viento = new Viento(this); this.limpieza = new Limpieza(this); this.mods = [this.viento, this.limpieza];
    this.campo = new Campo(this); this.safari = new Safari(this); this.viajes = new Viajes(this); this.arqueo = new Arqueo(this); this.secretos = new Secretos(this); this.u2050 = new U2050(this); this.dron = new Dron(this); this.sgrande = new SGrande(this);
    this.lago = new Lago(this); this.mods.push(this.lago); this.rural = new Rural(this); this.mods.push(this.rural); this.rincones = new Rincones(this); this.mods.push(this.rincones);   // el norte: vecinos, lancha solar y la gran bajante
    this.charla = new Charla(this);   // cámara cerca de las caras al hablar
    this.turnos = new Turnos(this); this.ritmo = new Ritmo(this); this.obras = new Obras(this); this.mods.push(this.obras); this.vitrinas = new Vitrinas(this); this.preguntas = new Preguntas(this);
    this.mg.juego = this; this.piUI = new PiUI(this); { const no3 = new URLSearchParams(location.search).get('mg') === '2d' || !this.renderer.capabilities.isWebGL2; this.mg.T3 = { on: !no3, tiene: TIENE3D, pista: t => t === 'pista:podio' ? { maniobra: ['sync'] } : t.startsWith('pista:') ? PISTAS[t.slice(6)] : esJuego(t) ? JUEGOS[t.slice(6)] || null : null, crear: (m, t, o) => { if (t === 'pista:podio') return new Podio(m, o); if (esJuego(t)) return crearJuego(m, t, o); const d = m.T3.pista(t); return d ? new Pista(m, d, o) : new ManiobraSola(m, t, o); }, fallo: () => { this.piUI.nada(); if (this.capi.root.parent !== this.scene) this.scene.add(this.capi.root); } }; }
    this.mg.onStart = t => this.stats.mgStart(t); this.mg.onEnd = ok => { const a = this.mg.active; this.stats.mgEnd(ok, a); if (this.mode === 'play' && !this.missions.free) this.ritmo.despues(ok, a); if (ok && a && a.tres && a.def) this.missions.logra((a.juego3 ? 'juego:' : 'pista:') + a.def.id, a.juego3 ? (a.res || []).filter(r => r[2]).length : (a.rayos || []).reduce((x, y) => x + (y ? 1 : 0), 0)); };
    this.mode = 'title'; this.panel = false; this.help = false; this.keys = {}; this.jump = false; this.eUsed = false; this.cand = null; this.time = 0;
    this.cam = { yaw: 0.5, yawT: 0.5, dist: 150, distT: 150, target: new THREE.Vector3(-14, 3, 14), inspect: null, inspectT: 0 };
    this.ptr = new Map(); this.drag = null; this.autoQuality = false; this.quality = 0;
    matricesLivianas(this.scene); this.bind(); this.resize(); this.calidad = new Calidad(this); this.ahorro = new Ahorro(this);
    if (this.kioskCfg) this.audio.start();   // el lanzador del kiosco permite sonido sin tocar nada
    this.missions.preset(0); this.grid.step(0); this.grid.fossil = this.grid.out.demand - this.grid.out.ren; this.grid.step(0);
    const level = (mode, grupo = 0, fase = 0) => this.extras.choose('¿Cómo querés jugar?', 'Podés cambiar de idea la próxima vez.', [['Explorador', 'Más tranquilo: palabras más fáciles y más tiempo en los juegos'], ['Ingeniero', 'El desafío completo']].concat(grupo ? [] : [['Somos un grupo', 'Juegan por turnos: un cartel avisa a quién le toca']]), i => i === 2 ? cuantos(mode, fase) : this.play(mode, fase, null, i ? 'ingeniero' : 'explorador', { grupo, tutorial: fase > 0 }));
    const cuantos = (mode, fase) => this.extras.choose('¿Cuántos son?', 'Cada persona va a tener un número. Si son más de seis, armen equipos.', ['Al final, juega uno solo', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis'].map(t => [t, '']), i => level(mode, i ? i + 1 : 0, fase));   // el número de la tecla es la cantidad
    $('bShort').onclick = () => level('corta'); $('bLong').onclick = () => this.extras.choose('Historia larga', 'Son dos capítulos. Se pueden jugar seguidos o en dos visitas.', CAPS.map((c, i) => [`Capítulo ${i + 1}: ${c.t}`, `${c.s} · unos ${MINCAP[i]} minutos`]), i => level('larga', 0, CAPS[i].a));
    $('bCont').onclick = () => { if (this.saved) this.play(this.saved.mode, this.saved.phase, this.saved); };
    $('bSchool').onclick = () => this.escuela.open();
    $('bQuick').onclick = () => this.play('rapida', 0, null, 'explorador');
    $('bGira').onclick = () => this.play('gira', 0, null, 'explorador');
    $('bArq').onclick = () => this.play('arqueo', 0, null, 'explorador');
    $('bDes').onclick = () => this.desafios();
    $('bCred').onclick = () => this.showCredits(null);
    if (this.kioskCfg && !this.kioskCfg.completa) portadaMuseo(this);
    document.querySelectorAll('.bigToggle').forEach(b => { b.onclick = () => Settings.setBig(!Settings.big); });
    w.updateRain(0, {});   // la lluvia se arma ahora (escondida) para que la placa de video la conozca antes de jugar
  }

  // ---------- Calentar la placa de video ----------
  // Se muestra todo lo que existe, también lo escondido (las otras fiestas, la maqueta en corte, la lluvia, los
  // accesorios de Capi…), y sin recortes por cámara: así cada sombreador se compila y cada malla y textura sube a la
  // placa ahora, y no en medio del juego, que es lo que traba un cuadro la primera vez que algo aparece.
  revealAll() {
    const saved = [];
    this.scene.traverse(o => { if (o === this.scene || o.isLight) return; saved.push(o, o.visible, o.frustumCulled); o.visible = true; o.frustumCulled = false; });
    const w = this.world, c0 = w.cityM[0]; c0.material = w.mats.cityCut; w.cortada = null;   // un sector con el material del corte, para que también quede listo
    return () => { c0.material = w.mats.city; for (let i = 0; i < saved.length; i += 3) { saved[i].visible = saved[i + 1]; saved[i].frustumCulled = saved[i + 2]; } };
  }
  // compila los sombreadores en paralelo (si el navegador puede) para la misma salida que usa el juego
  async warmCompile() {
    const r = this.renderer, restore = this.revealAll();
    try {
      this.post.begin();
      if (r.compileAsync) await Promise.race([r.compileAsync(this.scene, this.camera), new Promise(res => setTimeout(res, 20000))]);
      else r.compile(this.scene, this.camera);
    } finally { r.setRenderTarget(null); restore(); }
  }
  // Un cuadro con todo a la vista: escena con sombras y la pasada de silueta de Capi, como en el juego, pero en una
  // imagen chiquita (lo que importa es que la placa conozca cada cosa, no pintar millones de puntos).
  warmGPU() {
    const r = this.renderer, cam = this.camera, sc = this.scene, P = this.post, restore = this.revealAll();
    const rt = P.on ? new THREE.WebGLRenderTarget(64, 36, P.rtOpts) : null;
    const vp = r.getViewport(new THREE.Vector4());
    try {
      r.info.autoReset = false; r.info.reset();
      r.setRenderTarget(rt); if (!rt) r.setViewport(0, 0, 64, 36);
      r.autoClear = true; r.shadowMap.autoUpdate = true; r.shadowMap.needsUpdate = true; cam.layers.set(0);
      mapaSombra(r, this.world.sun.shadow); r.render(sc, cam);
      r.autoClear = false; r.shadowMap.autoUpdate = false; cam.layers.set(1);
      { const X = Object.assign(new THREE.Scene(), { matrixWorldAutoUpdate: false, overrideMaterial: this.xray }); X.children[0] = this.capi.root; r.render(X, cam); }
      cam.layers.set(0); r.autoClear = true;
      this.warmShadowVariants();
      if (P.on) { const k = P.scale; P.scale = 0.5; P.begin(); r.clear(); P.end({ hour: 12, night: 0, storm: 0, dist: 60, focus: this.cam.target, camera: cam }); P.scale = k; P.histOk = false; }   // también la reconstrucción de imagen, por si hace falta
      // esperar a que la placa termine de verdad (si no, ese trabajo caería en el primer cuadro visible)
      const gl = r.getContext(); r.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      this.warmInfo = { programs: r.info.programs.length, geometries: r.info.memory.geometries, textures: r.info.memory.textures, calls: r.info.render.calls };
    } finally {
      sc.overrideMaterial = null; cam.layers.set(0); r.autoClear = true; r.shadowMap.autoUpdate = true;
      r.setRenderTarget(null); r.setViewport(vp); if (rt) rt.dispose(); restore();
    }
  }

  // Las sombras usan un mismo sombreador para casi todo, y three lo vuelve a preparar según el tipo de malla (común
  // o repetida, con o sin color propio) y de qué lado se ve; qué combinación aparece depende de qué hay en cámara.
  // Con una escenita de prueba, fuera de la vista y con las mismas luces que el diorama, quedan todas listas.
  warmShadowVariants() {
    const r = this.renderer, s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.5, 60), all = [];
    const sun = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.set(64, 64);
    sun.position.set(0, 20, -20); sun.target.position.set(0, 0, -20);
    s.add(sun, sun.target, new THREE.PointLight(0xffffff, 0), new THREE.HemisphereLight(0xffffff, 0x444444, 0.5));
    const geo = new THREE.BoxGeometry(0.5, 0.5, 0.5), mats = [THREE.FrontSide, THREE.BackSide, THREE.DoubleSide].map(side => new THREE.MeshBasicMaterial({ side }));
    for (let k = 0; k < 2; k++) for (const m of mats) for (const kind of ['comun', 'repetida', 'conColor']) {
      let o; if (kind === 'comun') o = new THREE.Mesh(geo, m);
      else { o = new THREE.InstancedMesh(geo, m, 1); o.setMatrixAt(0, new THREE.Matrix4()); if (kind === 'conColor') o.setColorAt(0, new THREE.Color(1, 1, 1)); }
      o.position.set(0, 0, -20); o.castShadow = true; s.add(o); all.push(o);   // cada una cambia de tipo respecto de la anterior
    }
    cam.position.set(0, 1, 0); cam.lookAt(0, 1, 10);   // la cámara mira para el otro lado: solo se dibujan las sombras
    try {
      mapaSombra(r, sun.shadow); r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; r.render(s, cam);   // primero, solo para que queden puestas las luces
      r.shadowMap.autoUpdate = true; r.shadowMap.needsUpdate = true; r.render(s, cam);
    } finally {
      r.shadowMap.autoUpdate = true; for (const o of all) if (o.isInstancedMesh) o.dispose();
      geo.dispose(); mats.forEach(m => m.dispose()); sun.shadow.dispose();
    }
  }

  refreshTitle() {
    const sv = this.saved = this.missions.load(), c = $('bCont');
    $('bShort').disabled = false; $('bLong').disabled = false; $('bSchool').disabled = false; $('bQuick').disabled = false; $('bGira').disabled = false; $('bArq').disabled = false; $('bDes').disabled = false;
    c.classList.toggle('hidden', !sv || (sv.phase === 0));
    if (sv) { const n = (SEQ[sv.mode] || SEQ.larga).length; c.innerHTML = 'Continuar<small>' + (sv.phase >= n ? 'modo libre' : sv.mode === 'larga' ? `capítulo ${sv.phase < 4 ? 1 : 2} · misión ${sv.phase % 4 + 1}` : `misión ${sv.phase + 1} de ${n}`) + '</small>'; }
    $('load').textContent = this.leyenda();
  }
  play(mode, phase, saved, level, opt = {}) {
    this.setPaused(false); if (this.clockStopped != null) this.clockStopped = null; this.corta();
    this.missions.level = level || (saved && saved.level) || 'ingeniero'; this.missions.swap = !!(saved && saved.swap); this.missions.logros = saved && saved.logros || {}; this.mg.base = this.missions.level === 'explorador' ? 0.75 : 1; nino.on = this.missions.level === 'explorador';
    if (saved) this.extras.restore(saved); else this.extras.reset();
    this.rincones.reset(); this.arqueo.reset(); this.secretos.reset(); this.viento.reset(); this.limpieza.reset(); this.safari.reset(); this.vitrinas.reset(); this.preguntas.reset(); this.dron.reset(); this.world.windHold = null; if (this.sgrande) this.sgrande.reset(); this.lago.reset(); this.rural.reset();
    if (this.kioskCfg) { this.campo.reset(); this.viajes.reset(); }
    this.viajes.leave(); this.mapa.reset();
    this.audio.start(); this.fiestas.seen = {}; this.mode = 'play'; $('title').classList.add('hidden'); this.ui.show(); this.ui.learnt = null; this.ui.learnedAll = false; this.ui.keysFor(45); this.ui.cardWake(12);
    this.cam.distT = this.cerca(32); this.cam.yawT = 0.35; Object.assign(this.charla, { on: null, mal: null, k: 0, radio: 0 });
    this.capi.teleport(POS.startCapi[0], POS.startCapi[1]); this.capi.heading = Math.PI;
    this.missions.school = opt.school || null; this.escuela.cur = opt.school || null; ['escuela', 'eWin'].forEach(id => $(id).classList.add('hidden')); this.escuela.winOpen = false; if (this.extras.open === 'escuela' || this.extras.open === 'eWin') this.extras.open = null;
    const tut = !opt.school && !['rapida', 'gira', 'arqueo', 'dron', 'sgrande', 'bajante'].includes(mode) && (!!opt.tutorial || (!saved && phase === 0 && !opt.guide));
    if (!opt.guide) this.stats.startGame(opt.school ? 'escuela' : mode, this.missions.level, !saved); else this.stats.run = null;
    if (!opt.guide && !opt.school && mode === 'larga') this.stats.run = !saved && !phase ? { mode: 'cap1', s: 0 } : phase === CAPS[1].a ? { mode: 'cap2', s: 0 } : null;   // cuánto tarda cada capítulo
    this.missions.desde = saved ? saved.desde || 0 : !opt.guide && !opt.school && mode === 'larga' ? phase : 0;
    { const t = saved && saved.turnos; this.turnos.set(t ? t[0] : opt.grupo || 0, t ? t[1] : 0); this.ritmo.reset(this.missions.level); this.obras.reset(!!saved); }
    if (opt.grupo) this.turnos.empieza(() => {});   // primero el cartel de los turnos: la charla de la misión espera a que lo cierren
    this.missions.start(mode, phase, true, tut);
    if (tut) this.tut.start();
    if (mode === 'gira') {   // la Gira arranca en el andén de la estación, frente a la jefa
      const [sx, sz] = ESTACION, x = sx + 0.4, z = sz + 3; this.capi.teleport(x, z); this.capi.heading = Math.PI;   // mirando a lo largo del andén, con el tren a la izquierda
      this.cam.target.set(x, this.world.groundAt(x, z) + 1.5, z); this.cam.yawT = this.cam.yaw = 0.6; this.cam.distT = this.cam.dist = this.cerca(29);
    }
    if (mode === 'arqueo') {   // la expedición arranca en el campamento de Laura, en la orilla del lago
      const x = CAMP[0], z = CAMP[1] + 4.2; this.capi.teleport(x, z); this.capi.heading = Math.PI;
      this.cam.target.set(x, this.world.groundAt(x, z) + 1.5, z); this.cam.yawT = this.cam.yaw = 0.3; this.cam.distT = this.cam.dist = this.cerca(25);
    }
    if (mode === 'sgrande') {   // Salto Grande arranca en el mirador del lago, al lado de Agus
      const x = MIRADOR[0] + 4.5, z = MIRADOR[1] + 5.2; this.capi.teleport(x, z); this.capi.heading = -2.4;
      this.cam.target.set(x, this.world.groundAt(x, z) + 1.5, z); this.cam.yawT = this.cam.yaw = 0.9; this.cam.distT = this.cam.dist = this.cerca(25);
    }
    if (mode === 'bajante') {   // la gran bajante arranca en el Parque del Lago, cerca de Noelia
      const x = -52, z = -172.5; this.capi.teleport(x, z); this.capi.heading = -2;
      this.cam.target.set(x, this.world.groundAt(x, z) + 1.5, z); this.cam.yawT = this.cam.yaw = 0.9; this.cam.distT = this.cam.dist = this.cerca(27); if (phase === 0) this.lago.empezar();
    }
    if (mode === 'dron') {   // el desafío del dron arranca en la base, frente a Martín
      const x = PAD[0] - 1.6, z = PAD[1] + 5.2; this.capi.teleport(x, z); this.capi.heading = Math.PI;
      this.cam.target.set(x, this.world.groundAt(x, z) + 1.5, z); this.cam.yawT = this.cam.yaw = 0.2; this.cam.distT = this.cam.dist = this.cerca(23);
    }
    if (mode === 'rapida') {   // la visita rápida arranca al lado del molino frenado, mirándolo
      const it = this.world.inter['wind:1'], x = it.x - 5, z = it.z + 6; this.capi.teleport(x, z); this.capi.heading = Math.atan2(it.x - x, it.z - z);
      this.cam.target.set(x, it.y + 1.5, z); this.cam.yawT = this.cam.yaw = Math.atan2(x - it.x, z - it.z); this.cam.distT = this.cam.dist = this.cerca(29);
    }
  }
  // Desafíos para grandes (adolescentes y adultos): estrategia, dron y la misión de Salto Grande
  desafios() {
    if (this.attract) this.stopAttract();
    this.extras.choose('Desafíos para grandes', 'Más difíciles, para adolescentes y adultos. ¿Cuál elegís?', [
      ['Uruguay 2050', 'Estrategia: armá la matriz eléctrica del país hasta 2050, con sequías, petróleo caro y vecinos'],
      ['Dron de inspección', 'Volá un dron, encontrá fallas con cámara térmica y corré contra el reloj'],
      ['Salto Grande: lo que el agua tapó', 'Historia y dilemas: la represa, los pueblos bajo el lago y tus decisiones · unos 11 minutos'],
      ['La gran bajante', 'Navegá el lago en una lancha solar, sostené la red en plena sequía y caminá una ciudad que sale del agua · unos 8 minutos'],
      ['Volver', '']], i => {
      if (i === 0) this.u2050.open();
      else if (i === 1 && this.dron) this.play('dron', 0, null, 'ingeniero');
      else if (i === 2 && this.sgrande) this.play('sgrande', 0, null, 'ingeniero');
      else if (i === 3) this.play('bajante', 0, null, 'ingeniero');
      else if (this.masJuegos) this.masJuegos();   // en el museo se llega desde «Más juegos»
    });
  }
  // fin de la visita rápida: tarjeta con el dato y qué hacer después
  quickEnd() {
    this.extras.open = 'qWin'; $('qWin').classList.remove('hidden'); this.audio.fanfare(); this.confetti(70); this.capi.celebrate(3); this.stats.mission('rapida');
    const close = () => { $('qWin').classList.add('hidden'); if (this.extras.open === 'qWin') this.extras.open = null; };
    $('qShort').onclick = () => { close(); this.play('corta', 0, null, this.missions.level || 'explorador'); };
    $('qFree').onclick = () => { close(); this.missions.quietFree = false; this.missions.start('rapida', 1, false); };
    $('qHome').onclick = () => { close(); this.toTitle(); };
    setTimeout(() => { try { $('qShort').focus({ preventScroll: true }); } catch (e) { /* sin foco */ } }, 40);
  }
  // confeti en pantalla con los colores de Energimundo
  confetti(n = 70) {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = $('confetti'), C = ['#e6007e', '#6a2c91', '#2ed3c6', '#ffc420', '#ffffff'];
    for (let i = 0; i < n; i++) { const s = document.createElement('i'); s.style.left = (Math.random() * 100) + '%'; s.style.background = C[i % 5]; s.style.animationDuration = (2.2 + Math.random() * 1.6) + 's'; s.style.animationDelay = (Math.random() * 0.5) + 's'; s.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg'); s.style.setProperty('--x', (Math.random() * 160 - 80) + 'px'); box.appendChild(s); setTimeout(() => s.remove(), 4500); }
  }
  // la red llegó al 100 % renovable por primera vez en la misión
  celebrate100() {
    const c = this.capi.pos; this.fx.confetti(c.x, c.y + 2, c.z); this.confetti(); this.vecinos.cheer(3.5); this.audio.ok(); setTimeout(() => this.audio.ok(), 180);
    this.ui.note(`¡La red llegó al 100 % renovable!`, 3);
  }
  // baile final: cuerda de tambores de candombe, todos bailan
  dance(t, done) {
    this.audio.llamada = true; this.cineWide = true; this.capi.dancing = true; this.actors.dancing = true; this.vecinos.drums(true); this.missions.fw = Math.max(this.missions.fw || 0, t); this.confetti(90); const run = this.runId;
    this.ui.toast('¡QUE SUENE EL CANDOMBE!', 'Una cuerda de tambores toma la plaza', 3.5);
    setTimeout(() => { this.audio.llamada = false; this.cineWide = false; this.capi.dancing = false; this.actors.dancing = false; this.vecinos.drums(false); if (this.runId === run && this.mode === 'play' && this.cine) done(); }, t * 1000);
  }
  setPaused(on) { this.paused = !!on; document.body.classList.toggle('paused', this.paused); }
  // el final con lo que hizo el jugador, visto desde el aire; al terminar vuelve a la plaza
  volar(done) { this.vista = new Vista(this, () => { this.bajar(); done(); }); }
  bajar() { if (!this.vista) return; this.vista.suelta(); this.vista = null; const c = this.capi.pos; this.cam.target.set(c.x, c.y + 1.95, c.z); this.cam.dist = 20; this.cam.yaw = this.cam.yawT = (this.cineYaw || 0) + 0.2; }
  // Presentación final: Capi en primer plano sobre el escenario de la plaza
  startCine() {
    const c = this.capi; this.cine = true; this.ui.hide(); document.body.classList.add('cine');
    if (this.panel) this.togglePanel(false);
    c.teleport(POS.stage[0], POS.stage[1]); c.heading = 0; this.cam.inspect = null;
    // corte directo a un plano cercano y frontal, con un leve acercamiento
    this.cineYaw = Math.round(this.cam.yaw / (Math.PI * 2)) * Math.PI * 2; this.cam.yawT = this.cam.yaw = this.cineYaw + 0.2; this.cam.dist = 9.5; this.cam.cineK = 1; this.cam.cut = 0;
    this.cam.target.set(c.pos.x, c.pos.y + 1.95, c.pos.z);
  }
  endCine() { this.cine = false; document.body.classList.remove('cine'); if (this.mode === 'play') this.ui.show(); this.cam.distT = this.cerca(32); }
  // distancia de juego: en pantallas verticales entra menos a los costados, así que se aleja un poco
  cerca(d) { return d * clamp(1.2 / (this.camera.aspect || 1.6), 1, 1.45); }
  showCredits(done) {
    $('credits').classList.remove('hidden'); $('crClose').textContent = done ? 'Seguir en modo libre' : 'Volver';
    $('crClose').onclick = () => { $('credits').classList.add('hidden'); this.audio.click(); if (done) done(); };
  }
  // Vuelve a la pantalla de título (útil entre visitantes del museo); el progreso guardado se conserva
  kiosk(now) {
    const K = this.kioskCfg, cr = !$('credits').classList.contains('hidden'), busy = this.mode === 'title' && (!!this.mg.active || !!this.extras.open || cr);
    if (!K) return; if (this.mode === 'title' && !busy) { this.lastInput = now; this.renueva(now); return; }
    const idle = (now - this.lastInput) / 1000, left = Math.ceil(K.idle - idle);
    if (left <= 0) {
      if (busy) { if (this.mg.active) this.mg.cancel(); const o = this.extras.open; if (o) { $(o).classList.add('hidden'); this.extras.open = null; } $('credits').classList.add('hidden'); this.limpiaVisita(); }
      else { this.missions.forget(); this.toTitle(); this.limpiaVisita(); }
      this.lastInput = now;
    }
    else if (left <= K.warn && this.mg.active && this.mg.active.tres) this.piUI.nota(`¿Seguís ahí? Volvemos al inicio en ${left} s. Tocá para seguir.`, true);
    else if (left <= K.warn) this.ui.note(`¿Seguís ahí? El juego vuelve al inicio en ${left} s. Tocá la pantalla para seguir.`, 1.2);
  }
  // Lo que un visitante tocó no le queda al siguiente. La letra grande y las fiestas que se eligen en el panel del personal sí se conservan
  limpiaVisita() {
    if (!this.kioskCfg) return; if (this.audio.muted) this.toggleMute(); const S = window.__capiSettings; if (S && S.vuelve) S.vuelve();
    if (this.ui.cierraMenus) this.ui.cierraMenus(); if (tac.cierra) tac.cierra(); this.postalOff = false; this.fp = false; document.body.classList.remove('postal', 'fp');
  }
  // El kiosco queda prendido días enteros: cada tantas horas, si nadie lo está usando, se recarga y arranca de cero
  renueva(now) {
    if (this.titleIdle < 240 || now < 5 * 3600e3) return; if (this.recarga) return; this.recarga = true; this.stats.flush(); setTimeout(() => location.reload(), 400);
  }
  // ---------- Demostración: si nadie toca nada en el título, la cámara pasea por el diorama ----------
  attractStep(dt, real) {
    document.body.classList.toggle('arc', this.mode === 'title' && (!!this.mg.active || !!this.extras.open));
    if (this.mode !== 'title' || !$('credits').classList.contains('hidden') || this.mg.active || this.extras.open) { this.titleIdle = 0; if (this.attract) this.stopAttract(); return; }
    this.titleIdle = (this.titleIdle || 0) + real;
    if (!this.attract) { if (this.titleIdle > (this.kioskCfg ? 12 : 25)) { this.attract = { t: 0, next: 0, i: -1, hour0: this.grid.hour }; document.body.classList.add('attract'); this.limpiaVisita(); } return; }
    const A = this.attract, cam = this.cam; A.t += real;
    if (A.t >= A.next) {
      if (!A.fading) { A.fading = true; $('fadeTxt').textContent = ''; $('fade').classList.add('on'); A.next = A.t + 0.5; return; }
      A.fading = false; A.i = (A.i + 1) % SHOTS.length; const s = A.shot = SHOTS[A.i]; A.start = A.t; A.next = A.t + s.t;
      cam.target.set(s.x, this.world.groundAt(s.x, s.z) + 2, s.z); cam.dist = s.d * 1.1; cam.yaw = cam.yawT = s.yaw; cam.low = s.low; cam.lowK = s.low; this.grid.hour = s.h;
      if (s.capi) { this.capi.teleport(s.capi[0], s.capi[1]); this.capi.navigate(s.capi[2], s.capi[3], 0.8); } else this.capi.teleport(POS.startCapi[0], POS.startCapi[1]);
      if (s.rainbow) this.vida.showRainbow(s.t, true);
      setTimeout(() => $('fade').classList.remove('on'), 120);
    }
    if (A.shot) cam.distT = lerp(A.shot.d * 1.1, A.shot.d * 0.86, clamp((A.t - A.start) / A.shot.t, 0, 1));
  }
  stopAttract() {
    const A = this.attract; if (!A) return; this.attract = null; this.titleIdle = 0; document.body.classList.remove('attract'); $('fade').classList.remove('on');
    this.grid.hour = A.hour0; this.cam.low = 0; this.cam.distT = this.cam.dist = 150; this.cam.target.set(-14, 3, 14); this.capi.teleport(POS.startCapi[0], POS.startCapi[1]); this.vida.rainbowT = 0;
  }
  // Modo foto: sin carteles y con la cámara libre
  setFp(on) { this.fp = on; document.body.classList.toggle('fp', on); const b = $('bView'); if (b) b.textContent = on ? 'Vista: ojos de Capi' : 'Vista: postal'; this.audio.click(); }
  togglePhoto() { if (!this.photo) { const cp = this.capi.pos; this.fp = !!(this.safari && this.safari.started && (cp.x > 110 || cp.z > 110)); document.body.classList.toggle('fp', this.fp); const b = $('bView'); if (b) b.textContent = this.fp ? 'Vista: ojos de Capi' : 'Vista: postal'; } this.photo = !this.photo; this.keys = {}; if (this.photo) { this.ui.hide(); this.cam.lowP = 0; this.cam.dist0 = this.cam.distT; this.postal(); } else { this.ui.show(); this.cam.distT = this.cam.dist0 || 56; } document.body.classList.toggle('photo', this.photo); this.audio.click(); }
  // Marco de postal del modo foto: fecha de hoy y sello con Capi (con su atuendo)
  postal() {
    document.body.classList.toggle('postal', !this.postalOff);
    const d = $('pcDate'); if (d) d.textContent = new Date().toLocaleDateString('es-UY', { day: 'numeric', month: 'long', year: 'numeric' });
    const f = $('pcFace'); if (f) drawFace(f.getContext('2d'), 'capi', 0, false, this.extras ? this.extras.colors() : null);
  }
  // Joystick: palanca o cruceta para moverse y navegar menús; A acción, B saltar, X panel, Y vestuario, LB/RB girar la cámara
  pad(dt) {
    if (!this.loaded) return;
    const pads = mandos(); let p = null; for (const q of pads) if (q && q.connected) { p = q; break; } if (!p) return;
    const b = i => !!(p.buttons[i] && p.buttons[i].pressed), ax = p.axes[0] || 0, ay = p.axes[1] || 0, S = this.padS = this.padS || {};
    const dirs = { ArrowLeft: ax < -0.5 || b(14), ArrowRight: ax > 0.5 || b(15), ArrowUp: ay < -0.5 || b(12), ArrowDown: ay > 0.5 || b(13) }, A = b(0);
    const menu = this.mg.active ? null : this.extras.open ? $(this.extras.open) : !$('credits').classList.contains('hidden') ? $('credits') : this.mode === 'title' ? $('title') : this.help ? $('help') : this.panel ? $('panel') : null;
    if (menu) {   // en los menús se mueve el foco entre botones
      const btns = [...menu.querySelectorAll('button')].filter(el => el.offsetParent !== null && !el.disabled), cur = btns.indexOf(document.activeElement);
      const edge = (k, on) => { const was = S[k]; S[k] = on; return on && !was; };
      const nx = edge('mN', dirs.ArrowDown || dirs.ArrowRight), pv = edge('mP', dirs.ArrowUp || dirs.ArrowLeft);
      if (btns.length && (nx || pv)) btns[(cur + (nx ? 1 : -1) + btns.length) % btns.length].focus();
      if (edge('mA', A) && btns.length) (cur >= 0 ? btns[cur] : btns[0]).click();
      if (edge('mB', b(1)) && this.extras.open) this.extras.close();
      return;
    }
    const want = Object.assign({ Space: b(1) || (A && !!this.mg.active), KeyE: A && !this.mg.active, Tab: b(2), KeyV: b(3), Escape: b(8), KeyP: b(9) }, dirs);
    for (const c in want) if (!!S[c] !== want[c]) { S[c] = want[c]; window.dispatchEvent(new KeyboardEvent(want[c] ? 'keydown' : 'keyup', { code: c, key: c, bubbles: true })); }
    if (this.mode === 'play' && !this.locked) this.cam.yawT += ((b(4) ? 1 : 0) - (b(5) ? 1 : 0) - (Math.abs(p.axes[2] || 0) > 0.3 ? p.axes[2] : 0)) * 1.9 * dt;
  }
  toTitle() { this.piUI.hechas = null; this.mg.fac = null; this.mg.base = 1; this.turnos.set(0);
    if (this.photo) this.togglePhoto();
    this.intl.cancel(); this.tut.stop(); this.setPaused(false); this.audio.llamada = false; this.cineWide = false; this.capi.dancing = false; this.actors.dancing = false; this.vecinos.drums(false); this.clockStopped = null; this.stats.endSession(); if (this.extras.open === 'guide') this.guide.close();
    this.toggleHelp(false); if (this.panel) this.togglePanel(false); if (this.mg.active) this.mg.cancel(); this.extras.open = null; document.querySelectorAll('.ov, #sgFin').forEach(e => e.classList.add('hidden')); this.viajes.leave(); this.corta(); this.ptr.clear(); this.drag = null; this.dron.stop(); this.world.windHold = null;
    this.ui.dlg = null; $('dialog').classList.add('hidden'); this.ui.hide(); this.mode = 'title'; $('title').classList.remove('hidden');
    this.refreshTitle(); this.bajar(); if (this.cine) this.endCine(); $('credits').classList.add('hidden');
    this.missions.active = false; this.missions.free = false; this.missions.m5 = null; this.missions.fw = 0; this.cam.distT = 150; this.cam.inspect = null; this.cam.target.set(-14, 3, 14); this.keys = {};
    if (this.ui.cierraMenus) this.ui.cierraMenus(); if (tac.cierra) tac.cierra(); $('load').textContent = this.leyenda();
  }
  leyenda() { return this.kioskCfg ? 'Tocá la pantalla para jugar' : tac.on ? 'Tocá para jugar · también con teclado, mouse o joystick' : 'Teclado y mouse · también funciona con pantalla táctil'; }
  get locked() { return this.mode !== 'play' || !!this.riding || !!this.ui.dlg || !!this.mg.active || this.panel || this.help || !!this.cine || !!this.extras.open || this.extras.fading || !!this.photo; }
  togglePanel(on) { if (this.mode !== 'play' || this.mg.active || this.ui.dlg) return; on = on == null ? !this.panel : on; if (on && this.extras.open) return; if (on && this.help) this.toggleHelp(false); this.panel = on; if (this.panel) this.ui.openPanel(this.missions.free); else this.ui.closePanel(); this.audio.click(); }
  toggleHelp(on) { if (on && this.panel) this.togglePanel(false); if (this.help && !on) this.ui.keysFor(20); if (on) this.ui.callar(); document.body.classList.toggle('ayuda', !!on); this.help = on; $('help').classList.toggle('hidden', !on); }
  toggleMute() { this.muteAt = performance.now(); this.audio.setMuted(!this.audio.muted); $('bMute').textContent = 'Sonido: ' + (this.audio.muted ? 'no' : 'sí'); }
  minigame(type, opts, onWin, id) {
    this.capi.goto = null; const T = this.turnos, run = this.runId, va = () => { if (this.runId === run) { this.ritmo.antes(); let act = null; this.mg.start(type, opts, ok => { if (ok) { this.obras.gano(type, id, act); if (T.cuenta(type)) T.gano(); onWin(); } }); act = this.mg.active; } };
    if (T.toca(type)) T.antes(type, va); else va();   // en grupo, primero se avisa a quién le toca
  }
  inspect(id) {
    const z = id === 'terminal' ? { x: POS.terminal[0], z: POS.terminal[1] + 6 } : ZONES.find(q => q.id === id); if (!z) return;
    if (this.panel) this.togglePanel(false);
    this.cam.inspect = new THREE.Vector3(z.x, this.world.groundAt(z.x, z.z) + 2, z.z); this.cam.inspectT = 6.5;
  }
  interact(id) { const it = this.world.inter[id]; if (!it || it.state === 'locked') return; if (it.state !== 'off') { it.seen = true; it.seenLabel = it.label; } this.ui.learned('use'); this.capi.goto = null; this.face = Math.atan2(it.x - this.capi.pos.x, it.z - this.capi.pos.z); this.missions.interact(id); }

  bind() {
    const cv = $('gl');
    for (const ev of ['keydown', 'pointerdown', 'pointermove', 'wheel', 'touchstart']) window.addEventListener(ev, e => { this.titleIdle = 0; if (this.attract) { this.stopAttract(); if (ev === 'keydown') { e.stopPropagation(); e.preventDefault(); } } }, { capture: true });
    const K = window.CAPI_KIOSCO; this.kioskCfg = K ? { idle: Math.max(30, +K.idle || 150), warn: Math.max(5, +K.warn || 30), completa: K.portada === 'completa' } : null; this.lastInput = performance.now();
    document.addEventListener('visibilitychange', () => { this.ui.vozPausa(document.hidden); const c = this.audio.ctx; if (!c) return; if (document.hidden) { if (c.state === 'running') c.suspend(); } else if (c.state === 'suspended') c.resume(); });   // pestaña oculta: el juego se congela y el sonido también
    iniciaTactil(!!this.kioskCfg);
    if (this.kioskCfg) { document.body.classList.add('kiosco'); this.missions.forget(); for (const ev of ['keydown', 'pointerdown', 'pointermove', 'wheel', 'touchstart']) window.addEventListener(ev, () => { this.lastInput = performance.now(); }, { passive: true, capture: true }); window.addEventListener('contextmenu', e => e.preventDefault()); }
    window.addEventListener('pointermove', e => { this.mouse = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null; }, { passive: true });
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('click', e => { if (e.isTrusted && e.timeStamp < this.extras.hasta) { e.stopPropagation(); e.preventDefault(); } }, true);   // extras.js: respiro(). Vale la hora en que se tocó: en una PC lenta se procesa bastante después
    window.addEventListener('keydown', e => {
      if (!this.loaded) { e.preventDefault(); return; }   // hasta que termine la carga no se toca nada
      const c = e.code; if (e.isTrusted && e.timeStamp < this.extras.hasta && /^(Enter|Space|KeyE|Digit\d|Numpad\d)$/.test(c)) { e.preventDefault(); return; }
      if (e.target && e.target.tagName === 'INPUT' && e.target.type === 'text') return;   // escribiendo el nombre del diploma
      if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) e.preventDefault();
      if (this.mode === 'title' && (this.mg.active || this.extras.open)) {   // feria o elección de nivel desde el título
        if (c === 'Escape') { if (this.mg.active) this.mg.cancel(); else this.extras.close(); } else if (!e.repeat) { if (this.mg.active) this.mg.key(c, true); else this.extras.key(c); }
        return;
      }
      if (this.mode === 'title') { const cr = !$('credits').classList.contains('hidden'); if (c === 'KeyM' && !e.repeat) this.toggleMute(); if (cr) { if (c === 'Escape' && !e.repeat) $('crClose').click(); return; } if (c === 'Enter' && !e.repeat && !$('bLong').disabled && !(e.target && e.target.tagName === 'BUTTON')) { if (this.saved && this.saved.phase > 0) $('bCont').click(); else $('bShort').click(); } return; }
      if (c === 'KeyP' && !e.repeat && this.mode === 'play' && (this.photo || !this.locked)) { this.togglePhoto(); return; }
      if (this.photo) { if ((c === 'Space' || c === 'Enter') && !e.repeat) { this.safari.shoot(); return; } if (c === 'KeyF' && !e.repeat) { this.setFp(!this.fp); return; } if (c === 'Escape') this.togglePhoto(); else if (c === 'KeyC' && !e.repeat) { this.postalOff = !this.postalOff; this.postal(); this.audio.click(); } else this.keys[c] = true; return; }
      if (this.riding) { if (!e.repeat && ['KeyE', 'Space', 'Enter', 'Escape', 'KeyF'].includes(c)) this.intl.skip(); if (c === 'KeyM' && !e.repeat) this.toggleMute(); return; }
      if (c === 'Space' && !this.locked && this.limpieza.key(c, true)) return;   // con la manguera, Espacio riega
      if (this.dron.flying && !this.extras.open && !this.ui.dlg && !this.mg.active && !this.panel && !this.help && !e.repeat && this.dron.key(c)) return;
      if (c === 'Escape' && this.tut.on && !this.extras.open && !this.mg.active && !this.ui.dlg) { this.tut.skip(); return; }
      if (c === 'Escape') { if (this.extras.open) this.extras.close(); else if (this.mg.active) this.mg.cancel(); else if (this.panel) this.togglePanel(false); else if (this.help) this.toggleHelp(false); return; }
      if (c === 'KeyM' && !e.repeat) this.toggleMute();
      if (c === 'KeyN' && !e.repeat && this.mode === 'play' && (this.extras.open === 'bigmap' || !this.locked)) { if (this.viajes.cur) { this.ui.note('En la Gira no hay mapa grande: seguí las flechas amarillas.', 3); return; } this.mapa.toggle(); return; }
      if (this.extras.open) { if (!e.repeat) { if (c === 'KeyV' || c === 'KeyB') this.extras.close(); else this.extras.key(c); } return; }
      if (c === 'KeyB' && !e.repeat && !this.locked) { this.social.openAlbum(); return; }
      if (c === 'KeyV' && !e.repeat && !this.locked) { this.extras.toggleWardrobe(); return; }
      if (c === 'KeyG' && !e.repeat && !this.locked && !this.dron.flying) { this.viento.open(); return; }
      if (this.mg.active) { if (!e.repeat) this.mg.key(c, true); return; }
      if (c === 'Tab') { if (!e.repeat && !this.cine) this.togglePanel(); return; }
      if (this.ui.dlg) { if (!e.repeat && (c === 'KeyE' || c === 'Space' || c === 'Enter' || c === 'KeyF')) this.ui.advance(); return; }
      if (this.panel || this.help) return;
      if (e.repeat) return;
      if (c === 'KeyT' && this.extras.rideTo && !this.viajes.cur) { this.extras.ride(); return; }
      if (c === 'KeyX' && !this.dron.flying) { this.ui.gestMenu(); return; }
      if (/^Digit[1-4]$/.test(c) && !document.getElementById('gestMenu').classList.contains('hidden')) { this.ui.gestPick(['saludo', 'baile', 'festejo', 'aplauso'][+c.slice(5) - 1]); return; }
      this.keys[c] = true; this.ui.learned(c);
      if (c === 'Space') this.jump = true;
      if (c === 'KeyE' || c === 'KeyF' || c === 'Enter') { if (this.cand) this.interact(this.cand.id); }   // E solo usa: la cámara gira con Q y R
      if (e.shiftKey && (c === 'KeyQ' || c === 'KeyR')) { const s = Math.PI / 4; this.cam.yawT = (c === 'KeyQ' ? Math.floor(this.cam.yawT / s + 1e-3) + 1 : Math.ceil(this.cam.yawT / s - 1e-3) - 1) * s; }
    });
    window.addEventListener('keyup', e => { this.keys[e.code] = false; this.limpieza.key(e.code, false); if (this.mg.active) this.mg.key(e.code, false); });
    window.addEventListener('blur', () => { this.keys = {}; });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture(e.pointerId); this.ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: 0, right: e.button === 2, touch: e.pointerType === 'touch', pinch: this.ptr.size > 1 ? this.pinchDist() : 0 };
    });
    cv.addEventListener('pointermove', e => {
      if (!this.ptr.has(e.pointerId) || !this.drag) return; const d = this.drag, p = this.ptr.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY; d.moved = Math.max(d.moved, Math.hypot(e.clientX - d.sx, e.clientY - d.sy));
      if (this.mode !== 'play') return;
      if (this.ptr.size > 1) { const pd = this.pinchDist(); if (d.pinch > 0) this.cam.distT = clamp(this.cam.distT * d.pinch / pd, 12, 195); d.pinch = pd; d.moved = 99; }
      else if (d.right || (d.touch && d.moved > 12)) { this.cam.yawT -= dx * 0.007; if (this.photo) this.cam.lowP = clamp((this.cam.lowP || 0) + dy * 0.003, 0, 0.92); }
    });
    const up = e => { const d = this.drag; this.ptr.delete(e.pointerId); if (!d) return; if (this.ptr.size === 0) { if (!d.right && d.moved < 7 && e.type === 'pointerup' && !(e.isTrusted && e.timeStamp < this.extras.hasta)) this.click(e.clientX, e.clientY); this.drag = null; } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); if (this.mode === 'play' && !this.panel) this.cam.distT = clamp(this.cam.distT * Math.exp(e.deltaY * 0.0011), 12, 195); }, { passive: false });
    const hold = (id, fn) => { let t = null; sostener($(id), () => { fn(); t = setInterval(fn, 60); }, () => clearInterval(t)); };
    hold('cL', () => { this.cam.yawT += 0.09; }); hold('cR', () => { this.cam.yawT -= 0.09; });
    hold('cIn', () => { this.cam.distT = clamp(this.cam.distT * 0.94, 12, 195); }); hold('cOut', () => { this.cam.distT = clamp(this.cam.distT * 1.06, 12, 195); });
  }
  pinchDist() { const p = [...this.ptr.values()]; return p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0; }
  resize() {
    const w = window.innerWidth, h = window.innerHeight; if (!w || !h) return; this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.fx.setScale(h * this.renderer.getPixelRatio() * (this.post.scale || 1) / (2 * Math.tan(FOV * Math.PI / 360)));
  }

  // Clic izquierdo: consola/NPC resaltado o navegación automática hacia el punto del terreno
  click(px, py) {
    if (this.ui.dlg) return this.ui.advance();
    if (this.locked || this.dron.flying) return;
    const w = this.world, v = new THREE.Vector3(), W = window.innerWidth, H = window.innerHeight;
    const best = this.pickAt(px, py), c = this.capi;
    if (best) {
      if (Math.hypot(best.x - c.pos.x, best.z - c.pos.z) < best.r) return this.interact(best.id);
      c.navigate(best.x, best.z, best.r - 0.9, () => this.interact(best.id)); this.ringAt(best.x, best.z); return;
    }
    const o = this.camera.position, d = v.set(px / W * 2 - 1, -(py / H) * 2 + 1, 0.5).unproject(this.camera).sub(o).normalize();
    let t0 = 2, hit = null;
    for (let t = 2; t < 700; t += 1.2) {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
      if (x < BND.minX || x > BND.maxX || z < BND.minZ || z > BND.maxZ) { t0 = t; if (y < -4) break; continue; }
      const g = Math.max(w.groundAt(x, z, y + 1.3), w.waterAt(x, z) - 0.3);
      if (y <= g) { let a = t0, b = t; for (let i = 0; i < 7; i++) { const m = (a + b) / 2, mx = o.x + d.x * m, my = o.y + d.y * m, mz = o.z + d.z * m; if (my <= Math.max(w.groundAt(mx, mz, my + 1.3), w.waterAt(mx, mz) - 0.3)) b = m; else a = m; } hit = { x: o.x + d.x * b, z: o.z + d.z * b }; break; }
      t0 = t;
    }
    if (hit) { c.navigate(hit.x, hit.z, 0.6); this.ringAt(hit.x, hit.z); this.audio.click(); this.ui.learned('move'); }
  }
  // Consola o personaje más cercano al puntero en pantalla (para el clic y para el cursor)
  pickAt(px, py) {
    const v = this.pickV || (this.pickV = new THREE.Vector3()), W = window.innerWidth, H = window.innerHeight; let best = null, bd = 56;
    for (const it of this.world.interList) {
      if (it.state === 'locked' || it.state === 'hidden') continue;
      for (const hy of [1.3, it.baseY - it.y]) { v.set(it.x, it.y + hy, it.z).project(this.camera); if (v.z > 1) continue; const d = Math.hypot((v.x * 0.5 + 0.5) * W - px, (-v.y * 0.5 + 0.5) * H - py); if (d < bd) { bd = d; best = it; } }
    }
    return best;
  }
  // Cursor según lo que hay debajo: usar, caminar o girar la cámara
  cursor() {
    const d = this.drag, m = this.mouse; let s = '';
    if (d && d.right && !d.touch) s = 'rot';
    else if (m && this.mode === 'play' && !this.locked && !this.ui.dlg && !this.panel && !this.help && !this.mg.active && !this.extras.open && !this.photo && !this.cine) s = this.pickAt(m.x, m.y) ? 'use' : 'walk';
    if (s !== this.curS) { this.curS = s; if (s) document.body.dataset.cur = s; else delete document.body.dataset.cur; }
  }
  ringAt(x, z) { const w = this.world; this.ring.position.set(x, Math.max(w.groundAt(x, z), w.waterAt(x, z)) + 0.14, z); this.ring.visible = true; }

  // Una vez, al empezar: los árboles se dibujan antes que el suelo (así no se pinta el suelo que queda atrás de las copas) y
  // cada pedazo de agua avisa cuando se ve.
  ordenDibujo() {
    const w = this.world, hojas = new Set(Object.values(w.treeMats || {}));
    this.scene.traverse(o => { if (o.isInstancedMesh && hojas.has(o.material) && o.renderOrder === 0) o.renderOrder = -1;
      if (o.isMesh && o.material === w.waterMat) { const f = o.onBeforeRender; o.onBeforeRender = function (...a) { w.aguaVista = true; f.apply(this, a); }; } });
    return this.recorte = new RecorteSombra(w.sun);
  }
  // Pistas y maniobras en 3D: se dibuja su escena y no el mapa. En las pistas la ciudad espera; en las maniobras sueltas
  // la red sigue andando, porque algunas misiones corren contra el reloj.
  cuadro3(dt, real) {
    const a = this.mg.active, play = this.mode === 'play'; try {
      if (a.vivo) { this.grid.step(dt); if (play && !this.riding) this.missions.update(dt); }
      if (this.mg.active !== a) return;
      a.update(dt); this.muestras.frame(dt, null, !play, true); this.audio.habla = this.ui.speaking; if (this.audSt) try { this.audio.update(dt, Object.assign({}, this.audSt, { windNear: 0.1, waterNear: 0, humNear: 0, deficit: false }, a.sonido ? a.sonido() : null)); } catch (e) { if (!a.sinSon) { a.sinSon = true; console.error(e); } }   // un problema de sonido nunca cierra el juego
      if (this.mg.active === a) { a.ver(dt); this.obras.mira(a, dt); }   // la foto de la obra, en el mismo cuadro
    } catch (e) { console.error(e); if (this.mg.active === a) this.mg.fin3(false, a); this.ui.note('La pista tuvo un problema y volvimos al mapa.', 4); }
  }
  frame(now) {
    requestAnimationFrame(t => this.frame(t)); if (this.recarga || !innerWidth || !innerHeight) return;   // sin lugar en la pantalla no hay nada que dibujar
    try { this.kiosk(now); this.cuadro(now); if (this.malos > 0) this.malos -= 0.25; } catch (e) { this.fallo(e); }
  }
  // Un cuadro que falla y falla no puede dejar la pantalla congelada: al medio segundo se vuelve a la portada con todo en su
  // lugar y, si ni así anda, el juego se abre de nuevo solo
  fallo(e) {
    const n = this.malos = Math.floor(this.malos || 0) + 1, q = String(e && e.message); if (q !== this.ultFallo) { this.ultFallo = q; console.error(e); }
    if (n === 30) {
      const c = this.capi, a = this.mg.active; this.mg.active = null; try { if (a && a.cerrar) a.cerrar(); } catch (x) { /* ya estaba roto */ }
      c.world = this.world; c.fx = this.fx; c.huellas = c.suelas; c.root.visible = true; this.scene.add(c.root); this.last = performance.now();
      try { this.toTitle(); this.limpiaVisita(); const s = this.saved; if (!this.kioskCfg) $('load').textContent = 'Hubo un problema y volvimos al inicio.' + (s && s.phase > 0 ? ' Tu partida quedó guardada: tocá Continuar.' : ''); } catch (x) { console.error(x); }
    } else if (n > 120) this.reinicia('Hubo un problema. El juego se abre de nuevo solo…');
  }
  // La última salida (la placa de video se cayó, los cuadros no salen): avisa y recarga. Si ya pasó más de tres veces en diez
  // minutos no insiste: deja el botón, y en el kiosco prueba una vez por minuto
  reinicia(texto) {
    if (this.recarga) return; this.recarga = true; if (this.stats) this.stats.flush();
    let v = []; try { v = JSON.parse(sessionStorage.getItem('capi-reinicios') || '[]').filter(t => Date.now() - t < 6e5); v.push(Date.now()); sessionStorage.setItem('capi-reinicios', JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ }
    const c = $('carga'), harto = v.length > 3; c.classList.remove('ok', 'out'); c.classList.toggle('err', harto); c.hidden = false; $('cgLabel').textContent = texto; $('cgPct').textContent = '';
    if (harto) { $('cgErr').hidden = false; $('cgRetry').onclick = () => location.reload(); }
    if (!harto || this.kioskCfg) setTimeout(() => location.reload(), harto ? 60000 : 2500);
  }
  // Algo que pasa dentro de un rato (llegar de un viaje, que alguien hable): solo si sigue la misma partida. Con «espera», además
  // aguarda a que no haya otra cosa en pantalla
  luego(ms, f, espera) { const r = this.runId, va = () => { if (this.runId !== r) return; if (espera && this.ocupado) { setTimeout(va, 300); return; } f(); }; return setTimeout(va, ms); }
  get ocupado() { return !!this.mg.active || !!this.extras.open || !!this.extras.fading || !!this.ui.dlg || !!this.riding || !!this.photo; }
  // lo que quedó por la mitad al cambiar de partida: la pantalla oscura de un viaje, las charlas en espera
  corta() { this.runId = (this.runId || 0) + 1; this.extras.fading = false; $('fade').classList.remove('on'); this.ui.cola.length = 0; }
  cuadro(now) {
    const real = (now - this.last) / 1000, cdt = Math.min(0.05, Math.max(0.001, real)), dt = this.paused ? 1e-6 : cdt; this.last = now; this.time += dt;
    this.medidor.frame(real, now);
    if (this.mode === 'play' && !this.paused && real < 1) this.stats.play(real);
    this.calidad.frame(real, this.mode === 'play' && !this.paused && !document.hidden && !(this.mg.active && this.mg.active.est === 'carga'));   // se adapta a la PC sin perder detalle (calidad.js)
    const k = this.keys, cam = this.cam, c = this.capi, G = this.grid, w = this.world, play = this.mode === 'play';
    // --- Entrada ---
    const mx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), mz = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    if (play && !this.locked) { if (k.KeyQ && !k.ShiftLeft && !k.ShiftRight) cam.yawT += 1.9 * cdt; if (k.KeyR && !k.ShiftLeft && !k.ShiftRight) cam.yawT -= 1.9 * cdt; }
    if ((mx || mz) && !this.riding) { cam.inspect = null; this.face = null; cam.lowT = 0; }
    if (cam.lowT > 0) cam.lowT -= cdt;   // plano bajo por un rato (por ejemplo, para mirar una fiesta)
    const inp = { mx: this.locked ? 0 : mx, mz: this.locked ? 0 : mz, yaw: cam.yaw, jump: this.jump && !this.locked, locked: this.locked, working: !!this.mg.active, talking: this.ui.talking === 'capi' && (this.cine || this.ui.hablando), face: this.cine ? 0 : (this.mg.active || this.ui.dlg || c.busy > 0) ? this.face : null };
    this.jump = false;
    this.attractStep(dt, Math.min(real, 1)); this.pad(dt);
    if (this.mg.active && this.mg.active.tres) return this.cuadro3(dt, real);
    if (this.mode === 'title' && !this.attract) { const fc = this.tFaceCtx || (this.tFaceCtx = $('tFace') && $('tFace').getContext('2d')); if (fc) drawFace(fc, 'capi', now / 1000, (now / 1000) % 7 > 6.4, this.extras.colors()); }
    if (this.photo) { if (k.KeyQ || k.ArrowLeft) cam.yawT += 1.6 * cdt; if (k.KeyR || k.KeyE || k.ArrowRight) cam.yawT -= 1.6 * cdt; if (k.KeyW || k.ArrowUp) cam.lowP = clamp((cam.lowP || 0) + cdt * 0.7, 0, 0.92); if (k.KeyS || k.ArrowDown) cam.lowP = clamp((cam.lowP || 0) - cdt * 0.7, 0, 0.92); if (this.fp) { if (k.KeyA) cam.yawT += 1.6 * cdt; if (k.KeyD) cam.yawT -= 1.6 * cdt; } else { if (k.KeyA) cam.distT = clamp(cam.distT - 40 * cdt, 8, 195); if (k.KeyD) cam.distT = clamp(cam.distT + 40 * cdt, 8, 195); } }
    if (this.dron.flying) { this.dron.control(dt, k); inp.mx = 0; inp.mz = 0; inp.jump = false; }
    if (play) c.update(dt, inp); else c.update(dt, { mx: 0, mz: 0, yaw: 0, jump: false, locked: !this.attract });
    // --- Simulación ---
    G.step(dt);
    if (play && !this.riding) this.missions.update(dt);
    this.tut.update(dt);
    this.mg.update(dt);
    // Consola candidata
    this.cand = null;
    if (play && !this.locked && !this.dron.flying) { let bd = 1e9; for (const it of w.interList) { if (it.state === 'locked' || it.state === 'hidden') continue; const d = Math.hypot(it.x - c.pos.x, it.z - c.pos.z); if (d < it.r && d < bd && Math.abs(it.y - c.pos.y) < 4.5) { bd = d; this.cand = it; } } }
    this.ui.prompt(this.cand ? this.cand.label : null);
    this.ring.visible = this.ring.visible && !!c.goto; if (this.ring.visible) { this.ring.scale.setScalar(1 + 0.25 * Math.sin(this.time * 9)); }
    // --- Cámara: seguimiento con amortiguación, órbita y zoom ---
    // Cámara de 64 bits: si Capi camina de costado (con teclado, palanca o el control táctil), la cámara se va acomodando
    // sola detrás de él, despacito. Si va hacia la cámara o se aleja, no gira. Si el jugador la giró a mano, la deja 3 s quieta.
    if (Math.abs(cam.yawT - (cam.yawA ?? cam.yawT)) > 1e-4) cam.manualT = this.time;
    if (play && !this.locked && !this.cine && !cam.follow && !cam.inspect && !this.photo && !this.riding && !c.goto && !c.swimming && this.time - (cam.manualT ?? -9) > 3) {
      const vx = c.vel.x, vz = c.vel.z, sp = Math.hypot(vx, vz);
      if (sp > 4) { const lat = Math.abs((vx * Math.cos(cam.yaw) - vz * Math.sin(cam.yaw)) / sp), behind = Math.atan2(vx, vz) + Math.PI;
        cam.yawT += angDiff(cam.yawT, behind) * clamp(sp / 11.5, 0, 1) * lat * 0.5 * cdt; }
    }
    if (!play) { cam.yawT += cdt * 0.06; }
    const ch = this.charla.update(cdt), chk = this.charla.k;
    cam.inspectT -= cdt; if (cam.inspectT <= 0) cam.inspect = null;
    if (this.cine && !this.vista) cam.yawT = this.cineYaw + Math.sin(this.time * 0.22) * 0.24;
    cam.cineK = damp(cam.cineK || 0, this.cine ? 1 : 0, 2.2, cdt);
    cam.yawA = cam.yawT;
    cam.yaw = damp(cam.yaw, cam.yawT, this.cine ? 2 : chk > 0.03 ? 3.4 : 9, cdt); cam.dist = damp(cam.dist, this.cine ? (this.cineWide ? 20 : 7.4) : cam.follow ? cam.followD : ch ? ch.D : cam.inspect ? 95 : this.charla.radio > 0 ? Math.min(cam.distT, Math.max(15, cam.distT * 0.72)) : cam.distT, this.cine ? 2.2 : chk > 0.03 ? 3 : 4, cdt);
    const goal = this.cine ? new THREE.Vector3(c.pos.x, c.pos.y + (this.cineWide ? 0.6 : 1.95), c.pos.z + (this.cineWide ? 4.2 : 0)) : cam.follow ? cam.follow : ch ? this.charla.goal : cam.inspect ? cam.inspect : !play ? cam.target : new THREE.Vector3(c.pos.x + c.vel.x * 0.4, c.pos.y + 1.5, c.pos.z + c.vel.z * 0.4);
    cam.target.x = damp(cam.target.x, goal.x, cam.inspect ? 2.5 : 6, cdt); cam.target.y = damp(cam.target.y, goal.y, 4, cdt); cam.target.z = damp(cam.target.z, goal.z, cam.inspect ? 2.5 : 6, cdt);
    const zt = clamp((cam.dist - 20) / 175, 0, 1), base = (lerp(33, 45, smooth(0, 0.6, zt)) - 9 * clamp((20 - cam.dist) / 8, 0, 1)) * Math.PI / 180;   // de cerca, cámara más baja (más de plataforma 3D); de lejos, la maqueta
    // Si un edificio tapa a Capi, se abre un corte en los edificios entre la cámara y él
    const pv = lerp(base, 0.16, cam.lowK || 0);   // con la altura que tiene de verdad: en el plano bajo de las fiestas quedaba detrás de un techo
    const tapa = (s, y) => { const h = Math.cos(pv) * cam.dist, sx = Math.sin(cam.yaw), cz = Math.cos(cam.yaw); return w.occluded(c.pos.x + sx * h, c.pos.y + 0.3 + Math.sin(pv) * cam.dist, c.pos.z + cz * h, c.pos.x + cz * s, c.pos.y + y, c.pos.z - sx * s); };
    const libreC = play && !cam.inspect && !cam.follow && !this.cine && !ch; if ((cam.occT = (cam.occT || 0) - cdt) <= 0) { cam.occT = 0.1; cam.occ = libreC && (tapa(0, 1.6) || tapa(0, 0.4) || tapa(0.8, 1) || tapa(-0.8, 1)); }   // diez veces por segundo; también si lo tapa a medias, y contando los pretiles (por eso se mira desde un poco más abajo)
    const occ = libreC && cam.occ;
    cam.cut = damp(cam.cut || 0, occ ? 1 : 0, occ ? 7 : 3, cdt); w.setCutaway(cam.cut, c.pos, cam.yaw);
    cam.lowK = damp(cam.lowK || 0, this.attract ? (cam.low || 0) : this.photo ? (cam.lowP || 0) : cam.lowT > 0 ? (cam.lowF || 0) : 0, cam.lowT > 0 ? 1.5 : 3, cdt);
    cam.wideK = damp(cam.wideK || 0, this.cineWide ? 1 : 0, 2, cdt);
    if (ch) cam.chP = ch.pt; let pitch = lerp(lerp(lerp(base, 0.16, cam.lowK), cam.chP || 0.17, chk), lerp(-0.09, 0.58, cam.wideK), cam.cineK);   // en la presentación la cámara baja y mira a Capi de frente
    if (this.vista) pitch = this.vista.camara(cam, cdt);   // vista aérea del final (vista.js)
    this.camera.position.set(cam.target.x + Math.sin(cam.yaw) * Math.cos(pitch) * cam.dist, cam.target.y + Math.sin(pitch) * cam.dist, cam.target.z + Math.cos(cam.yaw) * Math.cos(pitch) * cam.dist);
    this.camera.lookAt(cam.target); this.camera.updateMatrixWorld();
    // modo foto con la «cámara de Capi»: se mira desde sus ojos (para el safari), sin que él tape la foto
    if (this.photo && this.fp) { const p = 0.16 - (cam.lowP || 0) * 0.5, e = c.pos, ey = e.y + 1.75; this.camera.position.set(e.x, ey, e.z); this.camera.lookAt(e.x - Math.sin(cam.yaw) * Math.cos(p) * 10, ey - Math.sin(p) * 10, e.z - Math.cos(cam.yaw) * Math.cos(p) * 10); this.camera.updateMatrixWorld(); c.root.visible = false; this.fpHid = true; }
    else if (this.fpHid) { c.root.visible = true; this.fpHid = false; }
    if (this.rincones.l) this.rincones.camara(this.camera);   // mirando por el largavista
    this.muestras.listen(play ? c.pos : cam.target, this.camera);   // los sonidos grabados se oyen desde donde está Capi
    // --- Mundo ---
    const night = G.night(), pct = G.out.pct, needs = w.interList.filter(it => it.state === 'need');
    const st = { grid: G, hour: G.hour, night, focus: cam.target, cam: this.camera.position, barrios: play ? [pct >= 33, pct >= 63, pct >= 88] : [true, true, true], demo: !play, fx: this.fx, zoom: cam.dist, cine: !!this.cine, charla: chk > 0.15, capi: c.pos, talking: this.ui.talking, needs, busesOn: G.buses, audio: this.audio };
    w.update(dt, st); this.actors.update(dt, st); vidaGente(dt, this.ui.hablando ? this.ui.talking : null, c.pos);
    c.setLed(pct / 100, pct >= 100); c.lamp.material.emissiveIntensity = 0.5 + night * 3;
    if (this.cine) { this.capiLight.position.set(c.pos.x, c.pos.y + 3.4, c.pos.z + 2.6); this.capiLight.intensity = night * 40; } else { this.capiLight.position.set(c.pos.x, c.pos.y + 6.3, c.pos.z); this.capiLight.intensity = night * 11; }
    verBarrancas(w, this.camera.position);
    if (c.pelos) capas(c.pelos, c.root.visible ? innerHeight * (this.post ? this.post.scale || 1 : 1) / (2 * Math.tan(this.camera.fov * Math.PI / 360) * Math.max(1, this.camera.position.distanceTo(c.pos))) : 0);
    if (c.rimU) c.rimU.uRim.value = lerp(0.07, 0.15, night); giraContraluz(this.camera, w, night); this.fx.setLight(lerp(1, 0.4, night) * (1 - 0.25 * (w.storm || 0)));   // halo suave: con la noche oscura y el resplandor, más quemaba
    for (const it of needs) if (Math.random() < 5 * dt) this.fx.sparks(it.x + (Math.random() - 0.5), it.y + 1.6, it.z + (Math.random() - 0.5), 3, 0xffb020);
    this.extras.update(dt, { fx: this.fx, play: play && !this.cine && !this.riding }); this.vida.update(dt, st); this.rincones.update(dt, st); this.campo.update(dt, st); this.viajes.update(dt, st); this.arqueo.update(dt, st); this.secretos.update(dt, st); this.dron.update(dt, st); if (this.sgrande) this.sgrande.update(dt, st); this.lago.update(dt, st); this.rural.update(dt, st); this.detalle.update(dt, this.cam.target, this.cam.dist, !!this.viajes.cur); this.social.update(dt, st); this.vecinos.update(dt, st); this.fiestas.update(dt, st); this.intl.update(dt, st); this.corte.update(dt, st); this.urbano.update(dt, st); this.museo.update(dt, st); this.escuela.update();
    this.viento.update(dt, play && !this.cine); this.obras.update(dt); this.safari.update(dt);
    // zoom del modo foto (teleobjetivo): Z acerca, X aleja
    { const zk = (k.KeyZ ? -1 : 0) + (k.KeyX ? 1 : 0) + (this.zoomHold || 0); this.pfov = this.rincones.l ? 17 : this.photo ? clamp((this.pfov || FOV) + zk * 22 * cdt, 12, FOV) : FOV; if (Math.abs(this.camera.fov - this.pfov) > 0.01) { this.camera.fov = this.pfov; this.camera.updateProjectionMatrix(); } } this.limpieza.update(dt, st, play && !this.locked);
    this.fx.update(dt);
    w.pushBodies(c.pos.x, c.pos.z, this.riding || !c.root.visible ? null : c.pos.y);   // personas, caballos y vehículos: Capi no los atraviesa
    // --- Audio y HUD ---
    const near = (x, z, r) => clamp(1 - Math.hypot(c.pos.x - x, c.pos.z - z) / r, 0, 1);
    let amb = null, windNear = Math.max(0.12, near(70, -12, 75)), waterNear = Math.max(near(-11, -49, 45), c.swimming ? 0.45 : 0);
    if (!play) {   // pantalla de inicio y demostración: el sonido sigue a la cámara
      const f = cam.target, nf = (x, z, r) => clamp(1 - Math.hypot(f.x - x, f.z - z) / r, 0, 1), wide = clamp((cam.dist - 75) / 55, 0, 1);
      const water = Math.max(clamp(1 - Math.max(coastD(f.x, f.z), westD(f.x, f.z)) / 32, 0, 1), clamp(1 - channelD(f.x, f.z) / 26, 0, 0.85), nf(-130, -124, 60), nf(-122, -96, 40));
      const city = Math.max(nf(-32, 48, 58), nf(0, 52, 40), nf(-44, 4, 34)), field = nf(58, -6, 58);
      amb = { water: lerp(water, 0.45, wide), city: lerp(city, 0.4, wide), field: lerp(field, 0.3, wide), green: clamp(1 - city * 0.7, 0.3, 1), plaza: nf(-44, 38, 24) * (1 - wide), night, hour: G.hour };
      windNear = Math.max(0.08, 0.6 * lerp(Math.max(field, nf(70, -12, 75) * 0.6), 0.3, wide)); waterNear = amb.water * 0.45;
    }
    // cuerda de tambores de verdad: el desfile de Carnaval o la del baile final en la plaza
    this.muestras.frame(dt, this.audio.llamada ? this.vecinos.drumAt() : this.fiestas.cuerdaAt(), !play, this.paused);
    this.muestras.ambiente(dt, { w, hour: G.hour, storm: w.storm || 0 });   // benteveo y tero grabados
    this.audio.habla = this.ui.speaking; this.audio.noche = night > 0.5; this.audio.solo = this.titleIdle > 75; this.audio.realDrums = this.muestras.ok; this.audio.realBirds = this.muestras.ok && !!this.muestras.buf.benteveo_a; this.audio.duck = this.muestras.level;
    this.audio.update(dt, this.audSt = { pct, title: !play, amb, festSoft: this.fiestas.soft, carnaval: this.fiestas.mode === 'carnaval', wind: G.wind, windNear, waterNear, humNear: Math.max(near(POS.substation[0], POS.substation[1], 14), near(POS.windTx[0], POS.windTx[1], 14), near(POS.bioSub[0], POS.bioSub[1], 14), near(POS.batYard[0], POS.batYard[1], 16)), deficit: play && !this.vista && G.freq < 49.5, pista: this.vista ? this.vista.sonido() : null });
    if ((this.curT = (this.curT || 0) - dt) <= 0) { this.curT = 0.08; this.cursor(); }
    if (play) this.ui.update(dt, { capi: c.pos, heading: c.heading, yaw: cam.yaw, inter: w.interList, panel: this.panel, capiTalk: this.ui.talking === 'capi' && this.ui.hablando, colors: this.extras.colors(), buses: G.buses, sparks: this.extras.sparks.filter(q => !this.extras.got.has(q.i)) });
    const r = this.renderer;
    r.autoClear = true; r.shadowMap.autoUpdate = true; this.camera.layers.set(0); r.info.autoReset = false; r.info.reset();   // contadores de todo el cuadro (escena + postproceso)
    w.follaje.update(cdt, this.camera);
    this.ahorro.update(real, this.camera);
    { const P = this.post, W = w.waterMat.uniforms; W.uRef.value = P.ssr && P.histOk ? this.refN ?? 36 : 0; W.uHist.value = P.hist.texture; W.uHVP.value.copy(P.vp); W.uHSize.value.set(P.hist.width, P.hist.height); }   // el río refleja el cuadro anterior
    const sh = w.sun.shadow, rc = this.recorte || this.ordenDibujo(); mapaSombra(r, sh); rc.mirar(this.camera); rc.nubes(w.cloudU); w.aguaVista = false;
    if (Math.abs(cam.yaw - (rc.yaw ?? 9)) > 0.09 && !sh.autoUpdate) sh.needsUpdate = true; if (sh.needsUpdate) rc.yaw = cam.yaw;   // si la cámara giró, sombras al día
    this.post.begin();
    r.render(this.scene, this.camera); rc.on = false; w.cloudU.uCSn.value = 9;
    if (play && !this.cine && chk < 0.15) {   // segunda pasada: silueta de Capi a través de los obstáculos
      const X = this.xrayS || (this.xrayS = Object.assign(new THREE.Scene(), { matrixWorldAutoUpdate: false, overrideMaterial: this.xray }));   // una escena con Capi solo: no hace falta recorrer todo el mundo otra vez
      X.children[0] = c.root; r.autoClear = false; r.shadowMap.autoUpdate = false; this.camera.layers.set(1);
      r.render(X, this.camera); this.camera.layers.set(0);
    }
    this.post.end({ hour: G.hour, night, storm: w.storm || 0, dist: this.rincones.l ? 0 : cam.dist, focus: cam.target, camera: this.camera, agua: w.aguaVista, aire: w.airea(G.hour), title: !play, photo: this.photo ? (this.fp ? 'fp' : 1) : 0 });
    if (this.snapCb) { const f = this.snapCb; this.snapCb = null; try { f(r.domElement); } catch (e) { /* sin foto */ } }   // la foto del safari, en el mismo cuadro
  }
}

// ¿El postproceso va a suavizar los bordes por su cuenta? Lo hace con WebGL 2 y el nivel 1 o 2 (el de siempre)
function postWillAA() {
  try {
    const force = window.CAPI_POST ?? new URLSearchParams(location.search).get('post'); if (force != null && force !== '' && +force <= 0) return false;
    const c = document.createElement('canvas'), x = c.getContext('webgl2'); if (!x) return false;
    const lose = x.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();   // se suelta enseguida: solo era para preguntar
    return true;
  } catch (e) { return false; }
}

// ---------- Arranque ----------
// Las etapas de la pantalla de carga. ms: lo que tarda en una PC de referencia; después cada PC guarda lo suyo.
const STEPS = [
  { id: 'fuentes', label: 'Preparando letras y logos…', ms: 140 },
  { id: 'relieve', label: 'Levantando el relieve y el río…', ms: 330 },
  { id: 'calles', label: 'Trazando calles, manzanas y la costanera…', ms: 230 },
  { id: 'represa', label: 'Construyendo la represa de Salto Grande…', ms: 120 },
  { id: 'centrales', label: 'Molinos, paneles solares y biomasa…', ms: 140 },
  { id: 'barrios', label: 'Barrio Norte, el puerto y Barrio Jardín…', ms: 260 },
  { id: 'museo', label: 'Armando Energimundo y la maqueta en corte…', ms: 120 },
  { id: 'flora', label: 'Plantando ceibos, palmeras y naranjos…', ms: 300 },
  { id: 'unir', label: 'Uniendo las piezas de la maqueta…', ms: 260 },
  { id: 'luces', label: 'Ventanas, sombras y charcos…', ms: 160 },
  { id: 'detalle', label: 'Sembrando pasto, flores silvestres y piedritas…', ms: 700 },
  { id: 'barrancas', label: 'Acomodando piedras y raíces en las barrancas…', ms: 260 },
  { id: 'capi', label: 'Despertando a Capi y a los vecinos…', ms: 140 },
  { id: 'caminos', label: 'Calculando caminos para caminar…', ms: 150 },
  { id: 'viajes', label: 'Armando los destinos de la Gira por el Uruguay…', ms: 300 },
  { id: 'sistemas', label: 'Misiones, minijuegos y menús…', ms: 220 },
  { id: 'fiestas', label: 'Colgando las guirnaldas de las fiestas…', ms: 260 },
  { id: 'retratos', label: 'Sacando los retratos de los vecinos…', ms: 420 },
  { id: 'mapa', label: 'Dibujando el mapa grande…', ms: 330 },
  { id: 'sonidos', label: 'Afinando tambores, caballos y fuegos…', ms: 260 },
  { id: 'sombreadores', label: 'Preparando luces y colores en la placa de video…', ms: 700 },
  { id: 'placa', label: 'Subiendo la maqueta a la placa de video…', ms: 500 },
  { id: 'cuadros', label: 'Probando los primeros cuadros…', ms: 320 }
];
// las tipografías que se usan para dibujar carteles y caras (no alcanza con las que ya muestra la página)
async function preloadAssets() {
  const F = document.fonts;
  const fonts = F && F.load ? Promise.all([['400 32px "Lilita One"'], ['400 32px "Lilita One"', '→✓★'], ['700 20px Nunito'], ['800 20px Nunito', '→✓₂'], ['400 32px "Capi Cifras"', '0123'], ['800 32px Overpass'], ['700 32px Fraunces']].map(([f, t]) => F.load(f, t).catch(() => null))) : Promise.resolve();
  const imgs = [...document.images].map(i => (i.complete && i.naturalWidth) ? Promise.resolve() : (i.decode ? i.decode().catch(() => {}) : Promise.resolve()));
  await Promise.race([Promise.all([fonts, ...imgs]), new Promise(r => setTimeout(r, 4000))]);   // sin red ni letras: se sigue igual
}
async function boot() {
  const L = new Loader(STEPS), t = $('title'); if (t) t.inert = true;
  try {
    await L.step('fuentes', preloadAssets);
    const g = new Game(L); await g.ready;
    window.__bootMs = Math.round(performance.now()); window.__game = g; if (location.hash === '#prueba') { window.__df = drawFace; window.__sf = drawSuperFace; window.__QUIEN = QUIEN; }
  } catch (e) { L.fail(e, !!window.CAPI_KIOSCO); }
}
boot();
