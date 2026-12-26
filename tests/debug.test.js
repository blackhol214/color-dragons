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
  // Corre a Cyan hasta que pase "hasta" (o se acabe el tiempo). Devuelve todos los eventos
  const hastaQue = (c, j, hasta, seg = 20) => { const evs = []; for (let i = 0; i < seg * 20; i++) { const e = tickCyan(c, 0.05, j, quieto); if (e) evs.push(e); if (e === hasta) break; } return evs; };
  const conPopups = () => { const c = nuevoCyan(350, 9); hastaQue(c, { x: 350, z: 12, oculto: false }, 'popups'); return c; };
  it('volando es más rápido que Yellow (7) pero más lento que tú (12)', () => { expect(CYAN.vuela).toBeGreaterThan(7); expect(CYAN.vuela).toBeLessThan(12); });
  it('sabe si un edificio tapa el camino', () => {
    const e = EDIFICIOS[0];
    expect(cruzaEdificio(e.x0 - 3, (e.z0 + e.z1) / 2, e.x1 + 3, (e.z0 + e.z1) / 2)).toBe(true);
    expect(cruzaEdificio(350, 14, 360, 14)).toBe(false);
  });
  it('los puntos para pasear están en la calle', () => { for (let i = 0; i < 30; i++) { const p = puntoEnCalle(); expect(edificioEn(p.x, p.z)).toBe(null); } });
  it('paseando camina por el piso: NUNCA vuela (idea de Mathias)', () => {
    let semilla = 7; const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
    const c = nuevoCyan(350, 14);
    for (let i = 0; i < 2400; i++) { tickCyan(c, 0.05, { x: 0, z: 0, oculto: true }, azar); expect(c.y).toBe(0); expect(edificioEn(c.x, c.z)).toBe(null); }
  });
  it('cuando te ve, despega y vuela hacia ti', () => {
    const c = nuevoCyan(350, -10);
    expect(tickCyan(c, 0.05, { x: 350, z: 14, oculto: false }, quieto)).toBe('te-vio');
    for (let i = 0; i < 20; i++) tickCyan(c, 0.05, { x: 350, z: 14, oculto: false }, quieto);
    expect(c.y).toBeGreaterThan(2);
    expect(c.volando).toBe(true);
  });
  it('llega volando, aterriza enfrente tuyo y salen los popups (no te mata de una)', () => {
    const c = nuevoCyan(350, -10);
    expect(hastaQue(c, { x: 350, z: 14, oculto: false }, 'popups')).toEqual(['te-vio', 'popups']);
    expect(c.y).toBe(0);
    expect(Math.hypot(c.x - 350, c.z - 14)).toBeLessThan(CYAN.aterriza);
    expect(c.popups).toBe(2);
  });
  it('🟥 (test de Mathias) aterriza enfrente tuyo a 2 metros como MÁXIMO', () => {
    for (const desde of [-10, -9.7, -9.3, -8.8, -8.1, -6.6, -4.2]) {   // (desde varios lugares)
      const c = nuevoCyan(350, desde);
      hastaQue(c, { x: 350, z: 14, oculto: false }, 'popups');
      expect(Math.hypot(c.x - 350, c.z - 14), `viniendo desde z = ${desde}`).toBeLessThanOrEqual(2);
    }
  });
  it('si te escondes a mitad del vuelo, igual llega, espera al lado de tu caja y te la QUITA: ITS POPUP TIME', () => {
    const c = nuevoCyan(350, -10);
    tickCyan(c, 0.05, { x: 350, z: 14, oculto: false }, quieto);   // te vio…
    const evs = hastaQue(c, { x: 350, z: 14, oculto: true }, 'quita-caja');   // …y te metiste en la caja
    expect(evs).toEqual(['espera', 'quita-caja']);
    expect(c.modo).toBe('popups');
  });
  it('espera unos 8 segundos al lado de la caja', () => {
    const c = nuevoCyan(350, 12.5); c.modo = 'perseguir';
    hastaQue(c, { x: 350, z: 14, oculto: true }, 'espera');
    const t0 = c.cuenta; let t = 0;
    while (tickCyan(c, 0.05, { x: 350, z: 14, oculto: true }, quieto) !== 'quita-caja' && t < 20) t += 0.05;
    expect(t).toBeGreaterThan(7.5); expect(t).toBeLessThan(8.5); expect(t0).toBe(0);
  });
  it('si sales de la caja mientras espera: popups al tiro', () => {
    const c = nuevoCyan(350, 12.5); c.modo = 'perseguir';
    hastaQue(c, { x: 350, z: 14, oculto: true }, 'espera');
    expect(tickCyan(c, 0.05, { x: 350, z: 14, oculto: false }, quieto)).toBe('popups');
  });
  it('si estás en tu caja y no te vio, no te pasa nada', () => {
    const c = nuevoCyan(350, 11);
    for (let i = 0; i < 40; i++) expect(tickCyan(c, 0.05, { x: 350, z: 12, oculto: true }, quieto)).toBe(null);
  });
  it('cada popup que cierras hace salir más, hasta que disminuyen (idea de Mathias)', () => {
    const c = conPopups();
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
    const c = conPopups(), yo = { x: 350, z: 12, oculto: false };
    while (c.popups > 0) cerrarPopup(c);
    tickCyan(c, 0.05, yo, quieto);
    expect(c.y).toBe(0);
    for (let i = 0; i < 20; i++) tickCyan(c, 0.05, yo, quieto);   // (1 segundo)
    expect(c.y).toBe(0);
    expect(Math.hypot(c.x - yo.x, c.z - yo.z)).toBeGreaterThanOrEqual(CYAN.lejos);
    expect(edificioEn(c.x, c.z)).toBe(null);
  });
  it('a los 30 segundos con los popups abiertos y Cyan ahí: te mata', () => {
    const c = conPopups();
    let ev = null, t = 0;
    while (!ev && t < 40) { ev = tickCyan(c, 0.1, { x: 350, z: 12, oculto: true }, quieto); t += 0.1; }   // (meterse en la caja no sirve)
    expect(ev).toBe('mata');
    expect(t).toBeGreaterThan(29); expect(t).toBeLessThan(31);
  });
  it('persiguiéndote, si un edificio le tapa el camino, vuela por encima (nunca por adentro)', () => {
    const e = EDIFICIOS.find(q => !q.central), mz = (e.z0 + e.z1) / 2;
    const c = nuevoCyan(e.x0 - 3, mz); c.modo = 'perseguir';
    let alto = false;
    for (let i = 0; i < 400; i++) { tickCyan(c, 0.05, { x: e.x1 + 3, z: mz, oculto: false }, quieto); if (c.y > 8) alto = true; if (edificioEn(c.x, c.z)) expect(c.y, 'pasó por adentro de la pared').toBeGreaterThan(8); }
    expect(alto).toBe(true);
  });
  it('cruzando varios edificios volando, nunca baja por adentro de un techo', () => {
    const c = nuevoCyan(274, -96);   // (en la esquina de arriba a la izquierda)
    for (let i = 0; i < 2000; i++) {
      mover(c, 0.05, 420, 14, CYAN.vuela, true);
      if (edificioEn(c.x, c.z)) expect(c.y, `en ${c.x.toFixed(1)}, ${c.z.toFixed(1)}`).toBeGreaterThan(8);
    }
    expect(Math.hypot(c.x - 420, c.z - 14)).toBeLessThan(3);   // y llegó
  });
  it('paseando mucho rato nunca se queda atorado', () => {
    let semilla = 7; const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
    const c = nuevoCyan(350, 14), lejos = { x: 0, z: 0, oculto: true };
    let antes = { x: c.x, z: c.z };
    for (let s = 0; s < 120; s++) {          // 2 minutos, revisando cada 5 segundos
      for (let i = 0; i < 20; i++) tickCyan(c, 0.05, lejos, azar);
      if (s % 5 === 4) { expect(Math.hypot(c.x - antes.x, c.z - antes.z), `atorado en ${c.x.toFixed(1)}, ${c.z.toFixed(1)}`).toBeGreaterThan(0.5); antes = { x: c.x, z: c.z }; }
    }
  });
  it('si estás adentro de un edificio, aterriza en la puerta y entra caminando', () => {
    const e = EDIFICIOS.find(q => !q.central), p = puertaDe(e), adentro = { x: p.x + 3, z: (e.z0 + e.z1) / 2, oculto: false };
    const c = nuevoCyan(p.x, p.z + 4); c.modo = 'perseguir';
    let ev = null;
    for (let i = 0; i < 600 && ev !== 'popups'; i++) { ev = tickCyan(c, 0.05, adentro, quieto); if (edificioEn(c.x, c.z)) expect(c.y, 'adentro va caminando').toBeLessThan(1.5); }
    expect(ev).toBe('popups');
    expect(edificioEn(c.x, c.z)).toBe(e);
  });
});

