// ¿Lo que está en la página es lo que sale de la fuente? Compara lo recién armado (fuente/web) con la raíz del repositorio
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; const F = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'); let mal = 0;
for (const f of ['index.html', 'kiosco.html', 'game.js', 'voces/lista.js', 'voces/hechas.json', 'tarjeta.jpg', 'icono-180.png', 'LICENCIAS.txt', 'LICENSE.txt']) { const si = fs.readFileSync(path.join(F, 'web', f)).equals(fs.readFileSync(path.join(F, '..', f))); if (!si) mal++; console.log(`${si ? '  bien ' : '  FALLA'}  ${f}`); }
if (mal) console.log('La página publicada no coincide con la fuente: falta volver a armarla (node build.mjs) y copiar fuente/web a la raíz.'); process.exit(mal ? 1 : 0);
