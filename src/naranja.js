// 🟠 NARANJA (dragón beta, cuaderno de Mathias): un bloque alto con 2 ojos de punto, boca en zigzag, corona amarilla de picos
// y la parte de abajo en PUNTA, sin adornos (así lo quiso Mathias). No tiene patas: avanza a saltitos sobre su punta, como un palo saltarín.
// Los 4 chiquitos son este mismo cuerpo, más pequeño (tam)
import { crearAlitas } from './criaturas.js?v=20';   // 🦇 las mismas alitas de Yellow (idea de Mathias)
const PUNTA = 0.8, ALTO = 2.6;   // dónde termina la punta y dónde empieza la corona (en metros)

// Un "tubo" de 4 lados que sigue el perfil [radio, altura]: así salen el bloque y la corona
function cuatroLados(perfil) {
  const g = new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r * Math.SQRT2, y)), 4, Math.PI / 4).toNonIndexed();
  g.computeVertexNormals(); return g;
}
// mini: true → un solo cuerno. false → la forma completa: 4 cuernos (uno de cada mini) = ¡una corona!
export function crearNaranja(tam = 1, mini = false) {
  const obj = new THREE.Group(), cuerpo = new THREE.Group(); obj.add(cuerpo); obj.scale.setScalar(tam);
  const lam = (color, mas = {}) => new THREE.MeshLambertMaterial({ color, ...mas });
  const naranja = lam(0xf27d1c), amarillo = lam(0xffd23a, { side: THREE.DoubleSide }), negro = lam(0x17110c);
  const pon = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); cuerpo.add(m); return m; };
  pon(cuatroLados([[0.001, 0], [0.62, PUNTA], [0.62, ALTO], [0.001, ALTO]]), naranja);
  const cuerno = new THREE.ConeGeometry(mini ? 0.36 : 0.3, mini ? 0.9 : 0.7, 4);
  if (mini) pon(cuerno, amarillo, 0, ALTO + 0.44, 0).rotation.y = Math.PI / 4;
  else {   // 👑 la corona: una banda y los 4 cuernos
    pon(cuatroLados([[0.65, ALTO - 0.12], [0.68, ALTO + 0.16]]), amarillo);
    for (const x of [-1, 1]) for (const z of [-1, 1]) pon(cuerno, amarillo, x * 0.45, ALTO + 0.46, z * 0.45).rotation.y = Math.PI / 4;
  }
  // 👀 ojos de punto
  const ojos = [-1, 1].map(lado => { const o = pon(new THREE.SphereGeometry(0.12, 18, 12), negro, lado * 0.27, 2.0, 0.62); o.scale.z = 0.35; return o; });
  // 〰️ boca en zigzag
  const pts = Array.from({ length: 8 }, (_, i) => new THREE.Vector3(-0.42 + i * 0.12, 1.42 + (i % 2 ? 0.09 : -0.09), 0.63));
  for (let i = 0; i < 7; i++) { const a = pts[i], b = pts[i + 1], m = pon(new THREE.CylinderGeometry(0.035, 0.035, a.distanceTo(b) + 0.04, 8), negro, (a.x + b.x) / 2, (a.y + b.y) / 2, 0.63); m.rotation.z = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2; }
  const alas = crearAlitas(cuerpo, lam(0xd9650f, { side: THREE.DoubleSide }), 0.6, 1.75, -0.2, mini ? 1.9 : 1.6);
  return { obj, cuerpo, ojos, alas, cara: ojos[0], tam };
}
// Cada cuadro. paso: 0 = quieto (solo se balancea) · 1 = saltando. ritmo: saltos por segundo
export function animarNaranja(k, t, { paso = 1, ritmo = 2, fase = 0 } = {}) {
  const s = (t * ritmo + fase) % 1, aire = Math.sin(s * Math.PI) * paso, piso = Math.max(0, 1 - Math.min(s, 1 - s) * 6) * paso;   // piso: 1 justo cuando toca el suelo
  k.cuerpo.position.y = aire * 0.55;
  k.cuerpo.scale.set(1 + piso * 0.14, 1 - piso * 0.2, 1 + piso * 0.14);   // se aplasta al caer
  k.cuerpo.rotation.x = aire * 0.16; k.cuerpo.rotation.z = Math.sin(t * 2.2 + fase * 6) * 0.07 * (1 - paso * 0.5);
  for (const a of k.alas) a.bis.rotation.y = a.lado * (0.3 + Math.sin(t * 16 + fase * 6) * 0.55);   // aletea sin volar
}