import { AZUL, nuevoAzul, tickAzul } from '../src/debug.js';
describe('💙 Azul', () => {
  const quieto = () => 0.5;
  const correr = (a, j, seg, azar = quieto) => { const evs = []; for (let i = 0; i < seg * 20; i++) { const e = tickAzul(a, 0.05, j, azar); if (e) evs.push(e); if (e === 'golpe' || e === 'mata') break; } return evs; };
  it('embistiendo es más rápido que tú (así que hay que esquivarlo)', () => expect(AZUL.embiste).toBeGreaterThan(12));
  it('si te ve: alarma, te embiste y te atrapa', () => {
    const a = nuevoAzul(350, 14);
    expect(correr(a, { x: 365, z: 14, oculto: false }, 5)).toEqual(['alarma', 'golpe']);
  });
  it('la alarma dura un segundo antes de salir', () => {
    const a = nuevoAzul(350, 14);
    correr(a, { x: 365, z: 14, oculto: false }, 0.9);
    expect(a.modo).toBe('alarma');
    correr(a, { x: 365, z: 14, oculto: false }, 0.2);
    expect(a.modo).toBe('embestir');
  });
  it('si te haces a un lado, se pasa de largo y se estrella', () => {
    const a = nuevoAzul(350, 14);
    correr(a, { x: 365, z: 14, oculto: false }, 1.05);   // apuntó a donde estabas…
    const evs = correr(a, { x: 365, z: 8, oculto: true }, 3);   // …y tú te escondiste a un lado
    expect(evs).toContain('estrella');
    expect(evs).not.toContain('golpe');
    expect(a.modo).toBe('estrellado');
  });
  it('estrellado queda mareado y después vuelve a rodar', () => {
    const a = nuevoAzul(350, 14); a.modo = 'estrellado'; a.t = 0;
    correr(a, { x: 0, z: 0, oculto: true }, AZUL.mareado + 0.2);
    expect(a.modo).toBe('pasear');
  });
  it('el 30% de las veces se camufla; camuflado, si te acercas se recarga y te embiste', () => {
    expect(AZUL.camuflaje).toBe(0.3);
    const a = nuevoAzul(350, 14); a.objetivo = { x: 350, z: 14 };
    expect(tickAzul(a, 0.05, { x: 0, z: 0, oculto: true }, () => 0.1)).toBe('camufla');
    expect(correr(a, { x: 350, z: 30, oculto: false }, 2)).toEqual([]);   // lejos: no se mueve
    expect(a.modo).toBe('camuflado');
    expect(correr(a, { x: 356, z: 14, oculto: false }, 3)).toEqual(['recarga', 'golpe']);
  });
  it('si no le toca camuflarse (70%), sigue rodando', () => {
    const a = nuevoAzul(350, 14); a.objetivo = { x: 350, z: 14 };
    expect(tickAzul(a, 0.05, { x: 0, z: 0, oculto: true }, () => 0.9)).toBe(null);
    expect(a.modo).toBe('pasear');
  });
  it('no te ve a través de un edificio, ni si estás adentro de uno', () => {
    const e = EDIFICIOS.find(q => !q.central), mz = (e.z0 + e.z1) / 2;
    const a = nuevoAzul(e.x0 - 3, mz);
    expect(correr(a, { x: e.x1 + 3, z: mz, oculto: false }, 0.5)).not.toContain('alarma');
    const b = nuevoAzul((e.x0 + e.x1) / 2, e.z1 + 4);
    expect(correr(b, { x: (e.x0 + e.x1) / 2, z: mz, oculto: false }, 0.5)).not.toContain('alarma');
  });
  it('embistiendo contra una pared, se estrella (no la atraviesa)', () => {
    const e = EDIFICIOS.find(q => !q.central), mz = (e.z0 + e.z1) / 2;
    const a = nuevoAzul(e.x0 - 6, mz); a.modo = 'embestir'; a.dir = { x: 1, z: 0 }; a.falta = 30;
    const evs = correr(a, { x: 0, z: 0, oculto: true }, 2);
    expect(evs).toContain('estrella');
    expect(edificioEn(a.x, a.z)).toBe(null);
  });
  it('paseando nunca se mete adentro de un edificio', () => {
    let semilla = 3; const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
    const a = nuevoAzul(350, 14);
    for (let i = 0; i < 4000; i++) { tickAzul(a, 0.05, { x: 0, z: 0, oculto: true }, azar); expect(edificioEn(a.x, a.z)).toBe(null); }
  });
});

