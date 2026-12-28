import { describe, it, expect } from 'vitest';
import { CYAN, VUELO, nuevoCyan, tickCyan, soltarDeCyan, caesSobre, marear, asustar, nuevaRosa, tickRosa, nuevoVerde, tickVerde, nuevoNaranja, tickNaranja, nuevo40, tick40, nuevo04, edificioEn } from '../src/debug.js';
const dt = 1 / 60;
const agarrado = () => { const c = nuevoCyan(350, 10); c.modo = 'perseguir'; expect(tickCyan(c, dt, { x: 351, z: 10 })).toBe('agarra'); return c; };
describe('🛸 Cyan te lleva volando (idea de Mathias)', () => {
  it('sube alto y pasa justo por encima de Rosa', () => {
    const c = agarrado(), r = nuevaRosa(320, 5), dragones = [r]; let cerca = 99, bajo = 0;
    for (let i = 0; i < 10 * 60; i++) { tickCyan(c, dt, { x: c.x, z: c.z, dragones }); if (c.modo !== 'llevar') break; if (c.vel > 0 && c.y < 9) bajo++; cerca = Math.min(cerca, Math.hypot(c.x - r.x, c.z - r.z)); }
    expect(c.y).toBeGreaterThan(9); expect(cerca).toBeLessThan(1); expect(bajo).toBe(0);
  });
  it('tienes tiempo de reaccionar: está encima de ella unos 0.35 segundos (Cyan frena; con 0.2 era muy difícil, dijo Mathias)', () => {
    const c = agarrado(), dragones = [nuevaRosa(320, 5)]; let n = 0;
    for (let i = 0; i < 7 * 60; i++) { tickCyan(c, dt, { x: c.x, z: c.z, dragones }); if (c.vuelo && c.vuelo.pasada === 0 && caesSobre(c.x, c.z, dragones)) n++; }   // (solo la primera pasada: las otras son al azar)
    expect(n * dt).toBeGreaterThan(0.25); expect(n * dt).toBeLessThan(0.45);
  });
  it('si nunca aprietas, se cansa y te suelta; y nunca se sale del mapa', () => {
    for (const dragones of [[], [nuevaRosa(280, 15), nuevoVerde(420, 15)]]) {
      const c = agarrado(); let ev = null, t = 0;
      while (ev !== 'suelta' && t < 60) { ev = tickCyan(c, dt, { x: c.x, z: c.z, dragones }); t += dt; expect(c.x).toBeGreaterThanOrEqual(274); expect(c.x).toBeLessThanOrEqual(426); }
      expect(ev).toBe('suelta'); expect(t).toBeLessThan(35); expect(edificioEn(c.x, c.z)).toBe(null);
    }
  });
  it('al soltarte, Cyan se va lejos', () => {
    const c = agarrado(), j = { x: 350, z: 10 }; soltarDeCyan(c); for (let i = 0; i < 60; i++) tickCyan(c, dt, j);
    expect(Math.hypot(c.x - 350, c.z - 10)).toBeGreaterThan(CYAN.lejos - 5); expect(c.modo).toBe('pasear');
  });
  it('🎯 caes sobre un dragón solo si está justo abajo (y no sobre los minis de Naranja)', () => {
    const r = nuevaRosa(350, 10); expect(caesSobre(350.5, 10, [r])).toBe(r); expect(caesSobre(355, 10, [r])).toBe(null);
    const n = nuevoNaranja(350, 10); expect(caesSobre(350, 10, [n])).toBe(n); n.minis = [{}]; expect(caesSobre(350, 10, [n])).toBe(null);
  });
  it('💫 el mareado no ataca, aunque estés al lado… y después se le pasa', () => {
    const j = { x: 351, z: 10, oculto: false }, casos = [[nuevaRosa(350, 10), tickRosa], [nuevoVerde(350, 10), tickVerde], [nuevoNaranja(350, 10), tickNaranja], [nuevo40(350, 10), (d, s, q) => tick40(d, s, q, nuevo04(300, 10))]];
    for (const [d, tick] of casos) {
      d.rot = Math.PI / 2; marear(d); const evs = []; for (let i = 0; i < (VUELO.mareo - 0.5) * 60; i++) { const e = tick(d, dt, j); if (e) evs.push(e); }
      expect(evs).toEqual([]); expect([d.x, d.z]).toEqual([350, 10]); for (let i = 0; i < 60; i++) tick(d, dt, j); expect(d.mareo).toBeLessThanOrEqual(0);
    }
  });
  it('😱 si apretaste en verde, el dragón se queda quieto mientras caes… y después sigue', () => {
    const j = { x: 400, z: 10, oculto: true };
    for (const [d, tick] of [[nuevaRosa(350, 10), tickRosa], [nuevoVerde(350, 10), tickVerde], [nuevoNaranja(350, 10), tickNaranja]]) {
      asustar(d); for (let i = 0; i < 60; i++) tick(d, dt, j); expect([d.x, d.z]).toEqual([350, 10]);
      for (let i = 0; i < 60; i++) tick(d, dt, j); expect(d.susto).toBeLessThanOrEqual(0);
    }
  });
  it('🟥 (test de Mathias) hay que caer ENCIMA: a 1 metro SPLAT, a 5 metros SPLAT', () => {
    const rosa = { nombre: 'rosa', x: 350, z: 10 };
    expect(caesSobre(355, 10, [rosa]), 'a 5 metros').toBe(null);
    expect(caesSobre(351, 10, [rosa]), 'a 1 metro').toBe(null);
  });
});
