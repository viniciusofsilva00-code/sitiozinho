// Ganho fora do jogo (PLANO 0.8): só construção com funcionário rende, com a força e o limite de horas do offline;
// as outras ficam com um lote pronto esperando. Puro: recebe o estado S.
import { ECON as E } from './economia.js';
import { PRODUCAO } from '../dados/construcoes.js';
import { tem } from './saberes.js';
import { taxaZona, temProducao, multBuff } from './producao.js';
import { nivelFunc, tempoCiclo } from './funcionarios.js';

// força (fração da produção) e limite de horas; os saberes o1–o6 aumentam os dois
export const offline = S => ({ fracao: tem(S, 'o6') ? 1 : tem(S, 'o5') ? 0.9 : tem(S, 'o3') ? 0.75 : tem(S, 'o1') ? 0.6 : E.OFFLINE.fracao, horas: tem(S, 'o4') ? 24 : tem(S, 'o2') ? 12 : E.OFFLINE.maxHoras });
// moedas por segundo das construções com funcionário (sem buffs: eles não valem fora do jogo)
export const prodComFuncionario = S => Object.keys(PRODUCAO).filter(z => temProducao(S, z) && nivelFunc(S, z)).reduce((a, z) => a + taxaZona(S, z) / multBuff(S), 0);
// seg segundos fora: devolve quanto rendeu (quem soma as moedas é o jogo) e deixa pronto o lote das construções sem funcionário
export function ganhoFora(S, seg) { const o = offline(S), s2 = Math.min(seg, o.horas * 3600); let v = 0; S.ciclo = S.ciclo || {};
  for (const z in PRODUCAO) { if (!temProducao(S, z)) continue; if (nivelFunc(S, z) >= 1) v += taxaZona(S, z) / multBuff(S) * s2 * o.fracao; else S.ciclo[z] = tempoCiclo(S, z); }
  return v; }
