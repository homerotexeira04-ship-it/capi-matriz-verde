// Salto Grande: lo que el agua tapó. Una misión de historia y dilemas para adolescentes. Agus, estudiante de liceo, hace
// un trabajo sobre la represa y junto a Capi escucha a quienes lo vivieron: su abuela Elsa (de Belén), Don Aníbal (de
// Federación, del lado argentino), el Ing. Héctor (que trabajó en la obra) y Laura (arqueóloga). Después, tres
// decisiones sin respuesta correcta y un cierre que muestra hacia dónde se inclinó cada uno.
// Los personajes son inventados; los hechos están verificados (ver NOTAS-desafios.md): obra desde abril de 1974,
// llenado desde marzo de 1979, lago de 783 km² (CTM Salto Grande), ~70 % de Federación bajo el agua, Nueva Federación
// inaugurada el 25 de marzo de 1979 a ~5 km, Belén y Constitución inundadas en parte, expropiaciones y viviendas nuevas
// (Decreto-Ley 14.781 de 1978), rescate arqueológico de la UNESCO entre 1976 y 1978.
import * as THREE from 'three';
import { Batch } from './world.js';
import { makePerson } from './actors.js';
import { sign } from './sectors.js';

const $ = id => document.getElementById(id);
const L = (who, text) => ({ who, text });
export const MIRADOR = [-85, -139];
const RUINAS = [-106, -136];
const NPCS = {
  agus: { pos: [-80.5, -134.5, -2.2], o: { skin: 0xd9a17a, shirt: 0x1d4f8a, pants: 0x2e2a28, hair: 0x2a1c12, extra: 'tablet' } },
  abuela: { pos: [-83.9, -141.8, -1.4], o: { fem: true, peinado: 'rodete', anteojos: 0x7a6a5a, skin: 0xe8c2a0, shirt: 0x8a5a8a, pants: 0x4a3a4a, hair: 0xe8e4dc, extra: 'baston' } },
  anibal: { pos: [-87.3, -128.5, -1.6], o: { skin: 0xc58b62, shirt: 0x74acdf, pants: 0x3a3a44, hair: 0xbdbdbd, hat: 'boina', hatColor: 0x2a2a2a, extra: 'mate' } },
  hector: { pos: [-80.5, -113, 2.6], o: { anteojos: true, skin: 0xe0ac86, shirt: 0xf2efe8, jacket: 0x0b4f7a, pants: 0x2e3a4a, hair: 0xd8d8d8, hat: 'casco', hatColor: 0xffffff } }
};

