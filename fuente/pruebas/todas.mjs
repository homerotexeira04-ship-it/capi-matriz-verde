// Corre todas las pruebas, una detrás de otra, y termina con error si alguna falla: npm run pruebas
import { spawnSync } from 'child_process'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const A = path.dirname(fileURLToPath(import.meta.url)), L = fs.readdirSync(A).filter(f => /^\d-.*\.mjs$/.test(f)).sort(), R = [];
for (const f of L) { const t = Date.now(); console.log(`\n======== ${f} ========`); const r = spawnSync(process.execPath, [path.join(A, f)], { stdio: 'inherit', timeout: 20 * 60e3 }); R.push([f, r.status === 0, Math.round((Date.now() - t) / 1000)]); }
console.log('\n' + R.map(([f, si, s]) => `${si ? 'BIEN ' : 'FALLA'} ${f} (${s} s)`).join('\n')); process.exit(R.every(r => r[1]) ? 0 : 1);
