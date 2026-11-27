// 👾 La DEBUG NIGHT (idea de Mathias): va después de la noche 5 y antes de la final. Funciones puras (se prueban con tests).
// No se recolecta nada: hay que SOBREVIVIR de las 12 AM a las 6 AM. El reloj se PARA si estás en tu caja,
// así que no te puedes quedar escondido para siempre: tienes que salir.
// Se juega en un mapa aparte: la fábrica abandonada (las salas d… de src/laboratorio.js)

export const HORAS = 6;              // de las 12 AM a las 6 AM
export const SEGUNDOS_POR_HORA = 60; // una hora del juego = 1 minuto de verdad (toda la noche: 6 minutos fuera de la caja)
export const FIN = HORAS * SEGUNDOS_POR_HORA;

// fase: 'jugando' → 'amanecio' (llegaste a las 6 AM). reloj: los segundos que ya pasaron (solo cuentan fuera de la caja)
export const nuevaDebug = () => ({ fase: 'jugando', reloj: 0, tiempo: 0 });

// Avanza la noche. enCaja: si estás escondido, el reloj no avanza. Devuelve true si justo amaneció
export function tickDebug(d, dt, enCaja = false) {
  d.tiempo += dt;
  if (d.fase !== 'jugando') return false;
  if (!enCaja) d.reloj = Math.min(FIN, d.reloj + dt);
  if (d.reloj >= FIN) { d.fase = 'amanecio'; d.tiempo = 0; return true; }
  return false;
}

// La hora que muestra el reloj: '12 AM', '1 AM'… '6 AM'
export function horaDe(reloj) {
  const h = Math.min(HORAS, Math.floor(reloj / SEGUNDOS_POR_HORA));
  return h === 0 ? '12 AM' : `${h} AM`;
}

// 🏭 La ciudad-fábrica (idea de Mathias): estás AFUERA, entre unos 30 edificios. Cada uno tiene una puerta (al sur)
// y adentro alguna cosa de fábrica. En el medio está el EDIFICIO CENTRAL (ahí van a estar las cámaras)
// Están en una cuadrícula de 6 columnas × 5 filas, con calles de 10 m entre ellos
export const COSAS = ['cinta', 'prensa', 'tanques', 'engranes', 'caldera', 'estantes', 'brazo', 'horno', 'montacargas', 'mesas'];
export const PUERTA_EDIFICIO = { ancho: 3, alto: 3.5 };
const COLUMNAS = 6, FILAS = 5, ANCHO = 16, FONDO = 12, PASO_X = 26, PASO_Z = 22, X0 = 286, Z0 = -96;
export const EDIFICIOS = (() => {
  const lista = [];
  let k = 0;
  for (let f = 0; f < FILAS; f++) for (let c = 0; c < COLUMNAS; c++) {
    if (f === 2 && (c === 2 || c === 3)) continue;   // (ahí va el edificio central, que ocupa dos)
    const cx = X0 + c * PASO_X, cz = Z0 + f * PASO_Z;
    lista.push({ id: `B-${String(lista.length + 1).padStart(2, '0')}`, x0: cx - ANCHO / 2, x1: cx + ANCHO / 2, z0: cz - FONDO / 2, z1: cz + FONDO / 2,
      alto: 5 + ((c * 7 + f * 3) % 4), cosa: COSAS[k++ % COSAS.length] });
  }
  const cz = Z0 + 2 * PASO_Z;
  lista.push({ id: 'CENTRAL', central: true, x0: X0 + 2 * PASO_X - ANCHO / 2, x1: X0 + 3 * PASO_X + ANCHO / 2, z0: cz - FONDO / 2 - 2, z1: cz + FONDO / 2, alto: 8, cosa: 'camaras' });
  return lista;
})();
// ¿En qué edificio estás? (null = afuera)
export const edificioEn = (x, z) => EDIFICIOS.find(e => x > e.x0 && x < e.x1 && z > e.z0 && z < e.z1) || null;
// La puerta de un edificio: el centro de su pared sur
export const puertaDe = e => ({ x: (e.x0 + e.x1) / 2, z: e.z1 });

