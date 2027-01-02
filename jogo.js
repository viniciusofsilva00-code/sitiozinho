// Sitiozinho — protótipo da rodada 1b. Fazenda isométrica (visual de fazendinha) com dinâmica de clicker.
// Módulo ES (carregado por src/main.js). desenho.js ainda é script comum e deixa window.DES pronto antes.
import { ECON as E } from './src/regras/economia.js';
import { ARVORE as A } from './src/regras/arvore.js';
// save seguro (PLANO 0.6): schema, migração por versão, backups rotativos e escape de HTML
import { validaSave } from './src/estado/valida.js';
import { migraSave, VERSAO } from './src/estado/migra.js';
import { salvaSave, leSave } from './src/estado/save.js';
import { esc } from './src/tela/esc.js';
// toque pelo desenho (PLANO 0.7): retângulo do sprite + máscara de alfa, da frente para trás, mínimo de 44 px
import { acerta, mascaraDe, FOLGA, FOLGA_CEL } from './src/regras/acerto.js';
// números de equilíbrio (custos, tempos, multiplicadores, tetos): todos em src/dados/equilibrio.js
import { ADUBO_NIVEL, ADUBO_CUSTO, TEMPO_MIN, PLANTA_NIVEL_MAX, PLANTA_XP_DIV, PLANTA_MULT_NIVEL, MIN_HERANCA, HERANCA_DIV, BONUS_DESAFIO, NIVEL_FAZENDA_BASE, NIVEL_FAZENDA_CRESC, CUSTO_CONSTR, MAX_EVOL, FAIXAS, MULT_NIVEL, BICHOS_POR_NIVEL, NIVEIS_POR_FAIXA, EVOL_CRESC, EVOL_MULT, EVOL_VEICULO, EVOL_VEICULO_CRESC, TERRENO_MAX, TERRENO_CUSTO, TERRENO_CRESC, PAIOL_CAP, PAIOL_CAP_CRESC, PAIOL_CUSTO, PAIOL_CUSTO_CRESC, PAIOL_CUSTO_SEG, PAIOL_CUSTO_SEG_CRESC, ATRAVESSADOR_MIN, ATRAVESSADOR_SEG, PAIS_Q, SEM_MUT, CHANCE_TIER, CRUZA_FALHA, CRUZA_CHANCE_MAX, CRUZA_TEMPO_MULT, CRUZA_TEMPO_MIN, CRUZA_TEMPO_MAX, VAGA_CRUZA_MIN, VAGA_CRUZA_SEG, VAGA_CRUZA_CRESC, FOGAO_SEG, SALADA_SEG, BONUS_DECO, MAX_BONUS_DECO, DECO_CRESC, FUNC_BASE_GALINHEIRO, FUNC_BASE_MULT, ROCA_INTERVALO, ROCA_K, PESC_INT, PESC_K, PESCADOR_BASE } from './src/dados/equilibrio.js';
{
const { TW, TH, D, icone } = window.DES;
// ---------- pomar: espécies de fruta (liberadas pelo nível do pomar) e frutas mutantes (estufa de cruzamento) ----------
const FRUTAS = [
  { id: 'fr_laranja', nome: 'Laranja', nv: 1, mult: 1 }, { id: 'fr_manga', nome: 'Manga', nv: 3, mult: 1.3 }, { id: 'fr_goiaba', nome: 'Goiaba', nv: 6, mult: 1.7 },
  { id: 'fr_caju', nome: 'Caju', nv: 10, mult: 2.2 }, { id: 'fr_acerola', nome: 'Acerola', nv: 15, mult: 3 }, { id: 'fr_abacate', nome: 'Abacate', nv: 21, mult: 4 },
  { id: 'fr_laranjanga', nome: 'Laranjanga', pais: ['fr_laranja', 'fr_manga'], mult: 2.2, tempo: 200 },
  { id: 'fr_goiacaju', nome: 'Goiacaju', pais: ['fr_goiaba', 'fr_caju'], mult: 3.6, tempo: 400 },
  { id: 'fr_aceracate', nome: 'Aceracate', pais: ['fr_acerola', 'fr_abacate'], mult: 6, tempo: 800 },
  { id: 'fr_dragao', nome: 'Fruta-dragão dourada', pais: ['fr_laranjanga', 'fr_goiacaju'], mult: 9, tempo: 1200 },
  { id: 'fr_ouro', nome: 'Pomo de ouro', pais: ['fr_dragao', 'fr_aceracate'], mult: 15, tempo: 1800 },
];
FRUTAS.forEach(f => { f.fruta = true; f.nivel = 1; if (f.pais) f.mutante = true; });
const FRUTA_ID = Object.fromEntries(FRUTAS.map(f => [f.id, f]));
// peixes do lago: mais raro, mais valioso (valor = segundos de produção)
const PEIXES = [
  { id: 'px_lambari', nome: 'Lambari', peso: 50, seg: 20, min: 10 }, { id: 'px_tilapia', nome: 'Tilápia', peso: 28, seg: 45, min: 30 },
  { id: 'px_tucunare', nome: 'Tucunaré', peso: 13, seg: 120, min: 80 }, { id: 'px_pintado', nome: 'Pintado', peso: 6, seg: 300, min: 200 },
  { id: 'px_dourado', nome: 'Dourado', peso: 2.5, seg: 900, min: 600 }, { id: 'px_pirarucu', nome: 'Pirarucu', peso: 0.5, seg: 3600, min: 2400 },
];
PEIXES.forEach(x => { x.peixe = true; x.nivel = 1; });
const PEIXE_ID = Object.fromEntries(PEIXES.map(x => [x.id, x]));
const $ = id => document.getElementById(id);
// ?demo=1: abre um sítio avançado num save separado (não mexe no jogo de quem já joga)
const DEMO = /[?&]demo=/.test(location.search);
const CHAVE = DEMO ? 'sitiozinho.demo' : 'sitiozinho.v2'; // o nome da chave ficou; a versão do save está no campo v
const BACKUP = DEMO ? 'sitiozinho.demo' : 'sitiozinho.v3'; // backups em BACKUP.a, .b e .c
const N = 20; // lado do terreno em lotes

// ---------- estado ----------
function estadoNovo() {
  return {
    v: VERSAO, saldo: 0, totalSafra: 0, totalVida: 0, toques: 0, colheitas: 0, joaninhas: 0,
    possui: Object.fromEntries(E.PRODUTORES.map(p => [p.id, 0])),
    gratis: Object.fromEntries(E.PRODUTORES.map(p => [p.id, 0])),
    melhorias: [], fitas: [], arvore: [], sementes: 0, sementesLivres: 0, renascimentos: 0,
    qtdCanteiros: E.CANTEIRO.inicial, canteiros: [], ultSemente: 'rabanete',
    buffs: [], som: true, salvoEm: Date.now(), inicio: Date.now(), dicaVista: false,
    enc: null, encFeitas: 0, encProx: Date.now() + 30000, tipo: null, albumP: [], albumS: [], tiposJoaninha: [], liberados: [], vibra: true, ambiente: true, cartas: [], zonas: {}, decos: [], construido: { casa: true }, mutantes: [], plantaXp: {}, terreno: 0,
    libMigrado: true, equil2: true, func: {}, funcRoca: {}, espPausa: {}, especiePomar: 'fr_laranja', frutasMut: [], albumF: [], ciclo: {}, maquinas: {}, paiol: {}, sacola: {}, nivelPaiol: 0, cruzas: [], vagasCruza: 0, cruzaFalhas: {}, atravessador: false, albumR: [], receitas: 0, caminhao: null, viagens: 0, chuvaProx: Date.now() + 5 * 60000, chuvas: 0, desafio: null, desafiosFeitos: [], medalhas: 0, herancas: 0, baseHeranca: 0, evol: {}, itemPos: {}, girada: {}, vira: {},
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
const bonusSemente = () => tem('ninho') ? 0.015 : E.BONUS_SEMENTE;
const bonusFita = () => tem('c1') ? 0.03 : E.BONUS_FITA;
const pctSinergia = () => tem('c2') ? 0.08 : 0.05;
// efeitos genéricos dos saberes (fx): produto dos multiplicadores comprados com a chave k
let fxCache = { n: -1, m: {} };
function fxArv(k) { const arv = S.arvore || []; if (fxCache.n !== arv.length || fxCache.ref !== arv) { const m = {}; for (const id of arv) { const g = A.porId[id]; if (g && g.fx) for (const f of g.fx) m[f.k] = (m[f.k] || 1) * f.m; } fxCache = { n: arv.length, ref: arv, m }; } return fxCache.m[k] || 1; }
function multArvore() {
  let m = fxArv('prod');
  if (tem('raiz')) m *= 1.10; if (tem('tronco')) m *= 1.25; if (tem('forquilha')) m *= 1.5;
  if (tem('copa')) m *= 2; if (tem('flor')) m *= 3; if (tem('c5')) m *= 2; if (tem('k6')) m *= 2;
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
  let m = multTipo(id) * multEvol(id) * fxArv('p:' + id); { const zf = zonaDoBicho(id); if (zf) m *= multFunc(zf); }
  E.MARCOS.forEach((q, i) => { if (temM(`${id}:${i}`)) m *= (tem('c3') && q >= 50) ? 3 : 2; });
  for (const s of E.SINERGIAS) if (s.para === id && temM(s.id)) m *= 1 + pctSinergia() * S.possui[s.de];
  return m;
}
const multFixo = () => multArvore() * (1 + S.sementes * bonusSemente()) * (1 + S.fitas.length * bonusFita()) * multDesafios() * multMedalhas() * multDecos();
const multBuff = () => S.buffs.reduce((m, b) => m * (b.mult || 1), 1);
const prodBase = () => E.PRODUTORES.reduce((a, p) => a + p.prod * S.possui[p.id] * multProdutor(p.id), 0);
const porSegSemBuff = () => prodBase() * multFixo();
const porSeg = () => porSegSemBuff() * multBuff();
const prodDe = id => { const p = E.PRODUTORES.find(x => x.id === id); return p.prod * multProdutor(id) * multFixo() * multBuff(); };
function valorToque() {
  let base = 1, pct = 0;
  for (const u of E.TOQUE) if (temM(u.id)) { if (u.tipo === 'toqueX') base *= u.valor; else pct += u.valor; }
  if (tem('m1')) base *= 2; if (tem('m6')) base *= 3;
  if (tem('m2')) base += 0.5 * S.possui.pintinho;
  if (tem('m4')) pct += 0.03;
  let v = (base + pct * porSegSemBuff()) * fxArv('toque');
  for (const b of S.buffs) if (b.toque) v *= b.toque;
  return desafio('bolso') ? 0 : v;
}
const descontoProd = () => (tem('h2') ? 0.95 : 1) * fxArv('bicho');
const descontoMelh = () => tem('h3') ? 0.9 : 1;
const custoProd = (p, n) => (!zonaAtiva(ZONA_CONSTR[p.id]) || (desafio('pena') && (p.id === 'pintinho' || p.id === 'galinha')) || S.possui[p.id] + n > capDe(p.id)) ? Infinity : Math.ceil(E.custoLote(p, Math.max(0, S.possui[p.id] - S.gratis[p.id]), n) * descontoProd() * (desafio('inflacao') ? 2 : 1));
const custoArar = () => (desafio('quintal') && S.qtdCanteiros >= 8) ? Infinity : Math.ceil(E.custoCanteiro(S.qtdCanteiros) * (tem('t3') ? 0.75 : 1) * (desafio('inflacao') ? 2 : 1));
const velCresc = () => (tem('t2') ? 1.25 : 1) * (tem('t6') ? 1.25 : 1) * (S.tipo === 'roca' ? 1.25 : 1);
const multColheita = () => (tem('t4') ? 1.5 : 1) * (tem('t6') ? 2 : 1) * (S.tipo === 'roca' ? 3 : 1);
// nível da fazenda pela produção acumulada na vida (barra de experiência)
const nivelDe = tot => Math.max(1, Math.floor(Math.log(tot / NIVEL_FAZENDA_BASE + 1) / Math.log(NIVEL_FAZENDA_CRESC)) + 1);
const totalDoNivel = n => (Math.pow(NIVEL_FAZENDA_CRESC, n - 1) - 1) * NIVEL_FAZENDA_BASE;
const nivel = () => nivelDe(S.totalVida);
const offline = () => ({ fracao: tem('o6') ? 1 : tem('o5') ? 0.9 : tem('o3') ? 0.75 : tem('o1') ? 0.6 : E.OFFLINE.fracao, horas: tem('o4') ? 24 : tem('o2') ? 12 : E.OFFLINE.maxHoras });
function ganhar(v) { S.saldo += v; S.totalSafra += v; const antes = S.totalVida; S.totalVida += v; if (antes < 1e6 && S.totalVida >= 1e6 && !S.dividaPaga) { S.dividaPaga = true; setTimeout(() => { aviso('Dívida com o banco paga! Agora o sítio é todo seu, e o céu é o limite.'); som('fita'); vibra([20, 40, 20]); }, 0); } }

function barraMarco(id) { const n = S.possui[id], q = E.MARCOS.find(x => x > n); if (!q) return '<span class="marco"><small>Todos os marcos!</small></span>'; const a = [0, ...E.MARCOS].filter(x => x <= n).pop(); const pct = Math.round((n - a) / (q - a) * 100);
  return `<span class="marco"><span class="prog"><i style="width:${pct}%"></i></span><small>${n}/${q} · melhoria x2</small></span>`; }
function melhoriasDisponiveis() {
  const l = [];
  for (const u of E.TOQUE) if (!temM(u.id) && Object.entries(u.req).every(([k, v]) => (k === 'toques' ? S.toques : S.possui[k]) >= v))
    l.push({ id: u.id, nome: u.nome, desc: 'Toque: ' + u.efeito, custo: u.custo * descontoMelh(), icone: 'i_luva' });
  for (const p of E.PRODUTORES) E.MARCOS.forEach((q, i) => {
    const id = `${p.id}:${i}`;
    if (!temM(id) && S.possui[p.id] >= q) l.push({ id, nome: E.NOMES_MARCO[p.id][i], desc: `${p.nome}: produção x${tem('c3') && q >= 50 ? 3 : 2}`, custo: p.custo * E.MULT_CUSTO_MARCO[i] * descontoMelh(), icone: p.id });
  });
  // adubos (como as melhorias de velocidade do AdVenture Capitalist): cada um corta o tempo da planta pela metade
  for (const sm of E.SEMENTES) { if (sm.mutante ? !(S.mutantes || []).includes(sm.id) : nivel() < sm.nivel) continue; const k = aduboDe(sm.id) + 1; if (k > ADUBO_NIVEL.length || nivelPlanta(sm.id) < ADUBO_NIVEL[k - 1]) continue;
    const t0 = tempoPlanta(sm); l.push({ id: `adubo:${sm.id}:${k}`, nome: `${ADUBO_NOME[k - 1]} de ${sm.nome.toLowerCase()}`, desc: `${sm.nome} cresce na metade do tempo: ${fmtT(t0)} → ${fmtT(Math.max(TEMPO_MIN, t0 / 2))}`, custo: recompSemente(sm) * ADUBO_CUSTO[k - 1] * descontoMelh(), icone: sm.id }); }
  for (const s of E.SINERGIAS) if (!temM(s.id) && S.possui[s.de] >= s.req && S.possui[s.para] >= s.req)
    l.push({ id: s.id, nome: s.nome, desc: s.desc, custo: s.custo * descontoMelh(), icone: s.para });
  return l.sort((a, b) => a.custo - b.custo);
}

// ---------- fitas ----------
const P = id => S.possui[id];
// caminhão da feira desligado por enquanto (o código fica pronto para voltar de outro jeito)
const FEIRA_ATIVA = false;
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
  ['r1', 'Primeira virada', () => S.renascimentos >= 1], ['r2', 'Cinco safras', () => S.renascimentos >= 5], ['ar1', 'Leitor do almanaque', () => S.arvore.length >= 5], ['ar2', 'Sabe tudo', () => S.arvore.length >= 20],
  ['rc1', 'Cozinheiro', () => (S.receitas || 0) >= 1], ['rc2', 'Chef da roça', () => (S.receitas || 0) >= 25], ['fe1', 'Pé na estrada', () => (S.viagens || 0) >= 1], ['fe2', 'Feirante', () => (S.viagens || 0) >= 20],
  ['ch1', 'Chuva boa', () => (S.chuvas || 0) >= 1], ['ch2', 'Temporada das águas', () => (S.chuvas || 0) >= 20], ['de1', 'Desafiante', () => (S.desafiosFeitos || []).length >= 1], ['de2', 'Invencível', () => (S.desafiosFeitos || []).length >= 4],
  ['en1', 'Entregador', () => (S.encFeitas || 0) >= 1], ['en2', 'Fornecedor da cidade', () => (S.encFeitas || 0) >= 50], ['he1', 'Avô orgulhoso', () => (S.herancas || 0) >= 1],
].map(([id, nome, cond]) => ({ id, nome, cond }));
// fitas em degraus (geradas): cada bicho, dinheiro, produção, níveis das construções e das plantas, mutantes, roça e saberes
(() => { const add = (id, nome, cond, ic) => FITAS.push({ id, nome, cond, ic });
  const NB = { pintinho: 'pintinhos', galinha: 'galinhas', porco: 'porcos', vaca: 'vacas', pomar: 'pés de fruta', colmeia: 'colmeias', estufa: 'estufas', moinho: 'moinhos', trator: 'tratores', cooperativa: 'cooperativas' };
  for (const id in NB) for (const q of [10, 50, 100, 250, 500, 1000]) add(`q_${id}_${q}`, `${q} ${NB[id]}`, () => P(id) >= q, id);
  const SUFX = ['mil', 'milhão', 'bilhão', 'trilhão', 'quatrilhão', 'quintilhão', 'sextilhão', 'septilhão', 'octilhão', 'nonilhão', 'decilhão', 'undecilhão', 'duodecilhão', 'tredecilhão', 'quatuordecilhão', 'quindecilhão', 'sexdecilhão', 'septendecilhão', 'octodecilhão', 'novendecilhão'];
  for (let e = 15; e <= 60; e += 3) add(`sv_${e}`, `Um ${SUFX[e / 3 - 1]} na vida`, () => S.totalVida >= Math.pow(10, e), 'moeda');
  for (let e = 9; e <= 45; e += 3) add(`pv_${e}`, `Um ${SUFX[e / 3 - 1]} por segundo`, () => porSegSemBuff() >= Math.pow(10, e), 'moeda');
  const NZ = { galinheiro: 'Galinheiro', chiqueiro: 'Chiqueiro', curral: 'Curral', pomar: 'Pomar', apiario: 'Apiário', estufas: 'Estufas', moinhos: 'Moinhos', celeiro: 'Celeiro' };
  for (const z in NZ) for (const n of [10, 25, 50]) add(`ev_${z}_${n}`, `${NZ[z]} nível ${n}`, () => nivelEvol(z) + 1 >= n, 'i_evoluir');
  for (const sid of ['rabanete', 'milho', 'abobora', 'girassol', 'jabuticaba']) for (const n of [10, 25, 50]) add(`pn_${sid}_${n}`, `${E.SEMENTES.find(x => x.id === sid).nome} nível ${n}`, () => nivelPlanta(sid) >= n, sid);
  for (const m of E.SEMENTES.filter(x => x.mutante)) add(`mu_${m.id}`, `Descobriu: ${m.nome}`, () => (S.mutantes || []).includes(m.id), m.id);
  for (const f of FRUTAS.filter(x => x.mutante)) add(`mf_${f.id}`, `Fruta nova: ${f.nome}`, () => (S.frutasMut || []).includes(f.id), f.id);
  add('pesca1', 'Primeiro peixe', () => (S.peixes || 0) >= 1, 'i_pesca'); add('pesca100', 'Pescador de verdade', () => (S.peixes || 0) >= 100, 'i_pesca'); add('pesca1000', 'Rei do lago', () => (S.peixes || 0) >= 1000, 'i_pesca');
  add('px_dourado', 'Pegou um Dourado', () => (S.albumP || []).includes('px_dourado'), 'px_dourado'); add('px_pirarucu', 'Pegou um Pirarucu', () => (S.albumP || []).includes('px_pirarucu'), 'px_pirarucu');
  add('pomar_var', 'Pomar variado', () => FRUTAS.filter(x => !x.mutante).every(f => (S.albumF || []).includes(f.id)), 'fr_abacate');
  add('mu_todas', 'Cientista da roça', () => E.SEMENTES.filter(x => x.mutante).every(m => (S.mutantes || []).includes(m.id)), 'arcoiris');
  for (const q of [100, 200, 400]) add(`ca_${q}`, `${q} canteiros`, () => S.qtdCanteiros >= q, 'terra');
  add('to_5', 'Mão de ferro', () => S.toques >= 5e4, 'i_luva'); add('to_6', 'Mão lendária', () => S.toques >= 5e5, 'i_luva');
  add('cl_4', 'Celeiro cheio', () => S.colheitas >= 1e4, 'milho'); add('cl_5', 'Rei da colheita', () => S.colheitas >= 1e5, 'milho'); add('jo_4', 'Colecionador de joaninhas', () => S.joaninhas >= 500, 'joaninha');
  add('co_tudo', 'Fazenda completa', () => ['galinheiro', 'chiqueiro', 'curral', 'pomar', 'apiario', 'estufas', 'moinhos', 'celeiro'].every(zonaAtiva), 'casa');
  for (const q of [50, 100, 192]) add(`sa_${q}`, q === 192 ? 'Almanaque completo' : `${q} saberes`, () => S.arvore.length >= q, 'i_arvore');
})();
if (!FEIRA_ATIVA) for (let i = FITAS.length - 1; i >= 0; i--) if (/^fe\d$|^ev_feira_/.test(FITAS[i].id)) FITAS.splice(i, 1);
const FITA_POR = Object.fromEntries(FITAS.map(f => [f.id, f]));
// ícone de cada fita: mostra o que ela premia
const ICONE_FITA = { t: 'i_luva', pi: 'pintinho', g: 'galinha', po: 'porco', v: 'vaca', p1: 'pomar', cm: 'colmeia', e1: 'estufa', mo: 'moinho', tr: 'trator', co: 'cooperativa', a: 'terra', s: 'moeda', ps: 'moeda', c: 'milho', j: 'joaninha', r: 'i_semente', ar: 'i_arvore', rc: 'i_panela', fe: 'caminhao', ch: 'girassol', de: 'i_estrela', en: 'i_cesto', he: 'casarao' };
const iconeFita = id => (FITA_POR[id] && FITA_POR[id].ic) || ICONE_FITA[id] || ICONE_FITA[id.replace(/\d+$/, '')] || ICONE_FITA[id[0]] || 'i_fita';
function checarFitas() { const novas = []; for (const f of FITAS) if (!S.fitas.includes(f.id) && f.cond()) { S.fitas.push(f.id); novas.push(f.nome); } if (novas.length) { aviso(novas.length === 1 ? 'Fita: ' + novas[0] : `${novas.length} fitas novas: ${novas.slice(0, 2).join(', ')}${novas.length > 2 ? '…' : ''}`); som('fita'); } }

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
// fila de avisos: empilhados numa coluna (nunca um por cima do outro), no máximo 2 na tela; no modo Obras só os da obra
const filaAvisos = [];
function pilhaAvisos() { let p = document.getElementById('avisos'); if (!p) { p = document.createElement('div'); p.id = 'avisos'; p.setAttribute('aria-live', 'polite'); document.body.appendChild(p); } return p; }
function mostraAviso(txt, longo) { const d = document.createElement('div'); d.className = 'aviso' + (longo ? ' longo' : ''); d.textContent = txt; pilhaAvisos().appendChild(d); setTimeout(() => { d.remove(); proximoAviso(); }, longo ? 6000 : 2400); }
function proximoAviso() { while (filaAvisos.length && pilhaAvisos().children.length < 2) { const i = obras ? filaAvisos.findIndex(f => f[2]) : 0; if (i < 0) return; const [t, l] = filaAvisos.splice(i, 1)[0]; mostraAviso(t, l); } }
function aviso(txt, longo = false, daObra = false) { if (filaAvisos.some(f => f[0] === txt) || [...pilhaAvisos().children].some(e => e.textContent === txt)) return; filaAvisos.push([txt, longo, daObra || /^(Obras|Aí não dá|Girado)/.test(txt)]); if (filaAvisos.length > 8) filaAvisos.shift(); proximoAviso(); }
setInterval(() => { if (!obras) proximoAviso(); }, 500);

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
const ZONA_CONSTR = { pintinho: 'galinheiro', galinha: 'galinheiro', porco: 'chiqueiro', vaca: 'curral', pomar: 'pomar', colmeia: 'apiario', estufa: 'estufas', moinho: 'moinhos', trator: 'celeiro', cooperativa: 'celeiro' };
const zonaAtiva = z => !z || z === 'casa' || !!(S.construido && S.construido[z]);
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
  mapaDe = chaveMapa(); chaoCache = null;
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

// ---------- câmera ----------
const cv = $('tela'), c = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, zoom = 1, camX = 0, camY = 0;
// celular fraco: se os quadros demoram demais por alguns segundos, desenha em resolução 1x (pixel art continua nítida)
let qualidadeBaixa = localStorage.getItem('sitiozinho.leve') === '1', mediaQuadro = 16, quadrosLentos = 0;
function vigiaQuadro(dt) { if (qualidadeBaixa || document.hidden || dt > 500) return; mediaQuadro = mediaQuadro * 0.95 + dt * 0.05; quadrosLentos = mediaQuadro > 30 ? quadrosLentos + 1 : 0;
  if (quadrosLentos > 120 && (window.devicePixelRatio || 1) > 1) { qualidadeBaixa = true; localStorage.setItem('sitiozinho.leve', '1'); tamanho(); } }
function tamanho() {
  DPR = Math.min(qualidadeBaixa ? 1 : 2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  cv.width = W * DPR; cv.height = H * DPR;
}
function centraliza() { const g = Math.min(1, (S.possui.galinha + S.possui.porco + S.qtdCanteiros / 8) / 30); zoom = Math.max(H > W ? 0.66 : 0.55, Math.min(1.2, W / (420 + g * 300))); const [sx, sy] = proj(INICIO_ROCA[0] - 2 * (1 - g) + 0.5, INICIO_ROCA[1] - 2 * (1 - g) + 0.5); camX += W / 2 - sx; camY += H * (H > W ? 0.5 : 0.54) - sy; }
const proj = (x, y) => [(x - y) * TW / 2 * zoom + camX, (x + y) * TH / 2 * zoom + camY];
function limitaCam() { const wx = ((W / 2 - camX) / (32 * zoom) + (H / 2 - camY) / (16 * zoom)) / 2, wy = ((H / 2 - camY) / (16 * zoom) - (W / 2 - camX) / (32 * zoom)) / 2; const cl = clareira(), nx = Math.min(cl.x1 - 3, Math.max(cl.x0 + 2, wx)), ny = Math.min(cl.y1 - 2, Math.max(-1, wy)); if (nx !== wx || ny !== wy) { const [px, py] = proj(nx, ny); camX += W / 2 - px; camY += H / 2 - py; } }
// zoom: afasta até caber a fazenda inteira (calculado pelo tamanho dela) e aproxima até 2,6x
const ZOOM_MAX = 2.6;
function zoomCabe() { const c = clareira(), d = (c.x1 - c.x0) + (c.y1 - RIO[0]); return Math.min(1, (W - 24) / (d * 32), (H - 170) / (d * 16)); }
function zoomMin() { const c = clareira(), d = (c.x1 - c.x0) + (c.y1 - RIO[0]); return Math.max(0.1, Math.min(0.35, (W - 24) / (d * 32), (H - 170) / (d * 16))); }
function poeCentro(wx, wy, sy = H / 2) { const [px, py] = proj(wx, wy); camX += W / 2 - px; camY += sy - py; }
let camAnim = null; // animação suave de câmera (botões de zoom e "ver tudo")
function animaCam(z1, w1, sy) { const w0 = telaParaMundo(W / 2, H / 2); camAnim = { t: 0, z0: zoom, z1, w0, w1: w1 || w0, sy: sy || H / 2 }; }
function passoCam(dt) { if (!camAnim) return; const a = camAnim; a.t = Math.min(1, a.t + dt / 0.28); const e = 1 - Math.pow(1 - a.t, 3);
  zoom = a.z0 + (a.z1 - a.z0) * e; poeCentro(a.w0[0] + (a.w1[0] - a.w0[0]) * e, a.w0[1] + (a.w1[1] - a.w0[1]) * e, H / 2 + (a.sy - H / 2) * e); if (a.t >= 1) { camAnim = null; if (!verTudoAtivo) limitaCam(); } }
let verTudoAtivo = false;
function zoomSuave(f) { const base = camAnim ? camAnim.z1 : zoom; verTudoAtivo = false; animaCam(Math.min(ZOOM_MAX, Math.max(zoomMin(), base * f)), camAnim ? camAnim.w1 : null); }
function verTudo() { const c = clareira(); verTudoAtivo = true; animaCam(Math.max(zoomMin(), zoomCabe()), [(c.x0 + c.x1) / 2, (RIO[0] + c.y1) / 2], H / 2 + 20); som('pega'); }
function zoomEm(f, px = W / 2, py = H / 2) { camAnim = null; verTudoAtivo = false; const z0 = zoom; zoom = Math.min(ZOOM_MAX, Math.max(zoomMin(), zoom * f)); const k = zoom / z0; camX = px - (px - camX) * k; camY = py - (py - camY) * k; limitaCam(); }
$('zMais').onclick = () => zoomSuave(1.3); $('zMenos').onclick = () => zoomSuave(1 / 1.3); $('zTudo').onclick = verTudo;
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
function voar(wx, wy, atraso, alvo = 'hudMoedas') { const [px, py] = proj(wx, wy); const el = $(alvo), r = (el && !el.hidden ? el : $('hudMoedas')).getBoundingClientRect(); voo.push({ x0: px, y0: py - 24 * zoom, x1: r.left + 26, y1: r.top + r.height / 2, t: -atraso }); if (voo.length > 80) voo.shift(); }
function pulsaMoedas() { const el = $('hudMoedas'); el.classList.remove('pulsa'); void el.offsetWidth; el.classList.add('pulsa'); }
function flutua(wx, wy, txt, cor, alto = 30, leve = false) { flut.push({ wx, wy, txt, cor: cor || '#fff', t: 0, alto, leve }); if (flut.length > 60) flut.shift(); }

// ---------- canteiros ----------
const semente = id => E.SEMENTES.find(s => s.id === id) || FRUTA_ID[id] || PEIXE_ID[id];
// adubos: 4 por planta, cada um divide o tempo por 2; pedem nível da planta e custam N colheitas dela; nunca abaixo de 5 s
const ADUBO_NOME = ['Esterco curtido', 'Adubo de minhoca', 'Compostagem', 'Adubo da vó'];
const aduboDe = id => { let k = 0; while (temM(`adubo:${id}:${k + 1}`)) k++; return k; };
function tempoPlanta(s) { return Math.max(TEMPO_MIN, s.tempo / velCresc() / Math.pow(2, aduboDe(s.id))); }
const custoSemente = s => Math.ceil(Math.max(s.minimo, porSegSemBuff() * s.custoSeg));
// nível de cada planta: sobe colhendo (cada nível rende +10% naquela planta), até 50
const nivelPlanta = id => Math.min(PLANTA_NIVEL_MAX, 1 + Math.floor(Math.sqrt(((S.plantaXp || {})[id] || 0) / PLANTA_XP_DIV)));
const multPlanta = id => Math.pow(PLANTA_MULT_NIVEL, nivelPlanta(id) - 1);
const recompSemente = s => Math.max(s.minRecomp, porSegSemBuff() * s.recompSeg) * multColheita() * fxArv('colheita') * fxArv('planta:' + s.id) * multPlanta(s.id);
// cruzamento: plantar num canteiro vazio entre (4 lados) duas plantas diferentes pode gerar a mutante daquele par
const MUTANTES = [...E.SEMENTES.filter(x => x.mutante), ...FRUTAS.filter(x => x.mutante)];
const sementesDisponiveis = () => E.SEMENTES.filter(x => x.mutante ? (S.mutantes || []).includes(x.id) : nivel() >= x.nivel);
function vizinhos(i) { const p0 = campo(i), out = []; for (let j = 0; j < S.qtdCanteiros; j++) { if (j === i) continue; const q = campo(j); if (Math.abs(q[0] - p0[0]) + Math.abs(q[1] - p0[1]) === 1) out.push(j); } return out; }
function parCruza(i) { if (!tem('lib_cruza')) return null; const ids = vizinhos(i).map(j => S.canteiros[j] && S.canteiros[j].s).filter(Boolean);
  for (let k = MUTANTES.length - 1; k >= 0; k--) { const m = MUTANTES[k], [a, b] = m.pais; const ia = ids.indexOf(a); if (ia < 0) continue; const resto = ids.slice(); resto.splice(ia, 1); if (resto.includes(b)) return m; } return null; }
const chanceCruza = () => 0.03 * fxArv('cruza'); // rara: o caminho certo é a estufa de cruzamento
let mutForcada = -1; const forcaMutacao = i => { mutForcada = i; };
function estadoCanteiro(i) {
  const k = S.canteiros[i];
  if (!k || !k.s) return { vazio: true };
  const s = semente(k.s), dur = tempoPlanta(s);
  const passou = (Date.now() - k.em) / 1000 + (k.rega || 0);
  return { s, dur, passou, pronto: passou >= dur, frac: Math.min(1, passou / dur) };
}
function colher(i, silencioso) {
  const st = estadoCanteiro(i); if (!st.pronto) return 0;
  const s = st.s, q = tem('t8') && Math.random() < 0.15 ? 2 : 1, livre = capPaiol() - ocupadoPaiol();
  let vendeu = 0;
  if (livre <= 0) { if (!S.atravessador) { if (!silencioso) { aviso('Paiol cheio! Venda, cozinhe ou amplie o paiol.'); som('erro'); } return 0; } vendeu = q * precoVenda(s.id) * 0.5; }
  { const n0 = nivelPlanta(s.id); S.plantaXp = Object.assign({}, S.plantaXp, { [s.id]: ((S.plantaXp || {})[s.id] || 0) + 1 }); if (nivelPlanta(s.id) > n0) { const [x, y] = campo(i); flutua(x, y, `${s.nome} nível ${nivelPlanta(s.id)}!`, '#9be26a', 60); } }
  S.colheitas++; S.canteiros[i] = null; if (!S.albumS.includes(s.id)) S.albumS.push(s.id);
  if (vendeu) ganhar(vendeu); else guardaNoPaiol(s.id, Math.min(q, livre));
  if (s.efeito === 'pamonha') addBuff({ id: 'pamonha', nome: `Pamonha: toque x${tem('m5') ? 6 : 3}`, toque: tem('m5') ? 6 : 3, fim: Date.now() + 60000 });
  if (s.efeito === 'sol') addBuff({ id: 'sol-g', nome: 'Girassol: produção x2', mult: 2, fim: Date.now() + 600000 });
  const [x, y] = campo(i); pulos.push({ wx: x, wy: y, id: s.id, t: 0 });
  if (vendeu) { if (!silencioso) flutua(x, y, '+' + fmt(vendeu), '#ffe14d', 40); voar(x, y, voo.length * 0.035); }
  else { if (!silencioso) { flutua(x, y, `+${q} ${s.nome.toLowerCase()}`, '#c9f29b', 40); som('colhe'); } voar(x, y, silencioso ? voo.length * 0.035 : 0, 'btPaiol'); }
  return q;
}
function plantar(i, sid) {
  const s = semente(sid); if (!s || !estadoCanteiro(i).vazio) return false;
  if ((S.sacola[sid] || 0) > 0) S.sacola[sid]--;
  else { const custo = custoSemente(s); if (s.mutante || nivel() < s.nivel || S.saldo < custo) return false; S.saldo -= custo; }
  S.canteiros[i] = { s: sid, em: S.buffs.some(b => b.id === 'adubo') ? Date.now() - 1e10 : Date.now(), rega: 0 }; S.ultSemente = sid;
  const m = parCruza(i); if (m && (mutForcada === i || Math.random() < chanceCruza())) { mutForcada = -1; S.canteiros[i].s = m.id; const nova = !(S.mutantes || []).includes(m.id); if (nova) S.mutantes = [...(S.mutantes || []), m.id];
    const [x, y] = campo(i), [px, py] = proj(x, y); faisca(px, py - 20 * zoom); faisca(px, py - 30 * zoom); poofs.push({ wx: x, wy: y, t: 0 }); som('fita'); vibra([30, 30, 60]); flutua(x, y, 'Mutação!', '#d18cff', 30);
    if (nova) avisoLongo(`Mutação nova: ${m.nome}! Colha e transforme em semente no paiol.`); }
  return true;
}
$('btColher').onclick = () => { if (!podeBotaoRoca('colher')) return pedeMaquina('colheitadeira'); let n = 0, esperando = 0; for (let i = 0; i < S.qtdCanteiros; i++) { if (colher(i, true)) n++; else if (estadoCanteiro(i).pronto) esperando++; } if (n) som('colhe'); if (esperando) { aviso(`${n ? `Colheu ${n}. ` : ''}Paiol cheio: ${esperando} esperando no canteiro`); if (!n) som('erro'); } else if (n) aviso(`Colheu ${n} · paiol ${ocupadoPaiol()}/${capPaiol()}`); else aviso('Nada pronto ainda'); contadores(); };
// semente liberada que o jogador ainda não viu no seletor deixa o ⇄ dourado
const vistas = () => { try { return JSON.parse(localStorage.getItem('sitiozinho.vistas') || '[]'); } catch (e) { return []; } };
$('btTroca').onclick = ev => { ev.stopPropagation(); som('toque'); localStorage.setItem('sitiozinho.vistas', JSON.stringify(E.SEMENTES.filter(x => nivel() >= x.nivel).map(x => x.id))); abreSementes(-1); };
$('btPlantar').onclick = () => { if (!podeBotaoRoca('plantar')) return pedeMaquina('plantadeira');
  const sid = S.ultSemente; let n = 0;
  for (let i = 0; i < S.qtdCanteiros; i++) if (estadoCanteiro(i).vazio && plantar(i, sid)) n++;
  if (n) { som('planta'); aviso(`Plantou ${n} de ${semente(sid).nome.toLowerCase()}`); } else if (semente(sid).mutante && !(S.sacola[sid] > 0) && [...Array(S.qtdCanteiros).keys()].some(i => estadoCanteiro(i).vazio)) { aviso(`Sem sementes de ${semente(sid).nome}. Vire colheita em semente no paiol.`); abreSementes(-1); } else if ([...Array(S.qtdCanteiros).keys()].some(i => estadoCanteiro(i).vazio)) abreSementes(-1); else aviso('Todos os canteiros estão plantados');
};
let canteiroSel = -1;
function dicaCruzas() { const temS = id => sementesDisponiveis().some(x => x.id === id), nome = id => E.SEMENTES.find(x => x.id === id).nome;
  const l = MUTANTES.filter(m => m.pais.every(temS)); if (!l.length) return '';
  return `<div class="cruzas"><h5>Cruzamentos</h5><p class="dica">Cruze na Estufa de cruzamento (Loja → Enfeites). Plantar entre duas plantas diferentes também pode dar mutante, mas é raro.</p>${l.map(m => `<div class="cruza ${(S.mutantes || []).includes(m.id) ? 'feita' : ''}"><canvas data-ic="${m.pais[0]}"></canvas>+<canvas data-ic="${m.pais[1]}"></canvas>=<canvas data-ic="${m.id}" ${(S.mutantes || []).includes(m.id) ? '' : 'data-sil="1"'}></canvas><b>${(S.mutantes || []).includes(m.id) ? m.nome : '???'}</b></div>`).join('')}</div>`; }
function abreSementes(i) {
  canteiroSel = i; const nv = nivel();
  $('listaSementes').innerHTML = (i < 0 ? `<p class="dica"><b>${[...Array(S.qtdCanteiros).keys()].some(k => estadoCanteiro(k).vazio) ? 'Plantar em todos os canteiros vazios.' : 'Escolha a semente do botão Plantar.'}</b></p>` : '') + E.SEMENTES.filter(s => !s.mutante || (S.mutantes || []).includes(s.id)).map(s => {
    const cst = custoSemente(s), sac = S.sacola[s.id] || 0, ok = s.mutante ? sac > 0 : nv >= s.nivel, pode = ok && (sac > 0 || S.saldo >= cst), falta = ok && !pode ? ` <b class="falta">Faltam ${fmt(cst - S.saldo)} moedas.</b>` : '';
    return `<button class="item ${pode ? 'pode' : ''}${s.mutante ? ' mutante' : ''}" data-s="${s.id}" ${ok ? '' : 'disabled'}><canvas data-ic="${s.id}"></canvas><span><span class="nome">${s.nome}${s.id === S.ultSemente ? ' <small class="tag">atual</small>' : ''}</span><span class="sub">${ok ? `<small class="tag nv">Nv ${nivelPlanta(s.id)}</small>${s.mutante ? ' <small class="tag mut">mutante</small>' : ''} ${fmtT(tempoPlanta(s))} · colhe ~${fmt(recompSemente(s))}. ${s.desc}${falta}` : s.mutante ? 'Sem sementes. Colha e vire semente no paiol, ou cruze na estufa.' : `Libera no nível ${s.nivel}`}</span><span class="preco">${sac > 0 ? `<small class="tag">${fmt(sac)} guardadas</small>` : s.mutante ? '<small class="tag mut">não vende</small>' : `<img class="pxi mini" src="img/moeda.png" alt="">${fmt(cst)}`}</span></span></button>`;
  }).join('') + dicaCruzas();
  $('listaSementes').querySelectorAll('canvas[data-ic]').forEach(k => icone(k, k.dataset.ic, !!k.dataset.sil));
  $('dlgSemente').showModal();
}
$('listaSementes').addEventListener('click', ev => {
  const b = ev.target.closest('[data-s]'); if (!b || b.disabled) return;
  const sid = b.dataset.s; let n = 0;
  if (canteiroSel >= 0) n = plantar(canteiroSel, sid) ? 1 : 0;
  else for (let i = 0; i < S.qtdCanteiros; i++) if (estadoCanteiro(i).vazio && plantar(i, sid)) n++;
  S.ultSemente = sid; if (n) som('planta'); else if (!(S.sacola[sid] > 0) && S.saldo < custoSemente(semente(sid))) aviso(`${semente(sid).nome} escolhido. Planta quando juntar ${fmt(custoSemente(semente(sid)))} moedas.`); else if (canteiroSel < 0) aviso(`${semente(sid).nome} escolhido para Plantar`);
  $('dlgSemente').close(); contadores();
});

// ---------- buffs ----------
function addBuff(b) { S.buffs = S.buffs.filter(x => x.id !== b.id); S.buffs.push(b); }
function desenhaBuffs() { const ag = Date.now(); let h; const ic = { 'sol-g': 'girassol', pamonha: 'milho', 'sol-j': 'joaninha', mutirao: 'joaninha', ouro: 'joaninha', adubo: 'broto', freguesia: 'i_cesto' }; h = S.buffs.map(b => `<span class="buff" title="${esc(b.nome)}"><img class="pxi" src="img/${ic[b.id] || 'moeda'}.png" alt=""><span class="bn">${esc(b.nome)}</span><span class="bc">${esc((String(b.nome).match(/x\d+/) || [''])[0])}</span> · ${fmtT((b.fim - ag) / 1000)}</span>`).join(''); h = cardEncomenda() + h; if ($('buffs')._h !== h) { $('buffs').innerHTML = h; $('buffs')._h = h; } }

// ---------- joaninha ----------
let proxJoaninha = Date.now() + 25000;
function agendaJoaninha() { let f = 1; if (tem('s1')) f *= 1.2; if (tem('s4')) f *= 1.3; if (tem('c5')) f *= 1.2; proxJoaninha = Date.now() + (E.JOANINHA.minSeg + Math.random() * (E.JOANINHA.maxSeg - E.JOANINHA.minSeg)) * 1000 / f; }
function soltaJoaninha() { joaninha = { ouro: Math.random() < (tem('s6') ? 0.21 : 0.07), t: 0, dur: E.JOANINHA.fica * (tem('s3') ? 2 : 1), x0: 0.15 + Math.random() * 0.7, y0: 0.25 + Math.random() * 0.4, fx: 0.5 + Math.random(), fy: 0.7 + Math.random() }; som('joaninha'); }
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

// lance de cerca desenhado pixel a pixel (16 px de lote, pixel grande como o resto da arte)
const LANCES = {};
function lanceCerca(porteira) {
  const ch = porteira === 'm' ? 'm' : porteira ? 'p' : 'c'; if (LANCES[ch]) return LANCES[ch]; const soMourao = ch === 'm'; if (soMourao) porteira = false;
  const W2 = 20, H2 = 22, cv2 = document.createElement('canvas'); cv2.width = W2; cv2.height = H2; const g = cv2.getContext('2d');
  const px = (x, y, cor) => { g.fillStyle = cor; g.fillRect(x, y, 1, 1); };
  const OL = '#3b2412', C1 = porteira ? '#e8b878' : '#d79a5a', C2 = porteira ? '#c98f4e' : '#b07238', C3 = porteira ? '#8e5a2a' : '#7a4a22';
  const chao = x => 12 + Math.floor((x - 2) / 2); // linha do chão, descendo 1 a cada 2 px
  // ripas (duas), com contorno, luz em cima e sombra embaixo; veio da madeira a cada tantos pixels
  if (!soMourao) for (const h of porteira ? [3, 6, 9] : [4, 8]) for (let x = 3; x <= 18; x++) { const y = chao(x) - h; px(x, y - 1, OL); px(x, y, C1); px(x, y + 1, (x * 7 + h) % 9 === 0 ? C3 : C2); px(x, y + 2, OL); }
  if (porteira) for (let x = 4; x <= 17; x++) { const y = chao(x) - 3 - Math.round((x - 4) * 6 / 13); px(x, y, C1); px(x, y + 1, OL); } // travessa da porteira
  // mourão no começo do lance: 3 px de largura, topo chanfrado
  const x0 = 1, yb = chao(2) + 1, yt = yb - 13;
  for (let y = yt; y <= yb; y++) { px(x0 - 1, y, OL); px(x0, y, '#9a6230'); px(x0 + 1, y, '#7a4a22'); px(x0 + 2, y, C3); px(x0 + 3, y, OL); }
  px(x0, yt - 1, OL); px(x0 + 1, yt - 1, OL); px(x0 + 2, yt - 1, OL); px(x0, yt, '#c98f4e'); px(x0 + 1, yt, '#c98f4e'); px(x0 - 1, yb + 1, '#2a4a1488'); px(x0 + 3, yb + 1, '#2a4a1488');
  return (LANCES[ch] = cv2);
}

// ---------- desenho ----------
let tempo = 0, prontos = 0;
function desenha() {
  c.setTransform(DPR, 0, 0, DPR, 0, 0); c.imageSmoothingEnabled = false;
  const s = zoom; alvos = []; const spr = DES.spr, cx = DES.caixaSpr;
  if (MUNDO && mapaDe !== chaveMapa()) montaMapa();
  { if (!fundoCeu || fundoCeu.h !== H) { fundoCeu = c.createLinearGradient(0, 0, 0, H); fundoCeu.addColorStop(0, '#4f9a33'); fundoCeu.addColorStop(1, '#438a2b'); fundoCeu.h = H; } c.fillStyle = fundoCeu; c.fillRect(0, 0, W, H); }
  // chão pronto numa imagem só (grama, rio, caminho)
  const ch = chao();
  // desenha só o pedaço do chão que aparece na tela (a imagem inteira, grande, travava o celular a cada quadro)
  if (ch) { const dx = camX - ch.ox * s, dy = camY - ch.oy * s, u0 = Math.max(0, Math.floor(-dx / s)), v0 = Math.max(0, Math.floor(-dy / s)), u1 = Math.min(ch.cv.width, Math.ceil((W - dx) / s) + 1), v1 = Math.min(ch.cv.height, Math.ceil((H - dy) / s) + 1);
    if (u1 > u0 && v1 > v0) c.drawImage(ch.cv, u0, v0, u1 - u0, v1 - v0, dx + u0 * s, dy + v0 * s, (u1 - u0) * s, (v1 - v0) * s); }
  // brilho da água
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = Math.max(1, 1.5 * s);
  // brilhos do rio num traço só (24 traços separados travavam o quadro no celular)
  c.globalAlpha = 0.7; c.beginPath(); for (let i = 0; i < 24; i++) { if (Math.sin(tempo * 2 + i) < -0.2) continue; const k = ((tempo * 0.03 + i / 24) % 1) * 56 - 16; const [x1, y1] = proj(k, RIO[0] + 0.5 + (i % 2) * 1.0); c.moveTo(x1 - 6 * s, y1); c.lineTo(x1 + 6 * s, y1 + 3 * s); } c.stroke();
  c.globalAlpha = 1;
  const somb = (px, py, rx) => { c.fillStyle = 'rgba(20,40,10,.22)'; c.beginPath(); c.ellipse(px, py, rx * s, rx * 0.45 * s, 0, 0, 7); c.fill(); };
  // itens ordenados por profundidade
  const itens = [];
  MATA.forEach(([x, y, k, n, anel], i) => { const [qx, qy] = proj(x, y); if (qx < -90 * s || qx > W + 90 * s || qy < -20 || qy > H + 160 * s) return; itens.push({ d: x + y, f: () => { const [px, py] = [qx, qy]; if (anel >= 0) somb(px, py, 18 * k); spr(c, anel >= 2 ? n + '_e' : n, px, py, s, k * (n === 'ipe' ? 0.8 : 0.95), i % 2 === 1); } }); });
  FLORES.forEach(([x, y, cor], i) => itens.push({ d: x + y - 0.5, f: () => { const [px, py] = proj(x, y); if (i % 4 === 0) { spr(c, 'arbusto', px, py, s); return; } const q = Math.max(1, Math.round(2 * s)); c.fillStyle = cor; c.fillRect(px - q, py - 2 * q, q * 2, q * 2); c.fillRect(px + 3 * q, py - q, q * 2, q * 2); c.fillRect(px - 4 * q, py, q * 2, q * 2); c.fillStyle = '#ffe14d'; c.fillRect(px - q / 2, py - 1.5 * q, q, q); } }));
  // cerca em volta da fazenda inteira: mesmo lance dos cercados, porteira onde a estrada sai, aberta sobre o rio
  { const I = ilha(), k4 = [[I.x0, I.y0], [I.x1, I.y0], [I.x1, I.y1], [I.x0, I.y1]], sc = 2 * s;
    for (let k = 0; k < 4; k++) { const [ax, ay] = k4[k], [bx, by] = k4[(k + 1) % 4], n = Math.round(Math.hypot(bx - ax, by - ay));
      for (let i = 0; i < n; i++) { let x1 = ax + (bx - ax) * i / n, y1 = ay + (by - ay) * i / n, x2 = ax + (bx - ax) * (i + 1) / n, y2 = ay + (by - ay) * (i + 1) / n; if (x2 + y2 < x1 + y1) [x1, y1, x2, y2] = [x2, y2, x1, y1];
        const ym = (y1 + y2) / 2; if (ym > RIO[0] && ym < RIO[1] && x1 === x2) continue; // rio passa por baixo
        const [pa, pb] = proj(x1, y1); if (pa < -80 * s || pa > W + 80 * s || pb < -60 * s || pb > H + 60 * s) continue;
        const porteira = x1 === x2 && x1 === I.x1 && ym > 5 && ym < 6;
        itens.push({ d: (x1 + x2) / 2 + ym, f: () => { const [pa, pb] = proj(x1, y1), [qa, qb] = proj(x2, y2), esq = qa < pa, im = lanceCerca(porteira), x = Math.min(pa, qa), y = Math.min(pb, qb);
          c.save(); if (esq) { c.translate(pa + 2 * sc, 0); c.scale(-1, 1); c.drawImage(im, 0, y - 12 * sc, im.width * sc, im.height * sc); } else c.drawImage(im, x - 2 * sc, y - 12 * sc, im.width * sc, im.height * sc); c.restore(); } }); } }
    { const [x, y] = k4[2]; itens.push({ d: x + y, f: () => { const [pa, pb] = proj(x, y), im = lanceCerca('m'); c.drawImage(im, pa - 2 * sc, pb - 12 * sc, im.width * sc, im.height * sc); } }); } }
  // cercados em pixel art: um lance por lote, mourões nos cantos, porteira no lado de cima; casinha de cada bicho no canto
  for (const zid of Object.keys(ZONAS)) { const Z = ZONAS[zid]; if (!Z.cerca || !zonaAtiva(zid)) continue; if (false) continue; const B = caixaZona(zid), k4 = [[B.x0, B.y0], [B.x1, B.y0], [B.x1, B.y1], [B.x0, B.y1]], sc = 2 * s;
    for (let k = 0; k < 4; k++) { const [ax, ay] = k4[k], [bx, by] = k4[(k + 1) % 4], n = Math.round(Math.hypot(bx - ax, by - ay));
      for (let i = 0; i < n; i++) { let x1 = ax + (bx - ax) * i / n, y1 = ay + (by - ay) * i / n, x2 = ax + (bx - ax) * (i + 1) / n, y2 = ay + (by - ay) * (i + 1) / n; if (x2 + y2 < x1 + y1) [x1, y1, x2, y2] = [x2, y2, x1, y1];
        const porteira = k === 0 && i === Math.floor(n / 2);
        itens.push({ d: (x1 + x2) / 2 + (y1 + y2) / 2, f: () => { const [pa, pb] = proj(x1, y1), [qa, qb] = proj(x2, y2); const esq = qa < pa;
          const im = lanceCerca(porteira), x = Math.min(pa, qa), y = Math.min(pb, qb);
          c.save(); if (esq) { c.translate(pa + 2 * sc, 0); c.scale(-1, 1); c.drawImage(im, 0, y - 12 * sc, im.width * sc, im.height * sc); } else c.drawImage(im, x - 2 * sc, y - 12 * sc, im.width * sc, im.height * sc); c.restore(); } }); } }
    { const [x, y] = k4[2]; itens.push({ d: x + y, f: () => { const [pa, pb] = proj(x, y), im = lanceCerca('m'); c.drawImage(im, pa - 2 * sc, pb - 12 * sc, im.width * sc, im.height * sc); } }); }
    if (Z.casinha) { const fx = EVOL[zid] ? faixaEvol(nivelEvol(zid)) : 0, cx2 = B.x0 + Math.min(1.6 + 0.45 * fx, (B.x1 - B.x0) / 2), cy2 = B.y0 + Math.min(1.5 + 0.45 * fx, (B.y1 - B.y0) / 2), sp = EVOL[zid] ? sprEvol(zid) : Z.casinha; itens.push({ d: cx2 + cy2, f: () => { const [px, py] = proj(cx2, cy2); c.fillStyle = 'rgba(122,82,44,.55)'; c.beginPath(); c.ellipse(px, py - 2 * s, (26 + 5 * fx) * s, (13 + 2.5 * fx) * s, 0, 0, Math.PI * 2); c.fill(); somb(px, py, 20); const kc = (EVOL[zid] ? 1.2 + 0.14 * fx + 0.01 * (nivelEvol(zid) % 7) : 1) * festaEsc(zid), gc = !!(S.girada && S.girada[zid]); spr(c, sp, px, py, s, kc, gc); alvos.push({ ...cx(sp, px, py, s), r: DES.retSpr(sp, px, py, s, kc, gc), tipo: 'casa', x: cx2, y: cy2, zid }); } }); } }
  // canteiros
  prontos = 0;
  for (let i = 0; i < S.qtdCanteiros; i++) {
    const [x, y] = campo(i), st = estadoCanteiro(i); if (st.pronto) prontos++;
    itens.push({ d: x + y - 0.9, f: () => { const [px, py] = proj(x, y); spr(c, 'terra', px, py, s); alvos.push({ x0: px - 30 * s, x1: px + 30 * s, y0: py - 28 * s, y1: py + 16 * s, tipo: 'canteiro', i }); } });
    if (!st.vazio) itens.push({ d: x + y, f: () => { const [px, py] = proj(x, y);
      if (st.frac < 0.55) spr(c, 'broto', px, py, s, 0.7 + st.frac * 0.6);
      else { const bal = st.pronto ? 1 + Math.sin(tempo * 3 + i) * 0.025 : 0.75 + st.frac * 0.2; if (!st.pronto) c.globalAlpha = 0.9; spr(c, st.s.id, px, py, s, bal); c.globalAlpha = 1; }
      if (st.pronto) D.brilho(c, px, py, s, tempo + i); } });
  }
  // canteiro para arar
  if (S.qtdCanteiros < E.CANTEIRO.max && !modoArar) { const [cx0, cy0] = casaDoMais(), x = cx0 + 0.5, y = cy0 + 0.5; itens.push({ d: x + y, f: () => { const [px, py] = proj(x, y); const pul = 1 + Math.sin(tempo * 4) * 0.04; DES.losango(c, px, py, TW / 2 * s * .84 * pul, TH / 2 * s * .84 * pul); c.fillStyle = 'rgba(255,255,255,.18)'; c.fill(); c.setLineDash([5 * s, 4 * s]); c.strokeStyle = '#fff'; c.lineWidth = 2 * s; c.stroke(); c.setLineDash([]); c.fillStyle = '#fff'; c.strokeStyle = '#3b6d12'; c.lineWidth = 3 * s; c.font = `800 ${20 * s}px "Baloo 2", Nunito`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('+', px, py - 4 * s); c.fillText('+', px, py - 4 * s); { const t2 = isFinite(custoArar()) ? fmt(custoArar()) : 'Limite do desafio'; c.font = `800 ${Math.max(10, 11 * s)}px "Baloo 2", Nunito`; c.lineWidth = 3; c.strokeStyle = '#3b2412'; c.fillStyle = S.saldo >= custoArar() ? '#ffe14d' : '#ffb3a6'; c.strokeText(t2, px, py + 10 * s); c.fillText(t2, px, py + 10 * s); } alvos.push({ x0: px - 28 * s, x1: px + 28 * s, y0: py - 14 * s, y1: py + 14 * s, tipo: 'arar' }); } }); }
  // enfeites fixos: cerejeiras, poço, espantalho
  desenhaDecos(itens, s);
  // casa (sempre)
  { const [x, y] = itensZona('casa')[0]; itens.push({ d: x + y, f: () => { const [px, py] = proj(x, y); const fc = faseCasa(); spr(c, fc, px, py, s, 1, viraItem('casa', 0, false)); fumaca(px + 14 * s, py - (fc === 'casa' ? 122 : fc === 'casa2' ? 140 : 160) * s, s); alvos.push({ ...cx(fc, px, py, s, 1, .4), r: DES.retSpr(fc, px, py, s, 1, viraItem('casa', 0, false)), tipo: 'casa', casaPrincipal: true, x, y }); } }); }
  // construções e árvores compradas
  const lugar = (id, pos, zona) => { const q = Math.min(LIMITE[id], S.possui[id]); for (let i = 0; i < q; i++) { let [x, y] = pos[i] || pos[0]; let vira = zona ? viraItem(zona, i, i % 2 === 1) : i % 2 === 1; if (id === 'trator') { const B = zonaAtiva('celeiro') ? caixaZona('celeiro') : null; if (B) { x = B.x1 + 0.7; y = B.y0 + 0.9 + i * 1.2; } vira = true; } /* estacionados ao lado do celeiro */ itens.push({ d: x + y, f: () => { const [px, py0] = proj(x, y), lv = zona ? levanta('item', zona, i) : 0; if (lv) sombraLevanta(px, py0, s, PE_ITEM[zona] * 14); const py = py0 - lv * s; if (id === 'pomar' || id === 'colmeia' || id === 'trator') somb(px, py, id === 'pomar' ? 16 : 12); const bal = (id === 'pomar' ? 1 + Math.sin(tempo * 1.5 + i) * 0.012 : 1) * (zona ? festaEsc(zona, i) : 1); const sp = (id === 'pomar' || id === 'estufa' || id === 'colmeia' || id === 'cooperativa') ? sprEvol(ZONA_DE[id]) : id; if (id === 'moinho') desenhaMoinho(px, py, s * festaEsc('moinhos', i), i, vira); else spr(c, sp, px, py, s, bal, vira); alvos.push({ ...cx(id, px, py, s), r: id === 'moinho' ? null : DES.retSpr(sp, px, py, s, bal, vira), tipo: 'prod', id, x, y, zona, i }); } }); } };
  for (const id of ['pomar', 'colmeia', 'estufa', 'moinho', 'cooperativa']) lugar(id, itensZona(ZONA_DE[id]), ZONA_DE[id]);
  lugar('trator', SEDE.trator);
  // muitos bichos: fora da tela não desenha; de longe vai sem sombra e sem toque (fica leve no celular)
  const longe = s < 0.5 && bichos.length > 60;
  for (const b of bichos) if (b.nasce !== -1) { const [qx, qy] = proj(b.x, b.y); if (qx < -40 || qx > W + 40 || qy < -40 || qy > H + 60) continue;
    if (longe) { itens.push({ d: b.x + b.y, f: () => spr(c, b.id, qx, qy, s, 1, b.v < 0) }); continue; }
    itens.push({ d: b.x + b.y, f: () => { const [px, py] = proj(b.x, b.y); const kn = b.nasce >= 1 ? 1 : 1 + 2.7 * Math.pow(b.nasce - 1, 3) + 1.7 * Math.pow(b.nasce - 1, 2); const pulo = Math.sin(b.pulo * Math.PI) * 14 * s; const passo = Math.abs(Math.sin((tempo + b.fase) * 8)) * (b.espera > 0 ? 0 : 1.5) * s; somb(px, py, { pintinho: 6, galinha: 8, porco: 11, vaca: 14 }[b.id]); spr(c, b.id, px, py - pulo - passo, s, Math.max(0.01, kn), b.v < 0); alvos.push({ ...cx(b.id, px, py - pulo, s, 1, .5), r: DES.retSpr(b.id, px, py - pulo - passo, s, Math.max(0.01, kn), b.v < 0), tipo: 'bicho', b }); } }); }
  if (S.heroi && !obras) { const B = caixaZona('casa'), a = [B.x1 + 0.6, (B.y0 + B.y1) / 2 + 0.9], q = (S.rocaPos || [])[0] || INICIO_ROCA, bq = [q[0] - 0.9, q[1] - 0.7];
    const u = (tempo % 28) / 28, k = u < 0.35 ? u / 0.35 : u < 0.5 ? 1 : u < 0.85 ? 1 - (u - 0.5) / 0.35 : 0, anda = u < 0.35 || (u >= 0.5 && u < 0.85), volta = u >= 0.5 && u < 0.85;
    const hx = a[0] + (bq[0] - a[0]) * k, hy = a[1] + (bq[1] - a[1]) * k, dx = (bq[0] - bq[1]) - (a[0] - a[1]), vira = volta ? dx > 0 : dx < 0;
    itens.push({ d: hx + hy, f: () => { const [px, py] = proj(hx, hy), sp = 'h_' + S.heroi, pul = heroiPulo > tempo ? Math.sin((heroiPulo - tempo) / 0.45 * Math.PI) * 12 * s : 0, bob = anda ? Math.abs(Math.sin(tempo * 8)) * 2 * s : 0;
      c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(px, py, 11 * s, 4.5 * s, 0, 0, 6.283); c.fill(); spr(c, sp, px, py - pul - bob, s, 1, vira); alvos.push({ ...cx(sp, px, py, s), r: DES.retSpr(sp, px, py - pul - bob, s, 1, vira), tipo: 'heroi', x: hx, y: hy }); } }); }
  desenhaCaminhao(itens, s);
  itens.sort((a, b) => a.d - b.d); for (const it of itens) it.f();
  desenhaEvolMapa(s);
  for (const p of poofs) { const [px, py] = proj(p.wx, p.wy); for (let k = 0; k < 8; k++) { const a = k * 0.785, r = (8 + p.t * 34) * s, q = (10 - p.t * 7) * s; c.globalAlpha = 1 - p.t; c.fillStyle = k % 2 ? '#ffffff' : '#fff2c4'; c.fillRect(px + Math.cos(a) * r - q / 2, py - 18 * s + Math.sin(a) * r * 0.6 - q / 2, q, q); } } c.globalAlpha = 1;
  for (const p of pulos) { const [px, py] = proj(p.wx, p.wy); c.globalAlpha = 1 - p.t * p.t; spr(c, p.id, px, py - Math.sin(p.t * Math.PI) * 40 * s - p.t * 20 * s, s, 1 + p.t * 0.3); } c.globalAlpha = 1;
  // sombra de nuvens passando
  for (const n of nuvens) { const [px, py] = proj(n.x, n.y); c.fillStyle = 'rgba(10,40,0,.08)'; c.beginPath(); c.ellipse(px, py, n.r * 70 * s, n.r * 32 * s, 0, 0, 7); c.ellipse(px + n.r * 40 * s, py + 10 * s, n.r * 50 * s, n.r * 24 * s, 0, 0, 7); c.fill(); }
  // passarinhos
  c.fillStyle = '#3b2412'; for (const p of passaros) { const b = Math.sin(tempo * 14 + p.fase) > 0 ? 1 : 0, q = 2; const x = Math.round(p.x), y = Math.round(p.y + Math.sin(tempo * 2 + p.fase) * 4); c.fillRect(x - 3 * q, y - b * q, 2 * q, q); c.fillRect(x - q, y, 2 * q, q); c.fillRect(x + q, y - b * q, 2 * q, q); }
  noite();
  desenhaArar(s); desenhaObras(s);
  desenhaChuva();
  // flutuantes
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (!obras) desenhaLotes(s);
  for (const f of flut) { const [px, py] = proj(f.wx, f.wy); const a = (1 - f.t) * (f.leve ? 0.75 : 1); c.globalAlpha = Math.max(0, a); c.font = `800 ${Math.max(f.leve ? 12 : 14, (f.leve ? 15 : 20) * s)}px "Baloo 2", Nunito`; c.lineWidth = 4; c.strokeStyle = '#3b2412'; const yy = py - f.alto * s - f.t * 50; c.strokeText(f.txt, px, yy); c.fillStyle = f.cor; c.fillText(f.txt, px, yy); c.globalAlpha = 1; }
  // joaninha (na tela)
  if (joaninha) { const j = joaninha, jx = W * (j.x0 + Math.sin(j.t * j.fx) * 0.18), jy = H * (j.y0 + Math.sin(j.t * j.fy * 1.3) * 0.12); const sc = Math.max(2.8, zoom * 2.8); const al = Math.max(0, Math.min(1, j.t * 2, (j.dur - j.t) * 2));
    c.save(); c.globalAlpha = al; c.translate(jx, jy);
    // raios dourados girando
    c.save(); c.rotate(tempo * 0.8); c.fillStyle = 'rgba(255,206,60,.55)'; for (let k = 0; k < 10; k++) { c.rotate(Math.PI / 5); c.beginPath(); c.moveTo(0, 0); c.lineTo(-8, -62); c.lineTo(8, -62); c.fill(); } c.restore();
    // brilho suave (sem disco sólido: no celular o disco claro estourava e virava uma bola branca)
    { const g = c.createRadialGradient(0, 0, 6, 0, 0, 46); g.addColorStop(0, 'rgba(255,214,70,.5)'); g.addColorStop(1, 'rgba(255,214,70,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 46 + Math.sin(tempo * 6) * 4, 0, 7); c.fill(); }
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
const VAGA = []; { let sd = 11; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 12; i++) VAGA.push({ x: [-1, 21.6, 7][i % 3] + rnd() * (i % 3 === 2 ? 7 : 1.2), y: i % 3 === 2 ? 20 + rnd() * 1.5 : 1 + rnd() * 18, f: rnd() * 6.28 }); for (let i = 0; i < 8; i++) VAGA.push({ x: 3 + rnd() * 11, y: 3 + rnd() * 11, f: rnd() * 6.28 }); }
const vagaPegos = new Map(); let avisouNoite = -1;
function luzDoDia() { const u = window.SITIO_U ?? (Date.now() / 1000 % CICLO) / CICLO; const sm = v => v * v * (3 - 2 * v);
  const n = u < .58 ? 0 : u < .68 ? sm((u - .58) / .1) : u < .9 ? 1 : sm(1 - (u - .9) / .1);
  const q = u > .52 && u < .7 ? Math.sin(Math.PI * (u - .52) / .18) : u > .88 ? Math.sin(Math.PI * (u - .88) / .12) * .6 : 0;
  return { n, q, id: Math.floor(Date.now() / 1000 / CICLO) }; }
function noite() { const L = luzDoDia(), s = zoom; if (L.n < 0.01 && L.q < 0.01) return;
  c.save();
  if (L.q > 0.01) { c.globalCompositeOperation = 'overlay'; c.fillStyle = `rgba(255,120,40,${L.q * 0.42})`; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgba(255,200,170,${L.q * 0.25})`; c.fillRect(0, 0, W, H); }
  if (L.n > 0.01) { c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgba(78,92,158,${L.n * 0.62})`; c.fillRect(0, 0, W, H); }
  // luzes: janelas da casa, estufas e cooperativa
  c.globalCompositeOperation = 'lighter';
  const luz = (x, y, r, a, cor) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${cor},${a})`); g.addColorStop(1, `rgba(${cor},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  const a = L.n * (0.85 + Math.sin(tempo * 3) * 0.05);
  { const [px, py] = proj(...itensZona('casa')[0]); const fc = faseCasa(); for (const [dx, dy] of fc === 'casa' ? [[-45, -32], [-17, -32]] : fc === 'casa2' ? [[-30, -40], [10, -40], [-30, -80]] : [[-50, -45], [0, -45], [40, -50], [-20, -95]]) { luz(px + dx * s, py + dy * s, 34 * s, a * .75, '255,200,110'); if (fc === 'casa') { c.fillStyle = `rgba(255,214,120,${a * .55})`; c.fillRect(px + (dx - 6) * s, py + (dy - 6) * s, 12 * s, 11 * s); } } luz(px + 36 * s, py - 34 * s, 30 * s, a * .45, '255,190,100'); luz(px, py - 30 * s, 110 * s, a * .22, '255,170,90'); }
  for (let i = 0; i < Math.min(3, S.possui.estufa); i++) { const [px, py] = proj(...itensZona('estufas')[i]); luz(px, py - 36 * s, 80 * s, a * .35, '190,255,150'); }
  luzDecos(a, s, luz);
  if (S.possui.cooperativa) { const [px, py] = proj(...itensZona('celeiro')[0]); luz(px, py - 40 * s, 90 * s, a * .3, '255,196,110'); }
  { const [px, py] = proj(1.1, 3.4); luz(px, py - 50 * s, 60 * s, a * .4, '255,210,140'); }
  // vaga-lumes: tocáveis à noite
  if (L.n > 0.6) { if (avisouNoite !== L.id) { avisouNoite = L.id; aviso('Anoiteceu! Toque nos vaga-lumes'); }
    VAGA.forEach((v, i) => { if (vagaPegos.get(i) === L.id) return; const [px, py] = proj(v.x + Math.sin(tempo * .7 + v.f) * .6, v.y + Math.cos(tempo * .5 + v.f) * .6); const y = py - 26 * s - Math.sin(tempo * 1.3 + v.f) * 10 * s; const pisca = 0.6 + 0.4 * Math.sin(tempo * 5 + v.f * 3);
      luz(px, y, 22 * s + 6, (L.n - .5) * 1.6 * pisca, '230,255,120'); c.fillStyle = `rgba(255,255,200,${pisca})`; const q = Math.max(3, 4 * s); c.fillRect(px - q / 2, y - q / 2, q, q);
      alvos.push({ x0: px - 30, x1: px + 30, y0: y - 30, y1: y + 30, tipo: 'vagalume', i, id: L.id, px, py: y }); }); }
  c.restore(); }
// pás do moinho (desenhadas em pixel, giram sempre)
// moinho por nível: vento (pás), pedra (pás), vapor (fumaça), moageira (fumaça leve)
function desenhaMoinho(px, py, s, i, vira) {
  const n = idxArte('moinhos', nivelEvol('moinhos')), spr = DES.spr;
  if (n === 0) { spr(c, 'torre', px, py, s); pas(px - 5 * 1.3 * s, py - 57.5 * 1.3 * s, s, tempo * 1.6 + i); return; }
  if (n === 1) { spr(c, 'torre2', px, py, s, 1, vira); pas(px + (vira ? 2 : -2) * 1.3 * s, py - 78 * 1.3 * s, s, tempo * 2 + i); return; }
  if (n >= 4) { spr(c, EVOL.moinhos.spr[n], px, py, s, 1, vira); return; }
  spr(c, n === 2 ? 'moinho3' : 'moinho4', px, py, s, 1, vira);
  if (n === 3) return; const ox = -12, oy = 110, k = 1.2;
  for (let j = 0; j < 3; j++) { const u = (tempo * 0.5 + j / 3 + i * 0.37) % 1, r = (3 + u * 7) * s * k;
    c.fillStyle = `rgba(235,235,235,${0.55 * (1 - u)})`; c.beginPath(); c.arc(px + ((vira ? -ox : ox) + u * 8) * s, py - (oy + u * 26) * s, r, 0, 7); c.fill(); }
}
function pas(x, y, s, a) { const q = Math.max(1, Math.round(2 * s)); c.save(); c.translate(x, y); c.scale(0.8, 1); c.rotate(a);
  for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.fillStyle = '#4a2a12'; c.fillRect(-q, -q, q * 2, -52 * s); c.fillStyle = '#f3ead6'; c.fillRect(q, -12 * s, 12 * s, -38 * s); c.fillStyle = '#8a5a2e'; for (let t = 0; t < 5; t++) c.fillRect(q, -12 * s - t * 9 * s, 12 * s, q); c.fillRect(q + 11 * s, -12 * s, q, -38 * s); }
  c.fillStyle = '#3b2412'; c.beginPath(); c.arc(0, 0, 5 * s, 0, 7); c.fill(); c.fillStyle = '#c98a4b'; c.beginPath(); c.arc(0, 0, 3 * s, 0, 7); c.fill(); c.restore(); }
// fumaça da chaminé
function fumaca(x, y, s) { for (let k = 0; k < 3; k++) { const f = ((tempo * 0.35 + k / 3) % 1); c.globalAlpha = 0.55 * (1 - f); c.fillStyle = '#f4f1ea'; const r = (3 + f * 6) * s; c.fillRect(Math.round(x + f * 10 * s - r), Math.round(y - f * 34 * s - r), r * 2, r * 2); } c.globalAlpha = 1; }
// chão desenhado uma vez numa imagem grande
let chaoCache = null, fundoMata = null, fundoCeu = null; 
function chao() {
  if (chaoCache) return chaoCache;
  if (!DES.carregado()) return null;
  if (!MUNDO || mapaDe !== chaveMapa()) montaMapa();
  const { x0, x1, y0, y1 } = MUNDO, nx = x1 - x0, ny = y1 - y0;
  const ox = (y1 - 1 - x0) * 32 + 64, oy = 64; const cv2 = document.createElement('canvas'); cv2.width = (nx + ny) * 32 + 128; cv2.height = (nx + ny) * 16 + 128;
  const g = cv2.getContext('2d'); g.imageSmoothingEnabled = false;
  const gr = document.createElement('canvas'); gr.width = gr.height = 64; { const q = gr.getContext('2d'); if (DES.IMG.grama.naturalWidth) q.drawImage(DES.IMG.grama, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.3; q.fillStyle = '#66c63e'; q.fillRect(0, 0, 64, 64); }
  const gr2 = document.createElement('canvas'); gr2.width = gr2.height = 64; { const q = gr2.getContext('2d'); q.drawImage(gr, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.07; q.fillStyle = '#143d05'; q.fillRect(0, 0, 64, 64); }
  const gr3 = document.createElement('canvas'); gr3.width = gr3.height = 64; { const q = gr3.getContext('2d'); q.drawImage(gr, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.28; q.fillStyle = '#0d3a06'; q.fillRect(0, 0, 64, 64); }
  // estrada, carreadores da roça e trilha da casa
  const caminho = new Set(); // sem estrada: a casa e tudo mais mudam de lugar, e o caminhão está desligado
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const px = (x - y) * 32 + ox, py = (x + y - x0 - y0 + 1) * 16 + oy;
    const agua = y + 0.5 > RIO[0] && y + 0.5 < RIO[1];
    if (!limpo(x + .5, y + .5)) continue; // fora da fazenda: só o fundo
    const n = agua ? 'agua' : caminho.has(x + ',' + y) ? 'caminho' : 'grama';
    const im = n === 'grama' ? (limpo(x + .5, y + .5) ? ((x + y) & 1 ? gr2 : gr) : gr3) : DES.IMG[n]; if (im.width) g.drawImage(im, px - 32, py - 39, 64, 64);
  }
  chaoCache = { cv: cv2, ox, oy: oy - (x0 + y0) * 16 }; return chaoCache; // oy: linha do ponto (0,0) do mundo
}
// fundo além do mapa: copa de mata fechada, para a fazenda nunca "acabar" na tela
function padraoMata() {
  if (fundoMata || !DES.IMG.mata_escura || !DES.IMG.mata_escura.naturalWidth) return fundoMata;
  const TW2 = 384, TH2 = 256, t = document.createElement('canvas'); t.width = TW2; t.height = TH2; const q = t.getContext('2d'); q.imageSmoothingEnabled = false;
  q.fillStyle = '#173d10'; q.fillRect(0, 0, TW2, TH2); q.filter = 'brightness(.45) saturate(.7)';
  const tipos = ['mata_escura', 'mata_escura', 'araucaria', 'mangueira', 'mata', 'pitangueira', 'jacaranda', 'flamboyant'], pts = [];
  for (let gy = -60; gy < TH2 + 40; gy += 22) for (let gx = -40; gx < TW2 + 40; gx += 30) pts.push([gx + hash(gx, gy, 11) * 22 + (gy / 22 % 2) * 15, gy + hash(gx, gy, 12) * 12, tipos[Math.floor(hash(gx, gy, 13) * tipos.length)]]);
  pts.sort((a, b) => a[1] - b[1]);
  for (const [x, y, n] of pts) { const im = DES.IMG[n]; if (!im || !im.naturalWidth) continue; for (const ox of [-TW2, 0, TW2]) for (const oy of [-TH2, 0, TH2]) q.drawImage(im, x + ox - im.width / 2, y + oy - im.height * 0.8); }
  fundoMata = c.createPattern(t, 'repeat'); return fundoMata;
}
// ---------- toque e arraste ----------
const toques = new Map(); let arrastou = false, pinca = 0;
// toque limpo (PLANO 0.7): sem menu do toque longo, sem lupa do iOS e sem arrastar as imagens da interface
cv.addEventListener('contextmenu', ev => ev.preventDefault());
document.addEventListener('dragstart', ev => { if (ev.target && ev.target.tagName === 'IMG') ev.preventDefault(); });
cv.addEventListener('pointerdown', ev => { if (ev.pointerType === 'touch') ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) {} if (obras && toques.size === 0) { desenha(); const pg = pegaNoMundo(ev.clientX, ev.clientY); if (pg) { arrasto = pg; pg.orig = origemArrasto(pg); som('pega'); vibra(8); moveArrasto(ev.clientX, ev.clientY); pg.ini = pg.pos && pg.pos.join(','); toques.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, obra: true }); return; } } toques.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY }); arrastou = false; if (toques.size === 2) { const [a, b] = [...toques.values()]; pinca = Math.hypot(a.x - b.x, a.y - b.y); } });
cv.addEventListener('pointermove', ev => {
  const t = toques.get(ev.pointerId); if (!t) { if (obras && ev.pointerType === 'mouse') cv.style.cursor = pegaNoMundo(ev.clientX, ev.clientY) ? 'grab' : 'default'; return; }
  if (t.obra) { moveArrasto(ev.clientX, ev.clientY); return; }
  if (toques.size === 2) { t.x = ev.clientX; t.y = ev.clientY; const [a, b] = [...toques.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinca) zoomEm(d / pinca, (a.x + b.x) / 2, (a.y + b.y) / 2); pinca = d; arrastou = true; return; }
  const dx = ev.clientX - t.x, dy = ev.clientY - t.y; t.x = ev.clientX; t.y = ev.clientY;
  if (Math.hypot(t.x - t.x0, t.y - t.y0) > 10) arrastou = true;
  if (arrastou) { camX += dx; camY += dy; limitaCam(); cv.style.cursor = 'grabbing'; }
});
const solta = ev => { const t = toques.get(ev.pointerId); toques.delete(ev.pointerId); if (t && t.obra) { soltaArrasto(); return; } if (obras) { cv.style.cursor = 'grab'; return; } cv.style.cursor = 'grab'; if (toques.size < 2) pinca = 0; if (t && !arrastou && ev.type === 'pointerup') tocar(ev.clientX, ev.clientY); };
cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
cv.addEventListener('wheel', ev => { ev.preventDefault(); zoomEm(ev.deltaY < 0 ? 1.1 : 1 / 1.1, ev.clientX, ev.clientY); }, { passive: false });

// máscara de alfa de cada sprite, gerada uma vez (a 1/4 do tamanho) no primeiro toque que precisar dela
const MASCARAS = {};
function mascaraSpr(n) { if (MASCARAS[n]) return MASCARAS[n]; const im = DES.IMG[n]; if (!im || !im.complete || !im.naturalWidth) return null;
  try { const k = document.createElement('canvas'); k.width = im.naturalWidth; k.height = im.naturalHeight; const g = k.getContext('2d'); g.drawImage(im, 0, 0); MASCARAS[n] = mascaraDe(g.getImageData(0, 0, k.width, k.height).data, k.width, k.height); } catch (e) { return null; }
  return MASCARAS[n]; }
const opcoesAcerto = () => ({ mascara: mascaraSpr, folga: matchMedia('(pointer: coarse)').matches ? FOLGA_CEL : FOLGA });
// ganho dos toques nos últimos 2 s: entra no "por segundo" do topo enquanto você toca
let toquesRecentes = [];
const ganhoToquesPorSeg = () => { const ag = Date.now(); toquesRecentes = toquesRecentes.filter(q => ag - q.t < 2000); return toquesRecentes.length ? toquesRecentes.reduce((a, q) => a + q.v, 0) / 2 : 0; };
function ganhaToque(wx, wy) { sobeFervor(); const sorte = tem('m7') && Math.random() < 0.02, v = valorToque() * (sorte ? 50 : 1); ganhar(v); toquesRecentes.push({ t: Date.now(), v }); S.toques++; flutua(wx, wy, (sorte ? 'SORTE! +' : '+') + fmt(v), sorte ? '#ffe14d' : undefined, sorte ? 44 : undefined); if (sorte) som('fita'); return v; }
function tocar(x, y) {
  if (modoArar) { const [wx, wy] = telaParaMundo(x, y), tx = Math.floor(wx), ty = Math.floor(wy); if (ararEm(tx, ty)) { atualizaArar(); } else if (!casaLivre(tx, ty)) { som('erro'); aviso('Aí não dá para arar.'); } else { som('erro'); aviso(`Arar custa ${fmt(custoArar())}`); } return; }
  comPrevia(desenha); // garante caixas de toque atualizadas com a câmera atual
  const alvo = acerta(alvos, x, y, opcoesAcerto());
  if (!alvo) return;
  faisca(x, y); vibra(alvo.tipo === 'joaninha' || alvo.tipo === 'fruta' ? 20 : 8);
  if (!S.dicaVista) { S.dicaVista = true; $('dicaIni').hidden = true; }
  segredoToque(alvo);
  if (alvo.tipo === 'joaninha') return pegaJoaninha();
  if (alvo.tipo === 'fruta') return pegaFruta(alvo.f, (alvo.x0 + alvo.x1) / 2, (alvo.y0 + alvo.y1) / 2);
  if (alvo.tipo === 'caminhao') return FEIRA_ATIVA ? abreFeira() : undefined;
  if (alvo.tipo === 'evol') return abreEvol(alvo.z);
  if (alvo.tipo === 'vagalume') { vagaPegos.set(alvo.i, alvo.id); if ([...vagaPegos.values()].filter(v => v === alvo.id).length >= 12) achaCarta('c4'); const v = (porSegSemBuff() * 30 + 5) * (tem('k3') ? 3 : 1); ganhar(v); faisca(alvo.px, alvo.py); for (let k = 0; k < 3; k++) faisca(alvo.px + (k - 1) * 14, alvo.py - 6); aviso('Vaga-lume! +' + fmt(v)); som('colhe'); return; }
  if (alvo.tipo === 'moeda') { const v = porSegSemBuff() * 30 + 10; ganhar(v); moedasCai = moedasCai.filter(m => m !== alvo.m); aviso('+' + fmt(v)); som('colhe'); return; }
  if (alvo.tipo === 'lote') { colherZona(alvo.z, alvo.x, alvo.y); return; }
  { const zt = alvo.tipo === 'bicho' ? zonaDoBicho(alvo.b.id) : alvo.tipo === 'prod' ? zonaDoBicho(alvo.id) : alvo.zid; if (zt && prontoZona(zt)) { colherZona(zt, alvo.x || alvo.b.x, alvo.y || alvo.b.y); if (alvo.b) alvo.b.pulo = 1; return; } }
  if (alvo.tipo === 'heroi') { heroiPulo = tempo + 0.45; ganhaToque(alvo.x, alvo.y); flutua(alvo.x, alvo.y - 1, FALAS_HEROI[Math.floor(Math.random() * FALAS_HEROI.length)], '#ffffff', 30); som('toque'); vibra(8); return; }
  if (alvo.tipo === 'bicho') { alvo.b.pulo = 1; ganhaToque(alvo.b.x, alvo.b.y); som('bicho'); return; }
  if (alvo.tipo === 'deco' && S.decos[alvo.i] && S.decos[alvo.i].t === 'cruzador') { som('toque'); abreCruza(); return; }
  if (alvo.tipo === 'deco' && S.decos[alvo.i] && S.decos[alvo.i].t === 'lago') { som('toque'); abrePesca(); return; }
  if (alvo.tipo === 'casa' || alvo.tipo === 'prod' || alvo.tipo === 'deco') { ganhaToque(alvo.x, alvo.y); som('toque'); return; }
  if (alvo.tipo === 'arar') { const cst = custoArar(); if (ararEm()) { som('compra'); aviso('Canteiro arado!'); } else aviso(`Arar custa ${fmt(cst)}`); return; }
  if (alvo.tipo === 'canteiro') {
    const i = alvo.i, st = estadoCanteiro(i), [wx, wy] = campo(i);
    if (st.vazio) return abreSementes(i);
    if (st.pronto) return colher(i);
    S.canteiros[i].rega = (S.canteiros[i].rega || 0) + E.REGA_SEG * (tem('t7') ? 2 : 1);
    ganhaToque(wx, wy); flutua(wx, wy, `${st.s.nome} ${Math.floor(st.frac * 100)}%`, '#c9f29b', 8); som('toque');
  }
}

// ---------- loja ----------
let aba = 'prod', lote = 1;
// quantos comprar de uma vez: 1, 10, 100 ou o máximo que o dinheiro (e o espaço) permitem
function nLote(p) { if (lote !== 'max') return lote; const u = custoProd(p, 1); if (!isFinite(u)) return 1;
  // estimativa pela fórmula fechada; o ajuste final cobre o arredondamento para cima do preço e o limite de espaço
  let n = Math.min(1e6, E.nMaxLote(u, S.saldo), Math.max(0, capDe(p.id) - S.possui[p.id]));
  while (n > 0 && S.saldo < custoProd(p, n)) n--;
  while (n < 1e6 && S.saldo >= custoProd(p, n + 1)) n++;
  return Math.max(1, n); }
// quanto cada compra melhora: simula a compra e mede a diferença (e em quanto tempo se paga)
function valorCompra(p) { const n = nLote(p), cst = custoProd(p, n); if (!isFinite(cst)) return { ganho: 0, paga: Infinity }; const a = porSegSemBuff(); S.possui[p.id] += n; const d = porSegSemBuff() - a; S.possui[p.id] -= n; return { ganho: d, paga: d > 0 ? cst / d : Infinity }; }
function valorMelhoria(id, cst) { const a = porSegSemBuff(), t0 = valorToque(); S.melhorias.push(id); const d = porSegSemBuff() - a, dt = valorToque() - t0; S.melhorias.pop();
  if (d > 0.0001) return { paga: cst / d, txt: `+${fmt(d)}/s · se paga em ${fmtT(cst / d)}` };
  return { paga: Infinity, txt: dt > 0 ? `Toque: +${fmt(dt)} por toque (${fmt(t0)} → ${fmt(t0 + dt)})` : '' }; }
function desenhaLista() {
  if (!$('dlgLoja').open) return;
  const el = $('lista'); let h = '';
  if (aba === 'prod') {
    const vis = E.PRODUTORES.filter(p => S.possui[p.id] > 0 || S.totalVida >= p.custo * 0.4 || p.id === 'pintinho');
    const val = Object.fromEntries(vis.map(p => [p.id, valorCompra(p)])); const pb = vis.filter(p => isFinite(val[p.id].paga)).sort((x, y) => val[x.id].paga - val[y.id].paga);
    const melhor = pb.length > 1 ? pb[0].id : null;
    for (const p of E.PRODUTORES) {
      const visivel = S.possui[p.id] > 0 || S.totalVida >= p.custo * 0.4 || p.id === 'pintinho';
      if (!visivel) { h += `<div class="item oculto"><canvas data-ic="${p.id}" data-sil="1"></canvas><span><span class="nome">???</span><span class="sub">Junte ${fmt(p.custo * 0.4)} no total para descobrir</span></span></div>`; break; }
      if (!zonaAtiva(ZONA_CONSTR[p.id])) { const z = ZONA_CONSTR[p.id], cc = custoConstr(z); h += `<div class="item cheio"><canvas data-ic="${p.id}"></canvas><span><span class="nome">${p.nome}</span><span class="sub">Precisa de ${ZONAS[z].nome.toLowerCase().replace(/^./, m => m.toUpperCase())} antes. Compre e escolha o lugar na fazenda.</span><button class="evol-bt ${S.saldo >= cc ? 'pode' : ''}" data-constr="${z}">🔨 Construir · ${fmt(cc)}</button></span></div>`; if (!S.possui[p.id]) break; continue; }
      if (S.possui[p.id] >= capDe(p.id)) { const z = zonaEvolDe(p.id); h += `<div class="item cheio" data-cheio="${p.id}"><canvas data-ic="${p.id}"></canvas><span><span class="nome">${p.nome} <b class="qtd-txt">${S.possui[p.id]}/${capDe(p.id)}</b></span><span class="sub">Cheio! Evolua para ${txtNivel(z, nivelEvol(z) + 1)}: ${txtCap(nivelEvol(z) + 1)} e produção x1,6.</span><button class="evol-bt ${S.saldo >= custoEvol(z) ? 'pode' : ''}" data-evol="${z}"><img class="pxi mini" src="img/i_evoluir.png" alt="">Evoluir · ${fmt(custoEvol(z))}</button></span></div>`; continue; }
      const nq = nLote(p), cst = custoProd(p, nq), pode = S.saldo >= cst;
      h += `<button class="item ${pode ? 'pode' : ''}" data-p="${p.id}"><canvas data-ic="${p.id}"></canvas><span><span class="nome">${p.nome}</span><span class="sub">${p.frase}</span><span class="valor">${melhor === p.id ? '<b class="melhor">Melhor compra</b>' : ''}+${fmt(val[p.id].ganho)}/s na próxima${lote > 1 ? ' (x' + lote + ')' : ''}${isFinite(val[p.id].paga) ? ' · se paga em ' + fmtT(val[p.id].paga) : ''}</span>${barraMarco(p.id)}<span class="preco">${isFinite(cst) ? `<img class="pxi mini" src="img/moeda.png" alt="">${fmt(cst)}` : 'Proibido no desafio'}</span></span><span class="qtd">${S.possui[p.id] || ""}</span></button>`;
    }
  } else if (aba === 'cant') {
    const cst = custoArar(), cheio = S.qtdCanteiros >= E.CANTEIRO.max;
    const ct = custoTerreno(), tMax = (S.terreno || 0) >= TERRENO_MAX; h = `<button class="item ${!tMax && S.saldo >= ct ? 'pode' : ''}" data-terreno="1" ${tMax ? 'disabled' : ''}><canvas data-ic="mata"></canvas><span><span class="nome">Ampliar terreno</span><span class="sub">A fazenda cresce nos lados e no fundo: mais espaço para cercados e enfeites. Ampliações: ${S.terreno || 0} de ${TERRENO_MAX}.</span><span class="preco">${tMax ? 'Tamanho máximo' : `<img class="pxi mini" src="img/moeda.png" alt="">${fmt(ct)}`}</span></span></button>` + `<button class="item ${!cheio && S.saldo >= cst ? 'pode' : ''}" data-arar="1" ${cheio ? 'disabled' : ''}><canvas data-ic="rabanete"></canvas><span><span class="nome">Arar canteiro</span><span class="sub">Mais terra para plantar. Você tem ${S.qtdCanteiros} canteiros em ${Math.ceil(S.qtdCanteiros / 16)} talhão(ões); a roça cresce sem limite.</span></span><span class="preco"><img class="pxi mini" src="img/moeda.png" alt="">${cheio ? '—' : fmt(cst)}</span></button>` +
      E.SEMENTES.map(s => `<div class="item" style="${nivel() >= s.nivel ? '' : 'opacity:.5'}"><canvas data-ic="${s.id}"></canvas><span><span class="nome">${s.nome}</span><span class="sub">${nivel() >= s.nivel ? `${fmtT(s.tempo / velCresc())} · semente ${fmt(custoSemente(s))} · colhe ~${fmt(recompSemente(s))}. ${s.desc}` : `Libera no nível ${s.nivel}`}</span></span></div>`).join('');
  } else if (aba === 'evol') {
    h = `<p class="dica">São 50 níveis. Cabem 10 de cada bicho por nível: comprou 10, evolui para abrir mais 10. No nível 50 os bichos não têm limite. Cada nível multiplica a produção por 1,6. A cada 7 níveis a construção muda de cara e cresce: precisa de espaço livre em volta. Na virada de safra tudo volta ao nível 1.</p>` + Object.keys(EVOL).filter(evolVisivel).map(z => { const n = nivelEvol(z), cst = custoEvol(z), max = n >= maxEvolDe(z), muda = !max && (EVOL[z].veiculo || faixaEvol(n + 1) > faixaEvol(n)); return `<button class="item ${!max && S.saldo >= cst ? 'pode' : ''}" data-evol="${z}"><canvas data-ic="${icEvol(z, n)}"></canvas><span><span class="nome">${nomeEvol(z, n)} <b class="estrelas">${txtNivel(z, n)}</b></span><span class="sub">${max ? 'Nível máximo.' : `${muda ? 'Vira ' + nomeEvol(z, n + 1) + ' · ' : ''}${EVOL[z].veiculo ? 'feira rende x2' : 'produção x1,6 · ' + txtCap(n + 1) + (muda ? ' · cresce' : '')}`}</span>${max ? '' : `<span class="preco"><img class="pxi mini" src="img/moeda.png" alt="">${fmt(cst)}</span>`}</span></button>`; }).join('');
  } else if (aba === 'deco') {
    h = `<p class="dica">Cada enfeite dá +1% de produção (até ${MAX_BONUS_DECO}%). Depois de comprar, toque em Obras para mudar de lugar.</p>` + DECOS.filter(d => (d.id !== 'cruzador' || libCruza()) && (d.id !== 'lago' || podeLago())).map(d => { const cst = custoDeco(d), n = S.decos.filter(x => x.t === d.id).length; return `<button class="item ${S.saldo >= cst ? 'pode' : ''}" data-deco="${d.id}"><canvas data-ic="${d.ic}"></canvas><span><span class="nome">${d.nome}</span><span class="sub">${d.dica || 'Enfeite para a fazenda.'} +1% de produção.</span><span class="preco"><img class="pxi mini" src="img/moeda.png" alt="">${fmt(cst)}</span></span><span class="qtd">${n}</span></button>`; }).join('');
  } else {
    const l = melhoriasDisponiveis();
    const vm = Object.fromEntries(l.map(m => [m.id, valorMelhoria(m.id, m.custo)])); const bm = l.filter(m => isFinite(vm[m.id].paga)).sort((x, y) => vm[x.id].paga - vm[y.id].paga); const mm = bm.length > 1 ? bm[0].id : null;
    const nd = (() => { let sd = S.saldo, n = 0; for (const m of [...l].sort((x, y) => x.custo - y.custo)) if (sd >= m.custo) { sd -= m.custo; n++; } return n; })();
    h = (nd > 1 ? `<button class="grande todas" data-todas="1">Comprar as ${nd} que dá</button>` : '') + (l.length ? l.map(m => `<button class="item ${S.saldo >= m.custo ? 'pode' : ''}" data-m="${m.id}"><canvas data-ic="${m.icone}"></canvas><span><span class="nome">${m.nome}</span><span class="sub">${m.desc}</span><span class="valor">${mm === m.id ? '<b class="melhor">Melhor compra</b>' : ''}${vm[m.id].txt}</span><span class="preco"><img class="pxi mini" src="img/moeda.png" alt="">${fmt(m.custo)}</span></span></button>`).join('')
      : '<p class="vazio">Nenhuma melhoria agora. Novas melhorias aparecem quando você tem 1, 5, 25, 50 e 100 de cada bicho ou construção, e conforme você toca mais na fazenda.</p>');
  }
  if (el._h !== h) { el.innerHTML = h; el._h = h; el.querySelectorAll('canvas[data-ic]').forEach(k => icone(k, k.dataset.ic, !!k.dataset.sil)); }
  $('lote').style.display = aba === 'prod' ? 'flex' : 'none';
}
function ceu() { const el = document.getElementById('ceu'); if (!el) return; const u = (Date.now() / 1000 % CICLO) / CICLO; const noiteJa = u >= .66 && u < .92; el.classList.toggle('noite', noiteJa);
  const falta = Math.round(((noiteJa ? .92 : (u < .66 ? .66 : 1.66)) - u) * CICLO); const mm = Math.floor(falta / 60) + ':' + String(falta % 60).padStart(2, '0');
  const txt = noiteJa ? `Noite · vaga-lumes · dia em ${mm}` : `Noite em ${mm}`; if (el.lastChild.textContent !== txt) el.lastChild.textContent = txt; }
const anunciadas = new Set();
function anunciaSementes() { const v = vistas(), nv = nivel(); const novas = E.SEMENTES.filter(x => !x.mutante && x.id !== 'rabanete' && nv >= x.nivel && !v.includes(x.id) && x.id !== S.ultSemente && !anunciadas.has(x.id)); if (!novas.length) return; novas.forEach(x => anunciadas.add(x.id));
  const nomes = novas.map(x => x.nome); avisoLongo(`${nomes.length > 1 ? nomes.slice(0, -1).join(', ') + ' e ' + nomes.at(-1) + ' liberados' : nomes[0] + ' liberado'}! Toque na sementinha embaixo do seu nível para trocar.`); }
function avisoLongo(txt) { aviso(txt, true); }
function contadores() { ceu(); anunciaSementes();
  const n = melhoriasDisponiveis().filter(m => S.saldo >= m.custo).length;
  $('contMelh').textContent = n ? `(${n})` : ''; { const ne = Object.keys(EVOL).filter(z => evolVisivel(z) && S.saldo >= custoEvol(z)).length; $('contEvol').textContent = ne || ''; }
  const podeProd = E.PRODUTORES.some(p => S.saldo >= custoProd(p, 1) && (S.possui[p.id] > 0 || S.totalVida >= p.custo * 0.4 || p.id === 'pintinho'));
  const tot = n + (podeProd ? 1 : 0); $('contLoja').hidden = !tot; $('contLoja').textContent = '!';
  $('contProntos').hidden = !prontos; $('contProntos').textContent = prontos; $('btColher').classList.toggle('chama', prontos > 0);
  { let vaz = 0; for (let i = 0; i < S.qtdCanteiros; i++) if (estadoCanteiro(i).vazio) vaz++; const se = semente(S.ultSemente); { const v = vistas(); if ($('icTroca').dataset.s !== se.id) { $('icTroca').src = `img/${se.id}.png`; $('icTroca').dataset.s = se.id; } $('btTroca').hidden = E.SEMENTES.filter(x => nivel() >= x.nivel).length < 2; $('btTroca').classList.toggle('novo', E.SEMENTES.some(x => nivel() >= x.nivel && x.id !== 'rabanete' && !v.includes(x.id))); }
    $('btPlantar').classList.toggle('chama', vaz > 0 && S.saldo >= custoSemente(se) && nivel() >= se.nivel); }
  { const se = semente(S.ultSemente); if ($('icPlantar').dataset.s !== se.id) { $('icPlantar').dataset.s = se.id; $('icPlantar').src = 'img/' + se.id + '.png'; $('txtPlantar').textContent = 'Plantar ' + se.nome.toLowerCase(); } }
}
$('btLoja').onclick = () => { $('dlgLoja').showModal(); $('lista')._h = ''; desenhaLista(); };
$('lista').addEventListener('click', ev => {
  const bp = ev.target.closest('[data-p]'), bm = ev.target.closest('[data-m]'), ba = ev.target.closest('[data-arar]');
  { const bc = ev.target.closest('[data-constr]'); if (bc) { if (construir(bc.dataset.constr)) $('dlgLoja').close(); else { som('erro'); aviso(`Construir custa ${fmt(custoConstr(bc.dataset.constr))}`); } return; } }
  { const be = ev.target.closest('[data-evol]'); if (be) { abreEvol(be.dataset.evol); return; } }
  if (bp) { const p = E.PRODUTORES.find(x => x.id === bp.dataset.p), nq = nLote(p), cst = custoProd(p, nq); if (S.saldo >= cst) { const antes = S.possui[p.id]; S.saldo -= cst; S.possui[p.id] += nq; som('compra'); montaBichos(true); if (antes === 0 && cercadoDe(p.id)) { const B = caixaZona(cercadoDe(p.id)); for (let k = 0; k < 6; k++) brotar.push([B.x0 + Math.random() * (B.x1 - B.x0), B.y0 + Math.random() * (B.y1 - B.y0)]); aviso(`${ZONAS[cercadoDe(p.id)].nome} construído!`); } const pos = ZONA_DE[p.id] ? itensZona(ZONA_DE[p.id]) : null; if (pos && p.id !== 'trator') for (let k = antes; k < Math.min(S.possui[p.id], LIMITE[p.id]); k++) brotar.push(pos[k]); } }
  else if (bm) { const m = melhoriasDisponiveis().find(x => x.id === bm.dataset.m); if (m && S.saldo >= m.custo) { S.saldo -= m.custo; S.melhorias.push(m.id); som('compra'); aviso(m.nome + '!'); } }
  else if (ev.target.closest('[data-todas]')) { let n = 0; for (const m of melhoriasDisponiveis().sort((x, y) => x.custo - y.custo)) if (S.saldo >= m.custo) { S.saldo -= m.custo; S.melhorias.push(m.id); n++; } if (n) { som('fita'); vibra([10, 20, 10]); aviso(`${n} melhorias compradas!`); } }
  else if (ev.target.closest('[data-deco]')) compraDeco(ev.target.closest('[data-deco]').dataset.deco);
  else if (ev.target.closest('[data-terreno]')) ampliaTerreno();
  else if (ba) { $('dlgLoja').close(); entraArar(true); }
  desenhaLista();
});
document.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => { aba = b.dataset.aba; document.querySelectorAll('[data-aba]').forEach(x => x.setAttribute('aria-selected', x === b)); desenhaLista(); });
$('lote').addEventListener('click', ev => { const b = ev.target.closest('[data-n]'); if (!b) return; lote = b.dataset.n === 'max' ? 'max' : +b.dataset.n; $('lote').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); desenhaLista(); });

