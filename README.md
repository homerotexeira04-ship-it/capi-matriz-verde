# Capi: Guardián de la Matriz Verde

[![Capi saluda delante del parque eólico](tarjeta.jpg)](https://homerotexeira04-ship-it.github.io/capi-matriz-verde/)

Videojuego 3D del museo **Energimundo** (Salto, Uruguay) sobre la matriz eléctrica renovable del país.

**Jugar en línea:** https://homerotexeira04-ship-it.github.io/capi-matriz-verde/

Capi, un carpincho ingeniero, recorre una maqueta de Salto y pone en marcha los molinos, la represa, los paneles con sus baterías y la planta de biomasa, hasta que la red funciona con energía 100 % renovable. Se juega con teclado, mouse, joystick o con el dedo, y en la pantalla del museo funciona sin internet.

## Qué se puede jugar

| Modo | Para quién | Dura |
|---|---|---|
| Visita rápida | cuando hay fila | 2 minutos |
| Historia corta | una visita común, de a uno o en grupo de hasta seis | unos 17 minutos |
| Historia larga | dos capítulos que se pueden jugar en días distintos | 2 × 25 minutos |
| Modo escuela | una energía por vez, con la misma pregunta antes y después, medalla y certificado | 5 a 6 minutos cada una |
| Gira por el Uruguay | Rincón del Bonete, Fray Bentos, Valle del Lunarejo y Cabo Polonio | a gusto |
| Feria de minijuegos | seis pistas, diez juegos y las maniobras, sueltos | 1 a 3 minutos cada uno |
| Desafíos para grandes | Uruguay 2050, dron de inspección, Salto Grande y La gran bajante | 8 minutos o más |

Los minutos son de un jugador simulado de ritmo medio, no de visitantes; los reales se ven en el panel del personal. El detalle de misiones, juegos, personajes, gráficos y controles está en [fuente/DETALLE-DEL-JUEGO.md](fuente/DETALLE-DEL-JUEGO.md).

## En la pantalla del museo

`kiosco.html` es el mismo juego en modo kiosco: portada con tres formas de jugar y el resto en «Más juegos», textos para el dedo, teclado en pantalla para el nombre del diploma, vuelta sola a la portada a los 2 minutos y medio sin tocar (con aviso 30 segundos antes) y nada guardado entre un visitante y otro. Si queda prendido días enteros, se recarga solo cuando nadie lo usa. `fuente/tools/paquete-museo.sh` arma el paquete sin internet para Windows, con accesos directos para abrirlo en pantalla completa.

## Archivos

- `index.html`, `game.js`, `voces/`: el juego listo para publicar, con tipografías, logos y voces incluidos.
- `kiosco.html`: la versión del museo.
- `tarjeta.jpg`, `icono-180.png`: la imagen que aparece al compartir el enlace y el ícono en celulares.
- `LICENSE.txt`: qué se puede hacer con el juego y qué no. `LICENCIAS.txt`: licencias de lo que hicieron otras personas.
- `fuente/`: el código, las pruebas y las herramientas.

## Mantenimiento

Para quien mantiene el juego con autorización del autor. Hace falta [Node.js](https://nodejs.org/).

```
cd fuente
npm install
npm run build
```

El resultado queda en `fuente/web/`. Se copia a la raíz del repositorio y se sube con `bash fuente/tools/publicar.sh "qué cambió"`: lo prueba en GitHub y lo pasa a la página recién si todo dio bien.

### Voces

Cada frase fija tiene su grabación en `voces/`, generada una sola vez con Gemini (Google AI Studio, nivel gratuito). El guion sale del código (`node tools/guion.mjs`), el reparto está en `fuente/voces/reparto.json` y el generador, en `fuente/voces/generador-voces.html`. Si cambia el texto de una frase, esa frase pide grabación nueva; mientras tanto aparece escrita. Instrucciones en `fuente/voces/COMO-GENERAR-LAS-VOCES.txt`.

### Pruebas automáticas

En cada cambio, GitHub corre las pruebas de `fuente/pruebas/` ([resultados](https://github.com/homerotexeira04-ship-it/capi-matriz-verde/actions)). Un robot abre el juego sin internet y lo juega:

| Prueba | Qué revisa |
|---|---|
| `1-arranque` | abre la página común y la del museo, están las voces y nada pide internet |
| `2-juegos` | gana los diez juegos, las seis pistas y las maniobras |
| `3-historias` | juega enteras la visita rápida, la corta (también en grupo) y los dos capítulos, y mide los minutos |
| `4-pantallas` | en cinco tamaños de pantalla, ningún botón se sale ni pisa a otro |
| `5-funciones` | capítulos, partida guardada, turnos, ayuda que se ajusta, carteles, los rincones para explorar, las palabras fáciles de Explorador, que la música baje cuando alguien habla, la luz en el aire, los pisos espejados, el esqueleto de Capi y que siempre encuentre el camino, lo que Capi se pone en las fiestas y los fuegos de Año Nuevo |
| `6-modos` | las ocho energías del Modo escuela con sus minutos, la Gira, la expedición, Salto Grande, la bajante, el dron y Uruguay 2050 |
| `7-museo` | cada pantalla abandonada vuelve a la portada, nada le queda al visitante siguiente, todo se maneja con el dedo y todo panel se puede cerrar |
| `8-letras` | en cuatro pantallas horizontales, con letra común y grande: se lee, entra, los signos vienen con el juego y los números no tiemblan |
| `9-robustez` | lo que hace la gente y no está en ningún manual: dos toques, dedos de más, irse en el medio, un guardado roto, la placa de video que se corta |
| `publicado`, `windows` | la página sale de esta fuente y los accesos directos del museo abren en Windows |

Para correrlas en una PC con Chrome: `cd fuente && npm i --no-save playwright && npm run pruebas`. Además hay un robot que toca cualquier cosa al azar y anota lo que se rompe: `node pruebas/robot-suelto.mjs 7 1500` (semilla y cantidad de acciones). No ven si algo queda feo ni si una pantalla táctil responde bien: eso hay que mirarlo.

## Datos que hay que revisar cada tanto

| Dato | Dónde está | Cuándo cambia |
|---|---|---|
| Tarifa triple horario de UTE (valores de 2027, sin IVA: punta 12,611, llano 5,354, valle 2,650; tomados de la prensa, falta cotejarlos con el pliego cuando UTE lo suba) | `fuente/src/juegos3.js`, `PREC` y los carteles «HORA PICO» y «MADRUGADA» | cada enero |
| 98 % renovable, por fuente (Balance Energético 2025) | `missions.js`, `escuela.js`, `index.html` | cuando el MIEM publica el balance del año |
| Cuatro de cada diez 0 km son eléctricos (ACAU, enero a noviembre de 2026) | `missions.js` | cada enero |
| Kahirós, hidrógeno verde: en construcción, con la producción anunciada para fines de 2026 (al 2/1/2027 no hay noticia de que haya empezado) | `viajes.js`, `missions.js` | cuando empiece a producir |
| Lancha Salto–Concordia: en servicio desde 2025, con pausas | `extras.js` | si se suspende |
| Pico de demanda: 2.470 MW, récord de 2025 | `u2050.js` | cuando haya un récord nuevo |

## Créditos y licencias

- **Autor:** Homero Texeira · **Museo:** Energimundo · Salto, Uruguay · © 2026
- **Todos los derechos reservados.** Se puede jugar gratis en la página oficial, también en clase, y compartir el enlace. Copiarlo, modificarlo, instalarlo en otro lugar, usar partes o venderlo necesita permiso escrito del autor: ver [LICENSE.txt](LICENSE.txt). Que el código esté a la vista no es un permiso para usarlo.
- Motor [Three.js](https://threejs.org/) (MIT), tipografías Lilita One, Nunito, Overpass y Fraunces (SIL OFL), sonidos grabados con sus autores y licencias, y voces generadas con Gemini: detalle en [LICENCIAS.txt](LICENCIAS.txt).
- Los logotipos de Energimundo y Salto Grande son de sus instituciones y se usan con su permiso.
- Datos: Ministerio de Industria, Energía y Minería, UTE, ACAU y proyecto Kahirós.
