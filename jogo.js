// Sitiozinho — protótipo da rodada 1b. Fazenda isométrica (visual de fazendinha) com dinâmica de clicker.
{
const E = window.ECON, A = window.ARVORE, { TW, TH, D, icone } = window.DES;
const $ = id => document.getElementById(id);
const CHAVE = 'sitiozinho.v2';
const N = 20; // lado do terreno em lotes

// ---------- estado ----------
function estadoNovo() {
  return {
    v: 2, saldo: 0, totalSafra: 0, totalVida: 0, toques: 0, colheitas: 0, joaninhas: 0,
    possui: Object.fromEntries(E.PRODUTORES.map(p => [p.id, 0])),
    gratis: Object.fromEntries(E.PRODUTORES.map(p => [p.id, 0])),
    melhorias: [], fitas: [], arvore: [], sementes: 0, sementesLivres: 0, renascimentos: 0,
    qtdCanteiros: E.CANTEIRO.inicial, canteiros: [], ultSemente: 'rabanete',
    buffs: [], som: true, salvoEm: Date.now(), inicio: Date.now(), dicaVista: false,
    enc: null, encFeitas: 0, encProx: Date.now() + 30000, tipo: null, albumP: [], albumS: [], tiposJoaninha: [],
  };
}
let S = estadoNovo();
const tem = id => S.arvore.includes(id);
const temM = id => S.melhorias.includes(id);

// ---------- números ----------
const SUF = ['', ' mil', ' mi', ' bi', ' tri', ' quatri', ' quinti', ' sexti', ' septi', ' octi', ' noni', ' deci', ' undeci', ' duodeci', ' tredeci', ' quatuordeci', ' quindeci', ' sexdeci', ' septendeci', ' octodeci', ' novendeci', ' vigint'];
function fmt(n) {
  if (!isFinite(n)) return '∞';
  if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1).replace('.', ',') : Math.floor(n).toLocaleString('pt-BR');
  const e = Math.floor(Math.log10(n) / 3);
  if (e >= SUF.length) return n.toExponential(2).replace('.', ',').replace('e+', 'e');
  const v = n / Math.pow(1000, e);
  return v.toFixed(v < 10 ? 2 : v < 100 ? 1 : 0).replace('.', ',') + SUF[e];
}
const fmtT = s => { s = Math.max(0, Math.ceil(s)); if (s < 60) return s + ' s'; if (s < 3600) return Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + (s % 60) + ' s' : ''); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h + ' h' + (m ? ' ' + m + ' min' : ''); };

// ---------- regras ----------
const bonusSemente = () => tem('ninho') ? 0.03 : E.BONUS_SEMENTE;
const bonusFita = () => tem('c1') ? 0.03 : E.BONUS_FITA;
const pctSinergia = () => tem('c2') ? 0.08 : 0.05;
function multArvore() {
  let m = 1;
  if (tem('raiz')) m *= 1.10; if (tem('tronco')) m *= 1.25; if (tem('forquilha')) m *= 1.5;
  if (tem('copa')) m *= 2; if (tem('flor')) m *= 3; if (tem('c5')) m *= 2;
  if (tem('c4')) m *= 1 + 0.01 * E.PRODUTORES.filter(p => S.possui[p.id] >= 100).length;
  return m;
}
const TIPOS = {
  granja: { nome: 'Granja', desc: 'Pintinhos e galinhas produzem x3.', ids: ['pintinho', 'galinha'], ic: 'galinha' },
  leite: { nome: 'Sítio leiteiro', desc: 'Porcos e vacas produzem x3.', ids: ['porco', 'vaca'], ic: 'vaca' },
  pomar: { nome: 'Sítio de pomar', desc: 'Pomar e colmeias produzem x3.', ids: ['pomar', 'colmeia'], ic: 'pomar' },
  roca: { nome: 'Roça', desc: 'Colheitas valem x3 e crescem 25% mais rápido.', ids: [], ic: 'milho' },
};
const multTipo = id => (S.tipo && TIPOS[S.tipo] && TIPOS[S.tipo].ids.includes(id)) ? 3 : 1;
function multProdutor(id) {
  let m = multTipo(id);
  E.MARCOS.forEach((q, i) => { if (temM(`${id}:${i}`)) m *= (tem('c3') && q >= 50) ? 3 : 2; });
  for (const s of E.SINERGIAS) if (s.para === id && temM(s.id)) m *= 1 + pctSinergia() * S.possui[s.de];
  return m;
}
const multFixo = () => multArvore() * (1 + S.sementes * bonusSemente()) * (1 + S.fitas.length * bonusFita());
const multBuff = () => S.buffs.reduce((m, b) => m * (b.mult || 1), 1);
const prodBase = () => E.PRODUTORES.reduce((a, p) => a + p.prod * S.possui[p.id] * multProdutor(p.id), 0);
const porSegSemBuff = () => prodBase() * multFixo();
const porSeg = () => porSegSemBuff() * multBuff();
const prodDe = id => { const p = E.PRODUTORES.find(x => x.id === id); return p.prod * multProdutor(id) * multFixo() * multBuff(); };
function valorToque() {
  let base = 1, pct = 0;
  for (const u of E.TOQUE) if (temM(u.id)) { if (u.tipo === 'toqueX') base *= u.valor; else pct += u.valor; }
  if (tem('m1')) base *= 2;
  if (tem('m2')) base += 0.5 * S.possui.pintinho;
  if (tem('m4')) pct += 0.03;
  let v = base + pct * porSegSemBuff();
  for (const b of S.buffs) if (b.toque) v *= b.toque;
  return v;
}
const descontoProd = () => tem('h2') ? 0.95 : 1;
const descontoMelh = () => tem('h3') ? 0.9 : 1;
const custoProd = (p, n) => Math.ceil(E.custoLote(p, Math.max(0, S.possui[p.id] - S.gratis[p.id]), n) * descontoProd());
const custoArar = () => Math.ceil(E.custoCanteiro(S.qtdCanteiros) * (tem('t3') ? 0.75 : 1));
const velCresc = () => (tem('t2') ? 1.25 : 1) * (tem('t6') ? 1.25 : 1) * (S.tipo === 'roca' ? 1.25 : 1);
const multColheita = () => (tem('t4') ? 1.5 : 1) * (tem('t6') ? 2 : 1) * (S.tipo === 'roca' ? 3 : 1);
// nível da fazenda pela produção acumulada na vida (barra de experiência)
const nivelDe = tot => Math.max(1, Math.floor(Math.log(tot / 50 + 1) / Math.log(2.2)) + 1);
const totalDoNivel = n => (Math.pow(2.2, n - 1) - 1) * 50;
const nivel = () => nivelDe(S.totalVida);
const offline = () => ({ fracao: tem('o5') ? 0.9 : tem('o3') ? 0.75 : tem('o1') ? 0.6 : E.OFFLINE.fracao, horas: tem('o4') ? 24 : tem('o2') ? 12 : E.OFFLINE.maxHoras });
function ganhar(v) { S.saldo += v; S.totalSafra += v; S.totalVida += v; }

function barraMarco(id) { const n = S.possui[id], q = E.MARCOS.find(x => x > n); if (!q) return '<span class="marco"><small>Todos os marcos!</small></span>'; const a = [0, ...E.MARCOS].filter(x => x <= n).pop(); const pct = Math.round((n - a) / (q - a) * 100);
  return `<span class="marco"><span class="prog"><i style="width:${pct}%"></i></span><small>${n}/${q} · melhoria x2</small></span>`; }
function melhoriasDisponiveis() {
  const l = [];
  for (const u of E.TOQUE) if (!temM(u.id) && Object.entries(u.req).every(([k, v]) => S.possui[k] >= v))
    l.push({ id: u.id, nome: u.nome, desc: 'Toque: ' + u.efeito, custo: u.custo * descontoMelh(), icone: 'i_luva' });
  for (const p of E.PRODUTORES) E.MARCOS.forEach((q, i) => {
    const id = `${p.id}:${i}`;
    if (!temM(id) && S.possui[p.id] >= q) l.push({ id, nome: E.NOMES_MARCO[p.id][i], desc: `${p.nome}: produção x${tem('c3') && q >= 50 ? 3 : 2}`, custo: p.custo * E.MULT_CUSTO_MARCO[i] * descontoMelh(), icone: p.id });
  });
  for (const s of E.SINERGIAS) if (!temM(s.id) && S.possui[s.de] >= s.req && S.possui[s.para] >= s.req)
    l.push({ id: s.id, nome: s.nome, desc: s.desc, custo: s.custo * descontoMelh(), icone: s.para });
  return l.sort((a, b) => a.custo - b.custo);
}

// ---------- fitas ----------
const P = id => S.possui[id];
const FITAS = [
  ['t1', 'Primeiro toque', () => S.toques >= 1], ['t2', 'Mão na massa', () => S.toques >= 500], ['t3', 'Calejado', () => S.toques >= 5000],
  ['pi', 'Piu-piu', () => P('pintinho') >= 1], ['g1', 'Primeira galinha', () => P('galinha') >= 1], ['g2', 'Galinheiro', () => P('galinha') >= 25],
  ['po', 'Oinc!', () => P('porco') >= 1], ['v1', 'Primeira vaca', () => P('vaca') >= 1], ['v2', 'Boiada', () => P('vaca') >= 50],
  ['p1', 'Pé de fruta', () => P('pomar') >= 1], ['cm', 'Docinho', () => P('colmeia') >= 1], ['e1', 'Estufa de pé', () => P('estufa') >= 1],
  ['mo', 'Vento a favor', () => P('moinho') >= 1], ['tr', 'Motor ligado', () => P('trator') >= 1], ['co', 'Juntos somos mais', () => P('cooperativa') >= 1],
  ['a1', 'Terra arada', () => S.qtdCanteiros >= 10], ['a2', 'Roçado grande', () => S.qtdCanteiros >= 30], ['a3', 'A perder de vista', () => S.qtdCanteiros >= 64],
  ['s1', 'Mil moedas', () => S.totalVida >= 1e3], ['s2', 'Um milhão', () => S.totalVida >= 1e6], ['s3', 'Um bilhão', () => S.totalVida >= 1e9], ['s4', 'Um trilhão', () => S.totalVida >= 1e12],
  ['ps', '100 por segundo', () => porSegSemBuff() >= 100], ['ps2', '10 mil por segundo', () => porSegSemBuff() >= 1e4], ['ps3', '1 milhão por segundo', () => porSegSemBuff() >= 1e6],
  ['c1', 'Primeira colheita', () => S.colheitas >= 1], ['c2', 'Mão de horta', () => S.colheitas >= 100], ['c3', 'Safra cheia', () => S.colheitas >= 1000],
  ['j1', 'Pegou a joaninha', () => S.joaninhas >= 1], ['j2', 'Sortudo', () => S.joaninhas >= 25], ['j3', 'Amigo das joaninhas', () => S.joaninhas >= 150],
  ['r1', 'Renasceu', () => S.renascimentos >= 1], ['r2', 'Cinco safras', () => S.renascimentos >= 5], ['ar1', 'Galho novo', () => S.arvore.length >= 5], ['ar2', 'Árvore frondosa', () => S.arvore.length >= 20],
].map(([id, nome, cond]) => ({ id, nome, cond }));
function checarFitas() { for (const f of FITAS) if (!S.fitas.includes(f.id) && f.cond()) { S.fitas.push(f.id); aviso('Fita: ' + f.nome); som('fita'); } }