// ---------- menu, renascimento e árvore ----------
const ganhoRenascer = () => Math.max(0, Math.floor((E.nivelPrestigio(S.totalVida - (S.baseHeranca || 0)) * multMedalhas() - S.sementes) * (tem('flor') ? 1.1 : 1) * fxArv('sem')));
function abreMenu() {
  const st = [['Produção', fmt(porSegSemBuff()) + '/s'], ['Por toque', fmt(valorToque())], ['Nesta safra', fmt(S.totalSafra)], ['Na vida toda', fmt(S.totalVida)], ['Toques', fmt(S.toques)], ['Colheitas', fmt(S.colheitas)], ['Joaninhas', S.joaninhas], ['Viradas de safra', S.renascimentos], ['Sementes de ouro', S.sementes + ' (+' + Math.round(S.sementes * bonusSemente() * 100) + '%)']];
  $('estat').innerHTML = '<div class="stats">' + st.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('') + '</div>';
  $('album').innerHTML = htmlAlbum();
  $('contFitas').textContent = `(${S.fitas.length}/${FITAS.length})`;
  $('fitas').onclick = ev => { const f = ev.target.closest('.fita'); if (f) $('fitaNome').textContent = f.getAttribute('aria-label'); };
  $('fitas').innerHTML = FITAS.map(f => `<div class="fita ${S.fitas.includes(f.id) ? '' : 'nao'}" title="${f.nome}" role="img" aria-label="${f.nome}${S.fitas.includes(f.id) ? '' : ' (ainda não)'}"><img class="pxi fita-ic" src="img/${iconeFita(f.id)}.png" alt=""><img class="pxi fita-laco" src="img/i_fita.png" alt=""></div>`).join('');
  const g = ganhoRenascer();
  $('txtPrest').innerHTML = `Virar a safra zera moedas, bichos, construções, melhorias e canteiros. Ficam as fitas, o Almanaque do Sítio e você ganha <b>${g} semente${g === 1 ? '' : 's'} de ouro</b>: cada uma dá +${Math.round(bonusSemente() * 100)}% de produção para sempre e compra galhos na árvore. ` + (g < 1 ? `A próxima semente vem com ${fmt(proximaSementeEm())} juntadas na vida.` : '');
  $('txtDesafios').innerHTML = S.renascimentos ? DESAFIOS.map(d => `<div class="desafio ${S.desafiosFeitos.includes(d.id) ? 'feito' : ''}"><b>${d.nome}</b>${S.desafio === d.id ? ' <small class="tag">em andamento</small>' : S.desafiosFeitos.includes(d.id) ? ' <small class="tag">vencido</small>' : ''}<br><small>${d.regra} Meta: ${fmt(d.meta)} numa safra.</small></div>`).join('') + `<p class="dica">Cada desafio vencido dá +${BONUS_DESAFIO * 100}% de produção para sempre (${S.desafiosFeitos.length}/${DESAFIOS.length}). Você escolhe um na virada de safra.</p>` : '<p class="dica">Liberam depois da primeira virada de safra.</p>';
  $('txtHeranca').innerHTML = textoHeranca(); $('btHeranca').hidden = ganhoHeranca() < 1;
  $('btPrest').textContent = g >= 1 ? `Virar a safra (+${fmt(g)} sementes de ouro)` : 'Virar a safra (ainda sem sementes de ouro)'; $('btPrest').classList.toggle('apagado', g < 1);
  opcoes(); $('dlgMenu').showModal();
}
$('btMenu').onclick = abreMenu;
$('btPrest').onclick = () => {
  const g = ganhoRenascer();
  if (g < 1) { aviso('Ainda não dá: junte mais moedas para ganhar a primeira semente de ouro.'); som('erro'); return; }
  confirma('Virar a safra?', `Você começa uma safra nova com ${S.sementes + g} sementes de ouro (+${Math.round((S.sementes + g) * bonusSemente() * 100)}% de produção) e pode aprender saberes no Almanaque do Sítio.`, () => { S.sementes += g; S.sementesLivres += g; S.renascimentos++; $('dlgMenu').close(); abreArvore(true); });
};
let modoRenascer = false;
// ---------- Almanaque do Sítio: um livro com uma página por ramo; só abre na virada de safra ----------
// cada página é um canteiro de cadeias (colunas); rolagem só vertical; toque num saber abre o painel embaixo
const corCam = c => COR_RAMO[c.ramos[0]] || '#6b4423';
const COR_RAMO = { pomar: '#f08c2e', pesca: '#3a8fd6', esp: '#d4a017', base: '#6fae3a', m: '#e58a3a', t: '#8a5a2b', s: '#d9413a', o: '#5a7fc2', h: '#c9a227', f: '#8e5ac2', k: '#3aa7a0', fama: '#e0a21a', criacao: '#c25a7f', lavoura: '#4c9a2a', obras: '#7a7a7a', coop: '#2f6fb0' };
const ROMANOS_RE = / [IVXL]+$/;
let almPag = 'sum', almSel = null; const layoutsRamo = {};
const estadoGalho = g => tem(g.id) ? 'comprado' : g.req.every(x => tem(x)) ? (S.sementesLivres >= g.custo ? 'pode' : 'livre') : g.req.some(x => tem(x)) || g.req.length === 0 ? 'trancado' : 'oculto';
// ícone de cada saber: o bicho ou a planta de que ele fala; senão, o do ramo
function icGalho(g) { let m = /^b_([a-z]+?)\d+$/.exec(g.id); if (m && E.PRODUTORES.some(p => p.id === m[1])) return { c: m[1] };
  m = /^pl_([a-z]+?)\d+$/.exec(g.id); if (m && E.SEMENTES.some(p => p.id === m[1])) return { c: m[1] };
  m = /^ob_([a-z]+?)\d+$/.exec(g.id); if (m && EVOL[m[1]]) return { c: icEvol(m[1], 0) };
  const r = A.RAMOS.find(x => x.id === g.ramo); return { i: (r && r.ic) || 'i_arvore' }; }
