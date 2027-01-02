// Flutuantes e efeitos: moedas voando, números subindo, brotos, faíscas, nuvens, pássaros e o pulso do HUD.
import { $, som, bichos, zoom, proj } from '../modulos.js';
// ---------- flutuantes e efeitos ----------
let flut = [], alvos = [], joaninha = null, moedasCai = [];
// nuvenzinhas de "apareceu": guardadas enquanto a loja está aberta, tocadas quando ela fecha
let brotar = [], poofs = [], pulos = [];
function soltaBrotos() { for (const b of bichos) if (b.nasce < 0) { b.nasce = 0; poofs.push({ wx: b.x, wy: b.y, t: 0 }); } for (const [x, y] of brotar.slice(0, 8)) poofs.push({ wx: x, wy: y, t: 0 }); brotar = []; if (poofs.length) som('fita'); }
$('dlgLoja').addEventListener('close', soltaBrotos);
// faíscas quadradinhas no ponto do toque
let faiscas = [];
function faisca(x, y) { for (let k = 0; k < 7; k++) { const a = Math.random() * 6.28, v = 60 + Math.random() * 90; faiscas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, cor: ['#fff6b0', '#ffd84a', '#ffffff'][k % 3] }); } if (faiscas.length > 90) faiscas.splice(0, faiscas.length - 90); }
// nuvens (sombra passando) e passarinhos
const nuvens = [0, 1, 2].map(k => ({ x: k * 9 - 4, y: k * 6 - 2, r: 3 + k }));
let passaros = [], proxPassaro = 8;
// moedinhas que voam da roça até o contador
let voo = [];
function voar(wx, wy, atraso, alvo = 'hudMoedas') { const [px, py] = proj(wx, wy); const el = $(alvo), r = (el && !el.hidden ? el : $('hudMoedas')).getBoundingClientRect(); voo.push({ x0: px, y0: py - 24 * zoom, x1: r.left + 26, y1: r.top + r.height / 2, t: -atraso }); if (voo.length > 80) voo.shift(); }
function pulsaMoedas() { const el = $('hudMoedas'); el.classList.remove('pulsa'); void el.offsetWidth; el.classList.add('pulsa'); }
function flutua(wx, wy, txt, cor, alto = 30, leve = false) { flut.push({ wx, wy, txt, cor: cor || '#fff', t: 0, alto, leve }); if (flut.length > 60) flut.shift(); }
// os outros módulos não podem trocar um valor importado: trocam por aqui
function poeFlut(v) { return (flut = v); }
function poeAlvos(v) { return (alvos = v); }
function poeJoaninha(v) { return (joaninha = v); }
function poeMoedasCai(v) { return (moedasCai = v); }
function poePoofs(v) { return (poofs = v); }
function poePulos(v) { return (pulos = v); }
function poeFaiscas(v) { return (faiscas = v); }
function poePassaros(v) { return (passaros = v); }
function poeProxPassaro(v) { return (proxPassaro = v); }
function poeVoo(v) { return (voo = v); }
export { flut, alvos, joaninha, moedasCai, brotar, poofs, pulos, faiscas, faisca, nuvens, passaros, proxPassaro, voo, voar, pulsaMoedas, flutua, poeFlut, poeAlvos, poeJoaninha, poeMoedasCai, poePoofs, poePulos, poeFaiscas, poePassaros, poeProxPassaro, poeVoo };
