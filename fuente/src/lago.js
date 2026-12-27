// La vida del norte: Noelia y su lancha solar, Tito el pescador, Zulma en las termas, el maestro Ramón en Belén y Nilda en la
// costa de Federación. Y la misión «La gran bajante»: no llueve, el lago baja, la represa rinde menos y la red se sostiene con
// viento, sol y biomasa, mientras asoman las calles de la vieja Federación.
// Los personajes son inventados. Hechos verificados: en 2023 la generación hidráulica fue la más baja en dos décadas, 28,4 % del
// total (ADME, Informe Anual 2023), y aun así el 91,2 % de lo generado fue renovable (UTE); en febrero y marzo de 2023 hubo que
// importar de Brasil. En abril de 2023 Salto Grande tenía 5 turbinas en marcha y el lago a 32,48 m (El Observador, CTM).
// El nivel normal ronda los 35 m; con 30 m quedó al descubierto casi el 90 % de la vieja Federación. La represa asegura un caudal
// mínimo para las tomas de agua potable de Salto y Concordia (CTM).
import * as THREE from 'three';
import { makePerson } from './actors.js';
import { LAGO } from './terrain.js';
import { MUELLES, REGLAS, RECUERDOS, TERMAS_AR, CUB, FLOTAN } from './norte.js';
import { Batch, textTex } from './world.js';
import { LanchaSolar } from './lancha.js';