import { YELLOW_GLITCH, nuevoYellowGlitch, tickYellowGlitch } from '../src/debug.js';
describe('💙 Azul: golpes, fallidos y el Yellow glitcheado (ideas de Mathias)', () => {
  const embestir = (a, j) => { a.modo = 'embestir'; a.t = 0; a.dir = { x: 1, z: 0 }; a.falta = 30; let e = null; for (let i = 0; i < 60 && !e; i++) e = tickAzul(a, 0.05, j); return e; };
  it('el 1er y 2do golpe te aturden; al 3ro te mata', () => {
    const a = nuevoAzul(340, 8), yo = { x: 350, z: 8, oculto: false };
    expect(embestir(a, yo)).toBe('golpe'); a.x = 340;
    expect(embestir(a, yo)).toBe('golpe'); a.x = 340;
    expect(embestir(a, yo)).toBe('mata');
  });
  it('quedas aturdido 3 segundos', () => expect(AZUL.aturdido).toBe(3));
  it('5 embistes fallidos SEGUIDOS invocan al Yellow glitcheado', () => {
    const a = nuevoAzul(340, 8), nadie = { x: 0, z: 0, oculto: true }, evs = [];
    for (let k = 0; k < 5; k++) { a.x = 340; evs.push(embestir(a, nadie)); }
    expect(evs).toEqual(['estrella', 'estrella', 'estrella', 'estrella', 'invoca']);
  });
  it('si te atropella en el medio, la cuenta de fallidos vuelve a 0 (tienen que ser seguidos)', () => {
    const a = nuevoAzul(340, 8), nadie = { x: 0, z: 0, oculto: true };
    for (let k = 0; k < 4; k++) { a.x = 340; embestir(a, nadie); }
    a.x = 340; expect(embestir(a, { x: 350, z: 8, oculto: false })).toBe('golpe');
    for (let k = 0; k < 4; k++) { a.x = 340; expect(embestir(a, nadie)).toBe('estrella'); }
  });
  it('el Yellow glitcheado te alcanza aunque estés en tu caja y te saca', () => {
    const y = nuevoYellowGlitch(330, 8);
    let e = null; for (let i = 0; i < 200 && !e; i++) e = tickYellowGlitch(y, 0.05, { x: 350, z: 8, oculto: true });
    expect(e).toBe('saca');
  });
  it('atraviesa las paredes (está glitcheado)', () => {
    const b = EDIFICIOS.find(q => !q.central), mz = (b.z0 + b.z1) / 2, y = nuevoYellowGlitch(b.x0 - 3, mz);
    let e = null; for (let i = 0; i < 200 && !e; i++) e = tickYellowGlitch(y, 0.05, { x: b.x1 + 3, z: mz, oculto: true });
    expect(e).toBe('saca');
  });
  it('si no te alcanza en 25 segundos, desaparece', () => {
    const y = nuevoYellowGlitch(0, 0);
    let e = null; for (let i = 0; i < 600 && !e; i++) e = tickYellowGlitch(y, 0.05, { x: 1000, z: 1000, oculto: true });
    expect(e).toBe('se-va'); expect(y.t).toBeCloseTo(YELLOW_GLITCH.dura, 0);
  });
});

