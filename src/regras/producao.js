// Produção (PLANO 0.8): multiplicadores, moedas por segundo, valor do toque, preços dos bichos e canteiros,
// nível da fazenda e o lote de cada construção. Puro: recebe o estado S, não mexe na tela.
import { ECON as E } from './economia.js';
import { EVOL, ZONA_CONSTR } from '../dados/construcoes.js';
import { TIPOS } from '../dados/tipos.js';
import { NIVEL_FAZENDA_BASE, NIVEL_FAZENDA_CRESC } from '../dados/equilibrio.js';
import { tem, temM, fxArv, descontoProd } from './saberes.js';
import { multEvol, capDe } from './evolucao.js';
import { zonaDoBicho, multFunc, nivelFunc, tempoCiclo } from './funcionarios.js';
import { desafio, multDesafios } from './virada.js';
import { multMedalhas } from './heranca.js';
import { zonaAtiva, multDecos } from './obras.js';

// ---------- multiplicadores ----------
export const bonusSemente = S => tem(S, 'ninho') ? 0.015 : E.BONUS_SEMENTE;
export const bonusFita = S => tem(S, 'c1') ? 0.03 : E.BONUS_FITA;
export const pctSinergia = S => tem(S, 'c2') ? 0.08 : 0.05;
export function multArvore(S) {
  let m = fxArv(S, 'prod');
  if (tem(S, 'raiz')) m *= 1.10; if (tem(S, 'tronco')) m *= 1.25; if (tem(S, 'forquilha')) m *= 1.5;
  if (tem(S, 'copa')) m *= 2; if (tem(S, 'flor')) m *= 3; if (tem(S, 'c5')) m *= 2; if (tem(S, 'k6')) m *= 2;
  if (tem(S, 'c4')) m *= 1 + 0.01 * E.PRODUTORES.filter(p => S.possui[p.id] >= 100).length;
  return m;
}
export const multTipo = (S, id) => (S.tipo && TIPOS[S.tipo] && TIPOS[S.tipo].ids.includes(id)) ? 3 : 1;
export function multProdutor(S, id) {
  let m = multTipo(S, id) * multEvol(S, id) * fxArv(S, 'p:' + id); { const zf = zonaDoBicho(id); if (zf) m *= multFunc(S, zf); }
  E.MARCOS.forEach((q, i) => { if (temM(S, `${id}:${i}`)) m *= (tem(S, 'c3') && q >= 50) ? 3 : 2; });
  for (const s of E.SINERGIAS) if (s.para === id && temM(S, s.id)) m *= 1 + pctSinergia(S) * S.possui[s.de];
  return m;
}
export const multFixo = S => multArvore(S) * (1 + S.sementes * bonusSemente(S)) * (1 + S.fitas.length * bonusFita(S)) * multDesafios(S) * multMedalhas(S) * multDecos(S);
export const multBuff = S => S.buffs.reduce((m, b) => m * (b.mult || 1), 1);

// ---------- moedas por segundo e toque ----------
export const prodBase = S => E.PRODUTORES.reduce((a, p) => a + p.prod * S.possui[p.id] * multProdutor(S, p.id), 0);
export const porSegSemBuff = S => prodBase(S) * multFixo(S);
export const porSeg = S => porSegSemBuff(S) * multBuff(S);
export const prodDe = (S, id) => { const p = E.PRODUTORES.find(x => x.id === id); return p.prod * multProdutor(S, id) * multFixo(S) * multBuff(S); };
export function valorToque(S) {
  let base = 1, pct = 0;
  for (const u of E.TOQUE) if (temM(S, u.id)) { if (u.tipo === 'toqueX') base *= u.valor; else pct += u.valor; }
  if (tem(S, 'm1')) base *= 2; if (tem(S, 'm6')) base *= 3;
  if (tem(S, 'm2')) base += 0.5 * S.possui.pintinho;
  if (tem(S, 'm4')) pct += 0.03;
  let v = (base + pct * porSegSemBuff(S)) * fxArv(S, 'toque');
  for (const b of S.buffs) if (b.toque) v *= b.toque;
  return desafio(S, 'bolso') ? 0 : v;
}
// soma as moedas ganhas; devolve true quando a soma da vida passou de 1 milhão agora (a dívida com o banco foi paga)
export function ganhar(S, v) { S.saldo += v; S.totalSafra += v; const antes = S.totalVida; S.totalVida += v; if (antes < 1e6 && S.totalVida >= 1e6 && !S.dividaPaga) { S.dividaPaga = true; return true; } return false; }

// ---------- preços ----------
export const custoProd = (S, p, n) => (!zonaAtiva(S, ZONA_CONSTR[p.id]) || (desafio(S, 'pena') && (p.id === 'pintinho' || p.id === 'galinha')) || S.possui[p.id] + n > capDe(S, p.id)) ? Infinity : Math.ceil(E.custoLote(p, Math.max(0, S.possui[p.id] - S.gratis[p.id]), n) * descontoProd(S) * (desafio(S, 'inflacao') ? 2 : 1));
export const custoArar = S => (desafio(S, 'quintal') && S.qtdCanteiros >= 8) ? Infinity : Math.ceil(E.custoCanteiro(S.qtdCanteiros) * (tem(S, 't3') ? 0.75 : 1) * (desafio(S, 'inflacao') ? 2 : 1));
export const velCresc = S => (tem(S, 't2') ? 1.25 : 1) * (tem(S, 't6') ? 1.25 : 1) * (S.tipo === 'roca' ? 1.25 : 1);
export const multColheita = S => (tem(S, 't4') ? 1.5 : 1) * (tem(S, 't6') ? 2 : 1) * (S.tipo === 'roca' ? 3 : 1);

// ---------- nível da fazenda pela produção acumulada na vida (barra de experiência) ----------
// (não confundir com ECON.totalDoNivel, que é das sementes de ouro)
export const nivelDe = tot => Math.max(1, Math.floor(Math.log(tot / NIVEL_FAZENDA_BASE + 1) / Math.log(NIVEL_FAZENDA_CRESC)) + 1);
export const totalDoNivelFazenda = n => (Math.pow(NIVEL_FAZENDA_CRESC, n - 1) - 1) * NIVEL_FAZENDA_BASE;
export const nivel = S => nivelDe(S.totalVida);

// ---------- lote de cada construção ----------
export function taxaZona(S, z) { return EVOL[z].bichos.reduce((a, id) => { const p = E.PRODUTORES.find(x => x.id === id); return a + p.prod * S.possui[id] * multProdutor(S, id); }, 0) * multFixo(S) * multBuff(S); }
export const temProducao = (S, z) => zonaAtiva(S, z) && EVOL[z].bichos.some(id => S.possui[id] > 0);
export const prontoZona = (S, z) => temProducao(S, z) && ((S.ciclo && S.ciclo[z]) || 0) >= tempoCiclo(S, z);
// funcionário nível 5: 10% de chance de lote dobrado (rnd: sorteio de 0 a 1)
export const loteDobrado = (S, z, rnd) => nivelFunc(S, z) >= 5 && rnd < 0.1 ? 2 : 1;
