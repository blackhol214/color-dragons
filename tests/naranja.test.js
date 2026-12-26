import { describe, it, expect } from 'vitest';
import { NARANJA, nuevoNaranja, naranjaTeVe, tickNaranja, chocaNaranja, edificioEn } from '../src/debug.js';
const dt = 1 / 60;
// La plaza de abajo (z = 10) no tiene edificios. Naranja mira hacia +x y tú estás adelante
const listo = () => { const n = nuevoNaranja(320, 10); n.rot = Math.PI / 2; return n; };
const correr = (n, seg, j, cada) => { const evs = []; for (let i = 0; i < seg * 60; i++) { const e = tickNaranja(n, dt, j); if (cada) cada(i); if (e) evs.push(e); } return evs; };
const NADIE = { x: 280, z: -100, oculto: true };
const empujado = (n, j, libre = (x, z) => !edificioEn(x, z)) => () => { if (!n.empuje) return; const x = j.x + n.empuje.x * dt, z = j.z + n.empuje.z * dt; if (libre(x, j.z)) j.x = x; if (libre(j.x, z)) j.z = z; };
describe('🟠 El cerebro de Naranja, el taxi loco (plano de Mathias)', () => {
  it('corre a toda velocidad (más que tú) por todo el lugar, sin meterse en las paredes', () => {
    const n = nuevoNaranja(); let pared = 0, x0 = 999, x1 = 0; correr(n, 60, NADIE, () => { x0 = Math.min(x0, n.x); x1 = Math.max(x1, n.x); if (edificioEn(n.x, n.z)) pared++; });
    expect(NARANJA.corre).toBeGreaterThan(12); expect(x1 - x0).toBeGreaterThan(50); expect(pared).toBe(0); expect(n.minis).toHaveLength(0);
  });
  it('de lejos (15 m) no se divide; de cerca (8 m) sí, en 4', () => {
    expect(tickNaranja(listo(), dt, { x: 335, z: 10 })).toBe(null);
    const n = listo(); expect(tickNaranja(n, dt, { x: 328, z: 10 })).toBe('split'); expect(n.minis).toHaveLength(4);
  });
  it('por la espalda, en tu caja o detrás de un edificio, no te ve', () => {
    expect(naranjaTeVe(listo(), { x: 312, z: 10 })).toBe(false); expect(naranjaTeVe(listo(), { x: 328, z: 10, oculto: true })).toBe(false);
  });
  it('🚩 la bandera: mientras hay minis está abajo, y nunca hay más de 4 (no 16)', () => {
    const n = listo(), j = { x: 328, z: 10 }; let maximo = 0;
    correr(n, 60, j, () => { maximo = Math.max(maximo, n.minis.length); expect(n.puedeDividirse).toBe(n.minis.length === 0); });
    expect(maximo).toBe(4);
  });
  it('🚕 te llevan lejos, a un lugar al azar, sin atravesar edificios; y después se juntan', () => {
    const lugares = new Set();
    for (let v = 0; v < 12; v++) {
      const n = listo(), j = { x: 328, z: 10 }, evs = []; let malos = 0;
      for (let i = 0; i < 25 * 60 && evs.length < 3; i++) { const e = tickNaranja(n, dt, j); if (e) evs.push(e); if (e === 'split') lugares.add(`${n.meta.x.toFixed(1)},${n.meta.z.toFixed(1)}`); empujado(n, j)(); for (const m of n.minis) if (edificioEn(m.x, m.z)) malos++; }
      expect(evs).toEqual(['split', 'llegaron', 'join']); expect(Math.hypot(j.x - 328, j.z - 10)).toBeGreaterThan(15); expect(malos).toBe(0);
    }
    expect(lugares.size).toBeGreaterThan(3);
  });
  it('empujan más fuerte que tú corriendo: de frente no les ganas', () => { expect(NARANJA.empuja * NARANJA.minis).toBeGreaterThan(12); });
  it('si hay un farol en el medio, lo rodean (bug encontrado jugando)', () => {
    const n = listo(), j = { x: 328, z: 10 }; tickNaranja(n, dt, j); n.meta = { x: 380, z: 10 };
    correr(n, 12, j, empujado(n, j, (x, z) => Math.hypot(x - 345, z - 10) > 0.8)); expect(j.x).toBeGreaterThan(370);
  });
  it('nunca te llevan para siempre (bug: te empujaban contra el borde del mapa)', () => {
    const n = listo(), evs = correr(n, NARANJA.maximo + 1, { x: 328, z: 10 }); expect(evs.slice(0, 2)).toEqual(['split', 'llegaron']);   // (tú, pegado con chicle)
  });
  it('si te metes en tu caja, se rinden', () => {
    const n = listo(), j = { x: 328, z: 10 }; tickNaranja(n, dt, j); j.oculto = true; expect(correr(n, 11, j)).toEqual(['pierde', 'join']);
  });
  it('🧱 el grande es sólido: no lo puedes atravesar caminando', () => {
    const n = listo(); let x = n.x - 4;   // caminas derecho hacia él
    for (let i = 0; i < 120; i++) { x += 12 * dt; const c = chocaNaranja(n, x, n.z); if (c) x += c.x; }
    expect(n.x - x).toBeCloseTo(NARANJA.gordo); tickNaranja(n, dt, { x: 328, z: 10 }); expect(chocaNaranja(n, 320, 10)).toBe(null);   // (los minis no)
  });
});
