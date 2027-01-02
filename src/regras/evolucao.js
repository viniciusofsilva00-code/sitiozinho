// Evolução dos estabelecimentos (PLANO 0.8): 50 níveis por construção (10 bichos de cada por nível; no 50, sem limite),
// em 8 faixas de aparência (uma a cada 7 níveis); cada nível multiplica a produção por 1,6. O caminhão da feira tem só as faixas.
// Puro: recebe o estado S, não mexe na tela.
import { ECON as E } from './economia.js';
import { EVOL } from '../dados/construcoes.js';
import { MAX_EVOL, FAIXAS, MULT_NIVEL, BICHOS_POR_NIVEL, NIVEIS_POR_FAIXA, EVOL_CRESC, EVOL_MULT, EVOL_VEICULO, EVOL_VEICULO_CRESC } from '../dados/equilibrio.js';
import { fxArv } from './saberes.js';

export const faixaEvol = n => Math.min(FAIXAS - 1, Math.floor(n / NIVEIS_POR_FAIXA));
export const capEvol = n => n >= MAX_EVOL ? Infinity : BICHOS_POR_NIVEL * (n + 1); // compra 10 de cada, evolui; mais 10, evolui de novo; no nível 50 não tem limite
export const maxEvolDe = z => EVOL[z].veiculo ? FAIXAS - 1 : MAX_EVOL;
export const nomeEvol = (z, n) => EVOL[z].nomes[EVOL[z].veiculo ? n : faixaEvol(n)];
export const idxArte = (z, n) => { const L = EVOL[z].spr ? EVOL[z].spr.length : 1; return Math.min(L - 1, Math.floor((EVOL[z].veiculo ? n : faixaEvol(n)) * L / FAIXAS)); };
export const nivelEvol = (S, z) => (S.evol && S.evol[z]) || 0;
export const zonaEvolDe = id => Object.keys(EVOL).find(z => EVOL[z].bichos.includes(id));
export const capDe = (S, id) => { const z = zonaEvolDe(id); return z ? capEvol(nivelEvol(S, z)) : Infinity; };
export const multEvol = (S, id) => { const z = zonaEvolDe(id); return z ? MULT_NIVEL ** nivelEvol(S, z) : 1; };
export const icEvol = (z, n) => EVOL[z].spr ? EVOL[z].spr[idxArte(z, n)] : EVOL[z].ic;
export const sprEvol = (S, z) => icEvol(z, nivelEvol(S, z));
export function custoEvol(S, z) {
  const n = nivelEvol(S, z); if (n >= maxEvolDe(z)) return Infinity;
  if (EVOL[z].veiculo) return Math.ceil(EVOL_VEICULO * Math.pow(EVOL_VEICULO_CRESC, n));
  const base = Math.max(...EVOL[z].bichos.map(id => E.PRODUTORES.find(p => p.id === id).custo));
  const q = Math.max(capEvol(n), ...EVOL[z].bichos.map(id => S.possui[id] || 0)); // custa como os próximos bichos, e sobe a cada nível
  return Math.ceil(base * Math.pow(EVOL_CRESC, q) * EVOL_MULT * Math.pow(EVOL_CRESC, n) * fxArv(S, 'evol:' + z)); // curva medida em sim/simular2.mjs com 10 bichos por nível
}
