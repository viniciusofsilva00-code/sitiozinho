// Lugar de cada coisa no mapa: roça livre (canteiros e arar), zonas e tamanhos, sede, rio, mata e flores, e os bichos que andam nos cercados.
import { ECON as E } from '../regras/economia.js';
import { EVOL } from '../dados/construcoes.js';
import { faixaEvol } from '../regras/evolucao.js';
import { $, S, zonaAtiva, custoArar, nivelEvol, fmt, som, vibra, poofs, chaoCache, salvar, obras, posValida, entraObras, escalaFaixa, reguaHud, poeChaoCache } from '../modulos.js';
// ---------- mapa da fazenda ----------
// Roça em talhões de 4x4 separados por carreadores, 2 talhões por fileira, crescendo para baixo sem limite.
// A mata em volta é gerada de novo quando a roça abre um talhão novo.
const TAL = 4, PASSO = 5, ROCA_X = 6, ROCA_Y = 6;
// primeiro canteiro: no centro do mapa, na frente da casa
const INICIO_ROCA = [13, 10]; // meio da fazenda, na frente da casa
const ORDEM16 = []; for (let y = 0; y < TAL; y++) for (let x = 0; x < TAL; x++) ORDEM16.push([x, y]);
ORDEM16.sort((a, b) => Math.max(...a) - Math.max(...b) || a[1] - b[1] || a[0] - b[0]);
function campoAntigo(i) { const t = Math.floor(i / 16), [cx, cy] = ORDEM16[i % 16]; return [ROCA_X + (t % 2) * PASSO + cx + 0.5, ROCA_Y + Math.floor(t / 2) * PASSO + cy + 0.5]; }
// ---------- roça livre: cada canteiro tem o seu lugar (S.rocaPos[i] = [x, y] da casa); o jogador ara onde quiser ----------
let modoArar = false;
// modo arar: toque em qualquer casa livre de grama para arar ali (como na Mini Fazenda)
function entraArar(on) { modoArar = on; if (on && obras) entraObras(false); document.body.classList.toggle('arar', on); $('barraArar').hidden = !on; atualizaArar(); setTimeout(reguaHud, 0); if (!on) salvar(); }
function atualizaArar() { if (modoArar) $('txtArar').textContent = `Toque na grama para arar · ${fmt(custoArar())} cada`; }
let cantVer = 0, cantSet = null, cantSetVer = -1, cantBox = null;
function tilesCant() { if (cantSetVer !== cantVer || !cantSet) { cantSet = new Set(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of S.rocaPos || []) { if (!q) continue; cantSet.add(q[0] + ',' + q[1]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0] + 1); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1] + 1); } cantBox = x0 < 1e9 ? { x0, x1, y0, y1 } : { x0: 6, x1: 7, y0: 6, y1: 7 }; cantSetVer = cantVer; } return cantSet; }
function caixaRoca() { tilesCant(); return cantBox; }
const casaLivre = (x, y) => !tilesCant().has(x + ',' + y) && posValida({ x0: x, y0: y, x1: x + 1, y1: y + 1 }, { semRoca: true });
// próxima casa automática: grudada na roça e o mais perto possível do centro dela (a roça cresce em bloco, não em faixa)
function proximaCasa() { const T = tilesCant(); if (!T.size) { const [ox, oy] = INICIO_ROCA; for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (casaLivre(ox + dx, oy + dy)) return [ox + dx, oy + dy]; return [ox, oy]; }
  let sx = 0, sy = 0; for (const q of S.rocaPos) if (q) { sx += q[0]; sy += q[1]; } const n = T.size, cx = sx / n, cy = sy / n; let melhor = null, md = 1e9;
  for (const q of S.rocaPos) { if (!q) continue; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = q[0] + dx, y = q[1] + dy, d = (x - cx) ** 2 + (y - cy) ** 2 + (y < cy ? 0.01 : 0); if (d < md && casaLivre(x, y)) { md = d; melhor = [x, y]; } } }
  if (melhor) return melhor;
  for (let r = 1; r < 40; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = Math.round(cx) + dx, y = Math.round(cy) + dy; if (casaLivre(x, y)) return [x, y]; }
  return [Math.round(cx), Math.round(cy) + 1]; }
// save antigo (roça em faixa comprida): reorganiza os canteiros num bloco compacto
function garanteCanteiros() { if (!Array.isArray(S.rocaPos)) S.rocaPos = []; if (S.rocaPos.length > S.qtdCanteiros) { S.rocaPos.length = S.qtdCanteiros; cantVer++; }
  for (let i = 0; i < S.qtdCanteiros; i++) if (!S.rocaPos[i]) { S.rocaPos[i] = proximaCasa(); cantVer++; } }
