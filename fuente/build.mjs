import { build } from 'esbuild';
import fs from 'fs';
// Voces grabadas: cada frase con audio es voces/audio/<id>.mp3 (ver tools/guion.mjs y voces/generador-voces.html)
const VDIR = fs.existsSync('voces/audio') ? 'voces/audio' : fs.existsSync('../voces') ? '../voces' : null;
const VIDS = VDIR ? fs.readdirSync(VDIR).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)).sort() : [];
fs.writeFileSync('src/voces-lista.js', '// Generado por build.mjs: frases que tienen voz grabada\nexport const VOCES = new Set(' + JSON.stringify(VIDS) + ');\n');
await build({ entryPoints: ['src/main.js'], bundle: true, minify: !process.env.LARGO, format: 'iife', outfile: 'dist/game.js', target: 'es2020', logLevel: 'warning', loader: { '.mp3': 'base64' }, banner: { js: '/*! Capi: Guardián de la Matriz Verde · © 2026 Homero Texeira · Todos los derechos reservados · condiciones en LICENSE.txt */' } });
const uri = (p, mime) => `data:${mime};base64,` + fs.readFileSync(p).toString('base64');
let html = fs.readFileSync('index.html', 'utf8');
html = html.replaceAll('__LOGO_ISO__', uri('logos/iso.png', 'image/png')).replaceAll('__LOGO_LARGO__', uri('logos/largo.webp', 'image/webp')).replaceAll('__LOGO_SG__', uri('logos/saltogrande.png', 'image/png'));
html = html.replace(/__CUR_([a-z]+)_(\d+)__/g, (m, n, px) => uri(`cursores/${n}-${px}.png`, 'image/png'));   // cursores del juego
// Versión para sitio propio y kiosco: sin ningún pedido a internet (tipografías incluidas)
// Las letras están en fuentes/ (las arma tools/letras.py, que explica qué trabajo hace cada una)
const F = f => 'data:font/woff2;base64,' + fs.readFileSync(`fuentes/${f}.woff2`).toString('base64');
const cara = (fam, f, peso, rango) => `@font-face{font-family:"${fam}";font-style:normal;font-weight:${peso};font-display:swap;src:url(${F(f)}) format("woff2")${rango ? ';unicode-range:' + rango : ''}}`;
const SIG = 'U+2190-2193,U+21C4,U+21E7,U+232B,U+2460-2465,U+25B2,U+25B6,U+25BC,U+25C0,U+25CB,U+25CF,U+2600,U+2605,U+2606,U+2665,U+266A,U+2693,U+26A1,U+2713,U+2717,U+2726,U+27F2,U+27F3', MAS = 'U+2080-2084,U+2248,U+2260,U+2264,U+2265';
// los signos se agregan a las dos letras principales por rango: así aparecen solos donde haga falta, también en los lienzos
const faces = [cara('Lilita One', 'lilita', 400), cara('Lilita One', 'signos', 400, SIG), cara('Lilita One', 'nunito-mas', 400, MAS), cara('Nunito', 'nunito', '200 1000', 'U+0-FF,U+2000-206F,U+20AC,U+2122,U+2212'), cara('Nunito', 'nunito-ext', '200 1000', 'U+144'), cara('Nunito', 'nunito-mas', '200 1000', MAS), cara('Nunito', 'signos', '200 1000', SIG), cara('Capi Cifras', 'cifras', 400, 'U+30-39'), cara('Overpass', 'overpass', 800), cara('Fraunces', 'fraunces', 700)].join('\n');
for (const [m, v] of [['<!--LETRAS-->', `<style>\n${faces}\n</style>`], ['<!--TIPOGRAFIA-->', `<style>\n${fs.readFileSync('estilos/tipografia.css', 'utf8')}</style>`]]) { if (!html.includes(m)) throw new Error('falta ' + m + ' en index.html'); html = html.replace(m, () => v); }
const bytes = fs.statSync('dist/game.js').size;   // para la barra de descarga
if (!html.includes('__GAME_BYTES__')) throw new Error('falta __GAME_BYTES__ en index.html');
html = html.replace('__GAME_BYTES__', String(bytes));
const web = html;
fs.writeFileSync('dist/index.html', web.replace(/<link rel="(?:canonical|apple-touch-icon)"[^>]*>\n?/g, '').replace(/<title>[^<]*<\/title>/, '<title>Capi Guardián de la Matriz Verde</title>\n<meta name="claude:search" content="Juego 3D del museo Energimundo sobre las energías renovables de Uruguay. Capi, un carpincho, recorre una maqueta de Salto y del lago de Salto Grande, habla con la gente y resuelve misiones y minijuegos de agua, viento, sol y biomasa para que no se corte la luz. Se juega con el dedo, el mouse o el teclado, con personajes que hablan.">'));   // el artefacto también lleva las tipografías incluidas
fs.mkdirSync('web', { recursive: true });
fs.writeFileSync('web/index.html', web); fs.copyFileSync('dist/game.js', 'web/game.js');
for (const d of ['web/voces', 'dist/voces']) { fs.rmSync(d, { recursive: true, force: true }); if (VIDS.length) { fs.mkdirSync(d, { recursive: true }); for (const v of VIDS) fs.copyFileSync(`${VDIR}/${v}.mp3`, `${d}/${v}.mp3`); fs.writeFileSync(`${d}/hechas.json`, JSON.stringify(VIDS)); fs.writeFileSync(`${d}/lista.js`, 'window.CAPI_VOCES=' + JSON.stringify(VIDS) + ';\n'); } }
for (const f of fs.readdirSync('publico')) fs.copyFileSync('publico/' + f, 'web/' + f);   // tarjeta para compartir, ícono y licencias
if (!web.includes('<script id="cgBoot">')) throw new Error('falta el cargador en index.html');
fs.writeFileSync('web/kiosco.html', web.replace(/<link rel="(?:canonical|apple-touch-icon)"[^>]*>\n?|<meta (?:property="og|name="twitter)[^\n]*\n/g, '').replace('<script id="cgBoot">', () => '<script>window.CAPI_KIOSCO={idle:150,warn:30};</script>\n<script id="cgBoot">'));
console.log('built', (fs.statSync('dist/game.js').size / 1024).toFixed(0) + ' KB js,', (html.length / 1024).toFixed(0) + ' KB html,', VIDS.length + ' voces');
