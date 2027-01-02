// Economia do Sitiozinho (regras): as contas de custo e de renascimento sobre os dados de dados/economia.js.
// Serve ao jogo (navegador) e à simulação (node: sim/simular.mjs).
import { CRESC, PRODUTORES, MARCOS, MULT_CUSTO_MARCO, NOMES_MARCO, SINERGIAS, TOQUE, CANTEIRO, SEMENTES, REGA_SEG, JOANINHA, EFEITOS_JOANINHA, PRESTIGIO_DIV, PRESTIGIO_ESC, PRESTIGIO_EXP, BONUS_SEMENTE, BONUS_FITA, OFFLINE } from '../dados/economia.js';
import { CANTEIRO_VIRADA } from '../dados/equilibrio.js';

export function custoUnit(p, possui) { return Math.ceil(p.custo * Math.pow(CRESC, possui)); }
// soma geométrica em fórmula fechada: c·r^k·(r^n − 1)/(r − 1). Sem arredondar por unidade (quem cobra arredonda o total).
export function custoLote(p, possui, n) { return n <= 0 ? 0 : p.custo * Math.pow(CRESC, possui) * (Math.pow(CRESC, n) - 1) / (CRESC - 1); }
// quantas unidades cabem em `saldo` quando a primeira custa `unit` (inverso da soma geométrica)
export function nMaxLote(unit, saldo) { return unit > 0 && isFinite(unit) ? Math.max(0, Math.floor(Math.log(1 + saldo * (CRESC - 1) / unit) / Math.log(CRESC))) : 0; }
export function custoCanteiro(qtd) { const a = Math.min(qtd, CANTEIRO_VIRADA) - CANTEIRO.inicial, b = Math.max(0, qtd - CANTEIRO_VIRADA); return Math.ceil(CANTEIRO.custo * Math.pow(CANTEIRO.cresc, Math.max(0, a)) * Math.pow(CANTEIRO.cresc2, b)); }
// antes era raiz cúbica: com decilhões dava centenas de milhões de sementes de ouro e comprava a árvore toda
export function nivelPrestigio(total) { const x = Math.log10(Math.max(1, total) / PRESTIGIO_DIV) / PRESTIGIO_ESC; return x > 0 ? Math.floor(Math.pow(x, PRESTIGIO_EXP) + 1e-9) : 0; }
export function totalDoNivel(n) { return PRESTIGIO_DIV * Math.pow(10, PRESTIGIO_ESC * Math.pow(Math.max(0, n), 1 / PRESTIGIO_EXP)); }

// o objeto que o jogo conhece como ECON (window.ECON no navegador): mesmas chaves de antes
export const ECON = { CRESC, PRODUTORES, MARCOS, MULT_CUSTO_MARCO, NOMES_MARCO, SINERGIAS, TOQUE, CANTEIRO, SEMENTES, REGA_SEG, JOANINHA, EFEITOS_JOANINHA, PRESTIGIO_DIV, BONUS_SEMENTE, BONUS_FITA, OFFLINE, custoUnit, custoLote, nMaxLote, custoCanteiro, nivelPrestigio, totalDoNivel };