// cadeias do ramo: cada saber continua a cadeia do seu pai do mesmo ramo (o primeiro filho); os outros abrem cadeia nova
function layoutRamo(r) { if (layoutsRamo[r]) return layoutsRamo[r];
  const gs = A.GALHOS.filter(g => g.ramo === r), ids = new Set(gs.map(g => g.id)), prof = {}, pai = {}, filho = {};
  const d = id => prof[id] !== undefined ? prof[id] : (prof[id] = Math.max(0, ...A.porId[id].req.filter(x => ids.has(x)).map(x => d(x) + 1)));
  gs.forEach(g => { d(g.id); const p = g.req.find(x => ids.has(x)); if (p) { pai[g.id] = p; if (!filho[p]) filho[p] = g.id; } });
  const seg = new Set(Object.values(filho)), cadeias = gs.filter(g => !seg.has(g.id)).map(g => { const c = [g.id]; while (filho[c[c.length - 1]]) c.push(filho[c[c.length - 1]]); return c; });
  // cadeias independentes (sem pai no ramo) viram blocos de até 4 colunas; cadeias que nascem de outra ficam ao lado dela
  const raizes = cadeias.filter(c => !pai[c[0]]), galhos = cadeias.filter(c => pai[c[0]]), COLS = 4, blocos = [];
  for (let k = 0; k < raizes.length; k += COLS) blocos.push(raizes.slice(k, k + COLS));
  const pos = {}; let y0 = 0, resto = galhos.slice();
  for (const bl of blocos) { const cols = bl.map(c => [c]);
    for (let volta = 0; volta < 4 && resto.length; volta++) resto = resto.filter(g => { const k = cols.findIndex(cs => cs.some(c => c.includes(pai[g[0]]))); if (k < 0) return true; cols.splice(k + 1, 0, [g]); return false; });
    let alt = 0; cols.forEach((cs, x) => cs.forEach(c => { const base = pai[c[0]] ? d(c[0]) : 0; c.forEach((id, m) => { pos[id] = { x, y: y0 + base + m }; alt = Math.max(alt, base + m + 1); }); }));
    bl.cols = cols.length; y0 += alt + 0.6; }
  resto.forEach((c, x) => c.forEach((id, m) => { pos[id] = { x, y: y0 + m }; })); if (resto.length) y0 += Math.max(...resto.map(c => c.length)) + 0.6;
  return (layoutsRamo[r] = { gs, pos, pai, linhas: y0, cols: Math.max(1, ...blocos.map(b => b.cols)), blocos }); }