import { MINIJUEGOS, compuDe, expulsar, tickExpulsion, ESPACIO_MINIJUEGO } from '../src/debug.js';
describe('🕹️ los minijuegos en la fábrica', () => {
  it('a las 6 AM, si te faltan minijuegos, NO amanece', () => {
    const d = nuevaDebug();
    tickDebug(d, FIN + 5, false, 1);
    expect(d.fase).toBe('jugando');
    expect(horaDe(d.reloj)).toBe('6 AM');
    expect(tickDebug(d, 0.1, false, 0)).toBe(true);   // ¡ahora sí!
    expect(d.fase).toBe('amanecio');
  });
  it('cada computadora está adentro de su edificio', () => {
    for (const mj of MINIJUEGOS) { const c = compuDe(mj); expect(edificioEn(c.x, c.z)).toBe(c.edificio); }
  });
  it('mientras juegas, un dragón que se acerca sale volando lejos (y aterriza en la calle)', () => {
    const c = nuevoCyan(350, 10), yo = { x: 350, z: 14, oculto: false };
    c.modo = 'perseguir';
    expulsar(c, yo);
    let maxY = 0;
    for (let i = 0; i < 40; i++) { tickCyan(c, 0.05, yo); maxY = Math.max(maxY, c.y); }
    expect(maxY).toBeGreaterThan(10);
    expect(c.expulsion).toBe(null);
    expect(c.y).toBe(0);
    expect(Math.hypot(c.x - yo.x, c.z - yo.z)).toBeGreaterThan(ESPACIO_MINIJUEGO * 3);
    expect(edificioEn(c.x, c.z)).toBe(null);
    expect(c.modo).toBe('pasear');
  });
  it('a Azul también lo lanza lejos', () => {
    const a = nuevoAzul(350, 10), yo = { x: 350, z: 14, oculto: false };
    expulsar(a, yo);
    for (let i = 0; i < 40; i++) tickAzul(a, 0.05, yo);
    expect(a.expulsion).toBe(null);
    expect(Math.hypot(a.x - yo.x, a.z - yo.z)).toBeGreaterThan(ESPACIO_MINIJUEGO * 3);
  });
});

