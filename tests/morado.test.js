import { describe, it, expect } from 'vitest';
import { MORADO, nuevoMorado, tickMorado, bajoBota, chocaMorado, edificioEn } from '../src/debug.js';
const dt = 1 / 60;
const NADIE = { x: 280, z: -100, oculto: true };
const correr = (m, seg, j, cada) => { const evs = []; for (let i = 0; i < seg * 60; i++) { if (cada) cada(i); const e = tickMorado(m, dt, j); if (e) evs.push(e); if (e === 'aplasta-fin') break; } return evs; };
const alLado = () => { const m = nuevoMorado(351, 8); m.descanso = 0; return m; };   // en la plaza de abajo
describe('🟣 El cerebro de Morado, BIG BOOT (plano de Mathias)', () => {
  it('pasea por toda la ciudad, y ni su cuerpo ni sus botas caen en un edificio, y las piernas no cambian de lugar', () => {
    let semilla = 5; const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
    const m = nuevoMorado(); let malas = 0, x0 = 999, x1 = 0, quieto = 0, cruzadas = 0;
    for (let i = 0; i < 240 * 60; i++) {
      const e = tickMorado(m, dt, NADIE, azar); if (edificioEn(m.x, m.z)) malas++;
      if (e === 'pisada') for (const b of m.botas) if (b.y === 0 && edificioEn(b.x, b.z)) malas++;
      x0 = Math.min(x0, m.x); x1 = Math.max(x1, m.x); quieto = m.vel < 0.1 ? quieto + dt : 0; expect(quieto).toBeLessThan(2.5);   // (lo que tarda en dar media vuelta)
      for (const b of m.botas) if (((b.x - m.x) * m.eje.x + (b.z - m.z) * m.eje.z) * b.lado < 0) cruzadas++;
    }
    expect(malas).toBe(0); expect(cruzadas).toBe(0);   // 🦵 cada pierna, siempre en su lado (como Red)
    expect(x1 - x0).toBeGreaterThan(60);
  });
  it('camina como Grey: 4,5 metros por segundo (tú corres a 12)', () => { const m = nuevoMorado(); correr(m, 3, NADIE, () => expect(m.vel).toBeLessThanOrEqual(4.51)); });
  it('👀 si te quedas QUIETO no te ve, ni a 5 metros', () => {
    const m = alLado(), j = { x: 354, z: 12 }; correr(m, 5, j, () => { expect(m.visto).toBe(null); expect(m.modo).toBe('pasear'); });
  });
  it('si te mueves cerca, levanta la bota y pisotón', () => {
    const m = alLado(), j = { x: 346, z: 12 }; const evs = correr(m, 12, j, i => { j.x += (i % 60 < 30 ? 3 : -3) * dt; });
    expect(evs).toContain('alza');
  });
  it('de lejos (más de 20 m), o adentro de un edificio, no te ve aunque te muevas', () => {
    for (const [x, z] of [[322, 12], [338, -8]]) { const m = alLado(), j = { x, z }; correr(m, 1, j, i => { j.x += (i % 20 < 10 ? 5 : -5) * dt; expect(m.visto).toBe(null); }); }
  });
  it('si corres derecho cuando levanta la bota, la esquivas', () => {
    const m = alLado(), j = { x: 351, z: 13 }; let e = null; for (let i = 0; i < 900 && e !== 'alza'; i++) { j.x += (i % 20 < 10 ? 3 : -3) * dt; e = tickMorado(m, dt, j); }
    expect(e).toBe('alza'); e = null; while (!e) { j.x += 12 * dt; e = tickMorado(m, dt, j); } expect(e).toBe('pisoton');
  });
  it('👢 si te cae encima quedas aplastado; plano no te pisa otra vez; y a la 4ª, ahí te quedas', () => {
    const m = alLado(), j = { x: 351, z: 13, plano: false }; let plano = 0, n = 0, fin = false;
    for (let i = 0; i < 120 * 60 && !fin; i++) {
      if (plano > 0 && plano <= dt) { Object.assign(m, alLado(), { aplastadas: m.aplastadas }); j.x = 351; }   // (al despegarte, lo ponemos otra vez al lado: mientras estás plano se va a pasear)
      j.plano = plano > 0; plano -= dt; j.x += (i % 20 < 10 ? 2 : -2) * dt;   // (te mueves nervioso en el mismo lugar)
      const e = tickMorado(m, dt, j); if (e === 'aplasta' || e === 'aplasta-fin') { expect(plano).toBeLessThanOrEqual(0); n++; plano = MORADO.plano; } fin = e === 'aplasta-fin';
    }
    expect(fin).toBe(true); expect(n).toBe(4);
  });
  it('🧱 las botas son sólidas: te empujan hasta afuera, pero si están en el aire pasas por debajo', () => {
    const m = alLado(), b = m.botas[1], c = chocaMorado(m, b.x + 0.5, b.z + 0.2);
    expect(chocaMorado(m, b.x + 0.5 + c.x * 1.01, b.z + 0.2 + c.z * 1.01)).toBe(null); expect(bajoBota(b, b.x, b.z)).toBe(true);
    for (const y of [3, 0.5]) { b.y = y; expect(chocaMorado(m, b.x, b.z)).toBe(null); }   // (cayendo tampoco empuja: ¡aplasta!)
  });
});