const podeNoRamo = r => A.GALHOS.some(g => g.ramo === r && estadoGalho(g) === 'pode');
function abreArvore(r) { modoRenascer = r; almSel = null; almPag = 'centro'; vpPronto = false; if (!$('dlgArvore').open) $('dlgArvore').showModal(); desenhaArvore(); } // abre antes de desenhar: o contêiner precisa ter tamanho para centrar o mapa
// ---------- Almanaque: uma árvore só, para arrastar e dar zoom. Centro = plantio e produção; cada direção = um setor ----------
const ANG_CAM = { n: -90, ne: -45, e: 0, se: 45, s: 90, sw: 135, w: 180, nw: -135 };
let mapaL = null, vpX = 0, vpY = 0, vpZ = 0.7, vpPronto = false;
function layoutMapa() { if (mapaL) return mapaL;
  const CAM = {}; A.CAMINHOS.forEach(c => c.ramos.forEach(r => { CAM[r] = c; }));
  const P = {}, CW = 80, RH = 92;
  const centro = A.GALHOS.filter(g => CAM[g.ramo] && CAM[g.ramo].id === 'centro'), ids = new Set(centro.map(g => g.id)), prof = {};
  const d = id => prof[id] !== undefined ? prof[id] : (prof[id] = Math.max(0, ...A.porId[id].req.filter(x => ids.has(x)).map(x => d(x) + 1)));
  // cada cadeia do centro ganha um ângulo; o anel é a profundidade (assim as ligações saem do meio para fora)
  const raizC = centro.filter(g => d(g.id) <= 1), ang = {};
  centro.forEach(g => d(g.id));
  const cadeiaDe = id => { let x = id; for (;;) { const r = A.porId[x].req.find(q => ids.has(q) && d(q) >= 1); if (!r) return x; x = r; } };
  const chefes = [...new Set(centro.filter(g => d(g.id) >= 1).map(g => cadeiaDe(g.id)))];
  chefes.forEach((c, i) => { ang[c] = -Math.PI / 2 + (i + 0.5) / chefes.length * 2 * Math.PI; });
  const porAnel = {};
  for (const g of centro) { const dd = d(g.id); if (dd === 0) { P[g.id] = [0, 0]; continue; } (porAnel[dd] = porAnel[dd] || []).push(g); }
  let Rc = 0;
  for (const dd of Object.keys(porAnel).map(Number).sort((a, b) => a - b)) { const r = 30 + dd * 74, gs = porAnel[dd].sort((a, b) => ang[cadeiaDe(a.id)] - ang[cadeiaDe(b.id)]);
    const minSep = 74 / r; let ult = -1e9; gs.forEach(g => { let a = ang[cadeiaDe(g.id)]; if (a - ult < minSep) a = ult + minSep; ult = a; P[g.id] = [Math.cos(a) * r, Math.sin(a) * r]; }); Rc = r; }
  const R0 = Math.max(Rc + 190, 600), placas = [];
  for (const c of A.CAMINHOS) { if (c.id === 'centro') continue; const th = ANG_CAM[c.id] * Math.PI / 180, ux = Math.cos(th), uy = Math.sin(th), vx = -uy, vy = ux; let row = 0;
    for (const rid of c.ramos) { if (!A.GALHOS.some(g => g.ramo === rid)) continue; const L = layoutRamo(rid), mid = (L.cols - 1) / 2;
      for (const g of L.gs) { const q = L.pos[g.id], al = R0 + (row + q.y) * RH, pe = (q.x - mid) * CW; P[g.id] = [ux * al + vx * pe, uy * al + vy * pe]; }
      row += L.linhas + 0.9; }
    placas.push({ c, x: ux * (R0 - 115), y: uy * (R0 - 115) }); }
  const xs = [...Object.values(P).map(p => p[0]), ...placas.map(p => p.x)], ys = [...Object.values(P).map(p => p[1]), ...placas.map(p => p.y)], M = 160;
  const ox = -Math.min(...xs) + M, oy = -Math.min(...ys) + M;
  return (mapaL = { P, placas, ox, oy, Rc, W: Math.max(...xs) + ox + M, H: Math.max(...ys) + oy + M }); }
