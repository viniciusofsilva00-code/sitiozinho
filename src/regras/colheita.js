// Colheita (PLANO 0.9): canteiro da roça, lote das construções (o do pomar vira frutas no paiol) e o relógio dos ciclos.
// Puro: recebe o estado S, a hora (agora) e o sorteio (função de 0 a 1); quem avisa, toca som e mostra o efeito é a tela.
import { PRODUCAO } from '../dados/construcoes.js';
import { tem } from './saberes.js';
import { ganhar, taxaZona, temProducao, prontoZona, loteDobrado } from './producao.js';
import { estadoCanteiro, nivelPlanta } from './roca.js';
import { capPaiol, ocupadoPaiol, precoVenda, especieAtual, precoFrutaBase } from './paiol.js';
import { nivelFunc, tempoCiclo } from './funcionarios.js';
import { guardaNoPaiol } from './cozinha.js';
import { addBuff } from './buffs.js';

// colhe o canteiro i (t8: 15% de colheita dobrada). Paiol cheio: espera no canteiro ou, com o atravessador, vende pela metade.
// Devolve null (não está pronto), { cheio: true } ou { s, q, vendeu, subiu (nível novo da planta, ou 0), receita, divida }
export function colher(S, i, agora, sorteio) {
  const st = estadoCanteiro(S, i, agora); if (!st.pronto) return null;
  const s = st.s, q = tem(S, 't8') && sorteio() < 0.15 ? 2 : 1, livre = capPaiol(S) - ocupadoPaiol(S);
  let vendeu = 0;
  if (livre <= 0) { if (!S.atravessador) return { cheio: true }; vendeu = q * precoVenda(S, s.id) * 0.5; }
  const n0 = nivelPlanta(S, s.id); S.plantaXp = Object.assign({}, S.plantaXp, { [s.id]: ((S.plantaXp || {})[s.id] || 0) + 1 }); const subiu = nivelPlanta(S, s.id) > n0 ? nivelPlanta(S, s.id) : 0;
  S.colheitas++; S.canteiros[i] = null; if (!S.albumS.includes(s.id)) S.albumS.push(s.id);
  let divida = false, receita = null;
  if (vendeu) divida = ganhar(S, vendeu); else receita = guardaNoPaiol(S, s.id, Math.min(q, livre));
  if (s.efeito === 'pamonha') addBuff(S, { id: 'pamonha', nome: `Pamonha: toque x${tem(S, 'm5') ? 6 : 3}`, toque: tem(S, 'm5') ? 6 : 3, fim: agora + 60000 });
  if (s.efeito === 'sol') addBuff(S, { id: 'sol-g', nome: 'Girassol: produção x2', mult: 2, fim: agora + 600000 });
  return { s, q, vendeu, subiu, receita, divida };
}
// o lote do pomar vira frutas da espécie escolhida; o que não cabe no paiol vai para a feira pela metade (80% com po_cesto).
// Colheita manual com o paiol cheio (sem atravessador) espera. Devolve null ou { q, f, v, vendido, receita, divida }
export function entregaFrutas(S, v, vendeSobra) {
  const f = especieAtual(S), q = Math.max(1, Math.round(v / precoFrutaBase(S))), livre = Math.max(0, capPaiol(S) - ocupadoPaiol(S));
  if (!livre && !vendeSobra && !S.atravessador) return null; const g = Math.min(q, livre), sobra = q - g, pv = precoVenda(S, f.id);
  const receita = g ? guardaNoPaiol(S, f.id, g) : null; const vendido = sobra * pv * (tem(S, 'po_cesto') ? 0.8 : 0.5); const divida = vendido ? ganhar(S, vendido) : false;
  if (!(S.albumF || []).includes(f.id)) S.albumF = [...(S.albumF || []), f.id];
  return { q: g, f, v: g * pv + vendido, vendido, receita, divida };
}
// avança o relógio de todas as construções; quem tem funcionário colhe sozinho (nível 5: +10%).
// Devolve { ganho, colheitas: [[z, v]] (o balão na tela), receitas (que ficaram possíveis), divida }
export function passaCiclos(S, dt) {
  S.ciclo = S.ciclo || {}; let ganho = 0, divida = false; const colheitas = [], receitas = [];
  for (const z in PRODUCAO) { if (!temProducao(S, z)) continue; const T = tempoCiclo(S, z); let p = (S.ciclo[z] || 0) + dt;
    if (nivelFunc(S, z) >= 1) { if (p >= T) { const n = Math.floor(p / T); let v = taxaZona(S, z) * T * n; if (nivelFunc(S, z) >= 5) v *= 1.1;
      if (z === 'pomar') { const r = entregaFrutas(S, v, true); if (r.receita) receitas.push(r.receita); if (r.divida) divida = true; } else ganho += v; p -= n * T; colheitas.push([z, v]); } } else p = Math.min(p, T);
    S.ciclo[z] = p; }
  if (ganho && ganhar(S, ganho)) divida = true;
  return { ganho, colheitas, receitas, divida };
}
// colhe o lote pronto da construção z (funcionário nível 5: 10% de lote dobrado).
// Devolve null (não está pronto), { cheio: true } (pomar com o paiol cheio) ou { v, frutas (pomar: o que entregaFrutas devolveu), receita, divida }
export function colherZona(S, z, sorteio) {
  if (!prontoZona(S, z)) return null; const v = taxaZona(S, z) * tempoCiclo(S, z) * loteDobrado(S, z, sorteio());
  if (z === 'pomar') { const r = entregaFrutas(S, v, false); if (!r) return { cheio: true };
    S.ciclo[z] = 0; S.lotesColhidos = (S.lotesColhidos || 0) + 1; return { v: r.v, frutas: r, receita: r.receita, divida: r.divida }; }
  S.ciclo[z] = 0; const divida = ganhar(S, v); S.lotesColhidos = (S.lotesColhidos || 0) + 1;
  return { v, divida };
}
