// 🟤 CAFÉ, alias BETA YELLOW (dragón beta de Mathias): "un Amarillo modo difícil". Es el MISMO modelo de Amarillo (truco de
// Mathias), pero café, con las alas un poco más grandes, cuernos con detalle, ojos SIN brillo, y uno vendado.
// Su cerebro (cuándo excava, cuándo embiste) está en src/debug.js: tickCafe
import { crearYellow, animarYellow, tuboCurvo } from './criaturas.js?v=20';
const TAM = 1.3;   // un poco más grande que Amarillo
const lam = (color, mas = {}) => new THREE.MeshLambertMaterial({ color, ...mas });
const pon = (geo, mat, x, y, z, padre) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); padre.add(m); return m; };

// 🩹 La tela de la venda: tiras grises con costuras en X (como en el dibujo del cuaderno)
function telaVenda() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = '#97948e'; g.fillRect(0, 0, 128, 256);
  g.lineCap = 'round'; g.strokeStyle = '#5b5855'; g.lineWidth = 8;
  for (let y = 0; y < 256; y += 64) { g.beginPath(); g.moveTo(8, y + 6); g.lineTo(120, y + 58); g.moveTo(120, y + 6); g.lineTo(8, y + 58); g.stroke(); }
  g.lineWidth = 12; g.strokeRect(3, -10, 122, 276);
  return new THREE.CanvasTexture(c);
}
export function crearCafe() {
  const k = crearYellow({ color: 0x6b3d1e, sombra: 0x47260f, colorAla: 0x54301a, puas: false, tamAlas: 1.55 });
  k.obj.scale.setScalar(TAM);
  // 👁️ sin brillo: fuera la pupila blanca, y un negro que no refleja la luz
  const vacio = new THREE.MeshBasicMaterial({ color: 0x050404 });
  const redondo = new THREE.SphereGeometry(0.29, 40, 28);   // (más liso que el de Amarillo: en el susto se ve muy de cerca)
  for (const o of k.ojos) { o.pupila.visible = false; o.blanco.material = vacio; o.blanco.geometry = redondo; o.blanco.position.z = 0.7; }
  // 🩹 el otro ojo, vendado: un gajo de tela pegado a la cabeza
  pon(new THREE.SphereGeometry(0.84, 14, 24, Math.PI * 0.53, Math.PI * 0.3, 0.12, Math.PI - 0.5), new THREE.MeshLambertMaterial({ map: telaVenda() }), 0, 0, 0, k.bola);
  k.ojos[1].blanco.visible = false;   // (está debajo de la venda)
  // 🐂 cuernos con detalle: curvos y gruesos, con estrías a lo largo (como madera vieja) y la punta quemada
  const hueso = lam(0x8a6a48), estria = lam(0x5f432a), punta = lam(0x1d120b);
  for (const [lado, x, y, tam] of [[-1, -0.4, 0.58, 1], [1, 0.4, 0.58, 1], [0, 0, 0.76, 0.7]]) {
    const pts = [[0, 0, 0], [lado * 0.2, 0.12, -0.02], [lado * 0.42, 0.3, 0.04], [lado * 0.4, 0.62, 0.16]].map(p => p.map(v => v * tam));
    if (!lado) pts.forEach((p, i) => { p[1] = [0, 0.2, 0.38, 0.58][i] * tam; p[2] = [0, -0.06, -0.05, 0.08][i] * tam; });
    const g = new THREE.Group(); g.position.set(x, y, 0.05); k.bola.add(g);
    const R = 0.17 * tam, { curva } = tuboCurvo(pts, R, hueso, g, 0.05 * tam);
    for (let e = 0; e < 5; e++) {   // cada estría corre por la orilla del cuerno, y se afina con él
      const a = e / 5 * Math.PI * 2 + 0.4, marcos = curva.computeFrenetFrames(8, false);
      const orilla = Array.from({ length: 8 }, (_, i) => { const f = i / 8, r = R - (R - 0.05 * tam) * f; return curva.getPointAt(f).addScaledVector(marcos.normals[i], Math.cos(a) * r).addScaledVector(marcos.binormals[i], Math.sin(a) * r).toArray(); });
      tuboCurvo(orilla, 0.024 * tam, estria, g, 0.008 * tam);
    }
    const p = pon(new THREE.ConeGeometry(0.052 * tam, 0.26 * tam, 10), punta, 0, 0, 0, g); p.position.copy(curva.getPointAt(1)).addScaledVector(curva.getTangentAt(1), 0.1 * tam); p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curva.getTangentAt(1));
  }
  return Object.assign(k, { cara: k.ojos[0].blanco, fase: 0, t: 0 });
}

