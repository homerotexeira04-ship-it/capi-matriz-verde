// Identificador de cada frase grabada: el mismo en el juego y en el generador de voces.
// Depende de quién habla y del texto exacto: si se cambia el texto, la frase pide audio nuevo.
export function vozId(who, text) {
  const s = who + '|' + String(text).replace(/\s+/g, ' ').trim();
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 ^ c, 2246822519) >>> 0; h2 = (h2 ^ (h2 >>> 13)) >>> 0; }
  return who + '-' + h1.toString(36) + h2.toString(36).slice(0, 4);
}
