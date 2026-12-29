// Extras: chispas de saber coleccionables, vestuario de Capi, viaje rápido en ómnibus y diploma final.
import { T, nb } from './tactil.js';
import { ACCS, FIESTAS } from './fiestas.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { POS, RES } from './terrain.js';
import { smooth } from './util.js';
import { drawFace, NAMES } from './ui.js';
import { vestuario, caraVestuario } from './retratos.js';
import qrcode from 'qrcode-generator';
import { drawSeal } from './escuela.js';

const SITE = 'https://homerotexeira04-ship-it.github.io/capi-matriz-verde/';

const $ = id => document.getElementById(id);
const N = ' ';

export const OUTFITS = [
  { name: 'Clásico', kit: 'clasico', need: 0, helmet: 0xffc420, vest: 0x4fc3f7, band: 0xf1ff6b, desc: 'Casco, chaleco reflectivo y walkie-talkie' },
  { name: 'Eólico', kit: 'eolico', need: 2, school: 'viento', helmet: 0xf4f4f4, vest: 0x7fd8c2, band: 0xffffff, desc: 'Arnés de altura, antiparras y un molinito en el casco' },
  { name: 'Hidro', kit: 'hidro', need: 4, school: 'rio', helmet: 0x4fc3f7, vest: 0x2a5fb0, band: 0xbfe9fb, desc: 'Chaleco salvavidas, silbato y botas de goma' },
  { name: 'Solar', kit: 'solar', need: 6, school: 'sol', helmet: 0xff8a2a, vest: 0xffd23f, band: 0xfff3b0, desc: 'Lentes de sol, cubrenuca y panelito en el casco' },
  { name: 'Biomasa', kit: 'biomasa', need: 8, school: 'urbano', helmet: 0x57b85a, vest: 0x9a6a3f, band: 0xd9f29b, desc: 'Casco forestal con orejeras, guantes y leña' },
  { name: 'Guardián', kit: 'guardian', need: 10, school: 'pico', helmet: 0xe6007e, vest: 0x6a2c91, band: 0x2ed3c6, desc: 'Capa, hombreras y visera que brilla' },
  { name: 'Gaucho', kit: 'gaucho', need: 0, favor: 'mateo', helmet: 0x6b4a2f, vest: 0xa5522d, band: 0xe9dcc0, desc: 'Boina, poncho a rayas con flecos y rastra' },
  { name: 'Chofer', kit: 'chofer', need: 0, favor: 'lucia', helmet: 0x1f2f4f, vest: 0x4aa3d8, band: 0xffffff, desc: 'Gorra de chofer, camisa, corbata y charreteras' },
  { name: 'Control', kit: 'control', need: 0, favor: 'valeria', helmet: 0xf4f4f4, vest: 0x23395d, band: 0x9b7fd0, desc: 'Auriculares con micrófono, lentes y credencial' },
  { name: 'Viajero', kit: 'viajero', need: 0, favor: 'graciela', helmet: 0xffffff, vest: 0x75aadb, band: 0xffffff, desc: 'Piluso con el Sol de Mayo, cámara de fotos y escudos de los dos países' },
  { name: 'Arqueólogo', kit: 'arqueologo', need: 0, arq: true, helmet: 0xc9b07a, vest: 0xb59a6a, band: 0xf2e6c9, desc: 'Sombrero de ala ancha, chaleco de campo, pincel y libreta' },
  { name: 'Explorador', kit: 'selva', need: 0, sec: true, helmet: 0xe8d9a8, vest: 0x6b8f4e, band: 0xd62828, desc: 'Sombrero de paja, pañuelo rojo y morral para andar por el monte' },
  { name: 'Liniero', kit: 'liniero', need: 0, liniero: true, helmet: 0xf4f4f4, vest: 0xff7a1a, band: 0xffffff, desc: 'Casco con linterna, arnés, guantes aislantes y cinturón de herramientas' },
  // Trajes especiales: solo aparecen si el personal del museo los habilita desde el modo SuperCapi
  { name: 'Cowboy', kit: 'cowboy', need: 0, special: true, helmet: 0x8a5a2b, vest: 0x7a4a24, band: 0xc1272d, desc: 'Sombrero de ala ancha, pañuelo, chaleco con estrella, lazo, cartuchera y botas con espuelas',
    fact: 'En el campo, mucho antes de que llegara la electricidad, los molinos de viento ya movían bombas para sacar agua de los pozos para el ganado.' },
  { name: 'Capitán Voltio', kit: 'voltio', need: 0, special: true, helmet: 0x18a3a0, vest: 0x18a3a0, band: 0xffc420, desc: 'Súper héroe de la energía: capa, antiparras, insignia del rayo, muñequeras y botas',
    fact: 'El voltio mide la tensión eléctrica. En los enchufes de Uruguay hay 230 voltios, y las líneas de alta tensión de Salto Grande llevan 500.000.' },
  { name: 'Capi Hidrógeno', kit: 'hidrogeno', need: 0, special: true, helmet: 0xf4f4f4, vest: 0xf4f4f4, band: 0x57e389, desc: 'Traje de piloto con mochila a hidrógeno verde: en el aire, saltá otra vez para volar',
    fact: 'El hidrógeno verde se hace separando el agua con electricidad renovable. Cuando se usa como combustible, lo que sale es vapor de agua.' },
  { name: 'Forzudo', kit: 'forzudo', need: 0, special: true, helmet: 0xd62828, vest: 0xd62828, band: 0xffffff, desc: 'Forzudo de circo: brazos enormes, malla a rayas, bigote y pesa',
    fact: 'Una persona pedaleando fuerte da unos 100 vatios. Muchos aerogeneradores de Uruguay son de unos 2 megavatios: con buen viento, cada uno da tanto como 20.000 personas pedaleando juntas.' }
];
export const SPECIAL = OUTFITS.map((o, i) => o.special ? i : -1).filter(i => i >= 0);