// ---------- som ----------
let actx;
function som(tipo) {
  if (!S.som) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
    const notas = { toque: [520 + Math.random() * 180, 0.06, 'triangle'], compra: [660, 0.12, 'square'], colhe: [880, 0.16, 'triangle'], fita: [990, 0.3, 'sine'], joaninha: [1200, 0.25, 'sine'], planta: [330, 0.1, 'triangle'], bicho: [300 + Math.random() * 120, 0.09, 'sawtooth'] };
    const [f, d, w] = notas[tipo] || notas.toque;
    o.type = w; o.frequency.setValueAtTime(f, t);
    if (tipo !== 'toque') o.frequency.exponentialRampToValueAtTime(f * 1.5, t + d);
    g.gain.setValueAtTime(tipo === 'compra' || tipo === 'bicho' ? 0.04 : 0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + 0.02);
  } catch (e) {}
}
// fila de avisos: no máximo 3 na tela, os outros esperam a vez
const filaAvisos = [];
function mostraAviso(txt, longo) { const d = document.createElement('div'); d.className = 'aviso' + (longo ? ' longo' : ''); d.textContent = txt; const n = document.querySelectorAll('.aviso').length; d.style.top = `calc(22% + ${n * 64}px)`; document.body.appendChild(d); setTimeout(() => { d.remove(); if (filaAvisos.length) { const [t, l] = filaAvisos.shift(); mostraAviso(t, l); } }, longo ? 6000 : 2400); }
function aviso(txt, longo = false) { if (document.querySelectorAll('.aviso').length >= 3) { if (filaAvisos.length < 8) filaAvisos.push([txt, longo]); return; } mostraAviso(txt, longo); }

// ---------- mapa da fazenda ----------
// canteiros crescem em quadrados a partir do canto da casa: 2x2, 3x3, ... 8x8
const CAMPO = []; for (let r = 6; r <= 13; r++) for (let c = 6; c <= 13; c++) CAMPO.push([c + 0.5, r + 0.5]);
CAMPO.sort((a, b) => { const ka = Math.max(a[0], a[1]), kb = Math.max(b[0], b[1]); return ka - kb || (a[1] - b[1]) || (a[0] - b[0]); });
const PASTO = { x0: 15, x1: 19.2, y0: 6.2, y1: 18.2 };
const POMAR = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) POMAR.push([6.9 + i * 1.9, 16.4 + j * 1.75]);
// colmeias em fileira entre a roça e o pomar (antes ficavam escondidas atrás das árvores)
const COLMEIAS = []; for (let i = 0; i < 6; i++) COLMEIAS.push([7.3 + i * 1.15, 14.6]);
const SEDE = { casa: [3, 3], estufa: [[8.4, 2.2], [11.2, 2.2], [14.0, 2.2]], moinho: [[17.2, 2.4], [1.8, 8.2], [19.2, 3.8]], trator: [[6, 5.35], [6, 5.35], [6, 5.35]], cooperativa: [[2.4, 11.2]] };
// tratores andam de um lado para o outro na estrada acima da roça
const ROTA_TRATOR = { x0: 6.2, x1: 14.2, y: 5.35 };
const LIMITE = { pintinho: 14, galinha: 12, porco: 8, vaca: 7, pomar: POMAR.length, colmeia: COLMEIAS.length, estufa: 3, moinho: 3, trator: 3, cooperativa: 1 };
const MATA = []; { let sd = 7; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
  const tipo = anel => { const r = rnd(); if (anel === 0) return r < .3 ? 'mangueira' : r < .54 ? 'mata' : r < .7 ? 'araucaria' : r < .75 ? 'ipe' : r < .85 ? 'coqueiro' : 'mata_escura'; return r < .36 ? 'mata_escura' : r < .62 ? 'araucaria' : r < .82 ? 'mangueira' : r < .97 ? 'mata' : 'ipe'; };
  const add = (x, y, anel) => MATA.push([x, y, .8 + rnd() * .45, tipo(anel), anel]);
  for (let i = -1; i <= N; i += 1.3) { add(-1.4 - rnd() * 1.5, i + rnd() * .6, 0); add(i + rnd() * .6, N + 0.6 + rnd() * 1.5, 0); add(N + 0.6 + rnd() * 1.5, i + rnd() * .6, 0); }
  for (let anel = 1; anel <= 3; anel++) for (let i = -2 - anel * 2; i <= N + anel * 2; i += 1.5) { const o = anel * 2.1; add(-1.6 - o - rnd(), i + rnd() * .8, anel); add(i + rnd() * .8, N + 0.8 + o + rnd(), anel); add(N + 0.8 + o + rnd(), i + rnd() * .8, anel); }
  for (let i = 0; i <= N; i += 2.3) { const j = rnd() * .8; MATA.push([-0.5 - rnd() * .4, i + j, .8 + rnd() * .3, 'moita', -1]); MATA.push([i + j, N - 0.1 + rnd() * .4, .8 + rnd() * .3, 'moita', -1]); MATA.push([N - 0.1 + rnd() * .4, i + j, .8 + rnd() * .3, 'moita', -1]); } }
const FLORES = []; { let sd = 3; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280; const cores = ['#ff7eb6', '#fff', '#ffe14d', '#b48cff']; for (let i = 0; i < 40; i++) { const x = rnd() * N, y = rnd() * N; if (x > 5.5 && x < 14.5 && y > 5.5 && y < 14.5) continue; if (x > 14.5 && y > 5.8 && y < 14) continue; if (y > 14.5 && x > 6 && x < 14) continue; if (x < 5 && y < 5) continue; FLORES.push([x, y, cores[i % 4]]); } }

let bichos = [];
function montaBichos(compra = false) {
  const novos = [];
  for (const id of ['pintinho', 'galinha', 'porco', 'vaca']) {
    const q = Math.min(LIMITE[id], S.possui[id]);
    const antigos = bichos.filter(b => b.id === id);
    for (let i = 0; i < q; i++) novos.push(antigos[i] || { id, x: PASTO.x0 + Math.random() * (PASTO.x1 - PASTO.x0), y: PASTO.y0 + Math.random() * (PASTO.y1 - PASTO.y0), tx: 0, ty: 0, espera: Math.random() * 3, v: 1, pulo: 0, nasce: compra ? -1 : 1, fase: Math.random() * 9 });
  }
  bichos = novos;
}
function mexeBichos(dt) {
  const vel = { pintinho: 0.9, galinha: 0.6, porco: 0.4, vaca: 0.25 };
  for (const b of bichos) {
    b.pulo = Math.max(0, b.pulo - dt * 2);
    if (b.espera > 0) { b.espera -= dt; if (b.espera <= 0) { b.tx = Math.min(PASTO.x1, Math.max(PASTO.x0, b.x + (Math.random() - .5) * 3)); b.ty = Math.min(PASTO.y1, Math.max(PASTO.y0, b.y + (Math.random() - .5) * 3)); } continue; }
    const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy);
    if (d < 0.05) { b.espera = 1 + Math.random() * 4; continue; }
    const st = Math.min(d, vel[b.id] * dt); b.x += dx / d * st; b.y += dy / d * st;
    b.v = (dx - dy) >= 0 ? 1 : -1; // olha para a direção na tela
  }
}

// ---------- câmera ----------
const cv = $('tela'), c = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, zoom = 1, camX = 0, camY = 0;
function tamanho() {
  DPR = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  cv.width = W * DPR; cv.height = H * DPR;
}
function centraliza() { const g = Math.min(1, (S.possui.galinha + S.possui.porco + S.qtdCanteiros / 8) / 30); zoom = Math.max(H > W ? 0.66 : 0.55, Math.min(1.2, W / (420 + g * 300))); const [sx, sy] = proj(6.5 + g * 3.5, 6.5 + g * 3.5); camX += W / 2 - sx; camY += H * 0.54 - sy; }
const proj = (x, y) => [(x - y) * TW / 2 * zoom + camX, (x + y) * TH / 2 * zoom + camY];
function limitaCam() { const [cx, cy] = proj(N / 2, N / 2); const mx = N * TW / 2 * zoom * 0.7, my = N * TH / 2 * zoom * 0.9; if (cx < W / 2 - mx) camX += W / 2 - mx - cx; if (cx > W / 2 + mx) camX -= cx - W / 2 - mx; if (cy < H / 2 - my) camY += H / 2 - my - cy; if (cy > H / 2 + my) camY -= cy - H / 2 - my; }
function zoomEm(f, px = W / 2, py = H / 2) { const z0 = zoom; zoom = Math.min(1.9, Math.max(0.5, zoom * f)); const k = zoom / z0; camX = px - (px - camX) * k; camY = py - (py - camY) * k; limitaCam(); }
$('zMais').onclick = () => zoomEm(1.2); $('zMenos').onclick = () => zoomEm(1 / 1.2);
addEventListener('resize', () => { const cx = W / 2, cy = H / 2; tamanho(); camX += W / 2 - cx; camY += H / 2 - cy; limitaCam(); });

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
function voar(wx, wy, atraso) { const [px, py] = proj(wx, wy); const r = $('hudMoedas').getBoundingClientRect(); voo.push({ x0: px, y0: py - 24 * zoom, x1: r.left + 26, y1: r.top + r.height / 2, t: -atraso }); if (voo.length > 80) voo.shift(); }
function pulsaMoedas() { const el = $('hudMoedas'); el.classList.remove('pulsa'); void el.offsetWidth; el.classList.add('pulsa'); }
function flutua(wx, wy, txt, cor, alto = 30, leve = false) { flut.push({ wx, wy, txt, cor: cor || '#fff', t: 0, alto, leve }); if (flut.length > 60) flut.shift(); }

