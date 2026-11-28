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
