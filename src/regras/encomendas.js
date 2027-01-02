// Encomendas da cidade (PLANO 0.9; como no Egg, Inc.): meta com prazo e prêmio.
// Puro: recebe o estado S, a hora (agora) e o sorteio (função de 0 a 1); o texto de cada encomenda fica na tela.
import { ECON as E } from './economia.js';
import { tem } from './saberes.js';
import { porSegSemBuff, valorToque, ganhar } from './producao.js';
import { liberado } from './liberacao.js';
import { addBuff } from './buffs.js';

// cada tipo: quanto já fez (val) e a meta sorteada (alvo)
export const ENC = {
  toque: { val: S => S.toques, alvo: (S, sorteio) => 40 + Math.round(sorteio() * 6) * 10 },
  colher: { val: S => S.colheitas, alvo: S => Math.max(4, S.qtdCanteiros * 2) },
  comprar: { val: S => E.PRODUTORES.reduce((t, p) => t + S.possui[p.id], 0), alvo: (S, sorteio) => 5 + Math.round(sorteio() * 10) },
  joaninha: { val: S => S.joaninhas, alvo: () => 1 },
  ganhar: { val: S => S.totalSafra, alvo: S => Math.max(500, porSegSemBuff(S) * 300) },
};
export const feitoEncomenda = S => ENC[S.enc.tipo].val(S) - S.enc.base;
// encomenda nova (tipo e alvo opcionais: sem eles, sorteia): prazo de 8 min e prêmio de 4 min de produção (c6 ×3)
export function novaEncomenda(S, agora, sorteio, tipo, alvo) {
  const tipos = Object.keys(ENC); tipo = tipo || tipos[Math.floor(sorteio() * tipos.length)];
  const d = ENC[tipo]; S.enc = { tipo, alvo: alvo || d.alvo(S, sorteio), base: d.val(S), fim: agora + 8 * 60000, premio: Math.max(60, porSegSemBuff(S) * 240, valorToque(S) * 40) * (tem(S, 'c6') ? 3 : 1) };
  return S.enc;
}
// a cada volta da lógica: chega encomenda nova, entrega a pronta (a cada 5, freguesia fiel: produção x2 por 5 min) ou vence a atrasada.
// Devolve null (nada mudou), { nova }, { entregue: prêmio, freguesia, divida } ou { venceu: true }
export function checaEncomenda(S, agora, sorteio) {
  if (!S.enc) return agora >= (S.encProx || 0) && liberado(S, 'encomendas') ? { nova: novaEncomenda(S, agora, sorteio) } : null;
  const e = S.enc;
  if (feitoEncomenda(S) >= e.alvo) {
    const divida = ganhar(S, e.premio); S.encFeitas = (S.encFeitas || 0) + 1; S.enc = null; S.encProx = agora + 20000;
    const freguesia = S.encFeitas % 5 === 0; if (freguesia) addBuff(S, { id: 'freguesia', nome: 'Freguesia fiel: produção x2', mult: 2, fim: agora + 300000 });
    return { entregue: e.premio, freguesia, divida };
  }
  if (agora > e.fim) { S.enc = null; S.encProx = agora + 60000; return { venceu: true }; }
  return null;
}
