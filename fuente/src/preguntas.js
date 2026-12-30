// Preguntas de comprensión: al cerrar cada misión, quien acompaña a Capi hace UNA pregunta corta.
// Son «preguntas bisagra» (Wiliam, 2011): cada respuesta equivocada es la que daría alguien con una idea errónea
// concreta, así que la devolución explica justo esa idea. Al final de la historia hay un repaso de dos preguntas
// de misiones anteriores (recordar después de un rato ayuda a fijar). Siempre se puede seguir sin responder.
// Para el personal del museo, el modo SuperCapi cuenta cuántos aciertan a la primera y qué error es el más común.

import { cuantos } from './util.js';
import { PREG_NINO } from './ninos.js';
import { JUEGOS, ORDENJ } from './juegos.js';
import { PISTAS, ORDEN } from './pistas.js';

const L = (who, text) => ({ who, text });

// [texto de la opción, idea errónea que revela (null si es la correcta), devolución breve]
export const PREG = {
  viento: { who: 'valeria', q: '¿Qué pasa con la energía del parque eólico cuando el viento afloja?', ops: [
    ['Sigue igual: los molinos guardan la energía que hicieron antes', 'cree que los molinos almacenan energía', 'Los molinos no guardan energía: lo que generan va a la red en ese mismo momento.'],
    ['Baja, y otras fuentes, como el agua, tienen que cubrir', null, ''],
    ['Sube, porque las palas giran más tranquilas y rinden mejor', 'cree que menos viento rinde más', 'Es al revés: con menos viento las palas giran menos y el molino produce menos.'],
    ['No cambia: el transformador mantiene la energía siempre igual', 'cree que el transformador produce o regula la energía', 'El transformador solo sube la tensión para mandar la energía lejos; no la produce.']],
    why: 'El viento es variable: cuando afloja, producen menos y otras fuentes cubren la diferencia.' },
  rio: { who: 'valeria', q: 'Hoy sopla fuerte y los molinos producen de sobra. ¿Qué conviene hacer en la represa?', ops: [
    ['Abrir el vertedero: sale más agua y se genera más', 'cree que el agua del vertedero genera energía', 'El agua que sale por el vertedero no pasa por las turbinas: se pierde sin generar.'],
    ['Nada: la represa genera siempre lo mismo, sople o no', 'cree que la hidráulica no se puede regular', 'La represa sí se regula: se puede turbinar más o menos agua según lo que haga falta.'],
    ['Turbinar menos y guardar agua para cuando afloje el viento', null, ''],
    ['Vaciar el embalse, porque el agua guardada se pierde', 'cree que guardar agua es desperdiciarla', 'El agua del embalse no se pierde: es energía guardada para usar después.']],
    why: 'El viento y el agua se complementan: cuando sopla, se guarda agua; cuando afloja, se turbina.' },
  sol: { who: 'valeria', q: '¿Para qué están las baterías al lado del parque solar?', ops: [
    ['Para que los paneles produzcan más al mediodía', 'cree que las baterías generan energía', 'Las baterías no generan: guardan energía que hicieron otros.'],
    ['Para que los paneles sigan andando con la luz de la luna', 'cree que los paneles producen de noche', 'De noche los paneles casi no producen: la luz de la luna es muy débil.'],
    ['Para mandar la energía más lejos, como un transformador', 'confunde guardar energía con transportarla', 'Eso lo hace el transformador. La batería guarda energía para usarla más tarde.'],
    ['Para guardar el sol del mediodía y usarlo de noche', null, '']],
    why: 'Las baterías mueven energía en el tiempo: guardan lo que sobra al mediodía para la noche.' },
  urbano: { who: 'valeria', q: '¿Por qué la planta de biomasa ayuda cuando no hay viento ni sol?', ops: [
    ['Porque guarda en la madera el viento y el sol de otros días', 'cree que la biomasa almacena viento y sol', 'La madera no guarda el viento: la planta quema restos de madera para hacer vapor.'],
    ['Porque quema restos de madera y genera cuando se la necesita', null, ''],
    ['Porque los ómnibus eléctricos le devuelven energía a la red', 'cree que los ómnibus generan energía', 'Los ómnibus eléctricos usan energía de la red; no la producen.'],
    ['Porque cuando faltan las otras, funciona con petróleo', 'cree que la biomasa es combustible fósil', 'La biomasa usa restos de madera, no petróleo: por eso es renovable.']],
    why: 'La biomasa da energía firme: la caldera hace vapor con restos de madera, haya o no viento y sol.' },
  ahorro: { who: 'valeria', q: 'Cambiar las lamparitas viejas por LED, ¿qué logra?', ops: [
    ['Nada: lo que gasta una casa no cambia lo que genera la red', 'cree que el consumo de cada casa no pesa en la red', 'Todo lo que se consume hay que generarlo en ese momento: si se gasta menos, se genera menos.'],
    ['Que la luz sea gratis, porque el LED no usa electricidad', 'cree que el LED no consume nada', 'El LED sí usa electricidad, pero mucho menos que una lamparita vieja.'],
    ['La misma luz, gastando mucha menos energía', null, ''],
    ['Que se gaste lo mismo, pero la lamparita dure más años', 'cree que el LED solo dura más', 'Además de durar más, el LED gasta mucha menos energía para dar la misma luz.']],
    why: 'La energía más limpia es la que no hace falta generar: el LED da la misma luz con mucho menos.' },
  tormenta: { sinAntes: true, who: 'valeria', q: 'En la sudestada se frenaron molinos y hubo fallas. ¿Por qué la ciudad no se quedó sin luz?', ops: [
    ['Porque con viento muy fuerte los molinos generan más que nunca', 'cree que los molinos aguantan cualquier viento', 'Con ráfagas muy fuertes, el molino se frena solo para protegerse.'],
    ['Porque con tormenta la ciudad casi no usa energía', 'cree que la demanda baja con la tormenta', 'La ciudad siguió pidiendo energía: las luces, las heladeras y el hospital no se apagan.'],
    ['Porque la represa puede generar sin agua en una emergencia', 'cree que se puede generar sin la fuente', 'Sin agua no hay hidráulica: siempre hace falta algo que mueva la turbina.'],
    ['Porque otras fuentes y las baterías la sostuvieron', null, '']],
    why: 'Con varias fuentes distintas, si una se cae, las otras la sostienen: eso es una matriz diversificada.' },
  transicion: { who: 'lucia', q: '¿Cuándo conviene cargar el auto eléctrico en casa?', ops: [
    ['Apenas llegás a la noche, que es cuando más se usa', 'cree que conviene cargar en la hora pico', 'A la noche la ciudad ya pide mucho: cargar ahí suma demanda en el peor momento, y es lo más caro.'],
    ['De madrugada, de 0 a 7: sobra energía y es más barato', null, ''],
    ['Da igual la hora: la red siempre tiene la misma energía de sobra', 'cree que la demanda es pareja todo el día', 'La demanda cambia con la hora: hay horas que sobra y horas pico que falta.'],
    ['A la hora pico, porque esa energía es la más limpia', 'cree que la hora pico es la más limpia', 'En la hora pico es cuando más cuesta cubrir la demanda; de madrugada sobra viento.']],
    why: 'Cargar de madrugada, en el horario valle, aprovecha la energía que sobra y sale más barato.' },
  pico: { who: 'valeria', q: '¿Por qué la hora pico es el momento más difícil para la red?', ops: [
    ['Porque a esa hora los molinos se apagan solos', 'cree que los molinos dependen de la hora', 'Los molinos andan a cualquier hora si hay viento.'],
    ['Porque de noche se pide mucho y no hay sol', null, ''],
    ['Porque las baterías no se pueden usar de noche', 'cree que las baterías solo andan de día', 'Las baterías sirven justamente de noche: devuelven lo que guardaron con sol.'],
    ['Porque de noche se usa poca energía y sobra', 'confunde la hora pico con la hora valle', 'Es al revés: en la hora pico la ciudad pide más que en todo el día.']],
    why: 'En la hora pico la ciudad pide más y no hay sol: hay que combinar agua, viento, biomasa y baterías.' }
};
const NAME = { viento: 'Vientos en la Cuchilla', rio: 'El río', sol: 'El sol', urbano: 'Biomasa y transporte', ahorro: 'Ahorro', tormenta: 'La sudestada', transicion: 'Segunda transición', pico: 'La hora pico' };