// [x, z, altura extra, pista del lugar, dato]
const SPARKS = [
  [-30.4, 41, 0, 'un farol de la Plaza Artigas', 'La red eléctrica del Uruguay trabaja a 50 Hz: la corriente va y viene 50 veces por segundo, y todas las centrales tienen que ir al mismo compás.'],
  [-104.6, 73.3, 0, 'la punta del puerto deportivo', 'El carpincho es el roedor más grande del mundo y un gran nadador. Por eso Capi cruza ríos y embalses sin problema.'],
  [-102, -93, 0, 'el techo de la sala de máquinas uruguaya', 'Salto Grande, sobre el río Uruguay, es una represa binacional: la comparten Uruguay y Argentina, y tiene 14 turbinas.'],
  [-128, -126, 0.4, 'el medio del lago de Salto Grande', 'Sobre el río Negro hay tres represas en cadena: Rincón del Bonete, Baygorria y Palmar. El agua que turbina una la vuelve a aprovechar la siguiente.'],
  [86.5, -15.5, 0, 'la cima de una cuchilla', 'La potencia del viento crece con el cubo de su velocidad: si sopla el doble de rápido, trae ocho veces más energía. Por eso los parques eólicos se instalan donde el viento es fuerte y parejo.'],
  [39.3, 30.4, 0, 'la sombra del ombú de Don Mateo', 'El tero es un símbolo del Uruguay: defiende su nido a los gritos, y hasta la selección de rugby se llama Los Teros.'],
  [13.5, -68, 0, 'el pasillo entre las matrices solares', 'Un panel con seguidor gira durante el día para mirar siempre al sol. Así produce más energía que uno fijo.'],
  [37, -79.4, 0, 'el fondo del banco de baterías', 'LFP quiere decir litio-ferrofosfato: un tipo de batería de litio muy segura, que aguanta miles de cargas y descargas. Por eso se usa para guardar energía de la red.'],
  [93.15, 40.75, 0, 'el monte de eucaliptos', 'En Uruguay la biomasa para generar electricidad sale de residuos forestales, del licor negro de las plantas de celulosa y de la cáscara de arroz, entre otros.'],
  [-46, -27, 0, 'lo más alto del puente', 'El ceibo, de flores rojas, es la flor nacional del Uruguay. Crece a orillas de ríos y arroyos, como los que se ven desde este puente.'],
  // Ciudad ampliada
  [-20, 55.4, 0, 'la vereda de la terminal de bóvedas', 'Eladio Dieste fue un ingeniero uruguayo que inventó la cerámica armada: bóvedas finísimas de ladrillo. En Salto hizo la Terminal de Ómnibus de 1974, con bóvedas de ladrillo de 14 metros de luz, y la de la empresa Turlit, de 1980.'],
  [-68, 39.6, 0, 'las escalinatas del Teatro Larrañaga', 'El Teatro Larrañaga de Salto se inauguró el 6 de octubre de 1882 y lleva el nombre de Dámaso Antonio Larrañaga. Hoy es Monumento Histórico Nacional.'],
  [-116.2, 47.5, 0, 'la punta del muelle de pasajeros', 'Entre Salto y Concordia, en Argentina, cruza una lancha de pasajeros: el viaje por el río Uruguay dura unos 15 o 20 minutos. El servicio volvió en 2025, después de varios años, y con alguna pausa sigue en 2026.'],
  [24.5, -2.1, 0, 'la calle del Barrio Jardín', 'Desde 2010 una casa uruguaya puede poner paneles solares, conectarse a la red de UTE y venderle la energía que le sobra. Se llama microgeneración.'],
  [-46.8, 9.4, 0, 'el patio de la escuela', 'En 2007 Uruguay empezó el Plan Ceibal: una computadora portátil para cada niño y cada maestro de las escuelas públicas del país.'],
  [-68, -3.1, 0, 'la puerta de emergencias del hospital', 'Un hospital no se puede quedar sin luz: tiene generadores y baterías que arrancan solos si se corta la red. Por eso la ciudad pide energía aun de madrugada.'],
  [-36, 6, 0, 'el pasillo del mercado', 'Las frutas y verduras de la zona viajan pocos kilómetros hasta el mercado. Menos viaje es menos combustible gastado en camiones.'],
  [-150, -100.2, 0, 'el puente sobre la represa', 'El puente sobre la represa de Salto Grande une Salto con Concordia desde 1982. Por arriba pasan autos y camiones, y tiene también vía de tren.'],
  [-6, -8.4, 0, 'el borde de la cancha del barrio', 'Un motor eléctrico convierte en movimiento casi toda la energía que recibe; un motor a nafta pierde la mayor parte en calor. Por eso los autos eléctricos gastan mucha menos energía.'],
  // Energimundo
  [-12.6, -93.6, 0, 'la plaza del Cronomundo', 'El Cronomundo de Energimundo es un reloj de sol: la sombra marca la hora solar en números romanos, de 5 en 5 minutos, y sobre otra escala marca también la fecha.'],
  [-30.6, -89.5, 0, 'la vuelta del domo', 'Un domo geodésico es una cúpula armada con triángulos: reparte el peso por toda la estructura y cubre mucho espacio con poco material. El de Energimundo funciona como cine.'],
  [-53.4, -86.5, 0, 'el escenario a pedal', 'En el escenario a pedal de Energimundo el público pedalea bicicletas generadoras: con las piernas se produce la electricidad del espectáculo.'],
  [-19, -71.6, 0, 'el sendero de las estaciones', 'El sendero de Energimundo muestra seis energías renovables: solar, eólica, hidráulica, biomasa, mareomotriz y geotérmica. En Uruguay las dos últimas no se usan para generar electricidad.'],
  // Geografía nueva: plaza, lago y naranjales
  [-40.2, 47.2, 0, 'el monumento de la Plaza Artigas', 'El monumento a Artigas de la plaza que lleva su nombre, en Salto, es obra del escultor Edmundo Prati y se inauguró el 29 de setiembre de 1940.'],
  [-85, -118, 0, 'la orilla del lago de Salto Grande', 'Al cerrar la represa se formó el lago de Salto Grande: ocupa 783 km² y se estira unos 140 km río arriba.'],
  [33.5, 125, 0, 'los cajones del packing de citrus', 'En el litoral norte (Salto, Paysandú y Artigas) está cerca del 90 % de las plantaciones de cítricos del país, y lo que más se exporta son mandarinas sin semilla.'],
  // El norte: el lago, el Arapey y Belén
  [-85, -179.6, 0, 'la punta del muelle del Parque del Lago', 'Un motor eléctrico en el agua no larga humo ni pierde aceite, y casi no hace ruido. Por eso hay lagos en el mundo donde solo se puede navegar a vela, a remo o con motor eléctrico.'],
  [-139, -346, 0, 'la isla del medio del lago', 'El lago funciona como una batería gigante: cuando sobra viento o sol se deja de turbinar y el agua queda guardada. Cuando faltan, se abre el paso y vuelve a generar en minutos.'],
  [-69, -246.5, 0, 'el parque de Villa Constitución', 'Constitución fue reconocida como pueblo el 11 de julio de 1852. Con el embalse de Salto Grande, una parte quedó bajo el agua y se levantaron casas nuevas más arriba.'],
  [62, -287.6, 0, 'el mirador de aves del Arapey', 'El monte de galería crece pegado al río: sus raíces sujetan la barranca y su sombra mantiene fresca el agua. Cuidarlo también es cuidar el agua que mueve las turbinas.'],
  [146, -255.6, 0, 'las Termas del Arapey', 'El calor de adentro de la Tierra se llama energía geotérmica. En Arapey sale agua a unos 39 °C: alcanza para bañarse, pero para hacer electricidad se necesita mucho más caliente.'],
  [-82.2, -388, 0, 'la costanera de Belén', 'Belén se fundó el 14 de marzo de 1801 y es una de las localidades más antiguas del norte del país. Está a unos 90 kilómetros de la ciudad de Salto.']
];

