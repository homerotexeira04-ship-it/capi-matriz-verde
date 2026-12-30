// WorldBuilder (núcleo): relieve, agua, cielo, ciclo día/noche, lotes de geometría e instancias, colisiones.
import * as THREE from 'three';
import { soldar } from './malla.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, lerp, damp, smooth, rng, fbm, noise2, keyAt, distPoly, BODIES } from './util.js';
import { B, VIEJO_N, LAGO, LAND, RES, DAM_Z, POS, terrainH, waterAt, coastD, channelD, CHANNEL, westD, eastBank, westBank, newMask } from './terrain.js';
import { RX, RZ0, railNear } from './rail.js';
import { paintShader } from './pintura.js';
import { lampU, bakeLamps, lampShader, encender } from './luz.js';
import { Follaje, nubeGeo, palmaGeo, troncoGeo, racimosGeo } from './follaje.js';
const _rnC = {};

export const C = {
  cream: 0xf2e4c4, terra: 0xc8674a, ochre: 0xe2b25c, rose: 0xe9bba6, white: 0xf5f1e8, celeste: 0x8fcdea, concrete: 0xbdb5a8, concreteD: 0x9c958a,
  asphalt: 0x4b5058, sidewalk: 0xcfc9bc, granite: 0xdcab9c, steel: 0x77808c, steelD: 0x49505a, wood: 0x8a623c, yellow: 0xffc93c, cyan: 0x5ad1ff,
  red: 0xe5484d, glass: 0x2c3e50, gravel: 0xcdbb93, green: 0x5fae4a
};

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _c2 = new THREE.Color(), _c4 = new THREE.Color();
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
const jr = rng(77);

function paint(g, color, jitter) {
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  _c.set(color);
  if (jitter) _c.offsetHSL(0, 0, (jr() - 0.5) * jitter);
  for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

// Lote de geometría estática: miles de piezas low-poly fusionadas en una sola malla con color por vértice.
export class Batch {
  constructor(seeded = false) { this.list = []; this.seeded = seeded; }
  add(geo, color, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, jitter = 0.03) {
    if (globalThis.__batchLog && geo === UNIT_BOX && !rx && !rz) globalThis.__batchLog.push([x, y, z, sx, sy, sz, ry, color]);   // solo para las pruebas de la maqueta
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
    g.applyMatrix4(_m);
    if (this.seeded) { const n = g.attributes.position.count, v = Math.random(); const gp = geo.parameters || {}, W = gp.width ? gp.width * sx : 0, H = gp.height ? gp.height * sy : 0, u = g.attributes.uv, a4 = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a4[i * 4] = u ? u.getX(i) : 0.5; a4[i * 4 + 1] = u ? u.getY(i) : 0.5; a4[i * 4 + 2] = W; a4[i * 4 + 3] = H; } g.setAttribute('aWin', new THREE.BufferAttribute(a4, 4)); g.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(n).fill(v), 1)); }
    this.list.push(paint(g, color, jitter));
    return this;
  }
  box(x, y, z, sx, sy, sz, color, ry = 0, rx = 0, rz = 0) { return this.add(UNIT_BOX, color, x, y, z, sx, sy, sz, rx, ry, rz); }
  boxB(x, y, z, sx, sy, sz, color, ry = 0) { return this.add(UNIT_BOX, color, x, y + sy / 2, z, sx, sy, sz, 0, ry, 0); }
  cyl(x, y, z, rt, rb, h, color, seg = 8, rx = 0, ry = 0, rz = 0) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), color, x, y + (rx || rz ? 0 : h / 2), z, 1, 1, 1, rx, ry, rz); }
  sph(x, y, z, r, color, sy = 1, detail = 1) { return this.add(new THREE.IcosahedronGeometry(r, detail), color, x, y, z, 1, sy, 1); }
  mesh(mat) {
    if (!this.list.length) return null;
    const g = mergeGeometries(this.list, false);
    this.list.forEach(x => x.dispose()); this.list = [];
    return new THREE.Mesh(g, mat);
  }
}

export function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opts.repeat, opts.repeat); }
  if (opts.pixel) { t.magFilter = THREE.NearestFilter; }
  return t;
}
export function textTex(text, o = {}) {
  const W = o.w || 512, H = o.h || 128;
  return canvasTex(W, H, (g) => {
    if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, W, H); }
    if (o.border) { g.strokeStyle = o.border; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10); }
    g.fillStyle = o.fg || '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const F = LETRA[o.f] || LETRA.juego, max = W - 40, mide = (t, px) => { g.font = F.p + ' ' + px + 'px ' + F.f; return g.measureText(t).width; };
    // el tamaño más grande que entra; las señales de ruta se angostan un poco antes de achicarse
    const entra = (R, tope) => { let px = tope; while (px > 10 && R.some(t => mide(t, px) * (o.f === 'vial' ? 0.86 : 1) > max)) px -= 2; return px; };
    let R = [text], size = entra(R, Math.round((o.size || 64) * F.k));
    if (text.length > 26) {   // los textos largos van en dos renglones, si así la letra queda más grande
      const c = [...text.matchAll(/ · |: | /g)].map(m => [m.index, m[0]]).sort((a, b) => Math.abs(a[0] - text.length / 2) - (a[1] !== ' ') * 7 - Math.abs(b[0] - text.length / 2) + (b[1] !== ' ') * 7)[0];
      if (c) { const D = [text.slice(0, c[0]) + (c[1] === ': ' ? ':' : ''), text.slice(c[0] + c[1].length)], s2 = entra(D, Math.floor((H - 20) * 0.44)); if (s2 > size * 1.12) { R = D; size = s2; } }
    }
    mide('H', size); const a = g.measureText('H'), alto = (a.actualBoundingBoxAscent - a.actualBoundingBoxDescent) / 2, paso = size * 1.08;   // centrado por el alto de las mayúsculas
    R.forEach((t, i) => {
      const w = mide(t, size); g.save(); g.translate(W / 2, H / 2 + alto + (i - (R.length - 1) / 2) * paso); g.scale(Math.min(1, max / w), 1);
      if (o.stroke) { g.lineWidth = 8; g.strokeStyle = o.stroke; g.lineJoin = 'round'; g.strokeText(t, 0, 0); }
      g.fillText(t, 0, 0); g.restore();
    });
  });
}
// El juego habla con su letra (Lilita) y el mundo con las suyas: Overpass, de señales de ruta, para calles, rutas y centrales;
// Fraunces, con remates, para lo que tiene historia; y Lilita para lo pintado a mano, como los puestos de la feria.
const LETRA = { juego: { f: '"Lilita One","Arial Black",Impact,sans-serif', p: '400', k: 1 }, vial: { f: 'Overpass,Nunito,Arial,sans-serif', p: '800', k: 1 }, hist: { f: 'Fraunces,Georgia,serif', p: '700', k: 0.98 } };
export const letraDe = t => /MUSEO|QUIROGA|CASA GRANDE|BODEGA|VINO|FARO|ESTANCIA|HOMENAJE|PATRIMONIO|CAMPAMENTO|TEATRO|CATEDRAL|ESTACIÓN|GALPONES|MONUMENTO|CRECIENTE/.test(t) ? 'hist' : /NARANJAS|FERIA/.test(t) ? 'juego' : 'vial';
// Cartel de luces, como el de destino de los ómnibus: las letras salen de una grilla de puntos
export function ledTex(text, W = 512, H = 72, on = '#ffa31a', off = '#2c1c0a', bg = '#120c06') {
  return canvasTex(W, H, g => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H); const filas = 16, k = H / (filas + 1), cols = Math.floor(W / k) - 1, c = document.createElement('canvas'); c.width = cols; c.height = filas; const x = c.getContext('2d', { willReadFrequently: true });
    let px = 19; do { x.font = `800 ${px}px Overpass,Arial,sans-serif`; px--; } while (px > 9 && x.measureText(text).width > cols - 2); x.fillStyle = '#fff'; x.textAlign = 'center'; const m = x.measureText(text); x.fillText(text, cols / 2, filas / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    const d = x.getImageData(0, 0, cols, filas).data; for (const luz of [0, 1]) { g.fillStyle = luz ? on : off; g.beginPath(); for (let j = 0; j < filas; j++) for (let i = 0; i < cols; i++) if ((d[(j * cols + i) * 4 + 3] > 118) === !!luz) { const a = (i + 1) * k, b = (j + 1) * k; g.moveTo(a + k * 0.42, b); g.arc(a, b, k * 0.42, 0, 7); } g.fill(); }
  });
}

// Claves del ciclo horario: hora, cielo, horizonte/niebla, color del sol, intensidad solar, intensidad ambiente
const SKY = [
  [0, 0x0a1436, 0x16244f, 0x86a4ff, 0.85, 0.85],
  [5.2, 0x0e1a40, 0x1b2b5a, 0x86a4ff, 0.85, 0.85],
  [6.4, 0xf2a7b5, 0xf7c1b0, 0xffa98a, 1.5, 1.1],
  [7.6, 0xa5d6f2, 0xcfe6f2, 0xffe0b6, 3.0, 1.4],
  [12, 0x62bbf0, 0xbfe3f5, 0xfff8ee, 3.45, 1.65],
  [16.8, 0x7cc4ee, 0xcfe3ee, 0xffeac4, 3.25, 1.5],
  [18.5, 0xf4a25a, 0xf8c27a, 0xff9648, 1.9, 1.15],
  [19.5, 0x4a3a78, 0x6a4a7a, 0xb07aa0, 0.85, 0.85],
  [20.4, 0x0d1840, 0x192957, 0x86a4ff, 0.85, 0.85],
  [24, 0x0a1436, 0x16244f, 0x86a4ff, 0.85, 0.85]
];

// [ascensión recta (h), declinación (°), magnitud]: Acrux, Mimosa, Gacrux, Delta y Épsilon Crucis; Alfa y Beta Centauri
const _s2 = new THREE.Vector3();
const CRUX = [[12.443, -63.10, 0.8], [12.795, -59.69, 1.25], [12.519, -57.11, 1.6], [12.252, -58.75, 2.8], [12.356, -60.40, 3.6], [14.660, -60.83, -0.1], [14.064, -60.37, 0.6]];
const LAT = -31.4 * Math.PI / 180;   // Salto
function skyDir(ra, dec, lst, out) {   // del cielo a una dirección del mundo (norte = −z, este = +x)
  const H = (lst - ra) * 15 * Math.PI / 180, d = dec * Math.PI / 180;
  const alt = Math.asin(Math.sin(d) * Math.sin(LAT) + Math.cos(d) * Math.cos(LAT) * Math.cos(H));
  const az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(LAT) - Math.cos(d) * Math.sin(LAT) * Math.cos(H));
  return out.set(Math.cos(alt) * Math.sin(az), Math.sin(alt), -Math.cos(alt) * Math.cos(az));
}

const WATER_VS = `
uniform float uTime; uniform float uWave; attribute float aDepth; attribute float aLejos; varying float vDepth; varying float vLejos; varying vec3 vWorld;
#include <fog_pars_vertex>
void main(){
  vec4 w=modelMatrix*vec4(position,1.0);
  float tw=uTime*(0.75+0.35*uWave); w.y+=(sin(w.x*0.35+tw*1.3)*0.10+sin(w.z*0.42-tw*1.1)*0.09+sin((w.x+w.z)*0.18+tw*0.7)*0.12)*uWave;
  vDepth=aDepth; vLejos=aLejos; vWorld=w.xyz; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`;
