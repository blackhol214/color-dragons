import { describe, it, expect } from 'vitest';
import { CAFE, nuevoCafe, tickCafe, alarmaCafe, nuevoMorado, tickMorado, nuevoAzul, tickAzul, edificioEn } from '../src/debug.js';
const dt = 1 / 60;
const dado = (semilla = 7) => () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
const listo = (x = 340, z = 10) => { const c = nuevoCafe(x, z); c.descanso = 0; return c; };   // en la plaza de abajo
// Corre hasta que pase algo de "hasta" (o se acabe el tiempo). mueve: cómo te mueves tú en cada cuadro
const correr = (c, j, seg, hasta = [], mueve = null, azar = dado()) => { const evs = []; for (let i = 0; i < seg * 60; i++) { if (mueve) mueve(c, j); const e = tickCafe(c, dt, j, azar); if (e && e !== 'golpe') evs.push(e); if (hasta.includes(e)) break; } return evs; };
describe('🟤 El cerebro de Café (diseño de Mathias)', () => {
  it('te ve: se mete en la tierra con pasos fuertes, y salen grietas donde estás', () => {
    const c = listo(), j = { x: 350, z: 10 }; let golpes = 0;
    for (let i = 0; i < 600 && c.modo !== 'grietas'; i++) if (tickCafe(c, dt, j) === 'golpe') golpes++;
    expect(golpes).toBeGreaterThanOrEqual(3); expect(c.modo).toBe('grietas'); expect(c.tierra).toBe(1);
    expect(Math.hypot(c.hoyo.x - 350, c.hoyo.z - 10)).toBeLessThan(1);
  });
  it('si te quedas encima de las grietas, ahí quedas', () => expect(correr(listo(), { x: 350, z: 10 }, 10, ['sale-mata', 'alarma'])).toEqual(['cava', 'grietas', 'sale-mata']));
  it('las grietas avisan 1 segundo antes, y corriendo SÍ te alcanza el tiempo de quitarte', () => {
    const c = listo(), j = { x: 350, z: 10 };
    const evs = correr(c, j, 10, ['sale-mata', 'alarma'], (c, j) => { if (c.modo === 'grietas') j.x += 12 * dt; });
    expect(evs).toEqual(['cava', 'grietas', 'alarma']); expect(CAFE.grietas).toBe(1);
  });
  const esquivado = () => { const c = listo(), j = { x: 350, z: 10 }; correr(c, j, 10, ['alarma'], (c, j) => { if (c.modo === 'grietas') j.x += 12 * dt; }); return { c, j }; };
  it('lo esquivas y te quedas parado: te embiste y ahí quedas', () => { const { c, j } = esquivado(); expect(correr(c, j, 5, ['mata', 'huye'])).toEqual(['embiste', 'mata']); });
  it('si también esquivas el embiste, se va VOLANDO por encima de los edificios y aterriza lejos', () => {
    const { c, j } = esquivado(); let alto = 0, malas = 0;
    expect(correr(c, j, 5, ['mata', 'huye', 'choca'], (c, j) => { if (c.modo === 'embiste') j.z -= 12 * dt; })).not.toContain('mata');
    for (let i = 0; i < 40 * 60 && c.modo === 'huye'; i++) { tickCafe(c, dt, { ...j, oculto: true }); alto = Math.max(alto, c.y); if (c.y < 8 && edificioEn(c.x, c.z)) malas++; }
    expect(alto).toBeGreaterThan(9); expect(malas).toBe(0); expect(c.modo).toBe('pasear'); expect(Math.hypot(c.x - j.x, c.z - j.z)).toBeGreaterThan(35);
  });
  it('si te metes a la caja (o a un edificio) mientras viene por abajo, te pierde', () => {
    const c = listo(), j = { x: 358, z: 10 };
    expect(correr(c, j, 10, ['pierde', 'grietas'], (c, j) => { if (c.modo === 'abajo') j.oculto = true; })).toEqual(['cava', 'pierde']);
  });
  it('escondido no te ve nunca, y paseando no atraviesa edificios', () => {
    const c = listo(), azar = dado(3); for (let i = 0; i < 120 * 60; i++) { expect(tickCafe(c, dt, { x: 350, z: 10, oculto: true }, azar)).toBe(null); expect(edificioEn(c.x, c.z)).toBe(null); }
  });
  it('🚨 la alarma atrae a Morado y a Azul', () => {
    for (const s of [2, 5, 9, 14]) {
      const azar = dado(s), m = nuevoMorado(403, -63), a = nuevoAzul(405, 10), p = { x: 351, z: 10 }, j = { ...p, oculto: true }, d0 = [m, a].map(d => Math.hypot(d.x - p.x, d.z - p.z));
      alarmaCafe(p, m, a, azar); let cercaA = 999;
      for (let i = 0; i < 13 * 60; i++) { tickMorado(m, dt, j, azar); tickAzul(a, dt, j, azar); cercaA = Math.min(cercaA, Math.hypot(a.x - p.x, a.z - p.z)); expect(edificioEn(a.x, a.z)).toBe(null); }
      expect(cercaA).toBeLessThan(6); expect(Math.hypot(m.x - p.x, m.z - p.z)).toBeLessThan(d0[0] - 15);
    }
  });
});