const L = (who, text) => ({ who, text });
const NORMAL = 5, METROS = y => 35 - (NORMAL - y) * 2.5;   // de la maqueta a la cota real: 5 → 35 m, 3 → 30 m
const m1 = v => v.toFixed(1).replace('.', ',');
const NPCS = {
  noelia: { pos: [-59.6, -177, 1.2], o: { fem: true, peinado: 'melena', skin: 0xd9a17a, shirt: 0x2ed3c6, pants: 0x24405e, hair: 0x3a2418, hat: 'gorra', hatColor: 0xffffff } },
  tito: { pos: [-93.4, -220.6, -1.9], y: CUB, o: { skin: 0xb87a50, shirt: 0xc9d64a, pants: 0x4a5a3a, hair: 0x6a6a6a, hat: 'ala', hatColor: 0xd9b45a } },
  zulma: { pos: [TERMAS_AR[0] - 13.4, TERMAS_AR[1] - 5.2, 0.4], y: 'zulma', o: { fem: true, peinado: 'rodete', skin: 0xe0ac86, shirt: 0xffffff, pants: 0x35c9d2, hair: 0x8a4a2a } },
  ramon: { pos: [-59.6, -379.9, 0.6], o: { anteojos: 0x3a2a1a, skin: 0xe0b48e, shirt: 0xf2efe8, jacket: 0x7a5a3a, pants: 0x3a3a44, hair: 0xe4e4e4, extra: 'libro' } },
  nilda: { pos: [-204.4, -303, 1.5], o: { fem: true, peinado: 'melena', skin: 0xf0c4a0, shirt: 0x74acdf, pants: 0x4a4a5a, hair: 0xb8b0a8, extra: 'mate' } }
};
const NOM = { noelia: 'Noelia', tito: 'Tito', zulma: 'Zulma', ramon: 'el maestro Ramón', nilda: 'Nilda' };
const TALK = {
  noelia: { first: ['¡Hola, Capi! Soy Noelia y manejo la lancha solar. No hace ruido, no larga humo y no le deja una gota de gasoil al lago.', 'Los paneles cargan una batería, igual que en un auto eléctrico. Con buen sol andás todo el día; de noche, lo que tengas guardado.', 'Subite por el muelle cuando quieras. Podés ir a Constitución, a la isla, a Belén, a la costa argentina, y hasta meterte por el Arapey.'],
    q: [['¿Cómo se maneja?', 'Igual que caminás: con las flechas o tocando el agua. Para bajar, arrimate a cualquier muelle. ¡Y ojo con los postes que asoman enfrente: ahí abajo hay una ciudad!'], ['¿Existe de verdad?', 'Yo soy inventada, y esta lancha también. Pero hay barcos solares andando en otros lugares del mundo. En este lago estaría lindo, ¿no?'], ['¿Qué tan grande es el lago?', 'Unos 783 kilómetros cuadrados, con 140 de largo. En la maqueta está todo apretado: a Belén, de verdad, tenés como 90 kilómetros desde Salto.']] },
  tito: { first: ['¿Qué hacés, gurí? Hablá bajito, que espantás las bogas.', 'Yo de chico pescaba en el río. Después vino la represa, el agua subió y parte de Constitución hubo que hacerla de nuevo, más arriba.', 'Ahora tenemos lago. No es lo mismo que el río, pero mirá qué tarde.'],
    q: [['¿Qué se pesca?', 'Boga, dorado, tararira… Cuando hay veda se devuelve, y los chiquitos se devuelven siempre. Si no, mañana no hay para nadie.'], ['¿Qué hay para ver acá?', 'La plaza, y el parque a orillas del lago: en el de verdad pusieron juegos, luces y árboles, y le dicen Parque Isla Aventura. Viene gente de Salto y de las termas.'], ['¿Cómo sabe si el lago baja?', 'Por la regla esa, la blanca y roja. La miro todas las mañanas, antes que el pronóstico.']] },
  zulma: { first: ['¡Bienvenido a las Termas del Arapey! El agua sale calentita sola, a unos 39 grados, y viene del Acuífero Guaraní.', 'Son las termas más viejas del país. En los años cuarenta perforaron buscando petróleo… y salió esto. ¡Mirá si no tuvimos suerte!'],
    q: [['¿Por qué sale caliente?', 'Porque viene de muy hondo, y cuanto más abajo, más caliente está la Tierra. Eso es calor geotérmico. Acá se usa para bañarse; para hacer electricidad hace falta agua mucho más caliente.'], ['¿Se puede acabar?', 'Si se saca sin medida, el pozo pierde fuerza. El acuífero es enorme y lo compartimos cuatro países, así que hay que cuidarlo entre todos.'], ['¿Y los paneles de las cabañas?', 'Para la luz y la heladera. El sol arriba y el agua caliente abajo: acá la energía viene de los dos lados.']] },
  ramon: { first: ['Buenas tardes. Ramón, maestro jubilado, para servirte. ¿Sabías que Belén es de 1801? Nació un 14 de marzo.', 'Era un pueblo de río. Cuando se llenó el lago hubo que correrlo: se tasaron las casas, se levantaron otras nuevas y cada familia cargó lo que pudo.', 'Yo les decía a mis alumnos: un pueblo no son las paredes, es la gente que se sigue saludando en la plaza.'],
    q: [['¿Qué cambió con la represa?', 'Mucho. Se fue la costa que conocíamos y vino esta. También llegó luz firme para la escuela. Las dos cosas entran en el mismo cuaderno.'], ['¿Y ahora cómo es Belén?', 'Tranquilo. Tenemos la costanera nueva, frente al lago, y un club náutico con canoas. La mejor clase de geografía se da ahí, con los pies en el agua.'], ['¿Conoce a Doña Elsa?', '¡Cómo no! Fuimos juntos a la escuela vieja, la que quedó abajo. Ella se acuerda del limonero; yo, del pizarrón.']] },
  nilda: { first: ['Bienvenido a la costa de Federación. Yo soy Nilda, y nací ahí… donde ahora ves agua.', 'Casi el 70 % de la ciudad quedó abajo. La nueva se inauguró el 25 de marzo de 1979, y nos mudamos con lo puesto y con las plantas.', 'Cuando el lago baja mucho, vuelven las calles. Uno camina y dice: acá era la panadería, acá vivía mi tía.'],
    q: [['¿Qué son esos postes en el agua?', 'Los de la luz de la calle vieja. Los de la maqueta son una recreación, pero en las bajantes grandes de verdad se ven veredas, pisos y troncos.'], ['¿Se puede ir a caminar?', 'Sólo cuando el lago está muy bajo. Y si vas, mirá y sacá fotos, pero no te lleves nada: eso es de todos los que vivimos ahí.'], ['¿Y la gente hoy?', 'Federación hoy vive del turismo, tiene termas y árboles que ya dan sombra. Pero las fotos de la vieja están en todas las casas.']] }
};
const PLACAS = {
  lago: { label: 'Leer el panel del lago', t: ['EL LAGO DE SALTO GRANDE', 'Se formó al cerrar la represa, en 1979. Ocupa unos 783 km² y se estira 140 km río arriba. Es como una batería de agua: se guarda cuando sobra viento y sol, y se usa cuando faltan.', 'En esta maqueta las distancias están apretadas: Villa Constitución, el Arapey y Belén quedan, de verdad, mucho más lejos.'] },
  pozo: { label: 'Mirar el pozo termal', t: ['POZO TERMAL DEL ARAPEY', 'Se perforó en la década de 1940 buscando petróleo. Salió agua a unos 39 °C del Acuífero Guaraní, que está debajo de Uruguay, Argentina, Brasil y Paraguay.', 'Es energía geotérmica: calor que viene de adentro de la Tierra.'] },
  belen: { label: 'Leer la placa de la plaza', t: ['BELÉN · 14 DE MARZO DE 1801', 'El pueblo nació a orillas del río Uruguay. Con el embalse de Salto Grande, en 1979, parte de Belén quedó bajo el agua y se construyó más arriba.', 'Está a unos 90 km al norte de la ciudad de Salto.'] },
  fede: { label: 'Leer la placa de la costa', t: ['LA CIUDAD VIEJA DE FEDERACIÓN', 'Frente a esta costa está el lugar donde vivía la gente. Casi el 70 % de la ciudad quedó bajo el lago.', 'Cuando el lago baja de unos 35 a unos 30 metros, las calles y los cimientos vuelven a verse. (Los de la maqueta son una recreación.)'] },
  flot: { label: 'Mirar los paneles que flotan', t: ['ASÍ PODRÍA SER · PANELES FLOTANTES (una idea de esta maqueta)', 'En Salto Grande no hay paneles sobre el agua. Pero en otras represas ya se prueba, como en Itaipú, entre Brasil y Paraguay.', 'El agua los mantiene frescos, así rinden mejor; le dan sombra al lago y usan los cables que ya salen de la represa. De día trabaja el sol y se guarda el agua para la noche.'] },
  aves: { label: 'Mirar las aves del Arapey', t: ['MIRADOR DE AVES · RÍO ARAPEY', 'El monte que acompaña al río se llama monte de galería. Sujeta la barranca con las raíces, da sombra al agua y casa a las garzas, los biguás y los carpinchos.', 'Con la tecla P abrís la cámara: si te quedás quieto, se acercan.'] }
};
const REC = {
  baldosas: { label: 'Mirar las baldosas', t: [L('capi', 'Baldosas rojas y blancas, como un tablero de damas. Esto era un patio.'), L('nilda', '¡El de los Benítez! Ahí se bailaba en Carnaval. Dejalas ahí, Capi, que están en su lugar.')] },
  escalon: { label: 'Subir los tres escalones', t: [L('capi', 'Tres escalones que no llevan a ninguna parte.'), L('nilda', 'Llevaban a la puerta de la escuela. Los subí todos los días durante siete años.')] },
  aljibe: { label: 'Asomarse al aljibe', t: [L('capi', 'Un aljibe. Todavía tiene agua… aunque ahora no es de lluvia.'), L('nilda', 'Ahí se juntaba el agua del techo. Antes de la canilla, eso era un tesoro en cada casa.')] },
  troncos: { label: 'Mirar los troncos', t: [L('capi', 'Troncos cortados, en fila. Esto era una vereda con árboles.'), L('nilda', 'Paraísos. Los cortaron antes de que subiera el agua, para que no fueran un peligro para los botes.')] }
};
const DECIDE = [
  { t: 'El agua que queda', q: 'El lago está bajo y no hay lluvia en el pronóstico. ¿Cuándo usamos el agua?', o: [
    ['Guardarla para la hora pico', 'De día, que cubran el viento y el sol', 2, 'Eso hacen los operadores: el agua se puede guardar y el sol no. Se reserva para la noche, cuando todos prenden todo.'],
    ['Usarla pareja todo el día', 'Un poquito siempre', 1, 'Sirve, pero al mediodía estarías gastando agua mientras sobra sol. Y a la noche te puede faltar.'],
    ['Cerrar la represa y no largar nada', 'Así el lago no baja más', 0, 'No se puede. Aguas abajo están las tomas de agua potable de Salto y de Concordia: siempre hay que dejar pasar un caudal mínimo.']] },
  { t: 'Lo que falta', q: 'La represa está dando menos de la mitad. ¿Con qué cubrimos primero lo que falta?', o: [
    ['Viento, sol y biomasa a pleno, con las baterías', 'Todo lo renovable que tengamos', 2, 'Pongo en marcha la biomasa ya mismo. Primero lo de acá, que no se compra. Para eso sirve tener muchas fuentes distintas: cuando una afloja, las otras sostienen.'],
    ['Comprarle energía a Brasil', 'Los países vecinos estamos conectados', 1, 'En la sequía de 2023 Uruguay lo hizo, y ayudó mucho. Funciona si al vecino le sobra y a buen precio. Conviene como segundo paso.'],
    ['Prender las centrales a combustible', 'Es lo más rápido', 0, 'A veces no queda otra, y en 2023 también se usaron. Pero es caro, contamina y el combustible viene de afuera: mejor dejarlo para el final.']] },
  { t: 'En las casas', q: '¿Qué le pedimos a la gente mientras dura la sequía?', o: [
    ['Correr el lavarropas y el termotanque fuera del pico', 'A la siesta o de madrugada', 2, 'Nadie pasa frío ni calor, y la red respira. La energía más fácil de cubrir es la que se pide cuando sobra.'],
    ['Apagar las luces de las plazas', 'Se ahorra un poco', 1, 'Algo ahorra, pero poco: con LED gastan casi nada. Y la gente se siente menos segura.'],
    ['Nada, que se arreglen las centrales', 'No molestar a nadie', 0, 'Se puede, pero entonces hay que quemar más combustible en la hora pico. Con un poquito de ayuda de todos, alcanza.']] }
];