// Lo que cuenta cada uno (y lo que se le puede preguntar)
const TALK = {
  abuela: { lines: ['¿Vos sos el amigo de Agus? Yo soy Elsa. Nací en Belén, un pueblito a orillas del río Uruguay, al norte de acá.', 'Teníamos la plaza, la escuela, el almacén… y el río ahí nomás, donde los gurises aprendíamos a nadar.', 'En 1978 vinieron a tasar las casas. El Estado expropió las que iba a tapar el agua y construyó viviendas nuevas, más arriba. Lo mismo pasó en Constitución, acá cerca.', 'En abril de 1979 empezó a subir el agua. La casa nueva tenía baño adentro, era más moderna… Pero el patio con el limonero de mi madre, eso no se tasa.'],
    q: [['¿Estuvo bien hacer la represa?', 'Mirá, la luz hacía falta, eso nadie lo discute. Lo que yo pido es que a la gente la escuchen antes, no después.'], ['¿Qué fue lo más difícil?', 'Ver a los vecinos repartidos. Antes nos conocíamos todos; después cada uno quedó por su lado, y algunos se fueron lejos.'], ['¿Usted es de verdad?', 'Soy un personaje inventado para este juego. Pero lo que cuento se basa en lo que vivieron muchas familias de Belén, Constitución, Federación y Santa Ana.']] },
  anibal: { lines: ['¡Buenas! Aníbal, de Federación, del otro lado del río. Crucé por el puente de la represa a ver a unos amigos.', 'Lo nuestro fue grande: el lago tapó casi el 70 % de la vieja ciudad. Antes de irnos, el pueblo se despidió con un asado popular.', 'La Nueva Federación se inauguró el 25 de marzo de 1979, a unos 5 kilómetros. Al principio era una ciudad sin árboles, con calles de barro y casas sin terminar.', 'Cuando hay sequía y el lago baja, aparecen los cimientos de la vieja Federación. Hay gente que va a caminar por donde estaba su casa.'],
    q: [['¿Y cómo está Federación hoy?', 'Se rehízo: hoy tiene termas y mucho turismo, y árboles grandes. Pero el recuerdo queda; hay fotos de la vieja ciudad en todas las casas.'], ['¿Qué son esos cimientos del lago?', 'Esos de ahí son de la maqueta, para que te hagas una idea. Los de verdad están en el fondo del lago y sólo se ven en las bajantes grandes.'], ['¿Usted es de verdad?', 'Soy un personaje inventado, pero lo que cuento está en los diarios y en los estudios sobre el traslado de Federación.']] },
  hector: { lines: ['Héctor, ingeniero, jubilado de Salto Grande. Entré a trabajar en la obra cuando era un gurí.', 'La obra empezó en abril de 1974. En marzo de 1979 se empezó a llenar el lago, que hoy ocupa unos 783 km².', 'Son 14 turbinas y 1.890 MW entre las dos orillas: la mitad para Uruguay y la mitad para Argentina. Por arriba pasa el puente internacional, con ruta y vía de tren.', 'No te voy a mentir: para que hubiera luz en millones de casas, miles de personas tuvieron que dejar la suya. Las dos cosas son verdad.'],
    q: [['¿Hoy se haría igual?', 'No. Desde 1994 Uruguay tiene una ley de evaluación de impacto ambiental: antes de una obra así hay que estudiar el ambiente, consultar a la gente y planificar los traslados. Se aprendió mucho, en parte de obras como esta.'], ['¿Para qué sirve todavía?', 'Sigue siendo una de las centrales más importantes del país. Y como el agua se puede guardar en el lago, ayuda a compensar cuando no hay viento ni sol.'], ['¿Usted es de verdad?', 'Soy un personaje inventado, pero las fechas y los números de la represa son los reales.']] },
  laura: { lines: ['¡Capi! Sí, Agus me contó de su trabajo. Esta orilla la conozco bien.', 'Antes de llenar el lago, entre 1976 y 1978, hubo una misión de rescate arqueológico de la UNESCO: se excavaron todos los sitios que se pudo, a contrarreloj.', 'Se salvó mucho, pero no todo. Hay lugares donde vivió gente hace miles de años que nunca vamos a poder volver a estudiar.', 'El patrimonio no es sólo lo antiguo: las casas, las plazas y los cementerios de Belén, Constitución o Federación también eran historia.'],
    q: [['¿Se podía haber hecho más?', 'Siempre se puede. Pero sin aquel rescate hoy no sabríamos casi nada de quienes vivieron en estas costas.']] }
};

