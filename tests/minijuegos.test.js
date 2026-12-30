import { describe, it, expect } from 'vitest';
import { NIVEL_YELLOW, nuevoMinijuego, tickMinijuego, tomadas, alturaSalto, ANCHO } from '../src/minijuegos.js';

const nada = { izq: false, der: false, saltar: false };
const correr = (m, teclas, seg) => { const evs = []; for (let i = 0; i < seg * 60; i++) { const e = tickMinijuego(m, 1 / 60, teclas); if (e) evs.push(e); } return evs; };

describe('🟡 Minijuego 1: Yellow 8 bits (diseño de Mathias)', () => {
  it('hay 5 paquetes de comida', () => expect(NIVEL_YELLOW.comida.length).toBe(5));
  it('no hay caída: el piso de abajo es sólido', () => {
    const m = nuevoMinijuego();
    correr(m, nada, 3);
    expect(m.y).toBe(NIVEL_YELLOW.piso);
    expect(m.enPiso).toBe(true);
  });
  it('con D camina a la derecha y con A a la izquierda (sin salirse de la pantalla)', () => {
    const m = nuevoMinijuego(), x0 = m.x;
    correr(m, { ...nada, der: true }, 0.5); expect(m.x).toBeGreaterThan(x0);
    correr(m, { ...nada, der: true }, 5); expect(m.x).toBeLessThanOrEqual(ANCHO);
    correr(m, { ...nada, izq: true }, 8); expect(m.x).toBeGreaterThanOrEqual(0);
  });
  it('con Espacio salta, y solo desde el piso (no salta en el aire)', () => {
    const m = nuevoMinijuego();
    tickMinijuego(m, 1 / 60, { ...nada, saltar: true });
    expect(m.vy).toBeLessThan(0);
    const vy = m.vy;
    tickMinijuego(m, 1 / 60, { ...nada, saltar: true });
    expect(m.vy).toBeGreaterThan(vy);   // (la gravedad lo frena: no volvió a saltar)
  });
  it('todas las plataformas se pueden alcanzar de un salto (desde el piso u otra plataforma)', () => {
    const N = NIVEL_YELLOW, alturas = [N.piso, ...N.plataformas.map(p => p.y)];
    for (const p of N.plataformas) {
      const debajo = alturas.filter(y => y > p.y).map(y => y - p.y);
      expect(Math.min(...debajo), `plataforma a la altura ${p.y}`).toBeLessThan(alturaSalto() - 4);
    }
  });
  it('se para encima de una plataforma cuando cae sobre ella', () => {
    const m = nuevoMinijuego(); m.x = 150; m.y = 100; m.vy = 0; m.enPiso = false;   // encima de la plataforma larga (y = 115)
    correr(m, nada, 1);
    expect(m.y).toBe(115);
    expect(m.enPiso).toBe(true);
  });
  it('desde abajo atraviesa las plataformas (al saltar no se golpea la cabeza)', () => {
    const m = nuevoMinijuego(); m.x = 45;   // debajo de la plataforma bajita de la izquierda (y = 135)
    tickMinijuego(m, 1 / 60, { ...nada, saltar: true });
    correr(m, nada, 0.3);
    expect(m.y).toBeLessThan(135);   // pasó a través, hacia arriba
    correr(m, nada, 1);
    expect(m.y).toBe(135);           // …y al bajar quedó parado encima
  });
  it('al tocar un paquete lo agarra', () => {
    const m = nuevoMinijuego(); m.x = 45; m.y = 135; m.enPiso = true;
    expect(tickMinijuego(m, 1 / 60, nada)).toBe('comida');
    expect(tomadas(m)).toBe(1);
  });
  it('con los 5 paquetes se abre la puerta, y al entrar ganas', () => {
    const m = nuevoMinijuego();
    m.comida.forEach(c => { c.tomada = true; });
    expect(tickMinijuego(m, 1 / 60, nada)).toBe('puerta');
    expect(m.abierta).toBe(true);
    expect(correr(m, { ...nada, izq: true }, 3)).toContain('gano');
  });
  it('sin todos los paquetes la puerta está cerrada (no se puede ganar)', () => {
    const m = nuevoMinijuego();
    m.comida.slice(0, 4).forEach(c => { c.tomada = true; });
    expect(correr(m, { ...nada, izq: true }, 3)).not.toContain('gano');
  });
});

