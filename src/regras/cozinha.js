// Cozinha (PLANO 0.9): colheitas do paiol viram receitas com efeito e o fogão descansa entre uma e outra.
// Puro: recebe o estado S e a hora (agora); quem avisa, toca som e solta a joaninha do licor é a tela.
import { RECEITAS } from '../dados/receitas.js';
import { FOGAO_SEG, SALADA_SEG } from '../dados/equilibrio.js';
import { tem } from './saberes.js';
import { porSegSemBuff, ganhar } from './producao.js';
import { estadoCanteiro } from './roca.js';
import { addBuff } from './buffs.js';

export const fogaoFalta = (S, agora) => Math.max(0, ((S.fogao || 0) - agora) / 1000);
export const qRec = (S, r) => Math.ceil(r.q * (tem(S, 'f3') ? 0.75 : 1));
export const durRec = S => tem(S, 'f4') ? 2 : 1;
export const receitaPronta = (S, agora) => fogaoFalta(S, agora) <= 0 && RECEITAS.some(r => (S.paiol[r.s] || 0) >= qRec(S, r));
// guarda q no paiol e devolve a receita que acabou de ficar possível (a tela avisa), ou null
export function guardaNoPaiol(S, id, q = 1) { const a = S.paiol[id] || 0; S.paiol[id] = a + q; const r = RECEITAS.find(x => x.s === id); return r && a < qRec(S, r) && S.paiol[id] >= qRec(S, r) ? r : null; }
// cozinha a receita id: gasta do paiol, acende o fogão e aplica o efeito.
// Devolve null (não dá) ou { r, n e p (salada: canteiros adiantados e os que ficaram prontos), valor e divida (óleo) }
export function cozinhar(S, id, agora) {
  const r = RECEITAS.find(x => x.id === id); if (!r || (S.paiol[r.s] || 0) < qRec(S, r) || fogaoFalta(S, agora) > 0) return null;
  S.fogao = agora + FOGAO_SEG * 1000;
  S.paiol[r.s] -= qRec(S, r); S.receitas = (S.receitas || 0) + 1; if (!S.albumR.includes(r.id)) S.albumR.push(r.id);
  const out = { r };
  if (r.id === 'salada') { let n = 0, p = 0; S.canteiros.forEach((k, i) => { if (k && k.s && !estadoCanteiro(S, i, agora).pronto) { k.em -= SALADA_SEG * 1000; n++; if (estadoCanteiro(S, i, agora).pronto) p++; } }); out.n = n; out.p = p; }
  if (r.id === 'pamonha2') addBuff(S, { id: 'rec-pamonha', nome: 'Pamonha da vó: produção x3', mult: 3, fim: agora + 300000 * durRec(S) });
  if (r.id === 'doce') addBuff(S, { id: 'rec-doce', nome: 'Doce de abóbora: toque x20', toque: 20, fim: agora + 120000 * durRec(S) });
  if (r.id === 'oleo') { out.valor = porSegSemBuff(S) * 900 + 100; out.divida = ganhar(S, out.valor); }
  return out;
}
