// 🔊 La música y el sonido ambiente de Color Dragons, hechos con la Web Audio API (sin archivos: todo se "toca" con osciladores y ruido).
// Cada zona tiene su propio "paisaje sonoro" para que sepas dónde estás con los oídos. Todo suave: volumen bajo, sin tambores, nada chillón.
// Arriba están las partes puras (las prueban los tests). Abajo, crearAmbiente(), que hace sonar todo en el navegador.

// ---------- Los paisajes: uno por zona ----------
// raiz: la nota base en Hz · acorde: las notas del colchón (pad), en semitonos desde la raíz · escala: las notas sueltas que van saliendo
// cada: [mínimo, máximo] de segundos entre nota y nota · onda: el "timbre" de las notas · brillo: hasta qué frecuencia deja pasar el filtro
// ruido: el viento o el aire de los ductos ({ tipo de filtro, frecuencia, volumen }) · dron: una nota grave que no para
// sonidos: los ruiditos de la zona (gotas, grillos, pitidos…) y cada cuántos segundos sale cada uno. Son lo que más se oye: la música viene apagada
export const PAISAJES = {
  // 🏠 Lobby: tranquilo y alegre (Do mayor, pentatónica: no hay notas que choquen)
  lobby: { raiz: 130.81, acorde: [0, 7, 16], escala: [12, 14, 16, 19, 21, 24, 26, 28], cada: [2.8, 5], onda: 'sine', brillo: 1400, pad: 0.5, dron: 0, ruido: { tipo: 'lowpass', frec: 380, vol: 0.14 }, sonidos: [{ tipo: 'pajaro', cada: [6, 12] }, { tipo: 'tintineo', cada: [14, 26] }] },
  // 🛟 Spawn y Hoyo del Pánico: refugio, cálido y lento (Fa mayor)
  refugio: { raiz: 87.31, acorde: [0, 7, 12, 16], escala: [12, 16, 19, 24, 28], cada: [5, 8], onda: 'sine', brillo: 900, pad: 0.6, dron: 0.25, ruido: { tipo: 'lowpass', frec: 220, vol: 0.16 }, sonidos: [{ tipo: 'crujido', cada: [10, 18] }, { tipo: 'tic', cada: [16, 28] }] },
  // 🧪 Laboratorio (piso principal, en las noches): misterioso pero calmado (La menor), con un zumbido muy bajito de máquinas
  laboratorio: { raiz: 110, acorde: [0, 7, 15], escala: [12, 15, 17, 19, 22, 24], cada: [5, 9], onda: 'triangle', brillo: 800, pad: 0.45, dron: 0.35, ruido: { tipo: 'lowpass', frec: 260, vol: 0.18 }, sonidos: [{ tipo: 'pitido', cada: [7, 13] }, { tipo: 'burbuja', cada: [9, 16] }] },
  // 🔦 Apagón (noche 5): casi todo es un dron grave y oscuro, muy pocas notas
  apagon: { raiz: 98, acorde: [0, 7], escala: [12, 15, 19], cada: [9, 14], onda: 'sine', brillo: 500, pad: 0.35, dron: 0.45, ruido: { tipo: 'lowpass', frec: 180, vol: 0.2 }, sonidos: [{ tipo: 'chispa', cada: [8, 15] }, { tipo: 'crujido', cada: [12, 22] }] },
  // 🕳️ Subsuelos y túneles: grave y con eco, como una cueva (Re menor)
  subsuelo: { raiz: 73.42, acorde: [0, 7, 10], escala: [12, 15, 17, 19, 22], cada: [7, 12], onda: 'sine', brillo: 600, pad: 0.4, dron: 0.45, ruido: { tipo: 'lowpass', frec: 140, vol: 0.28 }, sonidos: [{ tipo: 'gota', cada: [2.5, 6] }, { tipo: 'rafaga', cada: [18, 30] }] },
  // 🎈 Fiesta (noche final): una cajita de música suave (Si bemol mayor)
  fiesta: { raiz: 116.54, acorde: [0, 4, 7, 11], escala: [12, 14, 16, 19, 21, 24, 26, 28, 31], cada: [1.6, 3], onda: 'sine', brillo: 1700, pad: 0.45, dron: 0, ruido: { tipo: 'bandpass', frec: 520, vol: 0.18 }, sonidos: [{ tipo: 'tintineo', cada: [6, 11] }, { tipo: 'burbuja', cada: [12, 20] }] },
  // 🌀 Ventilaciones: el aire que corre por los ductos y un dron metálico, casi sin notas
  ventilacion: { raiz: 82.41, acorde: [0, 7], escala: [19, 24, 26], cada: [8, 13], onda: 'triangle', brillo: 700, pad: 0.25, dron: 0.3, ruido: { tipo: 'bandpass', frec: 420, vol: 0.45 }, sonidos: [{ tipo: 'tic', cada: [4, 9] }, { tipo: 'rafaga', cada: [9, 16] }] },
  // 🌙 Afuera: noche abierta, viento suave y quintas (Sol mayor)
  afuera: { raiz: 98, acorde: [0, 7, 14, 19], escala: [12, 14, 19, 21, 24, 26], cada: [3.5, 6], onda: 'sine', brillo: 1200, pad: 0.5, dron: 0, ruido: { tipo: 'lowpass', frec: 500, vol: 0.3 }, sonidos: [{ tipo: 'grillo', cada: [2, 5] }, { tipo: 'rafaga', cada: [12, 22] }] },
};
export const ZONAS = Object.keys(PAISAJES);
export const TIPOS_SONIDO = ['gota', 'grillo', 'pajaro', 'pitido', 'burbuja', 'crujido', 'chispa', 'tic', 'rafaga', 'tintineo'];
// Cuánto esperar hasta que vuelva a sonar un ruidito (un número al azar entre su mínimo y su máximo)
export const esperaSonido = (s, azar = Math.random) => s.cada[0] + azar() * (s.cada[1] - s.cada[0]);
export const CRUCE_SEGUNDOS = 2.5;   // lo que dura el cruce (crossfade) de una zona a otra
export const VOLUMEN_MAXIMO = 0.3;   // aunque pongas todo al 100 %, el juego nunca suena fuerte

