// Schema do save (PLANO 0.6): tipos, faixas, ids conhecidos e limites.
// Campo inválido é corrigido (limitado, cortado ou volta ao padrão do estadoNovo) e vira um aviso.
// O save nunca é descartado inteiro. Campo desconhecido sai.
// `conhecidos` traz as listas de ids do jogo (produtores, saberes, sementes, frutas, zonas, decos, tipos, desafios, enc);
// lista que não vier é checada só pelo formato do id.
import { TERRENO_MAX, MAX_EVOL } from '../dados/equilibrio.js';

export const LIMITES = { moedas: 1e300, contagem: 1e7, contador: 1e15, lista: 2000, itens: 500, texto: 60, nome: 14, tempo: 1e13, coord: 200 };
// canteiros cabem na ilha da fazenda: clareira (x de -3-2t a 30+2t) × do rio até a frente (y de -6 a 24+2t)
export const maxCanteiros = t => (33 + 4 * t) * (30 + 2 * t);
const ID = /^[A-Za-z0-9_:.-]{1,48}$/;
const DIA = /^\d{4}-\d\d-\d\d$/;
const objeto = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const resumo = v => { const t = typeof v === 'string' ? JSON.stringify(v) : String(v); return t.length > 24 ? t.slice(0, 24) + '…' : t; };

// cada tipo devolve [valor corrigido, motivo] ou [FORA] para tirar o campo (volta ao padrão)
const FORA = Symbol('fora');
const num = (min, max, inteiro = false) => v => {
  if (typeof v !== 'number' || Number.isNaN(v)) return [FORA, 'não é número'];
  let n = v; if (n > max) n = max; else if (n < min) n = min; if (inteiro) n = Math.floor(n);
  return n === v ? [v] : [n, `${resumo(v)} → ${resumo(n)}`];
};
const bool = v => typeof v === 'boolean' ? [v] : [FORA, 'não é sim/não'];
// aceita null; se o valor não servir, vira null (encomenda, caminhão, construções: o jogo refaz)
const nulo = tipo => (v, av, onde) => { if (v === null) return [v]; const r = tipo(v, av, onde); return r[0] === FORA ? [null, r[1]] : r; };
const id = lista => v => {
  if (typeof v !== 'string' || !ID.test(v)) return [FORA, `id inválido ${resumo(v)}`];
  return !lista || lista.includes(v) ? [v] : [FORA, `id desconhecido ${resumo(v)}`];
};
const idOuNulo = lista => v => { if (v === null) return [v]; const r = id(lista)(v); return r[0] === FORA ? [null, r[1]] : r; };
const texto = max => v => typeof v !== 'string' ? [FORA, 'não é texto'] : v.length > max ? [v.slice(0, max), `texto cortado em ${max}`] : [v];
const coord = num(-LIMITES.coord, LIMITES.coord);
const par = v => Array.isArray(v) && v.length === 2 && v.every(x => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= LIMITES.coord) ? [v] : [FORA, 'posição inválida'];
// lista de ids: tira o que não serve, corta no tamanho máximo
const listaIds = (lista, max = LIMITES.lista) => (v, av, onde) => {
  if (!Array.isArray(v)) return [FORA, 'não é lista'];
  const ok = v.filter(x => id(lista)(x)[0] !== FORA); if (ok.length < v.length) av.push(`${onde}: ${v.length - ok.length} id(s) inválido(s) ou desconhecido(s)`);
  return ok.length > max ? [ok.slice(0, max), `lista cortada em ${max}`] : [ok];
};
// mapa id → valor: tira chave ou valor inválido
const mapa = (valor, lista, max = LIMITES.itens) => (v, av, onde) => {
  if (!objeto(v)) return [FORA, 'não é objeto'];
  const o = {}; let n = 0;
  for (const [k, x] of Object.entries(v)) {
    if (n >= max) { av.push(`${onde}: cortado em ${max} itens`); break; }
    if (id(lista)(k)[0] === FORA) { av.push(`${onde}.${resumo(k)}: id inválido ou desconhecido`); continue; }
    const r = valor(x, av, `${onde}.${k}`); if (r[0] === FORA) { av.push(`${onde}.${k}: ${r[1]}`); continue; }
    if (r[1]) av.push(`${onde}.${k}: ${r[1]}`); o[k] = r[0]; n++;
  }
  return [o];
};
// objeto com campos fixos (encomenda, caminhão, buff, canteiro…): campo obrigatório inválido derruba o objeto;
// campo extra só fica se for número finito ou sim/não
const registro = (campos, obrig = []) => (v, av, onde) => {
  if (!objeto(v)) return [FORA, 'formato inválido'];
  const o = {};
  for (const [k, x] of Object.entries(v)) {
    const t = campos[k] || (typeof x === 'boolean' ? bool : typeof x === 'number' && Number.isFinite(x) ? num(-Infinity, Infinity) : null);
    const r = t ? t(x, av, `${onde}.${k}`) : [FORA, 'campo desconhecido'];
    if (r[0] === FORA) { if (obrig.includes(k)) return [FORA, `${k}: ${r[1]}`]; av.push(`${onde}.${k}: ${r[1]}`); continue; }
    if (r[1]) av.push(`${onde}.${k}: ${r[1]}`); o[k] = r[0];
  }
  return obrig.every(k => k in o) ? [o] : [FORA, 'faltam campos'];
};
const listaDe = (item, max) => (v, av, onde) => {
  if (!Array.isArray(v)) return [FORA, 'não é lista'];
  const o = [];
  for (let i = 0; i < Math.min(v.length, max); i++) { const r = item(v[i], av, `${onde}[${i}]`); if (r[0] === FORA) { av.push(`${onde}[${i}]: ${r[1]}`); continue; } if (r[1]) av.push(`${onde}[${i}]: ${r[1]}`); o.push(r[0]); }
  if (v.length > max) av.push(`${onde}: cortado em ${max} itens`);
  return [o];
};
// lista com buracos de propósito (null = vaga vazia): mantém o índice
const listaComVagas = (item, max) => (v, av, onde) => {
  if (!Array.isArray(v)) return [FORA, 'não é lista'];
  const o = v.slice(0, max).map((x, i) => { if (x === null || x === undefined) return x ?? null; const r = item(x, av, `${onde}[${i}]`); if (r[0] === FORA) { av.push(`${onde}[${i}]: ${r[1]}`); return null; } if (r[1]) av.push(`${onde}[${i}]: ${r[1]}`); return r[0]; });
  if (v.length > max) av.push(`${onde}: cortado em ${max} itens`);
  return [o];
};