// Cada cuadro: copia lo que decidió su cerebro (c)
const acercar = (de, a, f) => de + Math.atan2(Math.sin(a - de), Math.cos(a - de)) * f;
export function animarCafe(k, c, t, dt) {
  const o = k.obj, vuela = c.modo === 'huye' || c.y > 0.6, embiste = c.modo === 'embiste', suave = 1 - Math.exp(-dt * 8);
  k.fase += c.vel * dt * 3.4 / TAM;   // 👣 las patas avanzan lo que camina
  k.paso = (k.paso || 0) + (Math.min(1, c.vel / 1.5) - (k.paso || 0)) * suave; k.correr = (k.correr || 0) + ((embiste ? 1 : 0) - (k.correr || 0)) * suave;
  animarYellow(k, dt, t, k.paso, k.correr);
  o.visible = c.tierra < 1;
  o.position.set(c.x, c.y - c.tierra * 4.4, c.z);
  k.cuerpo.position.y = 0; k.cuerpo.rotation.set(0, 0, 0);
  if (c.modo === 'cava' && !c.tierra) {   // 💢 ¡PUM, PUM, PUM! salta en el lugar, furioso
    k.cuerpo.position.y = Math.abs(Math.sin(c.t / 0.27 * Math.PI)) * 0.45; k.cuerpo.rotation.z = Math.sin(c.t / 0.27 * Math.PI) * 0.12;
    o.rotation.y = acercar(o.rotation.y, c.rot, suave);
  } else if (c.tierra > 0) {   // 🌀 gira como un taladro, de cabeza, y se hunde
    o.rotation.y += dt * (10 + c.tierra * 22); k.cuerpo.rotation.x = Math.min(1, c.tierra * 3) * 0.5;
  } else if (c.modo === 'salta') { o.rotation.y = acercar(o.rotation.y, c.rot, suave); k.cuerpo.rotation.x = c.y > 0 ? -0.35 : 0.2; }
  else { o.rotation.y = acercar(o.rotation.y, c.rot, suave); k.cuerpo.rotation.x = embiste ? 0.4 : vuela ? 0.25 : 0; }
  if (vuela) for (const a of k.alas) a.bis.rotation.y = a.lado * (0.2 + Math.sin(t * 30) * 1.0);   // 🦇 ahora SÍ vuela: alas a toda velocidad
  if (vuela) for (const p of k.patas) p.cadera.rotation.x = 0.7;   // (y las patas colgando)
}