// Las tres decisiones: [texto, subtítulo, puntos {E: energía, C: comunidad, P: patrimonio, A: ambiente}, reacciones]
const DILEMAS = [
  { t: 'Es 1974', q: 'La obra va a inundar pueblos. Si estuvieras en la comisión, ¿qué exigirías antes de llenar el lago?', o: [
    ['Casas nuevas terminadas antes de mudar a nadie', 'Que nadie llegue a una casa sin puerta', { C: 2 }, [['abuela', '¡Eso! Que nadie se mude a una casa a medio hacer.'], ['hector', 'Atrasaba la obra, pero era lo justo.']]],
    ['Que cada pueblo decida cómo y dónde será el nuevo', 'Más lento, pero hecho con la gente', { C: 2, E: -1 }, [['anibal', 'A nosotros nos dieron la ciudad hecha. Si hubiéramos opinado, otra sería la historia.'], ['hector', 'Lleva más tiempo y discusión. Pero la gente lo siente propio.']]],
    ['Rescatar sitios, cementerios y memoria', 'Lo que el agua tapa no vuelve', { P: 2 }, [['laura', 'Un pueblo también es su historia. Sin eso, el traslado es a medias.'], ['agus', 'Mi abuela todavía guarda fotos de todo. Eso también es rescatar.']]],
    ['Cumplir los plazos: el país necesitaba la energía', 'Había petróleo caro y apagones', { E: 2, C: -1 }, [['hector', 'La urgencia era real: el petróleo se había disparado y el país necesitaba energía propia.'], ['abuela', 'Fácil decirlo cuando no es tu casa la que se tapa.']]]] },
  { t: 'Hoy (un caso imaginario)', q: 'Salto necesita más energía. Llegan cuatro propuestas. ¿Cuál apoyás?', o: [
    ['Otra represa en un arroyo', 'Energía firme, pero inunda campo y monte nativo', { E: 2, A: -2, C: -1 }, [['hector', 'Da energía todo el año, eso es cierto. Pero ya sabemos lo que cuesta.'], ['agus', '¿Otra vez gente mudándose? Habría que preguntarles primero.']]],
    ['Un parque solar grande en tierras de naranjales', 'Rápido y barato, pero se pierde trabajo rural', { E: 1, C: -1, A: 1 }, [['agus', 'Mi tío trabaja en la cosecha… ¿y él qué hace?'], ['hector', 'El sol es limpio y barato. Hay que elegir bien dónde ponerlo.']]],
    ['Un parque eólico en las cuchillas, cerca de unas casas', 'Mucha energía; algo de ruido y otro paisaje', { E: 1, C: -1, A: 1 }, [['anibal', 'Si a los vecinos les dejan una parte de lo que se gana, capaz que lo aceptan.'], ['hector', 'Uruguay hizo mucho con el viento. Las distancias a las casas importan.']]],
    ['Primero eficiencia: aislar casas, LED y consumo inteligente', 'La energía más limpia es la que no se usa', { A: 2, E: 1 }, [['abuela', 'Eso lo entiendo: en casa siempre apagamos lo que no se usa.'], ['hector', 'Es lo más barato, aunque solo no alcanza si la demanda sigue creciendo.']]]] },
  { t: 'Bajante', q: 'Una sequía baja el lago y asoman los cimientos de un pueblo. ¿Qué hacemos?', o: [
    ['Un recorrido de la memoria con guías del lugar', 'Carteles, visitas y los vecinos contando', { P: 1, C: 1 }, [['anibal', 'En Federación la gente va sola a caminar por las ruinas. Con guías se entendería mejor.'], ['agus', 'Y que lo cuenten los que vivieron ahí, no un folleto.']]],
    ['Dejarlos tranquilos', 'Son los recuerdos de las familias', { C: 2 }, [['abuela', 'Hay cosas que son de uno. A veces es mejor no revolver.'], ['laura', 'Es una postura respetable. La memoria también se cuida en silencio.']]],
    ['Que los estudien antes de que vuelva el agua', 'Registrar todo lo que se pueda', { P: 2 }, [['laura', '¡Sí! Una bajante es una oportunidad que capaz no se repite en años.'], ['hector', 'Hay que coordinar con la represa: el nivel del lago no se maneja a gusto.']]],
    ['Un museo digital con fotos, testimonios y un modelo 3D', 'Que se pueda visitar desde cualquier lado', { P: 1, C: 1 }, [['agus', '¡Como este juego! Podríamos escanear los cimientos con un dron.'], ['abuela', 'Si ponen las fotos de los vecinos, yo presto las mías.']]]] }
];

// Planta solar Asahi: la primera planta fotovoltaica del país (15 de marzo de 2013), en el predio de la represa,
// donada por Japón: 2.240 paneles y unos 480 kWp. En la maqueta, cuatro filas de paneles con su cartel.
export const ASAHI = [-68, -114.5];
export function buildAsahi(w) {
  const b = w.batch, [ax, az] = ASAHI, y = w.groundAt(ax, az);
  b.boxB(ax, y, az, 10.5, 0.06, 8, 0xb9b09a);
  for (let r = 0; r < 4; r++) { const z = az - 3 + r * 2; for (const ox of [-3.6, 0, 3.6]) b.boxB(ax + ox, y, z + 0.35, 0.1, 0.75, 0.1, 0x8c949c); b.box(ax, y + 0.95, z, 8.6, 0.08, 1.15, 0x1d3f7a, 0, 0, 0); b.box(ax, y + 1.0, z - 0.4, 8.6, 0.04, 0.05, 0xd8dde3, 0, 0, 0); }
  w.addSolid(ax - 4.5, ax + 4.5, az - 3.8, az + 3.6, y + 1.3);
  sign(w, 'PLANTA SOLAR ASAHI · 2013', ax, y, az + 5.2, 0, 5.4, 0.8, { bg: '#c8102e', border: '#ffffff' });
  w.addInter('sg:asahi', ax + 2.8, az + 6.2, { console: false, h: 2.6, r: 2 });
  w.noTrees = (w.noTrees || []).concat([[ax - 7, ax + 7, az - 6, az + 8]]);
}