import { PAPELES, nuevoPapeles, tickPapeles, agarrarPapel, arrastrarPapel, soltarPapel, enCesto } from '../src/minijuegos.js';
describe('🗑️ Minijuego 2: Azul y los papeles (diseño de Mathias)', () => {
  const volar = (m, seg) => { const evs = []; for (let i = 0; i < seg * 60; i++) { const e = tickPapeles(m, 1 / 60); if (e) evs.push(e); } return evs; };
  const lanzar = (m, i, x, y, vx, vy) => { const p = m.papeles[i]; agarrarPapel(m, p.x, p.y); arrastrarPapel(m, x, y); soltarPapel(m, vx, vy); return volar(m, 4); };
  // Busca un tiro que entre (si no existe ninguno, ¡el minijuego sería imposible!)
  const buenTiro = () => { for (let vx = 100; vx <= 600; vx += 10) for (let vy = -500; vy <= 0; vy += 10) { const m = nuevoPapeles(); if (lanzar(m, 0, 140, 100, vx, vy).includes('cesto')) return { vx, vy }; } return null; };
  it('hay 6 papeles, todos al lado de Azul', () => {
    const m = nuevoPapeles();
    expect(m.papeles.length).toBe(6);
    for (const p of m.papeles) expect(p.x).toBeLessThan(PAPELES.limite);
  });
  it('se agarran con el cursor (si haces clic encima de uno)', () => {
    const m = nuevoPapeles(), p = m.papeles[2];
    expect(agarrarPapel(m, p.x + 3, p.y - 2)).toBe(2);
    expect(agarrarPapel(m, 300, 20)).toBe(-1);   // (ahí no hay nada)
  });
  it('arrastrando, no puedes pasar de la mitad de la pantalla (no se vale dejarlo caer en el cesto)', () => {
    const m = nuevoPapeles(); agarrarPapel(m, m.papeles[0].x, m.papeles[0].y);
    arrastrarPapel(m, 268, 90);
    expect(m.papeles[0].x).toBe(PAPELES.limite);
  });
  it('se puede encestar: hay tiros que entran al cesto', () => expect(buenTiro()).not.toBe(null));
  it('si fallas, el papel se queda en el piso donde cayó (y lo puedes volver a agarrar)', () => {
    const m = nuevoPapeles();
    lanzar(m, 0, 140, 100, 80, -100);   // (un tiro flojito: no llega)
    const p = m.papeles[0];
    expect(p.dentro).toBe(false);
    expect(p.quieto).toBe(true);
    expect(p.y).toBe(PAPELES.piso - PAPELES.radio);
    expect(agarrarPapel(m, p.x, p.y)).toBe(0);
  });
  it('un papel no atraviesa las paredes del cesto', () => {
    const m = nuevoPapeles(), p = m.papeles[0];
    m.papeles.forEach((q, i) => { if (i) q.dentro = true; });   // (solo queda uno)
    p.x = 200; p.y = 150; p.vx = 300; p.vy = 0; p.quieto = false;   // va derecho contra la pared de afuera
    volar(m, 2);
    expect(p.dentro).toBe(false);
    expect(p.x).toBeLessThan(250);
  });
  it('los papeles NUNCA se salen de la pantalla (aunque los tires fortísimo para cualquier lado)', () => {
    for (const [vx, vy] of [[-650, -650], [650, -650], [0, -650], [-650, 0], [650, 0], [300, -600]]) {
      const m = nuevoPapeles(), p = m.papeles[0];
      agarrarPapel(m, p.x, p.y); arrastrarPapel(m, 100, 60); soltarPapel(m, vx, vy);
      for (let i = 0; i < 300; i++) { tickPapeles(m, 1 / 60); expect(p.x).toBeGreaterThanOrEqual(PAPELES.radio); expect(p.x).toBeLessThanOrEqual(320 - PAPELES.radio); expect(p.y).toBeGreaterThanOrEqual(PAPELES.radio); expect(p.y).toBeLessThanOrEqual(PAPELES.piso); }
    }
  });
  it('con los 6 en el cesto, ganas', () => {
    const t = buenTiro(), m = nuevoPapeles(), evs = [];
    for (let i = 0; i < 6; i++) evs.push(...lanzar(m, i, 140, 100, t.vx, t.vy));
    expect(enCesto(m)).toBe(6);
    expect(evs).toContain('gano');
  });
});

