// Portada del museo: tres formas de jugar a la vista y el resto en «Más juegos», para que quien llega no tenga que elegir entre ocho.
// Solo en el kiosco. La página web sigue con todo a la vista. Para volver a la portada completa en el museo: CAPI_KIOSCO.portada = 'completa'.
const $ = id => document.getElementById(id);
const S = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
// [botón de la portada completa que abre cada cosa, nombre, qué es, color, ícono]
const MAS = [
  ['bArc', 'Minijuegos', 'Pistas de obstáculos y juegos sueltos', '#ffd23f', S('<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7 10.5v4M5 12.5h4"/><circle cx="15.2" cy="13.8" r=".6"/><circle cx="17.8" cy="11.2" r=".6"/>')],
  ['bLong', 'Historia larga', 'Dos capítulos de unos 25 minutos', '#7ed957', S('<path d="M12 6.5C10 5 7 4.5 3.5 4.8v13c3.5-.3 6.5.2 8.5 1.7 2-1.5 5-2 8.5-1.700v-13C17 4.5 14 5 12 6.500z"/><path d="M12 6.500v13"/>')],
  ['bGira', 'Gira por el Uruguay', 'Cuatro viajes en tren, con sellos en el pasaporte', '#ff9b57', S('<rect x="5.5" y="3" width="13" height="13.5" rx="3"/><path d="M5.5 10h13M9 20l-2 1.500M15 20l2 1.500M8 16.5 6.5 20M16 16.500l1.5 3.5"/><circle cx="9" cy="13.3" r=".6"/><circle cx="15" cy="13.3" r=".6"/>')],
  ['bArq', 'Expedición arqueológica', 'Excavaciones y un misterio de noche', '#d9a066', S('<path d="M20 4l-8.5 8.5"/><path d="M12.5 9.500l2 2-3.5 4.500c-1.5 2-4 3.5-7.5 4 .5-3.5 2-6 4-7.500z"/>')],
  ['bDes', 'Desafíos para grandes', 'Estrategia, dron y el lago de Salto Grande', '#ff7ac0', S('<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 5.500H3.500c0 3 1.5 4.8 3.7 5M17 5.500h3.500c0 3-1.5 4.8-3.7 5M12 14v3.500M8 20.500h8M9.5 17.500h5l.5 3h-6z"/>')],
];
export function portadaMuseo(g) {
  document.body.classList.add('portada3');
  // «Modo escuela» sube a la fila de los grandes, con su duración como los demás
  const e = $('bSchool'); e.classList.remove('school'); e.classList.add('esc'); e.insertAdjacentHTML('beforeend', '<small>de 5 a 6 minutos</small>'); $('bShort').after(e);
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ghost'; b.id = 'bMas'; b.innerHTML = 'Más juegos<small>minijuegos, viajes en tren, excavaciones y desafíos</small>'; document.querySelector('.tMas').append(b);
  g.masJuegos = () => {
    if (g.attract) g.stopAttract();
    g.extras.choose('Más juegos', '¿Qué tenés ganas de hacer?', [...MAS.map(m => [m[1], m[2]]), ['Volver', '']], i => { if (MAS[i]) $(MAS[i][0]).click(); });
    const L = $('chList'); L.classList.add('mas'); [...L.children].forEach((q, i) => { if (!MAS[i]) return; q.style.setProperty('--c', MAS[i][3]); q.insertAdjacentHTML('afterbegin', `<i>${MAS[i][4]}</i>`); });
  };
  b.onclick = g.masJuegos;
}
