import { describe, it, expect } from 'vitest';
import { nuevaDebug, tickDebug, horaDe, FIN, SEGUNDOS_POR_HORA } from '../src/debug.js';
import { SALAS, DEBUG_SPAWN, salaEn } from '../src/laboratorio.js';

describe('👾 DEBUG NIGHT: el reloj', () => {
  it('empieza a las 12 AM', () => expect(horaDe(nuevaDebug().reloj)).toBe('12 AM'));
  it('cada minuto de verdad es una hora', () => {
    expect(horaDe(SEGUNDOS_POR_HORA - 1)).toBe('12 AM');
    expect(horaDe(SEGUNDOS_POR_HORA)).toBe('1 AM');
    expect(horaDe(FIN)).toBe('6 AM');
  });
  it('en la caja el reloj se para', () => {
    const d = nuevaDebug();
    tickDebug(d, 30, true);
    expect(d.reloj).toBe(0);
    tickDebug(d, 30, false);
    expect(d.reloj).toBe(30);
  });
  it('a las 6 AM amanece (una sola vez)', () => {
    const d = nuevaDebug();
    expect(tickDebug(d, FIN - 1)).toBe(false);
    expect(tickDebug(d, 2)).toBe(true);
    expect(d.fase).toBe('amanecio');
    expect(tickDebug(d, 1)).toBe(false);
  });
});

describe('🏭 la fábrica abandonada', () => {
  it('apareces afuera, con cielo', () => {
    const s = salaEn(DEBUG_SPAWN.x, DEBUG_SPAWN.y, DEBUG_SPAWN.z);
    expect(s.id).toBe('dFabrica');
    expect(s.cielo).toBe(true);
  });

});

import { EDIFICIOS, edificioEn, puertaDe, COSAS } from '../src/debug.js';
describe('🏭 la ciudad-fábrica', () => {
  const fab = SALAS.find(s => s.id === 'dFabrica');
  it('hay unos 30 edificios, con el central', () => {
    expect(EDIFICIOS.length).toBeGreaterThanOrEqual(28);
    expect(EDIFICIOS.filter(e => e.central).length).toBe(1);
  });
  it('ningún edificio se encima con otro, y todos están dentro del mapa', () => {
    for (const a of EDIFICIOS) {
      expect(a.x0 > fab.x0 && a.x1 < fab.x1 && a.z0 > fab.z0 && a.z1 < fab.z1, a.id).toBe(true);
      for (const b of EDIFICIOS) if (a !== b) expect(a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1, `${a.id} y ${b.id}`).toBe(false);
    }
  });
  it('delante de cada puerta hay calle (no otro edificio)', () => {
    for (const e of EDIFICIOS) { const p = puertaDe(e); expect(edificioEn(p.x, p.z + 2), e.id).toBe(null); }
  });
  it('apareces afuera, no adentro de un edificio', () => expect(edificioEn(DEBUG_SPAWN.x, DEBUG_SPAWN.z)).toBe(null));
  it('todos los edificios normales tienen una cosa de fábrica', () => {
    for (const e of EDIFICIOS.filter(e => !e.central)) expect(COSAS).toContain(e.cosa);
  });
});

