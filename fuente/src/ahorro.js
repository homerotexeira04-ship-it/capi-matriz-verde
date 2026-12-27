// Ahorro que no se nota: las piezas sueltas (ojos, sombreros, herramientas, adornos) que desde la cámara miden menos de
// unos píxeles no se dibujan, y las muy chicas no proyectan sombra. Cada pieza suelta es un pedido aparte a la placa de
// video; en una PC con gráficos integrados, eso pesa más que la resolución o los efectos. Además, si la PC viene justa,
// el mapa de sombras se rehace cada 2 o 3 cuadros en vez de en todos.
const OFF = 1 << 30;   // capa que ninguna cámara mira
export class Ahorro {
  constructor(g) { this.g = g; this.list = []; this.i = 0; this.scan = 0; this.ms = 16; this.k = 0; this.px = 4; this.spx = 11; }
  collect() {
    const capi = this.g.capi.root, L = this.list; L.length = 0;
    const go = o => {
      if (o === capi || o.userData.sinAhorro) return;
      if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry && o.geometry.attributes.position) {
        const ge = o.geometry; if (!ge.boundingSphere) ge.computeBoundingSphere();
        const r = ge.boundingSphere.radius; if (r > 0 && r < 4 && (o._ah || o.layers.mask === 1)) { if (!o._ah) o._ah = { cs: o.castShadow, r }; L.push(o); }
      }
      for (const c of o.children) go(c);
    };
    go(this.g.scene); this.i = 0;
  }
  update(real, cam) {
    if (real < 0.5) this.ms += (real * 1000 - this.ms) * 0.05;
    if ((this.scan -= real) <= 0) { this.scan = 6; this.collect(); }
    this.spx = this.ms < 24 ? 11 : 18;   // con la PC justa, las piezas muy chicas dejan de hacer sombra un poco antes
    const L = this.list, n = L.length, e = cam.position, f = innerHeight / Math.tan(cam.fov * Math.PI / 360);   // tamaño en píxeles = f · radio / distancia
    const jump = !this.lx || Math.hypot(e.x - this.lx, e.y - this.ly, e.z - this.lz) > 6; this.lx = e.x; this.ly = e.y; this.lz = e.z;
    for (let k = jump ? n : Math.ceil(n / 8); k > 0; k--) {
      const o = L[this.i = (this.i + 1) % n], m = o.matrixWorld.elements, a = o._ah, s2 = Math.max(m[0] * m[0] + m[1] * m[1] + m[2] * m[2], m[4] * m[4] + m[5] * m[5] + m[6] * m[6], m[8] * m[8] + m[9] * m[9] + m[10] * m[10]);
      const px = f * a.r * Math.sqrt(s2) / Math.max(0.1, Math.hypot(m[12] - e.x, m[13] - e.y, m[14] - e.z));
      const hid = o.layers.mask === OFF;
      if (hid ? px > this.px * 1.25 : px < this.px) o.layers.mask = hid ? 1 : OFF;
      if (a.cs) { const sh = o.castShadow; if (sh ? px < this.spx : px > this.spx * 1.25) o.castShadow = !sh; }
    }
    // sombras: en todos los cuadros si sobra tiempo; cada 2 o 3 si la PC viene justa
    const sh = this.g.world.sun.shadow, every = this.ms < 22 ? 1 : this.ms < 40 ? 2 : 3;
    sh.autoUpdate = false; if (++this.k >= every || jump) { this.k = 0; sh.needsUpdate = true; }
  }
}