const REFUGIOS = ['spawn', 'escaleras', 'panico', 'secreto'];
// ¿Qué zona suena? Mira dónde estás. Si no estás en ninguna sala (en una escalera, entre dos salas…), sigue la que sonaba antes
export function zonaSonora({ jugando = true, enLobby = false, sala = null, apagon = false, fiesta = false, intro = false, anterior = null } = {}) {
  if (!jugando) return null;           // en la pantalla de inicio no suena nada
  if (enLobby) return 'lobby';
  if (intro) return apagon ? 'apagon' : 'laboratorio';   // la cámara está recorriendo el laboratorio
  if (!sala) return anterior;
  if (fiesta || sala.zona === 'fiesta') {
    if (sala.cielo) return 'afuera';
    if (sala.id.startsWith('fVent')) return 'ventilacion';
    return 'fiesta';
  }
  if (sala.zona === 'lobby') return 'lobby';
  if (REFUGIOS.includes(sala.id)) return 'refugio';
  if (sala.y < -1) return 'subsuelo';
  return apagon ? 'apagon' : 'laboratorio';
}

// Una nota a "semitonos" de la raíz (12 semitonos = una octava = el doble de frecuencia)
export const nota = (raiz, semitonos) => raiz * 2 ** (semitonos / 12);

// La próxima nota suelta del paisaje: cuál suena y cuánto esperar hasta la siguiente
export function proximaNota(p, azar = Math.random) {
  const semi = p.escala[Math.floor(azar() * p.escala.length) % p.escala.length];
  const [min, max] = p.cada;
  return { frec: nota(p.raiz, semi), espera: min + azar() * (max - min) };
}

// ---------- 🐾 Los pasos de cada dragón (cada uno suena distinto, y se oyen más fuerte mientras más cerca están) ----------
// grave: la nota del golpe (Hz) · cae: hasta dónde baja · dur: cuánto dura · fuerza: qué tan fuerte · ruido: el "roce" del pie (0 = nada)
// filtro: qué tan agudo es ese roce · extra: algo propio de cada uno
// cuerpo: el "golpe" que SÍ se oye en parlantes chicos (laptop, celular), porque los graves de verdad (< 100 Hz) ahí no suenan
export const PASOS = {
  red: { grave: 62, cae: 34, dur: 0.42, fuerza: 1, ruido: 0.9, filtro: 900, cuerpo: 140, extra: 'retumbo' },       // 🔴 pisadas FUERTES (retumba el piso)
  grey: { grave: 260, cae: 180, dur: 0.07, fuerza: 0.5, ruido: 0.6, filtro: 3200, cuerpo: 520, extra: 'uñas' },    // ⚫ pasos rápidos pero pequeños (tic-tic de uñas)
  yellow: { grave: 150, cae: 100, dur: 0.16, fuerza: 0.45, ruido: 0.3, filtro: 1100, cuerpo: 300, extra: 'amenaza' },   // 🟡 pasitos suaves… pero amenazantes
  white: { grave: 96, cae: 60, dur: 0.26, fuerza: 0.72, ruido: 0.6, filtro: 1000, cuerpo: 200, extra: 'gelatina' },   // ⚪ en medio de Red y Yellow (y blandito, como gelatina)
  // 🟠 Naranja (Debug Night): saltitos sobre su punta, con un "boing" de resorte. El grande: ¡tomp! Los minis: tic-tic-tic
  naranja: { grave: 120, cae: 62, dur: 0.18, fuerza: 0.85, ruido: 0.5, filtro: 1400, cuerpo: 240, extra: 'resorte' },
  naranjita: { grave: 300, cae: 210, dur: 0.06, fuerza: 0.4, ruido: 0.4, filtro: 3000, cuerpo: 640, extra: 'resorte' },
  // 🟣 Morado, BIG BOOT: LA PISADA MÁS FUERTE de todas, y se oye desde muy lejos (es el aviso de que viene, idea de Mathias)
  morado: { grave: 46, cae: 22, dur: 0.75, fuerza: 1.5, ruido: 1.2, filtro: 700, cuerpo: 140, extra: 'retumbo', alcance: 75 },
  // 🟤 Café: pisotones furiosos antes de excavar, y golpes que retumban bajo la tierra (es lo único que oyes de él)
  cafe: { grave: 70, cae: 30, dur: 0.4, fuerza: 1.3, ruido: 1.1, filtro: 600, cuerpo: 165, extra: 'retumbo', alcance: 50 },
  // 👟 TÚ: como en Rectángulo Verde (un "chss" cortito), pero en piso duro: un "toc" seco del taco contra las baldosas
  jugador: { grave: 190, cae: 120, dur: 0.06, fuerza: 0.32, ruido: 0.7, filtro: 4200, cuerpo: 460, extra: 'taco' },
};
// 🚪 Qué tan fuerte oyes una puerta automática: pegado, fuerte; a 25 m o más, nada; en otro piso, mucho menos
export const ALCANCE_PUERTA = 25;
export function volumenPuerta(dist, otroPiso = false) {
  if (!(dist >= 0) || dist >= ALCANCE_PUERTA) return 0;
  return (1 - dist / ALCANCE_PUERTA) ** 1.5 * (otroPiso ? 0.3 : 1);
}
// Cada cuánto suena un paso tuyo (segundos): corriendo (12 m/s) cada 0,32 s; más lento, más espaciados (igual que en Rectángulo Verde)
export const intervaloPasos = rapidez => 0.32 * (12 / Math.max(1, rapidez));
export const ALCANCE_PASOS = 32;   // más lejos que esto (en metros), no se oyen
// Qué tan fuerte se oye un paso a esa distancia (0 = nada, 1 = pegado a ti). Baja suave, y en otro piso se oye mucho menos
export function volumenPaso(id, dist, otroPiso = false) {
  const p = PASOS[id];
  const alcance = (p && p.alcance) || ALCANCE_PASOS;
  if (!p || !(dist >= 0) || dist >= alcance) return 0;
  const cerca = 1 - dist / alcance;
  return p.fuerza * cerca ** 1.5 * (otroPiso ? 0.35 : 1);
}
// ¿Dio un paso? Las piernas avanzan con "fase": cada media vuelta (π) es un paso nuevo
export const pasoNumero = fase => Math.floor(fase / Math.PI);
// Izquierda (-1) o derecha (+1): según dónde está el dragón comparado con hacia dónde mira la cámara
export function ladoDe(dx, dz, camYaw) {
  const d = Math.hypot(dx, dz);
  if (d < 0.01) return 0;
  // la derecha de la cámara: la cámara mira hacia (−sin yaw, −cos yaw); su derecha es (cos yaw, −sin yaw)
  return Math.max(-1, Math.min(1, (dx * Math.cos(camYaw) - dz * Math.sin(camYaw)) / d));
}