// 💻 CYAN (o DEBUG), el primer dragón beta (diseño de Mathias): una computadora vieja con 4 cables de patas y 2 popups
// de publicidad como alas. Camina, y a veces VUELA (por encima de los techos). Es más rápido que Yellow.
// Cuando te alcanza NO te mata de una: te salen 2 popups en la pantalla y suena una musiquita muy fuerte.
// Cada popup que cierras hace salir MÁS (2, después 1, después ninguno: así no es imposible). Cuando cierras todos,
// Cyan se GLITCHEA: tiembla y aparece lejos de ti (sigue en el mapa), y por un rato no te busca. Si pasan 30 segundos con popups abiertos y Cyan cerca… te mata.
export const CYAN = {
  camina: 5, corre: 9.5, vuela: 11,   // m/s (tú corres a 12; Yellow corre a 7)
  vista: 28,                          // hasta dónde te ve
  alturaVuelo: 11,                    // para pasar por encima de los techos (los edificios miden de 5 a 8)
  alturaBaja: 4,                      // cuando vuela por la calle (bajito, así se ve que vuela)
  sube: 7,                            // qué tan rápido sube o baja (m/s)
  alcance: 1.8,                       // qué tan cerca tiene que llegar para sacarte los popups
  plazo: 30,                          // ⏱️ segundos que tienes para cerrar los popups
  cerca: 6,                           // a los 30 s te mata si está a menos de esto
  descanso: 10,                       // después de que cierras los popups, no te busca en estos segundos
  glitch: 0.7,                        // lo que dura el glitch antes de aparecer lejos
  lejos: 45,                          // …a cuántos metros de ti aparece (como mínimo)
};
export const nuevoCyan = (x = 350, z = -20) => ({ x, y: 0, z, rot: 0, modo: 'pasear', objetivo: null, volando: false, vuelo: 0, proximoVuelo: 5, popups: 0, cerrados: 0, cuenta: 0, descanso: 0, vel: 0, glitch: 0 });

// ¿La línea recta de a hasta b pasa por adentro de algún edificio (menos el de "salvo")?
export function cruzaEdificio(ax, az, bx, bz, salvo = null) {
  const largo = Math.hypot(bx - ax, bz - az), n = Math.ceil(largo / 0.8);
  for (let i = 1; i < n; i++) { const e = edificioEn(ax + (bx - ax) * i / n, az + (bz - az) * i / n); if (e && e !== salvo) return true; }
  return false;
}
// Un punto al azar en las calles (para pasear)
const BORDE = { x0: 274, x1: 426, z0: -108, z1: 18 };
export function puntoEnCalle(azar = Math.random) {
  for (let k = 0; k < 50; k++) { const x = BORDE.x0 + azar() * (BORDE.x1 - BORDE.x0), z = BORDE.z0 + azar() * (BORDE.z1 - BORDE.z0); if (!edificioEn(x, z)) return { x, z }; }
  return { x: 350, z: 14 };
}
// Hacia dónde camina para llegar a (x, z): si eso está adentro de un edificio y Cyan no, primero va a la puerta (y al revés: si
// Cyan está adentro y tú no, primero sale por su puerta)
function siguientePaso(c, x, z) {
  const suyo = edificioEn(c.x, c.z), tuyo = edificioEn(x, z);
  if (suyo && suyo !== tuyo) { const p = puertaDe(suyo); return Math.abs(c.z - p.z) < 0.6 && Math.abs(c.x - p.x) < 1 ? { x: p.x, z: p.z + 1.5 } : { x: p.x, z: p.z - 0.4 }; }
  if (tuyo && tuyo !== suyo) { const p = puertaDe(tuyo); return Math.hypot(c.x - p.x, c.z - (p.z + 1)) < 0.8 ? { x: p.x, z: p.z - 1 } : { x: p.x, z: p.z + 1 }; }
  return { x, z };
}

