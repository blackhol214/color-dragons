// 🟢 VERDE (dragón beta #5, cuaderno de Mathias): una MARIONETA DE TRAPO. Diseño SIMPLE, como su dibujo:
// una bola de tela verde, 2 ojos de punto, 2 alitas con picos y 2 patas dobladas. Los únicos hilos son los de la boca.
// Tiene la boca COSIDA con hilos… y cuando la abre para escupir plasma, ¡los hilos se
// REVIENTAN uno por uno (los del medio primero) y se ve el hueco gris oscuro por dentro!
const R = 1.25, ALTO = 1.75;          // el tamaño de la bola y a qué altura está su centro
export const HILOS = 7;
const TIRAS = 18;                    // pedazos de tela colgando alrededor del desgarrón
// Dónde va el hilo número i a lo ancho de la boca: de -0.85 (una esquina) a 0.85 (la otra). 0 = el medio
export const lugarHilo = i => -0.85 + 1.7 * i / (HILOS - 1);
// ¿Se rompió este hilo? abre: 0 = boca cosida, 1 = abierta del todo. El del medio aguanta menos (es donde más se estira)
export const hiloRoto = (i, abre) => abre > 0.14 + 0.5 * Math.abs(lugarHilo(i));

function telaDeTrapo(base, claro, oscuro) {   // hilitos que se cruzan, como una bolsa de tela
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const acostado = (x + y) % 2; g.globalAlpha = 0.35 + ((x * 7 + y * 13) % 5) * 0.09;
    g.fillStyle = acostado ? claro : oscuro; g.fillRect(x * 8 + 1, y * 8 + 1, acostado ? 7 : 5, acostado ? 5 : 7);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const V = globalThis.THREE && THREE.Vector3, ARRIBA = V && new V(0, 1, 0), _a = V && new V(), _b = V && new V(), _d = V && new V();   // (en los tests no hay THREE)
function estirar(m, a, b) { _d.subVectors(b, a); const l = _d.length() || 0.001; m.position.copy(a).addScaledVector(_d, 0.5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(ARRIBA, _d.divideScalar(l)); }   // un hilo de a hasta b
const enBola = (x, y, sale = 1, v = new THREE.Vector3()) => v.set(x, y, Math.sqrt(Math.max(0.02, 1 - x * x - y * y))).multiplyScalar(R * sale);   // un punto de la cara, pegado a la bola

export function crearVerde() {
  const obj = new THREE.Group(), cuerpo = new THREE.Group(), bola = new THREE.Group(); obj.add(cuerpo); cuerpo.add(bola); bola.position.y = ALTO;
  const conTela = (tex, rx, ry) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }); };
  const verdeTela = telaDeTrapo('#379a46', '#42a552', '#2e8a3c');   // (colores parecidos: la tela se nota poquito)
  const tela = conTela(verdeTela, 9, 5), telaChica = conTela(verdeTela, 2, 2);
  const hilo = new THREE.MeshLambertMaterial({ color: 0xe9dfc0 }), negro = new THREE.MeshLambertMaterial({ color: 0x15130f });
  const geoHilo = new THREE.CylinderGeometry(0.026, 0.026, 1, 6), pon = (geo, mat, padre) => { const m = new THREE.Mesh(geo, mat); padre.add(m); return m; };

  // La bola (con muchos puntitos, porque al abrir la boca se hunden los que quedan adentro)
  const geoBola = new THREE.SphereGeometry(R, 128, 80), original = geoBola.attributes.position.array.slice();
  pon(geoBola, tela, bola);
  // 👀 Ojos: dos puntos negros
  const geoOjo = new THREE.SphereGeometry(0.17, 20, 14);
  const ojos = [-1, 1].map(lado => { const o = new THREE.Group(); bola.add(o); pon(geoOjo, negro, o).scale.z = 0.35; return { o, lado }; });
  // 🪽 Alas de tela: salen de la espalda, con la punta hacia afuera y picos abajo (como las de un murciélago). ¡Aletean!
  const forma = new THREE.Shape(); [[0, -0.12], [0.4, -0.02], [0.52, -0.34], [0.86, 0.02], [1.1, -0.2], [1.24, 0.24], [1.8, 0.42], [1.3, 0.78], [0.7, 0.82], [0, 0.22]].forEach(([x, y], i) => i ? forma.lineTo(x, y) : forma.moveTo(x, y)); forma.closePath();
  const geoAla = new THREE.ExtrudeGeometry(forma, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
  const alas = [-1, 1].map(lado => {
    const bis = new THREE.Group(); bola.add(bis);
    const m = pon(geoAla, telaChica, bis); m.scale.x = lado;
    return { bis, lado, base: new THREE.Vector3(lado * 0.72, 0.62, -0.5) };
  });
  // Patas de trapo: salen de los lados, se doblan y caen hasta el piso. Terminan redonditas
  const patas = [-1, 1].map(lado => {
    const cadera = new THREE.Group(); cadera.position.set(lado * 1.02, ALTO - 0.25, 0); cuerpo.add(cadera);
    const curva = new THREE.CatmullRomCurve3([[0, 0, 0], [0.42, 0.12, 0], [0.72, -0.2, 0], [0.74, -0.8, 0.02], [0.78, -1.22, 0.1]].map(([x, y, z]) => new THREE.Vector3(lado * x, y, z)));
    pon(new THREE.TubeGeometry(curva, 28, 0.17, 14), telaChica, cadera);
    pon(new THREE.SphereGeometry(0.2, 18, 12), telaChica, cadera).position.set(lado * 0.78, -1.3, 0.1);
    return { cadera, lado };
  });
  // 👄 La boca: un hueco gris oscuro de verdad (hundido, más negro al fondo), con la orilla de tela y los hilos
  const N = 48, M = 10, geoHueco = new THREE.BufferGeometry(), idx = [], cols = [];
  for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) { const k = i / M; const gris = 0.05 + 0.2 * k * k; cols.push(gris, gris, gris * 1.05); if (i < M && j < N) { const q = i * (N + 1) + j; idx.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); } }
  geoHueco.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((M + 1) * (N + 1) * 3), 3)); geoHueco.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geoHueco.setIndex(idx);
  geoHueco.setAttribute('normal', new THREE.Float32BufferAttribute(cols.map((_, i) => i % 3 === 2 ? 1 : 0), 3));   // (todos miran al frente: las texturas lo necesitan; sin esto, la boca salía negra)
  const hueco = pon(geoHueco, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), bola), labio = pon(new THREE.BufferGeometry(), telaChica, bola); hueco.frustumCulled = labio.frustumCulled = false;
  // 🩹 Los pedazos de tela que quedan colgando en la orilla del desgarrón (cada uno es un triángulo)
  const geoTiras = new THREE.BufferGeometry(); geoTiras.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(TIRAS * 9), 3)); geoTiras.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(TIRAS * 9), 3));
  geoTiras.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: TIRAS }, () => [0, 0, 0.4, 0, 0.2, 0.5]).flat(), 2));
  const tiras = pon(geoTiras, telaChica, bola); tiras.frustumCulled = false;
  const hilos = Array.from({ length: HILOS }, (_, i) => ({ i, u: lugarHilo(i), arriba: pon(geoHilo, hilo, bola), abajo: pon(geoHilo, hilo, bola), roto: false, hace: 0 }));
  return { obj, cuerpo, bola, geoBola, original, ojos, alas, patas, hueco, labio, tiras, hilos, cara: hueco, abre: 0, fuerza: 0, dibujada: -1 };
}