import { LENGUA, NIVELES_ROSA, nuevoLengua, apuntarLengua, lanzarLengua, puntaLengua, tickLengua } from '../src/minijuegos.js';
describe('🐛 Minijuego 3: Rosa se come los bugs', () => {
  const dado = (s = 7) => () => ((s = (s * 16807) % 2147483647) / 2147483647), dt = 1 / 60;
  // Un juego con UN solo bicho quieto donde yo diga
  const con = (x, y, virus = false) => { const m = nuevoLengua(dado()); m.letrero = 0; m.bichos = [{ virus, x, y, base: y, vx: 0, fase: 0, pegado: false }]; return m; };
  const correr = (m, seg) => { const evs = []; for (let i = 0; i < seg * 60; i++) { const e = tickLengua(m, dt, {}, dado()); if (e) evs.push(e); } return evs; };
  it('son 3 niveles: fácil, difícil y pixel perfect (ahí hay más virus que bugs)', () => {
    expect(NIVELES_ROSA.map(n => n.id)).toEqual(['facil', 'dificil', 'pixel']); expect(NIVELES_ROSA.map(n => n.virus > n.bugs)).toEqual([false, false, true]);
    const m = nuevoLengua(dado()); expect(m.nivel).toBe(0); expect(m.bichos.filter(b => !b.virus).length).toBe(NIVELES_ROSA[0].bugs); expect(m.bichos.filter(b => b.virus).length).toBe(NIVELES_ROSA[0].virus);
  });
  it('mientras sale el letrero del nivel no se puede lanzar', () => { const m = nuevoLengua(dado()); expect(lanzarLengua(m)).toBe(false); correr(m, LENGUA.letrero + 0.1); expect(lanzarLengua(m)).toBe(true); });
  it('al llegar a la meta pasas de nivel (empiezas de 0), y solo ganas en el último', () => {
    for (const [nivel, ev, sigue] of [[0, 'nivel', 1], [1, 'nivel', 2], [2, 'gano', 2]]) { const m = con(160, 60); m.nivel = nivel; m.comidos = NIVELES_ROSA[nivel].meta - 1; m.ang = -Math.PI / 2; lanzarLengua(m); expect(correr(m, 1)).toContain(ev); expect(m.nivel).toBe(sigue); expect(m.gano).toBe(nivel === 2); if (nivel < 2) expect(m.comidos).toBe(0); }
  });
  it('apuntas a un bug, lanzas la lengua y te lo comes', () => { const m = con(220, 70); apuntarLengua(m, 220, 70); expect(lanzarLengua(m)).toBe(true); expect(correr(m, 1.5)).toEqual(['pega', 'comida']); expect(m.comidos).toBe(1); });
  it('si apuntas mal, la lengua vuelve vacía', () => { const m = con(220, 70); apuntarLengua(m, 60, 70); lanzarLengua(m); expect(correr(m, 1.5)).toEqual([]); expect(m.lengua).toBe(null); expect(m.comidos).toBe(0); });
  it('no puedes lanzar otra lengua si ya está afuera', () => { const m = con(220, 70); lanzarLengua(m); expect(lanzarLengua(m)).toBe(false); });
  it('🦠 comerse un virus te hace escupir 2 bugs (nunca menos de 0) y te marea', () => {
    for (const [tenia, quedan] of [[5, 3], [1, 0]]) { const m = con(220, 70, true); m.comidos = tenia; apuntarLengua(m, 220, 70); lanzarLengua(m); while (tickLengua(m, dt, {}, dado()) !== 'virus'); expect(m.comidos).toBe(quedan); expect(lanzarLengua(m)).toBe(false); correr(m, 1); expect(lanzarLengua(m)).toBe(true); }
  });
  it('🟥 regla de Mathias: con 5 bugs, si te comes un virus te quedan 3', () => {
    const rosa = con(160, 60, true); rosa.comidos = 5;
    lanzarLengua(rosa); correr(rosa, 1);
    expect(rosa.comidos).toBe(3);
  });
  it('se pega al PRIMER bicho del camino (un virus adelante tapa al bug de atrás)', () => {
    const m = con(160, 90, true); m.bichos.push({ virus: false, x: 160, y: 40, base: 40, vx: 0, fase: 0, pegado: false }); m.t = 0; apuntarLengua(m, 160, 40); lanzarLengua(m); expect(correr(m, 1.5)).toContain('virus');
  });
  it('la lengua nunca va hacia el piso, y con lag no atraviesa a los bichos', () => {
    const m = con(160, 60); apuntarLengua(m, 160, 179); expect(Math.sin(m.ang)).toBeLessThan(0); m.ang = -Math.PI / 2; lanzarLengua(m);
    let ev = null; for (let i = 0; i < 60 && ev !== 'comida'; i++) ev = tickLengua(m, 1 / 30, {}, dado()); expect(ev).toBe('comida'); expect(puntaLengua(m)).toEqual(LENGUA.boca);
  });
  it('con el teclado: A y D giran la puntería y Espacio lanza', () => { const m = con(300, 10); const a = m.ang; tickLengua(m, 0.1, { izq: true }); expect(m.ang).toBeLessThan(a); expect(tickLengua(m, dt, { saltar: true })).toBe('lanza');
    let otra = 0; for (let i = 0; i < 240; i++) if (tickLengua(m, dt, { saltar: true }) === 'lanza') otra++;
    expect(otra).toBe(0); tickLengua(m, dt, {}); expect(tickLengua(m, dt, { saltar: true })).toBe('lanza');   // (hay que soltar y volver a apretar)
  });
  it('no se come a los bichos que todavía no se ven', () => { const m = con(-6, 100); apuntarLengua(m, -6, 100); m.lengua = { dx: Math.cos(m.ang), dy: Math.sin(m.ang), largo: 160, vuelve: false, bicho: -1 }; expect(correr(m, 1)).toEqual([]); });
  it('se puede ganar: un robot que apunta bien pasa los 3 niveles en menos de 2 minutos', () => {
    for (const s of [3, 8, 21, 55]) {
      const azar = dado(s), m = nuevoLengua(azar); let ev = null;
      for (let i = 0; i < 120 * 60 && ev !== 'gano'; i++) {
        const b = m.bichos.filter(q => !q.virus && q.x > 40 && q.x < 280).sort((a, c) => Math.abs(a.x - 160) - Math.abs(c.x - 160))[0];
        if (b && !m.lengua) { const d = Math.hypot(b.x - 160, b.y - LENGUA.boca.y) / LENGUA.sale; apuntarLengua(m, b.x + b.vx * (1 + m.comidos * LENGUA.acelera) * d, b.y); lanzarLengua(m); }
        ev = tickLengua(m, dt, {}, azar);
      }
      expect(ev, `semilla ${s}`).toBe('gano'); expect(m.bichos.length).toBe(0);
    }
  });
});