import { PORTAL, nuevo04, nuevo40, tick04, tick40, salidaPortal } from '../src/debug.js';
describe('🌀 04 y 40, los fantasmas-portal (diseño de Mathias)', () => {
  const quieto = () => 0.5;
  it('40 es más lento que tú (se puede escapar corriendo)', () => expect(PORTAL.flota40).toBeLessThan(12));
  it('04 se va a flotar al lado de otro dragón', () => {
    const d = nuevo04(300, -100), cyanEn = { x: 380, z: 10 };
    for (let i = 0; i < 600; i++) tick04(d, 0.05, [cyanEn]);
    expect(Math.hypot(d.x - cyanEn.x, d.z - cyanEn.z)).toBeLessThan(PORTAL.junto + 0.5);
  });
  it('cada rato, 04 se cambia de dragón (a veces Cyan, a veces Azul)', () => {
    const d = nuevo04(350, 0), cyanEn = { x: 300, z: 10 }, azulEn = { x: 400, z: 10 };
    for (let i = 0; i < 300; i++) tick04(d, 0.05, [cyanEn, azulEn]);
    const primero = Math.hypot(d.x - cyanEn.x, d.z - cyanEn.z) < 5 ? 'cyan' : 'azul';
    for (let i = 0; i < (PORTAL.cambia + 15) * 20; i++) tick04(d, 0.05, [cyanEn, azulEn]);
    const despues = Math.hypot(d.x - cyanEn.x, d.z - cyanEn.z) < 5 ? 'cyan' : 'azul';
    expect(despues).not.toBe(primero);
  });
  it('si 40 te alcanza, te mete al portal y sales por 04 (al lado de otro dragón)', () => {
    const c = nuevo40(350, 0), d04 = { x: 300, z: 10 };
    let r = null; for (let i = 0; i < 200 && !r; i++) r = tick40(c, 0.05, { x: 350, z: 12, oculto: false }, d04, quieto);
    expect(r.ev).toBe('portal');
    expect(r.destino).toEqual({ x: 300, z: 10 });
    expect(c.descanso).toBeGreaterThan(0);
  });
  it('si estás en tu caja, 40 no te ve', () => {
    const c = nuevo40(350, 10), d04 = { x: 300, z: 10 };
    for (let i = 0; i < 100; i++) expect(tick40(c, 0.05, { x: 350, z: 12, oculto: true }, d04, quieto)).toBe(null);
  });
  it('si corres, 40 no te alcanza', () => {
    const c = nuevo40(350, 0), d04 = { x: 300, z: 10 }, yo = { x: 350, z: 8, oculto: false };
    for (let i = 0; i < 100; i++) { yo.x += 12 * 0.05; expect(tick40(c, 0.05, yo, d04, quieto)).toBe(null); }
  });
  it('si 04 está metido en un edificio, sales por la puerta (no adentro de una pared)', () => {
    const e = EDIFICIOS.find(q => !q.central), adentro = { x: (e.x0 + e.x1) / 2, z: (e.z0 + e.z1) / 2 };
    const s = salidaPortal(adentro);
    expect(edificioEn(s.x, s.z)).toBe(null);
  });
});