function aplicaVp(anima) { const m = $('almMundo'); if (!m) return; m.style.transition = anima ? 'transform .45s ease' : 'none'; m.style.transform = `translate(${vpX}px,${vpY}px) scale(${vpZ})`; const t = $('almZoomTxt'); if (t) t.textContent = Math.round(vpZ * 100) + '%'; }
function centraEm(wx, wy, anima) { const L = layoutMapa(), vp = $('almVp'); if (!vp) return; vpX = vp.clientWidth / 2 - (wx + L.ox) * vpZ; vpY = vp.clientHeight / 2 - (wy + L.oy) * vpZ; aplicaVp(anima); }
function zoomAlm(f, cx, cy) { const vp = $('almVp'); if (!vp) return; const z = Math.max(0.12, Math.min(1.6, vpZ * f)); if (cx == null) { cx = vp.clientWidth / 2; cy = vp.clientHeight / 2; } vpX = cx - (cx - vpX) * z / vpZ; vpY = cy - (cy - vpY) * z / vpZ; vpZ = z; aplicaVp(false); }
function verTudoArv() { const L = layoutMapa(), vp = $('almVp'); vpZ = Math.max(0.12, Math.min(vp.clientWidth / L.W, vp.clientHeight / L.H)); vpX = (vp.clientWidth - L.W * vpZ) / 2; vpY = (vp.clientHeight - L.H * vpZ) / 2; aplicaVp(true); }
function desenhaMapa() {
  const L = layoutMapa(), pg = $('almPagina'), o = (p, k) => p[k] + (k ? L.oy : L.ox);
  let svg = `<circle cx="${L.ox}" cy="${L.oy}" r="${L.Rc + 52}" class="alm-anel"/>`;
  const camDe = {}; A.CAMINHOS.forEach(c => c.ramos.forEach(r => { camDe[r] = c.id; }));
  // galho grosso do anel do centro até a placa de cada setor, e da placa até a primeira melhoria de cada ramo
  for (const pl of L.placas) { const th = ANG_CAM[pl.c.id] * Math.PI / 180, r0 = L.Rc + 52, x0 = Math.cos(th) * r0, y0 = Math.sin(th) * r0, aberto = pl.c.ramos.some(r => A.GALHOS.some(g => g.ramo === r && tem(g.id)));
    svg += `<line x1="${x0 + L.ox}" y1="${y0 + L.oy}" x2="${pl.x + L.ox}" y2="${pl.y + L.oy}" class="alm-tronco${aberto ? ' ok' : ''}" style="--cr:${corCam(pl.c)}"/>`;
    for (const g of A.GALHOS) if (pl.c.ramos.includes(g.ramo) && !g.req.some(r => camDe[A.porId[r].ramo] === pl.c.id) && L.P[g.id]) { const b = L.P[g.id]; svg += `<line x1="${pl.x + L.ox}" y1="${pl.y + L.oy}" x2="${o(b, 0)}" y2="${o(b, 1)}" class="alm-lig${tem(g.id) ? ' ok' : ''}" style="--cr:${corCam(pl.c)}"/>`; } }
  for (const g of A.GALHOS) { const b = L.P[g.id]; if (!b) continue; for (const r of g.req) { const a = L.P[r]; if (!a || camDe[A.porId[r].ramo] !== camDe[g.ramo]) continue; const ok = tem(g.id), perto = tem(r);
    svg += `<line x1="${o(a, 0)}" y1="${o(a, 1)}" x2="${o(b, 0)}" y2="${o(b, 1)}" class="alm-lig${ok ? ' ok' : perto ? ' perto' : ''}" style="--cr:${COR_RAMO[g.ramo]}"/>`; } }
  const nos = A.GALHOS.map(g => { const p = L.P[g.id]; if (!p) return ''; const st = estadoGalho(g), ic = icGalho(g);
    return `<button type="button" class="no ${st}${g.lib ? ' lib' : ''}${almSel === g.id ? ' sel' : ''}" data-g="${g.id}" style="left:${o(p, 0)}px;top:${o(p, 1)}px;--cr:${COR_RAMO[g.ramo]}" aria-label="${st === 'oculto' ? 'Saber escondido' : g.nome}">${st === 'oculto' ? '<span class="cova">?</span>' : ic.c ? `<canvas data-ic="${ic.c}" ${st === 'trancado' ? 'data-sil="1"' : ''}></canvas>` : `<img class="pxi" src="img/${ic.i}.png" alt="">`}${st === 'comprado' ? '<i class="ok">✓</i>' : st !== 'oculto' ? `<small>${fmt(g.custo)}</small>` : ''}</button>`; }).join('');
  const placas = L.placas.map(({ c, x, y }) => { const libs = A.GALHOS.filter(g => g.lib && c.ramos.includes(g.ramo)), vazio = !A.GALHOS.some(g => c.ramos.includes(g.ramo));
    return `<div class="alm-placa" style="left:${x + L.ox}px;top:${y + L.oy}px;--cr:${corCam(c)}"><b>${c.seta} ${c.nome}</b><small>${vazio ? 'em breve' : c.desc}</small>${libs.length ? `<em>Libera: ${libs.map(g => g.nome).join(', ')}</em>` : ''}</div>`; }).join('')
    + `<div class="alm-placa centro" style="left:${L.ox}px;top:${L.oy - L.Rc - 92}px"><b>● Plantio e produção</b><small>O meio da árvore: melhorias de produção para toda safra.</small></div>`;
  pg.classList.add('mapa');
  pg.innerHTML = `<div class="alm-vp" id="almVp"><div class="alm-mundo" id="almMundo" style="width:${L.W}px;height:${L.H}px"><svg width="${L.W}" height="${L.H}" aria-hidden="true">${svg}</svg>${placas}${nos}</div>
    <div class="alm-zoom"><button type="button" data-z="menos" aria-label="Afastar">−</button><span id="almZoomTxt"></span><button type="button" data-z="mais" aria-label="Aproximar">+</button><button type="button" data-z="tudo">Ver tudo</button><button type="button" data-z="meio">Meio</button></div>
    <p class="alm-dica">${modoRenascer === 'refaz' ? 'Almanaque reequilibrado: suas sementes de ouro voltaram. Aprenda os saberes de novo.' : modoRenascer ? 'Safra virada! Arraste para explorar a árvore e toque num saber.' : 'Saberes só podem ser aprendidos na virada de safra.'} Pinça ou +/− para zoom.</p></div>`;
  pg.querySelectorAll('canvas[data-ic]').forEach(k => icone(k, k.dataset.ic, !!k.dataset.sil));
  if (!vpPronto) { vpPronto = true; vpZ = 0.7; requestAnimationFrame(() => centraEm(0, 0, false)); } else aplicaVp(false);
}
// arrastar, pinça e roda do mouse (o clique depois de arrastar não conta como toque no saber)
{ const pg = $('almPagina'), ptr = new Map(); let arr = null, pin = null, moveu = false;
  pg.addEventListener('pointerdown', e => { if (!e.target.closest('.alm-vp') || e.target.closest('.alm-zoom')) return; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 1) { arr = { x: e.clientX, y: e.clientY, vx: vpX, vy: vpY }; moveu = false; pin = null; }
    else if (ptr.size === 2) { const [a, b] = [...ptr.values()], r = $('almVp').getBoundingClientRect(); pin = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: vpZ, cx: (a[0] + b[0]) / 2 - r.left, cy: (a[1] + b[1]) / 2 - r.top }; arr = null; moveu = true; } });
  pg.addEventListener('pointermove', e => { if (!ptr.has(e.pointerId)) return; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (pin && ptr.size >= 2) { const [a, b] = [...ptr.values()], f = Math.hypot(a[0] - b[0], a[1] - b[1]) / pin.d; zoomAlm(pin.z * f / vpZ, pin.cx, pin.cy); }
    else if (arr) { const dx = e.clientX - arr.x, dy = e.clientY - arr.y; if (Math.abs(dx) + Math.abs(dy) > 7) moveu = true; if (moveu) { vpX = arr.vx + dx; vpY = arr.vy + dy; aplicaVp(false); } } });
  const solta = e => { ptr.delete(e.pointerId); if (ptr.size < 2) pin = null; if (!ptr.size) arr = null; };
  pg.addEventListener('pointerup', solta); pg.addEventListener('pointercancel', solta);
  pg.addEventListener('click', e => { if (moveu && e.target.closest('.alm-vp')) { e.stopPropagation(); e.preventDefault(); moveu = false; } }, true);
  pg.addEventListener('wheel', e => { if (!e.target.closest('.alm-vp')) return; e.preventDefault(); const r = $('almVp').getBoundingClientRect(); zoomAlm(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  pg.addEventListener('click', e => { const z = e.target.closest('[data-z]'); if (!z) return; e.stopPropagation(); som('toque');
    if (z.dataset.z === 'mais') zoomAlm(1.25); else if (z.dataset.z === 'menos') zoomAlm(1 / 1.25); else if (z.dataset.z === 'tudo') verTudoArv(); else { vpZ = 0.7; centraEm(0, 0, true); } }); }
function desenhaArvore() {
  const feitos = A.GALHOS.filter(g => tem(g.id)).length;
  $('sementesLivres').textContent = fmt(S.sementesLivres); $('almTotal').textContent = `${feitos}/${A.GALHOS.length} saberes`;
  $('almFitas').innerHTML = A.CAMINHOS.map(c => `<button type="button" data-cam="${c.id}" class="${almPag === c.id ? 'ativa' : ''}${c.ramos.some(podeNoRamo) ? ' tem' : ''}" style="--cr:${corCam(c)}"><img class="pxi" src="img/${c.ic}.png" alt=""><span>${c.seta ? c.seta + ' ' : '● '}${c.curto}</span></button>`).join('');
  desenhaMapa();
  painelGalho();
  $('btRecomecar').textContent = modoRenascer === 'refaz' ? 'Voltar ao jogo' : modoRenascer ? 'Começar a nova safra' : 'Fechar';
}
function painelGalho() {
  const pn = $('almPainel'), g = almSel && A.porId[almSel]; pn.hidden = !g; if (!g) return;
  const st = estadoGalho(g), ic = icGalho(g), R = A.RAMOS.find(x => x.id === g.ramo), pode = modoRenascer && st === 'pode';
  if (st === 'oculto') { pn.innerHTML = `<button type="button" class="alm-x" data-fecha-painel aria-label="Fechar">✕</button><p><b>Saber escondido.</b> Aprenda o saber de cima para descobrir.</p>`; return; }
  const reqs = g.req.map(x => `<li class="${tem(x) ? 'sim' : 'nao'}">${tem(x) ? '✓' : '✗'} ${A.porId[x].nome}${A.porId[x].ramo !== g.ramo ? ` <small>(${A.RAMOS.find(y => y.id === A.porId[x].ramo).nome})</small>` : ''}</li>`).join('');
  pn.innerHTML = `<button type="button" class="alm-x" data-fecha-painel aria-label="Fechar">✕</button><div class="alm-pn-cab" style="--cr:${COR_RAMO[g.ramo]}">${ic.c ? `<canvas data-ic="${ic.c}"></canvas>` : `<img class="pxi" src="img/${ic.i}.png" alt="">`}<div><b>${g.nome}</b><small>${R ? R.nome : ''}</small></div></div><p class="alm-ef">${g.ef}</p>${reqs ? `<ul class="alm-reqs">${reqs}</ul>` : ''}`
    + (st === 'comprado' ? '<p class="alm-ja">Já é seu, para sempre.</p>' : `<button type="button" class="grande alm-comprar" id="btGalho" ${pode ? '' : 'disabled'}>${!modoRenascer ? 'Só na virada de safra' : st === 'trancado' ? 'Aprenda os de cima antes' : pode ? `Aprender · <img class="pxi mini" src="img/i_semente.png" alt=""> ${fmt(g.custo)}` : `Faltam ${fmt(g.custo - S.sementesLivres)} sementes de ouro`}</button>`);
  pn.querySelectorAll('canvas[data-ic]').forEach(k => icone(k, k.dataset.ic));
}
function aprenderGalho(id) { const g = A.porId[id]; if (!modoRenascer || estadoGalho(g) !== 'pode') return false;
  S.sementesLivres -= g.custo; S.arvore = [...S.arvore, g.id]; som('fita'); vibra([12, 30, 12]); salvar(); desenhaArvore();
  const no = $('almPagina').querySelector(`[data-g="${id}"]`); if (no) { no.classList.add('brotou'); const r = no.getBoundingClientRect(); for (let k = 0; k < 6; k++) faisca(r.left + r.width / 2, r.top + r.height / 2); }
  aviso(`${g.nome} aprendido!`); return true; }
$('almFitas').addEventListener('click', ev => { const b = ev.target.closest('[data-cam]'); if (!b) return; const id = b.dataset.cam; almPag = id; som('toque'); const L = layoutMapa();
  if (id === 'centro') { vpZ = 0.7; centraEm(0, 0, true); } else { const pl = L.placas.find(p => p.c.id === id); vpZ = 0.6; const th = ANG_CAM[id] * Math.PI / 180; centraEm(pl.x + Math.cos(th) * 260, pl.y + Math.sin(th) * 260, true); }
  $('almFitas').querySelectorAll('[data-cam]').forEach(x => x.classList.toggle('ativa', x === b)); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); });
$('almPagina').addEventListener('click', ev => { const m = ev.target.closest('.alm-medalha, .alm-ponta, .alm-centro'); if (m) { almPag = m.dataset.pag; almSel = null; som('toque'); desenhaArvore(); $('almPagina').scrollTop = 0; const f = $('almFitas').querySelector(`[data-pag="${almPag}"]`); if (f) f.scrollIntoView({ inline: 'center', block: 'nearest' }); return; }
  const b = ev.target.closest('[data-g]'); if (!b) return; almSel = b.dataset.g; som('toque'); desenhaArvore(); });
$('almPainel').addEventListener('click', ev => { if (ev.target.closest('[data-fecha-painel]')) { almSel = null; desenhaArvore(); return; } if (ev.target.closest('#btGalho')) aprenderGalho(almSel); });
$('btRecomecar').onclick = () => { const r = modoRenascer; if (!r) { $('dlgArvore').close(); return; }
  if (r === 'refaz') { modoRenascer = false; S.refazAlm = false; $('dlgArvore').close(); salvar(); return; }
  const faltam = A.GALHOS.filter(g => estadoGalho(g) === 'pode').length, vai = () => { $('dlgArvore').close(); recomecarSafra(); };
  if (faltam) confirma('Começar a safra?', `Ainda dá para aprender ${faltam} saber${faltam === 1 ? '' : 'es'}. As sementes de ouro que sobrarem ficam guardadas para a próxima virada.`, vai); else vai(); };
$('btFechaArv').onclick = () => $('dlgArvore').close();
$('dlgArvore').addEventListener('cancel', ev => { if (modoRenascer) ev.preventDefault(); });

function recomecarSafra() {
  const manter = { totalVida: S.totalVida, toques: S.toques, colheitas: S.colheitas, joaninhas: S.joaninhas, fitas: S.fitas, arvore: S.arvore, sementes: S.sementes, sementesLivres: S.sementesLivres, renascimentos: S.renascimentos, som: S.som, inicio: S.inicio, dicaVista: true, ultSemente: S.ultSemente, albumP: S.albumP, albumS: S.albumS, tiposJoaninha: S.tiposJoaninha, encFeitas: S.encFeitas, tipo: S.tipo, liberados: S.liberados,  cartas: S.cartas, presenteDia: S.presenteDia, sequencia: S.sequencia, vibra: S.vibra, ambiente: S.ambiente, sacola: Object.fromEntries(Object.entries(S.sacola || {}).filter(([id]) => semente(id) && semente(id).mutante)), albumR: S.albumR, receitas: S.receitas, caminhao: S.caminhao, viagens: S.viagens, chuvaProx: S.chuvaProx, chuvas: S.chuvas, desafiosFeitos: S.desafiosFeitos, heroi: S.heroi, nomeHeroi: S.nomeHeroi, mutantes: S.mutantes, frutasMut: S.frutasMut, albumF: S.albumF, albumP: S.albumP, peixes: S.peixes, plantaXp: S.plantaXp, medalhas: S.medalhas, herancas: S.herancas, baseHeranca: S.baseHeranca };
  S = Object.assign(estadoNovo(), manter);
  S.rocaPos = []; cantVer++; if (tem('t1')) S.qtdCanteiros += 2; if (tem('t5')) S.qtdCanteiros += 6; garanteCanteiros();
  if (tem('h1')) { S.possui.galinha = 5; S.gratis.galinha = 5; }
  if (tem('h5')) { S.possui.pomar = 3; S.gratis.pomar = 3; }
  if (tem('h4')) { S.possui.pintinho = 10; S.gratis.pintinho = 10; S.possui.porco = 5; S.gratis.porco = 5; }
  modoRenascer = false; bichos = []; montaBichos(); salvar(); aviso('Nova safra!'); setTimeout(perguntaTipo, 400);
}
function confirma(t, txt, ok) { $('cfTitulo').textContent = t; $('cfTexto').textContent = txt; $('cfSim').onclick = () => { $('dlgConfirma').close(); ok(); }; $('dlgConfirma').showModal(); }
$('btZerar').onclick = () => confirma('Apagar tudo?', 'Isso apaga todo o progresso neste aparelho, inclusive fitas e Almanaque. Não dá para desfazer.', () => { S = estadoNovo(); bichos = []; montaBichos(); salvar(); $('dlgMenu').close(); });
document.querySelectorAll('[data-fecha]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
const iconeSom = () => { $('btSom').innerHTML = `<svg><use href="#s-${S.som ? 'som' : 'mudo'}"/></svg>`; };
$('btSom').onclick = () => { S.som = !S.som; iconeSom(); if (S.som) som('compra'); };

// ---------- salvar / carregar / offline ----------
function salvar() { if (window.importandoSave) return; S.salvoEm = Date.now(); try { salvaSave(localStorage, CHAVE, JSON.stringify(S), Date.now(), BACKUP); } catch (e) {} }
// ids que o schema do save confere (valida.js); o resto é checado pelo formato
const conhecidosSave = () => ({ produtores: E.PRODUTORES.map(p => p.id), saberes: Object.keys(A.porId), sementes: E.SEMENTES.map(x => x.id), frutas: FRUTAS.map(f => f.id), zonas: Object.keys(ZONAS), decos: Object.keys(DECO), tipos: Object.keys(TIPOS), desafios: DESAFIOS.map(d => d.id), enc: Object.keys(ENC) });
let avisosSave = [];
function carregar(dados) {
  let salvo = dados && dados.v >= 2 ? dados : null, origem = 'principal';
  if (!salvo) { const l = leSave(localStorage, CHAVE, BACKUP); if (l) { salvo = l.dados; origem = l.origem; } }
  if (!salvo) return;
  // migra para a versão atual e confere o schema: o que estiver fora do normal é corrigido e avisado, nunca descartado inteiro
  const val = validaSave(migraSave(salvo), conhecidosSave()); salvo = val.save; avisosSave = val.avisos;
  if (avisosSave.length) { console.warn('Save corrigido:', avisosSave); setTimeout(() => avisoLongo(`O save tinha ${avisosSave.length} valor${avisosSave.length > 1 ? 'es' : ''} fora do normal e foi corrigido.`), 1200); }
  if (origem !== 'principal') setTimeout(() => avisoLongo('O save estava com defeito: abrimos a cópia de segurança mais recente.'), 1500);
  const base = estadoNovo();
  S = Object.assign(base, salvo, { possui: Object.assign(base.possui, salvo.possui), gratis: Object.assign(base.gratis, salvo.gratis) });
  S.terreno = Math.max(0, Math.min(TERRENO_MAX, Math.floor(+S.terreno || 0))); // saves de antes do limite travavam ao abrir
  if (S.heroi && S.heroi !== 'fazendeira' && S.heroi !== 'fazendeiro') S.heroi = null;
  // equilíbrio de jan/2027: recalcula as sementes de ouro pela conta nova, devolve todas e deixa reaprender os saberes sem virar a safra
  if (!salvo.equil2) { if ((S.arvore || []).length || S.sementes > 0) { S.sementes = Math.floor(E.nivelPrestigio(S.totalVida - (S.baseHeranca || 0)) * multMedalhas()); S.sementesLivres = S.sementes; S.arvore = []; S.refazAlm = true; } S.equil2 = true; }
  if (salvo.despensa && !salvo.paiol) S.paiol = Object.assign({}, salvo.despensa); delete S.despensa; S.paiol = S.paiol || {}; S.sacola = S.sacola || {}; S.cruzas = S.cruzas || []; S.cruzaFalhas = S.cruzaFalhas || {};
  S.buffs = S.buffs.filter(b => b.fim > Date.now()); if (!salvo.construido) S.construido = null; garanteConstr(); garanteCanteiros(); garanteDentro();
  if (!salvo.libMigrado) { const lib = new Set(S.arvore); if ((S.mutantes || []).length || temCruzador()) lib.add('lib_cruza'); if ((S.liberados || []).includes('cozinha') || S.receitas > 0) lib.add('lib_cozinha');
    if ((S.liberados || []).includes('chuva')) lib.add('lib_chuva'); if ((S.liberados || []).includes('encomendas')) lib.add('lib_encomendas'); if (lib.size > S.arvore.length) { if (!lib.has('raiz')) lib.add('raiz'); S.arvore = [...lib]; } S.libMigrado = true; }
  if (!salvo.func) { S.func = migraFunc(salvo); if (salvo.totalVida > 0) S.maquinas = { plantadeira: true, colheitadeira: true }; } // save antigo: produção era contínua
  S.ciclo = S.ciclo || {}; S.maquinas = S.maquinas || {}; S.func = S.func || {};
  if (!salvo.liberados) S.liberados = LIBERA.filter(l => l.cond()).map(l => l.id);
  if (!salvo.evol) ajustaEvolSave();
  const fora = (Date.now() - (S.salvoEm || Date.now())) / 1000;
  if (fora > 60) voltaDeFora(fora, 300);
}
// ganho fora do jogo: produção por segundo × tempo contado (até o limite) × força
function voltaDeFora(fora, espera = 0) {
  const o = offline(), seg = Math.min(fora, o.horas * 3600), ps = porSegSemBuff(), semFunc = Object.keys(PRODUCAO).filter(z => temProducao(z) && !nivelFunc(z)), psAuto = Object.keys(PRODUCAO).filter(z => temProducao(z) && nivelFunc(z)).reduce((a, z) => a + taxaZona(z) / multBuff(), 0), v = psAuto * seg * o.fracao;
  const prontosFora = [...Array(S.qtdCanteiros).keys()].filter(i => estadoCanteiro(i).pronto).length;
  if (!(v > 0 || prontosFora)) return;
  ganhoForaZonas(fora);
  $('txtVolta').innerHTML = `<div class="volta-ganho"><img class="pxi" src="img/moeda.png" alt=""><b>+${fmt(v)}</b></div>`
    + `<p>Você ficou fora <b>${fmtT(fora)}</b>${fora > seg ? ` (contamos ${fmtT(seg)}, o limite)` : ''}.</p>`
    + `<p class="volta-conta">${fmt(psAuto)} por segundo (com funcionário) × ${fmtT(seg)} × ${Math.round(o.fracao * 100)}% da força</p>`
    + (semFunc.length ? `<p class="volta-cant"><img class="pxi" src="img/i_func.png" alt=""> Sem funcionário, ${semFunc.map(z => PRODUCAO[z].produto.toLowerCase()).join(', ')} ficaram esperando: toque para colher.</p>` : '')
    + `<p class="dica">Fora do jogo, só construção com funcionário rende: ${Math.round(o.fracao * 100)}% por até ${o.horas} h. Saberes do Almanaque aumentam a força e o limite.</p>`
    + (prontosFora ? `<p class="volta-cant"><img class="pxi" src="img/i_cesto.png" alt=""> <b>${prontosFora} canteiro${prontosFora > 1 ? 's' : ''}</b> pronto${prontosFora > 1 ? 's' : ''} para colher!</p>` : '');
  setTimeout(() => { if (!$('dlgVolta').open) { document.querySelectorAll('dialog[open]').forEach(d => d.close()); $('dlgVolta').showModal(); } }, espera);
}
setInterval(salvar, 10000);
document.addEventListener('visibilitychange', () => { if (document.hidden) salvar(); });
addEventListener('pagehide', salvar);

// ---------- laços ----------
let nivelVisto = 0;
function atualizaTopo() { travaBotoesRoca(); { const b = $('btFunc'); if (b) { const pode = Object.keys(PRODUCAO).some(z => zonaAtiva(z) && S.saldo >= custoFunc(z)) || Object.keys(MAQUINAS).some(id => !temMaquina(id) && S.saldo >= custoMaquina(id)); b.classList.toggle('alerta', pode); b.hidden = false; } }
  $('saldo').textContent = fmt(S.saldo); { const tq = ganhoToquesPorSeg(); $('porSeg').textContent = fmt(porSeg() + tq); $('hudMoedas').classList.toggle('turbo', porSeg() > porSegSemBuff() * 1.01 || tq > 0); $('hudMoedas').classList.toggle('tocando', tq > 0); $('porSegToque').textContent = tq > 0 ? `👆 +${fmt(tq)}/s tocando` : ''; }
  const n = nivel(), a = totalDoNivel(n), b = totalDoNivel(n + 1);
  if (nivelVisto && n > nivelVisto) { som('nivel'); vibra([15, 50, 15]); avisoLongo(`Nível ${n}!`); $('hudNivel') && $('hudNivel').classList.add('sobe'); setTimeout(() => $('hudNivel') && $('hudNivel').classList.remove('sobe'), 900); } nivelVisto = n;
  $('nivel').textContent = n; $('xp').style.width = Math.min(100, (S.totalVida - a) / (b - a) * 100) + '%';
}
let ult = Date.now(), acum = 0, pop = 0;
function logica() { // relógio real: segue em segundo plano
  const t = Date.now(), pulo = (t - ult) / 1000; ult = t;
  if (pulo > 60) { voltaDeFora(pulo); salvar(); return; }
  const dt = pulo; passaCiclos(dt); trabalhaFuncionarios();
  if (S.buffs.some(b => b.fim <= t)) S.buffs = S.buffs.filter(b => b.fim > t);
  if (t > proxJoaninha && !document.hidden && !joaninha && liberado('joaninha')) { soltaJoaninha(); agendaJoaninha(); }
  acum += dt; pop += dt;
  // moedinhas subindo dos bichos e construções: mostra a produção acontecendo
  if (pop > 2.4 && porSegSemBuff() > 0) { pop = 0; const ids = E.PRODUTORES.filter(p => S.possui[p.id] > 0); if (ids.length) { const p = ids[Math.floor(Math.random() * ids.length)]; let x, y; const bs = bichos.filter(b => b.id === p.id); if (bs.length) { const b = bs[Math.floor(Math.random() * bs.length)]; x = b.x; y = b.y; } else { const pos = ZONA_DE[p.id] ? itensZona(ZONA_DE[p.id])[0] : [6, 6]; [x, y] = pos; } flutua(x, y, '+' + fmt(prodDe(p.id) * Math.min(S.possui[p.id], 1e9)), '#ffe9a6', 34, true); } }
  if (acum > 0.5) { acum = 0; checaLiberacoes(); checaCartas(); checaEncomenda(); checaMarcos(); checaDesafio(); checaFase(); botoesExtras(); atualizaTopo(); desenhaBuffs(); desenhaLista(); contadores(); checarFitas(); }
}
let tAnt = performance.now();
function quadro(t) {
  if (tAnt) vigiaQuadro(t - tAnt);
  const dt = Math.min(0.1, (t - tAnt) / 1000); tAnt = t; tempo += dt;
  mexeBichos(dt); passoChuva(dt); ambiente(tempo); desceFervor(dt); for (const p of poeira) p.t += dt * 1.4; poeira = poeira.filter(p => p.t < 1);
  for (const f of flut) f.t += dt / 1.2; flut = flut.filter(f => f.t < 1);
  for (const m of voo) { const a = m.t; m.t += dt / 0.75; if (a < 1 && m.t >= 1) pulsaMoedas(); } voo = voo.filter(m => m.t < 1);
  if (joaninha) { joaninha.t += dt; if (joaninha.t > joaninha.dur) joaninha = null; }
  for (const b of bichos) if (b.nasce >= 0 && b.nasce < 1) b.nasce = Math.min(1, b.nasce + dt * 2.2);
  for (const p of pulos) p.t += dt * 1.8; pulos = pulos.filter(p => p.t < 1);
  if (festa) { festa.t += dt; if (festa.t > 3) festa = null; }
  for (const p of poofs) p.t += dt * 1.6; poofs = poofs.filter(p => p.t < 1);
  for (const f of faiscas) { f.t += dt * 2.2; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 300 * dt; } faiscas = faiscas.filter(f => f.t < 1);
  for (const n of nuvens) { n.x += dt * 0.25; n.y += dt * 0.12; if (n.x > 36) { n.x = -14; n.y = Math.random() * 30 - 6; } }
  proxPassaro -= dt; if (proxPassaro < 0) { proxPassaro = 14 + Math.random() * 20; const y0 = H * (0.15 + Math.random() * 0.4); for (let k = 0; k < 3; k++) passaros.push({ x: -30 - k * 26, y: y0 + (k % 2) * 14, fase: k }); }
  for (const p of passaros) p.x += dt * 90; passaros = passaros.filter(p => p.x < W + 40);
  for (const m of moedasCai) m.y += m.vy * dt; moedasCai = moedasCai.filter(m => m.y < H + 30);
  passoCam(dt); bordaObras(dt); comPrevia(desenha); requestAnimationFrame(quadro);
  if (DES.carregado() && chaoCache) { const sp = $('splash'); if (sp && !sp.classList.contains('some')) { sp.classList.add('some'); setTimeout(() => sp.remove(), 500); } }
}

window.claude?.hot?.snapshot?.(() => (salvar(), S));
function saveDemo() { const agora = Date.now(), ev = { galinheiro: 6, chiqueiro: 6, curral: 5, pomar: 5, apiario: 4, estufas: 4, moinhos: 3, celeiro: 2 };
  return Object.assign(estadoNovo(), { v: 2, saldo: 5e10, totalSafra: 8e12, totalVida: 3e15, toques: 6000, colheitas: 900, joaninhas: 40, renascimentos: 3, sementes: 3, sementesLivres: 0, dicaVista: true, introVista: true, dividaPaga: true, heroi: 'fazendeira', nomeHeroi: 'Rosa', salvoEm: agora, terreno: 3,
    possui: Object.assign(estadoNovo().possui, { pintinho: 70, galinha: 70, porco: 70, vaca: 60, pomar: 60, colmeia: 50, estufa: 50, moinho: 40, trator: 30, cooperativa: 30 }),
    construido: { casa: true, galinheiro: true, chiqueiro: true, curral: true, pomar: true, apiario: true, estufas: true, moinhos: true, celeiro: true }, evol: ev, func: { galinheiro: 3, chiqueiro: 2, curral: 2, pomar: 1, apiario: 1, estufas: 1 }, maquinas: { plantadeira: true, colheitadeira: true }, ciclo: { moinhos: 999, celeiro: 999 },
    melhorias: ['luva', 'chapeu', 'calo', 'botina', 'cesto', 'enxada', 'mutirao', 'regador', 'adubo:rabanete:1', 'adubo:rabanete:2', 'adubo:milho:1'],
    arvore: ['raiz', 'tronco', 'forquilha', 'copa', 'b_galinha1', 'b_pintinho1', 'b_galinha2', 'm1', 'm2', 't1', 't2', 'f1', 'f2', 's1', 'o1', 'h1', 'pl_rabanete1', 'ob_galinheiro1', 'lib_cruza', 'lib_enxertia', 'lib_cozinha', 'lib_chuva', 'lib_encomendas', 'esp_vendedor', 'esp_melhorista'],
    qtdCanteiros: 20, nivelPaiol: 3, paiol: { rabanete: 24, milho: 18, abobora: 12, girassol: 6, jabuticaba: 4 }, sacola: { milho: 10, milhanete: 3 }, mutantes: ['milhanete', 'abomilho'],
    plantaXp: { rabanete: 900, milho: 400, abobora: 150, girassol: 40, jabuticaba: 12, milhanete: 20 }, albumS: ['rabanete', 'milho', 'abobora', 'girassol', 'jabuticaba', 'milhanete', 'abomilho'],
    decos: [...decosPadrao(), { t: 'cruzador', x: 9, y: 17 }], libMigrado: true, liberados: LIBERA.map(l => l.id), ultSemente: 'milho', presenteDia: hoje() }); }
function iniciar(d) {
  if (DEMO && !localStorage.getItem(CHAVE) && !(d && d.v >= 2)) d = saveDemo();
  carregar(d); tamanho(); centraliza(); montaBichos(); iconeSom(); atualizaTopo();
  if (S.dicaVista) $('dicaIni').hidden = true;
  // jogo antigo que ainda tem só o primeiro canteiro (no lugar velho, atrás): leva para o meio da fazenda
  if (S.qtdCanteiros === 1 && S.rocaPos && S.rocaPos[0] && (S.rocaPos[0][0] !== INICIO_ROCA[0] || S.rocaPos[0][1] !== INICIO_ROCA[1])) { const v = S.rocaPos[0]; S.rocaPos[0] = null; const [x, y] = proximaCasa(); if (Math.hypot(x - INICIO_ROCA[0], y - INICIO_ROCA[1]) < Math.hypot(v[0] - INICIO_ROCA[0], v[1] - INICIO_ROCA[1])) S.rocaPos[0] = [x, y]; else S.rocaPos[0] = v; cantVer++; }
  // a motivação, numa carta curta, só no começo do jogo
  if (!S.heroi) setTimeout(() => abreHeroi(), 900);
  else if (S.refazAlm) setTimeout(() => { abreArvore('refaz'); avisoLongo('O Almanaque foi reequilibrado: suas sementes de ouro voltaram. Aprenda os saberes de novo.'); }, 900);
  else if (!S.introVista && S.totalVida < 50) { S.introVista = true; setTimeout(() => { $('cartaTxt').textContent = saudacao() + ', o Vô Bento te deixou este sítio… e uma dívida de 1 milhão de moedas no banco da cidade. Plante, crie bicho e faça a fazenda render antes que o banco bata na porteira!'; $('cartaNum').textContent = 'Carta do banco · meta: 1 milhão'; $('dlgCarta').showModal(); }, 900); }
  ult = Date.now(); setInterval(logica, 100); requestAnimationFrame(quadro); setTimeout(presenteDoDia, 2500);
}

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
      if (!d || typeof d !== 'object' || !(d.v >= 2) || typeof d.saldo !== 'number') throw 0; // o resto o carregar() confere ao abrir (valida.js)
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
  const d = ENC[tipo]; S.enc = { tipo, alvo: alvo || d.alvo(), base: d.val(), fim: Date.now() + 8 * 60000, premio: Math.max(60, porSegSemBuff() * 240, valorToque() * 40) * (tem('c6') ? 3 : 1) };
}
function checaEncomenda() {
  const ag = Date.now();
  if (!S.enc) { if (ag >= (S.encProx || 0) && liberado('encomendas')) novaEncomenda(); return; }
  const e = S.enc, feito = ENC[e.tipo].val() - e.base;
  if (feito >= e.alvo) {
    ganhar(e.premio); S.encFeitas = (S.encFeitas || 0) + 1; S.enc = null; S.encProx = ag + 20000; som('fita');
    avisoLongo(`Encomenda entregue! +${fmt(e.premio)}`);
    if (S.encFeitas % 5 === 0) { addBuff({ id: 'freguesia', nome: 'Freguesia fiel: produção x2', mult: 2, fim: ag + 300000 }); setTimeout(() => avisoLongo('5 encomendas! Freguesia fiel: produção x2 por 5 min'), 1500); }
  } else if (ag > e.fim) { S.enc = null; S.encProx = ag + 60000; aviso('A encomenda venceu. Outra chega em 1 min.'); }
}
function cardEncomenda() { const e = S.enc; if (!e) return ''; const feito = Math.min(e.alvo, ENC[e.tipo].val() - e.base), pct = Math.round(feito / e.alvo * 100);
  return `<span class="buff enc"><img class="pxi" src="img/i_cesto.png" alt=""><span><b>Encomenda:</b> ${esc(ENC[e.tipo].txt(e.alvo))} <small>· ${esc(e.tipo === 'ganhar' ? pct + '%' : feito + '/' + e.alvo)} · ${fmtT(Math.max(0, (e.fim - Date.now()) / 1000))}</small><span class="prog"><i style="width:${pct}%"></i></span></span></span>`; }

// álbum do sítio (Melvor Idle): coleção com porcentagem
const JOANINHAS_ALBUM = [['farta', 'Safra farta'], ['sol', 'Sol forte'], ['mutirao', 'Mutirão'], ['chuva', 'Chuva de moedas'], ['adubo', 'Adubo mágico'], ['ouro', 'Joaninha dourada']];
function htmlAlbum() {
  const grupos = [
    ['Bichos e construções', E.PRODUTORES.map(p => [p.id, p.nome, S.albumP.includes(p.id) || S.possui[p.id] > 0])],
    ['Colheitas', E.SEMENTES.filter(x => !x.mutante).map(x => [x.id, x.nome, S.albumS.includes(x.id)])],
    ['Mutantes', MUTANTES.map(x => [x.id, x.nome, (S.mutantes || []).includes(x.id)])],
    ['Joaninhas', JOANINHAS_ALBUM.map(([id, n]) => ['joaninha', n, S.tiposJoaninha.includes(id), id === 'ouro'])],
    ['Receitas da vó', RECEITAS.map(r => [r.s, r.nome, S.albumR.includes(r.id)])],
  ];
  const itens = grupos.flatMap(g => g[1]); const tot = itens.length + FITAS.length + A.GALHOS.length + DESAFIOS.length + CARTAS.length;
  const tem_ = itens.filter(x => x[2]).length + S.fitas.length + S.arvore.length + S.desafiosFeitos.length + (S.cartas || []).length; const pct = Math.floor(tem_ / tot * 100);
  return `<h3 style="margin-top:14px">Álbum do Sítio <span class="alb-pct">${pct}%</span></h3><span class="prog grande-b"><i style="width:${pct}%"></i></span>`
    + grupos.map(([t, l]) => `<p class="dica alb-t">${t} (${l.filter(x => x[2]).length}/${l.length})</p><div class="album">` + l.map(([ic, n, ok, ouro]) => `<span class="alb ${ok ? 'ok' : ''} ${ouro ? 'ouro' : ''}" title="${ok ? n : '???'}"><img src="img/${ic}.png" alt="${ok ? n : 'ainda não'}"></span>`).join('') + '</div>').join('')
    + `<p class="dica alb-t">Cartas do vô (${(S.cartas || []).length}/${CARTAS.length})</p><div class="cartas">` + CARTAS.map((c2, k) => { const ok = (S.cartas || []).includes(c2.id), prev = k === 0 || (S.cartas || []).includes(CARTAS[k - 1].id); return ok ? `<button class="carta ok" data-carta="${k}"><img src="img/i_carta.png" alt="">Carta ${k + 1}</button>` : `<span class="carta"><img src="img/i_carta.png" alt="">${prev ? c2.dica : '???'}</span>`; }).join('') + `</div>`
    + `<p class="dica">Fitas ${S.fitas.length}/${FITAS.length} · Saberes ${S.arvore.length}/${A.GALHOS.length} · Desafios ${S.desafiosFeitos.length}/${DESAFIOS.length}</p>`;
}

// tipo de sítio ao renascer (Realm Grinder): cada safra com uma estratégia
function perguntaTipo() {
  $('listaTipos').innerHTML = Object.entries(TIPOS).map(([id, t]) => `<button class="item pode" data-tipo="${id}"><img class="tipo-ic" src="img/${t.ic}.png" alt=""><span><span class="nome">${t.nome}${S.tipo === id ? ' <small class="tag">atual</small>' : ''}</span><span class="sub">${t.desc}</span></span></button>`).join('');
  $('dlgTipo').showModal();
}
$('listaTipos').addEventListener('click', ev => { const b = ev.target.closest('[data-tipo]'); if (!b) return; S.tipo = b.dataset.tipo; salvar(); $('dlgTipo').close(); avisoLongo(`${TIPOS[S.tipo].nome}! ${TIPOS[S.tipo].desc}`); setTimeout(perguntaDesafio, 300); });
$('dlgTipo').addEventListener('cancel', ev => ev.preventDefault());


// ---------- desbloqueio aos poucos: cada recurso aparece quando faz sentido, com aviso de novidade ----------
const LIBERA = [
  { id: 'joaninha', cond: () => nivel() >= 2, msg: null },
  { id: 'encomendas', cond: () => nivel() >= 3 && tem('lib_encomendas'), msg: 'Novo: encomendas da cidade! Cumpra a meta antes do tempo acabar.' },
  { id: 'cozinha', cond: () => S.colheitas >= 8 && tem('lib_cozinha'), msg: 'Novo: Cozinha da vó! Suas colheitas viram receitas.', bt: 'btCozinha' },
  { id: 'feira', cond: () => FEIRA_ATIVA && nivel() >= 5, msg: 'Novo: caminhão da feira! Mande vender e ele volta com moedas.', bt: 'btFeira' },
  { id: 'chuva', cond: () => nivel() >= 6 && tem('lib_chuva'), msg: null },
  { id: 'obras', cond: () => nivel() >= 4, msg: 'Novo: Obras! Mude cercados, construções e enfeites de lugar. Enfeites estão na Loja.', bt: 'btObras' },
  { id: 'almanaque', cond: () => nivel() >= 8 || S.renascimentos > 0 || S.arvore.length > 0, msg: 'Na virada de safra você abre o Almanaque do Sítio e aprende saberes para sempre (menu ☰).' },
];
function liberado(id) { return (S.liberados || []).includes(id); }
function checaLiberacoes() {
  for (const l of LIBERA) { if (!liberado(l.id) && l.cond()) { S.liberados.push(l.id); if (l.msg) { avisoLongo(l.msg); som('fita'); vibra([20, 40, 20]); } if (l.bt) $(l.bt).classList.add('novo-bt'); } }
  for (const l of LIBERA) if (l.bt) $(l.bt).hidden = !liberado(l.id) || (l.id === 'feira' && !FEIRA_ATIVA);
}
['btCozinha', 'btFeira', 'btObras'].forEach(id => $(id).addEventListener('click', () => $(id).classList.remove('novo-bt')));

// ---------- lições 6 a 10: cozinha, feira, chuva de frutas, desafios, fases da casa e herança ----------
// Cozinha: colheitas vão para a despensa e viram receitas com efeito.
const RECEITAS = [
  { id: 'salada', nome: 'Salada de rabanete', s: 'rabanete', q: 12, desc: 'Adianta 5 minutos em todos os canteiros.' },
  { id: 'pamonha2', nome: 'Pamonha da vó', s: 'milho', q: 10, desc: 'Produção x3 por 5 minutos.' },
  { id: 'doce', nome: 'Doce de abóbora', s: 'abobora', q: 8, desc: 'Toque x20 por 2 minutos.' },
  { id: 'oleo', nome: 'Óleo de girassol', s: 'girassol', q: 6, desc: 'Vende na hora: 15 minutos de produção.' },
  { id: 'licor', nome: 'Licor de jabuticaba', s: 'jabuticaba', q: 4, desc: 'Chama uma joaninha dourada.' },
];
const fogaoFalta = () => Math.max(0, ((S.fogao || 0) - Date.now()) / 1000);
function guardaNoPaiol(id, q = 1) { const a = S.paiol[id] || 0; S.paiol[id] = a + q; const r = RECEITAS.find(x => x.s === id); if (r && a < qRec(r) && S.paiol[id] >= qRec(r)) aviso(`Dá para fazer ${r.nome} na Cozinha!`); }
const qRec = r => Math.ceil(r.q * (tem('f3') ? 0.75 : 1)), durRec = () => tem('f4') ? 2 : 1;
const receitaPronta = () => fogaoFalta() <= 0 && RECEITAS.some(r => (S.paiol[r.s] || 0) >= qRec(r));
function abreCozinha() {
  const fria = fogaoFalta(), mm = Math.floor(fria / 60), ss = String(Math.floor(fria % 60)).padStart(2, '0');
  $('listaCozinha').innerHTML = `<p class="dica">${fria > 0 ? `<b>O fogão está esfriando: ${mm}:${ss}.</b> ` : ''}Depois de cada receita o fogão descansa 10 minutos.</p>` + RECEITAS.map(r => { const tem_ = S.paiol[r.s] || 0, q = qRec(r), ok = tem_ >= q && fria <= 0, sem = E.SEMENTES.find(x => x.id === r.s);
    return `<button class="item ${ok ? 'pode' : ''}" data-rec="${r.id}" ${ok ? '' : 'disabled'}><img class="tipo-ic" src="img/${r.s}.png" alt=""><span><span class="nome">${r.nome}</span><span class="sub">${r.desc}</span><span class="marco"><span class="prog"><i style="width:${Math.min(100, tem_ / q * 100)}%"></i></span><small>${Math.min(tem_, q)}/${q} ${sem ? sem.nome.toLowerCase() : r.s}</small></span></span></button>`; }).join('');
  $('dlgCozinha').showModal();
}
function cozinhar(id) {
  const r = RECEITAS.find(x => x.id === id); if (!r || (S.paiol[r.s] || 0) < qRec(r) || fogaoFalta() > 0) return false;
  S.fogao = Date.now() + FOGAO_SEG * 1000;
  S.paiol[r.s] -= qRec(r); S.receitas = (S.receitas || 0) + 1; if (!S.albumR.includes(r.id)) S.albumR.push(r.id); som('fita');
  if (r.id === 'salada') { let n = 0, p = 0; S.canteiros.forEach((k, i) => { if (k && k.s && !estadoCanteiro(i).pronto) { k.em -= SALADA_SEG * 1000; n++; if (estadoCanteiro(i).pronto) p++; } }); aviso(`${r.nome}: ${n} canteiro${n === 1 ? '' : 's'} adiantado${n === 1 ? '' : 's'} 5 min` + (p ? `, ${p} pronto${p === 1 ? '' : 's'}!` : '')); }
  if (r.id === 'pamonha2') { addBuff({ id: 'rec-pamonha', nome: 'Pamonha da vó: produção x3', mult: 3, fim: Date.now() + 300000 * durRec() }); aviso(r.nome + '! Produção x3'); }
  if (r.id === 'doce') { addBuff({ id: 'rec-doce', nome: 'Doce de abóbora: toque x20', toque: 20, fim: Date.now() + 120000 * durRec() }); aviso(r.nome + '! Toque x20'); }
  if (r.id === 'oleo') { const v = porSegSemBuff() * 900 + 100; ganhar(v); aviso(`${r.nome} vendido: +${fmt(v)}`); }
  if (r.id === 'licor') { soltaJoaninha(); joaninha.ouro = true; aviso(r.nome + '! Olha a joaninha dourada!'); }
  salvar(); return true;
}
$('listaCozinha').addEventListener('click', ev => { const b = ev.target.closest('[data-rec]'); if (b && cozinhar(b.dataset.rec)) { $('dlgCozinha').close(); } });
$('btCozinha').onclick = () => { $('dlgPaiol').close(); abreCozinha(); };

// Caminhão da feira: sai vazio, volta com a venda. Conta o tempo real, mesmo com o jogo fechado.
const VIAGENS = [{ min: 10, fr: 0.5, nome: 'Feira da vila' }, { min: 60, fr: 0.6, nome: 'Feira da cidade' }, { min: 240, fr: 0.75, nome: 'Ceasa da capital' }];
function abreFeira() {
  const k = S.caminhao;
  if (k && Date.now() >= k.volta) return recebeFeira();
  $('listaFeira').innerHTML = k ? `<p class="dica">O caminhão está na ${VIAGENS[k.v].nome}. Volta em <b>${fmtTempo((k.volta - Date.now()) / 1000)}</b> com cerca de <b>${fmt(k.valor)}</b>.</p>`
    : VIAGENS.map((v, i) => `<button class="item pode" data-via="${i}"><img class="tipo-ic" src="img/caminhao.png" alt=""><span><span class="nome">${v.nome}</span><span class="sub">Volta em ${fmtTempo(tempoFeira(v) / 1000)} com ${fmt((porSegSemBuff() * v.min * 60 * v.fr + 50) * multFeira())}. Às vezes traz uma cesta extra.</span></span></button>`).join('');
  $('dlgFeira').showModal();
}
const multFeira = () => (tem('f1') ? 1.5 : 1) * (tem('f6') ? 3 : 1) * 2 ** nivelEvol('feira'), tempoFeira = v => v.min * 60000 * (tem('f2') ? 0.75 : 1);
function mandaFeira(i) { const v = VIAGENS[i]; som('caminhao'); S.caminhao = { v: i, saiu: Date.now(), volta: Date.now() + tempoFeira(v), valor: (porSegSemBuff() * v.min * 60 * v.fr + 50) * multFeira() }; salvar(); som('compra'); aviso(`Caminhão saiu para a ${v.nome}!`); }
function recebeFeira() {
  const k = S.caminhao; if (!k || Date.now() < k.volta) return;
  const cesta = Math.random() < (tem('f5') ? 0.5 : 0.25), v = k.valor * (cesta ? 2 : 1); ganhar(v); S.caminhao = null; S.viagens = (S.viagens || 0) + 1; som('fita');
  som('caminhao'); avisoLongo(`O caminhão voltou da feira: +${fmt(v)}${cesta ? ' (veio cesta extra: valor em dobro!)' : ''}`); salvar();
}
$('listaFeira').addEventListener('click', ev => { const b = ev.target.closest('[data-via]'); if (b) { mandaFeira(+b.dataset.via); $('dlgFeira').close(); } });
$('btFeira').onclick = abreFeira;
function opcoes() { $('opSom').setAttribute('aria-pressed', !!S.som); $('opAmb').setAttribute('aria-pressed', S.ambiente !== false); $('opVib').setAttribute('aria-pressed', S.vibra !== false); }
$('opSom').onclick = () => { S.som = !S.som; iconeSom(); opcoes(); if (S.som) som('compra'); salvar(); };
$('opAmb').onclick = () => { S.ambiente = S.ambiente === false; opcoes(); salvar(); };
$('opVib').onclick = () => { S.vibra = S.vibra === false; opcoes(); if (S.vibra) vibra(30); salvar(); };
document.addEventListener('click', ev => { const b = ev.target.closest('[data-carta]'); if (!b) return; const k = +b.dataset.carta; $('cartaTxt').textContent = CARTAS[k].txt; $('cartaNum').textContent = `Carta ${k + 1} de ${CARTAS.length}`; $('dlgCarta').showModal(); });
$('btObras').onclick = () => entraObras(true); $('btObrasOk').onclick = () => entraObras(false); $('btArarOk').onclick = () => entraArar(false); $('btGirar').onclick = () => girar(); $('btDesfazer').onclick = () => desfazObras();
function abaMenu(t) { document.querySelectorAll('[data-mt]').forEach(b => b.setAttribute('aria-selected', b.dataset.mt === t)); document.querySelectorAll('[data-mp]').forEach(x => x.hidden = x.dataset.mp !== t); }
document.querySelectorAll('[data-mt]').forEach(b => b.onclick = () => abaMenu(b.dataset.mt));
$('btVirada').onclick = () => { abaMenu('safra'); abreMenu(); setTimeout(() => $('txtPrest').scrollIntoView({ block: 'center' }), 60); };
// botões da Cozinha e da Feira: mostram quando há algo pronto
// quanto falta para a próxima semente de ouro (indicador da virada de safra)
// total de moedas na vida em que sai a próxima semente de ouro (a mesma conta do menu e do botão lateral)
const totalDaSemente = n => E.totalDoNivel(n / multMedalhas()) + (S.baseHeranca || 0);
function proximaSementeEm() { return totalDaSemente(S.sementes + ganhoRenascer() + 1); }
function progressoVirada() { const g = ganhoRenascer(), k = totalDaSemente;
  const a = k(S.sementes + g), b = proximaSementeEm(); return { g, pct: Math.max(0, Math.min(1, (S.totalVida - a) / (b - a))) }; }
function botoesExtras() {
  { const v = progressoVirada(), mostra = v.g >= 1 || S.renascimentos > 0 || S.totalVida >= E.PRESTIGIO_DIV * 0.05; $('btVirada').hidden = !mostra;
    if (mostra) { $('btVirada').classList.toggle('alerta', v.g >= 1); $('txtVirada').textContent = v.g >= 1 ? `+${fmt(v.g)} prontas` : `Próxima ${Math.floor(v.pct * 100)}%`; $('barVirada').style.width = (v.pct * 100).toFixed(1) + '%'; $('btVirada').title = 'Sementes de ouro para a virada de safra'; } }
  const k = S.caminhao, volta = k && Date.now() >= k.volta;
  $('btFeira').classList.toggle('alerta', !k || volta); $('txtFeira').textContent = !k ? 'Feira' : volta ? 'Voltou!' : fmtT((k.volta - Date.now()) / 1000);
  $('btCozinha').classList.toggle('alerta', receitaPronta());
  botaoPaiol();
}
// caminhão estacionado no fim da estrada (some quando está na feira)
function desenhaCaminhao(itens, s) { if (!FEIRA_ATIVA || !liberado('feira')) return;
  const k = S.caminhao, ag = Date.now(), P0 = 16.4, P1 = MUNDO ? MUNDO.x1 - 2 : 46, Y = 5.5, T = 5000; let x = P0, vira = false, anda = false;
  if (k) { const saiu = k.saiu || (k.volta - 600000);
    if (ag - saiu < T) { const u = (ag - saiu) / T; x = P0 + (P1 - P0) * u * u; anda = true; }            // saindo: acelera pela estrada
    else if (ag < k.volta - T) return;                                                                     // na feira
    else if (ag < k.volta) { const u = (k.volta - ag) / T; x = P0 + (P1 - P0) * u * u; vira = true; anda = true; } } // voltando: freia até a porteira
  const volta = k && ag >= k.volta;
  if (anda && Math.random() < 0.5) poeira.push({ x: x + (vira ? 0.7 : -0.7), y: Y + 0.2, t: 0 });
  itens.push({ d: x + Y, f: () => { const [px, py0] = proj(x, Y), py = py0 - (anda ? Math.abs(Math.sin(tempo * 18)) * 2 * s : 0);
    c.fillStyle = 'rgba(20,40,10,.22)'; c.beginPath(); c.ellipse(px, py0, 22 * s, 10 * s, 0, 0, 7); c.fill(); DES.spr(c, sprEvol('feira'), px, py, s, 1, vira);
    if (!anda) alvos.push({ x0: px - 34 * s, x1: px + 34 * s, y0: py - 56 * s, y1: py + 10 * s, tipo: 'caminhao' });
    if (volta) { const b = Math.sin(tempo * 5) * 3 * s; c.font = `800 ${22 * s}px "Baloo 2", Nunito`; c.textAlign = 'center'; c.lineWidth = 4 * s; c.strokeStyle = '#3b2412'; c.fillStyle = '#ffe14d'; c.strokeText('$', px, py - 62 * s + b); c.fillText('$', px, py - 62 * s + b); } } });
  for (const p of poeira) itens.push({ d: p.x + p.y - 0.1, f: () => { const [px, py] = proj(p.x, p.y); c.globalAlpha = 0.45 * (1 - p.t); c.fillStyle = '#e8d4a8'; const r = (4 + p.t * 10) * s; c.fillRect(px - r / 2, py - r - p.t * 12 * s, r, r); c.globalAlpha = 1; } });
}
let poeira = [];

function fmtTempo(seg) { seg = Math.max(0, Math.round(seg)); const h = Math.floor(seg / 3600), m = Math.floor(seg % 3600 / 60), s2 = seg % 60; return h ? `${h} h${m ? ' ' + m + ' min' : ''}` : m ? `${m} min${s2 && m < 10 ? ' ' + s2 + ' s' : ''}` : `${s2} s`; }

// Chuva de frutas: de tempos em tempos, 15 s de frutas caindo para pegar.
let chuva = null; const FRUTAS_CHUVA = ['rabanete', 'milho', 'abobora', 'girassol', 'jabuticaba'];
function comecaChuva() { chuva = { fim: tempo + (tem('k4') ? 25 : 15), prox: 0, frutas: [], pegas: 0, ganho: 0 }; S.chuvaProx = Date.now() + (8 + Math.random() * 6) * 60000 / (tem('k1') ? 1.4 : 1); som('chuva'); avisoLongo(`Chuva de frutas! Pegue o máximo que puder em ${tem('k4') ? 25 : 15} segundos!`); som('fita'); }
function passoChuva(dt) {
  if (!chuva) { if (Date.now() > (S.chuvaProx || 0) && liberado('chuva') && !document.hidden && !document.querySelector('dialog[open]')) comecaChuva(); return; }
  if (tempo < chuva.fim && tempo > chuva.prox) { chuva.prox = tempo + 0.32; chuva.frutas.push({ x: 30 + Math.random() * (W - 60), y: -30, vy: 90 + Math.random() * 70, r: Math.random() * 6.28, n: FRUTAS_CHUVA[Math.floor(Math.random() * Math.min(FRUTAS_CHUVA.length, 1 + nivel() / 3))], ouro: Math.random() < (tem('k5') ? 0.15 : 0.05) }); }
  for (const f of chuva.frutas) { f.y += f.vy * dt; f.r += dt * 2; }
  chuva.frutas = chuva.frutas.filter(f => f.y < H + 40);
  if (tempo > chuva.fim && !chuva.frutas.length) { if (chuva.pegas) avisoLongo(`Fim da chuva: ${chuva.pegas} fruta${chuva.pegas === 1 ? '' : 's'}, +${fmt(chuva.ganho)}`); S.chuvas = (S.chuvas || 0) + 1; chuva = null; }
}
function desenhaChuva() {
  if (!chuva) return;
  const rest = Math.max(0, Math.ceil(chuva.fim - tempo));
  if (rest > 0) { c.save(); c.font = '800 18px "Baloo 2", Nunito'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#3b2412'; c.fillStyle = '#ffe14d'; const t = `Chuva de frutas: ${rest} s · ${chuva.pegas} pegas`; c.strokeText(t, W / 2, 128); c.fillText(t, W / 2, 128); c.restore(); }
  for (const f of chuva.frutas) { c.save(); c.translate(f.x, f.y); c.rotate(Math.sin(f.r) * 0.3); if (f.ouro) c.filter = 'sepia(1) saturate(4) brightness(1.2)'; DES.spr(c, f.n, 0, 18, 0.9); c.restore(); alvos.push({ x0: f.x - 26, x1: f.x + 26, y0: f.y - 30, y1: f.y + 24, tipo: 'fruta', f }); }
}
function pegaFruta(f, px, py) { if (!chuva) return; chuva.frutas = chuva.frutas.filter(x => x !== f); const v = (porSegSemBuff() * 4 + valorToque() * 3 + 5) * (f.ouro ? 10 : 1) * (tem('k2') ? 2 : 1); ganhar(v); chuva.pegas++; chuva.ganho += v; faisca(px, py); som('colhe'); if (chuva.pegas >= 15) achaCarta('c9'); }

// Desafios de safra: uma safra com regra difícil; cumprir a meta dá bônus para sempre.
const DESAFIOS = [
  { id: 'bolso', nome: 'Mãos no bolso', regra: 'Tocar não rende moedas.', meta: 1e6 },
  { id: 'pena', nome: 'Sem pena', regra: 'Pintinhos e galinhas não podem ser comprados.', meta: 1e7 },
  { id: 'quintal', nome: 'Quintal', regra: 'No máximo 8 canteiros.', meta: 1e8 },
  { id: 'inflacao', nome: 'Inflação', regra: 'Bichos e canteiros custam o dobro.', meta: 1e9 },
];
function desafio(id) { return S.desafio === id; }
function multDesafios() { return 1 + (S.desafiosFeitos || []).length * BONUS_DESAFIO; }
function checaDesafio() {
  if (!S.desafio) return; const d = DESAFIOS.find(x => x.id === S.desafio);
  if (d && S.totalSafra >= d.meta) { S.desafiosFeitos.push(d.id); S.desafio = null; som('fita'); avisoLongo(`Desafio "${d.nome}" vencido! +${BONUS_DESAFIO * 100}% de produção para sempre. A regra acabou.`); salvar(); }
}
function perguntaDesafio() {
  const livres = DESAFIOS.filter(d => !S.desafiosFeitos.includes(d.id)); if (!S.renascimentos || !livres.length) return;
  $('listaDesafios').innerHTML = livres.map(d => `<button class="item pode" data-des="${d.id}"><span><span class="nome">${d.nome}</span><span class="sub">${d.regra} Meta: juntar ${fmt(d.meta)} nesta safra.</span></span></button>`).join('') + `<button class="item" data-des=""><span><span class="nome">Safra normal</span><span class="sub">Sem regra extra.</span></span></button>`;
  $('dlgDesafio').showModal();
}
$('listaDesafios').addEventListener('click', ev => { const b = ev.target.closest('[data-des]'); if (!b) return; S.desafio = b.dataset.des || null; $('dlgDesafio').close(); salvar(); if (S.desafio) { const d = DESAFIOS.find(x => x.id === S.desafio); avisoLongo(`Desafio "${d.nome}": ${d.regra} Junte ${fmt(d.meta)}.`); } });

// Fases da casa: a sede cresce com o nível da fazenda.
function faseCasa() { return nivel() >= 25 ? 'casarao' : nivel() >= 12 ? 'casa2' : 'casa'; }
let faseVista = null;
function checaFase() { const f = faseCasa(); if (faseVista && f !== faseVista) { avisoLongo(f === 'casa2' ? 'A casa cresceu: ganhou varanda e segundo andar!' : 'Sua casa virou um casarão de fazendeiro rico!'); som('fita'); } faseVista = f; }

// Herança: segunda camada de renascimento. Passa o sítio para os netos e ganha medalhas da família.
const ganhoHeranca = () => S.sementes >= MIN_HERANCA ? Math.floor(Math.cbrt(S.sementes / HERANCA_DIV)) : 0;
function multMedalhas() { return 1 + (S.medalhas || 0); }
function passaHeranca() {
  const g = ganhoHeranca(); if (g < 1) return;
  confirma('Passar o sítio para os netos?', `Zera a safra, as sementes de ouro e o Almanaque. Você ganha ${g} medalha${g === 1 ? '' : 's'} da família: produção x${1 + S.medalhas + g} e sementes de ouro rendem x${1 + S.medalhas + g} a cada virada de safra, para sempre.`, () => {
    S.medalhas += g; S.herancas = (S.herancas || 0) + 1; S.baseHeranca = S.totalVida; S.sementes = 0; S.sementesLivres = 0; S.arvore = []; $('dlgMenu').close(); recomecarSafra(); avisoLongo(`Os netos assumiram o sítio! ${S.medalhas} medalha${S.medalhas === 1 ? '' : 's'} da família.`); });
}
$('btHeranca').onclick = passaHeranca;
function textoHeranca() { const g = ganhoHeranca();
  return (S.medalhas ? `Você tem <b>${S.medalhas} medalha${S.medalhas === 1 ? '' : 's'} da família</b> (produção x${multMedalhas()}). ` : '') + (g ? `Passar o sítio agora dá <b>${g} medalha${g === 1 ? '' : 's'}</b>.` : `Libera com ${MIN_HERANCA} sementes de ouro (você tem ${S.sementes}). Zera sementes e Árvore, mas cada medalha multiplica tudo.`); }


// ---------- Rádio do Sítio (como o noticiário do Cookie Clicker): frases que mudam com o progresso ----------
const RADIO = [
  [() => true, 'Rádio do Sítio: bom dia, roça! Previsão de sol e muita colheita.'],
  [() => true, 'Galo da vizinha reclama que você acorda antes dele.'],
  [() => S.possui.pintinho >= 5, 'Pintinhos fazem fila para ganhar carinho. Prefeitura estuda criar faixa exclusiva.'],
  [() => S.possui.galinha >= 10, 'Ovos da região batem recorde; padaria lança "pão de ló de sítio".'],
  [() => S.possui.porco >= 5, 'Porcos descobrem a lama mais fofinha do estado. Especialistas confirmam.'],
  [() => S.possui.vaca >= 5, 'Vacas pedem música sertaneja na ordenha. Produção de leite sobe 12%.'],
  [() => S.possui.colmeia >= 1, 'Abelhas fazem greve por mais flores. Girassóis apoiam o movimento.'],
  [() => S.possui.trator >= 1, 'Trator passa a 20 km/h e causa o primeiro engarrafamento da estrada de terra.'],
  [() => S.possui.moinho >= 1, 'Moinho gira tão rápido que um passarinho pediu carona.'],
  [() => S.possui.cooperativa >= 1, 'Cooperativa elege presidente: uma galinha chamada Dona Cocó.'],
  [() => S.colheitas >= 50, 'Espantalho pede aumento: "ninguém respeita meu trabalho".'],
  [() => S.colheitas >= 500, 'Milho do sítio vira tema de festa junina em três cidades.'],
  [() => S.joaninhas >= 5, 'Joaninhas fundam fã-clube do fazendeiro. Carteirinha é uma folha de couve.'],
  [() => (S.viagens || 0) >= 1, 'Feira da vila: fregueses brigam pela última abóbora do seu caminhão.'],
  [() => (S.receitas || 0) >= 1, 'Cheiro da pamonha da vó chega na cidade. Trânsito para na rodovia.'],
  [() => S.qtdCanteiros >= 32, 'Satélite confirma: dá para ver sua roça do espaço.'],
  [() => S.totalVida >= 1e6, 'Banco da cidade pede empréstimo ao seu sítio.'],
  [() => S.totalVida >= 1e9, 'Economistas criam nova moeda: o "ovo de ouro".'],
  [() => S.totalVida >= 1e12, 'ONU pede que você pare de produzir um pouco. O planeta não tem mais geladeira.'],
  [() => S.renascimentos >= 1, 'Almanaque do Sítio entra na lista dos mais vendidos da banca.'],
  [() => (S.medalhas || 0) >= 1, 'Netos assumem o sítio e já pedem Wi-Fi no galinheiro.'],
  [() => luzDoDia().n > 0.5, 'Madrugada no sítio: grilos fazem show, vaga-lumes cuidam da iluminação.'],
  [() => !!S.desafio, 'Comentaristas acompanham seu desafio: "será que consegue?"'],
];
let radioIdx = -1;
function tocaRadio() { const el = $('radio'); if (!el || !liberado('encomendas')) return; const ok = RADIO.filter(r => r[0]()); if (!ok.length) return; let i; do { i = Math.floor(Math.random() * ok.length); } while (ok.length > 1 && i === radioIdx); radioIdx = i;
  el.textContent = ok[i][1]; el.classList.remove('passa'); void el.offsetWidth; el.classList.add('passa'); el.parentElement.hidden = false; }
setInterval(tocaRadio, 22000); setTimeout(tocaRadio, 6000);

// ---------- presente do dia: voltar todo dia dá prêmio que cresce com a sequência ----------
const hoje = () => new Date().toLocaleDateString('sv');
function presenteDoDia() {
  const h = hoje(); if (S.presenteDia === h || S.totalVida < 200) return;
  if (obras || document.querySelector('dialog[open]')) return void setTimeout(presenteDoDia, 4000); // não interrompe outra tela
  const ontem = new Date(Date.now() - 864e5).toLocaleDateString('sv'); S.sequencia = S.presenteDia === ontem ? (S.sequencia || 0) + 1 : 1; S.presenteDia = h;
  const dias = Math.min(S.sequencia, 7), v = Math.max(100, porSegSemBuff() * 600 * dias);
  $('txtPresente').innerHTML = `<div class="volta-ganho"><img class="pxi" src="img/i_cesto.png" alt=""><b>+${fmt(v)}</b></div><p>Dia ${S.sequencia} seguido no sítio! ${dias < 7 ? `Amanhã o presente é ainda maior (dia ${dias + 1} de 7).` : 'Sequência máxima: presente cheio todo dia.'}</p>`
    + `<div class="dias">${[1, 2, 3, 4, 5, 6, 7].map(d => `<span class="${d <= dias ? 'ok' : ''}">${d}</span>`).join('')}</div>`;
  $('btPresente').onclick = () => { ganhar(v); som('fita'); vibra([20, 40, 20]); $('dlgPresente').close(); salvar(); };
  setTimeout(() => { if (!document.querySelector('dialog[open]')) $('dlgPresente').showModal(); else setTimeout(() => { if (!document.querySelector('dialog[open]')) $('dlgPresente').showModal(); }, 4000); }, 1500);
}

// ---------- combo de toques: tocar rápido enche a barra; cheia vira "Mutirão" por alguns segundos ----------
let fervor = 0;
function sobeFervor() { if (!liberado('joaninha')) return; fervor = Math.min(100, fervor + 3.2); if (fervor >= 100 && !S.buffs.some(b => b.id === 'fervor')) { addBuff({ id: 'fervor', nome: 'Embalo: toque x5', toque: 5, fim: Date.now() + 10000 }); fervor = 0; som('nivel'); vibra([10, 30, 10, 30, 10]); aviso('Embalo! Toque x5 por 8 s'); } }
function desceFervor(dt) { fervor = Math.max(0, fervor - dt * 9); const el = $('fervor'); if (el) { el.style.width = fervor + '%'; el.parentElement.classList.toggle('vazio', fervor < 1); } }



// ---------- cartas do vô: segredos escondidos pela fazenda (lore curta, sem textão) ----------
// cada carta tem um gatilho secreto; a dica só aparece no Álbum depois que a anterior foi achada
const CARTAS = [
  { id: 'c1', dica: 'Alguém deixou algo na caixa de correio.', txt: 'Neto, se você está lendo, o sítio agora é seu. Cuide das galinhas primeiro: elas sempre sabem quando vai chover. — Vô Bento' },
  { id: 'c2', dica: 'O poço guarda um eco. Chame por ele várias vezes.', txt: 'Cavei este poço em 1961, com uma pá emprestada. A água é doce porque a terra é boa. Não venda a terra.' },
  { id: 'c3', dica: 'O espantalho só conversa quando a lua sai.', txt: 'O espantalho tem meu chapéu velho. Dizem que à noite ele vigia a roça. Eu nunca desmenti.' },
  { id: 'c4', dica: 'Pegue muitos vaga-lumes numa noite só.', txt: 'Sua vó dizia que os vaga-lumes são as sementes que ainda não nasceram, procurando um canteiro.' },
  { id: 'c5', dica: 'Bata na porta de casa com vontade. Muitas vezes.', txt: 'Quando a casa era só um quarto, a gente jantava na varanda que ainda não existia. Sonhar também é plantar.' },
  { id: 'c6', dica: 'Veja a joaninha dourada.', txt: 'A joaninha dourada apareceu no dia em que você nasceu. Desde então, toda safra boa começa com ela.' },
  { id: 'c7', dica: 'Vire a safra pela primeira vez.', txt: 'Toda roça um dia volta a ser terra. O que fica é a semente que você guardou. Guarde as sementes de ouro.' },
  { id: 'c8', dica: 'Encha o pasto: 60 bichos ou mais.', txt: 'Sessenta bichos! Seu bisavô tinha uma vaca e um sonho. A vaca chamava Estrela. O sonho é você.' },
  { id: 'c9', dica: 'Pegue 15 frutas numa chuva só.', txt: 'A chuva de frutas vem do pé de manga que plantei no morro. Ele ainda está lá, em algum lugar da mata.' },
  { id: 'c10', dica: 'Alguém senta no banco para ver o pôr do sol.', txt: 'Neste banco pedi sua vó em casamento. Ela disse: só se você plantar um ipê. Plantei sete.' },
  { id: 'c11', dica: 'Atravesse a ponte à noite.', txt: 'Do outro lado do rio fica a mata que nunca derrubamos. Algumas coisas valem mais em pé.' },
  { id: 'c12', dica: 'Deixe o sítio como herança.', txt: 'Um dia você vai escrever uma carta como esta. Comece assim: neto, o sítio agora é seu.' },
];
const contaSegredo = {};
function achaCarta(id) { if (!S.cartas) S.cartas = []; if (S.cartas.includes(id)) return; const k = CARTAS.findIndex(c => c.id === id); S.cartas.push(id); som('fita'); vibra([15, 30, 15]);
  const bonus = porSegSemBuff() * 120 + 50; ganhar(bonus); salvar();
  $('cartaTxt').textContent = CARTAS[k].txt; $('cartaNum').textContent = `Carta ${k + 1} de ${CARTAS.length} · +${fmt(bonus)} moedas`; $('dlgCarta').showModal(); }
// chamado em cada toque no mapa
function segredoToque(alvo) { const L = luzDoDia(), noite = L.n > 0.5;
  const conta = (k, n) => (contaSegredo[k] = (contaSegredo[k] || 0) + 1) >= n;
  if (alvo.tipo === 'deco') { const d = S.decos[alvo.i]; if (!d) return;
    if (d.t === 'd_correio') achaCarta('c1');
    if (d.t === 'poco' && conta('poco', 12)) achaCarta('c2');
    if (d.t === 'espantalho' && noite && conta('esp', 3)) achaCarta('c3');
    if (d.t === 'd_banco' && L.q > 0.3) achaCarta('c10');
    if (d.t === 'd_ponte' && noite) achaCarta('c11'); }
  if (alvo.tipo === 'casa' && alvo.casaPrincipal && conta('casa', 60)) achaCarta('c5'); }
function checaCartas() { if (!S.cartas) S.cartas = [];
  const bichos2 = ['pintinho', 'galinha', 'porco', 'vaca'].reduce((a, k) => a + S.possui[k], 0);
  if (bichos2 >= 60) achaCarta('c8'); if (S.renascimentos > 0) achaCarta('c7'); if (S.herancas > 0) achaCarta('c12'); if (S.tiposJoaninha.includes('ouro')) achaCarta('c6'); }

// ---------- decorações (como na Mini Fazenda): compradas na Loja, ficam onde você quiser, cada uma dá +1% de produção ----------
const DECOS = [
  { id: 'cruzador', nome: 'Estufa de cruzamento', custo: 2e4, ic: 'cruzador', unico: true, w: 2, h: 2, dica: 'Cruza duas plantas do paiol. Às vezes sai uma semente mutante.' },
  { id: 'lago', nome: 'Lago de pesca', custo: 3e4, ic: 'lago', unico: true, w: 3, h: 3, dica: 'Toque nele para pescar. Os peixes vão para o paiol.' },
  { id: 'cerejeira', nome: 'Cerejeira', custo: 500, ic: 'cerejeira' },
  { id: 'd_flores', nome: 'Canteiro de flores', custo: 800, ic: 'd_flores' },
  { id: 'd_banco', nome: 'Banco de madeira', custo: 2000, ic: 'd_banco' },
  { id: 'd_correio', nome: 'Caixa de correio', custo: 5000, ic: 'd_correio', dica: 'Fica bonita perto da estrada.' },
  { id: 'd_feno', nome: 'Fardos de feno', custo: 12000, ic: 'd_feno' },
  { id: 'd_carrinho', nome: 'Carrinho de abóboras', custo: 4e4, ic: 'd_carrinho' },
  { id: 'poco', nome: 'Poço', custo: 1e5, ic: 'poco' },
  { id: 'd_lampiao', nome: 'Lampião', custo: 3e5, ic: 'd_lampiao', dica: 'Acende à noite.' },
  { id: 'espantalho', nome: 'Espantalho', custo: 1e6, ic: 'espantalho' },
  { id: 'd_placa', nome: 'Placa do sítio', custo: 5e6, ic: 'd_placa' },
  { id: 'd_lago', nome: 'Laguinho', custo: 5e7, ic: 'd_lago', w: 2, h: 2 },
  { id: 'd_ponte', nome: 'Ponte do rio', custo: 1e9, ic: 'd_ponte', rio: true, dica: 'Vai sobre o rio.' },
];
const DECO = Object.fromEntries(DECOS.map(d => [d.id, d]));
const multDecos = () => 1 + Math.min(MAX_BONUS_DECO, (S.decos || []).length) * BONUS_DECO;
const custoDeco = d => d.unico && (S.decos || []).some(x => x.t === d.id) ? Infinity : Math.ceil(d.custo * Math.pow(DECO_CRESC, (S.decos || []).filter(x => x.t === d.id).length));
function decosPadrao() { return [{ t: 'cerejeira', x: 0.7, y: 5.2 }, { t: 'cerejeira', x: 5.6, y: 0.7 }, { t: 'poco', x: 0.6, y: 2.6 }, { t: 'espantalho', x: 3.8, y: 12.6 }, { t: 'd_correio', x: 4.4, y: 6.6 }]; }
function lugarLivre(w = 1, h = 1) { const cl = clareira(); for (let r = 0; r < 30; r++) for (let k = 0; k < 40; k++) { const x = Math.round(2 + Math.cos(k) * r * 0.8), y = Math.round(6 + Math.sin(k) * r * 0.8); if (x < cl.x0 + 1 || x > cl.x1 - 2) continue; if (posValida({ x0: x, y0: y, x1: x + w, y1: y + h }, null)) return [x + 0.5 * w, y + 0.5 * h]; } return [2, 6]; }
function compraDeco(id) { const d = DECO[id], cst = custoDeco(d); if (!isFinite(cst) || S.saldo < cst) { som('erro'); return false; } S.saldo -= cst; const [x, y] = d.rio ? [8.5, -3.6] : lugarLivre(d.w, d.h); S.decos.push({ t: id, x, y }); som('compra'); vibra(15); brotar.push([x, y]); aviso(`${d.nome} colocado! Use Obras para mudar de lugar.`); salvar(); return true; }
function desenhaDecos(itens, s) {
  (S.decos || []).forEach((d, i) => { const D = DECO[d.t]; if (!D) return; itens.push({ d: d.x + d.y + (D.rio ? -2 : 0), f: () => { const [px, py0] = proj(d.x, d.y), lv = D.rio ? 0 : levanta('deco', i); if (lv) sombraLevanta(px, py0, s, 16); const py = py0 - lv * s; if (!D.rio) c.fillStyle = 'rgba(20,40,10,.18)', c.beginPath(), c.ellipse(px, py, 14 * s, 6 * s, 0, 0, 7), c.fill(); const vd = 'v' in d ? d.v : (i % 2 === 1 && d.t === 'cerejeira'); DES.spr(c, d.t, px, py, s, 1, vd); alvos.push({ ...DES.caixaSpr(d.t, px, py, s), r: DES.retSpr(d.t, px, py, s, 1, vd), tipo: 'deco', i, x: d.x, y: d.y }); } }); });
}
// lampiões acendem à noite
function luzDecos(a, s, luz) { for (const d of S.decos || []) if (d.t === 'd_lampiao') { const [px, py] = proj(d.x, d.y); luz(px, py - 40 * s, 70 * s, a * .7, '255,200,110'); } }

// ---------- terreno: ampliar a clareira abre espaço para mais zonas e decorações ----------
// TERRENO_MAX (equilibrio.js): acima disso a imagem do chão passa do que o celular aguenta (~16 Mpx) e o jogo trava ao abrir
const custoTerreno = () => Math.ceil(TERRENO_CUSTO * Math.pow(TERRENO_CRESC, S.terreno || 0));
function ampliaTerreno() { const c2 = custoTerreno(); if ((S.terreno || 0) >= TERRENO_MAX) { som('erro'); aviso('O terreno já está no tamanho máximo.'); return false; } if (S.saldo < c2) { som('erro'); return false; } S.saldo -= c2; S.terreno = (S.terreno || 0) + 1; som('fita'); vibra([20, 40, 20]); avisoLongo('Terreno ampliado! A mata recuou e a fazenda ficou maior.'); salvar(); return true; }

// ---------- modo Obras: mover zonas e decorações pelo terreno ----------
let obras = false, arrasto = null;
function telaParaMundo(sx, sy) { const a = (sx - camX) / (32 * zoom), b = (sy - camY) / (16 * zoom); return [(a + b) / 2, (b - a) / 2]; }
function posValida(B, ignora) {
  const cl = clareira(); if (B.x0 < cl.x0 + 0.5 || B.x1 > cl.x1 - 0.5 || B.y0 < RIO[1] + 0.3 || B.y1 > cl.y1 - 0.3) return false;
  const sobre = (a, b) => a.x0 < b.x1 - 0.01 && a.x1 > b.x0 + 0.01 && a.y0 < b.y1 - 0.01 && a.y1 > b.y0 + 0.01;
  if (!(ignora && ignora.semRoca)) { const T = tilesCant(); for (let y = Math.floor(B.y0 + 0.01); y < B.y1 - 0.01; y++) for (let x = Math.floor(B.x0 + 0.01); x < B.x1 - 0.01; x++) if (T.has(x + ',' + y) && !(ignora && ignora.cant != null && S.rocaPos[ignora.cant] && S.rocaPos[ignora.cant][0] === x && S.rocaPos[ignora.cant][1] === y)) return false; } // canteiros arados
  for (const z of Object.keys(ZONAS).filter(zonaAtiva)) {
    if (ignora && ignora.zona === z) continue;
    if (ZONAS[z].itens) { const its = itensZona(z); for (let i = 0; i < its.length; i++) { if (ignora && ignora.item && ignora.item.z === z && ignora.item.i === i) continue; if (sobre(B, caixaItem(z, ...its[i]))) return false; } }
    else if (sobre(B, caixaZona(z))) return false;
  }
  for (let i = 0; i < (S.decos || []).length; i++) { const d = S.decos[i], D = DECO[d.t]; if (!D || D.rio || (ignora && ignora.deco === i)) continue; const w = D.w || 1, h = D.h || 1; if (sobre(B, { x0: d.x - w / 2, x1: d.x + w / 2, y0: d.y - h / 2, y1: d.y + h / 2 })) return false; }
  return true;
}
// desfazer: guarda como a fazenda estava antes de cada mudança feita no modo Obras
const histObras = [];
const fotoObras = () => JSON.stringify({ zonas: S.zonas || {}, itemPos: S.itemPos || {}, girada: S.girada || {}, vira: S.vira || {}, decos: (S.decos || []).map(d => [d.x, d.y, d.v]), roca: S.rocaPos || [] });
function guardaObras() { histObras.push(fotoObras()); if (histObras.length > 40) histObras.shift(); $('btDesfazer').disabled = false; }
function desfazObras() { if (!histObras.length) return false; const f = JSON.parse(histObras.pop());
  S.zonas = f.zonas; S.itemPos = f.itemPos; S.girada = f.girada; S.vira = f.vira; if (f.roca) { S.rocaPos = f.roca; cantVer++; } (S.decos || []).forEach((d, i) => { const v = f.decos[i]; if (v) { d.x = v[0]; d.y = v[1]; if (v[2] === undefined) delete d.v; else d.v = v[2]; } });
  // bichos voltam para dentro do cercado de novo
  for (const b of bichos) { const z = Object.keys(ZONAS).find(k => (ZONAS[k].bichos || []).includes(b.id)); if (!z) continue; const B = caixaZona(z); if (b.x < B.x0 + 0.6 || b.x > B.x1 - 0.6 || b.y < B.y0 + 0.6 || b.y > B.y1 - 0.6) { b.x = B.x0 + 0.7 + Math.random() * (B.x1 - B.x0 - 1.4); b.y = B.y0 + 0.7 + Math.random() * (B.y1 - B.y0 - 1.4); } b.tx = b.x; b.ty = b.y; }
  montaBichos(); obrasSel = null; $('btGirar').disabled = true; $('btDesfazer').disabled = !histObras.length; som('pega'); vibra(6); salvar(); return true; }
let obrasSel = null; // o que foi tocado por último no modo Obras (para o botão Girar)
function entraObras(on) { obras = on; arrasto = null; obrasSel = null; histObras.length = 0; $('btDesfazer').disabled = true; setTimeout(reguaHud, 0); document.body.classList.toggle('obras', on); $('barraObras').hidden = !on; $('btGirar').disabled = true; if (!on) { salvar(); chaoCache = null; } }
function pegaNoMundo(sx, sy) { const [wx, wy] = telaParaMundo(sx, sy);
  // pelo desenho (regras/acerto.js): enfeite, construção ou casinha que aparece na frente no ponto tocado
  { const a = acerta(alvos.filter(q => q.r && ((q.tipo === 'deco' && S.decos[q.i]) || (q.tipo === 'prod' && q.zona) || (q.tipo === 'casa' && (q.zid || q.casaPrincipal)))), sx, sy, opcoesAcerto());
    if (a && a.tipo === 'deco') { const d = S.decos[a.i]; return { deco: a.i, ox: wx - d.x, oy: wy - d.y }; }
    if (a && a.tipo === 'prod') return { item: { z: a.zona, i: a.i }, ox: wx - a.x, oy: wy - a.y };
    if (a && a.casaPrincipal) return { item: { z: 'casa', i: 0 }, ox: wx - a.x, oy: wy - a.y };
    if (a && a.tipo === 'casa') { const b = caixaZona(a.zid); return { zona: a.zid, ox: wx - b.x0, oy: wy - b.y0 }; } }
  for (let i = (S.decos || []).length - 1; i >= 0; i--) { const d = S.decos[i], D = DECO[d.t] || {}, w = D.w || 1, h = D.h || 1; if (Math.abs(wx - d.x) < w / 2 + 0.3 && Math.abs(wy - d.y) < h / 2 + 0.3) return { deco: i, ox: wx - d.x, oy: wy - d.y }; }
  // construções uma a uma (a mais da frente primeiro)
  const cand = []; for (const z of Object.keys(ZONAS).filter(zonaAtiva)) if (ZONAS[z].itens) itensZona(z).forEach(([x, y], i) => { const b = caixaItem(z, x, y); if (wx > b.x0 - 0.2 && wx < b.x1 + 0.2 && wy > b.y0 - 0.2 && wy < b.y1 + 0.2) cand.push({ item: { z, i }, ox: wx - x, oy: wy - y, d: x + y }); });
  if (cand.length) return cand.sort((a, b) => b.d - a.d)[0];
  { const tx = Math.floor(wx), ty = Math.floor(wy); const i = (S.rocaPos || []).findIndex(q => q && q[0] === tx && q[1] === ty); if (i >= 0 && i < S.qtdCanteiros) return { cant: i, ox: wx - tx - 0.5, oy: wy - ty - 0.5 }; }
  for (const z of Object.keys(ZONAS).filter(zonaAtiva)) { if (ZONAS[z].itens) continue; const b = caixaZona(z); if (wx > b.x0 && wx < b.x1 && wy > b.y0 && wy < b.y1) return { zona: z, ox: wx - b.x0, oy: wy - b.y0 }; }
  return null; }
function caixaArrasto(a) {
  if (a.cant != null) return { x0: a.pos[0], y0: a.pos[1], x1: a.pos[0] + 1, y1: a.pos[1] + 1 };
  if (a.zona) { const [w, h] = dimZona(a.zona); return { x0: a.pos[0], y0: a.pos[1], x1: a.pos[0] + w, y1: a.pos[1] + h }; }
  if (a.item) return caixaItem(a.item.z, a.pos[0], a.pos[1]);
  const D = DECO[S.decos[a.deco].t], w = D.w || 1, h = D.h || 1; return { x0: a.pos[0] - w / 2, x1: a.pos[0] + w / 2, y0: a.pos[1] - h / 2, y1: a.pos[1] + h / 2 };
}
function moveArrasto(sx, sy) { if (!arrasto) return; arrasto.sx = sx; arrasto.sy = sy; moveArrasto2(sx, sy); const k = arrasto.pos && arrasto.pos.join(','); if (k && k !== arrasto.ult) { if (arrasto.ult) { som('tic'); if (arrasto.ok) vibra(3); } arrasto.ult = k; } }
function moveArrasto2(sx, sy) { const [wx, wy] = telaParaMundo(sx, sy);
  if (arrasto.cant != null) { arrasto.pos = [Math.floor(wx - arrasto.ox), Math.floor(wy - arrasto.oy)]; arrasto.ok = posValida(caixaArrasto(arrasto), { cant: arrasto.cant }); return; }
  if (arrasto.zona) { arrasto.pos = [Math.round(wx - arrasto.ox), Math.round(wy - arrasto.oy)]; arrasto.ok = posValida(caixaArrasto(arrasto), { zona: arrasto.zona }); }
  else if (arrasto.item) { arrasto.pos = [Math.round((wx - arrasto.ox) * 2) / 2, Math.round((wy - arrasto.oy) * 2) / 2]; arrasto.ok = posValida(caixaArrasto(arrasto), { item: arrasto.item }); }
  else { const d = S.decos[arrasto.deco], D = DECO[d.t], w = D.w || 1, h = D.h || 1; let x = Math.round(wx - arrasto.ox - w / 2) + w / 2, y = Math.round(wy - arrasto.oy - h / 2) + h / 2;
    if (D.rio) { y = (RIO[0] + RIO[1]) / 2; arrasto.pos = [x, y]; arrasto.ok = true; } else { arrasto.pos = [x, y]; arrasto.ok = posValida(caixaArrasto(arrasto), { deco: arrasto.deco }); } } }
// cercado muda de lugar: os bichos vão junto
function moveBichosZona(z, dx, dy) { const esp = ZONAS[z].bichos || []; for (const b of bichos) if (esp.includes(b.id)) { b.x += dx; b.y += dy; b.tx += dx; b.ty += dy; } }
function soltaArrasto() { if (!arrasto) return;
  obrasSel = arrasto.cant != null ? { cant: arrasto.cant } : arrasto.zona ? { zona: arrasto.zona } : arrasto.item ? { item: arrasto.item } : { deco: arrasto.deco }; $('btGirar').disabled = false;
  if (arrasto.ok && arrasto.pos && arrasto.pos.join(',') !== (arrasto.ini || '')) guardaObras();
  if (arrasto.ok && arrasto.pos) {
    if (arrasto.zona) { const [ax, ay] = posZona(arrasto.zona); S.zonas = Object.assign({}, S.zonas, { [arrasto.zona]: arrasto.pos }); moveBichosZona(arrasto.zona, arrasto.pos[0] - ax, arrasto.pos[1] - ay); montaBichos(); }
    else if (arrasto.item) { const { z, i } = arrasto.item, [zx, zy] = posZona(z); S.itemPos = Object.assign({}, S.itemPos, { [z]: Object.assign({}, (S.itemPos || {})[z], { [i]: [arrasto.pos[0] - zx, arrasto.pos[1] - zy] }) }); }
    else if (arrasto.cant != null) { S.rocaPos[arrasto.cant] = arrasto.pos.slice(); cantVer++; }
    else { S.decos[arrasto.deco].x = arrasto.pos[0]; S.decos[arrasto.deco].y = arrasto.pos[1]; }
    som('assenta'); vibra([10, 30, 14]); assenta(caixaArrasto(arrasto)); salvar();
  } else if (arrasto.pos) { som('erro'); vibra([30, 40, 30]); aviso('Aí não dá: está em cima de outra coisa ou da roça.'); }
  arrasto = null; }
// girar: construção e enfeite viram de lado; cercado troca largura e profundidade (se couber)
function girar(sel) { sel = sel || obrasSel; if (!sel || sel.cant != null) return false; guardaObras();
  if (sel.zona) { const z = sel.zona, velho = caixaZona(z), p0 = posZona(z); S.girada = Object.assign({}, S.girada, { [z]: !(S.girada && S.girada[z]) }); const [w, h] = dimZona(z);
    // gira em volta do centro; se não couber, procura o lugar livre mais perto
    const cx0 = Math.round((velho.x0 + velho.x1 - w) / 2), cy0 = Math.round((velho.y0 + velho.y1 - h) / 2), cands = [];
    for (let dy = -10; dy <= 10; dy++) for (let dx = -10; dx <= 10; dx++) cands.push([cx0 + dx, cy0 + dy, dx * dx + dy * dy]);
    const achou = cands.sort((a, b) => a[2] - b[2]).find(([x, y]) => posValida({ x0: x, y0: y, x1: x + w, y1: y + h }, { zona: z }));
    if (!achou) { S.girada[z] = !S.girada[z]; histObras.pop(); $('btDesfazer').disabled = !histObras.length; som('erro'); aviso('Girado não cabe aqui. Mude de lugar antes.'); return false; }
    S.zonas = Object.assign({}, S.zonas, { [z]: [achou[0], achou[1]] }); moveBichosZona(z, achou[0] - p0[0], achou[1] - p0[1]); const novo = caixaZona(z); for (const b of bichos) if ((ZONAS[z].bichos || []).includes(b.id)) { b.x = Math.min(Math.max(b.x, novo.x0 + 0.7), novo.x1 - 0.7); b.y = Math.min(Math.max(b.y, novo.y0 + 0.7), novo.y1 - 0.7); b.tx = b.x; b.ty = b.y; } montaBichos(); }
  else if (sel.item) { const k = sel.item.z + ':' + sel.item.i, atual = viraItem(sel.item.z, sel.item.i, sel.item.z !== 'casa' && sel.item.i % 2 === 1); S.vira = Object.assign({}, S.vira, { [k]: !atual }); }
  else { const d = S.decos[sel.deco], atual = 'v' in d ? d.v : (sel.deco % 2 === 1 && d.t === 'cerejeira'); d.v = !atual; }
  som('planta'); vibra(10); salvar(); return true; }
// onde a coisa estava quando foi pega (fica marcada de leve enquanto arrasta)
function origemArrasto(a) { if (a.cant != null) { const q = S.rocaPos[a.cant]; return { x0: q[0], y0: q[1], x1: q[0] + 1, y1: q[1] + 1 }; } if (a.zona) return caixaZona(a.zona); if (a.item) { const [x, y] = itensZona(a.item.z)[a.item.i]; return caixaItem(a.item.z, x, y); } const d = S.decos[a.deco], D = DECO[d.t] || {}, w = D.w || 1, h = D.h || 1; return { x0: d.x - w / 2, x1: d.x + w / 2, y0: d.y - h / 2, y1: d.y + h / 2 }; }
// prévia: enquanto arrasta, a própria construção acompanha o dedo (o jogo desenha como se já estivesse lá)
function comPrevia(fn) { if (!obras || !arrasto || !arrasto.pos) return fn(); let desfaz = () => {}; naPrevia = true;
  try {
    if (arrasto.cant != null) { const i = arrasto.cant, velho = S.rocaPos[i]; S.rocaPos[i] = arrasto.pos; cantVer++; desfaz = () => { S.rocaPos[i] = velho; cantVer++; }; }
    else if (arrasto.zona) { const z = arrasto.zona, velho = S.zonas, [ax, ay] = posZona(z), dx = arrasto.pos[0] - ax, dy = arrasto.pos[1] - ay; S.zonas = Object.assign({}, velho, { [z]: arrasto.pos }); moveBichosZona(z, dx, dy); desfaz = () => { S.zonas = velho; moveBichosZona(z, -dx, -dy); }; }
    else if (arrasto.item) { const { z, i } = arrasto.item, velho = S.itemPos, [zx, zy] = posZona(z); S.itemPos = Object.assign({}, velho, { [z]: Object.assign({}, (velho || {})[z], { [i]: [arrasto.pos[0] - zx, arrasto.pos[1] - zy] }) }); desfaz = () => { S.itemPos = velho; }; }
    else { const d = S.decos[arrasto.deco], x = d.x, y = d.y; d.x = arrasto.pos[0]; d.y = arrasto.pos[1]; desfaz = () => { d.x = x; d.y = y; }; }
    fn();
  } finally { desfaz(); naPrevia = false; } }
// arrastando perto da borda da tela, a câmera anda sozinha
function bordaObras(dt) { if (!obras || !arrasto || arrasto.sx == null) return; const m = 56, v = 420 * dt; let vx = 0, vy = 0;
  if (arrasto.sx < m) vx = v; else if (arrasto.sx > W - m) vx = -v; if (arrasto.sy < m + 60) vy = v; else if (arrasto.sy > H - m) vy = -v;
  if (vx || vy) { camX += vx; camY += vy; limitaCam(); moveArrasto(arrasto.sx, arrasto.sy); } }
// ao assentar: poeirinha e um anel que se abre no chão
let aneis = [];
function assenta(B) { aneis.push({ B, t: 0 }); const n = Math.max(4, Math.round((B.x1 - B.x0 + B.y1 - B.y0) * 1.5)); for (let k = 0; k < Math.min(n, 14); k++) { const u = k / n; const [x, y] = u < 0.25 ? [B.x0 + (B.x1 - B.x0) * u * 4, B.y1] : u < 0.5 ? [B.x1, B.y0 + (B.y1 - B.y0) * (u - 0.25) * 4] : u < 0.75 ? [B.x0 + (B.x1 - B.x0) * (u - 0.5) * 4, B.y0] : [B.x0, B.y0 + (B.y1 - B.y0) * (u - 0.75) * 4]; poofs.push({ wx: x, wy: y, t: 0.25 }); } }
// modo arar: mostra de leve as casas livres em volta da roça
function desenhaArar(s) { if (!modoArar) return; const r = caixaRoca(), c0 = clareira(); c.lineWidth = 1.5;
  for (let y = Math.max(Math.floor(RIO[1]) + 1, Math.floor(r.y0) - 4); y < Math.min(c0.y1, r.y1 + 4); y++) for (let x = Math.max(Math.floor(c0.x0), Math.floor(r.x0) - 4); x < Math.min(c0.x1, r.x1 + 4); x++) { if (!casaLivre(x, y)) continue; const [px, py] = proj(x + 0.5, y + 0.5); DES.losango(c, px, py, TW / 2 * s * .8, TH / 2 * s * .8); c.strokeStyle = 'rgba(255,255,255,.35)'; c.stroke(); } }
// contorno das zonas no modo Obras
function desenhaObras(s) { if (!obras) return;
  const caixa = (B, cor, fundo) => { const p = [proj(B.x0, B.y0), proj(B.x1, B.y0), proj(B.x1, B.y1), proj(B.x0, B.y1)]; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); if (fundo) { c.fillStyle = fundo; c.fill(); } c.setLineDash([6, 4]); c.lineDashOffset = cor === '#fff' ? 0 : -tempo * 18; c.lineWidth = cor === '#fff' ? 2 : 3; c.strokeStyle = cor; c.stroke(); c.setLineDash([]); c.lineDashOffset = 0; };
  const nome = (t, x, y) => { const [px, py] = proj(x, y); c.font = '800 13px "Baloo 2", Nunito'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#3b2412'; c.fillStyle = '#fff'; c.strokeText(t, px, py + 14); c.fillText(t, px, py + 14); };
  for (const z of Object.keys(ZONAS).filter(zonaAtiva)) {
    if (ZONAS[z].itens) { itensZona(z).forEach(([x, y], i) => { const sel = obrasSel && obrasSel.item && obrasSel.item.z === z && obrasSel.item.i === i; caixa(caixaItem(z, x, y), sel ? '#ffd23f' : '#fff', sel ? 'rgba(255,210,63,.2)' : 'rgba(255,255,255,.08)'); }); const [x, y] = itensZona(z)[0]; nome(ZONAS[z].nome, x, y - PE_ITEM[z] / 2); }
    else { const b = caixaZona(z), sel = obrasSel && obrasSel.zona === z; caixa(b, sel ? '#ffd23f' : '#fff', sel ? 'rgba(255,210,63,.18)' : 'rgba(255,255,255,.08)'); nome(ZONAS[z].nome, (b.x0 + b.x1) / 2, b.y0); }
  }
  if (obrasSel && obrasSel.cant != null && S.rocaPos[obrasSel.cant]) { const q = S.rocaPos[obrasSel.cant]; caixa({ x0: q[0], y0: q[1], x1: q[0] + 1, y1: q[1] + 1 }, '#ffd23f', 'rgba(255,210,63,.2)'); }
  if (arrasto && arrasto.pos) { const B = caixaArrasto(arrasto);
    if (arrasto.orig) { c.globalAlpha = 0.5; caixa(arrasto.orig, '#cfc3a8', 'rgba(60,40,20,.12)'); c.globalAlpha = 1; }
    // grade de encaixe em volta do que está sendo arrastado
    const cx0 = (B.x0 + B.x1) / 2, cy0 = (B.y0 + B.y1) / 2, R = 3.5; c.fillStyle = '#fff';
    for (let gy = Math.floor(B.y0 - R); gy <= Math.ceil(B.y1 + R); gy++) for (let gx = Math.floor(B.x0 - R); gx <= Math.ceil(B.x1 + R); gx++) { const dd = Math.max(0, Math.hypot(Math.max(B.x0 - gx, 0, gx - B.x1), Math.max(B.y0 - gy, 0, gy - B.y1))); if (dd > R) continue; const [px, py] = proj(gx, gy); c.globalAlpha = 0.55 * (1 - dd / R); c.fillRect(px - 1.5, py - 1, 3, 2); }
    c.globalAlpha = 1; caixa(B, arrasto.ok ? '#7dff5a' : '#ff5a4a', arrasto.ok ? 'rgba(125,255,90,.25)' : 'rgba(255,90,74,.3)'); }
  for (const a of aneis) { a.t += 1 / 60; const k = a.t * 1.6, B = a.B, e = 0.15 + k * 0.9; c.globalAlpha = Math.max(0, 1 - k); caixa({ x0: B.x0 - e, x1: B.x1 + e, y0: B.y0 - e, y1: B.y1 + e }, '#fff8c8'); c.globalAlpha = 1; }
  aneis = aneis.filter(a => a.t < 0.6); }

// ---------- evolução dos estabelecimentos (como no Egg, Inc.): cada um tem 4 níveis; cada nível cabe mais bichos e dobra a produção ----------
const EVOL = {
  galinheiro: { bichos: ['pintinho', 'galinha'], nomes: ['Galinheiro de madeira', 'Galinheiro de tijolo', 'Granja', 'Avícola', 'Avícola industrial', 'Complexo avícola', 'Metrópole das galinhas', 'Império do ovo'], spr: ['galinheiro_c', 'galinheiro_c2', 'galinheiro_c3', 'galinheiro_c4', 'galinheiro_c5', 'galinheiro_c6', 'galinheiro_c7', 'galinheiro_c8'] },
  chiqueiro: { bichos: ['porco'], nomes: ['Chiqueiro', 'Pocilga de tijolo', 'Granja de porcos', 'Suinocultura', 'Suinocultura industrial', 'Complexo suíno', 'Cidade dos porcos', 'Império do torresmo'], spr: ['chiqueiro_c', 'chiqueiro_c2', 'chiqueiro_c3', 'chiqueiro_c4', 'chiqueiro_c5', 'chiqueiro_c6', 'chiqueiro_c7', 'chiqueiro_c8'] },
  curral: { bichos: ['vaca'], nomes: ['Curral', 'Estábulo', 'Fazenda leiteira', 'Laticínio', 'Laticínio industrial', 'Complexo leiteiro', 'Metrópole do leite', 'Império do queijo'], spr: ['curral_c', 'curral_c2', 'curral_c3', 'curral_c4', 'curral_c5', 'curral_c6', 'curral_c7', 'curral_c8'] },
  pomar: { bichos: ['pomar'], nomes: ['Pomar', 'Pomar irrigado', 'Fruticultura', 'Pomar de exportação', 'Vale das frutas', 'Polo frutícola', 'Floresta de frutas', 'Império das frutas'], ic: 'pomar', spr: ['pomar', 'pomar2', 'pomar3', 'pomar4', 'pomar5', 'pomar6', 'pomar7', 'pomar8'] },
  apiario: { bichos: ['colmeia'], nomes: ['Apiário', 'Apiário cercado', 'Casa do mel', 'Entreposto de mel', 'Meliponário', 'Polo do mel', 'Vale das abelhas', 'Império do mel'], ic: 'colmeia', spr: ['colmeia', 'colmeia2', 'colmeia3', 'colmeia4', 'colmeia5', 'colmeia6', 'colmeia7', 'colmeia8'] },
  estufas: { bichos: ['estufa'], nomes: ['Estufas de lona', 'Estufas de vidro', 'Estufas climatizadas', 'Hortifrúti automático', 'Fazenda vertical', 'Cúpula agrícola', 'Biodomo', 'Império verde'], ic: 'estufa', spr: ['estufa', 'estufa2', 'estufa3', 'estufa4', 'estufa5', 'estufa6', 'estufa7', 'estufa8'] },
  moinhos: { bichos: ['moinho'], nomes: ['Moinho de vento', 'Moinho de pedra', 'Moinho a vapor', 'Moageira', 'Moinho industrial', 'Parque eólico', 'Usina de farinha', 'Império do fubá'], ic: 'moinho', spr: ['moinho', 'torre2', 'moinho3', 'moinho4', 'moinho5', 'moinho6', 'moinho7', 'moinho8'] },
  celeiro: { bichos: ['trator', 'cooperativa'], nomes: ['Celeiro', 'Armazém', 'Silo graneleiro', 'Central de grãos', 'Porto seco', 'Terminal de grãos', 'Metrópole dos silos', 'Império dos grãos'], ic: 'cooperativa', spr: ['cooperativa', 'celeiro2', 'celeiro3', 'celeiro4', 'celeiro5', 'celeiro6', 'celeiro7', 'celeiro8'] },
  feira: { bichos: [], nomes: ['Caminhão da roça', 'Caminhão baú', 'Carreta', 'Carreta frigorífica', 'Comboio', 'Frota da feira', 'Ferrovia da roça', 'Império da logística'], spr: ['caminhao', 'caminhao2', 'carreta', 'carreta'], veiculo: true },
};
// 50 níveis por construção (10 bichos de cada por nível; no 50, sem limite), em 8 faixas de aparência (uma a cada 7 níveis); cada nível multiplica a produção por 1,6
const faixaEvol = n => Math.min(FAIXAS - 1, Math.floor(n / NIVEIS_POR_FAIXA));
const capEvol = n => n >= MAX_EVOL ? Infinity : BICHOS_POR_NIVEL * (n + 1); // compra 10 de cada, evolui; mais 10, evolui de novo; no nível 50 não tem limite
const maxEvolDe = z => EVOL[z].veiculo ? FAIXAS - 1 : MAX_EVOL;
const nomeEvol = (z, n) => EVOL[z].nomes[EVOL[z].veiculo ? n : faixaEvol(n)];
const txtNivel = (z, n) => isFinite(maxEvolDe(z)) ? `Nv ${n + 1}/${maxEvolDe(z) + 1}` : `Nv ${n + 1}`;
const txtCap = n => isFinite(capEvol(n)) ? 'cabem ' + capEvol(n) : 'sem limite';
const escalaFaixa = z => EVOL[z] && !EVOL[z].veiculo ? 1 + 0.12 * faixaEvol(nivelEvol(z)) : 1;
const idxArte = (z, n) => { const L = EVOL[z].spr ? EVOL[z].spr.length : 1; return Math.min(L - 1, Math.floor((EVOL[z].veiculo ? n : faixaEvol(n)) * L / FAIXAS)); };
const nivelEvol = z => (S.evol && S.evol[z]) || 0;
const zonaEvolDe = id => Object.keys(EVOL).find(z => EVOL[z].bichos.includes(id));
const capDe = id => { const z = zonaEvolDe(id); return z ? capEvol(nivelEvol(z)) : Infinity; };
const multEvol = id => { const z = zonaEvolDe(id); return z ? MULT_NIVEL ** nivelEvol(z) : 1; };
const sprEvol = z => EVOL[z].spr ? EVOL[z].spr[idxArte(z, nivelEvol(z))] : EVOL[z].ic;
const icEvol = (z, n) => EVOL[z].spr ? EVOL[z].spr[idxArte(z, n)] : EVOL[z].ic;
function custoEvol(z) {
  const n = nivelEvol(z); if (n >= maxEvolDe(z)) return Infinity;
  if (EVOL[z].veiculo) return Math.ceil(EVOL_VEICULO * Math.pow(EVOL_VEICULO_CRESC, n));
  const base = Math.max(...EVOL[z].bichos.map(id => E.PRODUTORES.find(p => p.id === id).custo));
  const q = Math.max(capEvol(n), ...EVOL[z].bichos.map(id => S.possui[id] || 0)); // custa como os próximos bichos, e sobe a cada nível
  return Math.ceil(base * Math.pow(EVOL_CRESC, q) * EVOL_MULT * Math.pow(EVOL_CRESC, n) * fxArv('evol:' + z)); // curva medida em sim/simular2.mjs com 10 bichos por nível
}
// só aparece o que o jogador já tem (ou o caminhão, depois de liberar a feira)
const evolVisivel = z => EVOL[z].veiculo ? FEIRA_ATIVA && ((S.liberados || []).includes('feira') || (S.viagens || 0) > 0) : EVOL[z].bichos.some(id => S.possui[id] > 0);
// peça pega no modo Obras: sobe um pouco e deixa a sombra no chão (sensação de levantar)
function levanta(tipo, a, b) { if (!obras || !arrasto) return 0; const ok = tipo === 'item' ? arrasto.item && arrasto.item.z === a && arrasto.item.i === b : arrasto.deco === a; return ok ? 12 + Math.sin(tempo * 6) * 2 : 0; }
function sombraLevanta(px, py, s, r) { c.fillStyle = 'rgba(20,30,10,.35)'; c.beginPath(); c.ellipse(px, py, r * s, r * 0.45 * s, 0, 0, 7); c.fill(); }
// festa da evolução: as construções daquela zona dão um pulinho, uma depois da outra
let festa = null;
function festaEsc(z, i = 0) { if (!festa || festa.z !== z) return 1; const u = festa.t - i * 0.09; return u > 0 && u < 0.6 ? 1 + Math.sin(u / 0.6 * Math.PI) * 0.22 : 1; }
function evoluir(z) {
  const cst = custoEvol(z); if (!isFinite(cst) || S.saldo < cst) return false;
  const n0 = nivelEvol(z), esp0 = z === 'pomar' ? especiesPomar().length : 0; S.evol = Object.assign({}, S.evol, { [z]: n0 + 1 });
  if (z === 'pomar' && especiesPomar().length > esp0) { const nf = FRUTA_ID[especiesPomar().filter(id => !FRUTA_ID[id].mutante).pop()]; setTimeout(() => avisoLongo(`Nova fruta no pomar: ${nf.nome}! Escolha no Paiol.`), 900); }
  if (ZONAS[z] && !EVOL[z].veiculo && faixaEvol(n0 + 1) > faixaEvol(n0) && !cabeCrescer(z)) { S.evol[z] = n0; som('erro'); aviso('Sem espaço para crescer! Abra espaço em volta nas Obras ou amplie o terreno.', true, true); return false; }
  S.saldo -= cst; chaoCache = null;
  som('fita'); vibra([20, 40, 20, 40, 60]);
  festa = { z, t: 0 };
  if (ZONAS[z] && ZONAS[z].itens) itensZona(z).forEach(([x, y], k) => setTimeout(() => { poofs.push({ wx: x, wy: y, t: 0 }); const [px, py] = proj(x, y); faisca(px, py - 40 * zoom); faisca(px, py - 20 * zoom); }, k * 90));
  else if (ZONAS[z]) { const B = caixaZona(z); for (let k = 0; k < 10; k++) poofs.push({ wx: B.x0 + Math.random() * (B.x1 - B.x0), wy: B.y0 + Math.random() * (B.y1 - B.y0), t: 0 }); const [px, py] = proj(B.x0 + 1.3, B.y0 + 1.1); faisca(px, py - 50 * zoom); }
  { const n = nivelEvol(z); avisoLongo(`${nomeEvol(z, n)} · ${txtNivel(z, n)}! Produção x${EVOL[z].veiculo ? 2 : '1,6'}${!EVOL[z].veiculo && faixaEvol(n) > faixaEvol(n - 1) ? ' · ficou maior' : ''}`); }
  montaBichos(); salvar(); return true;
}
// ao mudar de faixa a construção cresce: cabe se o espaço novo está livre (cresce para baixo/direita, ou puxa para cima/esquerda)
function cabeCrescer(z) {
  const Z = ZONAS[z];
  if (Z.itens) return itensZona(z).every(([x, y]) => posValida(caixaItem(z, x, y), { zona: z }));
  const [x0, y0] = posZona(z);
  for (const [dx, dy] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) if (posValida(caixaZonaEm(z, x0 + dx, y0 + dy), { zona: z })) { if (dx || dy) S.zonas = Object.assign({}, S.zonas, { [z]: [x0 + dx, y0 + dy] }); return true; }
  return false;
}
// save antigo com mais bichos do que cabe: ganha o nível que comporta o que já tem
function ajustaEvolSave() {
  S.evol = S.evol || {}; // com 50 níveis, quem tem mais bichos que a capacidade só não compra mais até evoluir
}
let evolAberta = null;
function abreEvol(z) {
  evolAberta = z; const n = nivelEvol(z), E2 = EVOL[z], cst = custoEvol(z), max = n >= maxEvolDe(z);
  const cap = k => E2.veiculo ? `leva x${2 ** k}` : isFinite(capEvol(k)) ? `cabem ${capEvol(k)} de cada` : 'sem limite';
  $('evolTitulo').textContent = nomeEvol(z, n);
  $('evolCorpo').innerHTML = `<div class="evol-par"><figure><canvas data-ic="${icEvol(z, n)}"></canvas><figcaption>${txtNivel(z, n)}<br>${cap(n)}</figcaption></figure>`
    + (max ? '' : `<span class="evol-seta">➜</span><figure class="prox"><canvas data-ic="${icEvol(z, n + 1)}"></canvas><figcaption><b>${nomeEvol(z, n + 1)}</b><br>${txtNivel(z, n + 1)}<br>${cap(n + 1)}</figcaption></figure>`) + '</div>'
    + (max ? '<p class="dica">Nível máximo. Este já é o maior da região!</p>'
      : `<ul class="evol-ganhos"><li>${E2.veiculo ? 'Cada viagem à feira rende' : 'Produção de ' + E2.bichos.map(id => E.PRODUTORES.find(p => p.id === id).nome.toLowerCase()).join(' e ')} <b>x${E2.veiculo ? 2 : '1,6'}</b></li>${E2.veiculo ? '' : `<li>Capacidade: <b>${isFinite(capEvol(n)) ? capEvol(n) : '∞'} → ${isFinite(capEvol(n + 1)) ? capEvol(n + 1) : 'sem limite'}</b></li>${faixaEvol(n + 1) > faixaEvol(n) ? '<li><b>Cresce!</b> Precisa de espaço livre em volta.</li>' : ''}`}</ul>`);
  $('evolCorpo').querySelectorAll('canvas[data-ic]').forEach(k => icone(k, k.dataset.ic));
  const bt = $('btEvoluir'); bt.hidden = max; bt.disabled = S.saldo < cst; bt.innerHTML = `Evoluir · <img class="pxi mini" src="img/moeda.png" alt="">${fmt(cst)}`;
  if (!$('dlgEvol').open) $('dlgEvol').showModal();
}
$('btEvoluir').onclick = () => { const z = evolAberta; if (z && evoluir(z)) { $('dlgEvol').close(); if ($('dlgLoja').open) { $('lista')._h = ''; desenhaLista(); } } };
// seta verde em cima do estabelecimento quando dá para evoluir; estrelas mostram o nível
function desenhaEvolMapa(s) {
  for (const z of Object.keys(EVOL)) {
    if (EVOL[z].veiculo || !ZONAS[z] || !evolVisivel(z)) continue;
    const n = nivelEvol(z), fx = faixaEvol(n), B = caixaZona(z), [px, py] = proj(B.x0 + 1.3 + 0.45 * fx, B.y0 + 1.1 + 0.45 * fx), topo = py - 70 * (1.2 + 0.14 * fx) * s;
    if (n > 0) { c.font = `bold ${Math.max(10, Math.round(12 * s))}px sans-serif`; c.textAlign = 'center'; c.fillStyle = faixaEvol(n) >= 5 ? '#ffd23f' : '#fff'; c.strokeStyle = '#3b2412'; c.lineWidth = 3; const t = 'Nv ' + (n + 1); c.strokeText(t, px, topo + 6 * s); c.fillText(t, px, topo + 6 * s); }
    if (S.saldo >= custoEvol(z) && !obras) { const y = topo - 14 * s + Math.sin(tempo * 4) * 4 * s; DES.spr(c, 'i_evoluir', px, y, s, 0.9); alvos.push({ x0: px - 20 * s, x1: px + 20 * s, y0: y - 34 * s, y1: y + 6 * s, tipo: 'evol', z }); }
  }
}

// régua: a sementinha fica sempre 8px abaixo do nível (contando contorno e sombra), em qualquer tela
function reguaHud() { const e = $('hudNivel'), b = e.offsetTop + e.offsetHeight; if (b) document.documentElement.style.setProperty('--semente-top', (b + 24) + 'px');
  const o = !$('barraObras').hidden ? $('barraObras') : $('barraArar'); if (o && !o.hidden && o.offsetHeight) document.documentElement.style.setProperty('--obras-top', (o.offsetTop + o.offsetHeight + 18) + 'px'); }
addEventListener('resize', reguaHud); setInterval(reguaHud, 1000);
// ---------- comprar uma construção: paga, acha um lugar livre perto do lugar de costume e abre as Obras para o jogador ajeitar ----------
const custoConstr = z => Math.ceil(CUSTO_CONSTR[z] * (desafio('inflacao') ? 2 : 1) * fxArv('bicho'));
function caixaZonaEm(z, x, y) { const [zx, zy] = posZona(z), b = caixaZona(z); return { x0: b.x0 + x - zx, x1: b.x1 + x - zx, y0: b.y0 + y - zy, y1: b.y1 + y - zy }; }
function foraDaFazenda(B) { const cl = clareira(); return B.x0 < cl.x0 + 0.5 || B.x1 > cl.x1 - 0.5 || B.y0 < RIO[1] + 0.3 || B.y1 > cl.y1 - 0.3; }
function garanteDentro() {
  { const cl = clareira(); let mudou = false; (S.rocaPos || []).forEach((q, i) => { if (q && (q[0] < cl.x0 + 0.5 || q[0] + 1 > cl.x1 - 0.5 || q[1] < RIO[1] + 0.3 || q[1] + 1 > cl.y1 - 0.3)) { S.rocaPos[i] = null; mudou = true; } }); if (mudou) { cantVer++; garanteCanteiros(); } }
  for (const z of Object.keys(ZONAS)) { if (!zonaAtiva(z) || z === 'casa') continue;
  const fora = ZONAS[z].itens ? itensZona(z).some(it => foraDaFazenda(caixaItem(z, ...it))) : foraDaFazenda(caixaZona(z)) || !posValida(caixaZona(z), { zona: z }); // fora da cerca ou em cima de outro cercado
  if (!fora) continue; if (ZONAS[z].itens && S.itemPos) delete S.itemPos[z]; const p = lugarLivreZona(z); if (p) { S.zonas = S.zonas || {}; S.zonas[z] = p; } } }
function lugarLivreZona(z) { const [x0, y0] = posZona(z); for (let r = 0; r < 30; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = Math.round(x0) + dx, y = Math.round(y0) + dy; if (posValida(caixaZonaEm(z, x, y), { zona: z })) return [x, y]; } return null; }
function construir(z) { if (zonaAtiva(z) || !CUSTO_CONSTR[z]) return false; const cst = custoConstr(z); if (S.saldo < cst) return false;
  S.construido = Object.assign({}, S.construido, { [z]: true }); const lugar = lugarLivreZona(z); if (!lugar) { S.construido[z] = false; aviso('Não há espaço livre: amplie o terreno ou reorganize a fazenda.', true); return false; }
  S.saldo -= cst; S.zonas = Object.assign({}, S.zonas, { [z]: lugar }); chaoCache = null; som('compra'); vibra([20, 40, 20]);
  const B = caixaZona(z); for (let k = 0; k < 12; k++) poofs.push({ wx: B.x0 + Math.random() * (B.x1 - B.x0), wy: B.y0 + Math.random() * (B.y1 - B.y0), t: 0 });
  entraObras(true); obrasSel = ZONAS[z].itens ? { item: { z, i: 0 } } : { zona: z }; $('btGirar').disabled = false; centraNa(z);
  aviso(`${ZONAS[z].nome} construído! Arraste para onde quiser e toque em Pronto.`, true, true); salvar(); return true; }
function centraNa(z) { const B = caixaZona(z); animaCam(Math.max(zoom, 0.8), [(B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2]); }
// saves antigos: as construções que já tinham bichos continuam construídas
function garanteConstr() { if (S.construido) return; S.construido = { casa: true }; for (const id in ZONA_CONSTR) if (S.possui[id] > 0) S.construido[ZONA_CONSTR[id]] = true; }

// ---------- paiol: a colheita fica guardada; daqui vende, vira semente, vai para a cozinha ou para a estufa de cruzamento ----------
const semPorColheita = () => tem('f5') ? 3 : 2;
const capPaiol = () => Math.round(PAIOL_CAP * Math.pow(PAIOL_CAP_CRESC, S.nivelPaiol || 0) * fxArv('paiol'));
const ocupadoPaiol = () => Object.values(S.paiol || {}).reduce((a, q) => a + q, 0);
const custoAmpliar = () => Math.ceil(Math.max(PAIOL_CUSTO * Math.pow(PAIOL_CUSTO_CRESC, S.nivelPaiol || 0), porSegSemBuff() * PAIOL_CUSTO_SEG * Math.pow(PAIOL_CUSTO_SEG_CRESC, S.nivelPaiol || 0)));
const custoAtravessador = () => Math.ceil(Math.max(ATRAVESSADOR_MIN, porSegSemBuff() * ATRAVESSADOR_SEG));
const precoVenda = id => PEIXE_ID[id] ? Math.max(PEIXE_ID[id].min, porSegSemBuff() * PEIXE_ID[id].seg) * fxArv('peixe') * fxArv('venda') : FRUTA_ID[id] ? precoFrutaBase() * FRUTA_ID[id].mult * fxArv('venda') * fxArv('fruta') : recompSemente(semente(id)) * fxArv('venda');
const especiesPomar = () => FRUTAS.filter(f => f.mutante ? (S.frutasMut || []).includes(f.id) : nivelEvol('pomar') + 1 >= f.nv - (tem('po_cedo') ? 3 : 0)).map(f => f.id);
const especieAtual = () => FRUTA_ID[especiesPomar().includes(S.especiePomar) ? S.especiePomar : 'fr_laranja'];
function escolheEspecie(id) { if (!especiesPomar().includes(id)) return false; S.especiePomar = id; return true; }
const frutasPorLote = () => { const nb = EVOL.pomar.bichos.reduce((a, id) => a + (S.possui[id] || 0), 0); return Math.max(2, Math.min(30, Math.ceil(nb / 3))); };
const precoFrutaBase = () => Math.max(1, taxaZona('pomar') * tempoCiclo('pomar') / frutasPorLote());
// o lote do pomar vira frutas da espécie escolhida; o que não cabe no paiol vai para a feira pela metade.
// colheita manual com o paiol cheio (sem atravessador) espera; o Fruticultor vende na feira.
function entregaFrutas(v, vendeSobra) { const f = especieAtual(), q = Math.max(1, Math.round(v / precoFrutaBase())), livre = Math.max(0, capPaiol() - ocupadoPaiol());
  if (!livre && !vendeSobra && !S.atravessador) return null; const g = Math.min(q, livre), sobra = q - g, pv = precoVenda(f.id);
  if (g) guardaNoPaiol(f.id, g); const vendido = sobra * pv * (tem('po_cesto') ? 0.8 : 0.5); if (vendido) ganhar(vendido); if (!(S.albumF || []).includes(f.id)) S.albumF = [...(S.albumF || []), f.id];
  return { q: g, f, v: g * pv + vendido, vendido }; }
function ampliarPaiol() { const c = custoAmpliar(); if (S.saldo < c) { som('erro'); return false; } S.saldo -= c; S.nivelPaiol = (S.nivelPaiol || 0) + 1; som('compra'); vibra(15); salvar(); return true; }
function vender(id, q) { q = Math.min(q, S.paiol[id] || 0); if (q <= 0) return 0; const v = precoVenda(id) * q; S.paiol[id] -= q; if (!S.paiol[id]) delete S.paiol[id]; ganhar(v); return v; }
function venderTudo() { let t = 0; for (const id of Object.keys(S.paiol)) t += vender(id, S.paiol[id]); return t; }
function virarSemente(id, q) { q = Math.min(q, S.paiol[id] || 0); if (q <= 0) return false; S.paiol[id] -= q; if (!S.paiol[id]) delete S.paiol[id]; S.sacola[id] = (S.sacola[id] || 0) + q * semPorColheita(); return true; }
function botaoPaiol() { const o = ocupadoPaiol(), c = capPaiol(), pronta = (S.cruzas || []).some(k => k && k.fim <= Date.now());
  $('txtPaiol').textContent = `${fmt(o)}/${fmt(c)}`; $('btPaiol').classList.toggle('alerta', o >= c || pronta || receitaPronta()); $('btPaiol').classList.toggle('cheio', o >= c); }
const espPomarHtml = () => (zonaAtiva('pomar') ? `<h5>Pomar: qual fruta colher</h5><div class="esp-pomar">${FRUTAS.map(f => { const lib = especiesPomar().includes(f.id), at = especieAtual().id === f.id;
        return `<button class="esp${at ? ' at' : ''}" data-fr="${f.id}" ${lib ? '' : 'disabled'}><canvas data-ic="${f.id}" ${lib ? '' : 'data-sil="1"'}></canvas><small>${lib ? f.nome : f.mutante ? 'Cruzamento' : `Pomar nv ${f.nv}`}</small>${lib ? `<b>×${String(f.mult).replace('.', ',')}</b>` : ''}</button>`; }).join('')}</div>` : '');
function abrePaiol() {
  const o = ocupadoPaiol(), c = capPaiol(), ids = Object.keys(S.paiol).filter(id => S.paiol[id] > 0 && semente(id)), total = ids.reduce((a, id) => a + precoVenda(id) * S.paiol[id], 0), ca = custoAmpliar();
  const sac = Object.entries(S.sacola || {}).filter(([id, q]) => q > 0 && semente(id));
  $('paiolLot').innerHTML = `<span class="marco"><span class="prog"><i style="width:${Math.min(100, o / c * 100)}%"></i></span><small>${fmt(o)}/${fmt(c)} no paiol${o >= c ? ' · <b class="falta">cheio</b>' : ''}</small></span>`;
  $('listaPaiol').innerHTML = `<div class="paiol-acoes"><button class="bt ${ids.length ? 'verde' : ''}" data-pa="tudo" ${ids.length ? '' : 'disabled'}>Vender tudo <b>+${fmt(total)}</b></button><button class="bt" data-pa="ampliar" ${S.saldo >= ca ? '' : 'disabled'}>Ampliar para ${fmt(Math.round(30 * Math.pow(1.6, (S.nivelPaiol || 0) + 1) * fxArv('paiol')))} <b>${fmt(ca)}</b></button></div>` + espPomarHtml()
    + (ids.length ? ids.map(id => { const sm = semente(id), q = S.paiol[id]; return `<div class="item paiol-item${sm.mutante ? ' mutante' : ''}"><canvas data-ic="${id}"></canvas><span><span class="nome">${sm.nome} <small class="tag">${fmt(q)}</small></span><span class="sub">Vende por ${fmt(precoVenda(id))} cada.${sm.peixe ? ' Peixe do lago.' : sm.fruta ? ' Fruta do pomar: dá para cruzar na estufa.' : ` 1 colheita vira ${semPorColheita()} sementes.`}</span><span class="paiol-bts"><button class="mini-bt" data-pv="${id}">Vender ${fmt(q)}</button>${sm.fruta || sm.peixe ? '' : `<button class="mini-bt" data-ps="${id}" data-q="1">1 em semente</button><button class="mini-bt" data-ps="${id}" data-q="${q}">Tudo em semente</button>`}</span></span></div>`; }).join('') : '<p class="dica">O paiol está vazio. Colha a roça: tudo o que você colhe fica guardado aqui.</p>')
    + `<h5>Sementes guardadas</h5>${sac.length ? `<p class="dica">${sac.map(([id, q]) => `${semente(id).nome}: <b>${fmt(q)}</b>`).join(' · ')}</p>` : '<p class="dica">Nenhuma. Sem semente guardada, as comuns são compradas na hora de plantar; as mutantes não estão à venda.</p>'}`
    + (S.atravessador ? '<p class="dica">Atravessador contratado: o que não couber no paiol é vendido na hora pela metade do preço.</p>' : `<button class="item ${S.saldo >= custoAtravessador() ? 'pode' : ''}" data-pa="atrav"><img class="tipo-ic" src="img/caminhao.png" alt=""><span><span class="nome">Contratar atravessador</span><span class="sub">Com o paiol cheio, a colheita é vendida na hora pela metade do preço, em vez de ficar esperando no canteiro.</span><span class="preco"><img class="pxi mini" src="img/moeda.png" alt="">${fmt(custoAtravessador())}</span></span></button>`);
  $('listaPaiol').querySelectorAll('canvas[data-ic]').forEach(k => icone(k, k.dataset.ic, !!k.dataset.sil));
  $('btCruzaLink').hidden = !temCruzador(); if (!$('dlgPaiol').open) $('dlgPaiol').showModal();
}
$('btPaiol').onclick = () => { som('toque'); abrePaiol(); };
$('btCruzaLink').onclick = () => { $('dlgPaiol').close(); abreCruza(); };
$('listaPaiol').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.pa === 'tudo') { const v = venderTudo(); if (v) { som('colhe'); pulsaMoedas(); aviso('Vendeu tudo: +' + fmt(v)); } }
  else if (b.dataset.pa === 'ampliar') { if (ampliarPaiol()) aviso(`Paiol ampliado: cabem ${fmt(capPaiol())}`); }
  else if (b.dataset.fr) { if (escolheEspecie(b.dataset.fr)) { som('toque'); aviso(`O pomar agora colhe ${FRUTA_ID[b.dataset.fr].nome.toLowerCase()}.`); } }
  else if (b.dataset.pa === 'atrav') { const c = custoAtravessador(); if (S.saldo >= c) { S.saldo -= c; S.atravessador = true; som('compra'); aviso('Atravessador contratado!'); } else som('erro'); }
  else if (b.dataset.pv) { const v = vender(b.dataset.pv, S.paiol[b.dataset.pv] || 0); if (v) { som('colhe'); pulsaMoedas(); aviso('+' + fmt(v)); } }
  else if (b.dataset.ps) { if (virarSemente(b.dataset.ps, +b.dataset.q)) { som('planta'); aviso(`+${fmt(+b.dataset.q * semPorColheita())} sementes de ${semente(b.dataset.ps).nome.toLowerCase()}`); } }
  salvar(); abrePaiol(); contadores(); });