// ---------- canteiros ----------
const semente = id => E.SEMENTES.find(s => s.id === id);
const custoSemente = s => Math.ceil(Math.max(s.minimo, porSegSemBuff() * s.custoSeg));
const recompSemente = s => Math.max(s.minRecomp, porSegSemBuff() * s.recompSeg) * multColheita();
function estadoCanteiro(i) {
  const k = S.canteiros[i];
  if (!k || !k.s) return { vazio: true };
  const s = semente(k.s), dur = s.tempo / velCresc();
  const passou = (Date.now() - k.em) / 1000 + (k.rega || 0);
  return { s, dur, passou, pronto: passou >= dur, frac: Math.min(1, passou / dur) };
}
function colher(i, silencioso) {
  const st = estadoCanteiro(i); if (!st.pronto) return 0;
  const s = st.s, v = recompSemente(s);
  ganhar(v); S.colheitas++; S.canteiros[i] = null; if (!S.albumS.includes(s.id)) S.albumS.push(s.id);
  if (s.efeito === 'pamonha') addBuff({ id: 'pamonha', nome: `Pamonha: toque x${tem('m5') ? 6 : 3}`, toque: tem('m5') ? 6 : 3, fim: Date.now() + 60000 });
  if (s.efeito === 'sol') addBuff({ id: 'sol-g', nome: 'Girassol: produção x2', mult: 2, fim: Date.now() + 600000 });
  const [x, y] = CAMPO[i]; pulos.push({ wx: x, wy: y, id: s.id, t: 0 }); if (silencioso) voar(x, y, voo.length * 0.035); else { flutua(x, y, '+' + fmt(v), '#ffe14d', 40); voar(x, y, 0); som('colhe'); }
  return v;
}
function plantar(i, sid) {
  const s = semente(sid), custo = custoSemente(s);
  if (nivel() < s.nivel || S.saldo < custo || !estadoCanteiro(i).vazio) return false;
  S.saldo -= custo; S.canteiros[i] = { s: sid, em: S.buffs.some(b => b.id === 'adubo') ? Date.now() - 1e10 : Date.now(), rega: 0 }; S.ultSemente = sid; return true;
}
$('btColher').onclick = () => { let n = 0, tot = 0; for (let i = 0; i < S.qtdCanteiros; i++) { const v = colher(i, true); if (v) { n++; tot += v; } } if (n) { som('colhe'); aviso(`Colheu ${n}: +${fmt(tot)}`); } else aviso('Nada pronto ainda'); };
// semente liberada que o jogador ainda não viu no seletor deixa o ⇄ dourado
const vistas = () => { try { return JSON.parse(localStorage.getItem('sitiozinho.vistas') || '[]'); } catch (e) { return []; } };
$('btTroca').onclick = ev => { ev.stopPropagation(); localStorage.setItem('sitiozinho.vistas', JSON.stringify(E.SEMENTES.filter(x => nivel() >= x.nivel).map(x => x.id))); abreSementes(-1); };
$('btPlantar').onclick = () => {
  const sid = S.ultSemente; let n = 0;
  for (let i = 0; i < S.qtdCanteiros; i++) if (estadoCanteiro(i).vazio && plantar(i, sid)) n++;
  if (n) { som('planta'); aviso(`Plantou ${n} de ${semente(sid).nome.toLowerCase()}`); } else if ([...Array(S.qtdCanteiros).keys()].some(i => estadoCanteiro(i).vazio)) abreSementes(-1); else aviso('Todos os canteiros estão plantados');
};
let canteiroSel = -1;
function abreSementes(i) {
  canteiroSel = i; const nv = nivel();
  $('listaSementes').innerHTML = (i < 0 ? `<p class="dica"><b>${[...Array(S.qtdCanteiros).keys()].some(k => estadoCanteiro(k).vazio) ? 'Plantar em todos os canteiros vazios.' : 'Escolha a semente do botão Plantar.'}</b></p>` : '') + E.SEMENTES.map(s => {
    const cst = custoSemente(s), ok = nv >= s.nivel, pode = ok && S.saldo >= cst, falta = ok && !pode ? ` <b class="falta">Faltam ${fmt(cst - S.saldo)} moedas.</b>` : '';
    return `<button class="item ${pode ? 'pode' : ''}" data-s="${s.id}" ${ok ? '' : 'disabled'}><canvas data-ic="${s.id}"></canvas><span><span class="nome">${s.nome}${s.id === S.ultSemente ? ' <small class="tag">atual</small>' : ''}</span><span class="sub">${ok ? `${fmtT(s.tempo / velCresc())} · colhe ~${fmt(recompSemente(s))}. ${s.desc}${falta}` : `Libera no nível ${s.nivel}`}</span></span><span class="preco"><img class="pxi mini" src="img/moeda.png" alt="">${fmt(cst)}</span></button>`;
  }).join('');
  $('listaSementes').querySelectorAll('canvas[data-ic]').forEach(k => icone(k, k.dataset.ic, !!k.dataset.sil));
  $('dlgSemente').showModal();
}
$('listaSementes').addEventListener('click', ev => {
  const b = ev.target.closest('[data-s]'); if (!b || b.disabled) return;
  const sid = b.dataset.s; let n = 0;
  if (canteiroSel >= 0) n = plantar(canteiroSel, sid) ? 1 : 0;
  else for (let i = 0; i < S.qtdCanteiros; i++) if (estadoCanteiro(i).vazio && plantar(i, sid)) n++;
  S.ultSemente = sid; if (n) som('planta'); else if (S.saldo < custoSemente(semente(sid))) aviso(`${semente(sid).nome} escolhido. Planta quando juntar ${fmt(custoSemente(semente(sid)))} moedas.`); else if (canteiroSel < 0) aviso(`${semente(sid).nome} escolhido para Plantar`);
  $('dlgSemente').close(); contadores();
});

// ---------- buffs ----------
function addBuff(b) { S.buffs = S.buffs.filter(x => x.id !== b.id); S.buffs.push(b); }
function desenhaBuffs() { const ag = Date.now(); let h; const ic = { 'sol-g': 'girassol', pamonha: 'milho', 'sol-j': 'joaninha', mutirao: 'joaninha', ouro: 'joaninha', adubo: 'broto', freguesia: 'i_cesto' }; h = S.buffs.map(b => `<span class="buff" title="${b.nome}"><img class="pxi" src="img/${ic[b.id] || 'moeda'}.png" alt=""><span class="bn">${b.nome}</span><span class="bc">${(b.nome.match(/x\d+/) || [''])[0]}</span> · ${fmtT((b.fim - ag) / 1000)}</span>`).join(''); h = cardEncomenda() + h; if ($('buffs')._h !== h) { $('buffs').innerHTML = h; $('buffs')._h = h; } }

// ---------- joaninha ----------
let proxJoaninha = Date.now() + 25000;
function agendaJoaninha() { let f = 1; if (tem('s1')) f *= 1.2; if (tem('s4')) f *= 1.3; if (tem('c5')) f *= 1.2; proxJoaninha = Date.now() + (E.JOANINHA.minSeg + Math.random() * (E.JOANINHA.maxSeg - E.JOANINHA.minSeg)) * 1000 / f; }
function soltaJoaninha() { joaninha = { ouro: Math.random() < 0.07, t: 0, dur: E.JOANINHA.fica * (tem('s3') ? 2 : 1), x0: 0.15 + Math.random() * 0.7, y0: 0.25 + Math.random() * 0.4, fx: 0.5 + Math.random(), fy: 0.7 + Math.random() }; som('joaninha'); }
function pegaJoaninha(forcar) {
  const ouro = forcar === 'ouro' || (!forcar && joaninha && joaninha.ouro);
  S.joaninhas++; som('joaninha'); joaninha = null;
  const tot = E.EFEITOS_JOANINHA.reduce((a, e) => a + e.peso, 0); let r = Math.random() * tot;
  const e = ouro ? { id: 'ouro' } : (E.EFEITOS_JOANINHA.find(x => x.id === forcar) || E.EFEITOS_JOANINHA.find(x => (r -= x.peso) < 0) || E.EFEITOS_JOANINHA[0]);
  if (!S.tiposJoaninha.includes(e.id)) S.tiposJoaninha.push(e.id);
  const dm = tem('s2') ? 1.5 : 1;
  if (e.id === 'ouro') { const v = Math.min(S.saldo * 0.3, porSegSemBuff() * 2700) + 50; ganhar(v); addBuff({ id: 'ouro', nome: 'Joaninha dourada: produção x15', mult: 15, fim: Date.now() + 20000 * dm }); avisoLongo(`Joaninha dourada! +${fmt(v)} e produção x15`); return; }
  if (e.id === 'adubo') { let n = 0; S.canteiros.forEach((c, i) => { if (c && !estadoCanteiro(i).pronto) { c.em = Date.now() - 1e10; n++; } }); aviso(n ? `${e.nome} ${n} canteiro${n > 1 ? 's' : ''} pronto${n > 1 ? 's' : ''}!` : `${e.nome} Plante e tudo cresce na hora!`); if (!n) addBuff({ id: 'adubo', nome: 'Adubo: próximas plantas prontas', fim: Date.now() + 30000 }); return; }
  if (e.id === 'farta') { const v = Math.min(S.saldo * 0.15, porSegSemBuff() * 900) + 13; ganhar(v); aviso(`${e.nome} +${fmt(v)}`); }
  else if (e.id === 'sol') { addBuff({ id: 'sol-j', nome: 'Sol forte: produção x7', mult: e.mult, fim: Date.now() + e.dur * 1000 * dm }); aviso(e.nome + ' Produção x7'); }
  else if (e.id === 'mutirao') { addBuff({ id: 'mutirao', nome: 'Mutirão: toque x30', toque: e.toque, fim: Date.now() + e.dur * 1000 * dm * (tem('m3') ? 2 : 1) }); aviso(e.nome + ' Toque x30: toque nos bichos!'); }
  else { aviso(e.nome + ' Pegue as moedas!'); const fim = Date.now() + e.dur * 1000 * dm; const solta = () => { if (Date.now() > fim) return; moedasCai.push({ x: 20 + Math.random() * (W - 40), y: -20, vy: 120 + Math.random() * 80 }); setTimeout(solta, 280); }; solta(); }
}