export class Extras {
  constructor(game) {
    this.g = game; this.got = new Set(); this.outfit = 0; this.acc = new Set(); this.accOn = null; this.abierta = null; this.t = 0; this.factT = 0; this.fading = false;
    const w = game.world, mat = new THREE.MeshBasicMaterial({ color: 0xffe066, fog: false });
    // estrella de cuatro puntas en una sola malla (una llamada de dibujo por chispa)
    const geo = mergeGeometries([new THREE.OctahedronGeometry(0.42, 0).scale(0.55, 1.5, 0.55), new THREE.OctahedronGeometry(0.42, 0).scale(1.5, 0.55, 0.55)]);
    this.sparks = SPARKS.map(([x, z, dy, place, text], i) => {
      const g = new THREE.Group(); g.add(new THREE.Mesh(geo, mat));
      // Silueta que se ve a través de árboles y techos cuando Capi anda cerca
      const ghost = new THREE.MeshBasicMaterial({ color: 0xfff3a8, fog: false, transparent: true, opacity: 0, depthTest: false, depthWrite: false });
      const gm = new THREE.Mesh(geo, ghost); gm.renderOrder = 30; gm.visible = false; g.add(gm);
      const y = Math.max(w.groundAt(x, z), w.waterAt(x, z)) + 1.5 + dy; g.position.set(x, y, z); game.scene.add(g);
      return { i, x, y, z, place, text, group: g, ghost, gm };
    });
    // Interfaz
    $('bWard').onclick = () => this.toggleWardrobe(); $('ride').onclick = () => this.ride();
    $('wClose').onclick = () => this.close(); $('tvClose').onclick = () => this.close();
    $('fact').addEventListener('click', () => { this.factT = 0.01; });
    $('dpName').addEventListener('keydown', e => { if (e.key === 'Enter') $('dGo').click(); });
    this.refresh();
  }
  data() { return { sparks: [...this.got], outfit: this.outfit, favors: this.g.social ? this.g.social.saved() : [], acc: [...this.acc], accOn: this.accOn, aura: !!this.aura }; }
  reset() { if (this.g.social) this.g.social.reset(); this.got.clear(); this.setOutfit(0); this.acc.clear(); this.setAcc(null); this.refresh(); }
  restore(s) { this.got = new Set((s && Array.isArray(s.sparks) ? s.sparks : []).filter(i => i >= 0 && i < SPARKS.length)); if (this.g.social) this.g.social.restore(s); const O = s && OUTFITS[s.outfit], o = O && this.unlocked(O) ? s.outfit : 0; this.setOutfit(o); this.acc = new Set((s && Array.isArray(s.acc) ? s.acc : []).filter(k => ACCS[k])); this.setAcc(s && s.accOn); this.setAura(s && s.aura); this.refresh(); }
  refresh() { this.sparks.forEach(s => { s.group.visible = !this.got.has(s.i); }); $('sparkCount').textContent = `Chispas de saber: ${this.got.size}/${SPARKS.length}`; $('mochN').textContent = `${this.got.size}/${SPARKS.length}`; }
  unlocked(o) { if (o.special) return !!(window.__capiSettings && window.__capiSettings.especiales); if (o.liniero) return !!(this.g.preguntas && this.g.preguntas.liniero()); if (o.arq) return !!(this.g.arqueo && this.g.arqueo.everAll()); if (o.sec) return !!(this.g.secretos && this.g.secretos.all()); return o.favor ? !!(this.g.social && this.g.social.done[o.favor]) : this.got.size >= o.need || !!(o.school && this.g.escuela && this.g.escuela.has(o.school)); }
  setOutfit(i) { this.outfit = i; this.g.capi.setOutfit(OUTFITS[i]); }
  setAcc(k) { this.accOn = k && this.acc.has(k) ? k : null; this.g.capi.setAccessory(this.accOn); }
  giveAcc(k) { this.acc.add(k); this.setAcc(k); }
  // aura eléctrica: efecto especial que se suma a cualquier atuendo (solo con los trajes especiales habilitados)
  setAura(on) { this.aura = !!on && this.unlocked({ special: true }); this.g.capi.setAura && this.g.capi.setAura(this.aura); }
  // si el personal deshabilita los trajes especiales, Capi vuelve al atuendo clásico
  checkSpecial() { if (OUTFITS[this.outfit] && OUTFITS[this.outfit].special && !this.unlocked(OUTFITS[this.outfit])) this.setOutfit(0); if (this.aura && !this.unlocked({ special: true })) this.setAura(false); if (this.open === 'wardrobe') this.drawWardrobe(); }
  colors(i = this.outfit) { const o = OUTFITS[i], h = c => '#' + c.toString(16).padStart(6, '0'); return { helmet: h(o.helmet), vest: h(o.vest), band: h(o.band), kit: o.kit }; }
  // Esc en una pregunta: vale como la última opción, si esa opción es irse sin elegir
  // una sola ventana a la vez: al abrir cualquiera se cierran la ayuda y el tablero
  get open() { return this.abierta; }
  // el segundo toque de un doble toque no puede elegir algo en la ventana que recién aparece, sin que nadie la haya leído
  respiro(ms = 350) { this.hasta = Math.max(this.hasta || 0, performance.now() + ms); }
  set open(v) { if (v !== this.abierta) this.respiro(); this.abierta = v; const g = this.g; if (v && g.help) g.toggleHelp(false); if (v && g.panel) g.togglePanel(false); }
  close() { if (this.open === 'turno') this.g.turnos.sig = null; if (this.open === 'choice' && this.pick && this.pick.salir) { this.pick.go(this.pick.n - 1); return; } if (this.open === 'diploma' || this.open === 'choice') return; if (this.open) $(this.open).classList.add('hidden'); this.open = null; }