export class Preguntas {
  constructor(g) { this.g = g; this.reset(); }
  reset() { this.asked = []; this.ok = 0; this.n = 0; }
  // Traje de liniero: se gana con 3 respuestas acertadas (se cuentan entre partidas en esta PC)
  bien() { try { return +localStorage.getItem('capi-liniero') || 0; } catch (e) { return this._bien || 0; } }
  liniero() { return this.bien() >= 3; }
  sumar() { const n = this.bien() + 1; this._bien = n; try { localStorage.setItem('capi-liniero', String(n)); } catch (e) { /* sin almacenamiento */ } return n; }
  // Una pregunta; cb() sigue con el juego. kicker distingue la pregunta de cierre del repaso final.
  ask(key, cb, kicker = 'Una pregunta rápida') {
    const g = this.g, P = PREG[key]; if (!P || g.missions.quizOff) { cb(); return; }
    const E = g.missions.level === 'explorador' ? PREG_NINO[key] : null, order = (E ? Object.keys(E.ops).map(Number) : [0, 1, 2, 3]).sort(() => Math.random() - 0.5), NO = order.length;   // en Explorador, tres respuestas cortas
    const opts = order.map(i => [E ? E.ops[i] : P.ops[i][0], '']).concat([['Seguir sin responder', '']]);
    g.extras.choose(kicker, E ? E.q : P.q, opts, pick => {
      if (pick >= NO) { const S = g.stats, d = S.d.q || (S.d.q = {}), r = d[key] || (d[key] = { n: 0, ok: 0, pick: {} }); S.inc(r, 'skip'); cb(); return; }
      const i = order[pick], op = P.ops[i], right = !op[1]; if (g.missions.school && g.escuela) g.escuela.despues(key, i, right);
      this.asked.push(key); this.n++; if (right) this.ok++;
      const S = g.stats, d = S.d.q || (S.d.q = {}), r = d[key] || (d[key] = { n: 0, ok: 0, pick: {} }); r.n++; if (right) r.ok++; else S.inc(r.pick, i); S.dirty = true;
      if (right) {
        g.audio.ok(); const nb = this.sumar();
        g.ui.dialog([L(P.who, `¡Exacto! ${P.why}`)], () => {
          if (nb === 3) { g.audio.fanfare(); g.capi.celebrate && g.capi.celebrate(1.5); g.ui.toast('¡TRES RESPUESTAS BIEN!', 'Nuevo traje en el vestuario: Liniero', 4);
            g.extras.fact('Traje de liniero', 'Los linieros trabajan en las líneas eléctricas: suben a las torres con casco, arnés y guantes que aíslan la electricidad. Ya lo tenés en el vestuario.', 9); g.extras.refresh && g.extras.refresh(); }
          cb(); });
      } else {
        g.audio.tone(220, 0.18, 'triangle', 0.05);
        g.ui.dialog([L(P.who, `Mmm, no. ${op[2]}`), L(P.who, `La respuesta es: «${P.ops.find(o => !o[1])[0]}». ${P.why}`)], cb);
      }
    });
    document.getElementById('choice').classList.add('preg');
    const bs = document.querySelectorAll('#choice button'); if (bs.length) bs[bs.length - 1].classList.add('qSkip');   // «seguir sin responder», más discreto
  }
  // Repaso al final de la historia: dos misiones de antes, al azar
  review(cb) {
    const g = this.g, done = (g.missions.seq || []).slice(g.missions.desde || 0).filter(k => PREG[k] && k !== 'pico'), pool = done.sort(() => Math.random() - 0.5).slice(0, 2);
    if (!pool.length || g.missions.quizOff) { cb(); return; }
    g.ui.dialog([L('valeria', 'Antes de la fiesta, un repaso de dos preguntas de lo que hiciste hoy. ¿Te acordás?')], () => {
      this.ask(pool[0], () => (pool[1] ? this.ask(pool[1], () => this.summary(cb), 'Repaso · 2 de 2') : this.summary(cb)), pool[1] ? 'Repaso · 1 de 2' : 'Repaso');
    });
  }
  summary(cb) {
    if (!this.n) { cb(); return; }
    this.g.ui.dialog([L('valeria', `En todo el recorrido respondiste bien ${this.ok} de ${this.n} preguntas. ${this.ok === this.n ? '¡Perfecto!' : this.ok >= this.n / 2 ? '¡Muy bien!' : 'Lo importante es lo que aprendimos en el camino.'}`)], cb);
  }
}

