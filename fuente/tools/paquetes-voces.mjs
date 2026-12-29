// Junta las voces en pocos archivos para el artefacto de Claude, donde subir más de 500 archivos sueltos no es práctico.
// Uso, después de build.mjs: node tools/paquetes-voces.mjs   → dist/paquetes/{lista.js,p01.mp3…}
// Cada paquete son varios MP3 pegados; lista.js sabe dónde empieza cada frase, baja el paquete una sola vez y saca la que hace falta.
// La página, el kiosco y el museo siguen usando voces/<id>.mp3: ahí nada cambia.
import fs from 'fs';
const DE = 'dist/voces', A = 'dist/paquetes', TOPE = 1.5e6;
const G = JSON.parse(fs.readFileSync('voces/guion.json', 'utf8')).map(x => x.id), hay = new Set(JSON.parse(fs.readFileSync(`${DE}/hechas.json`, 'utf8')));
const orden = [...G.filter(i => hay.has(i)), ...[...hay].filter(i => !G.includes(i))];   // en el orden del guion: lo primero que se escucha baja primero
fs.rmSync(A, { recursive: true, force: true }); fs.mkdirSync(A, { recursive: true });
const I = {}, P = []; let buf = [], n = 0;
const cierra = () => { if (!n) return; const f = `p${String(P.length + 1).padStart(2, '0')}.mp3`; fs.writeFileSync(`${A}/${f}`, Buffer.concat(buf)); P.push(f); buf = []; n = 0; };
for (const id of orden) { const b = fs.readFileSync(`${DE}/${id}.mp3`); if (n && n + b.length > TOPE) cierra(); I[id] = [P.length, n, b.length]; buf.push(b); n += b.length; }
cierra();
fs.writeFileSync(`${A}/lista.js`, `// Generado por tools/paquetes-voces.mjs: en qué paquete está cada frase grabada
window.CAPI_VOCES = ${JSON.stringify(orden)};
(function () {
  var I = ${JSON.stringify(I)}, P = ${JSON.stringify(P)}, baja = {}, listo = {}, url = {};
  function paquete(k) {   // si falla la descarga, la próxima frase lo vuelve a intentar
    return baja[k] || (baja[k] = fetch('voces/' + P[k]).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
      .then(function (b) { return listo[k] = b; }, function (e) { delete baja[k]; throw e; }));
  }
  function corta(id) { var d = I[id]; return url[id] || (url[id] = URL.createObjectURL(new Blob([new Uint8Array(listo[d[0]], d[1], d[2])], { type: 'audio/mpeg' }))); }
  // devuelve la dirección del audio si ya está bajado, o una promesa mientras llega
  window.CAPI_AUDIO = function (id) { var d = I[id]; if (!d) return null; return listo[d[0]] ? corta(id) : paquete(d[0]).then(function () { return corta(id); }); };
  // con el juego ya abierto, los demás van bajando de a uno, sin apuro
  var k = 0; function sigue() { if (k < P.length) paquete(k++).catch(function () {}).then(function () { setTimeout(sigue, 700); }); }
  (function espera() { if (window.__game && window.__game.loaded) setTimeout(sigue, 1500); else setTimeout(espera, 800); })();
})();
`);
console.log(`${orden.length} voces en ${P.length} paquetes, ${(P.reduce((s, f) => s + fs.statSync(`${A}/${f}`).size, 0) / 1e6).toFixed(1)} MB`);