  // ---- Chispas de saber ----
  fact(title, text, t = 11) { $('factT').textContent = title; $('factX').textContent = nb(T(text)); $('fact').classList.add('on'); this.factT = t; this.g.ui.placeFloats(); }
  collect(s) {
    const g = this.g; this.got.add(s.i); s.group.visible = false; g.stats.inc(g.stats.d, 'sparks'); const n = this.got.size;
    g.fx.sparks(s.x, s.y, s.z, 34, 0xffe066); g.audio.ok(); [84, 88, 91, 96].forEach((m, k) => g.audio.tone(440 * Math.pow(2, (m - 69) / 12), 0.14, 'triangle', 0.08, 0.08 + k * 0.07));
    const un = OUTFITS.find(o => o.need === n && o.need > 0);
    this.fact(`Chispa de saber ${n} de ${SPARKS.length}`, s.text + (un ? `  ·  ¡Nuevo atuendo para Capi: ${un.name}! Abrí el vestuario con la tecla V.` : ''), un ? 14 : 11);
    if (n === SPARKS.length) g.ui.toast('¡TODAS LAS CHISPAS!', `Encontraste los ${SPARKS.length} datos escondidos`, 4);
    this.refresh(); g.missions.save();
  }
  hint() { const left = this.sparks.filter(s => !this.got.has(s.i)); return left.length ? 'Pista: buscá una chispa en ' + left[0].place + '.' : 'Ya encontraste todas las chispas.'; }