function campo(i) { if (!S.rocaPos || !S.rocaPos[i]) garanteCanteiros(); const q = S.rocaPos[i] || [7, 7]; return [q[0] + 0.5, q[1] + 0.5]; }
let proxCasaCache = { k: '', v: null };
function casaDoMais() { const k = cantVer + '|' + S.qtdCanteiros + '|' + JSON.stringify(S.zonas || {}) + JSON.stringify(S.itemPos || {}) + (S.decos || []).length; if (proxCasaCache.k !== k) proxCasaCache = { k, v: proximaCasa() }; return proxCasaCache.v; }
// ara um canteiro numa casa (x, y); sem casa, usa a próxima automática
function ararEm(x, y, gratis) { if (S.qtdCanteiros >= E.CANTEIRO.max) return false; if (x == null) [x, y] = casaDoMais(); if (!casaLivre(x, y)) return false; const cst = custoArar(); if (!gratis) { if (S.saldo < cst) return false; S.saldo -= cst; }
  garanteCanteiros(); S.rocaPos[S.qtdCanteiros] = [x, y]; S.qtdCanteiros++; cantVer++; poofs.push({ wx: x + 0.5, wy: y + 0.5, t: 0 }); som('planta'); vibra(10); return true; }
const fimRoca = () => caixaRoca().y1;
// ---------- zonas da fazenda: cada uma tem posição (canto do lote) e tamanho; o jogador pode mover no modo construção ----------
// itens: posições relativas ao canto da zona. cerca: true = zona cercada (bichos ficam dentro).
const ZONAS = {
  casa: { nome: 'Casa', w: 3, h: 3, pos: [2, 1], itens: [[1.5, 2]] },
  estufas: { nome: 'Estufas', w: 9, h: 2, pos: [7, 1], itens: [[1.4, 1.2], [4.2, 1.2], [7, 1.2]] },
  moinhos: { nome: 'Moinhos', w: 7, h: 3, pos: [17, 0], itens: [[1.2, 1.6], [3.8, 2.4], [6.2, 1.6]] },
  celeiro: { nome: 'Celeiro', w: 3, h: 3, pos: [1, 8], itens: [[1.6, 2]] },
  galinheiro: { nome: 'Galinheiro', w: 7, h: 5, pos: [17, 6], cerca: true, casinha: 'galinheiro_c', bichos: ['pintinho', 'galinha'] },
  chiqueiro: { nome: 'Chiqueiro', w: 5, h: 5, pos: [16, 12], cerca: true, casinha: 'chiqueiro_c', bichos: ['porco'] },
  curral: { nome: 'Curral', w: 6, h: 6, pos: [21, 12], cerca: true, casinha: 'curral_c', bichos: ['vaca'] },
  apiario: { nome: 'Apiário', w: 5, h: 1, pos: [-0.4, 12], itens: [...Array(6).keys()].map(k => [0.6 + k * 0.8, 0.5]) },
  pomar: { nome: 'Pomar', w: 5, h: 7, pos: [-0.4, 14], itens: [...Array(12).keys()].map(k => [0.8 + (k % 3) * 1.7, 0.6 + Math.floor(k / 3) * 1.75]) },
};
// construções: cada uma é comprada uma vez e o jogador escolhe onde fica; os bichos só vêm depois dela
const ZONA_DE = { pomar: 'pomar', colmeia: 'apiario', estufa: 'estufas', moinho: 'moinhos', cooperativa: 'celeiro' };
const posZona = id => (S.zonas && S.zonas[id]) || ZONAS[id].pos;
// cada construção de uma zona pode ser mudada sozinha (S.itemPos guarda a posição relativa ao canto da zona)
const itensZona = id => { const [zx, zy] = posZona(id), o = (S.itemPos && S.itemPos[id]) || {}; return ZONAS[id].itens.map(([x, y], i) => o[i] ? [zx + o[i][0], zy + o[i][1]] : [zx + x, zy + y]); };
const PE_ITEM = { casa: 3, estufas: 2, moinhos: 2, celeiro: 3, apiario: 1, pomar: 1.4 }; // tamanho do chão de cada construção
const caixaItem = (z, x, y) => { const f = PE_ITEM[z] * escalaFaixa(z) / 2; return { x0: x - f, x1: x + f, y0: y - f, y1: y + f }; };
const dimZona = id => { const z = ZONAS[id], g = EVOL[id] && z.cerca ? faixaEvol(nivelEvol(id)) : 0, w = z.w + g, h = z.h + g; return S.girada && S.girada[id] ? [h, w] : [w, h]; };
const caixaZona = id => { const z = ZONAS[id];
  if (z.itens) { const cs = itensZona(id).map(([x, y]) => caixaItem(id, x, y)); return { x0: Math.min(...cs.map(c => c.x0)), y0: Math.min(...cs.map(c => c.y0)), x1: Math.max(...cs.map(c => c.x1)), y1: Math.max(...cs.map(c => c.y1)) }; }
  const [x, y] = posZona(id), [w, h] = dimZona(id); return { x0: x, y0: y, x1: x + w, y1: y + h }; };