// ---------- desenho ----------
let tempo = 0, prontos = 0;
function desenha() {
  c.setTransform(DPR, 0, 0, DPR, 0, 0); c.imageSmoothingEnabled = false;
  c.fillStyle = "#2e6d1b"; c.fillRect(0, 0, W, H);
  const s = zoom; alvos = []; const spr = DES.spr, cx = DES.caixaSpr;
  // chão pronto numa imagem só (grama, rio, caminho)
  const ch = chao();
  if (ch) c.drawImage(ch.cv, camX - ch.ox * s, camY - ch.oy * s, ch.cv.width * s, ch.cv.height * s);
  // brilho da água
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = Math.max(1, 1.5 * s);
  for (let i = 0; i < 9; i++) { const k = ((tempo * 0.04 + i / 9) % 1) * (N + 10) - 5; const [x1, y1] = proj(k, -3 + (i % 2) * 0.9); c.globalAlpha = 0.5 + 0.5 * Math.sin(tempo * 2 + i); c.beginPath(); c.moveTo(x1 - 6 * s, y1); c.lineTo(x1 + 6 * s, y1 + 3 * s); c.stroke(); }
  c.globalAlpha = 1;
  const somb = (px, py, rx) => { c.fillStyle = 'rgba(20,40,10,.22)'; c.beginPath(); c.ellipse(px, py, rx * s, rx * 0.45 * s, 0, 0, 7); c.fill(); };
  // itens ordenados por profundidade
  const itens = [];
  MATA.forEach(([x, y, k, n, anel], i) => itens.push({ d: x + y, f: () => { const [px, py] = proj(x, y); if (px < -90 * s || px > W + 90 * s || py < -20 || py > H + 160 * s) return; if (anel >= 0) somb(px, py, 18 * k); spr(c, anel >= 2 ? n + '_e' : n, px, py, s, k * (n === 'ipe' ? 0.8 : 0.95), i % 2 === 1); } }));
  FLORES.forEach(([x, y, cor], i) => itens.push({ d: x + y - 0.5, f: () => { const [px, py] = proj(x, y); if (i % 4 === 0) { spr(c, 'arbusto', px, py, s); return; } const q = Math.max(1, Math.round(2 * s)); c.fillStyle = cor; c.fillRect(px - q, py - 2 * q, q * 2, q * 2); c.fillRect(px + 3 * q, py - q, q * 2, q * 2); c.fillRect(px - 4 * q, py, q * 2, q * 2); c.fillStyle = '#ffe14d'; c.fillRect(px - q / 2, py - 1.5 * q, q, q); } }));
  // cerca do pasto
  const cantos = [[PASTO.x0 - .3, PASTO.y0 - .3], [PASTO.x1 + .3, PASTO.y0 - .3], [PASTO.x1 + .3, PASTO.y1 + .3], [PASTO.x0 - .3, PASTO.y1 + .3]];
  for (let k = 0; k < 4; k++) { const [ax, ay] = cantos[k], [bx, by] = cantos[(k + 1) % 4]; const n = Math.round(Math.hypot(bx - ax, by - ay) / 0.9); for (let i = 0; i < n; i++) { if (k === 3 && i === Math.floor(n / 2)) continue; const mx = ax + (bx - ax) * (i + .5) / n, my = ay + (by - ay) * (i + .5) / n; itens.push({ d: mx + my, f: () => { const [px, py] = proj(mx, my); spr(c, 'cerca', px, py, s, 1, k % 2 === 0); } }); } }
  // canteiros
  prontos = 0;
  for (let i = 0; i < S.qtdCanteiros; i++) {
    const [x, y] = CAMPO[i], st = estadoCanteiro(i); if (st.pronto) prontos++;
    itens.push({ d: x + y - 0.9, f: () => { const [px, py] = proj(x, y); spr(c, 'terra', px, py, s); alvos.push({ x0: px - 30 * s, x1: px + 30 * s, y0: py - 28 * s, y1: py + 16 * s, tipo: 'canteiro', i }); } });
    if (!st.vazio) itens.push({ d: x + y, f: () => { const [px, py] = proj(x, y);
      if (st.frac < 0.55) spr(c, 'broto', px, py, s, 0.7 + st.frac * 0.6);
      else { const bal = st.pronto ? 1 + Math.sin(tempo * 3 + i) * 0.025 : 0.75 + st.frac * 0.2; if (!st.pronto) c.globalAlpha = 0.9; spr(c, st.s.id, px, py, s, bal); c.globalAlpha = 1; }
      if (st.pronto) D.brilho(c, px, py, s, tempo + i); } });
  }
  // canteiro para arar
  if (S.qtdCanteiros < E.CANTEIRO.max) { const [x, y] = CAMPO[S.qtdCanteiros]; itens.push({ d: x + y, f: () => { const [px, py] = proj(x, y); const pul = 1 + Math.sin(tempo * 4) * 0.04; DES.losango(c, px, py, TW / 2 * s * .84 * pul, TH / 2 * s * .84 * pul); c.fillStyle = 'rgba(255,255,255,.18)'; c.fill(); c.setLineDash([5 * s, 4 * s]); c.strokeStyle = '#fff'; c.lineWidth = 2 * s; c.stroke(); c.setLineDash([]); c.fillStyle = '#fff'; c.strokeStyle = '#3b6d12'; c.lineWidth = 3 * s; c.font = `800 ${20 * s}px "Baloo 2", Nunito`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('+', px, py - 4 * s); c.fillText('+', px, py - 4 * s); { const t2 = fmt(custoArar()); c.font = `800 ${Math.max(10, 11 * s)}px "Baloo 2", Nunito`; c.lineWidth = 3; c.strokeStyle = '#3b2412'; c.fillStyle = S.saldo >= custoArar() ? '#ffe14d' : '#ffb3a6'; c.strokeText(t2, px, py + 10 * s); c.fillText(t2, px, py + 10 * s); } alvos.push({ x0: px - 28 * s, x1: px + 28 * s, y0: py - 14 * s, y1: py + 14 * s, tipo: 'arar' }); } }); }
  // enfeites fixos: cerejeiras, poço, espantalho
  for (const [x, y] of [[1.2, 5.6], [5.6, 1.2]]) itens.push({ d: x + y, f: () => { const [px, py] = proj(x, y); somb(px, py, 16); spr(c, 'cerejeira', px, py, s, 1, x > y); alvos.push({ ...cx('cerejeira', px, py, s), tipo: 'casa', x, y }); } });
  for (const [n, x, y] of [['poco', 1.1, 3.4], ['espantalho', 5.3, 14.2]]) itens.push({ d: x + y, f: () => { const [px, py] = proj(x, y); spr(c, n, px, py, s); alvos.push({ ...cx(n, px, py, s), tipo: 'casa', x, y }); } });
  // casa (sempre)
  { const [x, y] = SEDE.casa; itens.push({ d: x + y, f: () => { const [px, py] = proj(x, y); spr(c, 'casa', px, py, s); fumaca(px + 14 * s, py - 122 * s, s); alvos.push({ ...cx('casa', px, py, s, 1, .4), tipo: 'casa', x, y }); } }); }
  // construções e árvores compradas
  const lugar = (id, pos) => { const q = Math.min(LIMITE[id], S.possui[id]); for (let i = 0; i < q; i++) { let [x, y] = pos[i]; let vira = i % 2 === 1; if (id === 'trator') { const L = ROTA_TRATOR.x1 - ROTA_TRATOR.x0, u = (tempo * 0.55 + i * L * 2 / 3) % (2 * L); x = ROTA_TRATOR.x0 + (u < L ? u : 2 * L - u); y = ROTA_TRATOR.y - (i % 2) * 0.5; vira = u >= L; } itens.push({ d: x + y, f: () => { const [px, py] = proj(x, y); if (id === 'pomar' || id === 'colmeia' || id === 'trator') somb(px, py, id === 'pomar' ? 16 : 12); const bal = id === 'pomar' ? 1 + Math.sin(tempo * 1.5 + i) * 0.012 : 1; if (id === 'moinho') { spr(c, 'torre', px, py, s); pas(px - 5 * 1.3 * s, py - 57.5 * 1.3 * s, s, tempo * 1.6 + i); } else spr(c, id, px, py, s, bal, vira); alvos.push({ ...cx(id, px, py, s), tipo: 'prod', id, x, y }); } }); } };
  lugar('pomar', POMAR); lugar('colmeia', COLMEIAS);
  for (const id of ['estufa', 'moinho', 'trator', 'cooperativa']) lugar(id, SEDE[id]);
  for (const b of bichos) if (b.nasce !== -1) itens.push({ d: b.x + b.y, f: () => { const [px, py] = proj(b.x, b.y); const kn = b.nasce >= 1 ? 1 : 1 + 2.7 * Math.pow(b.nasce - 1, 3) + 1.7 * Math.pow(b.nasce - 1, 2); const pulo = Math.sin(b.pulo * Math.PI) * 14 * s; const passo = Math.abs(Math.sin((tempo + b.fase) * 8)) * (b.espera > 0 ? 0 : 1.5) * s; somb(px, py, { pintinho: 6, galinha: 8, porco: 11, vaca: 14 }[b.id]); spr(c, b.id, px, py - pulo - passo, s, Math.max(0.01, kn), b.v < 0); alvos.push({ ...cx(b.id, px, py - pulo, s, 1, .5), tipo: 'bicho', b }); } });
  itens.sort((a, b) => a.d - b.d); for (const it of itens) it.f();
  for (const p of poofs) { const [px, py] = proj(p.wx, p.wy); for (let k = 0; k < 8; k++) { const a = k * 0.785, r = (8 + p.t * 34) * s, q = (10 - p.t * 7) * s; c.globalAlpha = 1 - p.t; c.fillStyle = k % 2 ? '#ffffff' : '#fff2c4'; c.fillRect(px + Math.cos(a) * r - q / 2, py - 18 * s + Math.sin(a) * r * 0.6 - q / 2, q, q); } } c.globalAlpha = 1;
  for (const p of pulos) { const [px, py] = proj(p.wx, p.wy); c.globalAlpha = 1 - p.t * p.t; spr(c, p.id, px, py - Math.sin(p.t * Math.PI) * 40 * s - p.t * 20 * s, s, 1 + p.t * 0.3); } c.globalAlpha = 1;
  // sombra de nuvens passando
  for (const n of nuvens) { const [px, py] = proj(n.x, n.y); c.fillStyle = 'rgba(10,40,0,.08)'; c.beginPath(); c.ellipse(px, py, n.r * 70 * s, n.r * 32 * s, 0, 0, 7); c.ellipse(px + n.r * 40 * s, py + 10 * s, n.r * 50 * s, n.r * 24 * s, 0, 0, 7); c.fill(); }
  // passarinhos
  c.fillStyle = '#3b2412'; for (const p of passaros) { const b = Math.sin(tempo * 14 + p.fase) > 0 ? 1 : 0, q = 2; const x = Math.round(p.x), y = Math.round(p.y + Math.sin(tempo * 2 + p.fase) * 4); c.fillRect(x - 3 * q, y - b * q, 2 * q, q); c.fillRect(x - q, y, 2 * q, q); c.fillRect(x + q, y - b * q, 2 * q, q); }
  noite();
  // flutuantes
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const f of flut) { const [px, py] = proj(f.wx, f.wy); const a = (1 - f.t) * (f.leve ? 0.75 : 1); c.globalAlpha = Math.max(0, a); c.font = `800 ${Math.max(f.leve ? 12 : 14, (f.leve ? 15 : 20) * s)}px "Baloo 2", Nunito`; c.lineWidth = 4; c.strokeStyle = '#3b2412'; const yy = py - f.alto * s - f.t * 50; c.strokeText(f.txt, px, yy); c.fillStyle = f.cor; c.fillText(f.txt, px, yy); c.globalAlpha = 1; }
  // joaninha (na tela)
  if (joaninha) { const j = joaninha, jx = W * (j.x0 + Math.sin(j.t * j.fx) * 0.18), jy = H * (j.y0 + Math.sin(j.t * j.fy * 1.3) * 0.12); const sc = Math.max(2, zoom * 2.2); const al = Math.max(0, Math.min(1, j.t * 2, (j.dur - j.t) * 2));
    c.save(); c.globalAlpha = al; c.translate(jx, jy);
    // raios dourados girando
    c.save(); c.rotate(tempo * 0.8); c.fillStyle = 'rgba(255,244,170,.85)'; for (let k = 0; k < 10; k++) { c.rotate(Math.PI / 5); c.beginPath(); c.moveTo(0, 0); c.lineTo(-9, -64); c.lineTo(9, -64); c.fill(); } c.restore();
    { const r = 30 + Math.sin(tempo * 6) * 2; c.fillStyle = '#3b2412'; c.beginPath(); c.arc(0, 0, r + 3, 0, 7); c.fill(); c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.fillStyle = '#fff3a8'; c.beginPath(); c.arc(-6, -8, r * 0.55, 0, 7); c.fill(); }
    const g = c.createRadialGradient(0, 0, 4, 0, 0, 44); g.addColorStop(0, 'rgba(255,250,200,.95)'); g.addColorStop(1, 'rgba(255,220,80,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 44 + Math.sin(tempo * 6) * 4, 0, 7); c.fill();
    c.rotate(Math.sin(tempo * 6) * 0.2); if (j.ouro) c.filter = 'sepia(1) saturate(5) hue-rotate(-12deg) brightness(1.3)'; spr(c, 'joaninha', 0, 0, sc); c.filter = 'none'; c.restore();
    // brilhinhos
    for (let k = 0; k < 5; k++) { const a = tempo * 2 + k * 1.26, r = 34 + Math.sin(tempo * 3 + k) * 8; const q = 3 + (k % 2) * 2; c.globalAlpha = al * (0.5 + 0.5 * Math.sin(tempo * 7 + k)); c.fillStyle = '#fff'; c.fillRect(jx + Math.cos(a) * r - q / 2, jy + Math.sin(a) * r - q / 2, q, q); }
    c.globalAlpha = 1; alvos.push({ x0: jx - 40, x1: jx + 40, y0: jy - 40, y1: jy + 40, tipo: 'joaninha' }); }
  for (const f of faiscas) { c.globalAlpha = 1 - f.t; c.fillStyle = f.cor; const q = 4 * (1 - f.t * 0.5); c.fillRect(f.x - q / 2, f.y - q / 2, q, q); } c.globalAlpha = 1;
  for (const m of voo) { if (m.t < 0) continue; const k = m.t * m.t * (3 - 2 * m.t), x = m.x0 + (m.x1 - m.x0) * k, y = m.y0 + (m.y1 - m.y0) * k - Math.sin(m.t * Math.PI) * 70; spr(c, 'moeda', x, y, 1.1 - m.t * 0.3); }
  for (const m of moedasCai) { spr(c, 'moeda', m.x, m.y, 1.4); alvos.push({ x0: m.x - 24, x1: m.x + 24, y0: m.y - 24, y1: m.y + 24, tipo: 'moeda', m }); }
}
// dia e noite: um ciclo a cada 7 minutos, no relógio real
const CICLO = 420;
const VAGA = []; { let sd = 11; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 12; i++) VAGA.push({ x: [0.2, N - 0.6, 7][i % 3] + rnd() * (i % 3 === 2 ? 7 : 1.2), y: i % 3 === 2 ? N - 1.2 - rnd() * 3 : 2 + rnd() * (N - 4), f: rnd() * 6.28 }); for (let i = 0; i < 8; i++) VAGA.push({ x: 3 + rnd() * 11, y: 3 + rnd() * 11, f: rnd() * 6.28 }); }
const vagaPegos = new Map(); let avisouNoite = -1;
function luzDoDia() { const u = (Date.now() / 1000 % CICLO) / CICLO; const sm = v => v * v * (3 - 2 * v);
  const n = u < .58 ? 0 : u < .68 ? sm((u - .58) / .1) : u < .9 ? 1 : sm(1 - (u - .9) / .1);
  const q = u > .52 && u < .7 ? Math.sin(Math.PI * (u - .52) / .18) : u > .88 ? Math.sin(Math.PI * (u - .88) / .12) * .6 : 0;
  return { n, q, id: Math.floor(Date.now() / 1000 / CICLO) }; }