  // ---- Vestuario ----
  toggleWardrobe() {
    if (this.open === 'wardrobe') return this.close();
    if (this.g.locked) return;
    this.open = 'wardrobe'; $('wardrobe').classList.remove('hidden'); this.g.audio.click(); this.drawWardrobe();
  }
  drawWardrobe() {
    const box = $('wList'), h = c => '#' + c.toString(16).padStart(6, '0'); box.textContent = '';
    const esp = this.unlocked({ special: true }), caras = this.caras || (this.caras = vestuario(OUTFITS));   // una foto de Capi con cada atuendo
    OUTFITS.forEach((o, i) => {
      if (o.special && !esp) return;
      if (o.special && i === SPECIAL[0]) { const hd = document.createElement('div'); hd.className = 'wHead'; hd.textContent = 'Trajes especiales (modo SuperCapi)'; box.appendChild(hd); }
      const ok = this.unlocked(o), b = document.createElement('button'); b.type = 'button'; b.className = 'wItem' + (i === this.outfit ? ' on' : ''); b.disabled = !ok;
      b.innerHTML = `<canvas class="wFace" width="24" height="24" aria-hidden="true"></canvas><b>${o.name}</b><small>${o.desc}</small><em>${ok ? (i === this.outfit ? 'puesto' : 'disponible') : o.liniero ? 'respondiendo bien 3 preguntas' : o.arq ? 'en la Expedición arqueológica' : o.sec ? 'con los 7 secretos de Salto' : o.favor ? 'por un favor' : `con ${o.need} chispas` + (o.school ? ' o su medalla' : '')}</em>`;
      { const x = b.querySelector('canvas').getContext('2d'); if (caras) caraVestuario(x, caras[i]); else drawFace(x, 'capi', 1, false, this.colors(i)); }
      b.onclick = () => { this.setOutfit(i); this.g.audio.ok(); this.g.missions.save(); this.drawWardrobe(); if (o.fact) this.fact(o.name, o.fact, 12); };
      box.appendChild(b);
      if (o.special && i === SPECIAL[SPECIAL.length - 1]) {   // efecto especial que se suma a cualquier atuendo
        const a = document.createElement('button'); a.type = 'button'; a.className = 'wItem' + (this.aura ? ' on' : '');
        a.innerHTML = `<span class="sw"><i style="background:#2ed3c6"></i></span><b>Aura eléctrica</b><small>Chispas turquesas y amarillas alrededor de Capi, con cualquier atuendo</small><em>${this.aura ? 'puesta · tocá para sacarla' : 'disponible'}</em>`;
        a.onclick = () => { this.setAura(!this.aura); this.g.audio.ok(); this.g.missions.save(); this.drawWardrobe(); };
        box.appendChild(a);
      }
    });
    const head = document.createElement('div'); head.className = 'wHead'; head.textContent = 'Accesorios de fiesta'; box.appendChild(head);
    for (const k in ACCS) {
      const A = ACCS[k], ok = this.acc.has(k), on = this.accOn === k, b = document.createElement('button'); b.type = 'button'; b.className = 'wItem' + (on ? ' on' : ''); b.disabled = !ok;
      b.innerHTML = `<span class="sw"><i style="background:${h(A.color)}"></i></span><b>${A.name}</b><em>${ok ? (on ? 'puesto · tocá para sacarlo' : 'disponible') : 'en ' + FIESTAS[A.fest]}</em>`;
      b.onclick = () => { this.setAcc(on ? null : k); this.g.audio.ok(); this.g.missions.save(); this.drawWardrobe(); };
      box.appendChild(b);
    }
    $('hChis').textContent = SPARKS.length; $('wHint').textContent = `Tenés ${this.got.size} de ${SPARKS.length} chispas. ` + this.hint();
  }