export class SGrande {
  constructor(game) {
    const g = this.g = game, w = g.world, sc = g.scene; this.heard = new Set(); this.score = { E: 0, C: 0, P: 0, A: 0 }; this.pick = []; this.t = 0;
    // ---- el mirador y los cimientos en el lago ----
    const b = new Batch(), [mx, mz] = MIRADOR, my = w.groundAt(mx, mz);
    b.boxB(mx, my, mz, 7, 0.35, 9, 0x8a6a46);   // deck de madera
    for (let i = -4; i <= 4; i++) b.boxB(mx, my + 0.35, mz + i, 6.8, 0.02, 0.06, 0x6b4f33);
    for (let i = -4; i <= 4; i += 2) b.boxB(mx - 3.4, my + 0.35, mz + i, 0.14, 1.1, 0.14, 0x6b4f33);   // baranda hacia el lago
    b.boxB(mx - 3.4, my + 1.4, mz, 0.12, 0.1, 9, 0x6b4f33); b.boxB(mx - 3.4, my + 0.9, mz, 0.06, 0.06, 9, 0x6b4f33);
    w.addSolid(mx - 3.55, mx - 3.25, mz - 4.5, mz + 4.5, my + 1.5);
    b.boxB(mx + 1, my + 0.35, mz - 4.4, 2.2, 0.45, 0.6, 0x6b4f33); b.boxB(mx + 1, my + 0.8, mz - 4.65, 2.2, 0.5, 0.12, 0x6b4f33);   // banco
    w.addSolid(mx - 0.1, mx + 2.1, mz - 4.75, mz - 4.1, my + 0.85);
    b.boxB(mx + 2.4, my + 0.35, mz + 3.4, 0.16, 1.25, 0.16, 0x4a4f57);   // atril de la placa
    // cimientos de casas, veredas, troncos secos y un poste de luz que asoman del agua
    const [rx, rz] = RUINAS, wy = 5.0;
    const house = (x, z, wd, dp) => { for (const [ox, oz, a, c] of [[0, -dp / 2, wd, 0.35], [0, dp / 2, wd, 0.35], [-wd / 2, 0, 0.35, dp], [wd / 2, 0, 0.35, dp]]) b.boxB(x + ox, wy - 0.9, z + oz, a, 1.12, c, 0x9a958a); b.boxB(x, wy - 0.9, z, wd * 0.5, 0.96, 0.25, 0x8a857a); b.boxB(x, wy - 1.0, z, wd, 0.12, dp, 0x6f6a62); };   // sólo asoma la parte de arriba: el resto queda bajo el agua
    house(rx, rz, 5, 4); house(rx + 1, rz - 7, 4.5, 4); house(rx - 5.5, rz - 3, 4, 5); house(rx + 2, rz + 6.5, 5.5, 4);
    b.boxB(rx + 4.2, wy - 0.7, rz - 2, 1.4, 0.82, 16, 0xb9b2a2);   // la vereda
    for (const [x, z, h] of [[rx - 3, rz + 3, 2.4], [rx + 6, rz + 3, 1.8], [rx - 6, rz - 9, 2.8], [rx + 5.5, rz - 8.5, 2.1]]) { b.cyl(x, 1, z, 0.22, 0.32, wy - 1 + h, 0x5a4a3a, 6); b.box(x + 0.4, wy + h - 0.5, z, 0.9, 0.12, 0.12, 0x5a4a3a, 0, 0, 0.7); }
    b.cyl(rx + 4.9, 1, rz + 1, 0.1, 0.12, wy + 2.2 - 1, 0x6b7076, 6); b.box(rx + 5.3, wy + 1.15, rz + 1, 0.9, 0.08, 0.08, 0x6b7076);   // poste de luz torcido
    sc.add(b.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 })));
    sign(w, 'MIRADOR · LO QUE EL AGUA TAPÓ', mx + 3.4, my, mz + 1.2, Math.PI / 2, 5.6, 0.85, { bg: '#0b4f7a', border: '#9be7ff' });
    w.addInter('sg:placa', mx + 2.4, mz + 2.2, { console: false, h: 2.4, r: 1.8, y: my });
    w.addInter('sg:ruinas', mx - 2.6, mz + 2.4, { console: false, h: 2.6, r: 2.2, y: my });
    // ---- personajes ----
    this.np = {};
    for (const k in NPCS) {
      const N = NPCS[k], [x, z, ry] = N.pos, p = makePerson(Object.assign({ quien: k }, N.o)); p.group.position.set(x, w.groundAt(x, z) + (k === 'abuela' || k === 'agus' ? 0.35 : 0), z); p.group.rotation.y = ry; sc.add(p.group);
      this.np[k] = { p, ry }; w.addCircle(x, z, 0.5); w.addInter('npc:' + k, x + Math.sin(ry) * 1.3, z + Math.cos(ry) * 1.3, { console: false, h: 3.6 });
    }
    this.hud();
  }
  hud() {
    const d = document.createElement('div'); d.id = 'sgFin'; d.className = 'ov hidden';
    d.innerHTML = '<div class="oBox pane sgBox"><div id="sgBody"></div><div class="u2btns"><button class="btn" id="sgClose" type="button">Seguir recorriendo</button></div></div>';
    document.body.appendChild(d); $('sgClose').onclick = () => { this.g.extras.close(); if (this.onClose) { const f = this.onClose; this.onClose = null; f(); } };
  }
  get on() { return this.g.missions.mode === 'sgrande'; }
  reset() { this.heard.clear(); this.score = { E: 0, C: 0, P: 0, A: 0 }; this.pick = []; this.council = false; this.done = false; }
  steps() {
    const left = ['abuela', 'ruinas', 'anibal', 'hector', 'laura'].filter(k => !this.heard.has(k)), T = left.map(k => k === 'ruinas' ? 'sg:ruinas' : 'npc:' + k);
    return [
      { text: 'Escuchar a Doña Elsa, la abuela de Agus (en el mirador)', targets: T, done: this.heard.has('abuela') },
      { text: 'Mirar los cimientos que asoman en el lago', targets: T, done: this.heard.has('ruinas') },
      { text: 'Escuchar a Don Aníbal, que vino de Federación', targets: T, done: this.heard.has('anibal') },
      { text: 'Escuchar al Ing. Héctor, junto a la represa', targets: T, done: this.heard.has('hector') },
      { text: 'Preguntarle a Laura por los sitios arqueológicos (campamento)', targets: T, done: this.heard.has('laura') },
      { text: 'Volver con Agus: tres decisiones difíciles', targets: ['npc:agus'], done: this.done }
    ];
  }
  ready() { return ['abuela', 'ruinas', 'anibal', 'hector', 'laura'].every(k => this.heard.has(k)); }
  describe(id) {
    const on = this.on && this.g.missions.active;
    if (id === 'npc:agus') return { state: on && this.ready() && !this.done ? 'need' : 'ok', label: 'Hablar con Agus' };
    if (id === 'npc:abuela' || id === 'npc:anibal' || id === 'npc:hector') { const k = id.slice(4); return { state: on && !this.heard.has(k) ? 'need' : 'ok', label: 'Hablar con ' + { abuela: 'Doña Elsa', anibal: 'Don Aníbal', hector: 'el Ing. Héctor' }[k] }; }
    if (id === 'npc:laura' && this.on) return { state: on && !this.heard.has('laura') ? 'need' : 'ok', label: 'Hablar con Laura, la arqueóloga' };
    if (id === 'sg:ruinas') return { state: on && !this.heard.has('ruinas') ? 'need' : 'ok', label: 'Mirar los cimientos en el lago' };
    if (id === 'sg:placa') return { state: 'ok', label: 'Leer la placa del mirador' };
    if (id === 'sg:asahi') return { state: 'ok', label: 'Leer el cartel de la planta solar Asahi' };
    return null;
  }
  interact(id) {
    const g = this.g, U = g.ui;
    if (id === 'sg:asahi') { U.dialog([L('placa2', 'PLANTA SOLAR FOTOVOLTAICA ASAHI'), L('placa2', 'La primera planta solar del Uruguay se inauguró el 15 de marzo de 2013, acá, en el predio de la represa de Salto Grande. Tiene 2.240 paneles y unos 480 kWp.'), L('placa2', 'Se construyó con una donación del Gobierno de Japón. “Asahi” quiere decir “sol de la mañana” en japonés.')]); return true; }
    if (id === 'sg:placa') { U.dialog([L('placa2', 'MIRADOR · LO QUE EL AGUA TAPÓ (en la maqueta)'), L('placa2', 'Al llenarse el lago de Salto Grande, desde marzo de 1979, quedaron bajo el agua casi el 70 % de Federación y parte de Santa Ana, en Argentina, y partes de Constitución y Belén, en Uruguay.'), L('placa2', 'Los cimientos de este lago son una recreación. Los de verdad sólo asoman en las bajantes grandes.')]); return true; }
    if (id === 'sg:ruinas') {
      if (!this.heard.has('ruinas')) { this.heard.add('ruinas'); g.cam.inspect = new THREE.Vector3(RUINAS[0], 5.5, RUINAS[1]); g.cam.inspectT = 6; }
      U.dialog([L('capi', 'Ahí abajo hay veredas, paredes y troncos… era una calle.'), L('agus', 'Imaginate: la escuela, el almacén, las casas de los vecinos. Todo debajo del agua desde 1979.'), L('agus', 'En las bajantes grandes los cimientos de verdad vuelven a aparecer, y la gente va a caminar por donde vivía.')]);
      return true;
    }
    if (id === 'npc:agus') {
      if (this.on && g.missions.active && this.ready() && !this.done) { this.startCouncil(); return true; }
      if (this.on && !this.done) { const left = ['abuela', 'anibal', 'hector', 'laura'].filter(k => !this.heard.has(k)).map(k => ({ abuela: 'mi abuela Elsa', anibal: 'Don Aníbal', hector: 'el Ing. Héctor', laura: 'Laura, en el campamento' })[k]); U.dialog([L('agus', left.length ? `Todavía nos falta escuchar a ${left.join(', ')}. ¡Y mirar los cimientos del lago!` : 'Falta mirar los cimientos del lago, acá abajo del mirador.')]); return true; }
      U.dialog([L('agus', this.done ? '¡Gracias, Capi! Con todo lo que escuchamos me va a salir un trabajo bárbaro. Y no me olvido de lo que decidiste.' : 'Si querés conocer la historia de Salto Grande, elegí “Desafíos para grandes” en la pantalla de inicio.')]); return true;
    }
    const k = id.startsWith('npc:') ? id.slice(4) : null;
    if (!k || !TALK[k] || (k === 'laura' && !this.on)) return false;
    const T = TALK[k], first = !this.heard.has(k);
    const menu = () => {
      const opts = T.q.map(q => [q[0], '']).concat([['Nada más, ¡gracias!', '']]);
      g.extras.choose({ abuela: 'Doña Elsa', anibal: 'Don Aníbal', hector: 'Ing. Héctor', laura: 'Laura' }[k], 'Preguntale lo que quieras.', opts, i => { if (i < T.q.length) U.dialog([L(k, T.q[i][1])], menu); });
    };
    if (first && this.on) { this.heard.add(k); U.dialog(T.lines.map(t => L(k, t)), menu); } else if (first) { U.dialog(T.lines.slice(0, 2).map(t => L(k, t)), menu); } else menu();
    return true;
  }
  // ---- las tres decisiones ----
  startCouncil() {
    const g = this.g, U = g.ui; this.council = true; this.pick = []; this.score = { E: 0, C: 0, P: 0, A: 0 };
    U.dialog([L('agus', 'Ya escuchamos a todos. Ahora viene lo difícil: tres decisiones. No hay respuestas correctas; cada una tiene algo que se gana y algo que se pierde.'), L('agus', 'Elegí lo que vos harías. Después vemos hacia dónde te inclinaste.')], () => this.dilema(0));
  }
  dilema(i) {
    const g = this.g, U = g.ui, D = DILEMAS[i];
    if (!D) { this.done = true; return; }
    g.extras.choose(`${D.t} · decisión ${i + 1} de 3`, D.q, D.o.map(o => [o[0], o[1]]), k => {
      const o = D.o[k]; this.pick.push(k); for (const a in o[2]) this.score[a] += o[2][a];
      U.dialog(o[3].map(([who, t]) => L(who, t)), () => this.dilema(i + 1));
    });
  }
  // cierre: hacia dónde se inclinó cada uno, con los cuatro valores
  finale(done) {
    const g = this.g, S = this.score, keys = [['E', 'Energía', 'que el país tenga la electricidad que necesita', '#ffc93c'], ['C', 'Comunidad', 'que la gente decida y no pierda lo suyo', '#ff8fb1'], ['P', 'Patrimonio', 'que la historia no quede bajo el agua', '#c9a24a'], ['A', 'Ambiente', 'cuidar el campo, el monte y el clima', '#57e389']];
    const max = Math.max(...keys.map(k => S[k[0]])), top = keys.filter(k => S[k[0]] === max).map(k => k[1].toLowerCase());
    const txt = {
      energía: 'Pensaste primero en que al país no le falte energía. Es una mirada de ingeniería: sin electricidad no hay hospitales ni escuelas. El riesgo es olvidarse de quién paga el costo.',
      comunidad: 'Pusiste a la gente adelante: que decida, que no pierda lo suyo. Es como piensan hoy las buenas prácticas en grandes obras. El riesgo es que todo se vuelva tan lento que no se haga nada.',
      patrimonio: 'Te importó que la historia no se pierda: lugares, objetos y recuerdos. Sin memoria un pueblo no sabe quién es. El riesgo es que el pasado no deje pensar el futuro.',
      ambiente: 'Elegiste cuidar el campo, el monte y el clima, y gastar menos antes de construir más. El riesgo es quedarse corto si la demanda crece.'
    }[top[0]];
    $('sgBody').innerHTML = `<h2 class="sgT">Lo que el agua tapó · tu mirada</h2>
      <div class="sgBars">${keys.map(k => `<div><b>${k[1]}</b><i><em style="width:${Math.max(4, (S[k[0]] + 3) / 9 * 100).toFixed(0)}%;background:${k[3]}"></em></i><span>${k[2]}</span></div>`).join('')}</div>
      <p class="u2lead">${top.length > 1 ? `Repartiste tu mirada entre ${top.join(' y ')}. ` : ''}${txt}</p>
      <div class="sgVoices"><p><b>Elsa:</b> «Que escuchen antes, no después.»</p><p><b>Héctor:</b> «Las dos cosas son verdad: la luz y lo que se perdió.»</p><p><b>Agus:</b> «Toda obra grande tiene ganadores y perdedores. Lo importante es quién decide y cómo.»</p></div>
      <p class="u2note">Hechos reales: la obra empezó en abril de 1974 y el lago se empezó a llenar en marzo de 1979. Quedaron bajo el agua casi el 70 % de Federación y parte de Santa Ana (Argentina), y partes de Constitución y Belén (Uruguay). Nueva Federación se inauguró el 25 de marzo de 1979. Elsa, Aníbal, Héctor y Agus son personajes inventados, basados en testimonios y estudios sobre los traslados.</p>`;
    g.extras.open = 'sgFin'; $('sgFin').classList.remove('hidden'); g.audio.fanfare && g.audio.fanfare(); this.onClose = done;
  }
  update(dt, st) {
    const t = this.t += dt, cp = st.capi, w = this.g.world;
    for (const k in this.np) {
      const { p, ry } = this.np[k], m = p.group.position, d = Math.hypot(cp.x - m.x, cp.z - m.z);
      let dh = (d < 9 ? Math.atan2(cp.x - m.x, cp.z - m.z) : ry) - p.group.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); p.group.rotation.y += dh * Math.min(1, dt * 4);
      p.armR.rotation.x = st.talking === k ? -1.2 + Math.sin(t * 7) * 0.35 : -0.25 + Math.sin(t * 1.1 + k.length) * 0.08;
      w.dynCircles.push({ x: m.x, z: m.z, r: 0.6 });
    }
  }
}
