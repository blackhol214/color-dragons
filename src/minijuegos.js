// 🕹️ Los minijuegos de la DEBUG NIGHT (diseño de Mathias, hecho primero en Scratch). Funciones puras: se prueban con tests.
// Minijuego 1: YELLOW 8 BITS. Yellow chiquito salta por plataformas blancas (fondo negro) para juntar 5 paquetes de comida ("f00d").
// Cuando tiene todos, se abre una puerta: entra y ganas. Controles: A / D para moverse, Espacio para saltar.
// Todo se mide en "píxeles" de una pantalla chiquita de 320 × 180 (como las consolas viejas). y crece hacia ABAJO (como en Scratch al revés)

export const ANCHO = 320, ALTO = 180;
export const FISICA = { gravedad: 700, salto: 270, camina: 110 };   // px/s², px/s, px/s
export const YELLOW_8BITS = { ancho: 14, alto: 16 };

// El nivel: el piso (sólido: no hay caída, idea de Mathias), las plataformas blancas, los 5 paquetes y la puerta
export const NIVEL_YELLOW = {
  piso: 170,
  plataformas: [   // x0, x1: de dónde a dónde · y: la altura de arriba (se atraviesan desde abajo y se pisan desde arriba)
    { x0: 20, x1: 70, y: 135 }, { x0: 95, x1: 215, y: 115 }, { x0: 245, x1: 315, y: 135 },
    { x0: 60, x1: 130, y: 80 }, { x0: 160, x1: 230, y: 58 }, { x0: 255, x1: 305, y: 92 },
  ],
  comida: [[45, 135], [200, 115], [95, 80], [195, 58], [280, 92]],   // x, y (el paquete está parado encima)
  puerta: { x: 4, ancho: 18, alto: 28 },                              // abajo a la izquierda
  inicio: { x: 160, y: 170 },
};
const PAQUETE = { ancho: 14, alto: 16 };

export const nuevoMinijuego = (nivel = NIVEL_YELLOW) => ({
  nivel, x: nivel.inicio.x, y: nivel.inicio.y, vx: 0, vy: 0, enPiso: true, mira: 1,
  comida: nivel.comida.map(([x, y]) => ({ x, y, tomada: false })), abierta: false, gano: false, t: 0,
});
export const tomadas = m => m.comida.filter(c => c.tomada).length;

// Cada cuadro. teclas: { izq, der, saltar }. Devuelve 'comida' (agarró un paquete), 'puerta' (se abrió), 'gano' o null
export function tickMinijuego(m, dt, teclas) {
  if (m.gano) return null;
  m.t += dt;
  const N = m.nivel, Y = YELLOW_8BITS;
  // Moverse a los lados (sin salirse de la pantalla)
  m.vx = (teclas.der ? 1 : 0) - (teclas.izq ? 1 : 0);
  if (m.vx) m.mira = m.vx;
  m.x = Math.min(ANCHO - Y.ancho / 2, Math.max(Y.ancho / 2, m.x + m.vx * FISICA.camina * dt));
  // Saltar (solo desde el piso o una plataforma)
  if (teclas.saltar && m.enPiso) { m.vy = -FISICA.salto; m.enPiso = false; }
  // Caer: la gravedad tira hacia abajo. Si los pies cruzan el borde de arriba de una plataforma mientras cae, se para ahí
  const antes = m.y;
  m.vy += FISICA.gravedad * dt;
  m.y += m.vy * dt;
  m.enPiso = false;
  if (m.vy >= 0) {
    for (const p of N.plataformas) {
      if (m.x + Y.ancho / 2 > p.x0 && m.x - Y.ancho / 2 < p.x1 && antes <= p.y && m.y >= p.y) { m.y = p.y; m.vy = 0; m.enPiso = true; }
    }
  }
  if (m.y >= N.piso) { m.y = N.piso; m.vy = 0; m.enPiso = true; }   // el piso de abajo: sólido
  // Agarrar paquetes (si Yellow los toca)
  let ev = null;
  for (const c of m.comida) {
    if (!c.tomada && Math.abs(c.x - m.x) < (Y.ancho + PAQUETE.ancho) / 2 && Math.abs((c.y - PAQUETE.alto / 2) - (m.y - Y.alto / 2)) < (Y.alto + PAQUETE.alto) / 2) { c.tomada = true; ev = 'comida'; }
  }
  if (!m.abierta && tomadas(m) === m.comida.length) { m.abierta = true; return 'puerta'; }
  // Entrar por la puerta abierta: ¡ganaste!
  if (m.abierta && m.enPiso && m.y === N.piso && m.x < N.puerta.x + N.puerta.ancho) { m.gano = true; return 'gano'; }
  return ev;
}
// ¿Cuánto sube Yellow de un salto? (v² / 2g). Sirve para revisar que todas las plataformas se alcanzan
export const alturaSalto = () => FISICA.salto ** 2 / (2 * FISICA.gravedad);

