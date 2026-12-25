import { describe, it, expect } from 'vitest';
import { HILOS, hiloRoto, rotura, TIRONES } from '../src/verde.js';
import { VERDE, nuevoVerde, tickVerde, verdeTeVe, edificioEn } from '../src/debug.js';
const rotos = abre => Array.from({ length: HILOS }, (_, i) => i).filter(i => hiloRoto(i, abre));
describe('🟢 Verde: los hilos de la boca (idea de Mathias)', () => {
  it('con la boca cerrada, todos los hilos están enteros', () => expect(rotos(0)).toEqual([]));
  it('con la boca abierta del todo, no queda ninguno', () => expect(rotos(1)).toHaveLength(HILOS));
  it('el primero en romperse es el del medio', () => { let a = 0; while (!rotos(a).length) a += 0.01; expect(rotos(a)).toEqual([(HILOS - 1) / 2]); });
});

// Corre el cerebro unos segundos y junta lo que pasó. j puede ser una función del tiempo
const correr = (v, seg, j, azar) => { const evs = []; for (let i = 0; i < seg * 60; i++) { const e = tickVerde(v, 1 / 60, typeof j === 'function' ? j(i / 60) : j, azar); if (e) evs.push(e); if (e === 'come') break; } return evs; };
const LEJOS = { x: 280, z: -100, oculto: true };   // lejos y en tu caja: no te ve
describe('😱 El desgarrón (idea de Mathias: que se rompa, no que se abra)', () => {
  it('empieza cerrada y termina rota del todo', () => { expect(rotura(0)).toBe(0); expect(rotura(1)).toBe(1); });
  it('nunca retrocede, y va a tirones: entre tirón y tirón se queda aguantando', () => {
    let quieto = 0, antes = 0; for (let f = 0; f <= 1; f += 0.01) { const r = rotura(f); expect(r).toBeGreaterThanOrEqual(antes); if (f > 0 && r === antes) quieto++; antes = r; }
    expect(quieto).toBeGreaterThan(40); expect(TIRONES).toBe(5);
  });
});
describe('🟢 El cerebro de Verde (diseño de Mathias)', () => {
  it('a menos de 2 metros te come', () => { const v = nuevoVerde(); expect(tickVerde(v, 1 / 60, { x: v.x, z: v.z + 1.9 })).toBe('come'); });
  it('a 2 metros o más NO te come: escupe', () => { const v = nuevoVerde(); expect(tickVerde(v, 1 / 60, { x: v.x, z: v.z + 2.2 })).not.toBe('come'); });
  it('en tu caja ni te come ni te ve', () => { const v = nuevoVerde(); expect(tickVerde(v, 1 / 60, { x: v.x, z: v.z + 1, oculto: true })).toBe(null); expect(verdeTeVe(v, { x: v.x, z: v.z + 5, oculto: true })).toBe(false); });
  it('pasea: en 2 minutos recorre la fábrica y nunca atraviesa un edificio', () => {
    const v = nuevoVerde(); let camino = 0, adentro = 0, quieto = 0;
    for (let i = 0; i < 7200; i++) { const x = v.x, z = v.z; tickVerde(v, 1 / 60, LEJOS); const d = Math.hypot(v.x - x, v.z - z); camino += d; if (d < 0.001) quieto++; if (edificioEn(v.x, v.z)) adentro++; }
    expect(camino).toBeGreaterThan(250); expect(quieto).toBeLessThan(720); expect(adentro).toBe(0);
  });
  it('si NO te ve, no escupe', () => { const v = nuevoVerde(); expect(correr(v, 60, { ...LEJOS, oculto: true })).toEqual([]); expect(v.manchas).toHaveLength(0); });
  it('te ve de frente, pero no por la espalda ni a través de un edificio', () => {
    const v = nuevoVerde(350, 10); v.rot = Math.PI / 2;   // mira hacia +x
    expect(verdeTeVe(v, { x: 360, z: 10 })).toBe(true); expect(verdeTeVe(v, { x: 340, z: 10 })).toBe(false); expect(verdeTeVe(v, { x: 380, z: 10 })).toBe(false);
    v.alerta = 5; expect(verdeTeVe(v, { x: 340, z: 10 })).toBe(true);
    const w = nuevoVerde(350, 10); w.alerta = 5; expect(verdeTeVe(w, { x: 338, z: -10 })).toBe(false);
  });
  it('escupe MIENTRAS camina, y la bola cae donde estabas', () => {
    const v = nuevoVerde(350, 10); v.rot = Math.PI / 2; v.espera = 0; v.objetivo = { x: 420, z: 10 };
    const x0 = v.x; let cargando = 0; const e = [];
    for (let i = 0; i < 150; i++) { const ev = tickVerde(v, 1 / 60, { x: i < 5 ? 364 : 364, z: i < 5 ? 10 : 17.5, aire: true }); if (v.modo === 'cargar') cargando = v.x - x0; if (ev) e.push(ev); }
    expect(e[0]).toBe('escupe'); expect(cargando).toBeGreaterThan(0.5); expect(v.manchas[0].z).toBeCloseTo(10);
  });
});
describe('🟣 Las manchas de plasma (idea de Mathias: son como minas)', () => {
  const conMancha = () => { const v = nuevoVerde(400, -100); v.espera = 9999; v.manchas.push({ x: 340, z: 14, pisada: false, vida: VERDE.espera }); return v; };
  it('si nadie la pisa, sigue ahí 4 minutos y medio después', () => { const v = conMancha(); correr(v, 270, LEJOS); expect(v.manchas).toHaveLength(1); });
  it('al pisarla, Verde se alerta UNA vez y la mancha dura 90 segundos más', () => {
    const v = conMancha(), e = correr(v, 5, { x: 340, z: 14, oculto: true }); expect(e.filter(x => x === 'alerta')).toHaveLength(1); const m = v.manchas[0]; expect(m.vida).toBeCloseTo(85, 0);
    correr(v, 80, LEJOS); expect(v.manchas).toContain(m); correr(v, 6, LEJOS); expect(v.manchas).not.toContain(m);
  });
  it('solo frena adentro de la mancha', () => { const v = conMancha(); tickVerde(v, 1 / 60, { x: 340, z: 16.9 }); expect(v.frenado).toBe(true); tickVerde(v, 1 / 60, { x: 340, z: 17.1 }); expect(v.frenado).toBe(false); });
  it('si la saltas, ni frena ni avisa', () => { const v = conMancha(); expect(tickVerde(v, 1 / 60, { x: 340, z: 14, aire: true })).toBe(null); expect(v.frenado).toBe(false); });
  it('alertado va hacia ti, aunque estés a su espalda', () => {
    const v = nuevoVerde(350, 10); v.rot = Math.PI / 2; v.alerta = 8; const j = { x: 325, z: 10, aire: true };
    correr(v, 3, j); expect(v.x).toBeLessThan(340);
  });
});
