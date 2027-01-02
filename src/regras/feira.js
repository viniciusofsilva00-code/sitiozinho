// Caminhão da feira (PLANO 0.9): sai vazio e volta com a venda; conta o tempo real, mesmo com o jogo fechado.
// Puro: recebe o estado S, a hora (agora) e o sorteio (função de 0 a 1).
import { VIAGENS } from '../dados/feira.js';
import { tem } from './saberes.js';
import { porSegSemBuff, ganhar } from './producao.js';
import { nivelEvol } from './evolucao.js';

export const multFeira = S => (tem(S, 'f1') ? 1.5 : 1) * (tem(S, 'f6') ? 3 : 1) * 2 ** nivelEvol(S, 'feira');
export const tempoFeira = (S, v) => v.min * 60000 * (tem(S, 'f2') ? 0.75 : 1);
export const valorViagem = (S, i) => (porSegSemBuff(S) * VIAGENS[i].min * 60 * VIAGENS[i].fr + 50) * multFeira(S);
// manda o caminhão na viagem i; devolve a viagem
export function mandaFeira(S, i, agora) { const v = VIAGENS[i]; S.caminhao = { v: i, saiu: agora, volta: agora + tempoFeira(S, v), valor: valorViagem(S, i) }; return v; }
// o caminhão voltou? soma a venda (às vezes com cesta extra: valor em dobro) e conta a viagem. Devolve null ou { valor, cesta, divida }
export function recebeFeira(S, agora, sorteio) {
  const k = S.caminhao; if (!k || agora < k.volta) return null;
  const cesta = sorteio() < (tem(S, 'f5') ? 0.5 : 0.25), valor = k.valor * (cesta ? 2 : 1), divida = ganhar(S, valor); S.caminhao = null; S.viagens = (S.viagens || 0) + 1;
  return { valor, cesta, divida };
}