// Cada cuadro. j: tú ({ x, z, oculto }). Devuelve lo que pasó: 'popups' (te alcanzó), 'cerro' (cerraste los 2), 'mata', o null
export function tickCyan(c, dt, j, azar = Math.random) {
  const dist = Math.hypot(j.x - c.x, j.z - c.z);
  if (c.descanso > 0) c.descanso -= dt;
  // 👾 Glitcheándose: se queda temblando y después aparece lejos de ti (en una calle)
  if (c.glitch > 0) {
    c.glitch -= dt;
    if (c.glitch <= 0) {
      let p = puntoEnCalle(azar);
      for (let k = 0; k < 60 && Math.hypot(p.x - j.x, p.z - j.z) < CYAN.lejos; k++) p = puntoEnCalle(Math.random);
      c.x = p.x; c.z = p.z; c.y = 0; c.volando = false; c.vuelo = 0; c.objetivo = null;
    }
    return null;
  }
  // 🪟 Con los popups abiertos: no te suelta (aunque te metas en la caja) y cuenta los segundos
  if (c.modo === 'popups') {
    if (c.popups <= 0) { c.modo = 'pasear'; c.descanso = CYAN.descanso; c.glitch = CYAN.glitch; c.vel = 0; return 'cerro'; }
    c.cuenta += dt;
    if (c.cuenta >= CYAN.plazo && dist < CYAN.cerca) return 'mata';
    if (dist > 1.4) mover(c, dt, j.x, j.z, CYAN.corre);
    else c.vel = 0;
    return null;
  }
  // ✈️ Cada tanto se echa a volar un rato (paseando o persiguiéndote)
  if ((c.proximoVuelo -= dt) <= 0) { c.vuelo = 5 + azar() * 4; c.proximoVuelo = 7 + azar() * 7; if (c.modo === 'pasear') c.objetivo = puntoEnCalle(azar); }
  const mismo = c.y < 1.5 && edificioEn(c.x, c.z) === edificioEn(j.x, j.z);
  const teVe = !j.oculto && c.descanso <= 0 && dist < CYAN.vista && (c.y > 6 || mismo || !cruzaEdificio(c.x, c.z, j.x, j.z));
  if (teVe) c.modo = 'perseguir';
  else if (c.modo === 'perseguir' && (j.oculto || dist > CYAN.vista * 1.3)) { c.modo = 'pasear'; c.objetivo = null; }
  if (c.modo === 'perseguir') {
    if (dist < CYAN.alcance && c.y < 1.5 && !j.oculto) { c.modo = 'popups'; c.popups = 2; c.cerrados = 0; c.cuenta = 0; c.vel = 0; return 'popups'; }
    mover(c, dt, j.x, j.z, CYAN.corre);
    return null;
  }
  // Pasear: va a un punto de la calle
  if (!c.objetivo || Math.hypot(c.objetivo.x - c.x, c.objetivo.z - c.z) < 1) c.objetivo = puntoEnCalle(azar);
  mover(c, dt, c.objetivo.x, c.objetivo.z, CYAN.camina);
  return null;
}
// Se mueve hacia (x, z). Si un edificio le tapa el camino, VUELA por encima; cuando el camino está libre, aterriza
export function mover(c, dt, x, z, vel) {
  const adentro = (c.y < 1.5 && edificioEn(c.x, c.z)) || edificioEn(x, z);   // (volando por encima de un techo NO está adentro)
  const meta = adentro ? siguientePaso(c, x, z) : { x, z };
  if (c.vuelo > 0) c.vuelo -= dt;
  if (c.trabado > 0) c.trabado -= dt;
  const tapado = !adentro && cruzaEdificio(c.x, c.z, meta.x, meta.z);
  c.volando = !adentro && (tapado || c.vuelo > 0 || c.trabado > 0);
  const sobreTecho = c.y > 1.5 && edificioEn(c.x, c.z);
  const altura = !c.volando ? 0 : tapado || sobreTecho || c.trabado > 0 ? CYAN.alturaVuelo : CYAN.alturaBaja;
  c.y += Math.sign(altura - c.y) * Math.min(Math.abs(altura - c.y), CYAN.sube * dt);
  const dx = meta.x - c.x, dz = meta.z - c.z, d = Math.hypot(dx, dz);
  if (d < 0.01) { c.vel = 0; return; }
  c.rot = Math.atan2(dx, dz);
  // (si todavía está subiendo y adelante hay un edificio, primero termina de subir)
  const paso = Math.min(d, (c.volando ? CYAN.vuela : vel) * dt), nx = c.x + dx / d * paso, nz = c.z + dz / d * paso;
  if (c.y < 8.5 && !adentro && edificioEn(nx, nz)) { c.vel = 0; c.trabado = 1.5; return; }   // (chocó con una esquina: sube y la pasa volando)
  c.x = nx; c.z = nz; c.vel = paso / dt;
}
// Cerrar un popup (haciéndole clic). Salen más: los 2 primeros que cierras hacen salir 2 cada uno, los 3 siguientes 1,
// y después ya no sale ninguno. Devuelve cuántos popups NUEVOS salieron
export const nuevosAlCerrar = cerrados => (cerrados <= 2 ? 2 : cerrados <= 5 ? 1 : 0);
export function cerrarPopup(c) {
  if (c.modo !== 'popups' || c.popups <= 0) return 0;
  c.cerrados++;
  const nuevos = nuevosAlCerrar(c.cerrados);
  c.popups += nuevos - 1;
  return nuevos;
}