import { mover, CYAN, nuevoCyan, tickCyan, cerrarPopup, cruzaEdificio, puntoEnCalle } from '../src/debug.js';
describe('💻 Cyan', () => {
  const quieto = () => 0.5;
  it('es más rápido que Yellow (7) pero más lento que tú (12)', () => { expect(CYAN.corre).toBeGreaterThan(7); expect(CYAN.corre).toBeLessThan(12); });
  it('sabe si un edificio tapa el camino', () => {
    const e = EDIFICIOS[0];
    expect(cruzaEdificio(e.x0 - 3, (e.z0 + e.z1) / 2, e.x1 + 3, (e.z0 + e.z1) / 2)).toBe(true);
    expect(cruzaEdificio(350, 14, 360, 14)).toBe(false);
  });
  it('los puntos para pasear están en la calle', () => { for (let i = 0; i < 30; i++) { const p = puntoEnCalle(); expect(edificioEn(p.x, p.z)).toBe(null); } });
  it('si te ve en la calle, te persigue y al alcanzarte salen los popups (no te mata de una)', () => {
    const c = nuevoCyan(350, 0);
    let ev = null;
    for (let i = 0; i < 200 && !ev; i++) ev = tickCyan(c, 0.05, { x: 350, z: 12, oculto: false }, quieto);
    expect(ev).toBe('popups');
    expect(c.popups).toBe(2);
  });
  it('si estás en tu caja, no te saca los popups', () => {
    const c = nuevoCyan(350, 11);
    for (let i = 0; i < 40; i++) expect(tickCyan(c, 0.05, { x: 350, z: 12, oculto: true }, quieto)).not.toBe('popups');
  });
  it('cada popup que cierras hace salir más, hasta que disminuyen (idea de Mathias)', () => {
    const c = nuevoCyan(350, 11.5);
    tickCyan(c, 0.05, { x: 350, z: 12, oculto: false }, quieto);
    expect(c.modo).toBe('popups');
    expect(cerrarPopup(c)).toBe(2);   // cierras 1 → salen 2 (quedan 3)
    expect(c.popups).toBe(3);
    let clics = 1;
    while (c.popups > 0 && clics < 50) { cerrarPopup(c); clics++; }
    expect(clics).toBe(9);           // en total hay que cerrar 9: difícil, pero se puede en 30 segundos
    expect(tickCyan(c, 0.05, { x: 350, z: 12, oculto: false }, quieto)).toBe('cerro');
    expect(c.descanso).toBeGreaterThan(0);
  });
  it('al cerrarlos, NO se va volando: se glitchea y aparece lejos (pero en el mapa)', () => {
    const c = nuevoCyan(350, 11.5), yo = { x: 350, z: 12, oculto: false };
    tickCyan(c, 0.05, yo, quieto);
    while (c.popups > 0) cerrarPopup(c);
    tickCyan(c, 0.05, yo, quieto);
    expect(c.y).toBe(0);
    for (let i = 0; i < 20; i++) tickCyan(c, 0.05, yo, quieto);   // (1 segundo)
    expect(c.y).toBe(0);
    expect(Math.hypot(c.x - yo.x, c.z - yo.z)).toBeGreaterThanOrEqual(CYAN.lejos);
    expect(edificioEn(c.x, c.z)).toBe(null);
  });
  it('a los 30 segundos con los popups abiertos y Cyan ahí: te mata', () => {
    const c = nuevoCyan(350, 11.5);
    tickCyan(c, 0.05, { x: 350, z: 12, oculto: false }, quieto);
    let ev = null, t = 0;
    while (!ev && t < 40) { ev = tickCyan(c, 0.1, { x: 350, z: 12, oculto: true }, quieto); t += 0.1; }   // (meterse en la caja no sirve)
    expect(ev).toBe('mata');
    expect(t).toBeGreaterThan(29); expect(t).toBeLessThan(31);
  });
  it('si un edificio le tapa el camino, vuela por encima', () => {
    const e = EDIFICIOS.find(q => !q.central), mz = (e.z0 + e.z1) / 2;
    const c = nuevoCyan(e.x0 - 3, mz);
    let vol = false;
    for (let i = 0; i < 100; i++) { tickCyan(c, 0.05, { x: e.x1 + 3, z: mz, oculto: false }, quieto); if (c.volando && c.y > 8) vol = true; }
    expect(vol).toBe(true);
    for (let i = 0; i < 400; i++) { tickCyan(c, 0.05, { x: e.x1 + 3, z: mz, oculto: false }, quieto); if (edificioEn(c.x, c.z)) expect(c.y, 'pasó por adentro de la pared').toBeGreaterThan(8); }
  });
  it('cruzando varios edificios volando, nunca baja por adentro de un techo', () => {
    const c = nuevoCyan(274, -96);   // (en la esquina de arriba a la izquierda)
    for (let i = 0; i < 2000; i++) {
      mover(c, 0.05, 420, 14, CYAN.corre);
      if (edificioEn(c.x, c.z)) expect(c.y, `en ${c.x.toFixed(1)}, ${c.z.toFixed(1)}`).toBeGreaterThan(8);
    }
    expect(Math.hypot(c.x - 420, c.z - 14)).toBeLessThan(3);   // y llegó
  });
  it('paseando mucho rato nunca se queda atorado', () => {
    let semilla = 7; const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
    const c = nuevoCyan(350, 14), lejos = { x: 0, z: 0, oculto: false };
    let antes = { x: c.x, z: c.z };
    for (let s = 0; s < 120; s++) {          // 2 minutos, revisando cada segundo
      for (let i = 0; i < 20; i++) tickCyan(c, 0.05, lejos, azar);
      if (s % 5 === 4) { expect(Math.hypot(c.x - antes.x, c.z - antes.z) + Math.abs(c.y), `atorado en ${c.x.toFixed(1)}, ${c.z.toFixed(1)}`).toBeGreaterThan(0.5); antes = { x: c.x, z: c.z }; }
      if (edificioEn(c.x, c.z) && !c.objetivo) expect(c.y).toBeGreaterThan(8);
    }
  });
  it('si estás adentro de un edificio, entra por la puerta', () => {
    const e = EDIFICIOS.find(q => !q.central), p = puertaDe(e), adentro = { x: p.x + 3, z: (e.z0 + e.z1) / 2, oculto: false };
    const c = nuevoCyan(p.x, p.z + 4);
    let ev = null;
    for (let i = 0; i < 400 && !ev; i++) ev = tickCyan(c, 0.05, adentro, quieto);
    expect(ev).toBe('popups');
    expect(edificioEn(c.x, c.z)).toBe(e);
  });
});