// MIRA: leer sin pedir el nivel de detalle. Con la lectura común, la placa calculaba el reflejo en todos los puntos del agua, hubiera
// o no algo que reflejar; así lo saltea de verdad (en el medio del lago, de 58 a 33 milisegundos por cuadro en una Intel UHD 620)
const WATER_FS = `
#if __VERSION__ >= 300
#define MIRA(u) textureLod(uHist,u,0.0)
#else
#define MIRA(u) texture2D(uHist,u)
#endif
uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSunDir; uniform vec3 uSunColor; uniform vec3 uSky; uniform float uOpacity; uniform float uLight; uniform float uTime;
uniform sampler2D uHist; uniform mat4 uHVP; uniform vec2 uHSize; uniform float uRef; uniform vec3 uTop; uniform vec2 uBote; uniform float uWave;
varying vec3 vWorld; varying float vDepth; varying float vLejos;
#include <fog_pars_fragment>
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); float a=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453), b=fract(sin(dot(i+vec2(1.0,0.0),vec2(12.9898,78.233)))*43758.5453), c=fract(sin(dot(i+vec2(0.0,1.0),vec2(12.9898,78.233)))*43758.5453), d=fract(sin(dot(i+vec2(1.0,1.0),vec2(12.9898,78.233)))*43758.5453); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
// Reflejo de lo que está en pantalla: desde el agua se sigue el rayo rebotado y se busca dónde choca con lo dibujado en el
// cuadro anterior (costa, edificios, árboles, luces). xyz: color; w: cuánto se le puede creer (0: no hay nada, queda el cielo)
vec4 espejo(vec3 p0,vec3 r,float jit){
  float t=0.4, tp=0.0; int n=int(uRef);
  for(int i=0;i<40;i++){ if(i>=n) break;
    vec3 p=p0+r*t; vec4 q=uHVP*vec4(p,1.0); if(q.w<1.0) break; vec2 u=q.xy/q.w*0.5+0.5;
    if(u.x<0.0||u.x>1.0||u.y<0.0||u.y>1.0) break;
    float zs=MIRA(u).a, dz=q.w-zs;
    if(dz>0.0&&dz<(t-tp)*1.4+0.8){
      float a=tp,b=t; for(int k=0;k<5;k++){ float m=(a+b)*0.5; vec4 qm=uHVP*vec4(p0+r*m,1.0); u=qm.xy/qm.w*0.5+0.5; if(qm.w>MIRA(u).a) b=m; else a=m; }
      vec4 qb=uHVP*vec4(p0+r*b,1.0); u=qb.xy/qb.w*0.5+0.5; float db=qb.w-MIRA(u).a, lb=0.7+b*0.03;
      if(db<lb){ vec2 e=min(u,1.0-u); return vec4(min(MIRA(u).rgb,vec3(8.0)),(1.0-smoothstep(0.35,1.0,db/lb))*smoothstep(0.0,0.08,min(e.x,e.y))*(1.0-smoothstep(38.0,62.0,t))); }
    }
    tp=t; t*=1.0+0.15*36.0/uRef;
  }
  return vec4(0.0);
}
void main(){
  vec3 n=cross(dFdx(vWorld),dFdy(vWorld)); n=dot(n,n)>1e-20?normalize(n):vec3(0.0,1.0,0.0); if(n.y<0.0) n=-n;
  vec3 v=normalize(cameraPosition-vWorld);
  float fres=pow(1.0-clamp(dot(n,v),0.0,1.0),2.0);
  vec3 col=mix(uDeep,uShallow,0.25+0.75*fres);
  // lo bajo de la orilla es más claro (turquesa) y lo hondo, más azul
  float shal=1.0-smoothstep(0.15,2.6,vDepth); col=mix(col,uShallow*1.05,shal*0.5);
  col=mix(col,col*uSky/max(max(uSky.r,max(uSky.g,uSky.b)),0.02),0.16);   // el agua toma apenas el tono de la hora
  // espejo del río: cielo de esa hora y, encima, la costa que se ve en pantalla. El agua lo quiebra con ondas chicas
  vec2 wq=vWorld.xz; float wv=uTime*0.6, near0=1.0-smoothstep(60.0,240.0,length(cameraPosition-vWorld));
  vec3 rip=vec3(vn(wq*vec2(0.5,1.2)+wv)-vn(wq*vec2(0.5,1.2)+wv+vec2(0.3,0.0)),0.0,vn(wq*vec2(0.7,0.9)-wv)-vn(wq*vec2(0.7,0.9)-wv+vec2(0.0,0.3)))*mix(0.03,0.07,near0);
  vec3 nr=normalize(vec3(n.x*0.22,1.0,n.z*0.22)+rip), rr=reflect(-v,nr); rr.y=max(rr.y,0.03); rr=normalize(rr);
  vec3 skyR=mix(uSky,uTop,smoothstep(0.0,0.7,rr.y))*1.08; float eR=0.0;
  // en medio del lago no hay nada que reflejar: ahí no se busca (era la mitad del tiempo del cuadro). Sí cerca de la costa y de la lancha
  float ck=max(1.0-vLejos,1.0-smoothstep(8.0,12.0,distance(vWorld.xz,uBote)));
  if(uRef>0.5&&ck>0.02){ vec4 es=espejo(vWorld,rr,fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)); es.w*=ck; skyR=mix(skyR,es.rgb,es.w); eR=es.w; }
  float ndv=clamp(dot(nr,v),0.0,1.0), fR=0.16+0.76*pow(1.0-ndv,2.2);
  float diff=max(dot(n,uSunDir),0.0);
  col*=uLight*(0.62+0.5*diff);
  col=mix(col,skyR,min(1.0,fR+0.22*eR)*smoothstep(0.0,0.5,vDepth));
  // el brillo del sol usa la pendiente exacta de la ola: con las caras planas de la malla quedaban parches blancos de bordes rectos
  float tw2=uTime*(0.75+0.35*uWave), c1=cos(vWorld.x*0.35+tw2*1.3)*0.035, c2=cos(vWorld.z*0.42-tw2*1.1)*0.0378, c3=cos((vWorld.x+vWorld.z)*0.18+tw2*0.7)*0.0216;
  vec3 ns=normalize(vec3(-(c1+c3)*uWave,1.0,-(c2+c3)*uWave)+rip*0.8);
  float spec=pow(max(dot(ns,normalize(uSunDir+v)),0.0),90.0);
  // reflejo del sol: un camino suave y destellos que titilan, en vez de una mancha blanca dura
  // destellos: puntitos redondos y suaves que se prenden y apagan, y se desvanecen a lo lejos para no titilar en píxeles
  vec2 q=vWorld.xz*1.9, cell=floor(q), f=fract(q)-0.5; float h=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
  vec2 o=(vec2(fract(h*13.7),fract(h*31.3))-0.5)*0.5; float ph=fract(h*7.0+uTime*(0.3+0.6*h));
  float px=fwidth(q.x)+fwidth(q.y), near=1.0-smoothstep(0.25,0.7,px);
  float h3=fract(h*57.3), rd=mix(0.05,0.2,h3*h3); float tw=step(0.42,fract(h*91.7))*smoothstep(rd,rd*0.25,length(f-o))*smoothstep(0.42,0.7,vn(vWorld.xz*0.6-uTime*0.12))*1.35*smoothstep(0.0,0.15,ph)*smoothstep(0.45,0.2,ph)*near;
  col+=uSunColor*(smoothstep(0.2,0.95,spec)*0.3+smoothstep(0.35,0.75,spec)*tw*0.75);
  // ondas pintadas de 64 bits: líneas claras y onduladas que se desplazan despacio (se apagan a lo lejos para no titilar)
  float wn=vn(vWorld.xz*vec2(0.11,0.19)+vec2(uTime*0.045,uTime*0.018))*0.62+vn(vWorld.xz*vec2(0.23,0.13)-vec2(uTime*0.025,uTime*0.05))*0.38;
  float wl=wn*4.0, wc=abs(fract(wl)-0.5), wfw=fwidth(wl);
  float wline=smoothstep(0.5-max(wfw,0.02)*1.5-0.05,0.5-0.02,wc)*(1.0-smoothstep(0.12,0.35,wfw));
  wline*=smoothstep(0.38,0.62,vn(vWorld.xz*0.06+vec2(uTime*0.02,-uTime*0.012)));   // tramos sueltos, no un mapa de curvas de nivel
  col=mix(col,col*1.22+vec3(0.05,0.07,0.08)*uLight,wline*0.45);
  // espuma que va y viene en la orilla, cortada por un ruido suave que se desplaza
  float edge=0.75+0.3*sin(uTime*1.2+vWorld.x*0.3+vWorld.z*0.23);
  float fm=(1.0-smoothstep(0.05,edge,vDepth))*smoothstep(-0.6,-0.05,vDepth)*(0.3+0.7*smoothstep(0.32,0.7,vn(vWorld.xz*1.1+vec2(uTime*0.25,uTime*0.17))));
  col=mix(col,vec3(0.94,0.98,1.0)*max(uLight,0.35),fm*0.8);
  // Fresnel: mirada de refilón, el agua refleja y casi no deja ver el fondo; desde arriba sí se ve la orilla (y en lo bajo, la arena)
  float al=mix(uOpacity,1.0,clamp(fres*1.7,0.0,1.0))*mix(0.62,1.0,smoothstep(0.05,0.9,vDepth));
  gl_FragColor=vec4(col,max(al,fm*0.85));
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export const TREE = {
  euca: { th: 6.4, tr: 0.2, tc: 0xddd6c8, crowns: [[0.5, 1.15, 1.7, 0x467f6a], [0.74, 1.3, 1.9, 0x4d8f76], [1.0, 0.95, 1.5, 0x63a585]] },
  native: { th: 2.3, tr: 0.28, tc: 0x6b4a2f, crowns: [[1.05, 1.9, 1.5, 0x4f9a3f]] },
  ceibo: { th: 2.1, tr: 0.26, tc: 0x5f4630, crowns: [[1.0, 1.7, 1.25, 0x4c9442], [1.45, 0.9, 0.7, 0xe2383f]] },
  jaca: { th: 2.6, tr: 0.26, tc: 0x5a4636, crowns: [[1.05, 1.9, 1.4, 0x8f7fd6]] },
  ombu: { th: 2.6, tr: 1.0, tc: 0x7a6248, crowns: [[1.1, 4.6, 2.3, 0x3f8a3a], [1.5, 3.0, 1.7, 0x4b9a44]] },
  palm: { th: 6.2, tr: 0.26, tc: 0x8a6f4d, frond: 2.7, fc: 0x4f9a48 },
  butia: { th: 3.3, tr: 0.42, tc: 0x7b6a55, frond: 2.1, fc: 0x86a892 },
  naranjo: { th: 1.5, tr: 0.2, tc: 0x6b4a2f, crowns: [[1.05, 1.45, 1.2, 0x2f7d32]] },
  bush: { th: 0, tr: 0, tc: 0, crowns: [[0.5, 0.9, 0.7, 0x58a548]] },
  cipres: { th: 0.9, tr: 0.16, tc: 0x5a4636, crowns: [[2.9, 0.62, 2.7, 0x2f5f3e], [4.6, 0.36, 1.2, 0x376b45]] },
  arauca: { th: 8.2, tr: 0.2, tc: 0x6b5040, crowns: [[0.62, 1.7, 0.34, 0x2f5f3e], [0.76, 2.0, 0.38, 0x2f5f3e], [0.9, 1.75, 0.4, 0x376b45], [1.02, 1.1, 0.42, 0x376b45]] },
  pino: { th: 4.2, tr: 0.22, tc: 0x6b4a33, crowns: [[0.86, 1.25, 0.9, 0x2f5a3a], [1.08, 0.85, 0.75, 0x3b6b45]] }
};

// Radio de choque de un árbol: el tronco o, si la copa baja hasta la altura de Capi, lo ancho de la copa a esa altura
// (Capi mide unos 1,75 m; un poco de roce de hojas en el borde se permite, como en la realidad).
function treeR(type, s) {
  const d = TREE[type]; let r = type === 'ombu' ? 1.1 : type === 'bush' ? 0 : 0.4;
  if (d && d.crowns) for (const cr of d.crowns) {
    const cy = d.th * s * cr[0] + (d.th ? 0 : 0.4), sx = cr[1] * s, sy = cr[2] * s * 0.85, H = 1.75;
    let ext = 0;
    if (cy >= 0.2 && cy <= H) ext = sx; else if (cy > H) { const q = (cy - H) / sy; if (q < 1) ext = sx * Math.sqrt(1 - q * q); } else { const q = (0.2 - cy) / sy; if (q < 1) ext = sx * Math.sqrt(1 - q * q); }
    r = Math.max(r, ext * 0.85);
  }
  return r;
}
const _bv = new THREE.Vector3(), _q2v = new THREE.Vector3(), _sf = new THREE.Vector3(), _sr = new THREE.Vector3(), _su = new THREE.Vector3(), _sp = new THREE.Vector3(), _sUp = new THREE.Vector3(0, 1, 0);
export class World {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer; this.rand = rng(20260);
    this.batch = new Batch(); this.cityBatch = new Batch(); this.winBatch = [new Batch(true), new Batch(true), new Batch(true)]; this.glassBatch = new Batch(); this.screenBatch = new Batch();
    this.platforms = []; this.boxes = []; this.circles = []; this.occ = []; this.inter = {}; this.interList = [];
    this.trees = []; this.lamps = []; this.houses = []; this.roads = []; this.updaters = []; this.alFinal = []; this.dyn = {};
    this.lines = {}; this.time = 0; this.night = 0; this.power = [0, 0, 0]; this.flicker = 0;
    this.winU = { uLit: { value: 0.92 }, uTime: { value: 0 } };
    this.windU = { uWind: { value: 0.5 }, uWindDir: { value: new THREE.Vector2(1, 0) }, uTime: { value: 0 } };
    this.cloudU = { uCS: { value: Array.from({ length: 9 }, () => new THREE.Vector4(0, 0, 1, 1)) }, uCSk: { value: 0 }, uCSn: { value: 9 }, uWet: { value: 0 }, uFrost: { value: 0 } }; this.wet = 0;
    this.sunDir = new THREE.Vector3(0.5, 0.8, -0.3);
    this.makeMaterials();
    this.buildTerrain();
    this.buildWater();
    this.buildSky();
  }

  makeMaterials() {
    // Planos de corte: abren un corredor en los edificios que tapan a Capi (vista en corte tipo maqueta)
    this.clip = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 80), new THREE.Plane(new THREE.Vector3(1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)];
    this.mats = {
      // la ciudad tiene dos materiales iguales a la vista: el de todos los días dibuja solo las caras de afuera; el del corte (cuando un
      // edificio tapa a Capi) dibuja también las de adentro y recorta. Así no se paga el corte cuando no se usa
      city: cloudShade(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, metalness: 0, shadowSide: THREE.DoubleSide }), this.cloudU, 'city'),
      cityCut: cloudShade(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, clippingPlanes: this.clip, clipIntersection: true }), this.cloudU, 'city'),
      solid: cloudShade(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, metalness: 0 }), this.cloudU, 'solid'),
      terrain: cloudShade(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }), this.cloudU, 'terrain'),   // sombreado suave, como en los 64 bits
      glass: new THREE.MeshStandardMaterial({ color: 0xaee3ff, transparent: true, opacity: 0.32, roughness: 0.15, metalness: 0.2, depthWrite: false }),
      win: [0, 1, 2].map(() => winLife(new THREE.MeshStandardMaterial({ color: 0x34495e, emissive: 0xffc56e, emissiveIntensity: 0, roughness: 0.4, clippingPlanes: this.clip, clipIntersection: true }), this.winU)),
      screen: new THREE.MeshStandardMaterial({ color: 0x103040, emissive: 0x4fd6ff, emissiveIntensity: 1.1, roughness: 0.4 }),
      bulb: new THREE.MeshStandardMaterial({ color: 0xfff6dd, emissive: 0xffe6a8, emissiveIntensity: 0 }),
      beacon: new THREE.MeshStandardMaterial({ color: 0x802020, emissive: 0xff2a2a, emissiveIntensity: 0 }),
      charger: new THREE.MeshStandardMaterial({ color: 0x1b3a2a, emissive: 0x4dffa0, emissiveIntensity: 0 }),
      wash: new THREE.MeshBasicMaterial({   // luz de fachada: se suma sobre la pared, más fuerte abajo
        map: canvasTex(64, 128, (g) => { const gr = g.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(255,214,150,0.95)'); gr.addColorStop(0.55, 'rgba(255,214,150,0.35)'); gr.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
          g.globalCompositeOperation = 'destination-in'; const h = g.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.18, 'rgba(0,0,0,1)'); h.addColorStop(0.82, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = h; g.fillRect(0, 0, 64, 128); }),
        transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending
      }),
      pool: new THREE.MeshBasicMaterial({
        map: canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,225,160,0.85)'); gr.addColorStop(1, 'rgba(255,225,160,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }),
        transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending
      })
    };
    for (const m of [...this.mats.win, this.mats.bulb, this.mats.pool, this.mats.wash]) encender(m);
  }

  // ---------- Relieve ----------
  // luz de fachada de noche: un plano de luz apoyado sobre la pared (ry = hacia dónde mira la fachada)
  wash(x, y, z, w, h, ry = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.mats.wash); m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.renderOrder = 6; m.visible = false; this.scene.add(m); (this.washes = this.washes || []).push(m); return m; }
  // Sombras de contacto: el suelo se oscurece suave al pie de cada edificio y bajo cada árbol (como en una maqueta bien iluminada)
  groundShadows() {
    const P = [], C = [], push = (x, z, c, gy = null) => { P.push(x, (gy == null ? this.groundAt(x, z) : gy) + 0.06, z); C.push(c, c, c); };
    const quad = (a, b, c, d) => { for (const v of [a, b, c, a, c, d]) push(v[0], v[1], v[2], v[3]); };
    const seen = new Set(), list = this.occ.concat(this.boxes.filter(b => b.top < 1e6).map(b => ({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, y1: b.top })));
    for (const o of list) {
      const w = o.x1 - o.x0, d = o.z1 - o.z0; if (w < 1.2 || d < 1.2 || w > 34 || d > 34) continue;
      const key = [o.x0, o.x1, o.z0, o.z1].map(v => Math.round(v * 2)).join(','); if (seen.has(key)) continue; seen.add(key);
      // el suelo se mide apenas afuera de las paredes (adentro, el "suelo" es el techo, porque Capi puede subirse)
      const out = (x, z, dx, dz) => [x, z, this.groundAt(x + dx * 0.15, z + dz * 0.15)];
      const c0 = out(o.x0, o.z0, -1, -1), c1 = out(o.x1, o.z0, 1, -1), c2 = out(o.x1, o.z1, 1, 1), c3 = out(o.x0, o.z1, -1, 1);
      if (o.y1 - Math.min(c0[2], c1[2], c2[2], c3[2]) < 1.8) continue;
      const m = 1.5, k = 0.55, V = (x, z, gy, c) => [x, z, c, gy], ring = [[c0, -1, -1], [c1, 1, -1], [c2, 1, 1], [c3, -1, 1]].map(([c, sx, sz]) => [V(c[0], c[1], c[2], k), V(c[0] + sx * m, c[1] + sz * m, null, 1)]);
      for (let q = 0; q < 4; q++) { const [ia, ea] = ring[q], [ib, eb] = ring[(q + 1) % 4]; quad(ea, eb, ib, ia); }
    }
    for (const t of this.trees) {
      const T = TREE[t.type]; if (!T) continue; const r = (T.crowns ? Math.max(...T.crowns.map(c => c[1])) : (T.frond || 2) * 0.55) * (t.s || 1) * 1.2, n = 8;
      for (let i = 0; i < n; i++) { const a0 = i / n * 6.283, a1 = (i + 1) / n * 6.283; push(t.x, t.z, 0.7); push(t.x + Math.cos(a1) * r, t.z + Math.sin(a1) * r, 1); push(t.x + Math.cos(a0) * r, t.z + Math.sin(a0) * r, 1); }
    }
    if (!P.length) return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    m.renderOrder = 4; m.frustumCulled = false; this.scene.add(m); this.contact = m;
  }
  // Charcos en las calles después de la lluvia: reflejan el color del cielo y se van secando
  buildPuddles() {
    const R = rng(77), xs = [-68, -52, -36, -20, -4, 12], zs = [20, 34, 48, 62, 85], list = [];
    for (let k = 0; k < 70; k++) {
      let x, z; if (R() < 0.5) { const i = Math.floor(R() * 5); x = (xs[i] + xs[i + 1]) / 2 + (R() - 0.5) * 2.2; z = 14 + R() * 78; } else { const j = Math.floor(R() * 4); z = (zs[j] + zs[j + 1]) / 2 + (R() - 0.5) * 2.2; x = -74 + R() * 92; }
      if (Math.abs(this.groundAt(x, z) - 2.15) > 0.2) continue; list.push({ x, z, r: 0.5 + R() * 1.1, ry: R() * 6.28, e: 0.55 + R() * 0.45 });
    }
    const g = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0x9fb4c8, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), list.length);
    list.forEach((o, i) => { _m.compose(_p.set(o.x, 2.13, o.z), _q.setFromEuler(_e.set(0, o.ry, 0)), _s.set(o.r, 1, o.r * o.e)); m.setMatrixAt(i, _m); });
    m.renderOrder = 4; m.visible = false; m.frustumCulled = false; this.scene.add(m); this.puddles = m;
  }
  // Luces de noche de los monumentos: Teatro Larrañaga, Catedral, frente de la represa y monumento a Artigas
  nightLights() {
    const Y = 2.2, [tx, tz] = POS.teatro, [cx, cz] = POS.catedral, [ax, az] = POS.artigas, D = POS.dam;
    this.wash(tx, Y + 0.9, tz + 3.2 + 0.07, 11.4, 8.6, 0);                 // Teatro: mira al sur, a la Plaza 33
    this.wash(cx - 4.6 - 0.07, Y, cz, 7.4, 10.2, -Math.PI / 2);             // Catedral: mira al oeste, a la Plaza Artigas
    for (let x = D.x0 + 9; x < D.x1 - 4; x += 8.5) this.wash(x, 0.1, D.z1 + 0.08, 8, D.top + 0.4, 0);   // represa, aguas abajo
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), this.mats.pool); ring.rotation.x = -Math.PI / 2; ring.position.set(ax, Y + 0.32, az + 0.6); ring.renderOrder = 7; this.scene.add(ring);
  }
  // ventanas vivas: qué parte de las casas tiene la luz prendida a cada hora
  litAt(h) { return h < 5 ? lerp(0.5, 0.18, h / 5) : h < 7 ? lerp(0.18, 0.55, (h - 5) / 2) : h < 21.5 ? 0.92 : lerp(0.92, 0.5, (h - 21.5) / 2.5); }
  buildTerrain() {
    const W = B.maxX - B.minX, D = B.maxZ - B.minZ, N = Math.round(W / 1.8), M = Math.round(D / (W / N));   // celdas cuadradas de 1,8
    this.N = N; this.M = M; this.cell = W / N;
    const g = new THREE.PlaneGeometry(W, D, N, M);
    g.rotateX(-Math.PI / 2); g.translate((B.minX + B.maxX) / 2, 0, (B.minZ + B.maxZ) / 2);
    const pos = g.attributes.position, n = pos.count;
    this.hgrid = new Float32Array(n);
    for (let i = 0; i < n; i++) { const h = terrainH(pos.getX(i), pos.getZ(i)); this.hgrid[i] = h; pos.setY(i, h); }
    g.computeVertexNormals();
    const col = new Float32Array(n * 3), nor = g.attributes.normal;
    for (let i = 0; i < n; i++) { groundColor(_c, pos.getX(i), pos.getZ(i), this.hgrid[i], nor.getY(i)); col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, this.mats.terrain); m.receiveShadow = true;
    this.terrain = m; const T = 10, TZ = Math.round(T * M / N), ix = g.index.array, parts = Array.from({ length: T * TZ }, () => []);   // en sectores de 52 m que comparten los vértices
    for (let i = 0; i < ix.length; i += 3) { const v = ix[i], cx = Math.min(T - 1, Math.floor((v % (N + 1)) / (N + 1) * T)), cz = Math.min(TZ - 1, Math.floor(Math.floor(v / (N + 1)) / (M + 1) * TZ)); parts[cz * T + cx].push(ix[i], ix[i + 1], ix[i + 2]); }
    for (const p of parts) if (p.length) {
      const pg = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) pg.setAttribute(k, g.attributes[k]); pg.setIndex(p);
      const bb = new THREE.Box3(), v = new THREE.Vector3(); for (const i of p) bb.expandByPoint(v.fromBufferAttribute(g.attributes.position, i)); pg.boundingBox = bb; pg.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
      const pm = new THREE.Mesh(pg, this.mats.terrain); pm.receiveShadow = true; this.scene.add(pm);
    }

    // Bordes cortados del diorama (sección de suelo) y zócalo de maqueta
    const sk = [], skc = [], ws = [];
    const edge = (ax, az, bx, bz, steps) => {
      for (let i = 0; i < steps; i++) {
        const t0 = i / steps, t1 = (i + 1) / steps;
        const x0 = lerp(ax, bx, t0), z0 = lerp(az, bz, t0), x1 = lerp(ax, bx, t1), z1 = lerp(az, bz, t1);
        const h0 = terrainH(x0, z0), h1 = terrainH(x1, z1);
        sk.push(x0, h0, z0, x1, h1, z1, x1, -9, z1, x0, h0, z0, x1, -9, z1, x0, -9, z0);
        for (let k = 0; k < 6; k++) { const top = k === 0 || k === 1 || k === 3; _c.set(top ? 0x8a6540 : 0x4a3524); skc.push(_c.r, _c.g, _c.b); }
        const w0 = waterAt(x0, z0), w1 = waterAt(x1, z1);
        if (h0 < w0 - 0.02 || h1 < w1 - 0.02) {
          const wl = Math.max(w0, w1), ox = (z1 - z0) * 0.02, oz = -(x1 - x0) * 0.02;
          ws.push(x0 + ox, wl, z0 + oz, x1 + ox, wl, z1 + oz, x1 + ox, Math.min(h1, wl), z1 + oz, x0 + ox, wl, z0 + oz, x1 + ox, Math.min(h1, wl), z1 + oz, x0 + ox, Math.min(h0, wl), z0 + oz);
        }
      }
    };
    edge(B.minX, B.maxZ, B.maxX, B.maxZ, N); edge(B.maxX, B.maxZ, B.maxX, B.minZ, M);
    edge(B.maxX, B.minZ, B.minX, B.minZ, N); edge(B.minX, B.minZ, B.minX, B.maxZ, M);
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sk, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(skc, 3)); sg.computeVertexNormals();
    this.skirtMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }); this.scene.add(new THREE.Mesh(sg, this.skirtMat));
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(ws, 3));
    this.waterSide = new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ color: 0x2f86c8, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }));
    this.scene.add(this.waterSide);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 8, 3, D + 8), new THREE.MeshStandardMaterial({ color: 0x3b2a20, roughness: 0.8 }));
    plinth.position.set((B.minX + B.maxX) / 2, -10.5, (B.minZ + B.maxZ) / 2); plinth.receiveShadow = true; this.scene.add(plinth);
  }
  terrainAt(x, z) {
    const fx = clamp((x - B.minX) / this.cell, 0, this.N - 0.001), fz = clamp((z - B.minZ) / this.cell, 0, this.M - 0.001);
    const ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz, s = this.N + 1, g = this.hgrid;
    const a = g[iz * s + ix], b = g[iz * s + ix + 1], c = g[(iz + 1) * s + ix], d = g[(iz + 1) * s + ix + 1];
    return lerp(lerp(a, b, u), lerp(c, d, u), v);
  }
  groundAt(x, z, y = 1e9) {
    let g = x > 1000 && this.destH ? this.destH(x, z) : this.terrainAt(x, z);   // los destinos de la Gira quedan lejos, hacia el este
    for (const p of this.platforms) {
      if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) {
        const t = typeof p.top === 'function' ? p.top(x, z) : p.top;
        if (t > g && y >= t - 1.3) g = t;
      }
    }
    return g;
  }
  waterAt(x, z) { return waterAt(x, z); }
  addPlatform(x0, x1, z0, z1, top) { this.platforms.push({ x0, x1, z0, z1, top }); }
  addSolid(x0, x1, z0, z1, top = 1e9, walk = false) { this.boxes.push({ x0, x1, z0, z1, top }); if (walk) this.addPlatform(x0, x1, z0, z1, top); }
  addCircle(x, z, r) { this.circles.push({ x, z, r }); }
  addOcc(x0, x1, z0, z1, y1) { this.occ.push({ x0, x1, z0, z1, y1 }); }
  // ¿Algún edificio tapa el segmento entre la cámara y Capi?
  occluded(ox, oy, oz, tx, ty, tz) {
    const dx = tx - ox, dy = ty - oy, dz = tz - oz;
    for (const b of this.occ) {
      let t0 = 0, t1 = 0.97;
      const ax = [[ox, dx, b.x0, b.x1], [oy, dy, -5, b.y1], [oz, dz, b.z0, b.z1]];
      let hit = true;
      for (const [o, d, lo, hi] of ax) {
        if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) { hit = false; break; } continue; }
        let a = (lo - o) / d, c = (hi - o) / d; if (a > c) { const s = a; a = c; c = s; }
        t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) { hit = false; break; }
      }
      if (hit) return true;
    }
    return false;
  }
  // Empuja un círculo (x,z,r) fuera de los obstáculos; devuelve true si hubo contacto.
  resolve(p, r, y) {
    let hit = false;
    for (const b of this.boxes) {
      if (y >= b.top - 0.5) continue;
      if (p.x < b.x0 - r || p.x > b.x1 + r || p.z < b.z0 - r || p.z > b.z1 + r) continue;
      const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1);
      let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      hit = true;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
      else {
        const l = p.x - b.x0, rr = b.x1 - p.x, t = p.z - b.z0, bb = b.z1 - p.z, m = Math.min(l, rr, t, bb);
        if (m === l) p.x = b.x0 - r; else if (m === rr) p.x = b.x1 + r; else if (m === t) p.z = b.z0 - r; else p.z = b.z1 + r;
      }
    }
    for (const list of [this.circles, this.dynCircles || []]) for (const c of list) {
      if (!c.r) continue;
      if (c.h && (y > c.y + c.h - 0.4 || y + 2.5 < c.y)) continue;   // por encima de la cabeza o en otro piso
      if (c.ob) {   // caja orientada (vehículos largos): hl a lo largo del rumbo a, hw a lo ancho
        const sa = Math.sin(c.a), ca = Math.cos(c.a), dx = p.x - c.x, dz = p.z - c.z, f = dx * sa + dz * ca, l = dx * ca - dz * sa;
        const cf = clamp(f, -c.hl, c.hl), cl = clamp(l, -c.hw, c.hw); let ef = f - cf, el = l - cl; const d2 = ef * ef + el * el;
        if (d2 >= r * r) continue;
        let nf, nl;
        if (d2 > 1e-8) { const d = Math.sqrt(d2); nf = cf + ef / d * r; nl = cl + el / d * r; }
        else { const pf = c.hl - Math.abs(f), pl = c.hw - Math.abs(l); if (pf < pl) { nf = Math.sign(f || 1) * (c.hl + r); nl = l; } else { nf = f; nl = Math.sign(l || 1) * (c.hw + r); } }
        p.x = c.x + nf * sa + nl * ca; p.z = c.z + nf * ca - nl * sa; hit = true; continue;
      }
      const dx = p.x - c.x, dz = p.z - c.z, rr = r + c.r, d2 = dx * dx + dz * dz;
      if (d2 < rr * rr && d2 > 1e-8) { const d = Math.sqrt(d2); p.x = c.x + dx / d * rr; p.z = c.z + dz / d * rr; hit = true; }
    }
    return hit;
  }

  // Los marcadores que quedan debajo de un techo (la terminal, galerías) suben por encima, para que se vean desde la cámara
  liftMarkers() {
    for (const it of this.interList) {
      if (it.x > 900) continue;
      let top = -1e9;
      for (const o of this.occ || []) if (it.x > o.x0 - 0.3 && it.x < o.x1 + 0.3 && it.z > o.z0 - 0.3 && it.z < o.z1 + 0.3 && o.y1 > it.y + 1.5 && o.y1 > it.baseY - 1.2) top = Math.max(top, o.y1);
      if (top > -1e9) { it.baseY = top + 1.3; it.group.position.y = it.baseY; }
    }
  }

  // Colisión de los cuerpos registrados (personas, caballos, vehículos) que están cerca de Capi y a la vista
  pushBodies(cx, cz, cy = null) {
    const L = this.dynCircles || (this.dynCircles = []), n0 = L.length;
    for (const B of BODIES) {
      const o = B.o; let p = o, vis = true;
      while (p) { if (!p.visible) { vis = false; break; } if (!p.parent) break; p = p.parent; }
      if (!vis || p !== this.scene) continue;
      const e = o.matrixWorld.elements, x = e[12], y = e[13], z = e[14];
      if (Math.abs(x - cx) > 70 || Math.abs(z - cz) > 70) continue;
      const sc = Math.hypot(e[0], e[1], e[2]), r = B.r * sc, h = B.h * sc;
      if (B.len) {
        const ai = B.ax === 'x' ? 0 : 8, sz = Math.hypot(e[ai], e[ai + 1], e[ai + 2]) || 1;
        L.push({ x, y, z, ob: true, a: Math.atan2(e[ai] / sz, e[ai + 2] / sz), hl: B.len * sc / 2, hw: r, h, body: true });
        continue;
      }
      let bx = x, bz = z;
      // si el cuerpo se le viene encima a Capi, se corre (se dibuja al costado): nadie le pasa a través
      if (cy != null && Math.abs(y - cy) < 1.6) { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz), m = r + 0.55; if (d < m && o.parent) { const k = d > 1e-4 ? m / d : 0; bx = cx + (d > 1e-4 ? dx * k : m); bz = cz + (d > 1e-4 ? dz * k : 0); _bv.set(bx, y, bz); o.parent.worldToLocal(_bv); o.position.x = _bv.x; o.position.z = _bv.z; o.updateMatrixWorld(true); } }
      let dup = false;
      for (let i = 0; i < n0; i++) { const c = L[i], dx = c.x - bx, dz = c.z - bz; if (dx * dx + dz * dz < 0.3) { dup = true; break; } }
      if (!dup) L.push({ x: bx, y, z: bz, r, h, body: true });
    }
  }

  // ---------- Agua ----------
  buildWater() {
    const U = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime: { value: 0 }, uWave: { value: 1 }, uDeep: { value: new THREE.Color(0x15589a) }, uShallow: { value: new THREE.Color(0x6fd0f2) },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunColor: { value: new THREE.Color(0xffffff) }, uSky: { value: new THREE.Color(0xbfe3f5) },
      uOpacity: { value: 0.86 }, uLight: { value: 1 }, uHist: { value: null }, uHVP: { value: new THREE.Matrix4() }, uHSize: { value: new THREE.Vector2(1, 1) }, uRef: { value: 0 }, uBote: { value: new THREE.Vector2(1e5, 1e5) }, uTop: { value: new THREE.Color(0x62bbf0) }
    }]);
    this.waterMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: WATER_VS, fragmentShader: WATER_FS, transparent: true, fog: true, depthWrite: false });
    const W = B.maxX - B.minX, D = B.maxZ - B.minZ;
    // río aguas abajo de la represa (cota 0); el lago de arriba lleva su propio espejo
    const depth = (g, ox, oz, level) => { const p = g.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = clamp(level - terrainH(p.getX(i) + ox, p.getZ(i) + oz), -2, 12); g.setAttribute('aDepth', new THREE.BufferAttribute(a, 1)); };
    const rz0 = DAM_Z - 4, rx1 = -30, g = new THREE.PlaneGeometry(rx1 - B.minX, B.maxZ - rz0, 110, 250); g.rotateX(-Math.PI / 2);
    const river = new THREE.Mesh(g, this.waterMat); river.position.set((B.minX + rx1) / 2, 0, (rz0 + B.maxZ) / 2); river.renderOrder = 5; this.scene.add(river);
    depth(g, river.position.x, river.position.z, 0);
    // ampliación: arroyo de la quebrada, tajamar y río Daymán (mismo material, sin sombreadores nuevos)
    for (const [x0, x1, z0, z1, nx, nz] of [[124, B.maxX, VIEJO_N, B.maxZ, 50, 170], [rx1, 124, 286, B.maxZ, 80, 30]]) {
      const ng = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); ng.rotateX(-Math.PI / 2);
      const nmh = new THREE.Mesh(ng, this.waterMat); nmh.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); nmh.renderOrder = 5; this.scene.add(nmh);
      depth(ng, nmh.position.x, nmh.position.z, 0);
    }
    // el arroyo sigue al este del puente: sin este tramo el agua terminaba en una línea recta. Misma grilla que el río, para que las olas empalmen
    { const dz = (B.maxZ - rz0) / 250, z0 = rz0 + Math.floor((-54 - rz0) / dz) * dz, nz = Math.ceil((-14 - z0) / dz), ag = new THREE.PlaneGeometry(52, nz * dz, 28, nz); ag.rotateX(-Math.PI / 2);
      const am = new THREE.Mesh(ag, this.waterMat); am.position.set(rx1 + 26, 0, z0 + nz * dz / 2); am.renderOrder = 5; this.scene.add(am); depth(ag, am.position.x, am.position.z, 0); }
    // Lago de Salto Grande: espejo elevado aguas arriba de la represa
    // Va de la represa a Belén, y un segundo espejo sigue por el río Arapey (misma grilla, para que las olas empalmen).
    // Los dos bajan juntos en la gran bajante (setLago).
    this.lago = []; { const z1 = DAM_Z - 3, dz = 2.05, nz = Math.floor((z1 - B.minZ) / dz), z0 = z1 - nz * dz, xa = -12, k0 = Math.floor((-322 - z0) / dz), k1 = Math.ceil((-262 - z0) / dz);
      for (const [x0, x1, a, b, nx] of [[B.minX, xa, 0, nz, 110], [xa, B.maxX, k0, k1, 140]]) {
        const g2 = new THREE.PlaneGeometry(x1 - x0, (b - a) * dz, nx, b - a); g2.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g2, this.waterMat); m.position.set((x0 + x1) / 2, RES, z0 + (a + b) * dz / 2); m.renderOrder = 5; this.scene.add(m);
        depth(g2, m.position.x, m.position.z, RES); m.userData.d0 = g2.attributes.aDepth.array.slice(); this.lago.push(m);
      } }
  }

  // nivel del lago (5 es lo normal): baja el espejo, y la profundidad de cada punto se recalcula para que la orilla se vea bien
  setLago(y) {
    if (Math.abs(y - LAGO.y) < 0.004) return; LAGO.y = y; const d = y - RES;
    for (const m of this.lago) { m.position.y = y; const A = m.geometry.attributes.aDepth, a = A.array, o = m.userData.d0; for (let i = 0; i < a.length; i++) a[i] = Math.max(-2, o[i] + d); A.needsUpdate = true; }
    if (this.onLago) this.onLago(y);
  }

  // ---------- Lluvia: trazos que caen alrededor de la cámara ----------
  updateRain(dt, st) {
    const N = 700;
    if (!this.rain) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage));
      this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xcfe4f5, transparent: true, opacity: 0, depthWrite: false })); this.rain.frustumCulled = false; this.rain.renderOrder = 10; this.scene.add(this.rain);
      this.drops = new Float32Array(N * 3).fill(-999);
    }
    const on = this.storm > 0.05; this.rain.visible = on; if (!on) return;
    this.rain.material.opacity = 0.55 * this.storm;
    const G = st.grid, span = clamp((this.zoom || 60) * 1.6, 40, 170), wx = Math.cos(G.windDir) * 12, wz = Math.sin(G.windDir) * 7, p = this.rain.geometry.attributes.position.array, d = this.drops, len = 0.03 + span * 0.0006;
    for (let i = 0; i < N; i++) {
      let x = d[i * 3], y = d[i * 3 + 1], z = d[i * 3 + 2];
      y -= 46 * dt; x += wx * dt; z += wz * dt;
      if (y < st.focus.y - 3 || Math.abs(x - st.focus.x) > span / 2 || Math.abs(z - st.focus.z) > span / 2) { x = st.focus.x + (Math.random() - 0.5) * span; z = st.focus.z + (Math.random() - 0.5) * span; y = st.focus.y + 6 + Math.random() * 30; }
      d[i * 3] = x; d[i * 3 + 1] = y; d[i * 3 + 2] = z;
      p[i * 6] = x; p[i * 6 + 1] = y; p[i * 6 + 2] = z; p[i * 6 + 3] = x - wx * len; p[i * 6 + 4] = y + 46 * len; p[i * 6 + 5] = z - wz * len;
    }
    this.rain.geometry.attributes.position.needsUpdate = true;
  }

  // ---------- Cielo, sol, luna, estrellas, nubes ----------
  buildSky() {
    const s = this.scene;
    s.background = new THREE.Color(0x62bbf0); s.fog = new THREE.Fog(0xbfe3f5, 180, 720);
    this.hemi = new THREE.HemisphereLight(0xdff3ff, 0x6a8a55, 1.6); s.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true;
    const sh = this.sun.shadow; sh.mapSize.set(2048, 2048); sh.camera.left = -85; sh.camera.right = 85; sh.camera.top = 85; sh.camera.bottom = -85; sh.camera.near = 20; sh.camera.far = 420; sh.bias = -0.0006; sh.normalBias = 0.5;
    s.add(this.sun); s.add(this.sun.target);
    this.buildSkyDome();
    this.sunDisc = new THREE.Mesh(new THREE.SphereGeometry(16, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff3b0, fog: false })); s.add(this.sunDisc);
    this.moonDisc = new THREE.Mesh(new THREE.SphereGeometry(11, 16, 12), new THREE.MeshBasicMaterial({ color: 0xe8eeff, fog: false })); s.add(this.moonDisc);
    const sp = [], r = rng(9);
    for (let i = 0; i < 500; i++) { const a = r() * 6.283, e = Math.asin(0.05 + r() * 0.95); sp.push(Math.cos(a) * Math.cos(e) * 900, Math.sin(e) * 900 - 60, Math.sin(a) * Math.cos(e) * 900); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); s.add(this.stars);
    // La Cruz del Sur y los Punteros (Alfa y Beta del Centauro), con sus coordenadas reales: giran alrededor del polo sur celeste
    const st = canvasTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(225,235,255,0.75)'); gr.addColorStop(1, 'rgba(200,215,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
    this.crux = CRUX.map(([ra, dec, mag]) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(26 * Math.pow(10, -0.13 * mag)); sp.userData = { ra, dec }; s.add(sp); return sp; });
    // Nubes de algodón
    this.clouds = [];
    const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, transparent: true, opacity: 0.94 }); this.cloudMat = cm;
    for (let i = 0; i < 9; i++) {
      const pf = [], n = 3 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) { const R = 3 + r() * 2.5; pf.push([(k - n / 2) * 4.2, r() * 1.2, (r() - 0.5) * 3, R]); }
      const m = new THREE.Mesh(nubeGeo(pf), cm.clone()); m.castShadow = true; m.position.set(lerp(B.minX, B.maxX, r()), 46 + r() * 10, lerp(B.minZ, B.maxZ, r()));
      m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox; m.userData.r = [(bb.max.x - bb.min.x) * 0.5 + 2, (bb.max.z - bb.min.z) * 0.5 + 2];
      s.add(m); this.clouds.push(m);
    }
  }

  // Cielo pintado de 64 bits: degradé, resplandor del sol, nubes pintadas con su panza en sombra y dos filas de cerros
  // lejanos en el horizonte. Es una esfera que sigue a la cámara y se dibuja al final de lo opaco, detrás de
  // todo: así la placa solo pinta el pedazo de cielo que se ve.
  buildSkyDome() {
    const U = this.skyU = { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() },
      uCloud: { value: new THREE.Color(1, 1, 1) }, uNight: { value: 0 }, uStorm: { value: 0 }, uTime: { value: 0 } };
    const m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
      fragmentShader: `uniform vec3 uTop, uHor, uSunDir, uSunCol, uCloud; uniform float uNight, uStorm, uTime; varying vec3 vD;
        float h1(float x) { return fract(sin(x * 127.1) * 43758.5453); }
        float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
        float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
        float fb(vec2 p) { return n2(p) * 0.5 + n2(p * 2.03 + 7.1) * 0.27 + n2(p * 4.1 + 3.3) * 0.15 + n2(p * 8.3 + 1.7) * 0.08; }
        void main() {
          vec3 d = normalize(vD); float el = d.y, az = atan(d.z, d.x);
          vec3 col = mix(uHor, uTop, pow(smoothstep(-0.02, 0.55, el), 0.75));
          float sg = max(dot(d, uSunDir), 0.0); col += uSunCol * (pow(sg, 6.0) * 0.22 + pow(sg, 60.0) * 0.25) * (1.0 - uNight * 0.7);
          // nubes pintadas: manchas de borde nítido, panza más oscura y borde iluminado del lado del sol
          if (el > 0.0) {
            vec2 p = d.xz / (el + 0.12) * 1.15 + vec2(uTime * 0.004, uTime * 0.0015);
            float cov = mix(0.6, 0.42, uStorm), c = fb(p), cb = fb(p + uSunDir.xz * 0.09);
            float a = smoothstep(cov, cov + 0.035, c) * smoothstep(0.0, 0.1, el);
            vec3 lit = uCloud, dark = mix(uCloud * vec3(0.72, 0.76, 0.86), uHor, 0.25);
            vec3 cc = mix(lit, dark, smoothstep(cov + 0.02, cov + 0.16, cb) * 0.8);
            cc = mix(cc, lit * 1.08 + uSunCol * 0.08, smoothstep(cov + 0.05, cov, cb) * 0.6);
            col = mix(col, cc, a * 0.95);
          }
          // cerros lejanos: una fila azulada atrás y una verdosa adelante
          float far = 0.028 + 0.035 * n1(az * 2.2 + 3.0) + 0.018 * n1(az * 7.0);
          float near = 0.012 + 0.03 * n1(az * 3.1 + 11.0) + 0.012 * n1(az * 11.0 + 5.0);
          vec3 cFar = mix(uHor, vec3(0.42, 0.55, 0.68) * (1.0 - uNight * 0.75), 0.35), cNear = mix(uHor, vec3(0.33, 0.48, 0.34) * (1.0 - uNight * 0.8), 0.48);
          if (el < far) col = mix(cFar, uHor, smoothstep(far - 0.06, far, el) * 0.25);
          if (el < near) col = mix(cNear, cFar, smoothstep(near - 0.05, near, el) * 0.3);
          col = mix(col, uHor, smoothstep(-0.01, -0.12, el));
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }` });
    const dome = this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), m);
    dome.renderOrder = 3.5; dome.frustumCulled = false; dome.matrixAutoUpdate = true;
    dome.onBeforeRender = (r, sc, cam) => { dome.position.copy(cam.position); dome.updateMatrixWorld(); };
    this.scene.add(dome);
  }

  setTime(hour, focus) {
    const { a, b, k } = keyAt(SKY, hour), s = this.scene;
    s.background.set(a[1]).lerp(_c2.set(b[1]), k);
    s.fog.color.set(a[2]).lerp(_c2.set(b[2]), k);
    this.sun.color.set(a[3]).lerp(_c2.set(b[3]), k);
    const stm = this.storm || 0; s.background.lerp(_c2.set(0x566270), stm * 0.85); s.fog.color.lerp(_c2.set(0x66727f), stm * 0.85);
    // el humo se ve en el horizonte y arriba de la central térmica: cerca de Capi los colores quedan limpios (antes un velo gris tapaba todo)
    const smg = this.smogOn ? (this.smog || 0) : 0; _c4.copy(s.fog.color); s.fog.color.lerp(_c2.set(0x9a8f7c), smg * 0.6); s.background.lerp(_c2.set(0x9a9488), smg * 0.5); s.fog.near = lerp(180, 125, smg); s.fog.far = lerp(720, 520, smg);
    const mst = this.mist || 0; s.fog.color.lerp(_c2.set(0xdfe7ec), mst * 0.45); s.background.lerp(_c2.set(0xcfdbe4), mst * 0.25); s.fog.near = Math.min(s.fog.near, lerp(180, 100, mst)); s.fog.far = Math.min(s.fog.far, lerp(720, 540, mst));
    const sInt = lerp(a[4], b[4], k) * (1 - 0.82 * stm) * (1 - 0.05 * smg), hInt = lerp(a[5], b[5], k) * (1 - 0.3 * stm) + (this.flash || 0) * 4;
    this.hemi.intensity = hInt; this.hemi.color.copy(_c4).lerp(_c2.set(0xffffff), 0.35 - 0.17 * this.night);
    this.hemi.groundColor.set(0xa8977a).lerp(_c2.set(0x7f8a90), stm * 0.8).lerp(_c2.set(0x2a3560), this.night);   // el rebote del suelo iluminado: tibio de día, azulado de noche
    const ang = Math.PI * (hour - 6) / 12, el = Math.sin(ang);
    const sd = _p.set(Math.cos(ang), el, -0.45).normalize();
    this.sunDisc.position.copy(focus).addScaledVector(sd, 760); this.sunDisc.visible = el > -0.12;
    const mang = ang + Math.PI; const md = _s.set(Math.cos(mang) * 0.8, Math.sin(mang) * 0.8 + 0.15, 0.5).normalize();
    this.moonDisc.position.copy(focus).addScaledVector(md, 760); this.moonDisc.visible = md.y > -0.05;
    const day = el > 0.1;
    // la dirección de la luz avanza de a pasos chicos (medio grado): si giraba un poquito en cada cuadro, las sombras temblaban
    const qa = Math.PI * (Math.round((hour - 6) * 30) / 30) / 12, qd = _q2v.set(Math.cos(qa), Math.sin(qa), -0.45).normalize();
    if (day) this.sunDir.copy(qd); else this.sunDir.set(-0.35, 0.8, 0.45).normalize();
    // cerca del horizonte la luz baja para ocultar el relevo sol/luna
    const hz = smooth(0.02, 0.22, Math.abs(el - 0.1));
    this.sun.intensity = sInt * lerp(0.35, 1, hz);
    const half = Math.ceil(clamp((this.zoom || 60) * 0.95, 70, 165) / 16) * 16, sc = this.sun.shadow.camera;   // tamaño en escalones
    if (sc.right !== half) { sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.updateProjectionMatrix(); }
    // la caja de la sombra se corre de a un píxel del mapa de sombras, nunca en fracciones: así los bordes no «nadan» al moverse la cámara
    const texel = 2 * half / this.sun.shadow.mapSize.x, fw = _sf.copy(this.sunDir).negate(), rt = _sr.crossVectors(_sUp, fw).normalize(), up = _su.crossVectors(fw, rt);
    const fr = Math.round(focus.dot(rt) / texel) * texel, fu = Math.round(focus.dot(up) / texel) * texel, ff = focus.dot(fw);
    const snap = _sp.copy(rt).multiplyScalar(fr).addScaledVector(up, fu).addScaledVector(fw, ff);
    this.sun.target.position.copy(snap);
    this.sun.position.copy(snap).addScaledVector(this.sunDir, 200);
    this.stars.material.opacity = this.night * 0.9; this.stars.position.copy(focus);
    const lst = (hour + 8) % 24;   // cielo de fines del verano: la Cruz sube por el sudeste al anochecer
    for (const sp of this.crux) { const d = skyDir(sp.userData.ra, sp.userData.dec, lst, _s2); sp.position.copy(focus).addScaledVector(d, 850); sp.material.opacity = this.night * smooth(0.02, 0.12, d.y) * (1 - 0.8 * stm); sp.visible = sp.material.opacity > 0.01; }
    const u = this.waterMat.uniforms;
    // de noche el brillo del agua sigue a la luna visible
    u.uSunDir.value.copy(day || md.y < 0.08 ? this.sunDir : md); u.uSunColor.value.copy(this.sun.color).multiplyScalar(day ? 1 : 0.85);
    u.uSky.value.copy(s.fog.color); u.uTop.value.copy(s.background); u.uLight.value = lerp(1, 0.34, this.night) * (1 - 0.42 * stm);
    this.cloudMat.color.set(0xffffff).lerp(_c2.set(0x39456e), this.night * 0.85);
    if (hour > 17.4 && hour < 19.4) this.cloudMat.color.lerp(_c2.set(0xffb27a), 0.5 * (1 - Math.abs(hour - 18.4)));
    this.cloudMat.color.lerp(_c2.set(0x55606c), stm * 0.8);
    if (this.skyU) { const U = this.skyU; U.uTop.value.copy(s.background); U.uHor.value.copy(s.fog.color); U.uSunDir.value.copy(el > -0.1 ? this.sunDisc.position : this.moonDisc.position).sub(focus).normalize(); U.uSunCol.value.copy(this.sun.color).multiplyScalar(el > -0.1 ? 1 : 0.25);
      U.uCloud.value.copy(this.cloudMat.color); U.uNight.value = this.night; U.uStorm.value = stm; U.uTime.value = performance.now() / 1000; }
  }

  // ---------- Carreteras: cinta apoyada en el relieve ----------
  road(pts, width, color, lift = 0.07) {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'catmullrom', 0.5);
    const len = curve.getLength(), n = Math.max(2, Math.ceil(len / 1.4)), P = [], line = [];
    for (let i = 0; i <= n; i++) {
      const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n), nx = -t.z, nz = t.x, hw = width / 2;
      const lx = p.x + nx * hw, lz = p.z + nz * hw, rx = p.x - nx * hw, rz = p.z - nz * hw;
      const y = Math.max(this.terrainAt(lx, lz), this.terrainAt(rx, rz), this.terrainAt(p.x, p.z)) + lift;
      P.push([lx, y, lz, rx, y, rz]); line.push([p.x, p.z]);
    }
    const v = [];
    for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1]; v.push(a[0], a[1], a[2], b[3], b[4], b[5], a[3], a[4], a[5], a[0], a[1], a[2], b[0], b[1], b[2], b[3], b[4], b[5]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    const nn = new Float32Array(v.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
    this.batch.list.push(paint(g, color, 0)); this.roads.push(line);
    return line;
  }
  nearRoad(x, z, d) { for (const l of this.roads) if (distPoly(x, z, l) < d) return true; return false; }

  tree(type, x, z, s = 1, y = null) { if (this.clear && this.clear.some(c => x > c[0] && x < c[1] && z > c[2] && z < c[3])) return; if (type !== 'bush' && this.trees.some(t => t.type !== 'bush' && Math.abs(t.x - x) < 0.8 && Math.abs(t.z - z) < 0.8)) return; /* dos troncos en el mismo lugar se ven encimados */ if (y == null) { const g = this.groundAt(x, z); if (g < waterAt(x, z) + 0.15) return; let lo = 1e9, hi = -1e9; for (const [dx, dz] of [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) { const h = this.groundAt(x + dx, z + dz); lo = Math.min(lo, h); hi = Math.max(hi, h); } if (hi - lo > 0.9) return; }   /* ni en el agua ni colgando de una barranca */ this.trees.push({ type, x, z, s, y: y == null ? this.groundAt(x, z) : y }); }
  lamp(x, z, ry = 0, y = null) { this.lamps.push({ x, z, ry, y: y == null ? this.groundAt(x, z) : y }); }

  // Consola de nodo + marcador flotante de interacción
  addInter(id, x, z, o = {}) {
    const y = o.y != null ? o.y : this.groundAt(x, z), ry = o.ry || 0, b = this.batch;
    if (o.console !== false) {
      b.boxB(x, y, z, 0.9, 1.0, 0.6, C.steelD, ry); b.boxB(x, y + 1.0, z, 1.1, 0.12, 0.8, C.yellow, ry);
      const s = Math.sin(ry), c = Math.cos(ry);
      this.screenBatch.box(x + s * 0.12, y + 1.42, z + c * 0.12, 0.95, 0.62, 0.08, 0xffffff, ry, -0.45);
      b.box(x - s * 0.02, y + 1.38, z - c * 0.02, 1.08, 0.78, 0.14, C.steelD, ry, -0.45);
      this.addCircle(x, z, 0.55);
    }
    const g = new THREE.Group(); g.position.set(x, y + (o.h || 3.2), z);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }));
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 4), new THREE.MeshBasicMaterial({ color: 0xffd23f, fog: false })); arrow.rotation.x = Math.PI; arrow.position.y = 1.3;
    if (!this.tagMat) {   // globito «¡!» para lo que todavía no se miró (se dibuja una sola vez y lo comparten todos)
      const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
      x.fillStyle = '#57e389'; x.strokeStyle = '#0f2140'; x.lineWidth = 5; x.beginPath(); x.moveTo(14, 6); x.lineTo(50, 6); x.quadraticCurveTo(58, 6, 58, 14); x.lineTo(58, 36); x.quadraticCurveTo(58, 44, 50, 44); x.lineTo(30, 44); x.lineTo(20, 56); x.lineTo(21, 44); x.lineTo(14, 44); x.quadraticCurveTo(6, 44, 6, 36); x.lineTo(6, 14); x.quadraticCurveTo(6, 6, 14, 6); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#0f2140'; x.font = '900 32px Nunito, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('!', 32, 26);
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; this.tagMat = new THREE.SpriteMaterial({ map: tx, fog: false, transparent: true, depthWrite: false });
    }
    const tag = new THREE.Sprite(this.tagMat); tag.scale.setScalar(0.95); tag.position.y = 0.95; tag.visible = false;
    g.add(gem, arrow, tag); this.scene.add(g);
    const it = { id, x, y, z, r: o.r || 3.4, group: g, gem, arrow, tag, state: 'locked', target: false, label: '', seen: false, seenLabel: null, baseY: y + (o.h || 3.2), phase: this.rand() * 6 };
    this.inter[id] = it; this.interList.push(it);
    return it;
  }

  // Fusiona un lote por sectores de 60 m; las piezas muy largas (rutas, cables) van juntas en una malla aparte
  sectors(batch, mat, shadow = true, S = 60) {
    const cells = new Map();
    for (const g of batch.list) {
      if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, big = b.max.x - b.min.x > S || b.max.z - b.min.z > S;
      const k = big ? 'largas' : Math.floor((b.min.x + b.max.x) / 2 / S) + ',' + Math.floor((b.min.z + b.max.z) / 2 / S);
      if (!cells.has(k)) cells.set(k, new Batch()); cells.get(k).list.push(g);
    }
    batch.list = [];
    for (const c of cells.values()) { const m = c.mesh(mat); soldar(m.geometry); if (shadow) m.castShadow = m.receiveShadow = true; this.scene.add(m); if (mat === this.mats.city) (this.cityM = this.cityM || []).push(m); }
  }
  // ---------- Cierre: fusiona lotes y crea instancias ----------
  finalize() {
    const s = this.scene, M = this.mats;
    // Detalles (puertas, aberturas, ventanales) que quedaron en el lote común pero están pegados a un edificio que la cámara
    // puede cortar: pasan al lote de la ciudad, así el corte no deja piezas flotando en el aire
    this.batch.list = this.batch.list.filter(g => {
      if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; if (b.max.y < 2.6) return true;
      for (const o of this.occ) if (b.min.x >= o.x0 - 0.7 && b.max.x <= o.x1 + 0.7 && b.min.z >= o.z0 - 0.7 && b.max.z <= o.z1 + 0.7 && b.min.y < o.y1) { this.cityBatch.list.push(g); return false; }
      return true;
    });
    M.glass.clippingPlanes = this.clip; M.glass.clipIntersection = true;
    this.sectors(this.batch, M.solid);   // en sectores: lo que queda fuera de cuadro (o de la sombra) no se dibuja
    for (const pb of [this.pBatch, this.nBatch]) if (pb) {   // la ampliación, en trozos de 90 m: lo que queda fuera de cuadro (o de la sombra) no se dibuja
      const cells = new Map();
      for (const g of pb.list) { if (!g.boundingBox) g.computeBoundingBox(); const c = g.boundingBox.getCenter(_p), k = Math.floor(c.x / 90) + ',' + Math.floor(c.z / 90); if (!cells.has(k)) cells.set(k, new Batch()); cells.get(k).list.push(g); }
      for (const cb of cells.values()) { const pm = cb.mesh(M.solid); soldar(pm.geometry); pm.castShadow = true; pm.receiveShadow = true; s.add(pm); }
      pb.list = [];
    }
    this.sectors(this.cityBatch, M.city);
    this.winBatch.forEach((b, i) => this.sectors(b, M.win[i], false));
    const gl = this.glassBatch.mesh(M.glass); if (gl) { gl.renderOrder = 6; s.add(gl); }
    const sc = this.screenBatch.mesh(M.screen); if (sc) s.add(sc);

    // Ningún árbol adentro de un edificio (se cuelan cuando un edificio nuevo ocupa una manzana o un claro)
    { const gone = [], inB = t => this.boxes.some(b => t.x > b.x0 + 0.05 && t.x < b.x1 - 0.05 && t.z > b.z0 + 0.05 && t.z < b.z1 - 0.05 && b.top > (t.y || 0) + 1.5);
      const keep = list => list.filter(t => { if (t.type !== 'bush' && inB(t)) { gone.push(t); return false; } return true; });
      this.trees = keep(this.trees); if (this.treesNew) this.treesNew = keep(this.treesNew);
      if (gone.length) this.circles = this.circles.filter(c => !gone.some(t => Math.abs(t.x - c.x) < 1e-6 && Math.abs(t.z - c.z) < 1e-6)); }
    // sin árboles sobre la vía ni en el área de la estación
    { const rn = {}, on = (x, z, m) => railNear(x, z, rn).d < m || (x > -86 && x < -64 && z > 92 && z < 164) || !!(this.noTrees && this.noTrees.some(r => x > r[0] && x < r[1] && z > r[2] && z < r[3])); const pared = t => t.type !== 'bush' && this.boxes.some(b => { const m = t.type === 'palm' ? 0.9 : 0.6; return t.x > b.x0 - m && t.x < b.x1 + m && t.z > b.z0 - m && t.z < b.z1 + m && b.top > (t.y || 0) + 1.5; });   /* ni copas metidas en paredes y techos */ const sacar = this.trees.filter(pared); this.trees = this.trees.filter(t => !on(t.x, t.z, 3) && !pared(t)); if (sacar.length) this.circles = this.circles.filter(c => !sacar.some(t => Math.abs(t.x - c.x) < 1e-6 && Math.abs(t.z - c.z) < 1e-6)); if (this.treesNew) this.treesNew = this.treesNew.filter(t => !on(t.x, t.z, 3)); this.circles = this.circles.filter(c => !c.tree || !on(c.x, c.z, 2.2)); }
    // Árboles (InstancedMesh): troncos, copas y penachos de palmera
    // choque de los árboles, con la lista definitiva (también los que se agregan sin pasar por tree()): tronco o copa baja
    this.circles = this.circles.filter(c => !c.tree);
    for (const t of this.trees.concat(this.treesNew || [])) { const r = treeR(t.type, t.s || 1); if (r > 0) this.circles.push(t.type === 'bush' ? { x: t.x, z: t.z, r, tree: true, y: t.y || 0, h: 1.15 * (t.s || 1) } : { x: t.x, z: t.z, r, tree: true }); }
    { const cells = new Map(); for (const t of this.trees.concat(this.treesNew || [])) { const k = Math.floor(t.x / 90) + ',' + Math.floor(t.z / 90); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); }
      for (const list of cells.values()) for (const m of this.plantTrees(list)) { m.frustumCulled = true; m.computeBoundingSphere(); } }
    for (const f of this.alFinal) f();   // lo que necesita saber dónde quedó todo lo demás
    const fl = this.treeMats.fl;

    // Farolas LED
    const poles = [], heads = [], bulbs = [], pools = [];
    for (const l of this.lamps) {
      const sx = Math.sin(l.ry), cz = Math.cos(l.ry);
      poles.push({ x: l.x, y: l.y + 2.1, z: l.z, sx: 0.09, sy: 4.2, sz: 0.09, c: 0x3d4650, ry: 0 });
      this.circles.push({ x: l.x, z: l.z, r: 0.12 });   // el poste del farol
      heads.push({ x: l.x + sx * 0.5, y: l.y + 4.2, z: l.z + cz * 0.5, sx: 0.32, sy: 0.12, sz: 1.2, c: 0x3d4650, ry: l.ry });
      bulbs.push({ x: l.x + sx * 0.9, y: l.y + 4.08, z: l.z + cz * 0.9, sx: 0.2, sy: 0.1, sz: 0.3, c: 0xffffff, ry: l.ry });
      pools.push({ x: l.x + sx * 0.9, y: l.y + 0.09, z: l.z + cz * 0.9, sx: 9, sy: 1, sz: 9, c: 0xffffff, ry: 0 });
    }
    this.instanced(new THREE.CylinderGeometry(1, 1, 1, 6), fl, poles);
    this.instanced(new THREE.BoxGeometry(1, 1, 1), fl, heads);
    this.instanced(new THREE.BoxGeometry(1, 1, 1), M.bulb, bulbs, 0, false);
    bakeLamps(this.lamps, B, 8.5, (x, z) => { const y = this.waterAt(x, z), h = this.terrainAt(x, z) - y; return [clamp(0.72 - h * 0.16, 0, 1) * (h < 6 ? 1 : 0), y]; });
    const pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2);
    const pm = this.instanced(pg, M.pool, pools, 0, false); if (pm) pm.renderOrder = 7;

    // Viviendas repetitivas
    const body = [], roof = [];
    for (const h of this.houses) {
      body.push({ x: h.x, y: h.y + h.h / 2, z: h.z, sx: h.w, sy: h.h, sz: h.d, c: h.c, ry: h.ry });
      roof.push({ x: h.x, y: h.y + h.h + h.rh / 2, z: h.z, sx: h.w * 0.78, sy: h.rh, sz: h.d * 0.78, c: h.rc, ry: h.ry + Math.PI / 4 });
    }
    this.instanced(new THREE.BoxGeometry(1, 1, 1), fl, body);
    this.instanced(new THREE.CylinderGeometry(0.02, 1, 1, 4), fl, roof);
  }
  // Árboles con instancias (troncos, copas y penachos); también lo usan los destinos de la Gira, con los mismos materiales
  plantTrees(trees) {
    if (!this.treeMats) this.treeMats = {
      fl: painted(new THREE.MeshStandardMaterial({ flatShading: true, roughness: 1 }), 'fl'),
      flC: windSway(new THREE.MeshStandardMaterial({ roughness: 1 }), this.windU, 0.4, false, 'leaf'),
      flT: trunkMat(),
      flN: windSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), this.windU, 0.4, false, 'leaf'),   // copas detalladas, de cerca
      flP: windSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), this.windU, 0.4, false),              // flores y naranjas
      flF: windSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide }), this.windU, 0.38, true) };
    if (!this.follaje) { this.follaje = new Follaje(this); this.follaje.build(this.treeMats.flN); this.trunkGeo = troncoGeo(); this.palmGeo = [palmaGeo(5), palmaGeo(9)].map(soldar); this.florGeo = soldar(racimosGeo(3, 46, 0.135)); this.frutaGeo = soldar(racimosGeo(8, 15, 0.085, 1, -0.6)); }
    const out = [], trunk = [], crown = [], frond = [[], []], flor = [], fruta = [];
    for (const t of trees) {
      const d = TREE[t.type], sc2 = t.s;
      if (d.th) trunk.push({ x: t.x, y: t.y + d.th * sc2 / 2, z: t.z, sx: d.tr * sc2, sy: d.th * sc2, sz: d.tr * sc2, c: d.tc, ry: 0 });
      if (d.crowns) for (const cr of d.crowns) {
        const o = { x: t.x + (this.rand() - 0.5) * 0.3, y: t.y + d.th * sc2 * cr[0] + (d.th ? 0 : 0.4), z: t.z + (this.rand() - 0.5) * 0.3, sx: cr[1] * sc2, sy: cr[2] * sc2, sz: cr[1] * sc2, c: cr[3], ry: this.rand() * 6 };
        if (cr[3] === 0xe2383f) { const m = crown[crown.length - 1]; flor.push({ ...m, sx: m.sx * 1.02, sy: m.sy * 1.02, sz: m.sz * 1.02, c: cr[3] }); }   // el ceibo florece por toda la copa
        else { crown.push(o); if (t.type === 'naranjo') fruta.push({ ...o, c: 0xff8a1f }); }
      }
      if (d.frond) frond[frond[0].length > frond[1].length ? 1 : 0].push({ x: t.x, y: t.y + d.th * sc2, z: t.z, sx: d.frond * sc2, sy: d.frond * sc2, sz: d.frond * sc2, c: d.fc, ry: this.rand() * 6 });
    }
    const { fl, flC, flF } = this.treeMats;
    out.push(this.instanced(this.trunkGeo, this.treeMats.flT, trunk));
    if (!this.crownGeo) { const cg = new THREE.IcosahedronGeometry(1, 1), p = cg.attributes.position, h = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (h(Math.round(x * 50), Math.round(y * 50), Math.round(z * 50)) - 0.5) * 0.34; p.setXYZ(i, x * k, y * k * (y < -0.5 ? 0.8 : 1), z * k); }
      cg.deleteAttribute('normal'); cg.deleteAttribute('uv'); const cs = mergeVertices(cg, 1e-4); cs.computeVertexNormals(); this.crownGeo = cs; }   // copa redonda y suave, sin facetas
    const cm = this.instanced(this.crownGeo, flC, crown, 0.08); out.push(cm); if (cm) this.follaje.add(cm);
    const fm = this.instanced(this.florGeo, this.treeMats.flP, flor, 0.05, false); if (fm) { out.push(fm); fm.receiveShadow = true; } const fr = this.instanced(this.frutaGeo, this.treeMats.flP, fruta, 0.04, false); if (fr) { out.push(fr); fr.receiveShadow = true; }
    this.bloom = this.bloom || []; for (const [mm, list, col] of [[cm, crown, 0x8f7fd6], [fm, flor, 0xe2383f]]) if (mm) list.forEach((o, i) => { if (o.c === col) { const c0 = new THREE.Color(); mm.getColorAt(i, c0); this.bloom.push({ m: mm, i, c0, jaca: col === 0x8f7fd6 }); } });
    frond.forEach((l, i) => out.push(this.instanced(this.palmGeo[i], flF, l, 0.05)));
    return out.filter(Boolean);
  }
  // Estaciones del año: los ceibos florecen de octubre a febrero y los jacarandás de octubre a diciembre; fuera de esa época, hojas verdes
  setBloom(ceibo, jaca) {
    const key = ceibo + '' + jaca; if (key === this._bloom || !this.bloom) return; this._bloom = key; const g = new THREE.Color(0x4c9442), set = new Set();
    for (const b of this.bloom) { const on = b.jaca ? jaca : ceibo; b.m.setColorAt(b.i, on ? b.c0 : g); set.add(b.m); }
    set.forEach(m => { m.instanceColor.needsUpdate = true; }); if (this.follaje) this.follaje.dirty = true;
  }
  instanced(geo, mat, list, jitter = 0, shadow = true) {
    if (!list.length) return null;
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((o, i) => {
      _m.compose(_p.set(o.x, o.y, o.z), _q.setFromEuler(_e.set(0, o.ry || 0, 0)), _s.set(o.sx, o.sy, o.sz)); m.setMatrixAt(i, _m);
      _c.set(o.c); if (jitter) _c.offsetHSL((this.rand() - 0.5) * 0.02, 0, (this.rand() - 0.5) * jitter); m.setColorAt(i, _c);
    });
    m.castShadow = shadow; m.receiveShadow = shadow; m.frustumCulled = false; this.scene.add(m);
    return m;
  }

  // amount 0..1: baja el plano horizontal hasta la altura de Capi dentro de un corredor hacia la cámara
  setCutaway(amount, p, yaw) {
    const c = this.clip, rx = Math.cos(yaw), rz = -Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw), W = 7;
    const on = amount > 0.002; if (on !== this.cortada) { this.cortada = on; for (const m of this.cityM) m.material = on ? this.mats.cityCut : this.mats.city; }
    c[0].constant = lerp(80, p.y + 1.2, amount);
    c[1].normal.set(rx, 0, rz); c[1].constant = -(rx * p.x + rz * p.z + W);
    c[2].normal.set(-rx, 0, -rz); c[2].constant = rx * p.x + rz * p.z - W;
    c[3].normal.set(-fx, 0, -fz); c[3].constant = fx * p.x + fz * p.z + 0.9;
  }

  // cuánta luz se ve en el aire: mucho sol bajo, poco al mediodía; con el piso mojado, después de la lluvia, más (aire.js)
  airea(h) {
    const o = this.aireO || (this.aireO = { sun: this.sun, solC: new THREE.Color(), nieC: new THREE.Color() }), st = this.storm || 0, bajo = Math.max(smooth(6.1, 6.9, h) * (1 - smooth(7.6, 10, h)), smooth(15.6, 18, h) * (1 - smooth(18.9, 19.3, h))), dia = smooth(7, 9, h) * (1 - smooth(16.5, 18, h));
    o.sol = (0.03 * bajo + 0.012 * clamp(this.wet * 1.4, 0, 1) * dia) * (1 - st); o.solC.copy(this.sun.color).multiplyScalar(this.sun.intensity / 3); o.luz = lampU.uLampK.value * 0.11; o.nie = this.mist * 0.2; o.nieC.copy(this.scene.fog.color).lerp(_c2.set(0xffffff), 0.35).multiplyScalar(0.42); o.t = this.time; o.max = 190; return o;
  }
  // ---------- Actualización por cuadro ----------
  update(dt, st) {
    this.time += dt; this.night = st.night; this.zoom = st.zoom; this.smogOn = !st.demo;
    this.waterMat.uniforms.uTime.value = this.time;
    // Temporal: con nubosidad alta el cielo se cierra, llueve y caen rayos
    this.storm = smooth(0.45, 0.9, st.grid.cloud); this.flash = Math.max(0, (this.flash || 0) - dt * 5);
    this.wet = Math.max(this.storm * 1.2, this.wet - dt / 75); this.cloudU.uWet.value = clamp(this.wet, 0, 1); if (this.puddles) { this.puddles.visible = this.wet > 0.03; const pm = this.puddles.material; pm.opacity = clamp(this.wet, 0, 1) * 0.72; pm.color.copy(this.scene.background).lerp(_c2.set(0x1d2630), 0.35 + 0.4 * this.night); }
    this.updateRain(dt, st);
    if (this.storm > 0.25) {
      this.boltT = (this.boltT == null ? 4 : this.boltT) - dt;
      if (this.storm > 0.6 && this.boltT <= 0) { this.boltT = 5 + Math.random() * 7; this.flash = 1; if (st.audio) setTimeout(() => st.audio.thunder(), 350); }
    }
    // neblina de la mañana: aparece antes del amanecer y se levanta a media mañana
    this.mist = smooth(4.6, 6.2, st.hour) * (1 - smooth(8.6, 10.4, st.hour)) * (1 - this.storm);
    this.setTime(st.hour, st.focus);
    const M = this.mats, n = this.night;
    // Parpadeo de barrios cuando cae la frecuencia
    const flick = st.grid.freq < 49.4 ? (Math.sin(this.time * 37) > 0.2 ? 0.25 : 1) : 1;
    for (let i = 0; i < 3; i++) {
      this.power[i] = lerp(this.power[i], st.barrios[i] ? 1 : 0, Math.min(1, dt * 2));
      // las ventanas se encienden por barrios a medida que cae la noche
      M.win[i].emissiveIntensity = this.power[i] * (0.18 + 2.2 * clamp(n * 1.8 - i * 0.4, 0, 1)) * flick;
    }
    this.winU.uLit.value = this.litAt(st.hour); this.winU.uTime.value = this.time;
    { const W = this.windU, G = st.grid; W.uTime.value = this.time; W.uWind.value = damp(W.uWind.value, clamp(G.wind, 0, 1.2) * (1 + 0.6 * this.storm), 1.5, dt); W.uWindDir.value.set(Math.cos(G.windDir), Math.sin(G.windDir)); this.waterMat.uniforms.uWave.value = 0.55 + W.uWind.value * 1.1; }
    M.bulb.emissiveIntensity = n * 5 * flick; M.pool.opacity = n * 0.12 * flick; lampU.uLampK.value = n * 1.25 * flick; M.wash.opacity = smooth(0.25, 0.8, n) * 0.6; for (const m of this.washes) m.visible = M.wash.opacity > 0.004;
    M.beacon.emissiveIntensity = n > 0.2 ? (Math.sin(this.time * 3.2) > 0 ? 3 : 0.1) : 0.2;
    M.screen.emissiveIntensity = 0.9 + 0.3 * Math.sin(this.time * 5);
    { const sd = this.sunDir, el = this.sunDisc.visible ? sd.y : 0, k = 0.3 * smooth(0.12, 0.4, el) * (1 - 0.85 * this.storm), U = this.cloudU;
      U.uCSk.value = k; if (k > 0.001) this.clouds.forEach((c, i) => { const h = (c.position.y - 2) / Math.max(0.2, sd.y); U.uCS.value[i].set(c.position.x - sd.x * h, c.position.z - sd.z * h, c.userData.r[0], c.userData.r[1]); }); }
    for (const c of this.clouds) {
      // las nubes se aclaran si se interponen entre la cámara y Capi
      const ax = st.focus.x - st.cam.x, ay = st.focus.y - st.cam.y, az = st.focus.z - st.cam.z, px = c.position.x - st.cam.x, py = c.position.y - st.cam.y, pz = c.position.z - st.cam.z;
      const t = clamp((px * ax + py * ay + pz * az) / (ax * ax + ay * ay + az * az), 0, 1), d = Math.hypot(px - ax * t, py - ay * t, pz - az * t);
      // y se desvanecen del todo si la cámara les pasa cerca (si no, una nube a medio aclarar se ve como una lámina de vidrio)
      const near = smooth(28, 70, Math.hypot(px, py, pz)), op = Math.min(lerp(0, 0.94, smooth(16, 42, d)), 0.94 * near);
      c.material.color.copy(this.cloudMat.color); c.material.opacity = lerp(c.material.opacity, op, Math.min(1, dt * 4)); c.material.depthWrite = c.material.opacity > 0.9; c.visible = c.material.opacity > 0.02;
      c.position.x += (1.2 + st.grid.wind * 4) * dt * Math.cos(st.grid.windDir); c.position.z += (1.2 + st.grid.wind * 4) * dt * Math.sin(st.grid.windDir) * 0.4; if (c.position.x > B.maxX + 30) c.position.x = B.minX - 30; if (c.position.z > B.maxZ + 20) c.position.z = B.minZ - 20; }
    for (const it of this.interList) {
      const g = it.group; g.visible = it.state !== 'locked' && it.state !== 'hidden' && !st.cine && !st.charla;   // de cerca, los carteles taparían las caras
      if (!g.visible) continue;
      // estado del marcador: objetivo de la misión (dorado, con flecha), pendiente (rojo), nuevo para ver (verde con globito),
      // ya visto (chiquito y azulado) o todavía sin poder usarse (gris)
      const need = it.state === 'need', tgt = it.target, off = it.state === 'off', seen = !tgt && !need && !off && it.seen && it.seenLabel === it.label;
      it.gem.material.color.set(tgt ? 0xffd23f : need ? 0xff4d4d : off ? 0x9aa7bd : seen ? 0x7fa6d6 : 0x57e389);
      it.gem.rotation.y += dt * (tgt || need ? 4 : seen ? 0.6 : 1.2); const sc = tgt ? 1.35 + 0.25 * Math.sin(this.time * 8) : need ? 1.25 + 0.25 * Math.sin(this.time * 8) : seen ? 0.42 : off ? 0.55 : 0.7; it.gem.scale.setScalar(sc);
      it.tag.visible = !tgt && !need && !off && !seen; if (it.tag.visible) it.tag.position.y = 0.95 + Math.sin(this.time * 3 + it.phase) * 0.08;
      g.position.y = it.baseY + Math.sin(this.time * 2.5 + it.phase) * 0.18;
      it.arrow.visible = it.target; if (it.target) { it.arrow.position.y = 1.5 + Math.abs(Math.sin(this.time * 4)) * 0.6; it.arrow.rotation.y += dt * 3; }
    }
    for (const u of this.updaters) u(dt, st);
  }
}

// Vista desplazada del mundo: un sector se arma con sus coordenadas de siempre (locales) y queda ubicado en otro lugar del mapa.
// Lotes, colisiones, plataformas, consolas, árboles, farolas, caminos y mallas sueltas reciben el corrimiento (dx, dz).
export function offsetWorld(w, dx, dz) {
  const ob = base => { const o = Object.create(base); o.add = function (geo, color, x, y, z, ...r) { Batch.prototype.add.call(base, geo, color, x + dx, y, z + dz, ...r); return o; }; return o; };
  const group = new THREE.Group(); group.position.set(dx, 0, dz); w.scene.add(group);
  const over = {
    dx, dz, scene: group,
    batch: ob(w.batch), cityBatch: ob(w.cityBatch), glassBatch: ob(w.glassBatch), screenBatch: ob(w.screenBatch), winBatch: w.winBatch.map(ob),
    terrainAt: (x, z) => w.terrainAt(x + dx, z + dz), groundAt: (x, z, y) => w.groundAt(x + dx, z + dz, y), waterAt: (x, z) => w.waterAt(x + dx, z + dz),
    addPlatform: (x0, x1, z0, z1, top) => w.addPlatform(x0 + dx, x1 + dx, z0 + dz, z1 + dz, typeof top === 'function' ? (x, z) => top(x - dx, z - dz) : top),
    addSolid: (x0, x1, z0, z1, top, walk) => w.addSolid(x0 + dx, x1 + dx, z0 + dz, z1 + dz, top, walk),
    addCircle: (x, z, r) => w.addCircle(x + dx, z + dz, r),
    addOcc: (x0, x1, z0, z1, y1) => w.addOcc(x0 + dx, x1 + dx, z0 + dz, z1 + dz, y1),
    addInter: (id, x, z, o) => w.addInter(id, x + dx, z + dz, o),
    tree: (type, x, z, s, y) => w.tree(type, x + dx, z + dz, s, y),
    lamp: (x, z, ry, y) => w.lamp(x + dx, z + dz, ry, y),
    road: (pts, width, color, lift) => w.road(pts.map(p => [p[0] + dx, p[1] + dz]), width, color, lift),
    nearRoad: (x, z, d) => w.nearRoad(x + dx, z + dz, d),
    trees: { push: (...a) => a.forEach(t => w.trees.push({ ...t, x: t.x + dx, z: t.z + dz })) },
    houses: { push: (...a) => a.forEach(h => w.houses.push({ ...h, x: h.x + dx, z: h.z + dz })) },
    lamps: { push: (...a) => a.forEach(l => w.lamps.push({ ...l, x: l.x + dx, z: l.z + dz })) }
  };
  return new Proxy(w, { get: (t, k) => (k in over ? over[k] : t[k]), set: (t, k, v) => { t[k] = v; return true; } });
}

// Color del suelo por zona, altura y pendiente.
const cA = new THREE.Color(), cB = new THREE.Color();
// Viento visible: las copas y las hojas de palmera se mecen; arriba más que abajo, cada árbol a su ritmo y con ráfagas
// Lo que queda pegado a la cámara (hojas y troncos) se desvanece en trama, para que no tape a Capi. Usa vCd: distancia a la cámara
function fadeNear(sh) {
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCd;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (vCd < 6.0) { float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (ign > smoothstep(2.5, 6.0, vCd)) discard; }`);
}
function trunkMat() {
  const m = new THREE.MeshStandardMaterial({ flatShading: true, roughness: 1 });
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vCd;').replace('#include <project_vertex>', '#include <project_vertex>\nvCd = -mvPosition.z;'); fadeNear(sh); paintShader(sh, 'city'); };
  m.customProgramCacheKey = () => 'tronco'; return m;
}
export function windSway(m, U, amp, radial, paint) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uWind = U.uWind; sh.uniforms.uWindDir = U.uWindDir; sh.uniforms.uTime = U.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vCd; uniform float uWind; uniform vec2 uWindDir; uniform float uTime;').replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
        vec3 ip = instanceMatrix[3].xyz; float ph = dot(ip.xz, vec2(0.21, 0.17));
        float hg = ${radial ? 'clamp(length(transformed.xz), 0.0, 1.0)' : 'clamp(transformed.y * 0.5 + 0.5, 0.0, 1.0)'};
        float gust = 0.55 + 0.45 * sin(uTime * 0.37 + ip.x * 0.013 + ip.z * 0.007);
        float sw = (sin(uTime * (0.9 + uWind * 1.1) + ph) * 0.7 + sin(uTime * 1.9 + ph * 1.7) * 0.1) * uWind * gust;   // vaivén lento, sin temblequeo
        mvPosition.xz += uWindDir * (sw + uWind * 0.3 * gust) * hg * ${amp.toFixed(2)};
        mvPosition.y -= abs(sw) * 0.07 * hg;
      #endif
      mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition; vCd = -mvPosition.z;`);
    fadeNear(sh);
    if (paint) paintShader(sh, paint); else if (radial) lampShader(sh);
  };
  m.customProgramCacheKey = () => 'windSway-' + amp + radial + (paint || ''); return m;
}

// Sombras de nubes: cada nube oscurece un óvalo suave del suelo, proyectado según la posición del sol
// Material común con la pintura de 64 bits y sin otros agregados
function painted(m, key) { m.onBeforeCompile = sh => paintShader(sh, 'city'); m.customProgramCacheKey = () => 'painted-' + key; return m; }
function cloudShade(m, U, key) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uCS = U.uCS; sh.uniforms.uCSk = U.uCSk; sh.uniforms.uCSn = U.uCSn; sh.uniforms.uWet = U.uWet; sh.uniforms.uFrost = U.uFrost; const wetOn = key !== 'terrain';
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCsW; varying float vUpN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCsW = (modelMatrix * vec4(transformed, 1.0)).xz; vUpN = normalize(mat3(modelMatrix) * objectNormal).y;');
    let fs = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uCS[9]; uniform float uCSk; uniform int uCSn; uniform float uWet; uniform float uFrost; varying vec2 vCsW; varying float vUpN;').replace('#include <color_fragment>', `#include <color_fragment>
      if (uCSk > 0.001) { float cs = 1.0; for (int i = 0; i < 9; i++) { if (i >= uCSn) break; vec2 d = (vCsW - uCS[i].xy) / uCS[i].zw; cs = min(cs, dot(d, d)); } if (cs < 1.0) diffuseColor.rgb *= 1.0 - uCSk * (1.0 - smoothstep(0.5, 1.0, sqrt(cs))); }
      ${!wetOn ? 'if (uFrost > 0.001 && vCsW.x < 1000.0) { float fr = uFrost * smoothstep(0.8, 0.95, vUpN) * (0.7 + 0.3 * fract(sin(dot(floor(vCsW * 2.3), vec2(12.9898, 78.233))) * 43758.5453)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.9, 0.95), fr * 0.72); }' : ''}
      ${wetOn ? 'float wetK = uWet * smoothstep(0.82, 0.97, vUpN); diffuseColor.rgb *= 1.0 - 0.32 * wetK;' : ''}`);
    if (wetOn) fs = fs.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, 0.18, wetK);');   // piso mojado: brilla
    sh.fragmentShader = (wetOn ? '#define CON_MOJADO\n' : '') + fs;
    paintShader(sh, key === 'terrain' ? 'terrain' : 'city');
  };
  m.customProgramCacheKey = () => 'cloudShade-' + key; return m;
}

// Cada ventana trae una semilla: con ella se decide si está prendida a esa hora, si la luz es cálida o fría (LED)
// y si adentro hay una tele encendida (luz azulada que titila).
function winLife(m, U) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uLit = U.uLit; sh.uniforms.uTime = U.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSeed; attribute vec4 aWin; varying float vSeed; varying vec4 vWin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeed = aSeed; vWin = aWin;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLit; uniform float uTime; varying float vSeed; varying vec4 vWin;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      // marco, hoja del medio y travesaño, a medida de cada ventana; el vidrio, más oscuro arriba, con cortinas en algunas
      float wFr = 0.0, wCu = 0.0;
      if (vWin.z > 0.01) {
        vec2 wp = vWin.xy * vWin.zw, e2 = min(wp, vWin.zw - wp); float aa = fwidth(wp.x) + fwidth(wp.y), fade = 1.0 - smoothstep(0.05, 0.22, aa);
        float bd = min(e2.x, e2.y), nh = max(1.0, floor(vWin.z / 0.75 + 0.5)), cx = abs(fract(vWin.x * nh) - 0.5), mx = nh > 1.5 ? (0.5 - cx) * vWin.z / nh : 9.0, my = vWin.w > 0.8 ? abs(wp.y - vWin.w * 0.68) : 9.0;
        if (nh < 1.5 && vWin.z > 0.6) mx = abs(vWin.x - 0.5) * vWin.z;
        wFr = max(1.0 - smoothstep(0.065, 0.065 + aa, bd), max(1.0 - smoothstep(0.024, 0.024 + aa, mx), 1.0 - smoothstep(0.024, 0.024 + aa, my)));
        wFr = mix(0.2, wFr, fade);
        float cs = fract(vSeed * 5.13); wCu = step(0.45, cs) * (1.0 - wFr) * smoothstep(0.12 + 0.2 * cs, 0.1 + 0.2 * cs, min(vWin.x, 1.0 - vWin.x)) * fade;
        float fs = fract(vSeed * 3.71); vec3 fc = fs < 0.5 ? vec3(0.78, 0.76, 0.70) : fs < 0.75 ? vec3(0.23, 0.13, 0.07) : fs < 0.9 ? vec3(0.07, 0.17, 0.11) : vec3(0.05, 0.055, 0.06);
        float shd = 1.0 - 0.45 * smoothstep(0.22, 0.0, vWin.w - wp.y);   // sombra del dintel
        diffuseColor.rgb = mix(mix(diffuseColor.rgb * 0.75, vec3(0.62, 0.58, 0.5) * 0.55, wCu), fc, wFr) * shd;
      }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(0.1, 0.85, max(wFr, wCu * 0.5));')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float sdw = vSeed, on = step(sdw, uLit), tv = step(0.94, fract(sdw * 13.7));
      vec3 tint = mix(vec3(1.0), vec3(0.82, 1.0, 1.3), step(0.8, fract(sdw * 7.31)));
      float fl = 0.6 + 0.4 * sin(uTime * (6.0 + sdw * 9.0) + sdw * 40.0) * sin(uTime * 2.3 + sdw * 11.0);
      tint = mix(tint, vec3(0.5, 0.72, 1.55) * fl, tv * on);
      totalEmissiveRadiance *= tint * mix(0.06, 1.0, on) * (0.7 + 0.55 * fract(sdw * 3.7)) * (1.0 - wFr * 0.93) * (1.0 - wCu * 0.35);
      #if NUM_HEMI_LIGHTS > 0
      { vec3 gn = normalize(normal + (vec3(fract(sdw * 17.3), fract(sdw * 29.7), 0.5) - 0.5) * 0.09), gv = normalize(vViewPosition), gr = reflect(-gv, gn), wr = inverseTransformDirection(gr, viewMatrix);
        float az = atan(wr.z, wr.x) * 9.0, sil = 0.05 + 0.22 * fract(sin(floor(az) * 91.7) * 437.5), gf = 0.13 + 0.87 * pow(1.0 - clamp(dot(gn, gv), 0.0, 1.0), 4.0);
        vec3 rs = mix(capiSky(gr, 0.05), hemisphereLights[0].groundColor * 0.16, 1.0 - smoothstep(sil, sil + 0.02, wr.y));   // el vidrio refleja el cielo y, abajo, la cuadra de enfrente
        totalEmissiveRadiance += rs * gf * 1.5 * (1.0 - wFr); }
      #endif`);
  };
  m.customProgramCacheKey = () => 'winLife'; return m;
}

