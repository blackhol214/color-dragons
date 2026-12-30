// 👾 La DEBUG NIGHT (idea de Mathias): va después de la noche 5 y antes de la final. Funciones puras (se prueban con tests).
// No se recolecta nada: hay que SOBREVIVIR de las 12 AM a las 6 AM. El reloj se PARA si estás en tu caja,
// así que no te puedes quedar escondido para siempre: tienes que salir.
// Se juega en un mapa aparte: la fábrica abandonada (las salas d… de src/laboratorio.js)

export const HORAS = 6;              // de las 12 AM a las 6 AM
export const SEGUNDOS_POR_HORA = 60; // una hora del juego = 1 minuto de verdad (toda la noche: 6 minutos fuera de la caja)
export const FIN = HORAS * SEGUNDOS_POR_HORA;

// fase: 'jugando' → 'amanecio' (llegaste a las 6 AM). reloj: los segundos que ya pasaron (solo cuentan fuera de la caja)
export const nuevaDebug = () => ({ fase: 'jugando', reloj: 0, tiempo: 0 });

// Avanza la noche. enCaja: si estás escondido, el reloj no avanza. faltan: minijuegos que todavía no completas (aunque
// el reloj marque las 6 AM, NO amanece hasta que los completes todos: idea de Mathias). Devuelve true si justo amaneció
export function tickDebug(d, dt, enCaja = false, faltan = 0) {
  d.tiempo += dt;
  if (d.fase !== 'jugando') return false;
  if (!enCaja) d.reloj = Math.min(FIN, d.reloj + dt);
  if (d.reloj >= FIN && faltan <= 0) { d.fase = 'amanecio'; d.tiempo = 0; return true; }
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

// 💻 CYAN (o DEBUG), el primer dragón beta (diseño de Mathias): una laptop con 4 cables de patas y 2 popups de publicidad
// como alas. Paseando CAMINA por el piso. Cuando te ve, se echa a VOLAR y no se detiene hasta llegar a ti: aterriza enfrente
// y te salen los popups (con una musiquita muy fuerte). Si te escondes en tu caja, igual llega, se queda esperando al lado
// y después de un rato te QUITA LA CAJA: "ITS POPUP TIME". Cada popup que cierras hace salir MÁS (2, después 1, después
// ninguno). Cuando cierras todos, Cyan se GLITCHEA y aparece lejos. Si pasan 30 segundos con popups abiertos y Cyan cerca… te mata.
export const CYAN = {
  camina: 5, vuela: 11,               // m/s (tú corres a 12; Yellow corre a 7)
  vista: 28,                          // hasta dónde te ve
  alturaVuelo: 11,                    // para pasar por encima de los techos (los edificios miden de 5 a 8)
  alturaBaja: 4,                      // cuando vuela por la calle
  sube: 7,                            // qué tan rápido sube o baja (m/s)
  aterriza: 2,                        // a esta distancia de ti deja de avanzar y aterriza enfrente (Mathias: ¡2 metros como máximo!)
  espera: 8,                          // segundos que espera al lado de tu caja antes de quitártela
  descanso: 10,                       // después de llevarte, no te busca en estos segundos
  glitch: 0.7,                        // lo que dura el glitch antes de aparecer lejos
  lejos: 45,                          // …a cuántos metros de ti aparece (como mínimo)
};
export const nuevoCyan = (x = 350, z = -20) => ({ x, y: 0, z, rot: 0, modo: 'pasear', objetivo: null, volando: false, popups: 0, cerrados: 0, cuenta: 0, descanso: 0, vel: 0, glitch: 0, trabado: 0 });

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
// Un punto de la calle al que se llega caminando en línea recta (sin atravesar edificios)
function puntoAlcanzable(c, azar) {
  for (let k = 0; k < 30; k++) { const p = puntoEnCalle(azar); if (!cruzaEdificio(c.x, c.z, p.x, p.z)) return p; }
  return { x: c.x, z: c.z };
}
// Hacia dónde ir para llegar a (x, z): si eso está adentro de un edificio y Cyan no, primero va a la puerta (y al revés: si
// Cyan está adentro y tú no, primero sale por su puerta). suyo: el edificio donde está Cyan (con los pies en el piso)
function siguientePaso(c, suyo, x, z) {
  const tuyo = edificioEn(x, z);
  if (suyo && suyo !== tuyo) { const p = puertaDe(suyo); return Math.abs(c.z - p.z) < 0.6 && Math.abs(c.x - p.x) < 1 ? { x: p.x, z: p.z + 1.5 } : { x: p.x, z: p.z - 0.4 }; }
  if (tuyo && tuyo !== suyo) { const p = puertaDe(tuyo); return Math.hypot(c.x - p.x, c.z - (p.z + 1)) < 0.8 ? { x: p.x, z: p.z - 1 } : { x: p.x, z: p.z + 1 }; }
  return { x, z };
}
// 🛸 Te alcanzó: te agarra y a volar (Mathias: "que me lleve a volar ANTES, y mientras vuela me pone los popups, así más difícil >:)")
const agarrar = c => { c.modo = 'llevar'; c.popups = 0; c.cerrados = 0; c.cuenta = 0; c.vel = 0; c.vuelo = { t: 0, pasada: 0, meta: null, tp: 0, dir: null }; return 'agarra'; };
// Bajar (sin avanzar)
const bajar = (c, dt) => { c.volando = false; c.vel = 0; c.y = Math.max(0, c.y - CYAN.sube * dt); };

// Cada cuadro. j: tú ({ x, z, oculto }). Devuelve lo que pasó: 'te-vio' (despegó), 'espera' (aterrizó al lado de tu caja),
// 'agarra' (te alcanzó: ¡te lleva volando!), 'quita-caja' (te quitó la caja, y también te lleva), 'popups' (ya arriba, te tapa la vista), 'suelta' (se cansó y te soltó), o null
export function tickCyan(c, dt, j, azar = Math.random) {
  const dist = Math.hypot(j.x - c.x, j.z - c.z);
  if (c.expulsion) { tickExpulsion(c, dt); return null; }   // 🚀 (estabas jugando un minijuego: sale volando lejos)
  if (c.descanso > 0) c.descanso -= dt;
  // 👾 Glitcheándose: se queda temblando y después aparece lejos de ti (en una calle)
  if (c.glitch > 0) {
    c.glitch -= dt;
    if (c.glitch <= 0) {
      let p = puntoEnCalle(azar);
      for (let k = 0; k < 60 && Math.hypot(p.x - j.x, p.z - j.z) < CYAN.lejos; k++) p = puntoEnCalle(Math.random);
      c.x = p.x; c.z = p.z; c.y = 0; c.volando = false; c.objetivo = null;
    }
    return null;
  }
  if (c.modo === 'llevar') return tickVuelo(c, dt, j.dragones || [], azar);
  // 📦 Esperando al lado de tu caja: si sales, ¡popups! Si no, después de un rato te quita la caja
  if (c.modo === 'esperar') {
    c.vel = 0; c.cuenta += dt;
    if (!j.oculto) return agarrar(c);
    if (c.cuenta >= CYAN.espera) { agarrar(c); return 'quita-caja'; }
    return null;
  }
  // ✈️ Te vio: vuela hacia ti sin detenerse (aunque te escondas: ya te fijó) y aterriza enfrente
  if (c.modo === 'perseguir') {
    if (dist < CYAN.aterriza) {
      bajar(c, dt);
      if (c.y > 0.05) return null;
      if (j.oculto) { c.modo = 'esperar'; c.cuenta = 0; return 'espera'; }
      return agarrar(c);
    }
    // si estás adentro de un edificio: vuela hasta la puerta, aterriza ahí y entra caminando
    const tuyo = edificioEn(j.x, j.z), puerta = tuyo && puertaDe(tuyo);
    const caminando = (c.y < 1.5 && edificioEn(c.x, c.z)) || (puerta && Math.hypot(c.x - puerta.x, c.z - (puerta.z + 1)) < 1.5);
    mover(c, dt, j.x, j.z, CYAN.camina * 1.6, !caminando);
    return null;
  }
  // 🚶 Pasear: camina por el piso (no vuela) hasta que te ve
  const mismo = edificioEn(c.x, c.z) === edificioEn(j.x, j.z);
  const teVe = !j.oculto && c.descanso <= 0 && dist < CYAN.vista && (mismo || !cruzaEdificio(c.x, c.z, j.x, j.z));
  if (teVe) { c.modo = 'perseguir'; c.objetivo = null; return 'te-vio'; }
  if (!c.objetivo || Math.hypot(c.objetivo.x - c.x, c.objetivo.z - c.z) < 1) c.objetivo = puntoAlcanzable(c, azar);
  mover(c, dt, c.objetivo.x, c.objetivo.z, CYAN.camina, false);
  return null;
}
// 🛸 EL VUELO (idea de Mathias): cuando te alcanza, Cyan te lleva volando por encima de los otros dragones.
// Con ESPACIO te sueltas: si caes sobre un dragón (MENOS Azul) rebotas y él queda mareado. Si no… quedas aturdido en el piso
export const VUELO = {
  alto: 13, sube: 9,      // a cuántos metros vuela contigo, y qué tan rápido sube
  vel: 9,                 // m/s volando contigo
  cuelga: 2.2,            // cuánto cuelgas debajo de él
  pasadas: 4,             // por encima de cuántos dragones pasa antes de cansarse y soltarte
  pasadaMax: 6,           // segundos por pasada, como mucho (si un dragón se escapa, va por otro)
  sigue: 9,               // después de pasar por encima, sigue derecho estos metros
  radio: 0.95,            // caes "sobre" un dragón si estás a menos de esto de su centro (lo eligió Mathias: "vamos a hacerlo difícil")
  despacio: 5.5, frenaA: 3,   // …pero a menos de 3 m del dragón, Cyan frena a esta velocidad (m/s): así alcanzas a apretar
  cabeza: 2.4,            // a esta altura está la cabeza de los dragones
  mareo: 7, rebote: 13,   // segundos que queda mareado · qué tan alto rebotas (m/s)
  aturde: 3.5,            // segundos aturdido si fallas
  fallos: 3,              // si te caes al piso esta cantidad de veces en la noche, pierdes (regla de Mathias)
};
// ¿Se puede caer sobre él? (los que están adentro de un edificio, divididos o volando lejos, no)
const esColchon = d => d && !d.expulsion && !(d.minis && d.minis.length) && !edificioEn(d.x, d.z);
function tickVuelo(c, dt, dragones, azar) {
  const v = c.vuelo; v.t += dt; c.volando = true;
  c.y = Math.min(VUELO.alto, c.y + VUELO.sube * dt);
  if (c.y < 9) { c.vel = 0; return null; }   // (primero sube, para no chocar con los techos)
  if (!v.anuncios) { v.anuncios = true; c.popups = 2; return 'popups'; }   // 🪟 ya arriba: ¡popups! Te tapan la mira, ciérralos rápido
  if (v.pasada >= VUELO.pasadas) {   // se cansó: te suelta, pero no encima de un techo
    if (!edificioEn(c.x, c.z)) return 'suelta';
    c.x += Math.sin(c.rot) * VUELO.vel * dt; c.z += Math.cos(c.rot) * VUELO.vel * dt; return null;
  }
  if (!v.meta) {   // ¿por encima de quién pasa ahora? Primero Rosa (la primera de la lista); después, cualquiera distinto al anterior
    const hay = dragones.filter(d => esColchon(d) && d !== v.ultimo);
    v.meta = !hay.length ? puntoEnCalle(azar) : v.pasada === 0 ? hay[0] : hay[Math.floor(azar() * hay.length) % hay.length];
    v.tp = 0; v.dir = null;
  }
  v.tp += dt;
  const dx = v.meta.x - c.x, dz = v.meta.z - c.z, d = Math.hypot(dx, dz), antes = v.dir;
  if (!antes && d > 0.8) c.rot = Math.atan2(dx, dz);
  if (!antes && d <= 0.8) { v.dir = { x: Math.sin(c.rot), z: Math.cos(c.rot) }; v.falta = VUELO.sigue; }   // ya está encima: sigue derecho
  const vel = d < VUELO.frenaA ? VUELO.despacio : VUELO.vel;
  c.x += Math.sin(c.rot) * vel * dt; c.z += Math.cos(c.rot) * vel * dt; c.vel = vel;
  c.x = Math.max(BORDE.x0, Math.min(BORDE.x1, c.x)); c.z = Math.max(BORDE.z0, Math.min(BORDE.z1, c.z));   // (sin salirse del mapa)
  if (v.dir && (v.falta -= vel * dt) <= 0 || v.tp > VUELO.pasadaMax) { v.pasada++; v.ultimo = v.meta; v.meta = null; }
  return null;
}
// Te soltaste (o te soltó): Cyan se glitchea y aparece lejos, como cuando cierras sus popups
export function soltarDeCyan(c) { c.modo = 'pasear'; c.popups = 0; c.vuelo = null; c.objetivo = null; c.descanso = CYAN.descanso; c.glitch = CYAN.glitch; c.vel = 0; }
// 🎯 ¿Sobre qué dragón caes? El más cercano que esté justo abajo (o null). En la lista no va Azul: él NO es un colchón
export function caesSobre(x, z, dragones) {
  let mejor = null, cerca = VUELO.radio;
  for (const d of dragones) { if (!esColchon(d)) continue; const l = Math.hypot(d.x - x, d.z - z); if (l < cerca) { mejor = d; cerca = l; } }
  return mejor;
}
// 💫 Mareado: no hace nada por unos segundos
export function marear(d) { d.susto = 0; d.mareo = VUELO.mareo; d.vel = 0; if (d.punta) { d.modo = 'buscar'; d.punta = null; d.dir = null; d.lengua = 0; } else if (d.modo === 'cargar') d.modo = d.bolas ? 'pasear' : 'buscar'; }
// 😱 Congelado del susto: le vas a caer encima (si apretaste en verde, no se quita caminando mientras caes)
export function asustar(d) { d.susto = 1.5; d.vel = 0; }
const mareado = (d, dt) => { if (d.susto > 0) { d.susto -= dt; d.vel = 0; return true; } if (!(d.mareo > 0)) return false; d.mareo -= dt; d.vel = 0; return true; };
// Se mueve hacia (x, z). volar: true = va volando (bajito por la calle; alto si un edificio le tapa el camino).
// Caminando (volar = false) nunca atraviesa paredes: si choca con una esquina, busca otro camino
export function mover(c, dt, x, z, vel, volar = false) {
  const suyo = c.y < 1.5 ? edificioEn(c.x, c.z) : null, destino = edificioEn(x, z);   // (volando por encima de un techo NO está adentro)
  const meta = suyo || destino ? siguientePaso(c, suyo, x, z) : { x, z };
  if (c.trabado > 0) c.trabado -= dt;
  const tapado = !suyo && cruzaEdificio(c.x, c.z, meta.x, meta.z, destino);
  c.volando = !suyo && volar;
  const sobreTecho = c.y > 1.5 && edificioEn(c.x, c.z);
  const altura = !c.volando ? 0 : tapado || sobreTecho || c.trabado > 0 ? CYAN.alturaVuelo : CYAN.alturaBaja;
  c.y += Math.sign(altura - c.y) * Math.min(Math.abs(altura - c.y), CYAN.sube * dt);
  const dx = meta.x - c.x, dz = meta.z - c.z, d = Math.hypot(dx, dz);
  if (d < 0.01) { c.vel = 0; return; }
  c.rot = Math.atan2(dx, dz);
  const paso = Math.min(d, (c.volando ? CYAN.vuela : vel) * dt), nx = c.x + dx / d * paso, nz = c.z + dz / d * paso;
  const choca = edificioEn(nx, nz);
  if (c.y < 8.5 && choca && choca !== suyo && !(choca === destino && !c.volando)) {   // (no se mete en una pared)
    c.vel = 0;
    if (volar) c.trabado = 1.5;      // volando: sube más y pasa por encima
    else c.objetivo = null;          // caminando: busca otro camino
    return;
  }
  c.x = nx; c.z = nz; c.vel = paso / dt;
}
// Cerrar un popup (haciéndole clic). Salen más: los 2 primeros que cierras hacen salir 2 cada uno, los 3 siguientes 1,
// y después ya no sale ninguno. Devuelve cuántos popups NUEVOS salieron
export const nuevosAlCerrar = cerrados => (cerrados <= 2 ? 2 : cerrados <= 5 ? 1 : 0);
export function cerrarPopup(c) {
  if (c.modo !== 'llevar' || c.popups <= 0) return 0;
  c.cerrados++;
  const nuevos = nuevosAlCerrar(c.cerrados);
  c.popups += nuevos - 1;
  return nuevos;
}

// 💙 AZUL, el segundo dragón beta (diseño de Mathias): 25 ojos y UNA rueda, como monociclo. No entra a los edificios.
//   'pasear'     → rueda despacio por las calles
//   'camuflado'  → (el 30% de las veces) se vuelve invisible, menos 2 ojos y la rueda, y se queda quieto esperando
//   'recarga'    → estabas cerca de su camuflaje: gira la rueda en el lugar… ¡y te embiste!
//   'alarma'     → te vio: suena una alarma RUIDOSÍSIMA un segundo, apuntándote
//   'embestir'   → sale disparado en línea recta hacia donde estabas (más rápido que tú). Si te hiciste a un lado, se pasa…
//   'estrellado' → …y se estrella: queda mareado un rato
// Si te atropella NO te mata de una: quedas aturdido 3 segundos. Al 3er golpe… valiste 🍔. Y si falla 5 embistes SEGUIDOS,
// invoca a un YELLOW GLITCHEADO (sin colores) que te persigue aunque estés en tu caja y te saca de ella
export const AZUL = {
  rueda: 3,          // m/s paseando
  llamado: 11,       // m/s cuando va corriendo a la alarma de Café
  embiste: 19,       // m/s embistiendo (tú corres a 12: hay que esquivarlo, no ganarle)
  vista: 24,         // hasta dónde te ve
  alarma: 1,         // segundos de alarma antes de salir
  recarga: 0.8,      // segundos que se recarga cuando sale del camuflaje
  cercaCamuflaje: 8, // a esta distancia de su camuflaje, te descubre
  camuflaje: 0.3,    // 30% de las veces se camufla
  camuflajeMax: 25,  // segundos que espera camuflado (después vuelve a rodar)
  sigue: 6,          // embistiendo, sigue estos metros más allá de donde estabas
  mareado: 3,        // segundos estrellado
  alcance: 1.4,      // qué tan cerca te tiene que pasar para atropellarte
  golpes: 3,         // al 3er golpe te mata
  aturdido: 3,       // segundos que quedas aturdido después de cada golpe
  fallidos: 5,       // embistes fallidos SEGUIDOS para invocar al Yellow glitcheado
};
export const nuevoAzul = (x = 380, z = 10) => ({ x, z, rot: 0, modo: 'pasear', t: 0, objetivo: null, dir: null, falta: 0, vel: 0, giro: 0, golpes: 0, fallidos: 0 });
// Un punto de la calle al que se pueda llegar rodando en línea recta (sin atravesar edificios)
function destinoRodando(a, azar) {
  for (let k = 0; k < 30; k++) { const p = puntoEnCalle(azar); if (!cruzaEdificio(a.x, a.z, p.x, p.z)) return p; }
  return { x: a.x, z: a.z };
}
const apuntar = (a, j) => { const dx = j.x - a.x, dz = j.z - a.z, d = Math.hypot(dx, dz) || 1; a.dir = { x: dx / d, z: dz / d }; a.rot = Math.atan2(dx, dz); a.falta = d + AZUL.sigue; };

// Cada cuadro. j: tú ({ x, z, oculto }). Devuelve: 'alarma', 'camufla', 'recarga', 'estrella' (falló), 'invoca' (falló 5 seguidos),
// 'golpe' (te atropelló: quedas aturdido), 'mata' (era el 3er golpe) o null
export function tickAzul(a, dt, j, azar = Math.random) {
  a.t += dt;
  if (a.expulsion) { tickExpulsion(a, dt); return null; }
  const dist = Math.hypot(j.x - a.x, j.z - a.z);
  const teVe = !j.oculto && dist < AZUL.vista && !edificioEn(j.x, j.z) && !cruzaEdificio(a.x, a.z, j.x, j.z);
  if (a.modo === 'pasear') {
    if (teVe) { a.modo = 'alarma'; a.t = 0; a.vel = 0; apuntar(a, j); return 'alarma'; }
    if (a.llamado && (a.llamado.queda -= dt) <= 0) a.llamado = null;   // 🚨 (ya se le olvidó la alarma)
    if (!a.objetivo || Math.hypot(a.objetivo.x - a.x, a.objetivo.z - a.z) < 0.8) {
      if (a.llamado) { if (Math.hypot(a.llamado.x - a.x, a.llamado.z - a.z) < 4 || ++a.llamado.saltos > 8) a.llamado = null; else { a.objetivo = acercarse(a, a.llamado, azar); return null; } }
      if (a.objetivo && azar() < AZUL.camuflaje) { a.modo = 'camuflado'; a.t = 0; a.vel = 0; a.objetivo = null; return 'camufla'; }
      a.objetivo = destinoRodando(a, azar);
    }
    const dx = a.objetivo.x - a.x, dz = a.objetivo.z - a.z, d = Math.hypot(dx, dz);
    if (d > 0.01) { const paso = Math.min(d, (a.llamado ? AZUL.llamado : AZUL.rueda) * dt); a.x += dx / d * paso; a.z += dz / d * paso; a.rot = Math.atan2(dx, dz); a.vel = paso / dt; }
    return null;
  }
  if (a.modo === 'camuflado') {
    a.vel = 0;
    if (!j.oculto && dist < AZUL.cercaCamuflaje && !cruzaEdificio(a.x, a.z, j.x, j.z)) { a.modo = 'recarga'; a.t = 0; apuntar(a, j); return 'recarga'; }
    if (a.t > AZUL.camuflajeMax) { a.modo = 'pasear'; a.t = 0; }
    return null;
  }
  if (a.modo === 'alarma' || a.modo === 'recarga') {
    if (!j.oculto) apuntar(a, j);   // (te sigue apuntando mientras suena la alarma)
    if (a.t >= (a.modo === 'alarma' ? AZUL.alarma : AZUL.recarga)) { a.modo = 'embestir'; a.t = 0; }
    return null;
  }
  if (a.modo === 'embestir') {
    const paso = Math.min(a.falta, AZUL.embiste * dt), nx = a.x + a.dir.x * paso, nz = a.z + a.dir.z * paso;
    if (edificioEn(nx, nz) || nx < 272 || nx > 428 || nz < -110 || nz > 20) return fallo(a);   // ¡PUM! contra una pared
    a.x = nx; a.z = nz; a.falta -= paso; a.vel = AZUL.embiste;
    if (!j.oculto && dist < AZUL.alcance) {   // ¡te atropelló! (y él también se estrella)
      a.golpes++; a.fallidos = 0; a.modo = 'estrellado'; a.t = 0; a.vel = 0;
      return a.golpes >= AZUL.golpes ? 'mata' : 'golpe';   // (esta línea la escribió Mathias)
    }
    if (a.falta <= 0) return fallo(a);   // se pasó de largo: frena de golpe y se cae
    return null;
  }
  if (a.modo === 'estrellado') {
    a.vel = 0;
    if (a.t >= AZUL.mareado) { a.modo = 'pasear'; a.t = 0; a.objetivo = null; }
    return null;
  }
  return null;
}
// Falló el embiste: se estrella. Si ya van 5 seguidos, invoca al Yellow glitcheado
function fallo(a) {
  a.modo = 'estrellado'; a.t = 0; a.vel = 0; a.fallidos++;
  if (a.fallidos >= AZUL.fallidos) { a.fallidos = 0; return 'invoca'; }
  return 'estrella';
}

// 🟡👾 YELLOW GLITCHEADO (lo invoca Azul): un Yellow sin colores (como cuando a un juego se le pierden las texturas).
// Te persigue AUNQUE estés en tu caja, atravesando paredes (está glitcheado), y cuando te alcanza te SACA de la caja
// y desaparece. Si en 25 segundos no te alcanza, también desaparece
export const YELLOW_GLITCH = { vel: 8, alcance: 1.3, dura: 25 };
export const nuevoYellowGlitch = (x, z) => ({ x, z, rot: 0, t: 0 });
// Devuelve 'saca' (te alcanzó), 'se-va' (se acabó su tiempo) o null
export function tickYellowGlitch(y, dt, j) {
  y.t += dt;
  if (y.t >= YELLOW_GLITCH.dura) return 'se-va';
  const dx = j.x - y.x, dz = j.z - y.z, d = Math.hypot(dx, dz);
  if (d < YELLOW_GLITCH.alcance) return 'saca';
  const paso = Math.min(d, YELLOW_GLITCH.vel * dt);
  y.x += dx / d * paso; y.z += dz / d * paso; y.rot = Math.atan2(dx, dz);
  return null;
}

// 🌀 40 Y 04 (dragón beta #3, diseño de Mathias: "404", como el error de internet). Son dos fantasmas-portal que flotan
// y atraviesan paredes:
//   🟣 04 (magenta, enojada) busca a OTRO dragón (Cyan o Azul) y siempre flota a su lado
//   ⚫ 40 (negro, feliz) te persigue (es lento: puedes escapar corriendo, y la caja te esconde).
//      Si te atrapa, te mete en su portal… ¡y sales por 04, justo al lado de otro dragón!
// (Mathias cambió los papeles el 25 de diciembre: antes te atrapaba 04)
export const PORTAL = {
  flota04: 7, flota40: 6.5,   // m/s (tú corres a 12)
  vista40: 22,                // hasta dónde te ve 40
  alcance40: 1.4,             // qué tan cerca tiene que llegar 40 para meterte en el portal
  junto: 3.5,                 // a qué distancia de su dragón flota 04
  cambia: 20,                 // cada cuántos segundos 04 se va con otro dragón
  descanso: 8,                // después de usar el portal, 40 descansa
};
export const nuevo04 = (x = 300, z = -100) => ({ x, z, y: 0, rot: 0, t: 0, cual: 0 });
export const nuevo40 = (x = 400, z = -100) => ({ x, z, y: 0, rot: 0, modo: 'pasear', objetivo: null, descanso: 0, vel: 0 });
const flotarHacia = (d, x, z, vel, dt) => {
  const dx = x - d.x, dz = z - d.z, dist = Math.hypot(dx, dz);
  if (dist < 0.05) { d.vel = 0; return dist; }
  const paso = Math.min(dist, vel * dt); d.x += dx / dist * paso; d.z += dz / dist * paso; d.rot = Math.atan2(dx, dz); d.vel = paso / dt;
  return dist;
};
// 🟣 04: flota al lado de uno de los otros dragones (dragones: [{ x, z }, ...]); cada tanto cambia de dragón
export function tick04(d, dt, dragones) {
  if (mareado(d, dt)) return;
  if (d.expulsion) { tickExpulsion(d, dt); return; }
  d.t += dt;
  if (d.t >= PORTAL.cambia) { d.t = 0; d.cual++; }
  const otro = dragones.length ? dragones[d.cual % dragones.length] : null;
  if (!otro) return;
  flotarHacia(d, otro.x + PORTAL.junto, otro.z, PORTAL.flota04, dt);   // (a un costado)
}
// ¿Dónde sales si te mete en el portal? Por 04. (Si 04 está adentro de las paredes de un edificio, sales por la puerta de ese edificio)
export function salidaPortal(d04) {
  const e = edificioEn(d04.x, d04.z);
  if (!e) return { x: d04.x, z: d04.z };
  const p = puertaDe(e); return { x: p.x, z: p.z + 1.5 };
}
// ⚫ 40: te persigue flotando; si te alcanza devuelve { ev: 'portal', destino } (sales por 04). Si no, null
export function tick40(c, dt, j, d04, azar = Math.random) {
  if (mareado(c, dt)) return null;
  if (c.expulsion) { tickExpulsion(c, dt); return null; }
  if (c.descanso > 0) c.descanso -= dt;
  const dist = Math.hypot(j.x - c.x, j.z - c.z);
  const mismo = edificioEn(c.x, c.z) === edificioEn(j.x, j.z);
  const teVe = !j.oculto && c.descanso <= 0 && dist < PORTAL.vista40 && (mismo || !cruzaEdificio(c.x, c.z, j.x, j.z));
  if (teVe) c.modo = 'perseguir';
  else if (c.modo === 'perseguir' && (j.oculto || c.descanso > 0 || dist > PORTAL.vista40 * 1.3)) { c.modo = 'pasear'; c.objetivo = null; }
  if (c.modo === 'perseguir') {
    if (dist < PORTAL.alcance40) {   // 🌀 ¡te metió en el portal!
      c.modo = 'pasear'; c.descanso = PORTAL.descanso; c.objetivo = null; c.vel = 0;
      return { ev: 'portal', destino: salidaPortal(d04) };
    }
    flotarHacia(c, j.x, j.z, PORTAL.flota40, dt);   // (los fantasmas atraviesan paredes)
    return null;
  }
  if (!c.objetivo || Math.hypot(c.objetivo.x - c.x, c.objetivo.z - c.z) < 1) c.objetivo = puntoEnCalle(azar);
  flotarHacia(c, c.objetivo.x, c.objetivo.z, PORTAL.flota40 * 0.6, dt);
  return null;
}

// 🩷 ROSA (dragón beta #4, cuaderno de Mathias: "pink / tangle u"): un monstruo de BABA con una LENGUA pegajosa larguísima (idea de Mathias).
// Se arrastra lento (dejando baba) y TE BUSCA: aunque no te vea, siempre va hacia lugares cerca de donde andas. Si te ve, te
// persigue; y si estás a menos de 16 m te LANZA la lengua, como un lazo de vaquero: va DESPACIO y derecho a donde estabas, así que la
// puedes ESQUIVAR (idea de Mathias). Si te toca, te enreda: aprieta L a tiempo o la lengua se CONTRAE y te jala a su boca. Si falla, la recoge y ella descansa.
// Como es baba, entra a los edificios (por la puerta)
export const ROSA = {
  arrastra: 3.6,   // m/s persiguiéndote (tú corres a 12: lenta)
  busca: 2.4,      // m/s buscándote
  vista: 18,       // hasta dónde te ve
  alcance: 2.2,    // a esta distancia te enreda con la lengua
  olfato: 22,      // buscando, va a lugares a menos de esto de ti
  lanza: 16,       // 🩷 si te ve a menos de esto, te LANZA la lengua (idea de Mathias: ¡que la estire MÁS!)
  carga: 0.5,      // segundos que abre la boca y saca la lengua antes de lanzarla (tu aviso para esquivar)
  lenguaVel: 9,     // m/s que vuela la lengua lanzada (tú corres a 12: ¡se puede esquivar!)
  lenguaVuelve: 14, // m/s a los que la recoge si falla
  lenguaLlega: 20,  // metros que vuela antes de caer
  lenguaToca: 1,    // si te pasa a menos de esto, te atrapa
  seVa: 10, huye: 9, // si te sueltas, se va lejos: estos segundos, a estos m/s (y mientras se va, no te atrapa)
  descansa: 3,     // si falla (la esquivaste), la lengua vuelve y ella descansa estos segundos
};
export const nuevaRosa = (x = 285, z = 10) => ({ x, z, y: 0, rot: 0, modo: 'buscar', objetivo: null, vel: 0, trabado: 0, lengua: 0, punta: null, dir: null, descanso: 0 });
// Un lugar de la calle cerca de ti (para "buscarte")
function lugarCercaDe(j, azar) {
  for (let k = 0; k < 60; k++) { const p = puntoEnCalle(azar); if (Math.hypot(p.x - j.x, p.z - j.z) < ROSA.olfato) return p; }
  return { x: j.x, z: j.z };
}
// ¿La lengua chocó con una pared? Sí, si entró o salió de un edificio por un lugar que no es la puerta
function chocaPared(antes, ahora) {
  const e0 = edificioEn(antes.x, antes.z), e1 = edificioEn(ahora.x, ahora.z);
  if (e0 === e1) return false;
  const p = puertaDe(e1 || e0); return Math.hypot(ahora.x - p.x, ahora.z - p.z) > 2;
}
// Cada cuadro. Devuelve 'carga' (abrió la boca), 'lanza' (te lanzó la lengua), 'falla' (la esquivaste), 'enreda' (te atrapó: te come) o null
export function tickRosa(r, dt, j, azar = Math.random) {
  if (mareado(r, dt)) return null;
  if (r.expulsion) { tickExpulsion(r, dt); return null; }
  if (r.descanso > 0) r.descanso -= dt;
  const dist = Math.hypot(j.x - r.x, j.z - r.z);
  // 💪 Cargando: abre la boca y saca la lengua mirándote… y al final la lanza hacia donde estás en ese momento
  if (r.modo === 'cargar') {
    r.vel = 0; r.carga += dt;
    if (!j.oculto && dist > 0.01) { r.dir = { x: (j.x - r.x) / dist, z: (j.z - r.z) / dist }; r.rot = Math.atan2(r.dir.x, r.dir.z); }
    if (r.carga < ROSA.carga) return null;
    if (!r.dir) { r.modo = 'buscar'; return null; }   // (te escondiste antes de que apuntara)
    r.modo = 'lanzar'; r.lengua = 0; r.punta = { x: r.x, z: r.z };
    return 'lanza';
  }
  // 🩷 La lengua en camino: apuntó a donde estabas (r.dir) y ya NO cambia de dirección. Por eso, si te mueves, pasa de largo
  if (r.modo === 'lanzar') {
    r.vel = 0; r.rot = Math.atan2(r.dir.x, r.dir.z);
    const paso = ROSA.lenguaVel * dt, antes = r.punta;
    r.lengua += paso; r.punta = { x: antes.x + r.dir.x * paso, z: antes.z + r.dir.z * paso };
    if (!j.oculto && Math.hypot(j.x - r.punta.x, j.z - r.punta.z) < ROSA.lenguaToca) return 'enreda';   // 🫴 ¡te enredó! Aprieta L
    if (r.lengua >= ROSA.lenguaLlega || chocaPared(antes, r.punta)) { r.modo = 'recoger'; return 'falla'; }   // cayó al piso o chocó con una pared
    return null;
  }
  if (r.modo === 'recoger') {   // la lengua vuelve solito (falló o te soltaste) y después ella descansa un ratito
    r.vel = 0;
    const d = r.punta ? Math.hypot(r.punta.x - r.x, r.punta.z - r.z) : 0;
    r.lengua = Math.max(0, d - ROSA.lenguaVuelve * dt);
    if (d > 0) { const k = r.lengua / d; r.punta = { x: r.x + (r.punta.x - r.x) * k, z: r.z + (r.punta.z - r.z) * k }; }
    if (r.lengua <= 0) { r.modo = 'buscar'; r.punta = null; r.dir = null; r.objetivo = null; r.descanso = Math.max(r.descanso, ROSA.descansa); }
    return null;
  }
  // 👋 Te soltaste: se va lejos y no te hace caso. (Antes se quedaba pegada a ti y te atrapaba otra vez enseguida: no había escape.
  // Bug encontrado por Mathias)
  if (r.seVa > 0) {
    r.seVa -= dt;
    if (!r.objetivo || Math.hypot(r.objetivo.x - r.x, r.objetivo.z - r.z) < 1) {
      let p = puntoEnCalle(azar);   // el lugar más lejos de ti, de varios al azar
      for (let k = 0; k < 20; k++) { const q = puntoEnCalle(azar); if (Math.hypot(q.x - j.x, q.z - j.z) > Math.hypot(p.x - j.x, p.z - j.z)) p = q; }
      r.objetivo = p; r.via = null;
    }
    const v = rumbo(r, r.objetivo, azar); mover(r, dt, v.x, v.z, ROSA.huye, false);
    if (!r.objetivo) r.via = null;
    if (r.seVa <= 0) r.objetivo = null;
    return null;
  }
  const mismo = edificioEn(r.x, r.z) === edificioEn(j.x, j.z);
  const teVe = !j.oculto && dist < ROSA.vista && (mismo || !cruzaEdificio(r.x, r.z, j.x, j.z));
  if (teVe) r.modo = 'perseguir';
  else if (r.modo === 'perseguir') { r.modo = 'buscar'; r.objetivo = null; }
  if (r.modo === 'perseguir') {
    if (dist < ROSA.alcance) { r.vel = 0; return 'enreda'; }   // 🫴 ¡te enredó! (esta línea la escribió Mathias)
    if (dist < ROSA.lanza && r.descanso <= 0) { r.modo = 'cargar'; r.carga = 0; r.vel = 0; return 'carga'; }   // 🩷 ¡abre la boca y saca la lengua!
    mover(r, dt, j.x, j.z, ROSA.arrastra, false);
    return null;
  }
  // 🔍 Buscando: va a lugares cerca de ti (aunque no te vea)
  if (!r.objetivo || Math.hypot(r.objetivo.x - r.x, r.objetivo.z - r.z) < 1) { r.objetivo = lugarCercaDe(j, azar); r.via = null; }
  const v = rumbo(r, r.objetivo, azar);
  mover(r, dt, v.x, v.z, ROSA.busca, false);
  if (!r.objetivo) r.via = null;   // (mover la dejó sin objetivo: chocó)
  return null;
}
// 🧭 Para caminar por las calles: si un edificio tapa el camino derecho a la meta, primero va a un punto intermedio de la calle
// (al que sí llega derecho) que la deje más cerca de la meta. Así da la vuelta a los edificios
function rumbo(r, meta, azar) {
  if (!cruzaEdificio(r.x, r.z, meta.x, meta.z)) { r.via = null; return meta; }
  if (r.via && Math.hypot(r.via.x - r.x, r.via.z - r.z) > 1 && !cruzaEdificio(r.x, r.z, r.via.x, r.via.z)) return r.via;
  let mejor = null, mejorD = Infinity;
  for (let k = 0; k < 40; k++) {
    const p = puntoEnCalle(azar); if (Math.hypot(p.x - r.x, p.z - r.z) < 3 || cruzaEdificio(r.x, r.z, p.x, p.z)) continue;
    const d = Math.hypot(p.x - meta.x, p.z - meta.z); if (d < mejorD) { mejor = p; mejorD = d; }
  }
  r.via = mejor && mejorD < Math.hypot(r.x - meta.x, r.z - meta.z) + 6 ? mejor : null;
  if (!r.via) r.objetivo = null;   // (no encontró por dónde: probará otro lugar)
  return r.via || { x: r.x, z: r.z };
}

// 💪 FORCEJEAR (idea de Mathias): cuando la lengua de Rosa te atrapa, NO te come de una. Tienes que apretar L (o tocar el
// botón) 10 veces antes de que se acabe el tiempo para soltarte. Si no alcanzas… te come
export const FORCEJEO = { veces: 10, tiempo: 2.5, descansoRosa: 4 };
export const nuevoForcejeo = () => ({ t: 0, apretadas: 0 });
// Cada apretada de L. Devuelve 'suelta' si con esa ya llegaste a 10
export function apretarL(f) { f.apretadas++; return f.apretadas >= FORCEJEO.veces ? 'suelta' : null; }
// Cada cuadro. Devuelve 'come' si se acabó el tiempo sin soltarte
export function tickForcejeo(f, dt) { f.t += dt; return f.apretadas < FORCEJEO.veces && f.t >= FORCEJEO.tiempo ? 'come' : null; }
// 😱 No apretaste a tiempo: la lengua se CONTRAE (idea de Mathias) y te arrastra hacia su boca, cada vez más rápido.
// t: segundos desde que empezó a contraerse. Mueve a j y devuelve true cuando ya estás frente a su boca
export const CONTRAE = { acelera: 60, frente: 3 };   // m/s² y a cuántos metros de Rosa te deja
export function contraer(j, r, t, dt) {
  const dx = r.x - j.x, dz = r.z - j.z, d = Math.hypot(dx, dz), falta = d - CONTRAE.frente;
  if (falta <= 0) return true;
  const paso = Math.min(falta, CONTRAE.acelera * t * dt);
  j.x += dx / d * paso; j.z += dz / d * paso;
  return falta - paso < 0.01;
}
// Te soltaste: la lengua vuelve con Rosa y ella se va lejos (para que alcances a escapar)
export function soltarDeRosa(r) { r.modo = 'recoger'; r.descanso = FORCEJEO.descansoRosa; r.seVa = ROSA.seVa; }

// 🖥️ LOS MINIJUEGOS: cada uno está en una computadora vieja, escondida adentro de un edificio
export const MINIJUEGOS = [{ id: 'yellow', edificio: 'B-08' }, { id: 'papeles', edificio: 'B-15' }, { id: 'bugs', edificio: 'B-20' }];   // (el B-15 lo eligió Mathias)
export function compuDe(mj) {
  const e = EDIFICIOS.find(q => q.id === mj.edificio);
  return { x: (e.x0 + e.x1) / 2 + 4.5, z: e.z0 + 1.2, edificio: e };
}
export const CERCA_COMPU = 2.2;   // qué tan cerca tienes que estar para jugar (con E)
// 🚀 Mientras juegas un minijuego, los dragones te evitan: si se acercan, SALEN VOLANDO lejos (idea de Mathias)
export const ESPACIO_MINIJUEGO = 7;   // metros: más cerca que esto, sale volando
export function expulsar(d, j, azar = Math.random) {
  let p = puntoEnCalle(azar);
  for (let k = 0; k < 60 && Math.hypot(p.x - j.x, p.z - j.z) < 45; k++) p = puntoEnCalle(Math.random);
  d.expulsion = { t: 0, x0: d.x, z0: d.z, x1: p.x, z1: p.z };
  d.modo = 'pasear'; d.objetivo = null; d.vel = 0;
}
// Vuela en una curva alta (como si lo lanzaran) hasta el otro lado. Devuelve true mientras sigue volando
export function tickExpulsion(d, dt) {
  const e = d.expulsion; e.t += dt;
  const k = Math.min(1, e.t / 1.6);
  d.x = e.x0 + (e.x1 - e.x0) * k; d.z = e.z0 + (e.z1 - e.z0) * k; d.y = Math.sin(k * Math.PI) * 22;
  d.rot = (d.rot || 0) + dt * 12;   // (dando vueltas)
  if (k >= 1) { d.expulsion = null; d.y = 0; return false; }
  return true;
}

// 🟢 VERDE, la marioneta de trapo (cerebro diseñado por Mathias). PASEA por las calles.
//   por siempre: si <distancia a Jugador < 2> → te COME · si no, si <estás en su campo de vista> → escupe plasma MIENTRAS CAMINA
// Cada bola deja una mancha GRANDE, que es como una mina: si nadie la pisa, espera casi toda la noche. Cuando la pisas,
// Verde se ALERTA (sabe dónde estás y escupe más rápido) y a esa mancha le quedan 90 segundos. Solo frena ADENTRO de la mancha.
export const VERDE = {
  come: 2,          // metros: más cerca que esto, te come
  camina: 3,        // m/s paseando…
  caminaAlerta: 5,  // …y cuando está alertado va hacia ti (tú corres a 12, o a 6 en una mancha)
  vista: 24,        // hasta dónde te ve
  campo: 75,        // grados que ve hacia cada lado de donde camina (¡por la espalda no te ve!)
  cadencia: 3,      // segundos entre escupidas…
  cadenciaAlerta: 1.3,   // …y cuando está alertado
  carga: 0.6,       // segundos con la boca abierta antes de escupir (¡tu aviso!)
  alerta: 8,        // segundos que dura alertado
  bolaVel: 13,      // m/s que vuela la bola
  mancha: 3,        // radio de la mancha (6 metros de lado a lado)
  espera: 300,      // segundos que dura una mancha que nadie pisa (la noche son 360)
  pisada: 90,       // segundos que le quedan desde que la pisas
  frena: 0.5,       // adentro de la mancha vas a la mitad de velocidad
  maximo: 24,       // nunca hay más manchas que estas
};
export const nuevoVerde = (x = 362, z = 7) => ({ x, z, y: 0, rot: 0, vel: 0, objetivo: null, via: null, trabado: 0, modo: 'pasear', t: 0, espera: 1, alerta: 0, destino: null, bolas: [], manchas: [], frenado: false });
// ¿Te ve? Tienes que estar cerca, sin paredes en el medio y DELANTE de él. Alertado mira para todos lados
export function verdeTeVe(v, j) {
  const dx = j.x - v.x, dz = j.z - v.z;
  if (j.oculto || Math.hypot(dx, dz) > VERDE.vista || cruzaEdificio(v.x, v.z, j.x, j.z) || edificioEn(j.x, j.z) !== edificioEn(v.x, v.z)) return false;
  if (v.alerta > 0) return true;
  const giro = Math.atan2(dx, dz) - v.rot;
  return Math.abs(Math.atan2(Math.sin(giro), Math.cos(giro))) < VERDE.campo * Math.PI / 180;
}
// Cada cuadro. j.aire: true si estás saltando (así no pisas). Devuelve 'come', 'alerta', 'escupe', 'cae' o null.
// Y deja en v.frenado si estás adentro de una mancha
export function tickVerde(v, dt, j, azar = Math.random) {
  let ev = null;
  if (v.alerta > 0) v.alerta = Math.max(0, v.alerta - dt);
  // 1) las bolas que van volando: cuando caen, dejan una mancha
  for (const b of v.bolas) b.t += dt;
  for (const b of v.bolas.filter(q => q.t >= q.dura)) {
    ev = 'cae';
    if (v.manchas.some(m => Math.hypot(m.x - b.x1, m.z - b.z1) < 1.5)) continue;   // (ya había una ahí)
    v.manchas.push({ x: b.x1, z: b.z1, pisada: false, vida: VERDE.espera });
    if (v.manchas.length > VERDE.maximo) v.manchas.shift();
  }
  v.bolas = v.bolas.filter(b => b.t < b.dura);
  // 2) las manchas: esperan… hasta que pisas una
  v.frenado = false;
  const enElPiso = !j.aire && !edificioEn(j.x, j.z);
  for (const m of v.manchas) {
    m.vida -= dt;
    if (!enElPiso || Math.hypot(j.x - m.x, j.z - m.z) > VERDE.mancha) continue;
    v.frenado = true;
    if (!m.pisada) { m.pisada = true; m.vida = VERDE.pisada; v.alerta = VERDE.alerta; v.espera = Math.min(v.espera, 0.3); ev = 'alerta'; }
  }
  v.manchas = v.manchas.filter(m => m.vida > 0);
  if (v.expulsion) { tickExpulsion(v, dt); return ev; }   // 🚀 (estabas jugando un minijuego: sale volando lejos)
  if (mareado(v, dt)) return ev;
  // 3) el cerebro de Mathias: ¿comer o escupir?
  if (!j.oculto && Math.hypot(j.x - v.x, j.z - v.z) < VERDE.come && edificioEn(j.x, j.z) === edificioEn(v.x, v.z)) return 'come';
  v.espera -= dt;
  if (v.modo === 'cargar') {
    v.t += dt;
    if (v.t >= VERDE.carga) {
      const d = v.destino, largo = Math.hypot(d.x - v.x, d.z - v.z);
      v.bolas.push({ x0: v.x, z0: v.z, x1: d.x, z1: d.z, alto: 1.5 + largo * 0.12, t: 0, dura: Math.max(0.35, largo / VERDE.bolaVel) });
      v.modo = 'pasear'; v.espera = v.alerta > 0 ? VERDE.cadenciaAlerta : VERDE.cadencia;
      ev = ev || 'escupe';
    }
  } else if (v.espera <= 0 && verdeTeVe(v, j)) { v.modo = 'cargar'; v.t = 0; v.destino = { x: j.x, z: j.z }; }
  // 4) y nunca deja de caminar: pasea por las calles, o va hacia ti si está alertado
  const teBusca = v.alerta > 0 && !j.oculto && !edificioEn(j.x, j.z);
  if (teBusca) v.objetivo = { x: j.x, z: j.z };
  else if (!v.objetivo || Math.hypot(v.objetivo.x - v.x, v.objetivo.z - v.z) < 1.5) { v.objetivo = puntoEnCalle(azar); v.via = null; }
  const p = rumbo(v, v.objetivo, azar);
  mover(v, dt, p.x, p.z, teBusca ? VERDE.caminaAlerta : VERDE.camina, false);
  if (!v.objetivo) v.via = null;
  return ev;
}
// Dónde va una bola ahora (sale de la boca, sube y cae)
export function lugarBola(b) {
  const k = Math.min(1, b.t / b.dura);
  return { x: b.x0 + (b.x1 - b.x0) * k, y: 1.75 * (1 - k) + Math.sin(k * Math.PI) * b.alto, z: b.z0 + (b.z1 - b.z0) * k };
}

// 🟠 NARANJA, el bloque con cuernos (cerebro diseñado por Mathias, en bloques de Scratch):
//   al recibir "split": repetir 4 (crear clon de mí) · fijar <¿puede dividirse?> a falso
//   al recibir "join": fijar <¿puede dividirse?> a verdadero
// Un TAXI LOCO: corre a toda velocidad por todo el lugar. Si te ve de cerca, se divide en 4 minis (cada uno con un cuerno), que te
// llevan a empujones hacia un lugar AL AZAR: te pueden salvar de Cyan… o llevarte directo a él. Después se juntan y sigue corriendo
export const NARANJA = {
  corre: 14,              // m/s: el grande, por todo el lugar (tú corres a 12)
  corren: 20,             // m/s: los minis, a toda velocidad
  vista: 15, campo: 75,   // hasta dónde te ve (solo de cerca), y cuántos grados hacia cada lado de donde corre
  minis: 4,
  toca: 1.5,              // un mini te empuja si está a menos de esto…
  empuja: 4,              // …y cada uno te mueve a estos m/s (los 4 juntos: 16)
  viaje: [30, 70],        // a cuántos metros queda el lugar al que te llevan
  llega: 4,               // a esta distancia del lugar, ya llegaste
  maximo: 14,             // segundos que te llevan, como mucho
  sigue: 25, pierde: 4,   // si te pierden (a más de estos metros, o en tu caja) por estos segundos, se rinden
  gordo: 1.15,            // el grande es SÓLIDO: no puedes estar más cerca de esto de su centro
  descanso: 16,           // después de llevarte, te deja en paz estos segundos
};
export const nuevoNaranja = (x = 377, z = -41) => ({ x, z, y: 0, rot: 0, vel: 0, objetivo: null, via: null, trabado: 0, modo: 'correr', puedeDividirse: true, minis: [], guia: { via: null }, meta: null, sinVerte: 0, descanso: 0, t: 0, empuje: null, antes: null, atasco: 0, esquiva: 0, lado: 1 });
const seVen = (a, b, lejos = NARANJA.vista) => Math.hypot(a.x - b.x, a.z - b.z) < lejos && (edificioEn(a.x, a.z) === edificioEn(b.x, b.z)) && !cruzaEdificio(a.x, a.z, b.x, b.z, edificioEn(a.x, a.z));
export function naranjaTeVe(n, j) {
  if (j.oculto || !seVen(n, j)) return false;
  const giro = Math.atan2(j.x - n.x, j.z - n.z) - n.rot;
  return Math.abs(Math.atan2(Math.sin(giro), Math.cos(giro))) < NARANJA.campo * Math.PI / 180;
}
// 🧱 El grande es sólido: si quieres pararte en (x, z) y ahí está él, te dice cuánto correrte para quedar a su lado
export function chocaNaranja(n, x, z) {
  if (n.modo !== 'correr') return null;
  const dx = x - n.x, dz = z - n.z, d = Math.hypot(dx, dz), falta = NARANJA.gordo - d;
  if (falta <= 0) return null;
  return d < 0.001 ? { x: falta, z: 0 } : { x: dx / d * falta, z: dz / d * falta };
}
// 🎲 ¿A dónde te llevan? Un lugar al azar de las calles, ni muy cerca ni muy lejos
function lugarAlAzar(j, azar) {
  let p = puntoEnCalle(azar);
  for (let k = 0; k < 60; k++) { const d = Math.hypot(p.x - j.x, p.z - j.z); if (d > NARANJA.viaje[0] && d < NARANJA.viaje[1]) break; p = puntoEnCalle(azar); }
  return p;
}
// Cada cuadro. Devuelve 'split' (te vio), 'llegaron' (te dejaron en el lugar), 'pierde' (te escapaste), 'join' o null.
// Deja en n.empuje hacia dónde te están empujando ({ x, z } en m/s) o null
export function tickNaranja(n, dt, j, azar = Math.random) {
  n.empuje = null; n.t += dt;
  if (mareado(n, dt)) return null;
  if (n.expulsion) { tickExpulsion(n, dt); return null; }
  if (n.modo === 'correr') {
    n.descanso = Math.max(0, n.descanso - dt);
    if (n.puedeDividirse && n.descanso <= 0 && naranjaTeVe(n, j)) {   // 📢 ¡split!
      n.puedeDividirse = false;   // 🚩 la bandera de Mathias: así nadie se divide otra vez
      n.minis = Array.from({ length: NARANJA.minis }, (_, i) => ({ i, x: n.x + (i % 2 ? 0.7 : -0.7), z: n.z + (i < 2 ? 0.7 : -0.7), y: 0, rot: n.rot, vel: 0, objetivo: null, via: null, trabado: 0 }));
      for (const m of n.minis) if (edificioEn(m.x, m.z) !== edificioEn(n.x, n.z)) { m.x = n.x; m.z = n.z; }   // (que ninguno nazca adentro de una pared)
      n.meta = lugarAlAzar(j, azar); n.modo = 'dividido'; n.t = n.sinVerte = n.atasco = n.esquiva = 0; n.guia.via = null; n.antes = null;
      return 'split';
    }
    if (!n.objetivo || Math.hypot(n.objetivo.x - n.x, n.objetivo.z - n.z) < 1.5) { n.objetivo = puntoEnCalle(azar); n.via = null; }
    const p = rumbo(n, n.objetivo, azar); mover(n, dt, p.x, p.z, NARANJA.corre, false);
    if (!n.objetivo) n.via = null;
    return null;
  }
  if (n.modo === 'dividido') {
    const juntar = ev => { n.modo = 'juntar'; n.t = 0; const m = n.minis[0]; n.x = m.x; n.z = m.z; return ev; };   // (se juntan donde está el primero)
    n.sinVerte = !j.oculto && n.minis.some(m => seVen(m, j, NARANJA.sigue)) ? 0 : n.sinVerte + dt;
    if (n.sinVerte >= NARANJA.pierde) return juntar('pierde');
    if (n.t > NARANJA.maximo || Math.hypot(n.meta.x - j.x, n.meta.z - j.z) < NARANJA.llega) return juntar('llegaron');
    if (j.oculto) return null;   // (te metiste en tu caja: te buscan un ratito y se rinden)
    // ¿Hacia dónde te empujan? Derecho al lugar, o dando la vuelta a los edificios. Si estás adentro de uno, primero a la puerta
    const casa = edificioEn(j.x, j.z), puerta = casa && puertaDe(casa);
    n.guia.x = j.x; n.guia.z = j.z;
    const va = casa ? { x: puerta.x, z: puerta.z + 1.5 } : rumbo(n.guia, n.meta, azar), l = Math.hypot(va.x - j.x, va.z - j.z) || 1;
    const dx = (va.x - j.x) / l, dz = (va.z - j.z) / l;
    // ¿Avanzas hacia donde te empujan?
    const avance = n.antes ? ((j.x - n.antes.x) * dx + (j.z - n.antes.z) * dz) / dt : 99;
    n.antes = { x: j.x, z: j.z };
    const pegados = [];
    for (const m of n.minis) {
      const lado = (m.i - (NARANJA.minis - 1) / 2) * 0.6;   // en fila, detrás de ti
      let ax = j.x - dx * 0.9 - dz * lado, az = j.z - dz * 0.9 + dx * lado;
      if (edificioEn(ax, az) !== casa) { ax = j.x; az = j.z; }
      const p = casa ? { x: ax, z: az } : rumbo(m, { x: ax, z: az }, azar);
      if (Math.hypot(p.x - m.x, p.z - m.z) > 0.05) mover(m, dt, p.x, p.z, NARANJA.corren, false);
      m.rot = Math.atan2(j.x - m.x, j.z - m.z);
      const atras = (m.x - j.x) * dx + (m.z - j.z) * dz < 0.3;   // solo empuja el que está de tu lado contrario al lugar
      if (atras && Math.hypot(m.x - j.x, m.z - j.z) < NARANJA.toca) pegados.push(m);
    }
    const empujan = pegados.length;
    // 💡 ¿Te empujan pero no avanzas (un farol, un barril)? Medio segundito de lado, para rodearlo
    n.atasco = empujan && avance < 1 ? n.atasco + dt : 0;
    if (n.atasco > 0.3 && n.esquiva <= 0) { n.esquiva = 0.5; n.atasco = 0; n.lado = azar() < 0.5 ? -1 : 1; }
    n.esquiva = Math.max(0, n.esquiva - dt);
    if (empujan) {
      const f = NARANJA.empuja * empujan, [ex, ez] = n.esquiva > 0 ? [-dz * n.lado, dx * n.lado] : [dx, dz];
      n.empuje = { x: ex * f, z: ez * f };
      if (avance > 1) for (const m of pegados) {   // van pegados a ti mientras te empujan
        const v = Math.min(avance, f) * dt, x = m.x + ex * v, z = m.z + ez * v;
        if (edificioEn(x, z) === edificioEn(m.x, m.z)) { m.x = x; m.z = z; }
      }
    }
    return null;
  }
  // 'juntar': los 4 corren al mismo punto. Cuando llegan todos (o ya pasaron 6 segundos): 📢 ¡join!
  let lejos = 0;
  for (const m of n.minis) {
    if (Math.hypot(m.x - n.x, m.z - n.z) < 0.6) continue;
    lejos++; const p = edificioEn(m.x, m.z) || edificioEn(n.x, n.z) ? n : rumbo(m, { x: n.x, z: n.z }, azar); mover(m, dt, p.x, p.z, NARANJA.corren, false);
  }
  if (lejos && n.t < 6) return null;
  n.minis = []; n.modo = 'correr'; n.t = 0; n.objetivo = null; n.via = null; n.descanso = NARANJA.descanso;
  n.puedeDividirse = true;   // 🚩 la bandera vuelve a subir
  return 'join';
}

// 🟣 MORADO, alias BIG BOOT (cerebro diseñado por Mathias). Es enorme: camina por el centro de las calles con una bota a cada lado, un paso a la vez.
//   Tiene BAJA VISIÓN: solo ve lo que SE MUEVE. Si te quedas quieto (o entras a un edificio), no te ve.
//   Si te ve cerca: levanta una bota, te apunta… ¡y PISOTÓN! Si una bota te cae encima quedas APLASTADO un rato. A la 4ª vez, ahí te quedas
export const MORADO = {
  camina: 4.5,            // m/s (como Grey caminando, lo eligió Mathias)
  gira: 1.8,              // qué tan rápido da la vuelta (radianes por segundo): es pesado
  pasoGiro: 0.5,          // al dar la vuelta, pasitos más rápidos (segundos)
  paso: 0.95,             // segundos que tarda cada bota en dar su paso
  vista: 20, mueve: 0.8,  // hasta dónde te ve, y qué tan rápido tienes que moverte (m/s) para que te note
  olvida: 5,              // después de perderte, va al último lugar donde te vio y espera estos segundos
  separa: 3.5,            // qué tan lejos del cuerpo pone cada bota
  alcance: 7,             // te pisa si estás a menos de esto de su cuerpo
  apunta: 0.75, cae: 1.2, // el pisotón: hasta aquí te sigue apuntando (si te mueves), y aquí ya tocó el piso (segundos)
  descanso: 1.6,          // entre pisotón y pisotón
  alza: 2, alzaPisoton: 5.5,   // qué tan alto levanta la bota
  suela: { talon: 0.8, punta: 1.81, medio: 0.69 },   // el tamaño de la suela, desde la caña (metros)
  aplasta: 4,             // a esta aplastada, ahí te quedas
  plano: 4, lento: 0.35,  // segundos que quedas plano, y qué tan lento caminas así
};
// Las calles por donde cabe: las líneas del centro, y sus cruces
const CRUCES = [299, 325, 351, 377, 403].flatMap(x => [-85, -63, -41, -19, 8].map(z => ({ x, z, vecinos: [], d: null })));
for (const a of CRUCES) for (const b of CRUCES) if ((a.x === b.x) !== (a.z === b.z) && Math.abs(a.x - b.x) <= 26 && Math.abs(a.z - b.z) <= 27 && !cruzaEdificio(a.x, a.z, b.x, b.z)) a.vecinos.push(b);
const entre = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
for (const a of CRUCES) {   // de cada cruce a todos los demás, por las calles
  a.d = new Map([[a, 0]]); const cola = [a];
  while (cola.length) { cola.sort((p, q) => a.d.get(p) - a.d.get(q)); const p = cola.shift(); for (const q of p.vecinos) { const l = a.d.get(p) + entre(p, q); if (l < (a.d.get(q) ?? Infinity)) { a.d.set(q, l); cola.push(q); } } }
}
// El punto del centro de una calle más cercano a (x, z)
function enCalle(x, z) {
  let mejor = null, cerca = Infinity;
  for (const a of CRUCES) for (const b of a.vecinos) {
    if (b.x < a.x || b.z < a.z) continue;   // (cada calle, una sola vez)
    const px = Math.max(a.x, Math.min(b.x, x)), pz = Math.max(a.z, Math.min(b.z, z)), l = Math.hypot(px - x, pz - z);
    if (l < cerca) { cerca = l; mejor = { x: px, z: pz, a, b }; }
  }
  return mejor;
}
const falta = (n, p) => Math.min(n.d.get(p.a) + entre(p.a, p), n.d.get(p.b) + entre(p.b, p));   // del cruce n al punto p
const enLaMisma = (p, a, b) => (p.a === a && p.b === b) || (p.a === b && p.b === a);
export function nuevoMorado(x = 403, z = -63) {
  const p = enCalle(x, z), m = { x: p.x, z: p.z, y: 0, vel: 0, calle: { a: p.a, b: p.b }, rot: p.b.x > p.a.x ? Math.PI / 2 : 0, eje: null, destino: null, visto: null, sinVer: 0, antes: null, rapidez: 0, modo: 'pasear', toca: 0, t: 0, descanso: 3, aplastadas: 0, blanco: null, golpe: null };
  m.eje = ejeDe(m.rot);
  m.botas = [-1, 1].map(lado => { const q = dondeBota(m, lado, 0); return { lado, x: q.x, z: q.z, y: 0, rot: m.rot, fase: 0, de: null }; });
  return m;
}
const ejeDe = rot => ({ x: Math.cos(rot), z: -Math.sin(rot) });   // hacia dónde queda su costado. Cada bota vive SIEMPRE en su lado, como las piernas de Red
// ¿Qué puntos toca la suela? (la punta va hacia afuera)
const punta = (x, z, eje, lado, largo) => ({ x: x + eje.x * lado * largo, z: z + eje.z * lado * largo });
// ¿Dónde pone esta bota, si el cuerpo va a avanzar estos metros? Más cerca del cuerpo si la suela tocaría una pared
function dondeBota(m, lado, avanza) {
  const dir = { x: Math.sin(m.rot), z: Math.cos(m.rot) };
  for (let s = MORADO.separa; ; s -= 0.4) {
    const x = m.x + dir.x * avanza + m.eje.x * lado * s, z = m.z + dir.z * avanza + m.eje.z * lado * s, p = punta(x, z, m.eje, lado, MORADO.suela.punta);
    if (s < 1.4 || (!edificioEn(p.x, p.z) && !edificioEn(x, z))) return { x, z };
  }
}
// ¿(x, z) está debajo de la suela? margen: qué tan gordito eres
export function bajoBota(b, x, z, margen = 0.35) {
  const c = Math.cos(b.rot), s = -Math.sin(b.rot), dx = x - b.x, dz = z - b.z, largo = (dx * c + dz * s) * b.lado, ancho = -dx * s + dz * c;
  return largo > -MORADO.suela.talon - margen && largo < MORADO.suela.punta + margen && Math.abs(ancho) < MORADO.suela.medio + margen;
}
// 🧱 Las botas en el piso son sólidas: ¿cuánto te tienes que correr para no quedar adentro?
export function chocaMorado(m, x, z) {
  for (const b of m.botas) {
    if (b.y > 0 || !bajoBota(b, x, z, 0.4)) continue;   // (en el aire no: si no, al caer te empujaba a un lado en vez de aplastarte)
    const c = Math.cos(b.rot), s = -Math.sin(b.rot), dx = x - b.x, dz = z - b.z, largo = (dx * c + dz * s) * b.lado, ancho = -dx * s + dz * c, S = MORADO.suela;
    const [l, q] = [[largo + S.talon + 0.4, [-1, 0]], [S.punta + 0.4 - largo, [1, 0]], [ancho + S.medio + 0.4, [0, -1]], [S.medio + 0.4 - ancho, [0, 1]]].sort((p, r) => p[0] - r[0])[0];
    return { x: (q[0] * b.lado * c - q[1] * s) * l, z: (q[0] * b.lado * s + q[1] * c) * l };
  }
  return null;
}
// Cada cuadro. j: { x, z, oculto (no te puede hacer nada), plano (ya estás aplastado) }. Devuelve 'pisada' (puso una bota), 'alza' (¡te va a
// pisar!), 'pisoton' (falló), 'aplasta', 'aplasta-fin' (la 4ª) o null. En m.golpe queda dónde cayó la bota
export function tickMorado(m, dt, j, azar = Math.random) {
  if (dt <= 0) return null;
  // 👀 ¿Te mueves? (el promedio de un ratito, para que no te delate un temblor)
  const v = m.antes ? Math.hypot(j.x - m.antes.x, j.z - m.antes.z) / dt : 0; m.antes = { x: j.x, z: j.z };
  m.rapidez += ((v > 40 ? 0 : v) - m.rapidez) * Math.min(1, dt * 10);
  const aSalvo = j.oculto || j.plano || !!edificioEn(j.x, j.z), teVe = !aSalvo && m.rapidez > MORADO.mueve && Math.hypot(j.x - m.x, j.z - m.z) < MORADO.vista;
  if (teVe) { m.visto = { x: j.x, z: j.z }; m.sinVer = 0; } else if (m.visto && (m.sinVer += dt) > MORADO.olvida) m.visto = null;
  m.descanso = Math.max(0, m.descanso - dt);
  const cayo = (b, siFalla) => {   // una bota tocó el piso: ¿estabas abajo?
    b.y = 0; m.golpe = { x: b.x, z: b.z };
    if (j.oculto || j.plano || edificioEn(j.x, j.z) || !bajoBota(b, j.x, j.z)) return siFalla;
    m.aplastadas++; m.visto = null; m.descanso = 4;
    return m.aplastadas >= MORADO.aplasta ? 'aplasta-fin' : 'aplasta';
  };
  let b = m.botas[m.toca];
  // 👢 ¡PISOTÓN!
  if (m.modo === 'pisoton') {
    m.t += dt; m.vel = 0;
    if (m.t < MORADO.apunta) {
      if (teVe) m.blanco = { x: j.x, z: j.z };
      const p = punta(m.blanco.x, m.blanco.z, m.eje, b.lado, (MORADO.suela.talon - MORADO.suela.punta) / 2), cruza = 0.9 - ((p.x - m.x) * m.eje.x + (p.z - m.z) * m.eje.z) * b.lado;
      if (cruza > 0) { p.x += m.eje.x * b.lado * cruza; p.z += m.eje.z * b.lado * cruza; }   // (nunca cruza las piernas: si te pasas al otro lado, te salvas)
      const k = 1 - Math.exp(-dt * 9);   // (que el MEDIO de la suela te caiga encima)
      b.x += (p.x - b.x) * k; b.z += (p.z - b.z) * k; b.y = MORADO.alzaPisoton * Math.sin(Math.min(1, m.t / 0.5) * Math.PI / 2);
      return null;
    }
    const f = (m.t - MORADO.cae + 0.16) / 0.16;   // se queda un instante arriba, y cae de golpe
    if (f < 1) { b.y = MORADO.alzaPisoton * (1 - Math.max(0, f) ** 2); return null; }
    m.modo = 'pasear'; m.t = 0; m.toca = 1 - m.toca; m.descanso = MORADO.descanso; m.espera = 0.6;
    return cayo(b, 'pisoton');
  }
  if (m.espera > 0) { m.espera -= dt; m.vel = 0; return null; }   // (la bota se queda clavada un momento)
  // ¿A dónde va? Al último lugar donde te vio moverte, o a pasear
  if (m.visto) m.destino = enCalle(m.visto.x, m.visto.z);
  else if (!m.destino || entre(m, m.destino) < 0.1) { const p = puntoEnCalle(azar); m.destino = enCalle(p.x, p.z); }
  const p = m.destino; let meta = p;
  if (!enLaMisma(p, m.calle.a, m.calle.b)) {
    const { a, b: c } = m.calle, cruce = entre(m, a) + falta(a, p) <= entre(m, c) + falta(c, p) ? a : c;
    meta = cruce;
    if (entre(m, cruce) < 0.05) {
      const n = p.a === cruce ? p.b : p.b === cruce ? p.a : cruce.vecinos.reduce((q, r) => (entre(cruce, r) + falta(r, p) < entre(cruce, q) + falta(q, p) ? r : q));
      m.calle = { a: cruce, b: n }; meta = enLaMisma(p, cruce, n) ? p : n;
    }
  }
  const l = entre(m, meta), dir = l > 0.05 ? { x: (meta.x - m.x) / l, z: (meta.z - m.z) / l } : null;
  // Gira el cuerpo ENTERO hacia donde va (como Red), y avanza cuando ya está mirando para allá
  if (dir) {
    const q = Math.atan2(dir.x, dir.z) - m.rot, falta2 = Math.atan2(Math.sin(q), Math.cos(q));
    const d = Math.max(-MORADO.gira * dt, Math.min(MORADO.gira * dt, falta2));
    // …pero espera a las botas: no gira ni avanza tanto como para que se le enreden
    const torcido = m.botas.some(p => { const g = m.rot + d - p.rot; return p.y === 0 && Math.abs(Math.atan2(Math.sin(g), Math.cos(g))) > 0.62 && Math.sign(Math.atan2(Math.sin(g), Math.cos(g))) === Math.sign(d); });
    if (!torcido) { m.rot += d; m.eje = ejeDe(m.rot); }
    const estirado = m.botas.some(p => p.y === 0 && (m.x - p.x) * dir.x + (m.z - p.z) * dir.z > 3.2);
    const v = estirado ? 0 : Math.min(l / dt, MORADO.camina * Math.max(0, Math.cos(falta2)) ** 2);
    m.x += dir.x * v * dt; m.z += dir.z * v * dt; m.vel = v;
  } else m.vel = 0;
  // Empieza un paso (o un pisotón)
  if (b.fase === 0) {
    if (teVe && m.descanso <= 0 && Math.hypot(j.x - m.x, j.z - m.z) < MORADO.alcance) {
      m.toca = (j.x - m.x) * m.eje.x + (j.z - m.z) * m.eje.z < 0 ? 0 : 1;   // con la bota de ese lado
      m.modo = 'pisoton'; m.t = 0; m.vel = 0; m.blanco = { x: j.x, z: j.z }; return 'alza';
    }
    // Da el paso la bota que quedó más lejos de su lugar (en línea recta se turnan solas). Si las dos están bien puestas, descansa
    const lejos = q => entre(q, dondeBota(m, q.lado, 0)), otra = m.botas[1 - m.toca];
    if (lejos(otra) > lejos(b) + 0.3) { m.toca = 1 - m.toca; b = otra; }
    if (!dir && lejos(b) < 0.4) return null;
    b.de = { x: b.x, z: b.z, rot: b.rot }; m.t = 0; m.dura = dir && m.vel < MORADO.camina * 0.5 ? MORADO.pasoGiro : MORADO.paso;
  }
  // Una bota pesada: se despega y sube despacio, viaja por el aire, se queda un instante arriba… y cae de golpe
  m.t += dt; const f = Math.min(1, m.t / m.dura), s = Math.max(0, Math.min(1, (f - 0.08) / 0.74)), av = s * s * (3 - 2 * s), sube = Math.min(1, f / 0.5), cae = Math.max(0, (f - 0.78) / 0.22);
  const va = dondeBota(m, b.lado, m.vel * m.dura / 2), giro = Math.atan2(Math.sin(m.rot - b.de.rot), Math.cos(m.rot - b.de.rot));   // (su lugar se mueve con el cuerpo)
  b.x = b.de.x + (va.x - b.de.x) * av; b.z = b.de.z + (va.z - b.de.z) * av; b.rot = b.de.rot + giro * av; b.fase = f;
  b.y = MORADO.alza * (1 - (1 - sube) ** 2) * (1 - cae * cae);
  if (f < 1) return null;
  b.de = null; b.fase = 0; m.t = 0; m.toca = 1 - m.toca;
  return cayo(b, 'pisada');
}

// 🟤 CAFÉ, alias BETA YELLOW (cerebro diseñado por Mathias): "un Amarillo modo difícil".
//   'pasear'  → camina por las calles
//   'cava'    → ¡te vio! Da pisotones fuertes y se mete en la tierra girando
//   'abajo'   → viaja bajo tierra hacia ti (no lo ves: solo se oyen los golpes)
//   'grietas' → se abre el piso debajo de ti: tienes 1 segundo para quitarte. Si sale y sigues ahí… ahí quedas
//   'salta'   → lo esquivaste: salta afuera y suena su ALARMA, que atrae a Morado y a Azul
//   'embiste' → te embiste en línea recta. Si te da, ahí quedas
//   'huye'    → falló: se va volando a otro lado
export const CAFE = {
  camina: 4.5, vista: 22,
  cava: 1.5,                 // segundos: los pisotones y meterse a la tierra
  topo: 14, golpes: 0.42,    // m/s bajo tierra (tú corres a 12) · cada cuánto se oye un golpe
  abajoMax: 9,               // si en estos segundos no te alcanza, se rinde
  grietas: 1, sigue: 0.3,    // avisa 1 segundo antes de salir · los primeros 0.3 la grieta todavía te sigue
  sale: 1.7,                 // qué tan cerca del hoyo te alcanza al salir (metros)
  alarma: 1.1,               // segundos de salto y alarma antes de embestir
  embiste: 18, pasa: 6,      // m/s embistiendo · sigue estos metros más allá de donde estabas
  alcance: 1.6,
  vuela: 15, alto: 14, sube: 12,   // cuando se va volando: por encima de los edificios
  descanso: 12,              // después de atacar, estos segundos no te busca
  oyen: 14,                  // la alarma: Morado y Azul te buscan estos segundos
};
export const nuevoCafe = (x = 299, z = -63) => ({ x, z, y: 0, rot: 0, vel: 0, modo: 'pasear', t: 0, tierra: 0, objetivo: null, dir: null, falta: 0, golpe: 0, hoyo: null, descanso: 4 });
const fueraDelMapa = (x, z) => x < BORDE.x0 - 2 || x > BORDE.x1 + 2 || z < BORDE.z0 - 2 || z > BORDE.z1 + 2;
function cafeHuye(c, j, azar) {
  c.modo = 'huye'; c.t = 0; c.tierra = 0; c.dir = null; c.descanso = CAFE.descanso; c.objetivo = puntoEnCalle(azar);
  for (let k = 0; k < 30 && Math.hypot(c.objetivo.x - j.x, c.objetivo.z - j.z) < 45; k++) c.objetivo = puntoEnCalle(azar);
  return 'huye';
}
// Cada cuadro. j: { x, z, oculto }. Devuelve 'cava', 'golpe' (un pisotón o un golpe bajo tierra), 'grietas', 'sale-mata', 'alarma' (salió y lo
// esquivaste), 'embiste', 'mata' (te dio el embiste), 'choca' (contra una pared), 'huye', 'pierde' (te escondiste) o null
export function tickCafe(c, dt, j, azar = Math.random) {
  if (dt <= 0) return null;
  c.t += dt;
  if (c.expulsion) { c.tierra = 0; tickExpulsion(c, dt); return null; }
  if (mareado(c, dt)) return null;   // (le caíste encima desde Cyan)
  c.descanso = Math.max(0, c.descanso - dt);
  const dx = j.x - c.x, dz = j.z - c.z, dist = Math.hypot(dx, dz), aSalvo = j.oculto || !!edificioEn(j.x, j.z);
  const suena = cada => { c.golpe -= dt; if (c.golpe > 0) return null; c.golpe = cada; return 'golpe'; };
  if (c.modo === 'pasear') {
    c.y = 0; c.tierra = 0;
    if (!aSalvo && c.descanso <= 0 && dist < CAFE.vista && !cruzaEdificio(c.x, c.z, j.x, j.z)) { c.modo = 'cava'; c.t = 0; c.vel = 0; c.golpe = 0.3; c.rot = Math.atan2(dx, dz); return 'cava'; }
    if (!c.objetivo || Math.hypot(c.objetivo.x - c.x, c.objetivo.z - c.z) < 0.6) c.objetivo = puntoAlcanzable(c, azar);
    const ox = c.objetivo.x - c.x, oz = c.objetivo.z - c.z, d = Math.hypot(ox, oz), paso = Math.min(d, CAFE.camina * dt);
    if (d > 0.01) { c.x += ox / d * paso; c.z += oz / d * paso; c.rot = Math.atan2(ox, oz); }
    c.vel = paso / dt; return null;
  }
  if (c.modo === 'cava') {
    c.vel = 0; const k = c.t / CAFE.cava; c.tierra = Math.max(0, (k - 0.55) / 0.45);   // primero los pisotones, y después se hunde
    if (k >= 1) { c.modo = 'abajo'; c.t = 0; c.tierra = 1; c.golpe = 0; return null; }
    return k < 0.55 ? suena(0.27) : null;
  }
  if (c.modo === 'abajo') {
    if (aSalvo || c.t > CAFE.abajoMax) { cafeHuye(c, j, azar); return 'pierde'; }   // te escondiste: sale y se va
    const paso = Math.min(dist, CAFE.topo * dt); if (dist > 0.01) { c.x += dx / dist * paso; c.z += dz / dist * paso; }
    if (dist < 0.8) { c.modo = 'grietas'; c.t = 0; c.hoyo = { x: c.x, z: c.z }; return 'grietas'; }
    return suena(CAFE.golpes);
  }
  if (c.modo === 'grietas') {
    if (c.t < CAFE.sigue && !aSalvo) { c.x = j.x; c.z = j.z; c.hoyo = { x: c.x, z: c.z }; }
    if (c.t < CAFE.grietas) return null;
    c.modo = 'salta'; c.t = 0; c.tierra = 0; c.rot = Math.atan2(dx, dz);
    return !j.oculto && Math.hypot(j.x - c.x, j.z - c.z) < CAFE.sale ? 'sale-mata' : 'alarma';
  }
  if (c.modo === 'salta') {
    c.y = Math.max(0, Math.sin(Math.min(1, c.t / 0.7) * Math.PI) * 3.2);   // ¡sale saltando!
    if (!aSalvo) c.rot = Math.atan2(dx, dz);
    if (c.t < CAFE.alarma) return null;
    if (aSalvo) return cafeHuye(c, j, azar);
    c.y = 0; c.modo = 'embiste'; c.t = 0; c.dir = { x: Math.sin(c.rot), z: Math.cos(c.rot) }; c.falta = dist + CAFE.pasa; return 'embiste';
  }
  if (c.modo === 'embiste') {
    const paso = Math.min(c.falta, CAFE.embiste * dt), nx = c.x + c.dir.x * paso, nz = c.z + c.dir.z * paso;
    if (edificioEn(nx, nz) || fueraDelMapa(nx, nz)) { cafeHuye(c, j, azar); return 'choca'; }
    c.x = nx; c.z = nz; c.falta -= paso; c.vel = CAFE.embiste;
    if (!j.oculto && Math.hypot(j.x - c.x, j.z - c.z) < CAFE.alcance) return 'mata';
    return c.falta <= 0 ? cafeHuye(c, j, azar) : null;
  }
  // 'huye': sube, vuela por encima de los edificios, y baja
  const ox = c.objetivo.x - c.x, oz = c.objetivo.z - c.z, d = Math.hypot(ox, oz), meta = d > 0.3 ? CAFE.alto : 0;
  c.y += Math.sign(meta - c.y) * Math.min(Math.abs(meta - c.y), CAFE.sube * dt);
  const arriba = c.y > 9, paso = Math.min(d, (arriba ? CAFE.vuela : 0) * dt);   // (no avanza hasta pasar los techos)
  if (d > 0.01) { c.x += ox / d * paso; c.z += oz / d * paso; c.rot = Math.atan2(ox, oz); }
  c.vel = paso / dt;
  if (d <= 0.3 && c.y <= 0) { c.modo = 'pasear'; c.t = 0; c.objetivo = null; }
  return null;
}
// 🚨 La alarma de Café: Morado y Azul vienen a ver qué pasa en (x, z)
export function alarmaCafe(p, morado, azul, azar = Math.random) {
  if (morado) { morado.visto = { x: p.x, z: p.z }; morado.sinVer = -CAFE.oyen; }
  if (azul && !azul.expulsion && (azul.modo === 'pasear' || azul.modo === 'camuflado')) {
    azul.modo = 'pasear'; azul.t = 0; azul.llamado = { x: p.x, z: p.z, queda: CAFE.oyen, saltos: 0 }; azul.objetivo = acercarse(azul, azul.llamado, azar);
  }
}
// De los lugares a los que puede rodar derecho, el que queda más cerca de la alarma
function acercarse(a, p, azar) {
  if (!cruzaEdificio(a.x, a.z, p.x, p.z) && !edificioEn(p.x, p.z)) return { x: p.x, z: p.z };
  let mejor = { x: a.x, z: a.z }, cerca = Infinity;
  for (let k = 0; k < 60; k++) { const q = puntoAlcanzable(a, azar), d = Math.hypot(q.x - p.x, q.z - p.z) + (cruzaEdificio(q.x, q.z, p.x, p.z) ? 25 : 0); if (d < cerca) { cerca = d; mejor = q; } }
  return mejor;
}
