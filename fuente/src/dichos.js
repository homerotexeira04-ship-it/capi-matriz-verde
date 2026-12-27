// Frases que se arman en el momento (tienen un número o un nombre que cambia): el texto en pantalla muestra el dato
// exacto y la voz dice una versión fija, siempre la misma, para que ninguna frase quede sin voz.
// La usan el juego (ui.js) y el guion de las voces (tools/guion.mjs).
export const DICHOS = [
  ['valeria', /^En todo el recorrido respondiste bien .*¡Perfecto!$/, '¡Perfecto! Respondiste bien todas las preguntas del recorrido.'],
  ['valeria', /^En todo el recorrido respondiste bien .*¡Muy bien!$/, '¡Muy bien! Mirá cuántas preguntas respondiste bien en el recorrido.'],
  ['valeria', /^En todo el recorrido respondiste bien /, 'Lo importante es lo que aprendimos en el camino.'],
  ['martin', /^¡RÉCORD! Tiempo: /, '¡Récord! Nadie voló tan rápido en esta computadora.'],
  ['martin', /^Tiempo: /, 'Vuelo terminado. En la pantalla tenés tu tiempo.'],
  ['capi', /^Los paneles están limpios en un /, 'El polvo tapa la luz: con menos sol en las celdas, los paneles producen menos.'],
  ['capi', /^La sombra del eje cae sobre el /, 'La sombra del eje marca la hora solar. Las marcas van de 5 en 5 minutos.'],
  ['capi', /^La regla marca .* Lo normal es unos 35\.$/, 'La regla marca menos de lo normal, que es unos 35 metros.'],
  ['capi', /^Pasaron unas semanas sin lluvia: ahora marca /, 'Pasaron unas semanas sin lluvia y el lago volvió a bajar.'],
  ['capi', /^Bajó un montón: /, '¡Bajó un montón!'],
  ['guia', /^¡\d+ piezas nuevas para el museo!/, '¡Piezas nuevas para el museo! Muchas gracias, Capi.']
];
export const dicho = (who, text) => { const d = DICHOS.find(q => q[0] === who && q[1].test(text)); return d ? d[2] : text; };
