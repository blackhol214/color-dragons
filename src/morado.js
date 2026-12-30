// 🟣 MORADO, alias BIG BOOT (dragón beta, cuaderno de Mathias): ENORME: 10 metros, como el edificio más alto
// (8) contigo parado encima (2), idea de Mathias. Un cuerpito chiquito allá arriba, con 3 picos y 2 alitas,
// 2 patas largas y flacas en arco, y 2 botas GIGANTES con las puntas hacia afuera. Intenta pisarte
import { crearAlitas } from './criaturas.js?v=20';
export const ALTO_CUERPO = 8.3;   // a qué altura va el cuerpo (metros). Dónde va cada bota lo decide su cerebro (tickMorado, en src/debug.js)
const CANA = 3.4, BOTA = 1.145, CUERPO = 1.3, LARGO_PATA = 5;      // lo alto de la caña de la bota · qué tan grandes son las botas y el cuerpo

export function crearMorado() {
  const obj = new THREE.Group(), cuerpo = new THREE.Group(); obj.add(cuerpo); cuerpo.position.y = ALTO_CUERPO; cuerpo.scale.setScalar(CUERPO);
  const lam = (color, mas = {}) => new THREE.MeshLambertMaterial({ color, ...mas });
  const morado = lam(0x9a55cf), oscuro = lam(0x7a3aa8);   // (el cuerpo y las patas, más claros que las botas)
  const pon = (geo, mat, x, y, z, padre) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); padre.add(m); return m; };
  // El cuerpito: redondo por abajo, y arriba 3 picos
  pon(new THREE.SphereGeometry(0.62, 24, 18), morado, 0, 0, 0, cuerpo).scale.y = 1.1;
  for (const [x, rz, alto] of [[-0.3, 0.32, 0.7], [0, 0, 0.95], [0.3, -0.32, 0.7]]) pon(new THREE.ConeGeometry(0.24, alto, 5), oscuro, x, 0.55 + alto * 0.3, 0, cuerpo).rotation.z = rz;
  // 👀 ojos de punto, como los de Verde (idea de Mathias). Miran un poquito hacia abajo, a ver a quién pisa
  const negro = lam(0x15130f), ojos = [-1, 1].map(lado => { const o = pon(new THREE.SphereGeometry(0.15, 20, 14), negro, lado * 0.25, -0.02, 0.56, cuerpo); o.scale.z = 0.35; o.rotation.set(0.04, lado * 0.42, 0); return o; });
  const alas = crearAlitas(cuerpo, lam(0xb56be6, { side: THREE.DoubleSide }), 0.34, 0.5, 0.1, 3);   // grandes y lilas, para que se vean desde el piso
  // Las botas, como en el dibujo: la caña (un poquito doblada), el borde de arriba y el pie, con la punta hacia afuera.
  // Son de un morado más oscuro que el cuerpo (Mathias: que se vea la diferencia)
  const cana = lam(0x3f1a69), pieM = lam(0x4a2179), borde = lam(0x27103f);
  const curva = new THREE.CatmullRomCurve3([[0, 0.35], [0.2, CANA * 0.42], [0.16, CANA * 0.74], [-0.12, CANA]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const pie = new THREE.Shape();   // (visto de lado: suela plana, talón recto y punta redondeada)
  pie.moveTo(-0.62, 0); pie.lineTo(1.45, 0); pie.lineTo(1.5, 0.45); pie.quadraticCurveTo(1.4, 0.85, 0.75, 0.92); pie.lineTo(-0.62, 0.95); pie.lineTo(-0.62, 0);
  const pieGeo = new THREE.ExtrudeGeometry(pie, { depth: 1, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }); pieGeo.translate(0, 0.08, -0.5);
  const botas = [-1, 1].map(lado => {
    const g = new THREE.Group(), giro = new THREE.Group(); obj.add(g); g.add(giro); giro.rotation.y = lado > 0 ? 0 : Math.PI;   // (la izquierda, volteada)
    g.scale.setScalar(BOTA);
    pon(new THREE.TubeGeometry(curva, 20, 0.58, 18), cana, 0, 0, 0, giro);
    pon(new THREE.CylinderGeometry(0.72, 0.68, 0.26, 20), borde, -0.12, CANA, 0, giro).rotation.z = 0.12;
    pon(pieGeo, pieM, 0, 0, 0, giro);
    const pata = new THREE.Mesh(new THREE.BufferGeometry(), oscuro); pata.frustumCulled = false; obj.add(pata);
    return { g, lado, pata };
  });
  return { obj, cuerpo, ojos, alas, botas, cara: ojos[0] };
}
// Las patas flacas: un arco que sale del cuerpito hacia el lado de la bota, y baja hasta meterse en ella.
// Miden siempre casi lo mismo: si la bota sube, la rodilla se dobla hacia arriba y hacia afuera
const _tope = new THREE.Vector3();
function estirarPatas(k) {
  for (const b of k.botas) {
    const c = k.cuerpo.position; _tope.set(-b.lado * 0.12, CANA - 0.05, 0).multiplyScalar(BOTA).applyQuaternion(b.g.quaternion).add(b.g.position);
    const { x, y, z } = _tope, l = Math.hypot(x - c.x, z - c.z) || 1, ux = (x - c.x) / l, uz = (z - c.z) / l, sale = 0.5 * CUERPO;
    const x0 = c.x + ux * sale, z0 = c.z + uz * sale, y0 = c.y - 0.2, alto = y0 - y, dobla = Math.max(0, LARGO_PATA - Math.hypot(l - sale, alto));
    // [qué tan lejos hacia la bota (0..1), qué tan arriba (0 = bota, 1 = cuerpo), cuánto la mueve la rodilla: arriba, afuera]
    const pts = [[0, 1, 0, 0], [0.35, 1.04, 0.5, 0.1], [0.72, 0.9, 0.62, 0.3], [0.94, 0.5, 0.3, 0.3], [1, 0, 0, 0]].map(([f, h, arriba, afuera]) =>
      new THREE.Vector3(x0 + (x - x0) * f + ux * dobla * afuera, y + alto * h + dobla * arriba, z0 + (z - z0) * f + uz * dobla * afuera));
    b.pata.geometry.dispose(); b.pata.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.17, 8);
  }
}
const vuelta = (de, a) => Math.atan2(Math.sin(a - de), Math.cos(a - de));   // cuánto falta girar, por el lado corto
// Cada cuadro: copia lo que decidió su cerebro (m). mira: hacia dónde voltea la cabeza (o null: mira por donde camina, buscando a los lados)
export function animarMorado(k, m, t, dt, mira = null) {
  k.obj.position.set(m.x, 0, m.z);
  const e = k.mov || (k.mov = { y: 0, vy: 0, x: 0, z: 0, antes: [0, 0], lado: 0, alas: 0 }), c = k.cuerpo.position, r = k.cuerpo.rotation;
  let px = 0, pz = 0, peso = 0, arriba = 0;
  k.botas.forEach((b, i) => {
    const q = m.botas[i], alto = Math.min(1, q.y / 2), pisoton = m.modo === 'pisoton' && q.y > 0;
    b.g.position.set(q.x - m.x, q.y, q.z - m.z);
    // la bota cuelga: la punta cae cuando sube, y se endereza antes de pisar. En el pisotón es al revés: ¡te muestra la suela!
    b.g.rotation.set(0, q.rot, b.lado * alto * (pisoton ? 0.3 : -0.32 * Math.cos(Math.min(1, q.fase) * Math.PI / 2)));
    const w = 1 / (1 + q.y * 1.5); px += (q.x - m.x) * w; pz += (q.z - m.z) * w; peso += w; arriba = Math.max(arriba, alto);
    if (e.antes[i] > 0 && q.y === 0) e.vy -= Math.min(5.5, 2.2 + e.antes[i] * 1.2);   // ¡BUM! el cuerpo se hunde con el golpe
    e.antes[i] = q.y;
  });
  const h = Math.min(dt, 0.04), suave = 1 - Math.exp(-dt * 6), gira = 1 - Math.exp(-dt * 4);
  // El cuerpo pone su peso sobre la bota que está en el piso, y sube y baja como con un resorte
  e.x += (px / peso * 0.45 - e.x) * suave; e.z += (pz / peso * 0.45 - e.z) * suave;
  e.vy += ((arriba * 0.45 - e.y) * 70 - e.vy * 8) * h; e.y += e.vy * h;
  c.set(e.x, ALTO_CUERPO + e.y, e.z);
  // La cabeza mira por donde camina (y busca a los lados); si te vio, se agacha hacia ti. Y se ladea con cada paso
  const giro = mira === null ? m.rot + Math.sin(t * 0.7) * 0.6 : mira, ladea = -(e.x * Math.cos(r.y) - e.z * Math.sin(r.y)) * 0.14;
  r.order = 'YXZ'; r.y += vuelta(r.y, giro) * gira; r.x += ((mira === null ? 0.12 : 0.45) - r.x) * gira; r.z += (ladea - r.z) * suave;
  e.alas += dt * (5 + arriba * 6);   // aletea más rápido cuando levanta una bota (¡pesan mucho!)
  for (const a of k.alas) a.bis.rotation.y = a.lado * (0.15 + Math.sin(e.alas) * 0.35);
  estirarPatas(k);
}