const _cB = new THREE.Color();
export function groundColor(c, x, z, h, ny) {
  const wl = waterAt(x, z), ar = westD(x, z), d = Math.max(coastD(x, z), ar);   // distancia a la orilla más cercana (positiva en tierra)
  // bajo el agua: las playas suaves pasan de arena a hondo; las barrancas empinadas se oscurecen enseguida (si no, se transparentan como una pared clara)
  // el norte: playas que se funden con el pasto, y barro en el bajo de la vieja Federación
  if (z < VIEJO_N) {
    if (h < wl - 0.15 && h > 2.2) { c.set(0x24495e).lerp(cA.set(0xcdbb8c), smooth(wl - 2.6, wl - 0.1, h) * smooth(0.5, 0.85, ny)).lerp(cA.set(0x8f7f5f), smooth(2.6, 3.2, h) * smooth(4.6, 3.6, h) * 0.8); return; }
    if (h >= wl - 0.15 && h < wl + 1.25) { const s = smooth(wl + 1.25, wl + 0.3, h + (noise2(x * 0.35, z * 0.35) - 0.5) * 0.5); c.set(0x5fb146).lerp(cA.set(0x8ed45c), fbm(x * 0.07, z * 0.07)).lerp(cA.set(0x4c9a4a), d < 14 ? 0.35 : 0).lerp(cA.set(0xe8d6a4).lerp(_cB.set(0xd8c08a), noise2(x * 0.4, z * 0.4)), s); return; }
  }
  if (h < wl - 0.15) { c.set(0x24495e).lerp(cA.set(0xcdbb8c), smooth(wl - 2.6, wl - 0.1, h) * smooth(0.55, 0.85, ny)); return; }
  const banks = Math.min(channelD(x, z) - 8, 99);
  if ((d < 5.2 && h < 2.6) || h < wl + 0.5) { c.set(0xe8d6a4).lerp(cA.set(0xd8c08a), noise2(x * 0.4, z * 0.4)); return; }
  const g = fbm(x * 0.07, z * 0.07);
  c.set(0x5fb146).lerp(cA.set(0x8ed45c), g);
  if (x > 26) c.lerp(cA.set(0xb9d95e), smooth(0.5, 0.85, noise2(x * 0.13 + 9, z * 0.13)) * 0.6);
  if (banks < 6 || (d < 14 && z < DAM_Z)) c.lerp(cA.set(0x4c9a4a), 0.5);
  const inR = (x0, x1, z0, z1) => smooth(-3, 1, Math.min(x - x0, x1 - x, z - z0, z1 - z));
  c.lerp(cA.set(0xd0c8b0), inR(-10, 45, -106, -58) * (0.85 + 0.15 * noise2(x, z)));   // parque solar
  c.lerp(cA.set(0xb89264), inR(42, 80, 51, 71) * 0.9);
  c.lerp(cA.set(0x6f9a52), inR(40, 108, 31, 50) * 0.7);
  c.lerp(cA.set(0x8f9a8a), inR(-86, 22, 9, 94.4));                // ciudad
  c.lerp(cA.set(0x8f9a8a), inR(-86, -8, -8, 10));                 // Barrio Norte y costanera
  c.lerp(cA.set(0x7fb35a), inR(4, 44, -32, 9) * 0.55);            // Barrio Jardín: pasto cuidado
  const fr = Math.max(inR(-72, -22, 140, 207), inR(22, 124, 160, 207) * (1 - inR(64, 86, 148, 168)));   // chacras del sur
  if (fr > 0) { const k = ((Math.floor((x + 300) / 6.5) % 3) + 3) % 3; c.lerp(cA.set(k === 0 ? 0xa48a5c : k === 1 ? 0x9cc65a : 0x79ad48), fr * 0.7); }
  if (ar > 0) c.lerp(cA.set(0x79b04f), 0.35);                     // Argentina, la otra orilla
  c.lerp(cA.set(0xcabd9a), inR(41, 57, 2, 15) * 0.9);
  const nm = newMask(x, z);
  if (nm > 0) {   // ampliación: pastizal natural (verdes oliva y pajizos), cimas de piedra y basalto en las laderas
    const p = noise2(x * 0.05 + 31, z * 0.05 - 12);
    c.lerp(cA.set(p < 0.5 ? 0x93b057 : 0xb9b163), nm * 0.5 * smooth(0.15, 0.85, p));
    if (h > 9) c.lerp(cA.set(0xa79d6c), smooth(9, 12.5, h) * 0.55 * nm);
    if (ny < 0.8) c.lerp(cA.set(0x6b5444), smooth(0.8, 0.5, ny) * nm);
    if (Math.abs(x - RX) < 4 && z > RZ0 - 2) { const rn = railNear(x, z, _rnC); if (rn.d < 2.6) c.lerp(cA.set(0x8a8076), smooth(2.6, 1.8, rn.d)); }   // balasto de la vía
  }
  if (ny < 0.82) c.lerp(cA.set(0x9c8a66), smooth(0.82, 0.6, ny));
}