// 🗑️ Minijuego 2: AZUL Y LOS PAPELES (diseño de Mathias). Eres Azul (a la izquierda). Agarras un papel con el cursor,
// lo arrastras y lo sueltas: sale volando con la velocidad con que moviste el mouse y cae en curva. Hay que meter los 6
// en el cesto (a la derecha, quieto). Si fallas, el papel se queda en el piso donde cayó y lo vas a buscar ahí.
// Solo puedes llevar el papel hasta la mitad de la pantalla (el lado de Azul): así no se puede "dejarlo caer" en el cesto
export const PAPELES = {
  cantidad: 6, radio: 8, gravedad: 520, rebote: 0.45, roce: 0.8, maxVel: 650,
  limite: 150,                  // hasta aquí (x) puedes llevar el papel con el cursor
  piso: 172,
  pila: { x: 112, y: 172 },     // donde están los papeles al empezar (al lado de Azul, sin taparle la rueda)
  // El cesto: dos paredes inclinadas y el fondo (como en el dibujo)
  cesto: { izq: [[232, 112], [252, 172]], der: [[304, 112], [284, 172]], boca: 112, fondo: 172 },
};
export const nuevoPapeles = () => ({
  tipo: 'papeles', t: 0, gano: false, agarrado: -1,
  papeles: Array.from({ length: PAPELES.cantidad }, (_, i) => ({ x: PAPELES.pila.x + (i % 3) * 17 - 17, y: PAPELES.pila.y - PAPELES.radio - Math.floor(i / 3) * 15, vx: 0, vy: 0, dentro: false, quieto: true })),
});
export const enCesto = m => m.papeles.filter(p => p.dentro).length;
// ¿Hay un papel bajo el cursor? Lo agarra (devuelve su número, o -1)
export function agarrarPapel(m, x, y) {
  if (m.gano) return -1;
  const i = m.papeles.findIndex(p => !p.dentro && Math.hypot(p.x - x, p.y - y) < PAPELES.radio + 6);
  m.agarrado = i;
  return i;
}
// Mientras lo arrastras, el papel sigue al cursor (pero no pasa de la mitad de la pantalla)
export function arrastrarPapel(m, x, y) {
  const p = m.papeles[m.agarrado]; if (!p) return;
  p.x = Math.min(PAPELES.limite, Math.max(PAPELES.radio + 5, x)); p.y = Math.min(PAPELES.piso - PAPELES.radio, Math.max(PAPELES.radio + 5, y));
  p.vx = 0; p.vy = 0; p.quieto = false;
}
// Soltarlo con una velocidad (la del mouse): sale volando
export function soltarPapel(m, vx, vy) {
  const p = m.papeles[m.agarrado]; m.agarrado = -1; if (!p) return;
  const v = Math.hypot(vx, vy), k = v > PAPELES.maxVel ? PAPELES.maxVel / v : 1;
  p.vx = vx * k; p.vy = vy * k; p.quieto = false;
}
// Choque de un papel (círculo) con una pared (segmento a–b): lo empuja afuera y rebota. Devuelve true si chocó
function chocarPared(p, [a, b]) {
  const dx = b[0] - a[0], dy = b[1] - a[1], largo2 = dx * dx + dy * dy;
  const k = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.y - a[1]) * dy) / largo2));
  const cx = a[0] + dx * k, cy = a[1] + dy * k, ex = p.x - cx, ey = p.y - cy, d = Math.hypot(ex, ey), r = PAPELES.radio + 2;
  if (d >= r || d === 0) return false;
  const nx = ex / d, ny = ey / d, contra = p.vx * nx + p.vy * ny;
  p.x = cx + nx * r; p.y = cy + ny * r;
  if (contra < 0) { p.vx -= (1 + PAPELES.rebote) * contra * nx; p.vy -= (1 + PAPELES.rebote) * contra * ny; }
  return true;
}
// ¿El punto está adentro del cesto (entre las dos paredes, más abajo que la boca)?
function adentroDelCesto(x, y) {
  const C = PAPELES.cesto; if (y < C.boca + 6 || y > C.fondo) return false;
  const k = (y - C.boca) / (C.fondo - C.boca), izq = C.izq[0][0] + (C.izq[1][0] - C.izq[0][0]) * k, der = C.der[0][0] + (C.der[1][0] - C.der[0][0]) * k;
  return x > izq + 2 && x < der - 2;
}
// Cada cuadro. Devuelve 'cesto' (entró uno), 'gano' (entraron los 6), 'rebote' o null
export function tickPapeles(m, dt) {
  if (m.gano) return null;
  m.t += dt;
  const P = PAPELES; let ev = null;
  m.papeles.forEach((p, i) => {
    if (p.dentro || i === m.agarrado || p.quieto) return;
    p.vy += P.gravedad * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    // las orillas de la pantalla y el piso
    const borde = P.radio + 5;   // (el radio del papel + el marco negro de la pantalla)
    if (p.x < borde) { p.x = borde; p.vx = Math.abs(p.vx) * P.rebote; }
    if (p.x > ANCHO - borde) { p.x = ANCHO - borde; p.vx = -Math.abs(p.vx) * P.rebote; }
    if (p.y < borde) { p.y = borde; p.vy = Math.abs(p.vy) * P.rebote; }   // el techo (Mathias: ¡se salían por arriba!)
    if (p.y > P.piso - P.radio) {
      p.y = P.piso - P.radio; p.vy = -Math.abs(p.vy) * P.rebote; p.vx *= P.roce;
      if (Math.abs(p.vy) < 25) { p.vy = 0; if (Math.abs(p.vx) < 8) { p.vx = 0; p.quieto = true; } }   // se quedó en el piso
    }
    for (const pared of [P.cesto.izq, P.cesto.der]) if (chocarPared(p, pared)) ev = ev || 'rebote';
    if (adentroDelCesto(p.x, p.y)) {   // ¡ENTRÓ!
      p.dentro = true; p.vx = p.vy = 0;
      const n = enCesto(m); p.x = 268 + ((n % 3) - 1) * 9; p.y = P.cesto.fondo - P.radio - Math.floor((n - 1) / 3) * 12;   // (se apilan adentro)
      ev = 'cesto';
    }
  });
  if (enCesto(m) === P.cantidad) { m.gano = true; return 'gano'; }
  return ev;
}
