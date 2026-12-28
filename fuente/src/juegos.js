// Los diez juegos de las misiones: tarjeta, textos y dato de cada uno. Ninguno se repite dentro de la historia.
import { Parque, Grua, Zanja, Techo } from './juegos1.js';
import { Caldera, Linea, Escondidos, Poste } from './juegos2.js';
import { Dia, Frecuencia } from './juegos3.js';

const DIA = [0x3f9fe8, 0xa9deff];
export const JUEGOS = {
  parque: {
    amb: { green: 0.7, field: 0.9, water: 0.2 }, clase: Parque, ico: 'viento', css: '#23c9b8', nombre: 'Plantá el parque', sub: 'Cinco molinos en una cuchilla', cielo: DIA, fiesta: 'aspas', son: { tema: 'viento', tr: 2, bpm: 96, viento: 0.4 }, maniobra: ['crank'],
    pasos: [['Arrastrá', 'llevá cada molino a un lugar de la cuchilla'], ['Mirá el viento', 'detrás de cada molino pasa más flojo'], ['Acomodá', 'que ninguno le tape el viento a otro']],
    como: ['Arrastrá con el dedo, o tocá un molino y después el lugar.', 'Arrastrá con el mouse, o elegí el lugar con las flechas y plantá con Espacio.'],
    gano: 'El parque quedó armado para que cada molino reciba viento fresco.', dato: 'Un molino le saca fuerza al viento que pasa. Por eso en un parque se plantan bien separados, sobre todo en la dirección en que más sopla.',
    pregunta: { p: "¿Por qué los molinos de un parque se plantan tan separados?", r: [{ t: "Porque cada molino deja el viento más flojo detrás", ok: 1, x: "Eso: el de adelante le saca fuerza al viento, y hace falta distancia para que se recupere." }, { t: "Porque así cada molino junta el viento de los otros", ok: 0, x: "Al revés: el viento que pasó por un molino llega con menos fuerza al siguiente." }, { t: "Porque las palas de uno podrían chocar con las de otro", ok: 0, x: "Para no chocar alcanza con poca distancia. Se separan mucho más, por el viento." }] }
  },
  grua: {
    amb: { green: 0.5, field: 0.8 }, clase: Grua, ico: 'viento', css: '#ff8a2b', nombre: 'La grúa y la pala', sub: 'Montaje de un aerogenerador', cielo: [0x3f9fe8, 0xbfe6ff], fiesta: 'fuerza', son: { tema: 'viento', voz: 'charango', tr: 0, bpm: 92, viento: 0.3 }, luz: { radio: 24 }, maniobra: ['sync'],
    pasos: [['Mirá el pronóstico', 'verde es calma, rojo es ráfaga'], ['Izá la pala', 'llevala con el dedo hasta el buje'], ['Dejala quieta', 'con calma se ajustan los bulones']],
    como: ['Apoyá el dedo y llevá la pala adonde quieras.', 'Llevá la pala con el mouse o con las flechas.'],
    gano: 'Las tres palas quedaron montadas y el molino ya gira.', dato: 'Las palas son enormes y livianas para su tamaño: el viento las mueve como a una vela. Por eso se izan solo cuando está calmo.',
    pregunta: { p: "¿Cuándo conviene izar la pala de un molino?", r: [{ t: "Cuando el viento está calmo, aunque haya que esperar", ok: 1, x: "Claro: la pala es enorme y con viento se mueve como una vela." }, { t: "Cuando hay mucho viento, porque ayuda a subirla", ok: 0, x: "El viento no la sube: la hamaca y puede golpear la torre." }, { t: "A cualquier hora, porque la grúa es muy pesada", ok: 0, x: "La grúa aguanta, pero la pala colgada se mueve con cada ráfaga." }] }
  },
  zanja: {
    amb: { green: 0.7, field: 0.6, water: 0.8 }, clase: Zanja, ico: 'agua', css: '#2f8df0', nombre: 'Abrile camino al agua', sub: 'Del lago a la turbina', cielo: DIA, fiesta: 'splash', son: { tema: 'agua', tr: 0, bpm: 94, agua: 0.5 }, maniobra: ['gates'],
    pasos: [['Excavá', 'pasá el dedo por la tierra'], ['Llevala a la turbina', 'ahí el agua se convierte en luz'], ['Cuidala', 'lo que se escapa no genera']],
    como: ['Pasá el dedo por la tierra para excavar.', 'Excavá arrastrando con el mouse, o con las flechas y Espacio. C abre y cierra la compuerta.'],
    gano: 'El agua pasó por la turbina y el pueblo tiene luz.', dato: 'El agua que se va por el vertedero no genera. Por eso, cuando hay sol o viento de sobra, conviene guardarla en el lago para más tarde.',
    pregunta: { p: "¿Qué pasa con el agua que se va por el vertedero?", r: [{ t: "Baja igual por el río, pero no genera electricidad", ok: 1, x: "Exacto: solo genera la que empuja la turbina." }, { t: "Genera electricidad, pero un poco más despacio", ok: 0, x: "El vertedero no tiene turbina: por ahí el agua pasa sin generar." }, { t: "Vuelve sola al lago y se puede usar otra vez", ok: 0, x: "El agua sigue río abajo: al lago no vuelve sola." }] }
  },
  techo: {
    amb: { green: 0.9, field: 0.3, city: 0.15 }, clase: Techo, ico: 'sol', css: '#ffb020', nombre: 'El techo justo', sub: 'Cinco paneles y sombras que se mueven', cielo: DIA, fiesta: 'shades', son: { tema: 'sol', tr: 4, bpm: 94 }, luz: { radio: 17 }, maniobra: ['helio'],
    pasos: [['Mové la hora', 'y mirá por dónde pasan las sombras'], ['Poné los paneles', 'giralos si no entran'], ['Que salga el sol', 'y fijate cuánto rindió el día']],
    como: ['Arrastrá los paneles al techo. Con la barra de abajo cambiás la hora.', 'Arrastrá los paneles al techo; R los gira. También podés usar las flechas y Espacio.'],
    gano: 'El techo quedó aprovechado y casi sin sombras.', dato: 'En Uruguay el sol del mediodía está siempre hacia el norte. Por eso los paneles miran al norte y lejos de árboles, tanques y chimeneas.',
    pregunta: { p: "En Uruguay, ¿hacia dónde conviene que miren los paneles?", r: [{ t: "Hacia el norte, porque ahí anda el sol del mediodía", ok: 1, x: "Eso. Estamos en el hemisferio sur y al mediodía el sol queda siempre hacia el norte." }, { t: "Hacia el sur, porque así nunca se calientan de más", ok: 0, x: "Hacia el sur recibirían mucho menos sol durante el año." }, { t: "Hacia el oeste, porque la tarde tiene el sol más fuerte", ok: 0, x: "A la tarde el sol está más bajo. Sirve, pero rinde menos que el norte." }] }
  },
  caldera: {
    amb: { city: 0.1 }, clase: Caldera, ico: 'biomasa', css: '#5fcf4a', nombre: 'La caldera no espera', sub: 'Una planta de biomasa a toda marcha', cielo: DIA, fiesta: 'baile', son: { tema: 'biomasa', tr: -2, bpm: 104 }, maniobra: ['seq'],
    pasos: [['Dale de comer', 'chips al fuego y agua a la caldera'], ['Sacá la ceniza', 'si se junta, el fuego no respira'], ['Mandá el vapor', 'al barrio que lo pide']],
    como: ['Tocá un lugar y Capi va solo: agarra, lleva o tira.', 'Hacé clic en los lugares, o caminá con las flechas y usá Espacio.'],
    gano: 'La planta anduvo sin parar y los barrios tuvieron luz.', dato: 'En una planta de biomasa el fuego calienta agua, el agua se vuelve vapor y el vapor empuja la turbina. El viento y el sol no importan: mientras haya chips, hay energía.',
    pregunta: { p: "¿Qué es lo que hace girar la turbina de la planta de biomasa?", r: [{ t: "El vapor del agua que calienta el fuego", ok: 1, x: "Muy bien: el fuego calienta, el agua se hace vapor y el vapor empuja." }, { t: "El humo que sale del fuego de los chips", ok: 0, x: "El humo se va por la chimenea: el que empuja es el vapor de agua." }, { t: "El peso de los chips que caen por la cinta", ok: 0, x: "Los chips son el combustible: se queman para calentar el agua." }] }
  },
  linea: {
    amb: { green: 0.7, field: 0.8, water: 0.4 }, clase: Linea, ico: 'red', css: '#8d5bd6', nombre: 'Tendé la línea', sub: 'De las centrales a los barrios', cielo: DIA, fiesta: 'robot', son: { tema: 'red', tr: 5, bpm: 92 }, maniobra: ['route'],
    pasos: [['Uní', 'arrastrá de un poste a otro'], ['Cuidá los metros', 'el cable alcanza justo'], ['Pensá en la tormenta', 'que la luz tenga dos caminos']],
    como: ['Arrastrá de un poste a otro. Tocá un cable para sacarlo.', 'Arrastrá con el mouse, o elegí postes con las flechas y Espacio.'],
    gano: 'La red quedó armada: si se corta una línea, la luz llega por otra.', dato: 'La red eléctrica es una malla y no un solo cable largo. Si una línea falla, la energía busca otro camino y la mayoría ni se entera.',
    pregunta: { p: "¿Para qué sirve que la red tenga más de un camino?", r: [{ t: "Para que la luz llegue aunque se corte una línea", ok: 1, x: "Eso: si un camino falla, la energía va por el otro." }, { t: "Para que la luz llegue más rápido a las casas", ok: 0, x: "La luz ya llega casi al instante. El segundo camino es por si algo falla." }, { t: "Para que cada barrio elija de qué central la toma", ok: 0, x: "En la red se mezcla todo: nadie elige de qué central le llega." }] }
  },
  escondidos: {
    amb: { green: 0.6 }, clase: Escondidos, ico: 'noche', css: '#5b6be0', nombre: 'Consumos escondidos', sub: 'Tres casas, de noche', cielo: [0x0c1a3c, 0x24407c], estrellas: 260, fiesta: 'bulb', son: { tema: 'noche', tr: -5, bpm: 84 }, luz: { noche: 1, hora: 23, hemi: 0x9fb8ff, hemiB: 0x3a4a78, hemiI: 0.5, solC: 0xaec6ff, solI: 0.4, solD: [-0.5, 0.7, 0.6] }, maniobra: ['led'],
    pasos: [['Alumbrá', 'el dedo es linterna y probador'], ['Seguí los números', 'muestran cuánto gasta cada cosa'], ['Apagá con criterio', 'la heladera se queda']],
    como: ['Pasá el dedo para alumbrar y tocá lo que quieras apagar.', 'Alumbrá con el mouse o con las flechas, y apagá con un clic o Espacio.'],
    gano: 'Las tres casas duermen gastando solo lo que hace falta.', dato: 'Un aparato en espera gasta poco, pero todo el día. Lo que da calor (estufa, termotanque, plancha) gasta muchísimo más: por ahí conviene empezar.',
    pregunta: { p: "¿Qué conviene apagar primero para gastar menos?", r: [{ t: "Lo que da calor, como una estufa o un termotanque", ok: 1, x: "Claro: una estufa prendida gasta como cientos de aparatos en espera." }, { t: "Las lucecitas, porque están prendidas todo el día", ok: 0, x: "Suman, pero de a poquito. Lo que da calor gasta muchísimo más." }, { t: "La heladera, porque está siempre enchufada", ok: 0, x: "La heladera hace falta: cuida la comida. Se empieza por lo que nadie usa." }] }
  },
  poste: {
    amb: { green: 0 }, clase: Poste, ico: 'red', css: '#ffc93c', nombre: 'Que no se corte', sub: 'Una línea rota y un hospital a oscuras', cielo: [0x1c2c4e, 0x4a5f8a], fiesta: 'umbrella', son: { tema: 'red' , voz: 'bandoneon', tr: -3, bpm: 112, viento: 0.5 }, luz: { noche: 0.6, hora: 20, hemi: 0xb8c8f0, hemiB: 0x4a5a80, hemiI: 0.9, solC: 0xcfdcff, solI: 0.8, radio: 18 }, maniobra: ['sync'],
    pasos: [['Andá adelante', 'la luz avanza por la línea'], ['Cortá y despejá', 'la llave amarilla corta la corriente'], ['Poste y cable', 'en ese orden, y sigue la luz']],
    como: ['Tocá lo que está roto: Capi busca el repuesto en el camión y lo arregla.', 'Hacé clic en lo roto, o corré con las flechas y usá Espacio.'],
    gano: 'La luz llegó al hospital por la línea arreglada.', dato: 'Un cable caído nunca se toca, aunque parezca muerto: puede tener corriente. Alejate y avisá a UTE al 0800 1930 (o *1930 desde el celular).',
    pregunta: { p: "Ves un cable caído en la vereda. ¿Qué hacés?", r: [{ t: "Me alejo, aviso y no dejo que nadie se acerque", ok: 1, x: "Perfecto. Y se llama a UTE al 0800 1930." }, { t: "Lo corro con un palo para que nadie se tropiece", ok: 0, x: "¡No! Un palo mojado también lleva corriente. Nunca se toca." }, { t: "Miro si echa chispas y, si no, lo puedo tocar", ok: 0, x: "Un cable puede tener corriente sin echar una sola chispa. Nunca se toca." }] }
  },
  dia: {
    amb: { green: 0.8, field: 0.5 }, clase: Dia, ico: 'noche', css: '#2fb8a6', nombre: 'Acomodá el día', sub: 'Cada cosa a su hora', cielo: DIA, fiesta: 'mortal', son: { tema: 'dia', tr: 3, bpm: 100 }, maniobra: ['route'],
    pasos: [['Llevá la pieza', 'a la hora que te convenga'], ['Que no se pase', 'debajo de la línea blanca'], ['Mirá el precio', 'de madrugada cuesta mucho menos']],
    como: ['Arrastrá la pieza de costado y soltala.', 'Mové con las flechas y soltá con Espacio, o arrastrá con el mouse.'],
    gano: 'Todo se enchufó a su hora y nadie se pasó de la línea.', dato: 'Con la tarifa triple horario de UTE, de 0 a 7 el kilovatio hora cuesta casi cinco veces menos que en la hora pico. A esa hora casi todos duermen y el viento sigue soplando.',
    pregunta: { p: "¿Por qué conviene cargar el auto eléctrico de madrugada?", r: [{ t: "Porque casi nadie gasta y sobra energía del viento", ok: 1, x: "Eso: se aprovecha lo que sobra, y por eso cuesta menos." }, { t: "Porque de noche la batería se llena más rápido", ok: 0, x: "Tarda lo mismo. Lo que cambia es que a esa hora sobra energía." }, { t: "Porque de noche los autos gastan menos batería", ok: 0, x: "El auto gasta igual. Lo que conviene es la hora en que se enchufa." }] }
  },
  frecuencia: {
    amb: { city: 0.35 }, clase: Frecuencia, ico: 'red', css: '#ff5d5d', nombre: '50 Hz entre todos', sub: 'De una a cuatro personas', cielo: [0x101f47, 0x35508c], estrellas: 200, fiesta: 'director', son: { tema: 'pico', tr: 0, bpm: 112 }, luz: { noche: 0.5, hora: 21, hemi: 0xcfdcff, hemiB: 0x5a6aa0, hemiI: 1.5, solI: 2.1, solC: 0xfff0dc }, maniobra: ['sync'],
    modos: [['¡Jugamos juntos!', 'de 2 a 4, cada uno con su palanca'], ['Juego solo', 'las cuatro palancas y más despacio']],
    pasos: [['Elegí tu energía', 'agua, viento, baterías o biomasa'], ['Mirá la aguja', 'si baja, falta; si sube, sobra'], ['Mantenela en el verde', 'justo en 50 Hz']],
    como: ['Cada uno apoya un dedo en su palanca. Si la pantalla toma un solo dedo, juéguenlo solo o por turnos.', 'Arrastrá las palancas con el mouse, o elegí con ← → y mové con ↑ ↓.'],
    gano: 'La ciudad pasó la noche con la aguja quieta en 50 Hz.', dato: 'En la red, lo que se genera y lo que se usa tienen que ser iguales a cada segundo. La frecuencia avisa: si falta energía baja de 50 Hz, y si sobra, sube.',
    pregunta: { p: "Si la frecuencia baja de 50 Hz, ¿qué está pasando?", r: [{ t: "La ciudad pide más energía de la que se genera", ok: 1, x: "Exacto: hay que generar más, o gastar menos, enseguida." }, { t: "Se está generando más energía de la que se usa", ok: 0, x: "Al revés: cuando sobra energía, la frecuencia sube." }, { t: "Los cables están viejos y la luz va más lenta", ok: 0, x: "No son los cables: es la cuenta entre lo que se genera y lo que se usa." }] }
  }
};
export const ORDENJ = ['parque', 'grua', 'zanja', 'techo', 'caldera', 'linea', 'escondidos', 'poste', 'dia', 'frecuencia'];
export const esJuego = t => typeof t === 'string' && t.startsWith('juego:');
export const crearJuego = (m, t, o) => { const id = t.slice(6), d = JUEGOS[id]; d.id = id; return new d.clase(m, d, o); };