  // ---- Viaje rápido en ómnibus eléctrico ----
  openTravel(from) {
    if (this.g.locked) return;
    this.open = 'travel'; this.from = from; $('travel').classList.remove('hidden'); this.g.audio.click();
    const box = $('tvList'); box.textContent = '';
    POS.stops.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ghost'; b.disabled = i === from; b.innerHTML = `<kbd>${(i + 1) % 10}</kbd> ${s[2]}` + (i === from ? ' · estás acá' : ''); b.onclick = () => this.travel(i); box.appendChild(b); });
  }
  // ---- Camioneta eléctrica: viaje rápido hasta el objetivo de la misión cuando queda lejos ----
  rideUpdate(dt, play) {
    if ((this.rideT = (this.rideT || 0) - dt) > 0) return; this.rideT = 0.35;
    const g = this.g, M = g.missions, el = $('ride'); if (!el) return; let best = null;
    if (play && M.active && !M.free && !g.locked && !this.fading && !this.open && !g.mg.active && !g.ui.dlg && !g.cine && !(g.tut && g.tut.on)) {
      const c = g.capi.pos; for (const it of g.world.interList) if (it.target) { const d = Math.hypot(it.x - c.x, it.z - c.z); if (!best || d < best.d) best = { it, d }; }
    }
    // historia corta y larga: si lo que sigue queda lejos, la camioneta sale sola (una vez por objetivo), para que nadie se pierda en el mapa
    if (this.autoViaje(best, play)) return;
    const show = !!best && best.d > 115 && !g.capi.bote && !/^reg:/.test(best.it.id); if (show === el.classList.contains('hidden')) el.classList.toggle('hidden', !show); this.rideTo = show ? best.it : null;
  }
  autoViaje(best, play) {
    const g = this.g, M = g.missions; if (!play || !M.active || M.free || M.school || (M.mode !== 'corta' && M.mode !== 'larga') || g.locked || this.fading || this.open || g.mg.active || g.ui.dlg || g.cine || (g.tut && g.tut.on) || g.capi.bote || g.capi.swimming) { this.avT = 0; return false; }
    let b = best; if (!b && M.key === 'pico' && M.m5 && M.m5.started) { const c = g.capi.pos; for (const it of g.world.interList) if (it.state === 'need' && /^(wind|turb|gate|bio|solar):/.test(it.id)) { const d = Math.hypot(it.x - c.x, it.z - c.z); if (!b || d < b.d) b = { it, d }; } }   // en la hora pico, hacia la falla
    if (!b || b.d < 46 || (M.key === 'viento' && !M.flags.mateo) || (M.key === 'pico' && M.ceremony)) { this.avT = 0; return false; }
    const k = [M.mode, M.phase, M.step, b.it.id, M.m5 ? Math.round(M.m5.t / 20) : ''].join(); if (this.avK === k) return false; if ((this.avT = (this.avT || 0) + 0.35) < 1.3) return false; this.avK = k; this.avT = 0; this.rideTo = b.it; this.ride(); return true;
  }
  rideSpot(it) {   // un lugar firme a pocos metros del objetivo, a su misma altura (sirve para el coronamiento y los techos)
    const w = this.g.world, n = this.g.capi.nav;
    for (const r of [2.4, 3.2, 4.5, 6, 8, 11]) for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2 + 0.3, x = it.x + Math.cos(a) * r, z = it.z + Math.sin(a) * r;
      if (n) { const c = n.idx(x, z); if (!n.ok[c] || n.water[c]) continue; }
      if (Math.abs(w.groundAt(x, z, it.y + 2) - it.y) > 1.3 || w.waterAt(x, z) > w.groundAt(x, z) - 0.2) continue;
      return [x, z];
    }
    return [it.x, it.z + 2.5];
  }
  ride() {
    const g = this.g, it = this.rideTo; if (!it || this.fading || g.locked) return;
    this.fading = true; this.rideTo = null; $('ride').classList.add('hidden'); $('fade').classList.add('on'); $('fadeTxt').textContent = 'En la camioneta eléctrica de mantenimiento…';
    g.audio.tone(330, 0.25, 'square', 0.06); g.audio.tone(440, 0.3, 'square', 0.06, 0.2); g.audio.power();
    g.luego(650, () => {
      const [x, z] = this.rideSpot(it); g.capi.teleport(x, z); g.capi.pos.y = g.world.groundAt(x, z, it.y + 2);
      g.capi.heading = Math.atan2(it.x - x, it.z - z); g.cam.target.set(x, g.capi.pos.y + 1.5, z); g.cam.inspect = null;
      g.luego(450, () => { $('fade').classList.remove('on'); this.fading = false; if (this.contado) return; this.contado = true; g.ui.note('Llegaste. La camioneta de mantenimiento anda con electricidad renovable, como los ómnibus.', 4); });
    });
  }
  travel(i) {
    if (i === this.from || this.fading) return; const g = this.g, s = POS.stops[i];
    this.close(); this.fading = true; $('fade').classList.add('on'); $('fadeTxt').textContent = 'En ómnibus eléctrico hacia ' + s[2] + '…';
    g.audio.tone(392, 0.25, 'square', 0.08); g.audio.tone(494, 0.3, 'square', 0.08, 0.22); g.audio.power();
    g.luego(650, () => {
      g.capi.teleport(s[0] + 1.6, s[1] + 1.6); g.capi.heading = 0; g.cam.target.set(s[0], g.capi.pos.y + 1.5, s[1]); g.cam.inspect = null;
      g.luego(450, () => { $('fade').classList.remove('on'); this.fading = false; g.ui.note('Llegaste a ' + s[2] + '. Viaje sin humo: este ómnibus anda con electricidad renovable.', 4.5); });
    });
  }
  // Pregunta con opciones (teclas 1 a 9 o clic); no se puede cerrar sin elegir
  choose(title, text, options, cb) {
    this.open = 'choice'; $('chTitle').textContent = title; $('chText').textContent = nb(text); const box = $('chList'); box.textContent = ''; box.classList.toggle('many', options.length > 6); box.classList.remove('mas'); $('choice').classList.remove('preg');
    const pick = i => { if (this.open !== 'choice') return; $('choice').classList.add('hidden'); this.open = null; this.pick = null; this.g.audio.click(); if (this.g.ui.callar) this.g.ui.callar(); cb(i); };
    if (this.g.ui.saludo) this.g.ui.saludo(title, text);   // el personaje dice el saludo con su voz grabada, si la tiene
    options.forEach(([label, sub], i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ghost'; b.innerHTML = `<kbd>${i + 1}</kbd> ${label}<small>${nb(sub)}</small>`; b.onclick = () => pick(i); box.appendChild(b); });
    { const w = Object.keys(NAMES).find(k => NAMES[k] === title || NAMES[k].startsWith(title + ',')) || /^Valeria/.test(text) && 'valeria', f = $('chFace'); f.classList.toggle('hidden', !w); this.chWho = w || null; if (w) drawFace(f.getContext('2d'), w, this.chT || 0, false, this.colors()); }   // si pregunta un vecino, se ve su cara
    this.pick = { n: options.length, go: pick, salir: /^(Seguir sin|Ahora no|Nada más|Nada, |Volver|Salir|Cerrar|Dejar|Más tarde|Mejor después|Listo)/.test(options[options.length - 1][0]) }; $('choice').classList.remove('hidden');
  }
  key(code) {
    if (this.open === 'turno') return this.g.turnos.key(code); if (this.open === 'obra') { if (['Enter', 'Space', 'KeyE'].includes(code)) this.close(); return; }
    if (this.open === 'gira' && this.g.viajes && this.g.viajes.key(code)) return;
    if (this.open === 'guit' && this.g.viento) return this.g.viento.key(code);
    if (this.open === 'choice' && this.pick) { const m = /^(?:Digit|Numpad)([1-9])$/.exec(code), n = m ? +m[1] - 1 : null; if (n != null && n < this.pick.n) this.pick.go(n); return; }
    if (this.open === 'escuela' && this.g.escuela) return this.g.escuela.key(code);
    if (this.open === 'bigmap' && this.g.mapa) return this.g.mapa.key(code);
    if (this.open === 'travel') { const m = /^(?:Digit|Numpad)([0-9])$/.exec(code), n = m ? (+m[1] + 9) % 10 : null; if (n != null && n < POS.stops.length) this.travel(n); }
  }

  // ---- Diploma final ----
  showDiploma(done, o = {}) {
    $('dKick').textContent = o.kicker || 'DIPLOMA'; $('dTit').textContent = o.title || 'Guardián de la Matriz Verde'; $('dDesc').textContent = o.desc || 'por llevar la red eléctrica al 100\u00a0% renovable junto a Capi, con agua, viento, sol y biomasa del Uruguay.';
    $('dComo').textContent = o.kicker ? 'con la' : 'como'; $('dWhat').textContent = o.kicker ? 'certificado' : 'diploma'; $('dAskT').textContent = o.kicker ? '¡Te ganaste un certificado!' : '¡Te ganaste un diploma!'; $('dGo').textContent = o.kicker ? 'Ver mi certificado' : 'Ver mi diploma';
    this.open = 'diploma'; const el = $('diploma'); el.classList.remove('hidden'); $('dAsk').classList.remove('hidden'); $('dCard').classList.add('hidden');
    const gr = (!o.kicker || o.cap) && this.g.turnos.on, dq = o.kicker ? 'certificado' : 'diploma'; if (gr) $('dAskT').textContent = `¡Se ganaron un ${dq}!`; $('dAskL').textContent = gr ? `Escriban el nombre del grupo para ponerlo en el ${dq}` : `Escribí tu nombre para ponerlo en el ${dq}`;
    const inp = $('dpName'); inp.placeholder = gr ? 'El nombre del grupo' : 'Tu nombre'; inp.value = ''; setTimeout(() => { try { inp.focus(); } catch (e) { /* sin foco */ } }, 50);
    $('dGo').onclick = () => {
      const name = inp.value.trim().replace(/\s+/g, ' ').slice(0, 40) || (gr ? 'Nuestro grupo' : 'Visitante'), m = this.g.missions;
      if (!o.story) this.g.stats.finished(m.mode); $('dWho').textContent = name; $('dWho').classList.toggle('long', name.length > 24); $('dStory').textContent = o.story || (m.short ? 'Historia corta' : 'Historia larga') + (m.desde ? ' · capítulo 2 · 4 misiones' : ` · ${m.seq.length} misiones`); $('dSparks').textContent = o.extra || `${this.got.size} de ${SPARKS.length} chispas de saber`;
      $('dDate').textContent = new Date().toLocaleDateString('es-UY', { day: 'numeric', month: 'long', year: 'numeric' });
      const c = this.colors(); drawFace($('dCapi').getContext('2d'), 'capi', 1, false, c);
      try { drawSeal($('dSeal'), o.medal || null); } catch (e) { /* sin sello */ }
      try {   // código QR con la dirección pública del juego
        const q = qrcode(0, 'M'); q.addData(SITE); q.make(); const n = q.getModuleCount(), cv = $('dQR'), px = 4, pad = 3; cv.width = cv.height = (n + pad * 2) * px;
        const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#0b1a33';
        for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + pad) * px, (r + pad) * px, px, px);
      } catch (e) { $('dQR').style.display = 'none'; }
      $('dAsk').classList.add('hidden'); $('dCard').classList.remove('hidden'); this.respiro(); this.g.audio.fanfare();
    };
    $('dDone').onclick = () => { el.classList.add('hidden'); this.open = null; this.g.audio.click(); done(); };
  }

  update(dt, st) {
    this.rideUpdate(dt, st.play);
    this.t += dt; const c = this.g.capi.pos;
    if (this.open === 'choice' && this.chWho) { this.chT = (this.chT || 0) + dt; drawFace($('chFace').getContext('2d'), this.chWho, this.chT, !!this.g.ui.speaking, this.colors()); }
    if (this.factT > 0 && !this.g.ui._calla) { this.factT -= dt; if (this.factT <= 0) $('fact').classList.remove('on'); }
    for (const s of this.sparks) {
      if (this.got.has(s.i)) continue;
      s.group.rotation.y += dt * 2.4; s.group.position.y = s.y + Math.sin(this.t * 2.6 + s.i) * 0.22;
      st.fx.glow.sprite(s.x, s.group.position.y, s.z, 3.4, 0xffe066, 0.55 + 0.25 * Math.sin(this.t * 5 + s.i));
      const d = Math.hypot(c.x - s.x, c.z - s.z); s.ghost.opacity = 0.6 * (1 - smooth(10, 20, d)); s.gm.visible = s.ghost.opacity > 0.01;
      if (st.play && d < 1.9 && Math.abs(c.y + 1.2 - s.y) < 3.6) this.collect(s);
    }
  }
}