// ---------- estufa de cruzamento: gasta 3 de cada planta do paiol; nem sempre dá certo ----------
const temCruzador = () => (S.decos || []).some(d => d.t === 'cruzador');
const vagasCruza = () => 1 + (S.vagasCruza || 0);
const custoVagaCruza = () => Math.ceil(Math.max(VAGA_CRUZA_MIN, porSegSemBuff() * VAGA_CRUZA_SEG) * Math.pow(VAGA_CRUZA_CRESC, S.vagasCruza || 0));
const tierMut = m => 1 + Math.max(0, ...m.pais.map(p => { const pm = MUTANTES.find(x => x.id === p); return pm ? tierMut(pm) : 0; }));
const chanceEstufa = m => Math.min(CRUZA_CHANCE_MAX, (CHANCE_TIER[Math.min(3, tierMut(m))] + CRUZA_FALHA * ((S.cruzaFalhas || {})[m.id] || 0)) * fxArv('cruza') * (m.fruta ? fxArv('cruzafruta') : 1));
const tempoCruza = m => Math.min(CRUZA_TEMPO_MAX, Math.max(CRUZA_TEMPO_MIN, m.tempo * CRUZA_TEMPO_MULT));
let cruzaForcada = null; const forcaCruza = v => { cruzaForcada = v; };
function iniciarCruza(mid, vaga) { const m = MUTANTES.find(x => x.id === mid); if (!m || !temCruzador()) return false; S.cruzas = S.cruzas || [];
  if (vaga >= vagasCruza() || S.cruzas[vaga]) return false; if (m.pais.some(p => (S.paiol[p] || 0) < PAIS_Q)) return false;
  m.pais.forEach(p => { S.paiol[p] -= PAIS_Q; if (!S.paiol[p]) delete S.paiol[p]; }); S.cruzas[vaga] = { m: mid, em: Date.now(), fim: Date.now() + tempoCruza(m) * 1000 }; som('planta'); salvar(); return true; }