const viraItem = (z, i, padrao) => S.vira && (z + ':' + i) in S.vira ? S.vira[z + ':' + i] : padrao;
const cercadoDe = bicho => Object.keys(ZONAS).find(k => (ZONAS[k].bichos || []).includes(bicho));
// área onde os bichos andam dentro do cercado (a casinha ocupa o canto de cima)
const areaBicho = bicho => { const b = caixaZona(cercadoDe(bicho)); return { x0: b.x0 + 0.6, x1: b.x1 - 0.6, y0: b.y0 + 0.6, y1: b.y1 - 0.6 }; };
const SEDE = { trator: [[6, 5.35], [6, 5.35], [6, 5.35]] };
const ROTA_TRATOR = { x0: 6.2, x1: 14.2, y: 5.35 }; // tratores vão e vêm na estrada acima da roça
const LIMITE = { pintinho: 250, galinha: 250, porco: 200, vaca: 150, pomar: 12, colmeia: 6, estufa: 3, moinho: 3, trator: 3, cooperativa: 1 };
const RIO = [-4.6, -2.6]; // faixa do rio (y)
const hash = (x, y, k = 0) => { let h = Math.imul(Math.round(x * 7) + 1013, 73856093) ^ Math.imul(Math.round(y * 7) + 7919, 19349663) ^ Math.imul(k + 1, 83492791); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// área limpa da fazenda (sede, pasto, pomar) e faixa da roça, que desce conforme cresce
// clareira da fazenda: cresce quando o jogador amplia o terreno (Loja > Terreno)
// o terreno só cresce comprando (Ampliar terreno); a roça não empurra a cerca
function clareira() { const t = S.terreno || 0; return { x0: -3 - 2 * t, x1: 30 + 2 * t, y1: 24 + 2 * t }; }
// a fazenda é uma ilha de terra bem delimitada: do rio (fundos) até a frente, entre as cercas laterais
const ilha = () => { const cl = clareira(); return { x0: Math.floor(cl.x0), x1: Math.ceil(cl.x1), y0: Math.floor(RIO[0]) - 1, y1: Math.ceil(cl.y1) }; };
function limpo(x, y, m = 0) { const I = ilha(); return x > I.x0 - m && x < I.x1 + m && y > I.y0 - m && y < I.y1 + m; }
function distLimpo(x, y) { for (let d = 0; d < 12; d += 0.5) if (limpo(x, y, d)) return d; return 12; }
let MATA = [], FLORES = [], mapaDe = '', MUNDO = null; const SEM_MATA = true;
let naPrevia = false;
const chaveMapa = () => naPrevia ? mapaDe : (() => { const c = clareira(); return c.x0 + ',' + c.x1 + ',' + c.y1; })() + '|' + (S.terreno || 0) + '|' + JSON.stringify(S.zonas || {}) + '|' + (S.decos || []).map(d => d.x + ',' + d.y).join(';');
function montaMapa() {
  const yF = Math.max(21.6, clareira().y1);
  const cl0 = clareira(); MUNDO = { x0: Math.floor(cl0.x0) - 6, x1: Math.ceil(cl0.x1) + 6, y0: -22, y1: Math.min(Math.ceil(cl0.y1) + 6, 140) }; // sem mata em volta: margem curta (imagem do chão menor)
  MATA = []; if (SEM_MATA) return;
  for (let gy = MUNDO.y0; gy < MUNDO.y1; gy += 1.45) for (let gx = MUNDO.x0; gx < MUNDO.x1; gx += 1.45) {
    const x = gx + hash(gx, gy, 1) * 0.9, y = gy + hash(gx, gy, 2) * 0.9; if (limpo(x, y, 0.35)) continue;
    const d = distLimpo(x, y), r = hash(gx, gy, 3), anel = d < 2 ? 0 : d < 4.5 ? 1 : 2;
    const SORTEIO = anel === 0 ? [['mangueira', 18], ['mata', 14], ['araucaria', 10], ['pitangueira', 10], ['bananeira', 9], ['coqueiro', 7], ['jacaranda', 6], ['flamboyant', 6], ['ipe', 4], ['embauba', 4], ['mata_escura', 12]]
      : [['mata_escura', 30], ['araucaria', 20], ['mangueira', 16], ['mata', 14], ['pitangueira', 8], ['jacaranda', 4], ['flamboyant', 3], ['embauba', 3], ['ipe', 2]];
    let acc = r * SORTEIO.reduce((a, x) => a + x[1], 0), tipo = SORTEIO[0][0]; for (const [n, p] of SORTEIO) { if ((acc -= p) < 0) { tipo = n; break; } }
    MATA.push([x, y, .8 + hash(gx, gy, 4) * .45, tipo, anel]);
    if (d < 1.2 && hash(gx, gy, 5) < .45) { const [mx, my] = [x + (hash(gx, gy, 6) - .5) * 1.2, y + (hash(gx, gy, 7) - .5) * 1.2]; if (!limpo(mx, my, 0.05) || limpo(mx, my, 0) && !limpo(mx, my, -0.6)) MATA.push([mx, my, .8 + hash(gx, gy, 8) * .3, 'moita', -1]); }
  }
  // flores soltas só na grama livre da fazenda
  FLORES = []; const cores = ['#ff7eb6', '#fff', '#ffe14d', '#b48cff'];
  const cl2 = clareira(); for (let i = 0; i < 140 && FLORES.length < 40; i++) { const x = cl2.x0 + 0.5 + hash(i, 1, 9) * (cl2.x1 - cl2.x0 - 1), y = -2 + hash(i, 2, 9) * (cl2.y1 + 1.5);
    const ocupado = tilesCant().has(Math.floor(x) + ',' + Math.floor(y)) || (x > 4.5 && y > 4.3 && y < 6.5) || Object.keys(ZONAS).filter(zonaAtiva).some(z => { const b = caixaZona(z); return x > b.x0 - 0.3 && x < b.x1 + 0.3 && y > b.y0 - 0.3 && y < b.y1 + 0.3; }) || (S.decos || []).some(d => Math.abs(d.x - x) < 1 && Math.abs(d.y - y) < 1);
    if (!ocupado && y > RIO[1] + 0.4) FLORES.push([x, y, cores[i % 4]]); }
  mapaDe = chaveMapa(); poeChaoCache(null);
}
let bichos = [];
function montaBichos(compra = false) {
  const novos = [];
  for (const id of ['pintinho', 'galinha', 'porco', 'vaca']) {
    const q = Math.min(LIMITE[id], S.possui[id]);
    const antigos = bichos.filter(b => b.id === id);
    const A2 = areaBicho(id); for (let i = 0; i < q; i++) novos.push(antigos[i] || { id, x: A2.x0 + Math.random() * (A2.x1 - A2.x0), y: A2.y0 + 1 + Math.random() * (A2.y1 - A2.y0 - 1), tx: 0, ty: 0, espera: Math.random() * 3, v: 1, pulo: 0, nasce: compra ? -1 : 1, fase: Math.random() * 9 });
  }
  bichos = novos;
}
function mexeBichos(dt) {
  const vel = { pintinho: 0.9, galinha: 0.6, porco: 0.4, vaca: 0.25 };
  for (const b of bichos) {
    b.pulo = Math.max(0, b.pulo - dt * 2);
    if (b.espera > 0) { b.espera -= dt; if (b.espera <= 0) { const A2 = areaBicho(b.id); b.tx = Math.min(A2.x1, Math.max(A2.x0, b.x + (Math.random() - .5) * 3)); b.ty = Math.min(A2.y1, Math.max(A2.y0 + 1, b.y + (Math.random() - .5) * 3)); } continue; }
    { const A3 = areaBicho(b.id); if (b.x < A3.x0 - 0.3 || b.x > A3.x1 + 0.3 || b.y < A3.y0 - 0.3 || b.y > A3.y1 + 0.3) { b.x = b.tx = A3.x0 + Math.random() * (A3.x1 - A3.x0); b.y = b.ty = A3.y0 + 1 + Math.random() * Math.max(0, A3.y1 - A3.y0 - 1); } } // cercado mudou: bicho volta para dentro
    const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy);
    if (d < 0.05) { b.espera = 1 + Math.random() * 4; continue; }
    const st = Math.min(d, vel[b.id] * dt); b.x += dx / d * st; b.y += dy / d * st;
    b.v = (dx - dy) >= 0 ? 1 : -1; // olha para a direção na tela
  }
}
// os outros módulos não podem trocar um valor importado: trocam por aqui
function poeCantVer(v) { return (cantVer = v); }
function poeNaPrevia(v) { return (naPrevia = v); }
function poeBichos(v) { return (bichos = v); }
export { INICIO_ROCA, modoArar, entraArar, atualizaArar, cantVer, tilesCant, caixaRoca, casaLivre, proximaCasa, garanteCanteiros, campo, casaDoMais, ararEm, ZONAS, ZONA_DE, posZona, itensZona, PE_ITEM, caixaItem, dimZona, caixaZona, viraItem, cercadoDe, SEDE, LIMITE, RIO, hash, clareira, ilha, limpo, MATA, FLORES, mapaDe, MUNDO, naPrevia, chaveMapa, montaMapa, bichos, montaBichos, mexeBichos, poeCantVer, poeNaPrevia, poeBichos };