function noite() { const L = luzDoDia(), s = zoom; if (L.n < 0.01 && L.q < 0.01) return;
  c.save();
  if (L.q > 0.01) { c.globalCompositeOperation = 'overlay'; c.fillStyle = `rgba(255,120,40,${L.q * 0.42})`; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgba(255,200,170,${L.q * 0.25})`; c.fillRect(0, 0, W, H); }
  if (L.n > 0.01) { c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgba(34,44,118,${L.n * 0.8})`; c.fillRect(0, 0, W, H); }
  // luzes: janelas da casa, estufas e cooperativa
  c.globalCompositeOperation = 'lighter';
  const luz = (x, y, r, a, cor) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${cor},${a})`); g.addColorStop(1, `rgba(${cor},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  const a = L.n * (0.85 + Math.sin(tempo * 3) * 0.05);
  { const [px, py] = proj(...SEDE.casa); for (const [dx, dy] of [[-45, -32], [-17, -32]]) { luz(px + dx * s, py + dy * s, 34 * s, a * .75, '255,200,110'); c.fillStyle = `rgba(255,214,120,${a * .55})`; c.fillRect(px + (dx - 6) * s, py + (dy - 6) * s, 12 * s, 11 * s); } luz(px + 36 * s, py - 34 * s, 30 * s, a * .45, '255,190,100'); luz(px, py - 30 * s, 110 * s, a * .22, '255,170,90'); }
  for (let i = 0; i < Math.min(3, S.possui.estufa); i++) { const [px, py] = proj(...SEDE.estufa[i]); luz(px, py - 36 * s, 80 * s, a * .35, '190,255,150'); }
  if (S.possui.cooperativa) { const [px, py] = proj(...SEDE.cooperativa[0]); luz(px, py - 40 * s, 90 * s, a * .3, '255,196,110'); }
  { const [px, py] = proj(1.1, 3.4); luz(px, py - 50 * s, 60 * s, a * .4, '255,210,140'); }
  // vaga-lumes: tocáveis à noite
  if (L.n > 0.6) { if (avisouNoite !== L.id) { avisouNoite = L.id; aviso('Anoiteceu! Toque nos vaga-lumes'); }
    VAGA.forEach((v, i) => { if (vagaPegos.get(i) === L.id) return; const [px, py] = proj(v.x + Math.sin(tempo * .7 + v.f) * .6, v.y + Math.cos(tempo * .5 + v.f) * .6); const y = py - 26 * s - Math.sin(tempo * 1.3 + v.f) * 10 * s; const pisca = 0.6 + 0.4 * Math.sin(tempo * 5 + v.f * 3);
      luz(px, y, 22 * s + 6, (L.n - .5) * 1.6 * pisca, '230,255,120'); c.fillStyle = `rgba(255,255,200,${pisca})`; const q = Math.max(3, 4 * s); c.fillRect(px - q / 2, y - q / 2, q, q);
      alvos.push({ x0: px - 30, x1: px + 30, y0: y - 30, y1: y + 30, tipo: 'vagalume', i, id: L.id, px, py: y }); }); }
  c.restore(); }
// pás do moinho (desenhadas em pixel, giram sempre)
function pas(x, y, s, a) { const q = Math.max(1, Math.round(2 * s)); c.save(); c.translate(x, y); c.scale(0.8, 1); c.rotate(a);
  for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.fillStyle = '#4a2a12'; c.fillRect(-q, -q, q * 2, -52 * s); c.fillStyle = '#f3ead6'; c.fillRect(q, -12 * s, 12 * s, -38 * s); c.fillStyle = '#8a5a2e'; for (let t = 0; t < 5; t++) c.fillRect(q, -12 * s - t * 9 * s, 12 * s, q); c.fillRect(q + 11 * s, -12 * s, q, -38 * s); }
  c.fillStyle = '#3b2412'; c.beginPath(); c.arc(0, 0, 5 * s, 0, 7); c.fill(); c.fillStyle = '#c98a4b'; c.beginPath(); c.arc(0, 0, 3 * s, 0, 7); c.fill(); c.restore(); }
// fumaça da chaminé
function fumaca(x, y, s) { for (let k = 0; k < 3; k++) { const f = ((tempo * 0.35 + k / 3) % 1); c.globalAlpha = 0.55 * (1 - f); c.fillStyle = '#f4f1ea'; const r = (3 + f * 6) * s; c.fillRect(Math.round(x + f * 10 * s - r), Math.round(y - f * 34 * s - r), r * 2, r * 2); } c.globalAlpha = 1; }
// chão desenhado uma vez numa imagem grande
let chaoCache = null;
function chao() {
  if (chaoCache) return chaoCache;
  if (!DES.carregado()) return null;
  const M = 9, ox = (N + 2 * M) * 32 + 32, oy = M * 16 + 48; const cv2 = document.createElement('canvas'); cv2.width = ox * 2; cv2.height = (N + M) * 32 + oy + 40;
  const g = cv2.getContext('2d'); g.imageSmoothingEnabled = false;
  const gr = document.createElement('canvas'); gr.width = gr.height = 64; { const q = gr.getContext('2d'); if (DES.IMG.grama.naturalWidth) q.drawImage(DES.IMG.grama, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.3; q.fillStyle = '#66c63e'; q.fillRect(0, 0, 64, 64); }
  const gr2 = document.createElement('canvas'); gr2.width = gr2.height = 64; { const q = gr2.getContext('2d'); q.drawImage(gr, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.07; q.fillStyle = '#143d05'; q.fillRect(0, 0, 64, 64); }
  const caminho = new Set(['4,4', '4,3', '5,4', '5,5']); for (let x = 5; x <= 14; x++) caminho.add(x + ',5');
  for (let y = -M; y < N + M; y++) for (let x = -M; x < N + M; x++) {
    const px = (x - y) * 32 + ox, py = (x + y + 1) * 16 + oy;
    const n = y <= -3 && y >= -4 ? 'agua' : caminho.has(x + ',' + y) ? 'caminho' : 'grama';
    const im = n === 'grama' ? ((x + y) & 1 ? gr2 : gr) : DES.IMG[n]; if (im.width) g.drawImage(im, px - 32, py - 39, 64, 64);
  }
  chaoCache = { cv: cv2, ox, oy }; return chaoCache;
}

// ---------- toque e arraste ----------
const toques = new Map(); let arrastou = false, pinca = 0;
cv.addEventListener('pointerdown', ev => { try { cv.setPointerCapture(ev.pointerId); } catch (e) {} toques.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY }); arrastou = false; if (toques.size === 2) { const [a, b] = [...toques.values()]; pinca = Math.hypot(a.x - b.x, a.y - b.y); } });
cv.addEventListener('pointermove', ev => {
  const t = toques.get(ev.pointerId); if (!t) return;
  if (toques.size === 2) { t.x = ev.clientX; t.y = ev.clientY; const [a, b] = [...toques.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinca) zoomEm(d / pinca, (a.x + b.x) / 2, (a.y + b.y) / 2); pinca = d; arrastou = true; return; }
  const dx = ev.clientX - t.x, dy = ev.clientY - t.y; t.x = ev.clientX; t.y = ev.clientY;
  if (Math.hypot(t.x - t.x0, t.y - t.y0) > 10) arrastou = true;
  if (arrastou) { camX += dx; camY += dy; limitaCam(); cv.style.cursor = 'grabbing'; }
});
const solta = ev => { const t = toques.get(ev.pointerId); toques.delete(ev.pointerId); cv.style.cursor = 'grab'; if (toques.size < 2) pinca = 0; if (t && !arrastou && ev.type === 'pointerup') tocar(ev.clientX, ev.clientY); };
cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
cv.addEventListener('wheel', ev => { ev.preventDefault(); zoomEm(ev.deltaY < 0 ? 1.1 : 1 / 1.1, ev.clientX, ev.clientY); }, { passive: false });

function ganhaToque(wx, wy) { const v = valorToque(); ganhar(v); S.toques++; flutua(wx, wy, '+' + fmt(v)); return v; }
function tocar(x, y) {
  desenha(); // garante caixas de toque atualizadas com a câmera atual
  let alvo = null; for (let i = alvos.length - 1; i >= 0; i--) { const a = alvos[i]; if (x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1) { alvo = a; break; } }
  if (!alvo) return;
  faisca(x, y);
  if (!S.dicaVista) { S.dicaVista = true; $('dicaIni').hidden = true; }
  if (alvo.tipo === 'joaninha') return pegaJoaninha();
  if (alvo.tipo === 'vagalume') { vagaPegos.set(alvo.i, alvo.id); const v = porSegSemBuff() * 30 + 5; ganhar(v); faisca(alvo.px, alvo.py); for (let k = 0; k < 3; k++) faisca(alvo.px + (k - 1) * 14, alvo.py - 6); aviso('Vaga-lume! +' + fmt(v)); som('colhe'); return; }
  if (alvo.tipo === 'moeda') { const v = porSegSemBuff() * 30 + 10; ganhar(v); moedasCai = moedasCai.filter(m => m !== alvo.m); aviso('+' + fmt(v)); som('colhe'); return; }
  if (alvo.tipo === 'bicho') { alvo.b.pulo = 1; ganhaToque(alvo.b.x, alvo.b.y); som('bicho'); return; }
  if (alvo.tipo === 'casa' || alvo.tipo === 'prod') { ganhaToque(alvo.x, alvo.y); som('toque'); return; }
  if (alvo.tipo === 'arar') { const cst = custoArar(); if (S.saldo >= cst) { S.saldo -= cst; S.qtdCanteiros++; som('compra'); aviso('Canteiro arado!'); } else aviso(`Arar custa ${fmt(cst)}`); return; }
  if (alvo.tipo === 'canteiro') {
    const i = alvo.i, st = estadoCanteiro(i), [wx, wy] = CAMPO[i];
    if (st.vazio) return abreSementes(i);
    if (st.pronto) return colher(i);
    S.canteiros[i].rega = (S.canteiros[i].rega || 0) + E.REGA_SEG;
    ganhaToque(wx, wy); flutua(wx, wy, `${st.s.nome} ${Math.floor(st.frac * 100)}%`, '#c9f29b', 8); som('toque');
  }
}