function colherCruza(vaga) { const k = (S.cruzas || [])[vaga]; if (!k || k.fim > Date.now()) return null; const m = MUTANTES.find(x => x.id === k.m);
  const deu = cruzaForcada !== null ? cruzaForcada : Math.random() < chanceEstufa(m); cruzaForcada = null; S.cruzas[vaga] = null; S.cruzaFalhas = S.cruzaFalhas || {};
  if (!deu) { S.cruzaFalhas[m.id] = (S.cruzaFalhas[m.id] || 0) + 1; som('erro'); aviso('O cruzamento não pegou. Não veio nada.'); salvar(); return 'falhou'; }
  S.cruzaFalhas[m.id] = 0; let nova; if (m.fruta) { guardaNoPaiol(m.id, SEM_MUT); nova = !(S.frutasMut || []).includes(m.id); if (nova) S.frutasMut = [...(S.frutasMut || []), m.id]; } else { S.sacola[m.id] = (S.sacola[m.id] || 0) + SEM_MUT; nova = !(S.mutantes || []).includes(m.id); if (nova) S.mutantes = [...(S.mutantes || []), m.id]; }
  som('fita'); vibra([30, 30, 60]); avisoLongo(m.fruta ? `Deu certo! ${SEM_MUT} ${m.nome.toLowerCase()} no paiol${nova ? '. Nova espécie no pomar!' : ''}` : `Deu certo! ${SEM_MUT} sementes de ${m.nome}${nova ? '. Mutante nova!' : ''}`); salvar(); return 'mutante'; }
const libCruza = () => tem('lib_cruza') || tem('lib_enxertia');
function abreCruza() {
  if (!libCruza()) { $('listaCruza').innerHTML = '<p class="dica"><b>Ainda trancado.</b> A Estufa de cruzamento se libera no Almanaque do Sítio, na virada de safra: aprenda <b>Cruzamento de plantas</b> (caminho Lavoura) ou <b>Enxertia</b> (caminho Pomar).</p>'; if (!$('dlgCruza').open) $('dlgCruza').showModal(); return; }
  if (!temCruzador()) { const d = DECO.cruzador, c = custoDeco(d); $('listaCruza').innerHTML = `<p class="dica">Construa a Estufa de cruzamento para cruzar as plantas do paiol.</p><button class="item ${S.saldo >= c ? 'pode' : ''}" data-cz="comprar"><canvas data-ic="cruzador"></canvas><span><span class="nome">${d.nome}</span><span class="sub">${d.dica}</span><span class="preco"><img class="pxi mini" src="img/moeda.png" alt="">${fmt(c)}</span></span></button>`; }
  else { const nome = id => semente(id).nome, conhece = id => (S.mutantes || []).includes(id) || (S.frutasMut || []).includes(id), disp = id => semente(id).fruta ? especiesPomar().includes(id) : !semente(id).mutante ? nivel() >= semente(id).nivel : conhece(id), livre = [...Array(vagasCruza()).keys()].find(v => !(S.cruzas || [])[v]);
    const vagas = [...Array(vagasCruza()).keys()].map(v => { const k = (S.cruzas || [])[v]; if (!k) return `<div class="vaga livre">Vaga ${v + 1}: livre</div>`; const m = MUTANTES.find(x => x.id === k.m), falta = (k.fim - Date.now()) / 1000;
      return falta > 0 ? `<div class="vaga"><canvas data-ic="${m.pais[0]}"></canvas>+<canvas data-ic="${m.pais[1]}"></canvas><span>Cruzando… ${fmtT(falta)}</span><i class="xprog"><b style="width:${Math.min(100, (Date.now() - k.em) / (k.fim - k.em) * 100).toFixed(1)}%"></b></i></div>` : `<button class="vaga pronta" data-abre="${v}"><canvas data-ic="${m.pais[0]}"></canvas>+<canvas data-ic="${m.pais[1]}"></canvas><span><b>Pronto!</b> Toque para ver se deu certo</span></button>`; }).join('');
    const pares = MUTANTES.filter(m => (m.fruta ? tem('lib_enxertia') : tem('lib_cruza')) && m.pais.every(disp)).map(m => { const tem_ = m.pais.map(p => S.paiol[p] || 0), pode = livre !== undefined && tem_.every(q => q >= PAIS_Q), c = chanceEstufa(m);
      return `<button class="item cruza-par ${pode ? 'pode' : ''}" data-cruza="${m.id}" ${pode ? '' : 'disabled'}><span class="par"><canvas data-ic="${m.pais[0]}"></canvas>+<canvas data-ic="${m.pais[1]}"></canvas>=<canvas data-ic="${m.id}" ${conhece(m.id) ? '' : 'data-sil="1"'}></canvas></span><span><span class="nome">${conhece(m.id) ? m.nome : '???'} <small class="tag mut">${Math.round(c * 100)}%</small></span><span class="sub">${m.pais.map((p, i) => `${nome(p)} ${Math.min(tem_[i], PAIS_Q)}/${PAIS_Q}`).join(' · ')} · ${fmtT(tempoCruza(m))}</span></span></button>`; }).join('');
    const cv = custoVagaCruza();
    $('listaCruza').innerHTML = `<div class="vagas">${vagas}</div>${vagasCruza() < 4 ? `<button class="bt" data-cz="vaga" ${S.saldo >= cv ? '' : 'disabled'}>Mais uma vaga <b>${fmt(cv)}</b></button>` : ''}<h5>Pares</h5>${pares || '<p class="dica">Libere mais sementes para descobrir pares.</p>'}`; }
  $('listaCruza').querySelectorAll('canvas[data-ic]').forEach(k => icone(k, k.dataset.ic, !!k.dataset.sil));
  if (!$('dlgCruza').open) $('dlgCruza').showModal();
}
$('listaCruza').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.cz === 'comprar') { if (compraDeco('cruzador')) { $('dlgCruza').close(); return; } }
  else if (b.dataset.cz === 'vaga') { const c = custoVagaCruza(); if (S.saldo >= c) { S.saldo -= c; S.vagasCruza = (S.vagasCruza || 0) + 1; som('compra'); salvar(); } }
  else if (b.dataset.cruza) { const v = [...Array(vagasCruza()).keys()].find(x => !(S.cruzas || [])[x]); if (v !== undefined && iniciarCruza(b.dataset.cruza, v)) aviso('Cruzamento começou!'); }
  else if (b.dataset.abre) colherCruza(+b.dataset.abre);
  abreCruza(); contadores(); });
setInterval(() => { if ($('dlgCruza').open) abreCruza(); }, 1000);