import { ROSA, nuevaRosa, tickRosa } from '../src/debug.js';
describe('🩷 Rosa, el monstruo de baba (diseño de Mathias)', () => {
  const quieto = () => 0.5;
  it('es lenta (se puede escapar corriendo)', () => { expect(ROSA.arrastra).toBeLessThan(12); expect(ROSA.busca).toBeLessThan(ROSA.arrastra); });
  it('si te ve, te atrapa (ahora con la lengua, de lejos)', () => {
    const r = nuevaRosa(350, 4);
    let ev = null; for (let i = 0; i < 200 && ev !== 'enreda'; i++) ev = tickRosa(r, 0.05, { x: 350, z: 12, oculto: false }, quieto);
    expect(ev).toBe('enreda');
  });
  it('si estás en tu caja, no te enreda', () => {
    const r = nuevaRosa(350, 11);
    for (let i = 0; i < 200; i++) expect(tickRosa(r, 0.05, { x: 350, z: 12, oculto: true }, quieto)).toBe(null);
  });
  it('aunque no te vea, te BUSCA: se va acercando a donde andas', () => {
    let semilla = 5; const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
    const r = nuevaRosa(276, -106), yo = { x: 400, z: 10, oculto: true };   // (en la esquina de arriba a la izquierda, en la calle)
    const antes = Math.hypot(r.x - yo.x, r.z - yo.z);
    for (let i = 0; i < 20 * 180; i++) tickRosa(r, 0.05, yo, azar);   // (3 minutos: es lenta y tiene que dar la vuelta a los edificios)
    expect(antes).toBeGreaterThan(150);
    expect(Math.hypot(r.x - yo.x, r.z - yo.z)).toBeLessThan(ROSA.olfato + 8);   // llegó a buscarte cerca
  });
  it('arrastrándose no atraviesa las paredes de los edificios', () => {
    let semilla = 9; const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
    const r = nuevaRosa(350, 14), yo = { x: 320, z: -60, oculto: true };
    let afuera = !edificioEn(r.x, r.z);
    for (let i = 0; i < 20 * 120; i++) {
      const antes = { x: r.x, z: r.z }, e0 = edificioEn(r.x, r.z);
      tickRosa(r, 0.05, yo, azar);
      const e1 = edificioEn(r.x, r.z);
      if (e1 && e1 !== e0) { const p = puertaDe(e1); expect(Math.abs(antes.x - p.x), 'entró sin pasar por la puerta').toBeLessThan(2.5); }
    }
  });
});