export class Lago {
  constructor(g) {
    this.g = g; const w = g.world, sc = g.scene; this.t = 0; this.heard = new Set(); this.goal = NORMAL; this.np = {}; this.reset0();
    this.reflejos(); this.lancha = new LanchaSolar(g); this.lancha.onBajar = k => { if (this.on) this.llego = k; };
    for (const k in NPCS) { const N = NPCS[k], [x, z, ry] = N.pos, p = makePerson(Object.assign({ quien: k }, N.o)), y = N.y === 'zulma' ? w.zulma[1] : N.y || w.groundAt(x, z); p.group.position.set(x, y, z); p.group.rotation.y = ry; sc.add(p.group); this.np[k] = { p, ry }; }
    // la caña de Tito, con la línea hasta el agua
    { const M = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.8 }), c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 3.4, 5), M); c.position.set(-95, CUB + 1.75, -219.9); c.rotation.set(0.35, 0, 1.0); sc.add(c); const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-96.4, CUB + 2.6, -219.35), new THREE.Vector3(-97.4, LAGO.y, -219)]), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); sc.add(l); this.boya = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe5484d })); this.boya.position.set(-97.4, LAGO.y, -219); sc.add(this.boya); }
    // vecinos que pasean: van y vienen por las veredas (solo cuando Capi anda cerca)
    const P = [[[-34, -219.4], [-66, -219.4]], [[-39.6, -226], [-39.6, -249]], [[-80.4, -392], [-80.4, -362]], [[-32, -375.6], [-52, -375.6]], [[-56.6, -399], [-56.6, -381]], [[-209.4, -286], [-209.4, -322]], [[-30, -169], [-54, -170.6]]];
    const T = [[0xd9a17a, 0xe5484d, 0x2a1c12, 1, 'melena'], [0xb87a50, 0x3d8fd6, 0x1a1412, 0], [0xf0c4a0, 0xffc93c, 0x8a5a2b, 1, 'rodete'], [0xc58b62, 0x57a35a, 0x3b2314, 0], [0xe0ac86, 0x9a62c8, 0x5a4a3a, 1, 'melena'], [0xd9a17a, 0xf2efe8, 0x6a6a6a, 0], [0x9a6b4b, 0xff8f1f, 0x1a1412, 0]];
    this.gente = P.map(([a, b], i) => { const q = T[i], p = makePerson({ skin: q[0], shirt: q[1], hair: q[2], pants: [0x2e3a4a, 0x4a4038, 0x35506a][i % 3], fem: !!q[3], peinado: q[4], scale: i === 1 || i === 3 ? 0.72 : 1 }); sc.add(p.group); return { p, a, b, u: (i * 0.37) % 1, s: 1, v: 1.1 + (i % 3) * 0.2, L: Math.hypot(b[0] - a[0], b[1] - a[1]), wait: 0 }; });
    // paneles que flotan junto a la represa: suben y bajan con el lago
    { const b = new Batch(), [fx, fz, A, D] = FLOTAN; for (let i = -2; i <= 2; i++) for (let k = -2; k <= 1; k++) { const x = i * 2.9, z = k * 2.7 + 1.3; b.box(x, 0.52, z, 2.5, 0.07, 1.7, 0x173a78, 0, 0.2); b.box(x, 0.57, z, 0.04, 0.02, 1.68, 0xc7d0da, 0, 0.2); for (const s of [-1, 1]) b.boxB(x + s * 0.95, -0.12, z, 0.34, 0.42, 2.3, 0xf0c53a); }
      for (const k of [-5.6, 5.4]) b.boxB(0, 0.02, k, A * 2, 0.16, 0.7, 0xd8d0bf); for (const s of [-1, 1]) { b.boxB(s * (A - 0.4), 0.02, 0, 0.7, 0.16, D * 2 - 1, 0xd8d0bf); b.boxB(s * 2.9, 0.1, 5.5, 0.1, 2.2, 0.1, 0x49505a); }
      const f = this.flot = new THREE.Group(), m = b.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.55 })); m.castShadow = m.receiveShadow = true; f.add(m); const tex = textTex('ASÍ PODRÍA SER', { w: 512, h: 88, bg: '#0b4f7a', fg: '#ffffff', border: '#ffc93c', size: 60 }), mt = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.3 }); for (const r of [0, Math.PI]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.1), mt); q.position.set(0, 2.4, 5.5 + (r ? -0.03 : 0.03)); q.rotation.y = r; f.add(q); }
      f.position.set(fx, LAGO.y, fz); sc.add(f); w.addCircle(fx, fz, D); w.addInter('no:flot', fx + A - 1, fz + D - 1, { console: false, y: LAGO.y, h: 3.6, r: 7 }); }
    for (const r of REGLAS) w.addInter('reg:' + r.k, r.x, r.z, { console: false, y: LAGO.y, h: 4.6, r: 6 });
  }
  // qué tan lejos queda cada punto del lago de algo que se pueda reflejar (costa, muelles, puente, paneles, veleros)
  reflejos() {
    const caja = MUELLES.map(m => [Math.min(m.x, m.tx) - 1, Math.max(m.x, m.tx) + 1, m.z - 3, m.z + 3]).concat(REGLAS.map(r => [r.x - 1, r.x + 1, r.z - 1, r.z + 1]), [[FLOTAN[0] - FLOTAN[2], FLOTAN[0] + FLOTAN[2], FLOTAN[1] - FLOTAN[3], FLOTAN[1] + FLOTAN[3]], [-9, -3, -318, -281], [-178, -106, -140, -104], [-114, -98, -148, -126]]);
    for (const m of this.g.world.lago) {
      const G = m.geometry, P = G.attributes.position, d0 = m.userData.d0, n = P.count, D = new Float32Array(n).fill(1e3), W = G.parameters.widthSegments + 1, H = G.parameters.heightSegments + 1, sx = G.parameters.width / (W - 1), sz = G.parameters.height / (H - 1), dd = Math.hypot(sx, sz);
      for (let i = 0; i < n; i++) { const x = P.getX(i) + m.position.x, z = P.getZ(i) + m.position.z; if (d0[i] < 0.3 || caja.some(c => x > c[0] && x < c[1] && z > c[2] && z < c[3])) D[i] = 0; }
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; let v = D[k]; if (i) v = Math.min(v, D[k - 1] + sx); if (j) { v = Math.min(v, D[k - W] + sz); if (i) v = Math.min(v, D[k - W - 1] + dd); if (i < W - 1) v = Math.min(v, D[k - W + 1] + dd); } D[k] = v; }
      for (let j = H - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) { const k = j * W + i; let v = D[k]; if (i < W - 1) v = Math.min(v, D[k + 1] + sx); if (j < H - 1) { v = Math.min(v, D[k + W] + sz); if (i) v = Math.min(v, D[k + W - 1] + dd); if (i < W - 1) v = Math.min(v, D[k + W + 1] + dd); } D[k] = v; }
      G.setAttribute('aLejos', new THREE.BufferAttribute(D.map(v => Math.min(1, Math.max(0, (v - 17) / 7))), 1));
    }
  }
  reset0() { this.medidas = new Set(); this.rec = new Set(); this.decidio = false; this.puntos = 0; this.subio = false; this.llego = null; this.fin = false; this.contado = false; this.sem = 0; }
  // en la misión, la planta de biomasa arranca parada (mantenimiento) y las baterías a medias: la bajante se siente en la red
  empezar() { const G = this.g.grid; G.bio.on = false; G.bio.pressure = 0; G.bat.soc = 0.04; }
  reset() { this.reset0(); this.heard.clear(); this.goal = NORMAL; this.g.world.setLago(NORMAL); this.g.grid.seca = 0; this.lancha.reset(); this.demo = false; }
  get on() { return this.g.missions.mode === 'bajante' && !this.g.missions.free; }
  get bajo() { return LAGO.y < 3.45; }
  // ---- objetivos de la misión ----
  steps() {
    const f = this.heard, n = this.medidas.size, r = this.rec.size, enF = this.g.capi.pos.x < -140 && this.g.capi.pos.z < -255 && !this.lancha.on;
    return [
      { text: 'Hablar con Noelia, en el Parque del Lago', targets: ['npc:noelia'], done: f.has('noelia') },
      { text: 'Subir a la lancha solar, en la punta del muelle', targets: ['bote:lago'], done: this.subio },
      { text: `Leer las reglas del lago (${n} de 3)`, targets: REGLAS.filter(q => !this.medidas.has(q.k)).map(q => 'reg:' + q.k), done: n >= 3 },
      { text: 'Decidir con Valeria cómo sostener la red', targets: [], done: this.decidio },
      { text: 'Desembarcar en la costa de Federación y hablar con Nilda', targets: enF ? ['npc:nilda'] : ['bote:fede'], done: f.has('nilda') },
      { text: `Recorrer las calles que asomaron (${r} de 4)`, targets: RECUERDOS.filter(q => !this.rec.has(q.k)).map(q => 'fed:' + q.k), done: r >= 4 },
      { text: 'Contarle a Nilda lo que viste', targets: ['npc:nilda'], done: this.contado }
    ];
  }
  // ---- carteles ----
  describe(id) {
    const [k, s] = id.split(':'), on = this.on && this.g.missions.active, B = this.lancha;
    if (k === 'bote') { const m = MUELLES.find(q => q.k === s); if (!m) return null; return B.on ? { state: 'ok', label: "Amarrar acá" } : { state: on && !this.subio && s === 'lago' && this.heard.has('noelia') ? 'need' : 'ok', label: B.muelle === s ? 'Subir a la lancha solar' : 'Llamar a la lancha solar y subir' }; }
    if (k === 'reg') { const r = REGLAS.find(q => q.k === s); if (!r) return null; const falta = on && this.subio && !this.medidas.has(s); return { state: falta ? 'need' : 'ok', label: `Leer la regla de ${r.name}` }; }
    if (k === 'fed') return this.bajo ? { state: on && !this.rec.has(s) && this.heard.has('nilda') ? 'need' : 'ok', label: REC[s].label } : { state: 'locked' };
    if (k === 'no') return PLACAS[s] ? { state: 'ok', label: PLACAS[s].label } : null;
    if (k === 'npc' && NPCS[s]) { const st = on && ((s === 'noelia' && !this.heard.has('noelia')) || (s === 'nilda' && this.decidio && (!this.heard.has('nilda') || (this.rec.size >= 4 && !this.contado)))); return { state: st ? 'need' : 'ok', label: 'Hablar con ' + NOM[s] }; }
    return null;
  }
  interact(id) {
    const [k, s] = id.split(':'), g = this.g, U = g.ui, on = this.on && g.missions.active;
    if (k === 'bote') { const B = this.lancha; if (B.on) B.bajar(s); else { B.subir(s); this.subio = true; } return true; }
    if (k === 'reg') { this.medir(s); return true; }
    if (k === 'fed') { this.rec.add(s); g.fx.sparks(g.capi.pos.x, g.capi.pos.y + 2, g.capi.pos.z, 14, 0xffd23f); U.dialog(REC[s].t, () => { if (on && this.rec.size === 4) U.dialog([L('capi', 'Nada de esto me lo llevo: le saco una foto y queda donde está. Voy a contarle a Nilda.')]); }); return true; }
    if (k === 'no') { if (!PLACAS[s]) return false; U.dialog(PLACAS[s].t.map(t => L('placa2', t))); return true; }
    if (k !== 'npc' || !NPCS[s]) return false;
    const first = !this.heard.has(s);
    if (on && s === 'noelia' && first) { this.heard.add(s); U.dialog([L('noelia', '¡Capi, qué bueno que viniste! Hace meses que casi no llueve en la cuenca y el lago está bajando todos los días.'), L('noelia', 'Hay tres reglas clavadas en el agua: en Constitución, en la isla y en Belén. Necesito que las leas, así le pasamos los datos a Valeria.'), L('noelia', 'Llevate la lancha: se maneja como caminás, y anda con sol. Está en la punta del muelle.')], () => { this.goal = 4.6; }); return true; }
    if (on && s === 'nilda' && this.decidio && first) { this.heard.add(s); U.dialog([L('nilda', 'Vení, mirá. Hace años que no la veía así.'), L('nilda', 'Esas líneas son mis calles. Yo nací ahí, a dos cuadras de la plaza. Casi el 70 % de la ciudad quedó abajo del agua en 1979.'), L('nilda', 'Bajá por la playa y caminala vos, que a mí me da no sé qué. Hay cuatro lugares que quiero que me cuentes cómo están.')]); return true; }
    if (on && s === 'nilda' && this.rec.size >= 4 && !this.contado) { U.dialog([L('capi', 'Están las baldosas del patio, los escalones de la escuela, el aljibe y los troncos de la vereda. Todo en su lugar.'), L('nilda', 'Gracias, Capi. ¿Sabés qué? La sequía es mala para todos. Pero cada vez que baja el agua, yo vuelvo un ratito a casa.'), L('nilda', '¿Sentís? Viento del norte y olor a tierra mojada. ¡Va a llover!')], () => { this.contado = true; this.goal = NORMAL; g.grid.cloudTarget = 0.9; }); return true; }
    const T = TALK[s];
    const menu = () => {
      const o = T.q.map(q => [q[0], '']); let demo = -1; if (s === 'noelia' && !this.on && g.missions.mode !== 'sgrande') { demo = o.length; o.push([this.demo ? 'Que vuelva a subir el lago' : '¿Qué pasa si no llueve?', this.demo ? 'Al nivel de siempre' : 'Mostrame el lago bajo']); } o.push(['Nada más, ¡gracias!', '']);
      g.extras.choose({ noelia: 'Noelia', tito: 'Tito', zulma: 'Zulma', ramon: 'Ramón', nilda: 'Nilda' }[s], 'Preguntale lo que quieras.', o, i => {
        if (i < T.q.length) return U.dialog([L(s, T.q[i][1])], menu);
        if (i === demo) { this.demo = !this.demo; this.goal = this.demo ? 3 : NORMAL; g.cam.inspect = new THREE.Vector3(-168, 4, -288); g.cam.inspectT = 7; U.dialog([L('noelia', this.demo ? 'Mirá: el lago baja unos cinco metros y aparecen las calles de la vieja Federación. Con menos agua, la represa también genera menos: fijate en el panel de la red.' : 'Llovió en la cuenca, el lago sube y las calles vuelven a dormir abajo del agua.')]); }
      });
    };
    if (first) { this.heard.add(s); U.dialog(T.first.map(t => L(s, t)), menu); } else menu();
    return true;
  }
  medir(s) {
    const g = this.g, U = g.ui, r = REGLAS.find(q => q.k === s), on = this.on && g.missions.active && this.subio, v = m1(METROS(LAGO.y));
    if (!on || this.medidas.has(s)) { U.note(`Regla de ${r.name}: el lago está a ${v} metros. Lo normal es unos 35.`, 5); return; }
    this.medidas.add(s); const n = this.medidas.size; g.audio.ok(); g.fx.sparks(r.x, LAGO.y + 2, r.z, 18, 0x5ad1ff);
    const D = [[`La regla marca ${v} metros. Lo normal es unos 35.`, 'Anotado. Con el lago más bajo, el agua cae desde menos altura y cada turbina rinde menos.'], [`Pasaron unas semanas sin lluvia: ahora marca ${v} metros.`, 'Cada vez hay menos agua para turbinar. Andá por la que falta, que tenemos que decidir qué hacer.'], [`Bajó un montón: ${v} metros.`, 'Es una bajante grande, Capi. En 2023 pasó algo así: el agua dio apenas el 28 % de la electricidad del país, lo más bajo en dos décadas.']][n - 1];
    this.goal = [4.45, 3.75, 3][n - 1]; g.grid.clockRate = 1 / 60;
    U.dialog([L('capi', D[0]), L('valeria', D[1])].concat(n < 3 ? [] : [L('valeria', 'Encima la planta de biomasa está parada por mantenimiento. Hay que tomar tres decisiones para que la ciudad no se quede corta. Te escucho.')]), () => { if (n >= 3) this.decide(0); });
  }
  decide(i) {
    const g = this.g, D = DECIDE[i];
    if (!D) { this.decidio = true; const p = this.puntos; g.grid.eff = 0.05; g.grid.bio.on = true; if (p >= 5) { g.grid.bioBoost = 1.15; } g.audio.power(); g.ui.dialog([L('valeria', p >= 5 ? 'Decidiste como operador de verdad: la red aguanta con lo nuestro y el agua queda para la noche.' : p >= 3 ? 'La red aguanta. Un poco más justa de lo que me gusta, pero aguanta.' : 'La ciudad tiene luz, pero hubo que quemar bastante combustible. La próxima, probá con lo renovable primero.'), L('valeria', 'Che, me avisan de la otra orilla que el lago está tan bajo que asoman las calles de la vieja Federación. Andá a ver: Nilda te espera en la costa argentina.')]); return; }
    g.extras.choose(`${D.t} · decisión ${i + 1} de 3`, D.q, D.o.map(o => [o[0], o[1]]), k => { const o = D.o[k]; this.puntos += o[2]; g.ui.dialog([L('valeria', o[3])], () => this.decide(i + 1)); });
  }
  outro() {
    return [L('noelia', '¡Llueve en la cuenca! El lago ya está subiendo y las calles vuelven a dormir abajo del agua.'),
      L('valeria', 'Lo que viviste pasó de verdad: en 2023, con la peor sequía en mucho tiempo, el agua dio sólo el 28 % de la electricidad. Hubo que comprarle a Brasil y prender centrales a combustible.'),
      L('valeria', 'Pero, igual, más del 90 % de lo que se generó en el año fue renovable. ¿Por qué? Porque ya no dependíamos sólo del agua: estaban el viento, la biomasa y el sol.'),
      L('capi', 'Entonces una matriz variada es como una familia grande: cuando uno está cansado, los otros dan una mano.')];
  }
  // viaje directo a un muelle, desde el mapa grande
  viajar(k) {
    const g = this.g, m = MUELLES.find(q => q.k === k), ex = g.extras; if (!m || ex.fading) return; const run = g.runId;
    ex.fading = true; document.getElementById('fade').classList.add('on'); document.getElementById('fadeTxt').textContent = 'En lancha solar: ' + m.name + '…'; g.audio.splash(0.6);
    setTimeout(() => {
      if (g.runId === run && g.mode === 'play') { const s = Math.sign(m.tx - m.x); this.lancha.amarrar(k); if (this.lancha.on) this.lancha.soltar(); g.capi.teleport(m.x + s * 2.2, m.z); g.capi.heading = s > 0 ? Math.PI / 2 : -Math.PI / 2; g.cam.target.set(g.capi.pos.x, g.capi.pos.y + 1.5, g.capi.pos.z); g.cam.yawT = g.cam.yaw = s > 0 ? -1.1 : 1.1; this.subio = true; if (this.on) this.llego = k; }
      setTimeout(() => { document.getElementById('fade').classList.remove('on'); ex.fading = false; }, 500);
    }, 900);
  }
  // ---- cada cuadro ----
  update(dt, st) {
    const t = this.t += dt, g = this.g, w = g.world, cp = st.capi, B = this.lancha;
    if (g.missions.mode === 'sgrande' && this.goal !== NORMAL) { this.goal = NORMAL; this.demo = false; }
    if (LAGO.y !== this.goal) { const d = this.goal - LAGO.y, s = Math.min(Math.abs(d), dt * 0.32); this.pend = (this.pend || 0) + s; if (this.pend > 0.012 || s === Math.abs(d)) { w.setLago(LAGO.y + Math.sign(d) * Math.min(Math.abs(d), this.pend)); this.pend = 0; } }
    g.grid.seca = Math.min(1, Math.max(0, (NORMAL - LAGO.y) / 2));
    B.update(dt); const cerca = (x, z, r) => (cp.x - x) ** 2 + (cp.z - z) ** 2 < r * r;
    for (const k in this.np) {
      const { p, ry } = this.np[k], m = p.group.position, v = p.group.visible = !st.demo || cp.z < -60 ? cerca(m.x, m.z, 170) || st.demo : false; if (!v) continue; const d = Math.hypot(cp.x - m.x, cp.z - m.z);
      let dh = (d < 9 ? Math.atan2(cp.x - m.x, cp.z - m.z) : ry) - p.group.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); p.group.rotation.y += dh * Math.min(1, dt * 4);
      p.armR.rotation.x = st.talking === k ? -1.2 + Math.sin(t * 7) * 0.35 : -0.25 + Math.sin(t * 1.1 + k.length) * 0.08; if (k === 'tito' && st.talking !== k) { p.armL.rotation.x = -1.1; p.armR.rotation.x = -1.2 + Math.sin(t * 0.8) * 0.04; }
      w.dynCircles.push({ x: m.x, z: m.z, r: 0.6 });
    }
    w.waterMat.uniforms.uBote.value.set(B.m.position.x, B.m.position.z);
    this.flot.position.y = LAGO.y + Math.sin(t * 0.9) * 0.03; this.flot.rotation.z = Math.sin(t * 0.7) * 0.004;
    this.boya.position.y = LAGO.y + Math.sin(t * 2.1) * 0.05;
    for (const q of this.gente) {
      const x0 = q.a[0] + (q.b[0] - q.a[0]) * q.u, z0 = q.a[1] + (q.b[1] - q.a[1]) * q.u, G = q.p.group; if (!(G.visible = cerca(x0, z0, 120))) continue;
      if (q.wait > 0) q.wait -= dt; else { if (cerca(x0, z0, 1.7)) q.wait = 0.8; q.u += q.s * q.v * dt / q.L; if (q.u >= 1 || q.u <= 0) { q.u = Math.min(1, Math.max(0, q.u)); q.s = -q.s; q.wait = 2 + Math.random() * 4; } }
      const go = q.wait <= 0, h = Math.atan2((q.b[0] - q.a[0]) * q.s, (q.b[1] - q.a[1]) * q.s); G.position.set(x0, w.groundAt(x0, z0), z0); let d = h - G.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); G.rotation.y += d * Math.min(1, dt * 6);
      const a = go ? Math.sin(t * 6.4 * q.v) * 0.55 : 0; q.p.legL.rotation.x = a; q.p.legR.rotation.x = -a; q.p.armL.rotation.x = -a * 0.8; q.p.armR.rotation.x = a * 0.8;
    }
    // vapor de las piletas termales
    if (w.pilN && cerca(TERMAS_AR[0], TERMAS_AR[1], 90)) { for (const [x, y, z, W, D] of w.pilN) if (Math.random() < dt * W * D * 0.045) st.fx.soft.emit(x + (Math.random() - 0.5) * W, y + 0.1, z + (Math.random() - 0.5) * D, (Math.random() - 0.5) * 0.3, 0.6 + Math.random() * 0.5, (Math.random() - 0.5) * 0.3, 2.2 + Math.random(), 0.5, 1.9, 0xffffff, 0.3, -0.25, 0.5); const s = w.surgeN; if (Math.random() < dt * 14) st.fx.soft.emit(s[0], s[1], s[2], (Math.random() - 0.5) * 0.5, 1.9, (Math.random() - 0.5) * 0.5, 1.5, 0.35, 1.3, 0xffffff, 0.5, -0.3, 0.6); }
  }
}