// ---------- 🎬 La música de cada escena (suena aunque la música del juego esté apagada: es parte de la película) ----------
// raiz: la nota base (Hz) · acorde: el colchón de fondo (semitonos) · melodia: las notas que se repiten en orden
// paso: segundos entre nota y nota · onda: el timbre · dura: cuánto se oye cada nota · brillo: filtro del colchón
export const ESCENAS = {
  splash: { raiz: 55, acorde: [0, 1, 6], melodia: [12, 13, 12, 18], paso: 0.55, onda: 'sawtooth', dura: 1.4, brillo: 500 },   // 🔴 el susto: grave y chocante
  intro: { raiz: 220, acorde: [-12, -5, 3], melodia: [0, 3, 7, 12, 15, 12, 7, 3], paso: 0.34, onda: 'sine', dura: 1.1, brillo: 900 },   // 🎩 cajita de música misteriosa (menor)
  introApagon: { raiz: 196, acorde: [-12, -11, 7], melodia: [0, 1, 7, 8, 12, 8, 7, 1], paso: 0.46, onda: 'sine', dura: 1.4, brillo: 600 },   // 🔦 más oscura (frigia)
  fiestaIntro: { raiz: 262, acorde: [-12, -8, -5], melodia: [0, 4, 7, 12, 11, 7, 4, 6], paso: 0.26, onda: 'triangle', dura: 0.8, brillo: 1300 },   // 🎈 fiesta… con una nota rara
  choque: { raiz: 82, acorde: [0, 1], melodia: [0, 0, 1, 0, 0, 1, 0, 6], paso: 0.17, onda: 'triangle', dura: 0.25, brillo: 400 },   // 💥 tensión (latido rápido)
  hat: { raiz: 175, acorde: [-12, -5, 3, 7], melodia: [0, 7, 12, 15, 14, 12, 7, 3], paso: 0.5, onda: 'sine', dura: 1.6, brillo: 1000 },   // 🎩 Hat habla: lento y emotivo
  fin: { raiz: 262, acorde: [-12, -8, -5, 0], melodia: [0, 4, 7, 12, 16, 19, 24, 19], paso: 0.22, onda: 'triangle', dura: 0.9, brillo: 1500 },   // 🎉 ¡escapaste! (mayor, contenta)
};
// La nota número i de la melodía (da vueltas)
export const notaEscena = (e, i) => nota(e.raiz, e.melodia[((i % e.melodia.length) + e.melodia.length) % e.melodia.length]);

// ---------- Tus ajustes de volumen (se guardan en este navegador) ----------
export const CLAVE_AJUSTES = 'color-dragons:sonido-v2';   // (v2: ahora la música viene apagada y se oyen los sonidos de cada zona)
export const AJUSTES_INICIALES = { musica: 0, ambiente: 0.7, silencio: false };
const entre01 = (v, siNo) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : siNo);
export function leerAjustes(texto) {
  let d = null;
  try { d = JSON.parse(texto); } catch (e) {}
  if (!d || typeof d !== 'object') return { ...AJUSTES_INICIALES };
  return { musica: entre01(d.musica, AJUSTES_INICIALES.musica), ambiente: entre01(d.ambiente, AJUSTES_INICIALES.ambiente), silencio: d.silencio === true };
}
export const guardarAjustes = a => JSON.stringify(leerAjustes(JSON.stringify(a)));
// Del deslizador (0 a 1) al volumen real. Al cuadrado porque el oído siente el volumen así: la mitad del deslizador suena "a la mitad"
// efectos: los pasos de los dragones. Van aparte y más fuertes que el fondo (si no, ¡no se oían!), pero siguen al deslizador de Ambiente
export const VOLUMEN_EFECTOS = 0.85;
export const VOLUMEN_ESCENA = 0.45;   // 🎬 la música de las escenas (sigue al deslizador de Ambiente)
export function volumenes(a) {
  if (a.silencio) return { musica: 0, ambiente: 0, efectos: 0, escena: 0 };
  return { musica: a.musica ** 2 * VOLUMEN_MAXIMO, ambiente: a.ambiente ** 2 * VOLUMEN_MAXIMO, efectos: a.ambiente * VOLUMEN_EFECTOS, escena: a.ambiente * VOLUMEN_ESCENA };
}