describe('🩷 Rosa lanza su lengua de lejos (idea de Mathias)', () => {
  const quieto = () => 0.5;
  const correr = (r, j, seg) => { const evs = []; for (let i = 0; i < seg * 20; i++) { const e = tickRosa(r, 0.05, j, quieto); if (e) evs.push(e); if (e === 'enreda') break; } return evs; };
  const hastaLanzar = (r, j) => { let e = null; for (let i = 0; i < 20 && e !== 'lanza'; i++) e = tickRosa(r, 0.05, j, quieto); return e; };
  it('antes de lanzar, abre la boca y saca la lengua medio segundo (te avisa)', () => {
    const r = nuevaRosa(350, 4), yo = { x: 350, z: 12, oculto: false };
    expect(tickRosa(r, 0.05, yo, quieto)).toBe('carga');
    for (let i = 0; i < 8; i++) expect(tickRosa(r, 0.05, yo, quieto)).toBe(null);
    expect(r.punta).toBe(null);   // (todavía no la lanza)
    expect(hastaLanzar(r, yo)).toBe('lanza');
  });
  it('si te quedas quieto, la lengua lanzada te atrapa (sin que Rosa camine)', () => {
    const r = nuevaRosa(350, 4), yo = { x: 350, z: 12, oculto: false };   // a 8 metros
    expect(hastaLanzar(r, yo)).toBe('lanza');
    let t = 0, e = null; while (!e && t < 5) { e = tickRosa(r, 0.05, yo, quieto); t += 0.05; }
    expect(e).toBe('enreda');
    expect(t).toBeGreaterThan(0.6);   // (despacio: te da tiempo de reaccionar)
    expect(Math.hypot(r.x - 350, r.z - 4)).toBeLessThan(0.01);
  });
  it('si te mueves a un lado, la ESQUIVAS: pasa de largo, vuelve y ella descansa', () => {
    const r = nuevaRosa(350, 4), yo = { x: 350, z: 12, oculto: false };
    expect(hastaLanzar(r, yo)).toBe('lanza');
    yo.x += 3;                                                          // ¡un paso al costado!
    const evs = correr(r, yo, 4.5);
    expect(evs[0]).toBe('falla');
    expect(evs).not.toContain('enreda');
    expect(r.punta).toBe(null); expect(r.lengua).toBe(0);                // la lengua ya volvió
    expect(r.descanso).toBeGreaterThan(0);
  });
  it('si te escondes detrás de un edificio, la lengua choca con la pared', () => {
    const e = EDIFICIOS.find(q => !q.central), r = nuevaRosa(e.x0 - 3, (e.z0 + e.z1) / 2);
    r.modo = 'lanzar'; r.punta = { x: r.x, z: r.z }; r.dir = { x: 1, z: 0 };   // (la lanzó derecho a la pared del costado)
    let ev = null; for (let i = 0; i < 200 && !ev; i++) ev = tickRosa(r, 0.016, { x: e.x0 + 3, z: r.z, oculto: false }, quieto);
    expect(ev).toBe('falla');
    expect(r.punta.x).toBeLessThan(e.x0 + 0.3);
  });
  it('la lengua vuela más lenta de lo que corres', () => expect(ROSA.lenguaVel).toBeLessThan(12));
  it('si estás lejos (más de 16 m), no lanza: se arrastra hacia ti', () => {
    const r = nuevaRosa(350, -5), yo = { x: 350, z: 12, oculto: false };   // a 17 metros (te ve, pero no te alcanza con la lengua)
    expect(tickRosa(r, 0.05, yo, quieto)).toBe(null);
    expect(r.modo).toBe('perseguir');
  });
  it('si te metes en tu caja antes de que llegue la lengua, te pasa por encima, vuelve y ella descansa', () => {
    const r = nuevaRosa(350, 4), yo = { x: 350, z: 12, oculto: false };
    hastaLanzar(r, yo); tickRosa(r, 0.05, yo, quieto);              // la lengua ya viene…
    const evs = correr(r, { ...yo, oculto: true }, 4.5);            // …¡y te metiste en la caja!
    expect(evs).toContain('falla');
    expect(evs).not.toContain('enreda');
    expect(r.lengua).toBe(0);
    expect(r.descanso).toBeGreaterThan(0);
  });
  it('descansando no lanza; después de descansar, sí', () => {
    const r = nuevaRosa(350, 4), yo = { x: 350, z: 12, oculto: false };
    r.descanso = ROSA.descansa;
    expect(correr(r, yo, 0.5)).not.toContain('lanza');
    r.x = 350; r.z = 4; r.descanso = 0; r.modo = 'buscar';
    expect(hastaLanzar(r, yo)).toBe('lanza');
  });
});