// ---------- produção em ciclos: cada construção enche um lote e espera a colheita (ou o funcionário colhe) ----------
const PRODUCAO = {
  galinheiro: { produto: 'Ovos', ic: 'p_ovos', t: 6, func: 'Granjeira', fic: 'f_granjeira' },
  pomar: { produto: 'Frutas', ic: 'p_frutas', t: 10, func: 'Fruticultor', fic: 'f_fruticultor' },
  chiqueiro: { produto: 'Carne de porco', ic: 'p_carne', t: 15, func: 'Porqueiro', fic: 'f_porqueiro' },
  curral: { produto: 'Leite', ic: 'p_leite', t: 20, func: 'Vaqueira', fic: 'f_vaqueira' },
  apiario: { produto: 'Mel', ic: 'p_mel', t: 30, func: 'Apicultora', fic: 'f_apicultora' },
  estufas: { produto: 'Tomates', ic: 'p_tomates', t: 45, func: 'Estufeiro', fic: 'f_estufeiro' },
  moinhos: { produto: 'Fubá', ic: 'p_fuba', t: 60, func: 'Moleiro', fic: 'f_moleiro' },
  celeiro: { produto: 'Grãos', ic: 'p_graos', t: 120, func: 'Tratorista', fic: 'f_tratorista' },
};
const FUNC_NIVEIS = [
  { ef: 'Colhe sozinho, até com o jogo fechado', k: 1 },
  { ef: 'Produção ×2', k: 25 },
  { ef: 'Ciclo 25% mais rápido', k: 500 },
  { ef: 'Produção ×3', k: 1e4 },
  { ef: 'Ciclo 25% mais rápido e 10% de lote dobrado', k: 2e5 },
];
const nivelFunc = z => (S.func && S.func[z]) || 0;
function baseFunc(z) { if (z === 'galinheiro') return FUNC_BASE_GALINHEIRO; const ps = EVOL[z].bichos.map(id => E.PRODUTORES.find(p => p.id === id).custo); return Math.round(FUNC_BASE_MULT * Math.max(...ps)); }
function custoFunc(z, n = nivelFunc(z) + 1) { if (n > FUNC_NIVEIS.length) return Infinity; return baseFunc(z) * FUNC_NIVEIS[n - 1].k * descontoMelh(); }
const multFunc = z => { const n = nivelFunc(z); return (n >= 2 ? 2 : 1) * (n >= 4 ? 3 : 1); };
const zonaDoBicho = id => Object.keys(PRODUCAO).find(z => EVOL[z].bichos.includes(id));
function tempoCiclo(z) { const n = nivelFunc(z); return PRODUCAO[z].t * (n >= 3 ? 0.75 : 1) * (n >= 5 ? 0.75 : 1) * (n >= 1 && tem('esp_capataz') && !(S.espPausa && S.espPausa.capataz) ? 0.8 : 1); }
function taxaZona(z) { return EVOL[z].bichos.reduce((a, id) => { const p = E.PRODUTORES.find(x => x.id === id); return a + p.prod * S.possui[id] * multProdutor(id); }, 0) * multFixo() * multBuff(); }
const temProducao = z => zonaAtiva(z) && EVOL[z].bichos.some(id => S.possui[id] > 0);
const prontoZona = z => temProducao(z) && ((S.ciclo && S.ciclo[z]) || 0) >= tempoCiclo(z);
function loteDobrado(z) { return nivelFunc(z) >= 5 && Math.random() < 0.1 ? 2 : 1; }
// avança o relógio de todas as construções; quem tem funcionário colhe sozinho
function passaCiclos(dt) { S.ciclo = S.ciclo || {}; let ganho = 0;
  for (const z in PRODUCAO) { if (!temProducao(z)) continue; const T = tempoCiclo(z); let p = (S.ciclo[z] || 0) + dt;
    if (nivelFunc(z) >= 1) { if (p >= T) { const n = Math.floor(p / T); let v = taxaZona(z) * T * n; if (nivelFunc(z) >= 5) v *= 1.1; if (z === 'pomar') entregaFrutas(v, true); else ganho += v; p -= n * T; autoColheu(z, v); } } else p = Math.min(p, T);
    S.ciclo[z] = p; }
  if (ganho) ganhar(ganho); return ganho; }
function colherZona(z, wx, wy) { if (!prontoZona(z)) return 0; const v = taxaZona(z) * tempoCiclo(z) * loteDobrado(z);
  if (z === 'pomar') { const r = entregaFrutas(v, false); if (!r) { if (wx != null) { aviso('Paiol cheio! Venda ou amplie o paiol para colher as frutas.'); som('erro'); } return 0; }
    S.ciclo[z] = 0; S.lotesColhidos = (S.lotesColhidos || 0) + 1; if (wx != null) { flutua(wx, wy, `+${fmt(r.q)} ${r.f.nome.toLowerCase()}`, '#ffb347', 40); som('colhe'); vibra(8); } return r.v; } S.ciclo[z] = 0; ganhar(v); S.lotesColhidos = (S.lotesColhidos || 0) + 1;
  if (wx != null) { flutua(wx, wy, '+' + fmt(v), '#ffe14d', 40); voar(wx, wy, 0); som('colhe'); vibra(8); } return v; }
let autoPop = {};
function autoColheu(z, v) { const ag = Date.now(); if (document.hidden || (autoPop[z] || 0) > ag - 2500) return; autoPop[z] = ag; const a = ancoraLote(z); if (a) flutua(a[0], a[1], '+' + fmt(v), '#ffe14d', 40, true); }
// fora do jogo: só construção com funcionário rende (com força e limite do offline); as outras ficam com um lote pronto
function ganhoForaZonas(seg) { const o = offline(), s2 = Math.min(seg, o.horas * 3600); let v = 0; S.ciclo = S.ciclo || {};
  for (const z in PRODUCAO) { if (!temProducao(z)) continue; if (nivelFunc(z) >= 1) v += taxaZona(z) / multBuff() * s2 * o.fracao; else S.ciclo[z] = tempoCiclo(z); }
  if (v) ganhar(v); return v; }
function contratar(z) { const n = nivelFunc(z) + 1, cst = custoFunc(z, n); if (!isFinite(cst) || S.saldo < cst || !zonaAtiva(z)) return false; S.saldo -= cst; S.func = Object.assign({}, S.func, { [z]: n }); return true; }
// save antigo (produção contínua): quem já usava a construção ganha o funcionário nível 1
function migraFunc(salvo) { const f = {}; if (!(salvo.totalVida > 0)) return f; for (const z in PRODUCAO) if (EVOL[z].bichos.some(id => (salvo.possui || {})[id] > 0)) f[z] = 1; return f; }
// onde desenhar o balão do lote: em cima da casinha (cercados) ou no meio da construção
function ancoraLote(z) { if (!zonaAtiva(z)) return null; const B = caixaZona(z), Z = ZONAS[z]; if (Z.casinha) { const fx = faixaEvol(nivelEvol(z)); return [B.x0 + Math.min(1.6 + 0.45 * fx, (B.x1 - B.x0) / 2), B.y0 + Math.min(1.5 + 0.45 * fx, (B.y1 - B.y0) / 2)]; }
  const it = itensZona(z)[0]; return it ? [B.x0 + it[0], B.y0 + it[1]] : [(B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2]; }
function desenhaLotes(s) { for (const z in PRODUCAO) { if (!temProducao(z)) continue; const a = ancoraLote(z); if (!a) continue; const [px, py0] = proj(a[0], a[1]); if (px < -60 || px > W + 60 || py0 < -60 || py0 > H + 120) continue;
    const pronto = prontoZona(z), T = tempoCiclo(z), u = Math.min(1, ((S.ciclo && S.ciclo[z]) || 0) / T), auto = nivelFunc(z) >= 1, r = Math.max(19, 24 * Math.min(1.3, s)), py = py0 - (pronto ? 78 + Math.sin(tempo * 5) * 4 : 74) * Math.min(1.3, s);
    if (auto && T < 1.2) continue; // ciclo rápido demais: o balão vira borrão
    c.save(); c.globalAlpha = pronto ? 1 : 0.92;
    c.fillStyle = pronto ? '#fff6dc' : 'rgba(255,246,220,.85)'; c.strokeStyle = '#3b2412'; c.lineWidth = 3; c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.fill(); c.stroke();
    if (!pronto) { c.strokeStyle = auto ? '#4c9a2a' : '#e0a21a'; c.lineWidth = 4; c.beginPath(); c.arc(px, py, r - 4, -Math.PI / 2, -Math.PI / 2 + u * Math.PI * 2); c.stroke(); }
    c.beginPath(); c.moveTo(px - 5, py + r - 1); c.lineTo(px, py + r + 7); c.lineTo(px + 5, py + r - 1); c.fillStyle = '#fff6dc'; c.fill();
    const im = DES.IMG[z === 'pomar' ? especieAtual().id : PRODUCAO[z].ic]; if (im && im.complete && im.naturalWidth) { const k = r * 1.35; c.imageSmoothingEnabled = false; c.drawImage(im, px - k / 2, py - k / 2, k, k); }
    if (auto) { c.fillStyle = '#4c9a2a'; c.beginPath(); c.arc(px + r * 0.75, py - r * 0.75, 6, 0, Math.PI * 2); c.fill(); }
    c.restore();
    if (pronto) alvos.push({ x0: px - r - 6, x1: px + r + 6, y0: py - r - 6, y1: py + r + 10, tipo: 'lote', z, x: a[0], y: a[1] }); } }
// ---------- máquinas da roça ----------
const MAQUINAS = {
  plantadeira: { nome: 'Plantadeira', ic: 'm_plantadeira', custo: 150, ef: 'Libera o botão "Plantar tudo".' },
  colheitadeira: { nome: 'Colheitadeira', ic: 'm_colheitadeira', custo: 400, ef: 'Libera o botão "Colher tudo".' },
};
const temMaquina = id => !!(S.maquinas && S.maquinas[id]);
const custoMaquina = id => MAQUINAS[id].custo;
function comprarMaquina(id) { if (temMaquina(id) || S.saldo < custoMaquina(id)) return false; S.saldo -= custoMaquina(id); S.maquinas = Object.assign({}, S.maquinas, { [id]: true }); return true; }
const podeBotaoRoca = tipo => temMaquina(tipo === 'plantar' ? 'plantadeira' : 'colheitadeira');
function travaBotoesRoca() { for (const [bt, tipo, maq] of [['btColher', 'colher', 'colheitadeira'], ['btPlantar', 'plantar', 'plantadeira']]) { const b = $(bt), trava = !podeBotaoRoca(tipo); b.dataset.trava = trava ? '1' : ''; b.classList.toggle('travado', trava);
    let et = b.querySelector('.cadeado'); if (trava && !et) { et = document.createElement('small'); et.className = 'cadeado'; b.appendChild(et); } if (et) { et.hidden = !trava; et.textContent = '🔒 ' + fmt(custoMaquina(maq)); } } }
function pedeMaquina(id) { const M = MAQUINAS[id]; confirma(`Comprar a ${M.nome}?`, `${M.ef} Custa ${fmt(M.custo)} moedas. Até lá, toque nos canteiros um por um.`, () => { if (comprarMaquina(id)) { som('fita'); vibra([20, 30, 20]); aviso(`${M.nome} comprada!`); travaBotoesRoca(); } else { som('erro'); aviso(`Faltam ${fmt(M.custo - S.saldo)} moedas.`); } }); }
// ---------- tela dos funcionários e máquinas ----------
function abreFunc() {
  const L = $('listaFunc'); let h = '<p class="func-intro">Sem funcionário, a construção enche um lote e espera você tocar nela. Com funcionário, ele colhe sozinho, até com o jogo fechado.</p><h3 class="func-tit">Construções</h3>';
  for (const z in PRODUCAO) { const P = PRODUCAO[z], n = nivelFunc(z), ativa = zonaAtiva(z), prox = FUNC_NIVEIS[n], cst = custoFunc(z);
    h += `<div class="func-card${n ? ' tem' : ''}${ativa ? '' : ' apagado'}"><img class="pxi func-rosto" src="img/${P.fic}.png" alt=""><div class="func-txt"><b>${P.func}</b><small>${EVOL[z] ? ZONAS[z].nome : z} · ${P.produto} a cada ${fmtT(tempoCiclo(z))}</small>`
      + `<span class="func-estrelas">${'★'.repeat(n)}${'☆'.repeat(FUNC_NIVEIS.length - n)}</span>${prox ? `<small class="func-prox">Próximo: ${prox.ef}</small>` : '<small class="func-prox">Nível máximo!</small>'}</div>`
      + (prox ? `<button class="mini-bt func-bt" data-func="${z}" ${ativa && S.saldo >= cst ? '' : 'disabled'}>${!ativa ? 'Construa antes' : n ? 'Melhorar' : 'Contratar'}<br><small>${fmt(cst)}</small></button>` : '') + '</div>'; }
  h += '<h3 class="func-tit">Roça</h3>';
  for (const id in FUNC_ROCA) { const F = FUNC_ROCA[id], n = nivelRoca(id), cst = custoRoca(id), maq = temMaquina(F.maq);
    h += `<div class="func-card${n ? ' tem' : ''}${maq ? '' : ' apagado'}"><img class="pxi func-rosto" src="img/${F.fic}.png" alt=""><div class="func-txt"><b>${F.nome}</b><small>${F.ef}</small><span class="func-estrelas">${'★'.repeat(n)}${'☆'.repeat(ROCA_K.length - n)}</span><small class="func-prox">${n < ROCA_K.length ? `Próximo: trabalha a cada ${ROCA_INTERVALO[n]} s` : 'Nível máximo!'}</small></div>`
      + (n < ROCA_K.length ? `<button class="mini-bt func-bt" data-roca="${id}" ${maq && S.saldo >= cst ? '' : 'disabled'}>${!maq ? `Precisa da ${MAQUINAS[F.maq].nome.toLowerCase()}` : n ? 'Melhorar' : 'Contratar'}<br><small>${fmt(cst)}</small></button>` : '') + '</div>'; }
  if (podeLago()) { const n = nivelPescador(), cst = custoPescador(), lg = temLago();
    h += `<h3 class="func-tit">Lago</h3><div class="func-card${n ? ' tem' : ''}${lg ? '' : ' apagado'}"><img class="pxi func-rosto" src="img/f_pescador.png" alt=""><div class="func-txt"><b>Pescador</b><small>Pesca sozinho para o paiol, sem isca.</small><span class="func-estrelas">${'★'.repeat(n)}${'☆'.repeat(PESC_K.length - n)}</span><small class="func-prox">${n < PESC_K.length ? `Próximo: pesca a cada ${PESC_INT[n]} s` : 'Nível máximo!'}</small></div>`
      + (n < PESC_K.length ? `<button class="mini-bt func-bt" data-pesc="1" ${lg && S.saldo >= cst ? '' : 'disabled'}>${!lg ? 'Construa o lago' : n ? 'Melhorar' : 'Contratar'}<br><small>${fmt(cst)}</small></button>` : '') + '</div>'; }
  h += '<h3 class="func-tit">Especiais <small>(liberados no Almanaque do Sítio)</small></h3>';
  for (const id in FUNC_ESP) { const F = FUNC_ESP[id], lib = espLiberado(id), g = A.porId[F.saber], pausa = !!(S.espPausa && S.espPausa[id]);
    h += `<div class="func-card${lib && !pausa ? ' tem' : ''}${lib ? '' : ' apagado'}"><img class="pxi func-rosto" src="img/${F.fic}.png" alt="" ${lib ? '' : 'style="filter:brightness(0);opacity:.35"'}><div class="func-txt"><b>${lib ? F.nome : '???'}</b><small>${lib ? F.ef : `Aprenda "${g.nome}" no Almanaque (${fmt(g.custo)} sementes de ouro).`}</small></div>`
      + (lib ? `<button class="mini-bt func-bt" data-esp="${id}">${pausa ? 'Chamar de volta' : 'Dar folga'}</button>` : '<span class="func-ok">🔒</span>') + '</div>'; }
  h += '<h3 class="func-tit">Máquinas da roça</h3>';
  for (const id in MAQUINAS) { const M = MAQUINAS[id], t = temMaquina(id);
    h += `<div class="func-card${t ? ' tem' : ''}"><img class="pxi func-rosto" src="img/${M.ic}.png" alt=""><div class="func-txt"><b>${M.nome}</b><small>${M.ef}</small></div>${t ? '<span class="func-ok">✓</span>' : `<button class="mini-bt func-bt" data-maq="${id}" ${S.saldo >= M.custo ? '' : 'disabled'}>Comprar<br><small>${fmt(M.custo)}</small></button>`}</div>`; }
  L.innerHTML = h; if (!$('dlgFunc').open) $('dlgFunc').showModal(); }
$('listaFunc').addEventListener('click', ev => { const f = ev.target.closest('[data-func]'), m = ev.target.closest('[data-maq]');
  if (f) { const z = f.dataset.func, n0 = nivelFunc(z); if (contratar(z)) { som('fita'); vibra([20, 30, 20]); aviso(n0 ? `${PRODUCAO[z].func} subiu de nível!` : `${PRODUCAO[z].func} contratada! Agora ${PRODUCAO[z].produto.toLowerCase()} são colhidos sozinhos.`); } else som('erro'); abreFunc(); }
  const rr = ev.target.closest('[data-roca]'), es = ev.target.closest('[data-esp]'), pc = ev.target.closest('[data-pesc]');
  if (pc) { if (contratarPescador()) { som('fita'); aviso('Pescador no lago!'); } else som('erro'); abreFunc(); return; }
  if (rr) { if (contratarRoca(rr.dataset.roca)) { som('fita'); aviso(`${FUNC_ROCA[rr.dataset.roca].nome} no trabalho!`); } else som('erro'); abreFunc(); return; }
  if (es) { S.espPausa = Object.assign({}, S.espPausa, { [es.dataset.esp]: !(S.espPausa && S.espPausa[es.dataset.esp]) }); som('toque'); abreFunc(); return; }
  if (m) { if (comprarMaquina(m.dataset.maq)) { som('fita'); aviso(`${MAQUINAS[m.dataset.maq].nome} comprada!`); travaBotoesRoca(); } else som('erro'); abreFunc(); } });
$('btFunc').onclick = () => { som('toque'); abreFunc(); };

// ---------- pesca: lago, fisgar na hora certa, iscas do paiol, peixes no paiol e o Pescador ----------
const ISCAS = { nada: { nome: 'Sem isca', r: 1 }, milho: { nome: 'Milho', r: 1.5, gasta: 'milho' }, jabuticaba: { nome: 'Jabuticaba', r: 2.2, gasta: 'jabuticaba' } };
const podeLago = () => tem('lib_pesca');
const temLago = () => (S.decos || []).some(d => d.t === 'lago');
const janelaPesca = () => 0.7 + (tem('pe_vara1') ? 0.25 : 0) + (tem('pe_vara2') ? 0.25 : 0) + (tem('pe_vara3') ? 0.3 : 0);
function sorteiaPeixe(r, rnd) { const k = r * (tem('pe_sorte') ? 1.3 : 1), w = PEIXES.map((x, i) => x.peso * Math.pow(k, i)), tot = w.reduce((a, b) => a + b, 0); let acc = 0;
  for (let i = 0; i < PEIXES.length; i++) { acc += w[i]; if (rnd * tot < acc) return PEIXES[i].id; } return PEIXES[PEIXES.length - 1].id; }
function guardaPeixe(id, q) { const livre = Math.max(0, capPaiol() - ocupadoPaiol()), g = Math.min(q, livre), sobra = q - g; if (g) guardaNoPaiol(id, g); if (sobra) ganhar(sobra * precoVenda(id) * 0.5);
  S.peixes = (S.peixes || 0) + q; if (!(S.albumP || []).includes(id)) S.albumP = [...(S.albumP || []), id]; }
let pesca = null;
// lança a linha; `morde` é quando o peixe morde (padrão: daqui a 1,5 a 4 s). Isca do paiol é gasta na hora.
function lanca(isca, morde) { const I = ISCAS[isca] || ISCAS.nada;
  if (I.gasta) { if ((S.paiol[I.gasta] || 0) < 1) return false; if (!(tem('pe_isca') && Math.random() < 0.3)) { S.paiol[I.gasta]--; if (!S.paiol[I.gasta]) delete S.paiol[I.gasta]; } }
  pesca = { isca, r: I.r, morde: morde != null ? morde : Date.now() + 1500 + Math.random() * 2500, avisou: false }; return true; }
function puxarEm(agora) { if (!pesca) return null; const P = pesca; pesca = null;
  if (agora < P.morde) return 'cedo'; if (agora > P.morde + janelaPesca() * 1000) return 'escapou';
  const id = sorteiaPeixe(P.r, Math.random()), q = tem('pe_rede') && Math.random() < 0.25 ? 2 : 1; guardaPeixe(id, q); return id; }
const nivelPescador = () => S.pescador || 0;
const custoPescador = (n = nivelPescador() + 1) => n > PESC_K.length ? Infinity : PESCADOR_BASE * PESC_K[n - 1] * descontoMelh();
function contratarPescador() { const n = nivelPescador() + 1, c = custoPescador(n); if (!isFinite(c) || !temLago() || S.saldo < c) return false; S.saldo -= c; S.pescador = n; return true; }
let iscaSel = 'nada';
function abrePesca() {
  const L = $('iscas'); L.innerHTML = Object.entries(ISCAS).map(([id, I]) => { const q = I.gasta ? (S.paiol[I.gasta] || 0) : Infinity;
    return `<button class="isca${iscaSel === id ? ' at' : ''}" data-isca="${id}" ${q < 1 ? 'disabled' : ''}>${I.gasta ? `<canvas data-ic="${I.gasta}"></canvas>` : '<span class="sem">—</span>'}<small>${I.nome}${I.gasta ? ` (${fmt(q)})` : ''}</small></button>`; }).join('');
  L.querySelectorAll('canvas[data-ic]').forEach(k => icone(k, k.dataset.ic));
  $('pescaInfo').innerHTML = `Peixes pescados: <b>${fmt(S.peixes || 0)}</b>. Isca de milho ou jabuticaba (do paiol) atrai peixes mais raros.${nivelPescador() ? ` O Pescador pesca sozinho a cada ${Math.round(PESC_INT[nivelPescador() - 1] * (tem('pe_ligeiro') ? 0.5 : 1))} s.` : ' Contrate o Pescador em Funcionários para pescar sozinho.'}`;
  desenhaPesca(); if (!$('dlgPesca').open) $('dlgPesca').showModal(); }
function desenhaPesca() { const ag = Date.now(), b = $('boia'), m = $('pescaMsg'), bt = $('btPescar');
  if (!pesca) { b.className = 'boia parada'; bt.textContent = 'Lançar a linha'; bt.classList.remove('puxa'); return; }
  const j = janelaPesca() * 1000;
  if (ag < pesca.morde) { b.className = 'boia espera'; m.textContent = 'Espere o peixe morder…'; bt.textContent = 'Puxar!'; bt.classList.remove('puxa'); }
  else if (ag <= pesca.morde + j) { b.className = 'boia mordeu'; m.textContent = 'Mordeu! Puxa!'; bt.textContent = 'Puxar!'; bt.classList.add('puxa'); if (!pesca.avisou) { pesca.avisou = true; vibra([40, 30, 40]); som('toque'); } }
  else { pesca = null; m.textContent = 'Escapou! Puxe logo que a boia afundar.'; som('erro'); desenhaPesca(); } }
setInterval(() => { if ($('dlgPesca').open) desenhaPesca(); }, 50);
$('iscas').addEventListener('click', ev => { const b = ev.target.closest('[data-isca]'); if (!b || b.disabled || pesca) return; iscaSel = b.dataset.isca; som('toque'); abrePesca(); });
$('btPescar').onclick = () => { const m = $('pescaMsg');
  if (!pesca) { if (!lanca(iscaSel)) { som('erro'); m.textContent = 'Acabou essa isca no paiol.'; iscaSel = 'nada'; abrePesca(); return; } som('planta'); m.textContent = 'Linha na água…'; abrePesca(); return; }
  const r = puxarEm(Date.now());
  if (r === 'cedo') { som('erro'); m.textContent = 'Cedo demais! O peixe fugiu.'; }
  else if (r === 'escapou') { som('erro'); m.textContent = 'Escapou! Puxe logo que a boia afundar.'; }
  else if (r) { const x = PEIXE_ID[r]; som('fita'); vibra(20); m.innerHTML = `Pegou: <b>${x.nome}</b>! Vale ${fmt(precoVenda(r))} no paiol.`; if (PEIXES.indexOf(x) >= 4) avisoLongo(`Peixe raro: ${x.nome}!`); }
  abrePesca(); };
// ---------- protagonista: a fazendeira ou o fazendeiro, escolhido no começo; anda entre a casa e a roça ----------
let heroiPulo = 0, heroiSel = null;
const FALAS_HEROI = ['Bora trabalhar!', 'Que dia bonito!', 'Vô Bento ia gostar!', 'Mais um pouco!', 'Cadê a joaninha?', 'Esse sítio vai longe!'];
const saudacao = () => (S.heroi === 'fazendeiro' ? 'Querido neto' : 'Querida neta') + (S.nomeHeroi ? `, ${S.nomeHeroi}` : '');
function abreHeroi() { heroiSel = S.heroi || null; $('nomeHeroi').value = S.nomeHeroi || ''; marcaHeroi(); if (!$('dlgHeroi').open) $('dlgHeroi').showModal(); }
function marcaHeroi() { document.querySelectorAll('#dlgHeroi [data-heroi]').forEach(b => b.classList.toggle('at', b.dataset.heroi === heroiSel)); $('btHeroiOk').disabled = !heroiSel; }
function escolheHeroi(tipo, nome) { if (tipo !== 'fazendeira' && tipo !== 'fazendeiro') return false; const novo = !S.heroi; S.heroi = tipo; S.nomeHeroi = String(nome || '').trim().slice(0, 14); salvar();
  if (novo && !S.introVista && S.totalVida < 50) { S.introVista = true; setTimeout(() => { $('cartaTxt').textContent = saudacao() + ', o Vô Bento te deixou este sítio… e uma dívida de 1 milhão de moedas no banco da cidade. Plante, crie bicho e faça a fazenda render antes que o banco bata na porteira!'; $('cartaNum').textContent = 'Carta do banco · meta: 1 milhão'; $('dlgCarta').showModal(); }, 350); }
  return true; }
document.querySelectorAll('#dlgHeroi [data-heroi]').forEach(b => b.onclick = () => { heroiSel = b.dataset.heroi; som('toque'); marcaHeroi(); });
$('btHeroiOk').onclick = () => { if (!heroiSel) return; $('dlgHeroi').close(); escolheHeroi(heroiSel, $('nomeHeroi').value); som('fita'); aviso(`${S.nomeHeroi || (S.heroi === 'fazendeiro' ? 'O fazendeiro' : 'A fazendeira')} chegou ao sítio!`); };
$('btTrocaHeroi').onclick = () => { $('dlgMenu').close(); abreHeroi(); };
// ---------- funcionários da roça e especiais (os especiais se liberam no Almanaque) ----------
const FUNC_ROCA = {
  lavrador: { nome: 'Lavrador', fic: 'f_lavrador', maq: 'plantadeira', base: 2000, ef: 'Planta sozinho os canteiros vazios (com a semente escolhida).' },
  colhedor: { nome: 'Colhedor', fic: 'f_colhedor', maq: 'colheitadeira', base: 3000, ef: 'Colhe sozinho os canteiros prontos para o paiol.' },
};
const FUNC_ESP = {
  vendedor: { nome: 'Vendedor', fic: 'f_vendedor', saber: 'esp_vendedor', ef: 'Vende sozinho o que passar de 70% do paiol, a 80% do preço.' },
  melhorista: { nome: 'Melhorista', fic: 'f_melhorista', saber: 'esp_melhorista', ef: 'Colhe os cruzamentos prontos e recomeça o mesmo par.' },
  capataz: { nome: 'Capataz', fic: 'f_capataz', saber: 'esp_capataz', ef: 'Construções com funcionário produzem 20% mais rápido; a roça trabalha 25% mais rápido.' },
  comprador: { nome: 'Comprador', fic: 'f_comprador', saber: 'esp_comprador', ef: 'Compra sozinho o bicho de melhor retorno (até 5% do saldo).' },
  administrador: { nome: 'Administrador', fic: 'f_administrador', saber: 'esp_administrador', ef: 'Compra sozinho as melhorias da Loja (até 10% do saldo).' },
  mestre: { nome: 'Mestre de obras', fic: 'f_mestre', saber: 'esp_mestre', ef: 'Evolui sozinho as construções (até 10% do saldo).' },
  gerente: { nome: 'Gerente geral', fic: 'f_gerente', saber: 'esp_gerente', ef: 'Os automáticos gastam até metade do saldo e trabalham 2× mais rápido.' },
};
const nivelRoca = id => (S.funcRoca && S.funcRoca[id]) || 0;
const custoRoca = (id, n = nivelRoca(id) + 1) => n > ROCA_K.length ? Infinity : FUNC_ROCA[id].base * ROCA_K[n - 1] * descontoMelh();
function contratarRoca(id) { const F = FUNC_ROCA[id], n = nivelRoca(id) + 1, cst = custoRoca(id, n); if (!isFinite(cst) || !temMaquina(F.maq) || S.saldo < cst) return false; S.saldo -= cst; S.funcRoca = Object.assign({}, S.funcRoca, { [id]: n }); return true; }
const espLiberado = id => tem(FUNC_ESP[id].saber);
const espAtivo = id => espLiberado(id) && !(S.espPausa && S.espPausa[id]);
const ritmo = () => (espAtivo('capataz') ? 0.75 : 1) * (espAtivo('gerente') ? 0.5 : 1);
const teto = k => espAtivo('gerente') ? 0.5 : k;
let relogioFunc = {};
function vez(id, seg) { const ag = Date.now(); if ((relogioFunc[id] || 0) > ag) return false; relogioFunc[id] = ag + seg * 1000 * ritmo(); return true; }
function trabalhaFuncionarios() {
  if (nivelRoca('lavrador') && vez('lavrador', ROCA_INTERVALO[nivelRoca('lavrador') - 1])) { let n = 0; for (let i = 0; i < S.qtdCanteiros; i++) if (estadoCanteiro(i).vazio && plantar(i, S.ultSemente)) n++; if (n) cantVer++; }
  if (nivelRoca('colhedor') && vez('colhedor', ROCA_INTERVALO[nivelRoca('colhedor') - 1])) { for (let i = 0; i < S.qtdCanteiros; i++) if (estadoCanteiro(i).pronto) colher(i, true); }
  if (nivelPescador() && temLago() && vez('pescador', PESC_INT[nivelPescador() - 1] * (tem('pe_ligeiro') ? 0.5 : 1))) guardaPeixe(sorteiaPeixe(1, Math.random()), 1);
  if (espAtivo('vendedor') && vez('vendedor', 5)) { const cap = capPaiol(); let oc = ocupadoPaiol(); if (oc > cap * 0.7) { const f = espAtivo('gerente') ? 1 : 0.8; let v = 0;
      for (const id of Object.keys(S.paiol).sort((a, b) => (S.paiol[b] || 0) - (S.paiol[a] || 0))) { if (oc <= cap * 0.5) break; const q = Math.min(S.paiol[id], Math.ceil(oc - cap * 0.5)); v += precoVenda(id) * q * f; S.paiol[id] -= q; if (!S.paiol[id]) delete S.paiol[id]; oc -= q; }
      if (v) { ganhar(v); S.vendasAuto = (S.vendasAuto || 0) + 1; } } }
  if (espAtivo('melhorista') && temCruzador() && vez('melhorista', 3)) (S.cruzas || []).forEach((k, vaga) => { if (k && k.fim <= Date.now()) { const mid = k.m; colherCruza(vaga); iniciarCruza(mid, vaga); } });
  if (espAtivo('comprador') && vez('comprador', 3)) { let melhor = null, mp = Infinity; for (const p of E.PRODUTORES) { const c1 = custoProd(p, 1); if (!isFinite(c1) || c1 > S.saldo * teto(0.05)) continue; const a = porSegSemBuff(); S.possui[p.id]++; const d = porSegSemBuff() - a; S.possui[p.id]--; if (d > 0 && c1 / d < mp) { mp = c1 / d; melhor = p; } }
    if (melhor) { S.saldo -= custoProd(melhor, 1); S.possui[melhor.id]++; montaBichos(true); } }
  if (espAtivo('administrador') && vez('administrador', 4)) { const m = melhoriasDisponiveis()[0]; if (m && m.custo <= S.saldo * teto(0.1)) { S.saldo -= m.custo; S.melhorias.push(m.id); } }
  if (espAtivo('mestre') && vez('mestre', 6)) for (const z of Object.keys(EVOL)) { if (!zonaAtiva(z)) continue; const cst = custoEvol(z); if (isFinite(cst) && cst <= S.saldo * teto(0.1) && evoluir(z)) break; }
}

// inicia por último: todas as constantes do arquivo já existem
window.claude?.hot?.ready ? window.claude.hot.ready(iniciar) : iniciar(window.claude?.hot?.data ?? {});
if (/[?&]teste=1/.test(location.search)) window.SITIO_TESTE = { carregar, avisosSave: () => avisosSave, poeZoom: z => { zoom = z; }, desenha, acertaEm: (x, y) => acerta(alvos, x, y, opcoesAcerto()), alvos: () => alvos, obrasSel: v => { if (v !== undefined) obrasSel = v; return obrasSel; }, desenhaLista, TERRENO_MAX, chao, ampliaTerreno, escolheHeroi, saudacao, podeLago, lanca, puxarEm, janelaPesca, sorteiaPeixe, peixes: () => PEIXES, contratarPescador, especiesPomar, escolheEspecie, precoVenda, mutantes: () => MUTANTES, contratarRoca, custoRoca, trabalhaFuncionarios, zeraRelogio: () => { relogioFunc = {}; }, espAtivo, tempoCiclo, taxaZona, passaCiclos, prontoZona, colherZona, custoFunc, contratar, ganhoForaZonas, custoMaquina, comprarMaquina, podeBotaoRoca, migraFunc, nLote: id => nLote(E.PRODUTORES.find(p => p.id === id)), custoLote: (id, n) => custoProd(E.PRODUTORES.find(p => p.id === id), n), poeLote: n => { lote = n; }, melhoriasDisponiveis, tempoPlanta: s => tempoPlanta(s), ganhaToque, ganhoToquesPorSeg, sobeFervor, garanteDentro, capPaiol, ocupadoPaiol, custoAmpliar, ampliarPaiol, vender, venderTudo, virarSemente, custoSemente, compraDeco, iniciarCruza, colherCruza, chanceEstufa, forcaCruza, chanceCruza, centraNa, MUTANTES, parCruza, forcaMutacao, plantar, sementesDisponiveis, nivelPlanta, recompSemente, semente, colher, fxArv, A, soltaJoaninha, MAX_EVOL, capEvol, faixaEvol, custoEvol, evoluir, decosPadrao, construir, zonaAtiva, custoConstr, ararEm, casaLivre, caixaRoca, campo, entraArar, zonasQueTocam: f => [...Object.keys(ZONAS).filter(zonaAtiva).filter(z => ZONAS[z].itens ? itensZona(z).some(([x, y]) => f(caixaItem(z, x, y))) : f(caixaZona(z))), ...(S.decos || []).filter(d => { const D = DECO[d.t] || {}; return !D.rio && f({ x0: d.x - (D.w || 1) / 2, x1: d.x + (D.w || 1) / 2, y0: d.y - (D.h || 1) / 2, y1: d.y + (D.h || 1) / 2 }); })], zoom: () => zoom, proj, clareira, desfazObras, fotoObras, itensZona, selecionaEGira: sel => girar(sel), nivelEvol, capDe, custoEvol, evoluir, sprEvol, custoProd: id => custoProd(E.PRODUTORES.find(p => p.id === id), 1), valorViagem: i => (porSegSemBuff() * VIAGENS[i].min * 60 * VIAGENS[i].fr + 50) * multFeira(), salvar, recomecarSafra, alvosDe: t => alvos.filter(a => a.tipo === t).map(a => a.z), centraEm: (x, y) => { const [px, py] = proj(x, y); camX += innerWidth / 2 - px; camY += innerHeight / 2 - py; }, bichosDe: id => bichos.filter(b => b.id === id).map(b => ({ x: b.x, y: b.y })), proj, clareira, centroZona: id => { const b = caixaZona(id); return proj((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2); }, caixaZona, posValida, compraDeco, ampliaTerreno, entraObras, multDecos, S: () => S, novaEncomenda, toque: () => ganhaToque(3, 3), pegaJoaninha: f => { joaninha = { t: 0, dur: 9 }; pegaJoaninha(f); }, estadoCanteiro, prodDe, recomecarSafra, multTipo, cozinhar, mandaFeira, recebeFeira, comecaChuva, pegaFruta: () => { if (chuva && chuva.frutas[0]) pegaFruta(chuva.frutas[0], 100, 100); }, chuva: () => chuva, checaDesafio, custoArar, custoProd: id => custoProd(E.PRODUTORES.find(p => p.id === id), 1), valorToque, porSegSemBuff, ganhoRenascer, ganhoHeranca, faseCasa, campo, fmt, hoje, abreArvore, abreMenu, proximaSementeEm };

}
