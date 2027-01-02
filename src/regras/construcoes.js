// Evoluir uma construção (PLANO 0.9): paga e sobe um nível; quando ela fica maior e não cabe no lugar, desfaz sem cobrar.
// Puro: recebe o estado S; quem mede o espaço no mapa (cabe) e faz a festa é a tela.
import { EVOL } from '../dados/construcoes.js';
import { FRUTA_ID } from '../dados/frutas.js';
import { custoEvol, nivelEvol, faixaEvol } from './evolucao.js';
import { especiesPomar } from './paiol.js';

// temZona: a construção fica no mapa; cabe(): ainda cabe no lugar com o tamanho novo (só é perguntado quando a faixa muda).
// Devolve null (sem saldo ou no máximo), { semEspaco: true, fruta } ou { n, fruta } (fruta: espécie nova do pomar, ou null)
export function evoluir(S, z, temZona, cabe) {
  const cst = custoEvol(S, z); if (!isFinite(cst) || S.saldo < cst) return null;
  const n0 = nivelEvol(S, z), esp0 = z === 'pomar' ? especiesPomar(S).length : 0; S.evol = Object.assign({}, S.evol, { [z]: n0 + 1 });
  const fruta = z === 'pomar' && especiesPomar(S).length > esp0 ? FRUTA_ID[especiesPomar(S).filter(id => !FRUTA_ID[id].mutante).pop()] : null;
  if (temZona && !EVOL[z].veiculo && faixaEvol(n0 + 1) > faixaEvol(n0) && !cabe()) { S.evol[z] = n0; return { semEspaco: true, fruta }; }
  S.saldo -= cst; return { n: n0 + 1, fruta };
}