// Texto para el informe del modo SuperCapi
export function quizReport(d) {
  const q = d.q || {}, out = ['', 'Preguntas de comprensión (aciertos a la primera · error más común):'];
  let any = false;
  for (const k in PREG) {
    const r = q[k]; if (!r || !r.n) continue; any = true;
    const top = Object.entries(r.pick || {}).sort((a, b) => b[1] - a[1])[0];
    out.push(`  ${NAME[k]}: ${cuantos(r.n, 'respuesta')}, ${Math.round(r.ok / r.n * 100)} % bien` + (top ? ` · más elegida entre las equivocadas: «${PREG[k].ops[top[0]][0]}» (${top[1]}; ${PREG[k].ops[top[0]][1]})` : ''));
  }
  for (const k of ORDEN) {
    const r = q['pista:' + k]; if (!r || !r.n) continue; any = true; const P = PISTAS[k].pregunta, top = Object.entries(r.pick || {}).sort((a, b) => b[1] - a[1])[0];
    out.push(`  Pista ${PISTAS[k].nombre}: ${cuantos(r.n, 'respuesta')}, ${Math.round(r.ok / r.n * 100)} % bien` + (top ? ` · más elegida entre las equivocadas: «${P.r[top[0]].t}» (${top[1]})` : ''));
  }
  for (const k of ORDENJ) {
    const r = q['juego:' + k]; if (!r || !r.n) continue; any = true; const P = JUEGOS[k].pregunta, top = Object.entries(r.pick || {}).sort((a, b) => b[1] - a[1])[0];
    out.push(`  ${JUEGOS[k].nombre}: ${cuantos(r.n, 'respuesta')}, ${Math.round(r.ok / r.n * 100)} % bien` + (top ? ` · más elegida entre las equivocadas: «${P.r[top[0]].t}» (${top[1]})` : ''));
  }
  if (!any) out.push('  Todavía sin respuestas.');
  const A = d.antes || {}, ks = Object.keys(A).filter(k => A[k].n);
  if (ks.length) { out.push('', 'Modo escuela, la misma pregunta antes y después de jugar:'); for (const k of ks) { const r = A[k]; out.push(`  ${NAME[k]}: ${r.n} ${r.n === 1 ? 'partida' : 'partidas'} · antes ${Math.round(r.a / r.n * 100)} % bien, después ${Math.round(r.d / r.n * 100)} % bien`); } }
  return out;
}
