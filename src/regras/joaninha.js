// Joaninha (PLANO 0.9; o cookie dourado do Sítio): quando aparece, quanto fica e o que dá.
// Puro: recebe o estado S, a hora (agora) e o sorteio (função de 0 a 1); o voo, o som e a chuva de moedas ficam na tela.
import { ECON as E } from './economia.js';
import { tem } from './saberes.js';
import { porSegSemBuff, ganhar } from './producao.js';
import { estadoCanteiro } from './roca.js';
import { addBuff } from './buffs.js';

// quando a próxima aparece (s1, s4 e c5 encurtam a espera)
export function proximaJoaninha(S, agora, sorteio) { let f = 1; if (tem(S, 's1')) f *= 1.2; if (tem(S, 's4')) f *= 1.3; if (tem(S, 'c5')) f *= 1.2; return agora + (E.JOANINHA.minSeg + sorteio() * (E.JOANINHA.maxSeg - E.JOANINHA.minSeg)) * 1000 / f; }
// a joaninha que aparece: dourada ou não (s6), quanto tempo fica (s3) e o voo na tela
export const novaJoaninha = (S, sorteio) => ({ ouro: sorteio() < (tem(S, 's6') ? 0.21 : 0.07), t: 0, dur: E.JOANINHA.fica * (tem(S, 's3') ? 2 : 1), x0: 0.15 + sorteio() * 0.7, y0: 0.25 + sorteio() * 0.4, fx: 0.5 + sorteio(), fy: 0.7 + sorteio() });
// pegou a joaninha: sorteia o efeito pelo peso (forcar escolhe um; ouro: era dourada) e aplica.
// Devolve { e, valor (dourada e farta), n (adubo: canteiros que ficaram prontos), fim (chuva de moedas), divida }
export function pegaJoaninha(S, forcar, ouro, agora, sorteio) {
  S.joaninhas++;
  const tot = E.EFEITOS_JOANINHA.reduce((a, e) => a + e.peso, 0); let r = sorteio() * tot;
  const e = ouro ? { id: 'ouro' } : (E.EFEITOS_JOANINHA.find(x => x.id === forcar) || E.EFEITOS_JOANINHA.find(x => (r -= x.peso) < 0) || E.EFEITOS_JOANINHA[0]);
  if (!S.tiposJoaninha.includes(e.id)) S.tiposJoaninha.push(e.id);
  const dm = tem(S, 's2') ? 1.5 : 1;
  if (e.id === 'ouro') { const valor = Math.min(S.saldo * 0.3, porSegSemBuff(S) * 2700) + 50, divida = ganhar(S, valor); addBuff(S, { id: 'ouro', nome: 'Joaninha dourada: produção x15', mult: 15, fim: agora + 20000 * dm }); return { e, valor, divida }; }
  if (e.id === 'adubo') { let n = 0; S.canteiros.forEach((c, i) => { if (c && !estadoCanteiro(S, i, agora).pronto) { c.em = agora - 1e10; n++; } }); if (!n) addBuff(S, { id: 'adubo', nome: 'Adubo: próximas plantas prontas', fim: agora + 30000 }); return { e, n }; }
  if (e.id === 'farta') { const valor = Math.min(S.saldo * 0.15, porSegSemBuff(S) * 900) + 13; return { e, valor, divida: ganhar(S, valor) }; }
  if (e.id === 'sol') addBuff(S, { id: 'sol-j', nome: 'Sol forte: produção x7', mult: e.mult, fim: agora + e.dur * 1000 * dm });
  else if (e.id === 'mutirao') addBuff(S, { id: 'mutirao', nome: 'Mutirão: toque x30', toque: e.toque, fim: agora + e.dur * 1000 * dm * (tem(S, 'm3') ? 2 : 1) });
  else return { e, fim: agora + e.dur * 1000 * dm };
  return { e };
}
