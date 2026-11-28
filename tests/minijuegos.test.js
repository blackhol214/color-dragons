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
