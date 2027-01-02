// Som sintetizado (WebAudio), som ambiente e vibração.
import { S, luzDoDia } from '../modulos.js';
// ---------- som: sintetizado na hora (sem arquivos), com variação para não cansar ----------
let actx, mestre, combo = 0, comboT = 0;
function audio() { if (!actx) { actx = new (window.AudioContext || window.webkitAudioContext)(); mestre = actx.createGain(); mestre.gain.value = 0.7; const comp = actx.createDynamicsCompressor(); mestre.connect(comp).connect(actx.destination); } if (actx.state === 'suspended') actx.resume(); return actx; }
// um "tom": oscilador com envelope curto (ataque rápido, queda suave)
function tom(f, ini, dur, tipo = 'triangle', vol = 0.12, fim = null) { const a = actx, o = a.createOscillator(), g = a.createGain(), t = a.currentTime + ini; o.type = tipo; o.frequency.setValueAtTime(f, t); if (fim) o.frequency.exponentialRampToValueAtTime(fim, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(mestre); o.start(t); o.stop(t + dur + 0.03); }
// ruído filtrado (terra, palha, vento)
function ruido(ini, dur, freq, vol = 0.08, q = 1, tipoF = 'bandpass') { const a = actx, n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + ini; src.buffer = b; f.type = tipoF; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol; src.connect(f).connect(g).connect(mestre); src.start(t); }
const ESCALA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; // pentatônica: qualquer sequência soa bem
const nota = (base, i) => base * Math.pow(2, ESCALA[Math.min(ESCALA.length - 1, i)] / 12);
function som(tipo) {
  if (!S.som) return;
  try {
    audio();
    if (tipo === 'toque') { const ag = performance.now(); combo = ag - comboT < 450 ? Math.min(combo + 1, 10) : 0; comboT = ag; const f = nota(523, combo); tom(f, 0, 0.09, 'triangle', 0.09); tom(f * 2, 0.01, 0.06, 'sine', 0.03); ruido(0, 0.03, 3000, 0.015, 2); }   // sobe de tom em sequência rápida
    else if (tipo === 'colhe') { ruido(0, 0.07, 900, 0.05, 1.5); tom(660, 0.02, 0.1, 'triangle', 0.08); tom(990, 0.08, 0.14, 'triangle', 0.07); tom(1320, 0.14, 0.18, 'sine', 0.05); }     // puxão na terra + plim
    else if (tipo === 'compra') { tom(1568, 0, 0.08, 'square', 0.03); tom(2093, 0.07, 0.25, 'sine', 0.07); ruido(0.0, 0.05, 5000, 0.02, 3); tom(784, 0, 0.12, 'triangle', 0.05); }        // caixa registradora
    else if (tipo === 'fita') { [0, 2, 4, 5].forEach((k, i) => tom(nota(523, k), i * 0.09, 0.22, 'triangle', 0.08)); tom(nota(1046, 4), 0.36, 0.5, 'sine', 0.06); }                       // fanfarrinha
    else if (tipo === 'joaninha') { for (let i = 0; i < 6; i++) tom(1800 + i * 140, i * 0.035, 0.08, 'sine', 0.04); }                                                               // brilho que sobe
    else if (tipo === 'planta') { ruido(0, 0.09, 500, 0.06, 0.8); tom(330, 0.03, 0.08, 'triangle', 0.05, 260); }                                                                      // pá na terra
    else if (tipo === 'bicho') { const r = Math.random(); if (r < 0.4) { tom(900, 0, 0.05, 'square', 0.03, 1300); tom(1000, 0.07, 0.07, 'square', 0.03, 700); } else if (r < 0.7) { tom(180, 0, 0.18, 'sawtooth', 0.04, 120); ruido(0, 0.15, 400, 0.03, 4); } else { tom(140, 0, 0.5, 'sawtooth', 0.035, 110); tom(70, 0, 0.5, 'sine', 0.05, 60); } } // cacarejo, grunhido ou mugido
    else if (tipo === 'nivel') { [0, 2, 4, 7, 9, 12].forEach((k, i) => tom(nota(392, k), i * 0.07, 0.3, 'triangle', 0.08)); }
    else if (tipo === 'caminhao') { tom(70, 0, 0.9, 'sawtooth', 0.04, 110); ruido(0, 0.9, 200, 0.05, 0.7, 'lowpass'); tom(440, 0.0, 0.12, 'square', 0.025); tom(440, 0.18, 0.12, 'square', 0.025); } // motor + buzina bi-bi
    else if (tipo === 'chuva') { for (let i = 0; i < 12; i++) ruido(i * 0.05, 0.05, 2500 + Math.random() * 2000, 0.02, 6); tom(nota(784, 4), 0, 0.4, 'sine', 0.05); }
    else if (tipo === 'pega') { tom(392, 0, 0.07, 'triangle', 0.06, 620); ruido(0, 0.04, 2500, 0.02, 2); }                    // levanta
    else if (tipo === 'tic') { tom(1800, 0, 0.025, 'square', 0.012); }                                                             // encaixe na grade
    else if (tipo === 'assenta') { ruido(0, 0.12, 380, 0.08, 0.7); tom(196, 0, 0.12, 'triangle', 0.07, 150); tom(1175, 0.08, 0.12, 'sine', 0.04); tom(1568, 0.13, 0.16, 'sine', 0.035); } // tum + brilho
    else if (tipo === 'erro') { tom(220, 0, 0.12, 'square', 0.03, 180); }
    else tom(660, 0, 0.1);
  } catch (e) {}
}
// ambiente: passarinhos de dia, grilos à noite (bem baixinho, só com o som ligado)
let proxAmb = 0;
function ambiente(tempoS) {
  if (!S.som || !S.ambiente || !actx || document.hidden || tempoS < proxAmb) return; proxAmb = tempoS + 2 + Math.random() * 5;
  try { const noiteJa = luzDoDia().n > 0.5;
    if (noiteJa) { for (let i = 0; i < 3; i++) { tom(4200, i * 0.09, 0.04, 'sine', 0.012); tom(4300, i * 0.09 + 0.02, 0.03, 'sine', 0.01); } }
    else { const b = 2200 + Math.random() * 1200; tom(b, 0, 0.08, 'sine', 0.018, b * 1.4); tom(b * 1.2, 0.12, 0.1, 'sine', 0.014, b * 0.9); if (Math.random() < 0.5) tom(b * 1.3, 0.28, 0.07, 'sine', 0.012, b * 1.6); } } catch (e) {}
}
// vibração do toque: Android usa navigator.vibrate; iPhone (Safari 17.4+) vibra ao clicar num interruptor nativo escondido
let hapticIos = null;
function vibra(p = 8) {
  if (!S.vibra) return;
  try { if (navigator.vibrate) { navigator.vibrate(p); return; }
    if (!hapticIos) { const l = document.createElement('label'); l.style.cssText = 'position:fixed;left:-99px;top:-99px;opacity:0;pointer-events:none'; const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); l.appendChild(i); document.body.appendChild(l); hapticIos = l; }
    hapticIos.click(); if (Array.isArray(p) && p.length > 2) setTimeout(() => hapticIos.click(), 90); } catch (e) {}
}
export { som, ambiente, vibra };