// 😱 El DESGARRÓN (idea de Mathias: que la boca no se abra, que se ROMPA). La tela se rompe a TIRONES: ¡ras!… ¡ras!… ¡RAAAS!
// fuerza: 0 a 1, sube parejo. Devuelve cuánto está roto: salta, aguanta un poquito y vuelve a saltar
export const TIRONES = 5;
export function rotura(fuerza) {
  if (fuerza >= 1) return 1;
  const f = Math.max(0, fuerza) * TIRONES, i = Math.floor(f), salto = Math.min(1, (f - i) * 3);
  return (i + salto * salto * (3 - 2 * salto)) / TIRONES;
}
const pico = v => Math.abs(((v % 1) + 1) % 1 - 0.5) * 4 - 1;   // zigzag de -1 a 1
// La forma de la boca. u: de -1 (una esquina) a 1 (la otra) · lado: 1 arriba, -1 abajo. El medio se rompe primero:
// donde el hilo todavía aguanta, la tela sigue cerrada
function formaBoca(abre) {
  const w = 0.66 + 0.25 * abre, h = 0.012 + 0.8 * abre, y0 = -0.3 + 0.26 * abre, curva = 0.34 * (1 - abre);
  const medio = x => y0 + curva * x * x * 1.6;
  const alto = (u, lado) => {
    const roto = Math.min(1, Math.max(0, (abre - 0.04 - 0.5 * Math.abs(u)) / 0.22));
    return Math.max(0.012, h * Math.sqrt(Math.max(0, 1 - u * u)) * roto * (1 + 0.13 * pico(u * 4.5 + lado * 0.2) + 0.06 * pico(u * 11 + 0.3)) * (1 / 1.12));
  };
  return { w, medio, alto, borde: (u, lado) => [u * w, medio(u * w) + lado * alto(u, lado)],
    adentro: (x, y) => { const u = x / w, d = y - medio(x); return Math.abs(u) < 1 && Math.abs(d) < alto(u, d < 0 ? -1 : 1); } };
}
// Al romperse, la cabeza ENTERA se estira: lo de arriba sube y lo de abajo baja (más adelante que atrás)
function estira(v, abre) {
  const frente = 0.45 + 0.55 * (v.z / R + 1) / 2, q = Math.tanh(v.y / R * 2.6);
  v.y += abre * frente * q * (q > 0 ? 1.05 : 0.42); v.x *= 1 + 0.16 * abre * frente;
  return v;
}
function dibujarBoca(k) {
  const F = formaBoca(k.abre), A = k.abre, p = k.hueco.geometry.attributes.position, N = 48, M = 10;
  for (let i = 0, v = 0; i <= M; i++) for (let j = 0; j <= N; j++, v++) {
    const q = i / M, a = j / N * Math.PI * 2, lado = Math.sin(a) < 0 ? -1 : 1, u = Math.cos(a), x = u * q * F.w; enBola(x, F.medio(x) + (Math.abs(u) > 0.9999 ? 0 : lado * F.alto(u, lado) * q), 1, _a);   // (en las esquinas, arriba y abajo se juntan)
    _a.z *= 1 - 1.75 * A * (1 - q * q); estira(_a, A); p.setXYZ(v, _a.x, _a.y, _a.z);   // (hundido casi hasta la espalda)
  }
  p.needsUpdate = true;
  // la tela que queda adentro de la boca se hunde hasta atrás (si no, taparía el hueco)
  const b = k.geoBola.attributes.position, o = k.original;
  for (let i = 0; i < b.count; i++) { _a.set(o[i * 3], o[i * 3 + 1], o[i * 3 + 2]); if (A > 0.02 && _a.z > 0 && F.adentro(_a.x / R, _a.y / R)) _a.z *= -0.9; estira(_a, A); b.setXYZ(i, _a.x, _a.y, _a.z); }
  b.needsUpdate = true;
  // la orilla rota, en picos
  const pts = []; for (let j = 0; j < 80; j++) { const a = (j + 0.5) / 80 * Math.PI * 2; pts.push(estira(enBola(...F.borde(Math.cos(a), Math.sin(a) < 0 ? -1 : 1)), A)); }
  k.labio.geometry.dispose(); k.labio.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.1), 160, 0.035 + 0.01 * A, 6, true);
  // los pedazos de tela se doblan hacia afuera
  const t = k.tiras.geometry.attributes.position;
  for (let i = 0; i < TIRAS; i++) {
    const lado = i % 2 ? -1 : 1, u = -0.88 + 1.76 * (Math.floor(i / 2) + 0.5) / (TIRAS / 2), g = Math.min(1, F.alto(u, lado) * 3) * A, largo = 0.16 + (i * 7 % 5) * 0.05;
    const [x1, y1] = F.borde(u - 0.09, lado), [x2, y2] = F.borde(u + 0.09, lado);
    enBola(x1, y1, 1.01, _a); enBola(x2, y2, 1.01, _b); estira(_a, A); estira(_b, A); t.setXYZ(i * 3, _a.x, _a.y, _a.z); t.setXYZ(i * 3 + 1, _b.x, _b.y, _b.z);
    _a.add(_b).multiplyScalar(0.5); t.setXYZ(i * 3 + 2, _a.x + u * largo * g, _a.y + (lado > 0 ? 0.35 : -1) * largo * 1.6 * g, _a.z + largo * 1.5 * g);
  }
  t.needsUpdate = true; k.tiras.geometry.computeVertexNormals();
  // los ojos suben con la tela, y se salen un poquito del susto
  for (const { o: ojo, lado } of k.ojos) { estira(enBola(lado * (0.4 - 0.08 * A), 0.3 + 0.56 * A, 1.015, ojo.position), A); ojo.scale.set(1, 1, 1 + 2 * A); ojo.lookAt(_b.copy(ojo.position).multiplyScalar(2).applyMatrix4(k.bola.matrixWorld)); }
}
// Cada cuadro. abrir: cuánto debería tener abierta la boca (0 a 1) · paso: qué tan rápido camina (0 = quieto)
export function animarVerde(k, t, dt, { abrir = 0, paso = 0 } = {}) {
  const antes = k.abre;
  if (abrir > 0) { k.fuerza = Math.min(1, k.fuerza + dt / 0.5); k.abre = Math.max(k.abre, rotura(k.fuerza)); }   // se rompe en medio segundo, a tirones
  else { k.abre -= k.abre * Math.min(1, dt * 4); if (k.abre < 0.01) k.abre = 0; k.fuerza = k.abre; }               // …y después se vuelve a juntar
  k.tiron = Math.max(0, (k.tiron || 0) - dt * 5, Math.min(1, (k.abre - antes) * 12));                              // (cada tirón lo sacude)
  k.bola.updateWorldMatrix(true, false);
  if (Math.abs(k.abre - k.dibujada) > 0.002) { dibujarBoca(k); k.dibujada = k.abre; }
  const F = formaBoca(k.abre);
  for (const s of k.hilos) {
    const roto = s.roto ? k.abre > 0.03 : hiloRoto(s.i, k.abre);   // (cuando cierra la boca del todo, se vuelve a coser solito)
    if (roto !== s.roto) { s.roto = roto; s.hace = 0; } else s.hace += dt;
    const [x1, y1] = F.borde(s.u, 1), [x2, y2] = F.borde(s.u, -1), chueco = (s.i % 2 ? 1 : -1) * 0.025;
    const a = estira(enBola(x1 + chueco, y1 + 0.075, 1.02), k.abre), b = estira(enBola(x2 - chueco, y2 - 0.075, 1.02), k.abre);
    if (!s.roto) { const m = a.clone().add(b).multiplyScalar(0.5); m.z = Math.max(m.z, enBola((x1 + x2) / 2, (y1 + y2) / 2, 1.035).z * (1 - k.abre)); estirar(s.arriba, a, m); estirar(s.abajo, b, m); continue; }
    // ¡ZAS! las dos mitades saltan y quedan colgando
    const latigo = Math.exp(-s.hace * 4) * Math.sin(s.hace * 26) * 1.2, mece = Math.sin(t * 3 + s.i * 1.7) * 0.18, largo = 0.26 + (s.i * 5 % 4) * 0.05;
    estirar(s.arriba, a, _a.set(mece + latigo, -1, 0.35 + latigo * 0.6).normalize().multiplyScalar(largo).add(a).clone());
    estirar(s.abajo, b, _a.set(latigo - mece, -0.75 + Math.abs(latigo), 0.6).normalize().multiplyScalar(largo * 0.8).add(b).clone());
  }
  // Se mueve blandito, como si alguien lo sostuviera desde arriba
  k.cuerpo.rotation.z = Math.sin(t * 1.6) * 0.05 + Math.sin(t * 7) * 0.09 * paso; k.bola.position.y = ALTO + Math.sin(t * 2.1) * 0.05 + Math.abs(Math.sin(t * 7)) * 0.12 * paso;
  k.bola.rotation.x = 0.06 * k.abre; k.bola.rotation.z = Math.sin(t * 60) * 0.07 * k.tiron;   // ¡tiembla con cada tirón!
  const aletea = Math.sin(t * (4 + 8 * Math.min(1, k.abre + paso))) * (0.28 + 0.2 * k.abre);
  for (const { bis, lado, base } of k.alas) { estira(bis.position.copy(base), k.abre); bis.rotation.set(0, lado * (0.3 + aletea * 0.6), lado * (0.18 + aletea)); }
  for (const { cadera, lado } of k.patas) { cadera.rotation.x = Math.sin(t * 7 + (lado > 0 ? Math.PI : 0)) * 0.5 * paso; cadera.rotation.z = lado * Math.sin(t * 1.9 + lado) * 0.04; }
}