// ---------- loja ----------
let aba = 'prod', lote = 1;
function desenhaLista() {
  if (!$('dlgLoja').open) return;
  const el = $('lista'); let h = '';
  if (aba === 'prod') {
    for (const p of E.PRODUTORES) {
      const visivel = S.possui[p.id] > 0 || S.totalVida >= p.custo * 0.4 || p.id === 'pintinho';
      if (!visivel) { h += `<div class="item oculto"><canvas data-ic="${p.id}" data-sil="1"></canvas><span><span class="nome">???</span><span class="sub">Junte ${fmt(p.custo * 0.4)} no total para descobrir</span></span></div>`; break; }
      const cst = custoProd(p, lote), pode = S.saldo >= cst;
      h += `<button class="item ${pode ? 'pode' : ''}" data-p="${p.id}"><canvas data-ic="${p.id}"></canvas><span><span class="nome">${p.nome}</span><span class="sub">${p.frase} Cada um: +${fmt(prodDe(p.id))}/s</span>${barraMarco(p.id)}<span class="preco"><img class="pxi mini" src="img/moeda.png" alt="">${fmt(cst)}</span></span><span class="qtd">${S.possui[p.id]}</span></button>`;
    }
  } else if (aba === 'cant') {
    const cst = custoArar(), cheio = S.qtdCanteiros >= E.CANTEIRO.max;
    h = `<button class="item ${!cheio && S.saldo >= cst ? 'pode' : ''}" data-arar="1" ${cheio ? 'disabled' : ''}><canvas data-ic="rabanete"></canvas><span><span class="nome">Arar canteiro</span><span class="sub">Mais terra para plantar. Você tem ${S.qtdCanteiros} de ${E.CANTEIRO.max}.</span></span><span class="preco"><img class="pxi mini" src="img/moeda.png" alt="">${cheio ? '—' : fmt(cst)}</span></button>` +
      E.SEMENTES.map(s => `<div class="item" style="${nivel() >= s.nivel ? '' : 'opacity:.5'}"><canvas data-ic="${s.id}"></canvas><span><span class="nome">${s.nome}</span><span class="sub">${nivel() >= s.nivel ? `${fmtT(s.tempo / velCresc())} · semente ${fmt(custoSemente(s))} · colhe ~${fmt(recompSemente(s))}. ${s.desc}` : `Libera no nível ${s.nivel}`}</span></span></div>`).join('');
  } else {
    const l = melhoriasDisponiveis();
    h = l.length ? l.map(m => `<button class="item ${S.saldo >= m.custo ? 'pode' : ''}" data-m="${m.id}"><canvas data-ic="${m.icone}"></canvas><span><span class="nome">${m.nome}</span><span class="sub">${m.desc}</span></span><span class="preco"><img class="pxi mini" src="img/moeda.png" alt="">${fmt(m.custo)}</span></button>`).join('')
      : '<p class="vazio">Nenhuma melhoria agora. Novas melhorias aparecem quando você tem 1, 5, 25, 50 e 100 de cada bicho ou construção.</p>';
  }
  if (el._h !== h) { el.innerHTML = h; el._h = h; el.querySelectorAll('canvas[data-ic]').forEach(k => icone(k, k.dataset.ic, !!k.dataset.sil)); }
  $('lote').style.display = aba === 'prod' ? 'flex' : 'none';
}
function ceu() { const el = document.getElementById('ceu'); if (!el) return; const u = (Date.now() / 1000 % CICLO) / CICLO; const noiteJa = u >= .66 && u < .92; el.classList.toggle('noite', noiteJa);
  const falta = Math.round(((noiteJa ? .92 : (u < .66 ? .66 : 1.66)) - u) * CICLO); const mm = Math.floor(falta / 60) + ':' + String(falta % 60).padStart(2, '0');
  const txt = noiteJa ? `Noite · vaga-lumes · dia em ${mm}` : `Noite em ${mm}`; if (el.lastChild.textContent !== txt) el.lastChild.textContent = txt; }
const anunciadas = new Set();
function anunciaSementes() { const v = vistas(), nv = nivel(); const novas = E.SEMENTES.filter(x => x.id !== 'rabanete' && nv >= x.nivel && !v.includes(x.id) && x.id !== S.ultSemente && !anunciadas.has(x.id)); if (!novas.length) return; novas.forEach(x => anunciadas.add(x.id));
  const nomes = novas.map(x => x.nome); avisoLongo(`${nomes.length > 1 ? nomes.slice(0, -1).join(', ') + ' e ' + nomes.at(-1) + ' liberados' : nomes[0] + ' liberado'}! Toque no ⇄ do botão Plantar para trocar.`); }
function avisoLongo(txt) { aviso(txt, true); }
function contadores() { ceu(); anunciaSementes();
  const n = melhoriasDisponiveis().filter(m => S.saldo >= m.custo).length;
  $('contMelh').textContent = n ? `(${n})` : '';
  const podeProd = E.PRODUTORES.some(p => S.saldo >= custoProd(p, 1) && (S.possui[p.id] > 0 || S.totalVida >= p.custo * 0.4 || p.id === 'pintinho'));
  const tot = n + (podeProd ? 1 : 0); $('contLoja').hidden = !tot; $('contLoja').textContent = '!';
  $('contProntos').hidden = !prontos; $('contProntos').textContent = prontos; $('btColher').classList.toggle('chama', prontos > 0);
  { let vaz = 0; for (let i = 0; i < S.qtdCanteiros; i++) if (estadoCanteiro(i).vazio) vaz++; const se = semente(S.ultSemente); { const v = vistas(); $('btTroca').classList.toggle('novo', E.SEMENTES.some(x => nivel() >= x.nivel && x.id !== 'rabanete' && !v.includes(x.id))); }
    $('btPlantar').classList.toggle('chama', vaz > 0 && S.saldo >= custoSemente(se) && nivel() >= se.nivel); }
  { const se = semente(S.ultSemente); if ($('icPlantar').dataset.s !== se.id) { $('icPlantar').dataset.s = se.id; $('icPlantar').src = 'img/' + se.id + '.png'; $('txtPlantar').textContent = 'Plantar ' + se.nome.toLowerCase(); } }
}
$('btLoja').onclick = () => { $('dlgLoja').showModal(); $('lista')._h = ''; desenhaLista(); };
$('lista').addEventListener('click', ev => {
  const bp = ev.target.closest('[data-p]'), bm = ev.target.closest('[data-m]'), ba = ev.target.closest('[data-arar]');
  if (bp) { const p = E.PRODUTORES.find(x => x.id === bp.dataset.p), cst = custoProd(p, lote); if (S.saldo >= cst) { const antes = S.possui[p.id]; S.saldo -= cst; S.possui[p.id] += lote; som('compra'); montaBichos(true); const pos = p.id === 'pomar' ? POMAR : p.id === 'colmeia' ? COLMEIAS : SEDE[p.id]; if (pos && p.id !== 'trator') for (let k = antes; k < Math.min(S.possui[p.id], LIMITE[p.id]); k++) brotar.push(pos[k]); } }
  else if (bm) { const m = melhoriasDisponiveis().find(x => x.id === bm.dataset.m); if (m && S.saldo >= m.custo) { S.saldo -= m.custo; S.melhorias.push(m.id); som('compra'); aviso(m.nome + '!'); } }
  else if (ba) { const cst = custoArar(); if (S.saldo >= cst && S.qtdCanteiros < E.CANTEIRO.max) { S.saldo -= cst; S.qtdCanteiros++; som('compra'); } }
  desenhaLista();
});
document.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => { aba = b.dataset.aba; document.querySelectorAll('[data-aba]').forEach(x => x.setAttribute('aria-selected', x === b)); desenhaLista(); });
$('lote').addEventListener('click', ev => { const b = ev.target.closest('[data-n]'); if (!b) return; lote = +b.dataset.n; $('lote').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); desenhaLista(); });