// 🕳️ LA TIERRA: las grietas que avisan, los hoyos que deja y los pedazos que salen volando
const plano = (color, mas = {}) => { const m = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, ...mas }); m.userData.sinPack = true; return m; };
function geoGrietas(ancho) {   // 9 rayos en zigzag que se afinan hacia la punta
  const v = []; let s = 11; const azar = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let r = 0; r < 9; r++) {
    let an = r / 9 * Math.PI * 2 + azar() * 0.3, x = 0, z = 0, w = ancho;
    for (let i = 0; i < 5; i++) {
      const a = an + (i % 2 ? 0.55 : -0.55) * (0.5 + azar()), l = 0.42 + azar() * 0.3, x1 = x + Math.cos(a) * l, z1 = z + Math.sin(a) * l, w1 = i === 4 ? 0 : w * 0.72, nx = -Math.sin(a), nz = Math.cos(a);
      const A = [x + nx * w, 0, z + nz * w], B = [x - nx * w, 0, z - nz * w], C = [x1 + nx * w1, 0, z1 + nz * w1], D = [x1 - nx * w1, 0, z1 - nz * w1];
      v.push(...A, ...C, ...B, ...B, ...C, ...D); x = x1; z = z1; w = w1;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g;
}
export function crearTierra() {
  const obj = new THREE.Group(), grietas = new THREE.Group(); obj.add(grietas); grietas.visible = false;
  pon(geoGrietas(0.24), plano(0xa8703c, { side: THREE.DoubleSide }), 0, 0.03, 0, grietas).renderOrder = 1;   // la orilla clarita, para que se vea de noche
  pon(geoGrietas(0.13), plano(0x080403, { side: THREE.DoubleSide }), 0, 0.045, 0, grietas).renderOrder = 2;
  const hoyos = [0, 1].map(() => { const g = new THREE.Group(); g.visible = false; obj.add(g);
    for (const [r, color, y] of [[1.75, 0x6b4423, 0.02], [1.25, 0x0a0504, 0.035]]) { const m = pon(new THREE.CircleGeometry(r, 13), plano(color), 0, y, 0, g); m.rotation.x = -Math.PI / 2; m.renderOrder = y > 0.03 ? 2 : 1; }
    return { g, vida: 0 }; });
  const caja = new THREE.BoxGeometry(1, 1, 1), mats = [lam(0x6b4423), lam(0x4a2d16), lam(0x8a5a30)];
  const trozos = Array.from({ length: 60 }, (_, i) => { const m = pon(caja, mats[i % 3], 0, 0, 0, obj); m.visible = false; return { m, vida: 0, vx: 0, vy: 0, vz: 0 }; });
  // 🐾 EL CAMINO: montoncitos de tierra levantada por donde va excavando (idea de Mathias). 90 montones, pero se dibujan de un solo golpe
  const camino = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), lam(0x7a4e29, { flatShading: true }), 90);
  camino.frustumCulled = false; obj.add(camino);
  const montones = Array.from({ length: 90 }, () => ({ x: 0, z: 0, tam: 1, giro: 0, vida: 0 }));
  montones.forEach((m, i) => camino.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)));
  return { obj, grietas, hoyos, trozos, camino, montones, sig: 0, sigHoyo: 0, sigMonton: 0, ultimo: null };
}
export function lanzarTierra(f, x, z, cuantos, fuerza = 1) {
  for (let i = 0; i < cuantos; i++) {
    const p = f.trozos[f.sig++ % f.trozos.length], a = Math.random() * Math.PI * 2, v = (1 + Math.random() * 3.5) * fuerza;
    p.vida = 1.1; p.m.visible = true; p.m.scale.setScalar(0.1 + Math.random() * 0.24); p.m.position.set(x + Math.cos(a) * 0.7, 0.1, z + Math.sin(a) * 0.7);
    p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = (4 + Math.random() * 6) * fuerza;
  }
}
export function abrirHoyo(f, x, z) { const h = f.hoyos[f.sigHoyo++ % f.hoyos.length]; h.vida = 5; h.g.visible = true; h.g.position.set(x, 0, z); }
// Deja un montón cada medio metro mientras va por abajo. tapado(x, z): ahí hay un edificio (adentro no se ve el camino)
const MONTON = { cada: 0.5, dura: 4 }, nada = new THREE.Object3D();
function dejarCamino(f, c, dt, tapado) {
  if (!c || c.modo !== 'abajo') f.ultimo = null;
  else {
    if (!f.ultimo) f.ultimo = { x: c.x, z: c.z };
    let dx = c.x - f.ultimo.x, dz = c.z - f.ultimo.z, d = Math.hypot(dx, dz);
    if (d > 6) f.ultimo = { x: c.x, z: c.z };
    else for (; d >= MONTON.cada; d -= MONTON.cada) {
      f.ultimo.x += dx / Math.hypot(dx, dz) * MONTON.cada; f.ultimo.z += dz / Math.hypot(dx, dz) * MONTON.cada; dx = c.x - f.ultimo.x; dz = c.z - f.ultimo.z;
      if (tapado(f.ultimo.x, f.ultimo.z)) continue;
      const m = f.montones[f.sigMonton++ % f.montones.length], az = () => Math.random() - 0.5;
      Object.assign(m, { x: f.ultimo.x + az() * 0.45, z: f.ultimo.z + az() * 0.45, tam: 0.55 + Math.random() * 0.35, giro: Math.random() * 6, vida: MONTON.dura });
      if (Math.random() < 0.5) lanzarTierra(f, m.x, m.z, 1, 0.45);
    }
  }
  f.montones.forEach((m, i) => {
    if (m.vida <= 0 && !m.puesto) return;
    m.vida -= dt; m.puesto = m.vida > 0;
    const sube = Math.min(1, (MONTON.dura - m.vida) / 0.12), baja = Math.min(1, Math.max(0, m.vida) / 1.2), k = m.puesto ? m.tam * sube : 0;   // brota rápido, y al final se aplana
    nada.position.set(m.x, 0, m.z); nada.rotation.y = m.giro; nada.scale.set(k * (0.6 + 0.4 * baja), k * 0.62 * Math.max(0.03, baja), k * (0.6 + 0.4 * baja)); nada.updateMatrix(); f.camino.setMatrixAt(i, nada.matrix);
  });
  f.camino.instanceMatrix.needsUpdate = true;
}
export function animarTierra(f, c, dt, avisa, tapado = () => false) {
  dejarCamino(f, c, dt, tapado); 
  const sale = !!c && c.modo === 'grietas'; f.grietas.visible = sale;
  if (sale) {   // crecen a saltos, y al final tiemblan
    const k = Math.min(1, c.t / avisa), tam = 0.35 + Math.floor(k * 5) / 5 * 0.75, tiembla = k > 0.5 ? 0.05 : 0;
    f.grietas.position.set(c.hoyo.x + (Math.random() - 0.5) * tiembla, 0, c.hoyo.z + (Math.random() - 0.5) * tiembla); f.grietas.scale.set(tam, 1, tam);
    if (Math.random() < dt * (10 + 40 * k)) lanzarTierra(f, c.hoyo.x, c.hoyo.z, 1, 0.4);
  }
  for (const h of f.hoyos) if (h.vida > 0) { h.vida -= dt; h.g.visible = h.vida > 0; h.g.scale.setScalar(Math.min(1, Math.max(0.01, h.vida / 0.8))); }   // (al final se tapa solo)
  for (const p of f.trozos) if (p.vida > 0) {
    p.vida -= dt; p.vy -= 20 * dt; const q = p.m.position; q.x += p.vx * dt; q.z += p.vz * dt; q.y = Math.max(0.06, q.y + p.vy * dt); if (q.y <= 0.06) p.vx = p.vz = 0;
    p.m.rotation.x += dt * 7; p.m.rotation.z += dt * 5; p.m.visible = p.vida > 0;
  }
}