// ---------- El motor (solo en el navegador) ----------
// Arranca con crearAmbiente() después del primer clic (los navegadores no dejan sonar nada antes).
// amb.zona('lobby') cruza a esa zona en CRUCE_SEGUNDOS · amb.volumen(ajustes) · amb.tick(dt) en cada cuadro · amb.agachar(true) baja todo un rato (en un susto)
export function crearAmbiente(Ctx = (globalThis.AudioContext || globalThis.webkitAudioContext)) {
  const ctx = new Ctx(), ahora = () => ctx.currentTime;
  const maestro = ctx.createGain(); maestro.gain.value = 1; maestro.connect(ctx.destination);
  const busMusica = ctx.createGain(), busAmbiente = ctx.createGain();
  busMusica.gain.value = 0; busAmbiente.gain.value = 0;
  busMusica.connect(maestro); busAmbiente.connect(maestro);
  // 🐾 los pasos de los dragones: con un "compresor" que sube lo bajito y frena los golpes muy fuertes (así se oyen sin reventar los oídos)
  const busEfectos = ctx.createGain(); busEfectos.gain.value = 0;
  const compresor = ctx.createDynamicsCompressor();
  compresor.threshold.value = -18; compresor.knee.value = 10; compresor.ratio.value = 3; compresor.attack.value = 0.003; compresor.release.value = 0.2;
  const empuje = ctx.createGain(); empuje.gain.value = 1.15;   // (después del compresor: lo sube parejo)
  busEfectos.connect(compresor).connect(empuje).connect(maestro);
  const busGrito = ctx.createGain(); busGrito.gain.value = 0; busGrito.connect(ctx.destination);
  const busEscena = ctx.createGain(); busEscena.gain.value = 0; busEscena.connect(ctx.destination);   // 🎬 la música de las escenas
  let escena = null, escenaId = null, volAmbiente = 0;   // 💀 el grito va aparte (durante el susto lo demás se baja)
  // Un eco suave para las notas sueltas (les da espacio, como una sala grande)
  const eco = ctx.createDelay(2); eco.delayTime.value = 0.42;
  const ecoVuelta = ctx.createGain(); ecoVuelta.gain.value = 0.35;
  const ecoFiltro = ctx.createBiquadFilter(); ecoFiltro.type = 'lowpass'; ecoFiltro.frequency.value = 1500;
  eco.connect(ecoFiltro).connect(ecoVuelta).connect(eco); ecoFiltro.connect(busMusica);
  // El ruido: 2 segundos de "sssh" que se repiten (de ahí salen el viento y el aire de los ductos)
  const ruidoBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), datos = ruidoBuf.getChannelData(0);
  let ultimo = 0;
  for (let i = 0; i < datos.length; i++) { ultimo = (ultimo + 0.02 * (Math.random() * 2 - 1)) / 1.02; datos[i] = ultimo * 3.5; }   // ruido "café": más grave y suave que el blanco
  const blancoBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), blanco = blancoBuf.getChannelData(0);
  for (let i = 0; i < blanco.length; i++) blanco[i] = Math.random() * 2 - 1;   // ruido blanco: para chispas y crujidos
  const capas = new Map();
  let actual = null;

  const rampa = (param, valor, seg) => { const t = ahora(); param.cancelScheduledValues(t); param.setValueAtTime(param.value, t); param.linearRampToValueAtTime(valor, t + seg); };
  // Una "respiración" lenta: sube y baja un parámetro un poquito, para que nada suene quieto
  function respirar(param, frec, cuanto, nodos) {
    const lfo = ctx.createOscillator(); lfo.frequency.value = frec;
    const g = ctx.createGain(); g.gain.value = cuanto;
    lfo.connect(g).connect(param); lfo.start(); nodos.push(lfo);
  }

  function crearCapa(id) {
    const p = PAISAJES[id], nodos = [];
    const salM = ctx.createGain(), salA = ctx.createGain();   // el volumen de esta capa (0 = callada, 1 = sonando)
    salM.gain.value = 0; salA.gain.value = 0; salM.connect(busMusica); salA.connect(busAmbiente);
    // El colchón (pad): las notas del acorde, cada una con dos osciladores un pelín desafinados (así "flota")
    const filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = p.brillo; filtro.Q.value = 0.4;
    const pad = ctx.createGain(); pad.gain.value = p.pad * 0.12; filtro.connect(pad).connect(salM);
    respirar(filtro.frequency, 0.05 + Math.random() * 0.03, p.brillo * 0.25, nodos);
    respirar(pad.gain, 0.07, p.pad * 0.03, nodos);
    for (const semi of p.acorde) for (const des of [-4, 4]) {
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = nota(p.raiz, semi); o.detune.value = des;
      o.connect(filtro); o.start(); nodos.push(o);
    }
    // El dron: una nota muy grave (una octava debajo de la raíz)
    if (p.dron) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = p.raiz / 2;
      const g = ctx.createGain(); g.gain.value = p.dron * 0.35; o.connect(g).connect(salA); o.start(); nodos.push(o);
      respirar(g.gain, 0.04, p.dron * 0.08, nodos);
    }
    // El ruido filtrado: viento, aire o el zumbido de las máquinas
    if (p.ruido) {
      const r = ctx.createBufferSource(); r.buffer = ruidoBuf; r.loop = true;
      const f = ctx.createBiquadFilter(); f.type = p.ruido.tipo; f.frequency.value = p.ruido.frec; f.Q.value = p.ruido.tipo === 'bandpass' ? 0.8 : 0.5;
      const g = ctx.createGain(); g.gain.value = p.ruido.vol * 0.6;
      r.connect(f).connect(g).connect(salA); r.start(); nodos.push(r);
      respirar(g.gain, 0.06 + Math.random() * 0.04, p.ruido.vol * 0.2, nodos);   // el viento va y viene
      respirar(f.frequency, 0.03, p.ruido.frec * 0.2, nodos);
    }
    const sonidos = (p.sonidos || []).map(x => ({ ...x, espera: 1.5 + esperaSonido(x) * 0.5 }));   // (el primero sale pronto, para que se note la zona)
    return { id, p, nodos, salM, salA, filtro, sonidos, espera: 1 + Math.random() * 2, apagarEn: null };
  }

  // Una nota suelta: entra suave y se apaga despacio (nada de golpes)
  function tocar(capa) {
    const { frec, espera } = proximaNota(capa.p);
    const t = ahora(), dur = 2.6;
    const o = ctx.createOscillator(); o.type = capa.p.onda; o.frequency.value = frec;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = capa.p.brillo * 1.4;
    o.connect(f).connect(g); g.connect(capa.salM); g.connect(eco);
    o.start(t); o.stop(t + dur + 0.1);
    capa.espera = espera;
  }

  // ---------- Los ruiditos de cada zona (todos cortos y bajitos) ----------
  const azar = (a, b) => a + Math.random() * (b - a);
  // Un "tono": un oscilador con su volumen que sube y se apaga (frecs: [inicio, final] para que la nota resbale)
  function tono(salida, t, { onda = 'sine', frecs, dur, vol, ataque = 0.01, eco: conEco = false }) {
    const o = ctx.createOscillator(); o.type = onda; o.frequency.setValueAtTime(frecs[0], t);
    if (frecs[1]) o.frequency.exponentialRampToValueAtTime(frecs[1], t + dur * 0.8);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(salida); if (conEco) g.connect(ecoAmb);
    o.start(t); o.stop(t + dur + 0.05);
  }
  // Un "soplo" de ruido filtrado (crujidos, chispas, ráfagas de viento)
  function soplo(salida, t, { buf = ruidoBuf, tipo = 'bandpass', frecs, q = 1, dur, vol, ataque = 0.01 }) {
    const r = ctx.createBufferSource(); r.buffer = buf; r.loop = true;
    const f = ctx.createBiquadFilter(); f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(frecs[0], t);
    if (frecs[1]) f.frequency.exponentialRampToValueAtTime(frecs[1], t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    r.connect(f).connect(g).connect(salida); r.start(t, Math.random()); r.stop(t + dur + 0.05);
  }
  const SONIDOS = {
    gota: (s, t) => tono(s, t, { frecs: [azar(1100, 1500), azar(450, 600)], dur: 0.25, vol: 0.05, ataque: 0.004, eco: true }),   // plip… (con eco de cueva)
    grillo: (s, t) => { const f = azar(2600, 3000); for (let i = 0; i < 3 + Math.floor(Math.random() * 3); i++) tono(s, t + i * 0.07, { frecs: [f], dur: 0.04, vol: 0.006, ataque: 0.005 }); },
    pajaro: (s, t) => { for (let i = 0; i < 2; i++) tono(s, t + i * 0.22, { frecs: [azar(1700, 2000), azar(2300, 2700)], dur: 0.14, vol: 0.012, ataque: 0.02 }); },
    pitido: (s, t) => { const f = azar(700, 950); for (let i = 0; i < 2; i++) tono(s, t + i * 0.2, { frecs: [f], dur: 0.1, vol: 0.014, ataque: 0.01 }); },   // una máquina del laboratorio
    burbuja: (s, t) => { for (let i = 0; i < 3 + Math.floor(Math.random() * 3); i++) tono(s, t + i * azar(0.1, 0.25), { frecs: [azar(180, 260), azar(500, 750)], dur: 0.09, vol: 0.03, ataque: 0.005 }); },
    crujido: (s, t) => soplo(s, t, { frecs: [azar(260, 340), azar(160, 200)], q: 9, dur: azar(0.5, 0.9), vol: 0.35, ataque: 0.15 }),   // la madera que cruje
    chispa: (s, t) => { for (let i = 0; i < 3 + Math.floor(Math.random() * 4); i++) soplo(s, t + i * azar(0.03, 0.09), { buf: blancoBuf, tipo: 'highpass', frecs: [2500], dur: 0.03, vol: 0.02, ataque: 0.002 }); },
    tic: (s, t) => tono(s, t, { onda: 'triangle', frecs: [azar(1300, 1700)], dur: 0.06, vol: 0.02, ataque: 0.002, eco: true }),   // el metal que se enfría
    rafaga: (s, t) => soplo(s, t, { tipo: 'lowpass', frecs: [azar(300, 400), azar(800, 1000)], q: 0.7, dur: azar(2.5, 3.5), vol: 0.25, ataque: 1.4 }),   // una ráfaga de viento que va y viene
    tintineo: (s, t) => { const f = azar(1500, 1900); tono(s, t, { frecs: [f], dur: 0.7, vol: 0.008 }); tono(s, t, { frecs: [f * 1.26], dur: 0.6, vol: 0.006 }); },
  };
  // El eco de los ruiditos (más corto que el de la música): las gotas y los tics suenan "en un lugar grande"
  const ecoAmb = ctx.createDelay(1); ecoAmb.delayTime.value = 0.28;
  const ecoAmbVuelta = ctx.createGain(); ecoAmbVuelta.gain.value = 0.3;
  ecoAmb.connect(ecoAmbVuelta).connect(ecoAmb); ecoAmbVuelta.connect(busAmbiente);

  function apagar(capa) { for (const n of capa.nodos) { try { n.stop(); } catch (e) {} n.disconnect(); } capa.salM.disconnect(); capa.salA.disconnect(); capas.delete(capa.id); }

  return {
    ctx,
    get actual() { return actual; },
    zona(id) {
      if (id === actual || (id && !PAISAJES[id])) return;
      for (const c of capas.values()) if (c.id !== id) { rampa(c.salM.gain, 0, CRUCE_SEGUNDOS); rampa(c.salA.gain, 0, CRUCE_SEGUNDOS); c.apagarEn = ahora() + CRUCE_SEGUNDOS + 0.2; }
      actual = id;
      if (!id) return;
      const c = capas.get(id) || crearCapa(id);   // si volviste rápido, la capa todavía estaba sonando bajito: se reusa
      capas.set(id, c); c.apagarEn = null;
      rampa(c.salM.gain, 1, CRUCE_SEGUNDOS); rampa(c.salA.gain, 1, CRUCE_SEGUNDOS);
    },
    // 🐾 Un paso de un dragón: vol de 0 a 1 (ver volumenPaso), lado de -1 (izquierda) a 1 (derecha)
    paso(id, vol, lado = 0) {
      const p = PASOS[id];
      if (!p || vol <= 0.002 || ctx.state !== 'running') return;
      const t = ahora() + 0.01, salida = ctx.createGain(); salida.gain.value = vol;
      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      if (pan) { pan.pan.value = lado * 0.8; salida.connect(pan).connect(busEfectos); } else salida.connect(busEfectos);
      tono(salida, t, { frecs: [p.grave, p.cae], dur: p.dur, vol: 1, ataque: 0.004 });   // el golpe grave (se siente con audífonos o parlantes grandes)
      tono(salida, t, { onda: 'triangle', frecs: [p.cuerpo, p.cuerpo * 0.6], dur: p.dur * 0.7, vol: 0.9, ataque: 0.003 });   // …y su "cuerpo", que se oye en cualquier parlante
      if (p.ruido) soplo(salida, t, { buf: blancoBuf, tipo: 'lowpass', frecs: [p.filtro, p.filtro * 0.5], q: 0.8, dur: p.dur * 0.6, vol: p.ruido * 1.3, ataque: 0.002 });   // el roce
      if (p.extra === 'retumbo') tono(salida, t + 0.02, { frecs: [31, 24], dur: 0.7, vol: 0.35, ataque: 0.03 });   // 🔴 el piso retumba
      if (p.extra === 'uñas') soplo(salida, t + 0.015, { buf: blancoBuf, tipo: 'highpass', frecs: [4200], dur: 0.02, vol: 0.18, ataque: 0.001 });   // ⚫ tic de uñas
      if (p.extra === 'amenaza') { tono(salida, t, { frecs: [58], dur: 0.5, vol: 0.12, ataque: 0.08 }); tono(salida, t, { frecs: [61.5], dur: 0.5, vol: 0.1, ataque: 0.08 }); }   // 🟡 dos notas graves que chocan: da miedito
      if (p.extra === 'taco') soplo(salida, t, { buf: blancoBuf, tipo: 'bandpass', frecs: [3000 + Math.random() * 1200], q: 1.2, dur: 0.05, vol: 0.5, ataque: 0.001 });   // 👟 el "chss" del zapato (cada paso un poquito distinto)
      if (p.extra === 'resorte') tono(salida, t + 0.03, { onda: 'triangle', frecs: [p.cuerpo * 0.8, p.cuerpo * 1.9], dur: 0.1, vol: 0.22, ataque: 0.01 });   // 🟠 "boing"
      if (p.extra === 'gelatina') tono(salida, t + 0.03, { onda: 'sine', frecs: [180, 120], dur: 0.12, vol: 0.12, ataque: 0.01 });   // ⚪ "blop" blandito
      setTimeout(() => { try { salida.disconnect(); if (pan) pan.disconnect(); } catch (e) {} }, 1500);
    },
    // 🚪 Puerta de metal: al abrir, un "shhhk" que sube (se desliza); al cerrar, "shhk" + un "clank" metálico
    puerta(abre, vol) {
      if (vol <= 0.01 || ctx.state !== 'running') return;
      const t = ahora() + 0.005, g = ctx.createGain(); g.gain.value = vol * 0.5; g.connect(busEfectos);
      soplo(g, t, { buf: blancoBuf, tipo: 'bandpass', frecs: abre ? [700, 2200] : [2000, 800], q: 2, dur: abre ? 0.35 : 0.22, vol: 0.5, ataque: 0.03 });
      if (!abre) { tono(g, t + 0.2, { onda: 'triangle', frecs: [180, 120], dur: 0.15, vol: 0.5, ataque: 0.002 }); tono(g, t + 0.2, { onda: 'square', frecs: [620], dur: 0.05, vol: 0.08, ataque: 0.001 }); }
      setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 1200);
    },
    // 🕹️ Sonidos cortitos: 'salto' (bup que sube), 'comida' (dos notitas), 'puerta' (acorde), 'gano' (fanfarria), 'portal' (el de 40)
    bip(tipo) {
      if (ctx.state !== 'running') return;
      const t = ahora() + 0.005, sq = (f, d, at = 0, v = 0.12) => tono(busEfectos, t + at, { onda: 'square', frecs: f, dur: d, vol: v, ataque: 0.003 });
      if (tipo === 'salto') sq([260, 520], 0.12);
      else if (tipo === 'comida') { sq([988], 0.07); sq([1319], 0.12, 0.07); }
      else if (tipo === 'virus') sq([420, 70], 0.4, 0, 0.16);   // 🦠 ¡guácala!
      else if (tipo === 'puerta') { sq([523], 0.15); sq([659], 0.15, 0.1); sq([784], 0.25, 0.2); }
      else if (tipo === 'gano') [523, 659, 784, 1047, 784, 1047].forEach((f, i) => sq([f], 0.14, i * 0.11, 0.14));
      else if (tipo === 'latigo') { soplo(busEfectos, t, { buf: blancoBuf, tipo: 'bandpass', frecs: [600, 3200], q: 2, dur: 0.25, vol: 0.4, ataque: 0.01 }); sq([300, 900], 0.15, 0, 0.08); }   // 🩷 ¡fwip! (Rosa lanza el brazo)
      else if (tipo === 'portal') { sq([1400, 90], 0.6, 0, 0.16); soplo(busEfectos, t, { buf: blancoBuf, tipo: 'bandpass', frecs: [3000, 200], q: 3, dur: 0.6, vol: 0.3, ataque: 0.01 }); }   // 🌀 ¡FWOOOM! (el portal de 04)
    },
    // 🚨 La alarma de Azul cuando te ve: RUIDOSÍSIMA (dos tonos que se alternan, como sirena) durante 1 segundo
    alarma(vol = 1) {
      if (vol <= 0.01 || ctx.state !== 'running') return;
      const t = ahora() + 0.01, g = ctx.createGain(); g.gain.value = vol * 0.45; g.connect(busEfectos);
      for (let i = 0; i < 8; i++) tono(g, t + i * 0.125, { onda: 'square', frecs: [i % 2 ? 660 : 990], dur: 0.12, vol: 0.5, ataque: 0.004 });
      tono(g, t, { onda: 'sawtooth', frecs: [400, 1400], dur: 1, vol: 0.25, ataque: 0.02 });
      setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 1600);
    },
    // ⛏️ Café excavando: una rascada en la tierra (dos zarpazos, piedritas y un retumbo). Se llama muchas veces seguidas
    excavar(vol = 1, lado = 0) {
      if (vol <= 0.01 || ctx.state !== 'running') return;
      const t = ahora() + 0.01, g = ctx.createGain(); g.gain.value = vol * 0.9;
      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (pan) { pan.pan.value = lado; g.connect(pan); pan.connect(busEfectos); } else g.connect(busEfectos);
      for (let i = 0; i < 2; i++) { const f = 500 + Math.random() * 500; soplo(g, t + i * 0.11, { buf: blancoBuf, tipo: 'bandpass', frecs: [f, f * 2.2], q: 1.1, dur: 0.1, vol: 0.55, ataque: 0.02 }); }
      for (let i = 0; i < 3; i++) soplo(g, t + Math.random() * 0.2, { buf: blancoBuf, tipo: 'highpass', frecs: [2600, 2600], q: 0.7, dur: 0.02, vol: 0.18, ataque: 0.002 });
      tono(g, t, { frecs: [75, 45], dur: 0.22, vol: 0.5, ataque: 0.02 });
      setTimeout(() => { try { g.disconnect(); if (pan) pan.disconnect(); } catch (e) {} }, 700);
    },
    // 🚨 La alarma de Café: 3 segundos de bocina que sube y baja (UUUU-iiii-UUUU), fuerte para que la oigan Morado y Azul
    alarmaCafe(vol = 1) {
      if (vol <= 0.01 || ctx.state !== 'running') return;
      const t = ahora() + 0.25, g = ctx.createGain(); g.gain.value = vol * 0.6; g.connect(busEfectos);   // (espera un poquito: que no la tape el ¡PUM! de cuando sale)
      for (let i = 0; i < 6; i++) {
        const f = i % 2 ? [1150, 480] : [480, 1150];
        tono(g, t + i * 0.5, { onda: 'sawtooth', frecs: f, dur: 0.52, vol: 0.5, ataque: 0.01 });
        tono(g, t + i * 0.5, { onda: 'square', frecs: f.map(x => x * 1.5), dur: 0.52, vol: 0.2, ataque: 0.01 });
      }
      setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 4000);
    },
    // 💥 Azul se estrella: un golpe grave, ruido de lata y unas campanitas (está mareado)
    choque(vol = 1) {
      if (vol <= 0.01 || ctx.state !== 'running') return;
      const t = ahora() + 0.01, g = ctx.createGain(); g.gain.value = vol * 0.6; g.connect(busEfectos);
      tono(g, t, { frecs: [120, 40], dur: 0.35, vol: 0.8, ataque: 0.002 });
      soplo(g, t, { buf: blancoBuf, tipo: 'bandpass', frecs: [1800, 600], q: 1.2, dur: 0.3, vol: 0.7, ataque: 0.002 });
      for (let i = 0; i < 3; i++) tono(g, t + 0.3 + i * 0.18, { onda: 'triangle', frecs: [1500 + i * 300], dur: 0.25, vol: 0.18, ataque: 0.003 });
      setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 1500);
    },
    // 🪟 Los popups de Cyan: una melodía de piano de juguete MUY fuerte (estilo "The Entertainer", de 1902: libre para usar)
    // que se repite hasta que cierras los popups. Igual respeta tu volumen de efectos (silencio = no suena)
    popups(si) {
      if (!si) { if (this._popups) { clearInterval(this._popups.id); const g = this._popups.g; setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 400); g.gain.value = 0; this._popups = null; } return; }
      if (this._popups || ctx.state !== 'running') return;
      const g = ctx.createGain(); g.gain.value = 0.32; g.connect(busEfectos);
      const N = 0.13, notas = [[587, 1], [622, 1], [659, 1], [1047, 2], [659, 1], [1047, 2], [659, 1], [1047, 5], [1047, 1], [1175, 1], [1245, 1], [1319, 1], [1047, 1], [1175, 1], [1319, 2], [988, 1], [1175, 2], [1047, 4], [0, 2]];
      const tocar = () => {
        let t = ahora() + 0.05;
        for (const [f, n] of notas) { if (f) { tono(g, t, { onda: 'square', frecs: [f], dur: n * N * 0.9, vol: 0.5, ataque: 0.004 }); tono(g, t, { onda: 'triangle', frecs: [f / 2], dur: n * N * 0.9, vol: 0.45, ataque: 0.004 }); } t += n * N; }
      };
      tocar();
      this._popups = { g, id: setInterval(tocar, notas.reduce((s, [, n]) => s + n, 0) * N * 1000) };
    },
    // ⚡ La máquina de las baterías se prende: un zumbido grave que arranca (sube un poquito) y unas chispitas
    zumbido(vol = 1) {
      if (vol <= 0.01 || ctx.state !== 'running') return;
      const t = ahora() + 0.01, g = ctx.createGain(); g.gain.value = vol * 0.6; g.connect(busEfectos);
      const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 500; fl.connect(g);
      tono(fl, t, { onda: 'sawtooth', frecs: [38, 60], dur: 2.2, vol: 0.35, ataque: 0.25 });   // "mmmMMMM" que arranca
      tono(fl, t, { onda: 'sawtooth', frecs: [76, 120], dur: 2.2, vol: 0.18, ataque: 0.3 });
      for (let i = 0; i < 6; i++) soplo(g, t + 0.15 + Math.random() * 1.4, { buf: blancoBuf, tipo: 'highpass', frecs: [3500], dur: 0.03, vol: 0.25, ataque: 0.001 });   // chispitas: "tzk"
      setTimeout(() => { try { g.disconnect(); fl.disconnect(); } catch (e) {} }, 3000);
    },
    // 🦘 Saltar: un "bup" que sube (como en Rectángulo Verde, pero más suave). Aterrizar: un "tunk" contra el piso duro (más fuerte si caes de alto)
    salto() {
      if (ctx.state !== 'running') return;
      const t = ahora() + 0.005;
      tono(busEfectos, t, { onda: 'triangle', frecs: [300, 680], dur: 0.14, vol: 0.18, ataque: 0.006 });
    },
    aterrizaje(fuerza = 0.5) {
      if (ctx.state !== 'running') return;
      const t = ahora() + 0.005, v = Math.min(1, Math.max(0.2, fuerza));
      tono(busEfectos, t, { frecs: [140, 70], dur: 0.12, vol: 0.22 * v, ataque: 0.003 });   // (parecido de fuerte al salto)
      tono(busEfectos, t, { onda: 'triangle', frecs: [380, 220], dur: 0.08, vol: 0.18 * v, ataque: 0.002 });
      soplo(busEfectos, t, { buf: blancoBuf, tipo: 'bandpass', frecs: [2600], q: 0.9, dur: 0.07, vol: 0.25 * v, ataque: 0.001 });
    },
    // 💀 El grito del susto: fuerte, pero ya no revienta los oídos, y respeta tu volumen (silencio = no suena)
    grito() {
      if (ctx.state !== 'running') return;
      const t0 = ahora(), dur = 1.1, g = ctx.createGain(); g.gain.value = 1; g.connect(busGrito);
      soplo(g, t0, { buf: blancoBuf, tipo: 'bandpass', frecs: [1900, 450], q: 3, dur, vol: 3, ataque: 0.03 });
      tono(g, t0, { onda: 'sawtooth', frecs: [230, 55], dur, vol: 0.65, ataque: 0.04 });
      setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 1600);
    },
    // 🎬 Cambia la música de escena (o null = ninguna). Cruza suave, y mientras suena, el fondo se baja un poco
    escena(id) {
      if (id === escenaId || (id && !ESCENAS[id])) return;
      escenaId = id;
      if (escena) { const e = escena; rampa(e.sal.gain, 0, 1.2); setTimeout(() => { for (const n of e.nodos) { try { n.stop(); } catch (er) {} n.disconnect(); } e.sal.disconnect(); }, 1500); escena = null; }
      rampa(busAmbiente.gain, id ? volAmbiente * 0.35 : volAmbiente, 1);
      if (!id) return;
      const E = ESCENAS[id], sal = ctx.createGain(), nodos = [];
      sal.gain.value = 0; sal.connect(busEscena); rampa(sal.gain, 1, 1.2);
      const filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = E.brillo;
      const pad = ctx.createGain(); pad.gain.value = 0.16; filtro.connect(pad).connect(sal);
      for (const semi of E.acorde) for (const des of [-5, 5]) { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = nota(E.raiz, semi); o.detune.value = des; o.connect(filtro); o.start(); nodos.push(o); }
      escena = { id, E, sal, nodos, i: 0, espera: 0.3 };
    },
    volumen(ajustes) { const v = volumenes(ajustes); rampa(busMusica.gain, v.musica, 0.3); rampa(busAmbiente.gain, v.ambiente, 0.3); rampa(busEfectos.gain, v.efectos, 0.3); rampa(busGrito.gain, v.efectos, 0.3); rampa(busEscena.gain, v.escena, 0.3); volAmbiente = v.ambiente; if (escena) rampa(busAmbiente.gain, v.ambiente * 0.35, 0.3); },
    agachar(si) { rampa(maestro.gain, si ? 0.15 : 1, si ? 0.3 : 2); },
    tick(dt) {
      if (ctx.state === 'suspended') return;
      if (escena && (escena.espera -= dt) <= 0) {   // 🎬 la siguiente nota de la melodía de la escena
        const E = escena.E, t = ahora() + 0.02, f = notaEscena(E, escena.i++);
        const o = ctx.createOscillator(); o.type = E.onda; o.frequency.value = f;
        const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(E.onda === 'sawtooth' ? 0.05 : 0.14, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + E.dura);
        const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = Math.min(4000, f * 4);
        o.connect(fl).connect(g); g.connect(escena.sal); g.connect(eco); o.start(t); o.stop(t + E.dura + 0.05);
        escena.espera += E.paso;
      }
      for (const c of [...capas.values()]) {
        if (c.apagarEn !== null) { if (ahora() >= c.apagarEn) apagar(c); continue; }
        c.espera -= dt;
        if (c.espera <= 0) tocar(c);
        for (const x of c.sonidos) {
          x.espera -= dt;
          if (x.espera <= 0) { SONIDOS[x.tipo](c.salA, ahora() + 0.02); x.espera = esperaSonido(x); }
        }
      }
    },
    reanudar() { if (ctx.state === 'suspended') ctx.resume(); },
    // Qué tan fuerte está sonando ahora (0 = nada · 1 = el máximo posible). Sirve para revisar que nunca suene fuerte
    nivel() {
      if (!this.medidor) { this.medidor = ctx.createAnalyser(); this.medidor.fftSize = 2048; maestro.connect(this.medidor); busGrito.connect(this.medidor); busEscena.connect(this.medidor); }   // (todo lo que sale: el juego y el grito)
      const d = new Float32Array(this.medidor.fftSize); this.medidor.getFloatTimeDomainData(d);
      let pico = 0, suma = 0; for (const v of d) { pico = Math.max(pico, Math.abs(v)); suma += v * v; }
      return { pico, rms: Math.sqrt(suma / d.length), capas: capas.size };
    },
  };
}