import { FORCEJEO, nuevoForcejeo, apretarL, tickForcejeo, soltarDeRosa, contraer, CONTRAE } from '../src/debug.js';
describe('💪 forcejear con Rosa: apretar L 10 veces (idea de Mathias)', () => {
  it('con 10 apretadas te sueltas', () => {
    const f = nuevoForcejeo(); let ev = null;
    for (let i = 0; i < 10; i++) { tickForcejeo(f, 0.2); ev = apretarL(f); }
    expect(ev).toBe('suelta');
  });
  it('con 9 no alcanza: se acaba el tiempo y te come', () => {
    const f = nuevoForcejeo();
    for (let i = 0; i < 9; i++) apretarL(f);
    let ev = null, t = 0; while (!ev && t < 5) { ev = tickForcejeo(f, 0.05); t += 0.05; }
    expect(ev).toBe('come'); expect(t).toBeCloseTo(FORCEJEO.tiempo, 0);
  });
  it('si no aprietas a tiempo, la lengua se contrae y te jala frente a su boca (en menos de 1 segundo)', () => {
    const r = nuevaRosa(350, 4), yo = { x: 350, z: 20 };   // a 16 metros
    let t = 0, llego = false, antes = 16, paso1 = null, pasoN = 0;
    while (!llego && t < 3) { t += 0.02; llego = contraer(yo, r, t, 0.02); const d = Math.hypot(yo.x - r.x, yo.z - r.z); if (paso1 === null) paso1 = antes - d; else if (!llego) pasoN = antes - d; antes = d; }
    expect(llego).toBe(true); expect(t).toBeLessThan(1);
    expect(antes).toBeCloseTo(CONTRAE.frente, 1);          // no te mete adentro de ella
    expect(pasoN).toBeGreaterThan(paso1);                  // cada vez más rápido
  });
  it('si te sueltas, Rosa recoge la lengua y descansa (para que escapes)', () => {
    const r = nuevaRosa(350, 4); r.modo = 'lanzar'; r.lengua = 5; r.punta = { x: 350, z: 9 };
    soltarDeRosa(r);
    for (let i = 0; i < 40; i++) tickRosa(r, 0.05, { x: 350, z: 9, oculto: false }, () => 0.5);
    expect(r.lengua).toBe(0); expect(r.descanso).toBeGreaterThan(1);
  });
  it('si te sueltas pegado a ella, se va lejos y no te atrapa otra vez (bug encontrado por Mathias)', () => {
    for (const [x, z] of [[350, 10], [299, -25], [390, 5]]) {   // tú te quedas quieto, a 1 metro
      const r = nuevaRosa(x, z), j = { x: x + 1, z, oculto: false }, evs = []; r.modo = 'lanzar'; r.lengua = 1; r.punta = { x: x + 1, z }; soltarDeRosa(r);
      for (let i = 0; i < 9 * 60; i++) { const e = tickRosa(r, 1 / 60, j); if (e) evs.push(e); }
      expect(evs).toEqual([]); expect(Math.hypot(r.x - j.x, r.z - j.z)).toBeGreaterThan(15);
    }
  });
});