// ---------- menu, renascimento e árvore ----------
const ganhoRenascer = () => Math.max(0, Math.floor((E.nivelPrestigio(S.totalVida) - S.sementes) * (tem('flor') ? 1.1 : 1)));
function abreMenu() {
  const st = [['Produção', fmt(porSegSemBuff()) + '/s'], ['Por toque', fmt(valorToque())], ['Nesta safra', fmt(S.totalSafra)], ['Na vida toda', fmt(S.totalVida)], ['Toques', fmt(S.toques)], ['Colheitas', fmt(S.colheitas)], ['Joaninhas', S.joaninhas], ['Renascimentos', S.renascimentos], ['Sementes crioulas', S.sementes + ' (+' + Math.round(S.sementes * bonusSemente() * 100) + '%)']];
  $('estat').innerHTML = '<div class="stats">' + st.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('') + '</div>';
  $('album').innerHTML = htmlAlbum();
  $('contFitas').textContent = `(${S.fitas.length}/${FITAS.length})`;
  $('fitas').onclick = ev => { const f = ev.target.closest('.fita'); if (f) $('fitaNome').textContent = f.getAttribute('aria-label'); };
  $('fitas').innerHTML = FITAS.map(f => `<div class="fita ${S.fitas.includes(f.id) ? '' : 'nao'}" title="${f.nome}" role="img" aria-label="${f.nome}${S.fitas.includes(f.id) ? '' : ' (ainda não)'}"><img class="pxi" src="img/i_fita.png" alt="" style="width:80%;height:80%"></div>`).join('');
  const g = ganhoRenascer();
  $('txtPrest').innerHTML = `Renascer zera moedas, bichos, construções, melhorias e canteiros. Ficam as fitas, a Árvore do Sítio e você ganha <b>${g} semente${g === 1 ? '' : 's'} crioula${g === 1 ? '' : 's'}</b>: cada uma dá +${Math.round(bonusSemente() * 100)}% de produção para sempre e compra galhos na árvore. ` + (g < 1 ? `A próxima semente vem com ${fmt(Math.pow(S.sementes + 1, 3) * E.PRESTIGIO_DIV)} juntadas na vida.` : '');
  $('btPrest').textContent = g >= 1 ? `Renascer (+${g} sementes)` : 'Ver a Árvore do Sítio';
  $('dlgMenu').showModal();
}
$('btMenu').onclick = abreMenu;
$('btArvore').onclick = () => abreArvore(false);
$('btPrest').onclick = () => {
  const g = ganhoRenascer();
  if (g < 1) { $('dlgMenu').close(); abreArvore(false); return; }
  confirma('Renascer?', `Você recomeça a fazenda com ${S.sementes + g} sementes crioulas (+${Math.round((S.sementes + g) * bonusSemente() * 100)}% de produção) e pode comprar galhos na Árvore do Sítio.`, () => { S.sementes += g; S.sementesLivres += g; S.renascimentos++; $('dlgMenu').close(); abreArvore(true); });
};
let modoRenascer = false;
function abreArvore(r) { modoRenascer = r; desenhaArvore(); $('dlgArvore').showModal(); }
const visivelGalho = g => g.id === 'raiz' || tem(g.id) || g.req.some(r => tem(r));
function desenhaArvore() {
  const linhas = A.GALHOS.flatMap(g => g.req.map(r => { const a = A.porId[r]; return `<line x1="${a.x}" y1="${a.y}" x2="${g.x}" y2="${g.y}" stroke="${tem(g.id) ? '#ffe14d' : '#3b241299'}" stroke-width="${tem(g.id) ? 4 : 2}" vector-effect="non-scaling-stroke" stroke-linecap="round"/>`; })).join('');
  $('arvoreSvg').innerHTML = linhas;
  $('galhos').innerHTML = A.GALHOS.map(g => { const cmp = tem(g.id), lib = g.req.every(r => tem(r)), vis = visivelGalho(g); const cls = cmp ? 'comprado' : lib ? (S.sementesLivres >= g.custo && modoRenascer ? 'pode' : 'livre') : 'trancado'; return `<button class="galho ${cls}" data-g="${g.id}" style="left:${g.x}%;top:${g.y}%" aria-label="${vis ? g.nome : 'Galho escondido'}">${vis ? '' : '?'}</button>`; }).join('');
  $('sementesLivres').textContent = S.sementesLivres;
  $('arvDica').textContent = modoRenascer ? 'Toque num galho para ver e comprar. Depois, recomece a safra.' : 'Galhos só podem ser comprados ao renascer (menu ☰).';
  $('btRecomecar').textContent = modoRenascer ? 'Recomeçar a safra' : 'Fechar';
  $('btFechaArv').hidden = modoRenascer; $('galhoInfo').innerHTML = '';
}
$('galhos').addEventListener('click', ev => {
  const b = ev.target.closest('[data-g]'); if (!b) return; const g = A.porId[b.dataset.g];
  if (!visivelGalho(g)) { $('galhoInfo').innerHTML = '<b>Galho escondido.</b> Compre o galho de baixo para descobrir.'; return; }
  const cmp = tem(g.id), lib = g.req.every(r => tem(r)), pode = modoRenascer && lib && !cmp && S.sementesLivres >= g.custo;
  $('galhoInfo').innerHTML = `<b>${g.nome}</b> · <img class="pxi mini" src="img/i_semente.png" alt=""> ${g.custo}<br>${g.ef}<br>` + (cmp ? '<i>Já é seu.</i>' : !lib ? '<i>Precisa do galho anterior.</i>' : !modoRenascer ? '<i>Compre ao renascer.</i>' : `<button class="grande" id="btGalho" ${pode ? '' : 'disabled'}>${pode ? 'Comprar galho' : 'Faltam sementes'}</button>`);
  const bt = $('btGalho'); if (bt) bt.onclick = () => { if (S.sementesLivres >= g.custo) { S.sementesLivres -= g.custo; S.arvore.push(g.id); som('fita'); desenhaArvore(); $('galhoInfo').innerHTML = `<b>${g.nome}</b> agora é seu!`; } };
});
$('btRecomecar').onclick = () => { const r = modoRenascer; $('dlgArvore').close(); if (r) recomecarSafra(); };
$('btFechaArv').onclick = () => $('dlgArvore').close();
$('dlgArvore').addEventListener('cancel', ev => { if (modoRenascer) ev.preventDefault(); });
function recomecarSafra() {
  const manter = { totalVida: S.totalVida, toques: S.toques, colheitas: S.colheitas, joaninhas: S.joaninhas, fitas: S.fitas, arvore: S.arvore, sementes: S.sementes, sementesLivres: S.sementesLivres, renascimentos: S.renascimentos, som: S.som, inicio: S.inicio, dicaVista: true, ultSemente: S.ultSemente, albumP: S.albumP, albumS: S.albumS, tiposJoaninha: S.tiposJoaninha, encFeitas: S.encFeitas, tipo: S.tipo };
  S = Object.assign(estadoNovo(), manter);
  if (tem('t1')) S.qtdCanteiros += 2; if (tem('t5')) S.qtdCanteiros += 6;
  if (tem('h1')) { S.possui.galinha = 5; S.gratis.galinha = 5; }
  if (tem('h4')) { S.possui.pintinho = 10; S.gratis.pintinho = 10; S.possui.porco = 5; S.gratis.porco = 5; }
  modoRenascer = false; bichos = []; montaBichos(); salvar(); aviso('Nova safra!'); setTimeout(perguntaTipo, 400);
}
function confirma(t, txt, ok) { $('cfTitulo').textContent = t; $('cfTexto').textContent = txt; $('cfSim').onclick = () => { $('dlgConfirma').close(); ok(); }; $('dlgConfirma').showModal(); }
$('btZerar').onclick = () => confirma('Apagar tudo?', 'Isso apaga todo o progresso neste aparelho, inclusive fitas e árvore. Não dá para desfazer.', () => { S = estadoNovo(); bichos = []; montaBichos(); salvar(); $('dlgMenu').close(); });
document.querySelectorAll('[data-fecha]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
const iconeSom = () => { $('btSom').innerHTML = `<svg><use href="#s-${S.som ? 'som' : 'mudo'}"/></svg>`; };
$('btSom').onclick = () => { S.som = !S.som; iconeSom(); if (S.som) som('compra'); };

// ---------- salvar / carregar / offline ----------
function salvar() { if (window.importandoSave) return; S.salvoEm = Date.now(); try { localStorage.setItem(CHAVE, JSON.stringify(S)); } catch (e) {} }
function carregar(dados) {
  let salvo = dados && dados.v === 2 ? dados : null;
  if (!salvo) { try { salvo = JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch (e) {} }
  if (!salvo) return;
  const base = estadoNovo();
  S = Object.assign(base, salvo, { possui: Object.assign(base.possui, salvo.possui), gratis: Object.assign(base.gratis, salvo.gratis) });
  S.buffs = S.buffs.filter(b => b.fim > Date.now());
  const fora = (Date.now() - (S.salvoEm || Date.now())) / 1000;
  if (fora > 60) voltaDeFora(fora, 300);
}
// ganho fora do jogo: produção por segundo × tempo contado (até o limite) × força
function voltaDeFora(fora, espera = 0) {
  const o = offline(), seg = Math.min(fora, o.horas * 3600), ps = porSegSemBuff(), v = ps * seg * o.fracao;
  const prontosFora = [...Array(S.qtdCanteiros).keys()].filter(i => estadoCanteiro(i).pronto).length;
  if (!(v > 0 || prontosFora)) return;
  ganhar(v);
  $('txtVolta').innerHTML = `<div class="volta-ganho"><img class="pxi" src="img/moeda.png" alt=""><b>+${fmt(v)}</b></div>`
    + `<p>Você ficou fora <b>${fmtT(fora)}</b>${fora > seg ? ` (contamos ${fmtT(seg)}, o limite)` : ''}.</p>`
    + `<p class="volta-conta">${fmt(ps)} por segundo × ${fmtT(seg)} × ${Math.round(o.fracao * 100)}% da força</p>`
    + `<p class="dica">Fora do jogo os bichos rendem ${Math.round(o.fracao * 100)}% por até ${o.horas} h. Galhos da Árvore do Sítio aumentam a força e o limite.</p>`
    + (prontosFora ? `<p class="volta-cant"><img class="pxi" src="img/i_cesto.png" alt=""> <b>${prontosFora} canteiro${prontosFora > 1 ? 's' : ''}</b> pronto${prontosFora > 1 ? 's' : ''} para colher!</p>` : '');
  setTimeout(() => { if (!$('dlgVolta').open) { document.querySelectorAll('dialog[open]').forEach(d => d.close()); $('dlgVolta').showModal(); } }, espera);
}
setInterval(salvar, 10000);
document.addEventListener('visibilitychange', () => { if (document.hidden) salvar(); });
addEventListener('pagehide', salvar);

// ---------- laços ----------
function atualizaTopo() {
  $('saldo').textContent = fmt(S.saldo); $('porSeg').textContent = fmt(porSeg()); $('hudMoedas').classList.toggle('turbo', porSeg() > porSegSemBuff() * 1.01);
  const n = nivel(), a = totalDoNivel(n), b = totalDoNivel(n + 1);
  $('nivel').textContent = n; $('xp').style.width = Math.min(100, (S.totalVida - a) / (b - a) * 100) + '%';
}
let ult = Date.now(), acum = 0, pop = 0;
function logica() { // relógio real: segue em segundo plano
  const t = Date.now(), pulo = (t - ult) / 1000; ult = t;
  if (pulo > 60) { voltaDeFora(pulo); salvar(); return; }
  const dt = pulo; ganhar(porSeg() * dt);
  if (S.buffs.some(b => b.fim <= t)) S.buffs = S.buffs.filter(b => b.fim > t);
  if (t > proxJoaninha && !document.hidden && !joaninha) { soltaJoaninha(); agendaJoaninha(); }
  acum += dt; pop += dt;
  // moedinhas subindo dos bichos e construções: mostra a produção acontecendo
  if (pop > 2.4 && porSegSemBuff() > 0) { pop = 0; const ids = E.PRODUTORES.filter(p => S.possui[p.id] > 0); if (ids.length) { const p = ids[Math.floor(Math.random() * ids.length)]; let x, y; const bs = bichos.filter(b => b.id === p.id); if (bs.length) { const b = bs[Math.floor(Math.random() * bs.length)]; x = b.x; y = b.y; } else { const pos = p.id === 'pomar' ? POMAR[0] : p.id === 'colmeia' ? COLMEIAS[0] : (SEDE[p.id] || [[6, 6]])[0]; [x, y] = pos; } flutua(x, y, '+' + fmt(prodDe(p.id) * Math.min(S.possui[p.id], 1e9)), '#ffe9a6', 34, true); } }
  if (acum > 0.5) { acum = 0; checaEncomenda(); checaMarcos(); atualizaTopo(); desenhaBuffs(); desenhaLista(); contadores(); checarFitas(); }
}
let tAnt = performance.now();
function quadro(t) {
  const dt = Math.min(0.1, (t - tAnt) / 1000); tAnt = t; tempo += dt;
  mexeBichos(dt);
  for (const f of flut) f.t += dt / 1.2; flut = flut.filter(f => f.t < 1);
  for (const m of voo) { const a = m.t; m.t += dt / 0.75; if (a < 1 && m.t >= 1) pulsaMoedas(); } voo = voo.filter(m => m.t < 1);
  if (joaninha) { joaninha.t += dt; if (joaninha.t > joaninha.dur) joaninha = null; }
  for (const b of bichos) if (b.nasce >= 0 && b.nasce < 1) b.nasce = Math.min(1, b.nasce + dt * 2.2);
  for (const p of pulos) p.t += dt * 1.8; pulos = pulos.filter(p => p.t < 1);
  for (const p of poofs) p.t += dt * 1.6; poofs = poofs.filter(p => p.t < 1);
  for (const f of faiscas) { f.t += dt * 2.2; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 300 * dt; } faiscas = faiscas.filter(f => f.t < 1);
  for (const n of nuvens) { n.x += dt * 0.25; n.y += dt * 0.12; if (n.x > N + 8) { n.x = -10; n.y = Math.random() * N - 4; } }
  proxPassaro -= dt; if (proxPassaro < 0) { proxPassaro = 14 + Math.random() * 20; const y0 = H * (0.15 + Math.random() * 0.4); for (let k = 0; k < 3; k++) passaros.push({ x: -30 - k * 26, y: y0 + (k % 2) * 14, fase: k }); }
  for (const p of passaros) p.x += dt * 90; passaros = passaros.filter(p => p.x < W + 40);
  for (const m of moedasCai) m.y += m.vy * dt; moedasCai = moedasCai.filter(m => m.y < H + 30);
  desenha(); requestAnimationFrame(quadro);
  if (DES.carregado() && chaoCache) { const sp = $('splash'); if (sp && !sp.classList.contains('some')) { sp.classList.add('some'); setTimeout(() => sp.remove(), 500); } }
}

window.claude?.hot?.snapshot?.(() => (salvar(), S));
function iniciar(d) {
  carregar(d); tamanho(); centraliza(); montaBichos(); iconeSom(); atualizaTopo();
  if (S.dicaVista) $('dicaIni').hidden = true;
  ult = Date.now(); setInterval(logica, 100); requestAnimationFrame(quadro);
}
window.claude?.hot?.ready ? window.claude.hot.ready(iniciar) : iniciar(window.claude?.hot?.data ?? {});

// ---------- app instalável (Android/iOS), modo offline e levar o progresso ----------
(() => {
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let pedido = null; // evento beforeinstallprompt (Android/Chrome)
  const btI = $('btInstalar');
  const atualiza = () => { if (instalado()) { btI.hidden = true; $('txtInstalar').textContent = 'Você está jogando no app instalado.'; $('convite').hidden = true; } };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedido = e; });
  addEventListener('appinstalled', () => { pedido = null; aviso('Sitiozinho instalado!'); $('convite').hidden = true; atualiza(); });
  async function instalar() {
    $('convite').hidden = true;
    if (pedido) { pedido.prompt(); const r = await pedido.userChoice.catch(() => null); pedido = null; if (r && r.outcome === 'accepted') return; }
    $('instIos').hidden = !ios; $('instAndroid').hidden = ios; $('dlgInstalar').showModal();
  }
  btI.onclick = instalar; $('btConvite').onclick = instalar;
  $('btConviteX').onclick = () => { $('convite').hidden = true; localStorage.setItem('sitiozinho.convite', String(Date.now())); };
  atualiza();
  // convite discreto depois de 1 minuto de jogo, só em celular, e no máximo a cada 3 dias
  const recusou = +localStorage.getItem('sitiozinho.convite') || 0;
  if (!instalado() && matchMedia('(pointer: coarse)').matches && Date.now() - recusou > 3 * 864e5) setTimeout(() => { if (!instalado() && !document.querySelector('dialog[open]')) $('convite').hidden = false; }, 60000);

  // levar o progresso: código de texto
  const PREFIXO = 'SITIO1:';
  $('btCopiarSave').onclick = async () => {
    salvar(); const cod = PREFIXO + btoa(unescape(encodeURIComponent(localStorage.getItem(CHAVE) || '')));
    try { await navigator.clipboard.writeText(cod); aviso('Progresso copiado! Cole no outro aparelho.'); }
    catch (e) { $('saveTitulo').textContent = 'Seu código'; $('saveDica').textContent = 'Copie o texto abaixo e cole no outro aparelho em "Colar progresso".'; $('txtSave').value = cod; $('btCarregarSave').hidden = true; $('saveErro').textContent = ''; $('dlgSave').showModal(); $('txtSave').select(); }
  };
  $('btColarSave').onclick = () => { $('saveTitulo').textContent = 'Colar progresso'; $('saveDica').textContent = 'Cole aqui o código copiado no outro aparelho. A fazenda deste aparelho será substituída.'; $('txtSave').value = ''; $('btCarregarSave').hidden = false; $('saveErro').textContent = ''; $('dlgSave').showModal(); };
  $('btCarregarSave').onclick = () => {
    const t = $('txtSave').value.trim();
    try {
      if (!t.startsWith(PREFIXO)) throw 0;
      const json = decodeURIComponent(escape(atob(t.slice(PREFIXO.length)))); const d = JSON.parse(json);
      if (!d || d.v !== 2 || typeof d.saldo !== 'number') throw 0;
      window.importandoSave = true; localStorage.setItem(CHAVE, json); location.reload();
    } catch (e) { $('saveErro').textContent = 'Código inválido. Copie de novo no outro aparelho, inteiro.'; }
  };

  // modo offline
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
// ---------- lições dos melhores clickers ----------
// marcos (AdVenture Capitalist): avisa quando um bicho chega no próximo marco
const marcoVisto = {};
function checaMarcos() { for (const p of E.PRODUTORES) { const n = S.possui[p.id], q = [...E.MARCOS].reverse().find(x => x <= n) || 0; if (marcoVisto[p.id] === undefined) { marcoVisto[p.id] = q; continue; } if (q > marcoVisto[p.id]) { marcoVisto[p.id] = q; if (!temM(`${p.id}:${E.MARCOS.indexOf(q)}`)) avisoLongo(`${n} ${p.nome.toLowerCase()}${n > 1 ? 's' : ''}! Melhoria x2 liberada na Loja.`); } if (n > 0 && !S.albumP.includes(p.id)) S.albumP.push(p.id); } }

// encomendas da cidade (Egg, Inc.): meta com prazo e prêmio
const ENC = {
  toque: { txt: a => `Toque ${a} vezes`, val: () => S.toques, alvo: () => 40 + Math.round(Math.random() * 6) * 10 },
  colher: { txt: a => `Colha ${a} canteiros`, val: () => S.colheitas, alvo: () => Math.max(4, S.qtdCanteiros * 2) },
  comprar: { txt: a => `Compre ${a} bichos ou construções`, val: () => E.PRODUTORES.reduce((t, p) => t + S.possui[p.id], 0), alvo: () => 5 + Math.round(Math.random() * 10) },
  joaninha: { txt: () => 'Pegue uma joaninha', val: () => S.joaninhas, alvo: () => 1 },
  ganhar: { txt: a => `Junte ${fmt(a)} moedas`, val: () => S.totalSafra, alvo: () => Math.max(500, porSegSemBuff() * 300) },
};
function novaEncomenda(tipo, alvo) {
  const tipos = Object.keys(ENC); tipo = tipo || tipos[Math.floor(Math.random() * tipos.length)];
  const d = ENC[tipo]; S.enc = { tipo, alvo: alvo || d.alvo(), base: d.val(), fim: Date.now() + 8 * 60000, premio: Math.max(60, porSegSemBuff() * 240, valorToque() * 40) };
}
function checaEncomenda() {
  const ag = Date.now();
  if (!S.enc) { if (ag >= (S.encProx || 0)) novaEncomenda(); return; }
  const e = S.enc, feito = ENC[e.tipo].val() - e.base;
  if (feito >= e.alvo) {
    ganhar(e.premio); S.encFeitas = (S.encFeitas || 0) + 1; S.enc = null; S.encProx = ag + 20000; som('fita');
    avisoLongo(`Encomenda entregue! +${fmt(e.premio)}`);
    if (S.encFeitas % 5 === 0) { addBuff({ id: 'freguesia', nome: 'Freguesia fiel: produção x2', mult: 2, fim: ag + 300000 }); setTimeout(() => avisoLongo('5 encomendas! Freguesia fiel: produção x2 por 5 min'), 1500); }
  } else if (ag > e.fim) { S.enc = null; S.encProx = ag + 60000; aviso('A encomenda venceu. Outra chega em 1 min.'); }
}
function cardEncomenda() { const e = S.enc; if (!e) return ''; const feito = Math.min(e.alvo, ENC[e.tipo].val() - e.base), pct = Math.round(feito / e.alvo * 100);
  return `<span class="buff enc"><img class="pxi" src="img/i_cesto.png" alt=""><span><b>Encomenda:</b> ${ENC[e.tipo].txt(e.alvo)} <small>· ${e.tipo === 'ganhar' ? pct + '%' : feito + '/' + e.alvo} · ${fmtT(Math.max(0, (e.fim - Date.now()) / 1000))}</small><span class="prog"><i style="width:${pct}%"></i></span></span></span>`; }

// álbum do sítio (Melvor Idle): coleção com porcentagem
const JOANINHAS_ALBUM = [['farta', 'Safra farta'], ['sol', 'Sol forte'], ['mutirao', 'Mutirão'], ['chuva', 'Chuva de moedas'], ['adubo', 'Adubo mágico'], ['ouro', 'Joaninha dourada']];
function htmlAlbum() {
  const grupos = [
    ['Bichos e construções', E.PRODUTORES.map(p => [p.id, p.nome, S.albumP.includes(p.id) || S.possui[p.id] > 0])],
    ['Colheitas', E.SEMENTES.map(x => [x.id, x.nome, S.albumS.includes(x.id)])],
    ['Joaninhas', JOANINHAS_ALBUM.map(([id, n]) => ['joaninha', n, S.tiposJoaninha.includes(id), id === 'ouro'])],
  ];
  const itens = grupos.flatMap(g => g[1]); const tot = itens.length + FITAS.length + A.GALHOS.length;
  const tem_ = itens.filter(x => x[2]).length + S.fitas.length + S.arvore.length; const pct = Math.floor(tem_ / tot * 100);
  return `<h3 style="margin-top:14px">Álbum do Sítio <span class="alb-pct">${pct}%</span></h3><span class="prog grande-b"><i style="width:${pct}%"></i></span>`
    + grupos.map(([t, l]) => `<p class="dica alb-t">${t} (${l.filter(x => x[2]).length}/${l.length})</p><div class="album">` + l.map(([ic, n, ok, ouro]) => `<span class="alb ${ok ? 'ok' : ''} ${ouro ? 'ouro' : ''}" title="${ok ? n : '???'}"><img src="img/${ic}.png" alt="${ok ? n : 'ainda não'}"></span>`).join('') + '</div>').join('')
    + `<p class="dica">Fitas ${S.fitas.length}/${FITAS.length} · Galhos da Árvore ${S.arvore.length}/${A.GALHOS.length}</p>`;
}

// tipo de sítio ao renascer (Realm Grinder): cada safra com uma estratégia
function perguntaTipo() {
  $('listaTipos').innerHTML = Object.entries(TIPOS).map(([id, t]) => `<button class="item pode" data-tipo="${id}"><img class="tipo-ic" src="img/${t.ic}.png" alt=""><span><span class="nome">${t.nome}${S.tipo === id ? ' <small class="tag">atual</small>' : ''}</span><span class="sub">${t.desc}</span></span></button>`).join('');
  $('dlgTipo').showModal();
}
$('listaTipos').addEventListener('click', ev => { const b = ev.target.closest('[data-tipo]'); if (!b) return; S.tipo = b.dataset.tipo; salvar(); $('dlgTipo').close(); avisoLongo(`${TIPOS[S.tipo].nome}! ${TIPOS[S.tipo].desc}`); });
$('dlgTipo').addEventListener('cancel', ev => ev.preventDefault());

if (/[?&]teste=1/.test(location.search)) window.SITIO_TESTE = { S: () => S, novaEncomenda, toque: () => ganhaToque(3, 3), pegaJoaninha: f => { joaninha = { t: 0, dur: 9 }; pegaJoaninha(f); }, estadoCanteiro, prodDe, recomecarSafra, multTipo };

}
