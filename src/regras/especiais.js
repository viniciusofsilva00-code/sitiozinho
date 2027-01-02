// Funcionários especiais (PLANO 0.9): a vez de cada automático e o que vendedor, comprador e administrador fazem sozinhos.
// Puro: recebe o estado S (e a hora). Lavrador, colhedor, pescador, melhorista e mestre de obras usam as ações da tela, que têm efeito.
import { ECON as E } from './economia.js';
import { ritmo, espAtivo, teto } from './funcionarios.js';
import { porSegSemBuff, custoProd, ganhar } from './producao.js';
import { capPaiol, ocupadoPaiol, precoVenda } from './paiol.js';

// relogio: quando cada um pode trabalhar de novo (fica na tela, fora do save). Na vez, marca a próxima e devolve true
export function vez(S, relogio, id, seg, agora) { if ((relogio[id] || 0) > agora) return false; relogio[id] = agora + seg * 1000 * ritmo(S); return true; }
// vendedor: paiol acima de 70% vende do que tem mais até ficar na metade (80% do preço; 100% com o gerente). Devolve { v, divida }
export function vendedor(S) {
  const cap = capPaiol(S); let oc = ocupadoPaiol(S), v = 0, divida = false; if (oc <= cap * 0.7) return { v, divida }; const f = espAtivo(S, 'gerente') ? 1 : 0.8;
  for (const id of Object.keys(S.paiol).sort((a, b) => (S.paiol[b] || 0) - (S.paiol[a] || 0))) { if (oc <= cap * 0.5) break; const q = Math.min(S.paiol[id], Math.ceil(oc - cap * 0.5)); v += precoVenda(S, id) * q * f; S.paiol[id] -= q; if (!S.paiol[id]) delete S.paiol[id]; oc -= q; }
  if (v) { divida = ganhar(S, v); S.vendasAuto = (S.vendasAuto || 0) + 1; }
  return { v, divida };
}
// comprador: compra o bicho que mais rende por moeda, gastando no máximo 5% do saldo (metade com o gerente). Devolve o produtor ou null
export function comprador(S) {
  let melhor = null, mp = Infinity;
  for (const p of E.PRODUTORES) { const c1 = custoProd(S, p, 1); if (!isFinite(c1) || c1 > S.saldo * teto(S, 0.05)) continue; const a = porSegSemBuff(S); S.possui[p.id]++; const d = porSegSemBuff(S) - a; S.possui[p.id]--; if (d > 0 && c1 / d < mp) { mp = c1 / d; melhor = p; } }
  if (melhor) { S.saldo -= custoProd(S, melhor, 1); S.possui[melhor.id]++; }
  return melhor;
}
// administrador: compra a melhoria m (a mais barata da loja) se custar até 10% do saldo (metade com o gerente)
export function administrador(S, m) { if (!m || m.custo > S.saldo * teto(S, 0.1)) return false; S.saldo -= m.custo; S.melhorias.push(m.id); return true; }
