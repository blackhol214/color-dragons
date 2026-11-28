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