function schema(c, terreno) {
  const moedas = num(0, LIMITES.moedas), contador = num(0, LIMITES.contador), tempo = num(0, LIMITES.tempo), nivel = num(0, 1000, true);
  const maxC = maxCanteiros(terreno);
  return {
    v: num(1, 1000, true),
    saldo: moedas, totalSafra: moedas, totalVida: moedas, baseHeranca: moedas, sementes: moedas, sementesLivres: moedas,
    toques: contador, colheitas: contador, joaninhas: contador, encFeitas: contador, receitas: contador, viagens: contador, chuvas: contador,
    peixes: contador, lotesColhidos: contador, vendasAuto: contador, medalhas: contador, herancas: contador, sequencia: contador,
    renascimentos: num(0, LIMITES.contagem, true), terreno: num(0, TERRENO_MAX, true), qtdCanteiros: num(0, maxC, true),
    nivelPaiol: nivel, vagasCruza: nivel, pescador: nivel,
    salvoEm: tempo, inicio: tempo, encProx: tempo, chuvaProx: tempo, fogao: tempo,
    som: bool, dicaVista: bool, vibra: bool, ambiente: bool, libMigrado: bool, equil2: bool, atravessador: bool, introVista: bool, dividaPaga: bool, refazAlm: bool,
    ultSemente: id(c.sementes), especiePomar: id(c.frutas), tipo: idOuNulo(c.tipos), desafio: idOuNulo(c.desafios),
    heroi: v => v === null || v === 'fazendeira' || v === 'fazendeiro' ? [v] : [null, `herói desconhecido ${resumo(v)}`],
    nomeHeroi: texto(LIMITES.nome), presenteDia: v => typeof v === 'string' && DIA.test(v) ? [v] : [FORA, 'data inválida'],
    arvore: listaIds(c.saberes),
    melhorias: listaIds(), fitas: listaIds(), mutantes: listaIds(), albumP: listaIds(), albumS: listaIds(), albumF: listaIds(), albumR: listaIds(),
    tiposJoaninha: listaIds(), liberados: listaIds(), cartas: listaIds(), desafiosFeitos: listaIds(), frutasMut: listaIds(),
    possui: mapa(num(0, LIMITES.contagem, true), c.produtores), gratis: mapa(num(0, LIMITES.contagem, true), c.produtores),
    plantaXp: mapa(moedas), paiol: mapa(moedas), sacola: mapa(moedas), despensa: mapa(moedas), cruzaFalhas: mapa(contador), ciclo: mapa(num(-LIMITES.contador, LIMITES.contador)),
    func: mapa(nivel), funcRoca: mapa(nivel), evol: mapa(num(0, MAX_EVOL, true)),
    maquinas: mapa(bool), espPausa: mapa(bool), girada: mapa(bool), vira: mapa(bool), construido: nulo(mapa(bool)),
    zonas: mapa(par, c.zonas), itemPos: mapa(mapa(par, undefined, 100)),
    decos: listaDe(registro({ t: id(c.decos), x: coord, y: coord }, ['t', 'x', 'y']), LIMITES.itens),
    rocaPos: listaComVagas(par, maxC),
    canteiros: listaComVagas(registro({ s: id(), em: tempo, rega: tempo }, ['s']), maxC),
    cruzas: listaComVagas(registro({ m: id(), em: tempo, fim: tempo }, ['m']), 100),
    caminhao: nulo(registro({ v: num(0, 100, true), saiu: tempo, volta: tempo, valor: moedas }, ['v', 'volta', 'valor'])),
    enc: nulo(registro({ tipo: id(c.enc), alvo: moedas, base: num(-LIMITES.moedas, LIMITES.moedas), fim: tempo, premio: moedas }, ['tipo', 'alvo', 'base'])),
    buffs: listaDe(registro({ id: id(), nome: texto(LIMITES.texto), fim: tempo, mult: num(0, 1e6), toque: num(0, 1e6) }, ['id', 'nome', 'fim']), 50),
  };
}

// devolve { save, avisos }: save é um objeto novo, pronto para o Object.assign do carregar()
export function validaSave(bruto, conhecidos = {}) {
  if (!objeto(bruto)) return { save: {}, avisos: ['o save não é um objeto: começa do zero'] };
  const avisos = [], save = {};
  const t = typeof bruto.terreno === 'number' && bruto.terreno >= 0 ? Math.min(TERRENO_MAX, Math.floor(bruto.terreno) || 0) : 0;
  const S = schema(conhecidos, t);
  for (const [k, v] of Object.entries(bruto)) {
    if (!S[k]) { avisos.push(`${resumo(k)}: campo desconhecido`); continue; }
    const r = S[k](v, avisos, k);
    if (r[0] === FORA) { avisos.push(`${k}: ${r[1]}`); continue; }
    if (r[1]) avisos.push(`${k}: ${r[1]}`);
    save[k] = r[0];
  }
  return { save, avisos };
}
