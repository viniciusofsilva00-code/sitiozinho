// Almanaque do Sítio (regras): aplica o equilíbrio aos saberes de dados/arvore.js e monta o índice por id.
// Serve ao jogo (navegador) e à simulação (node: sim/balanceamento/longo.mjs).
import { GALHOS as BRUTOS, RAMOS, CAMINHOS } from '../dados/arvore.js';
import { SABER_FRACAO, SABER_MULT_MAX } from '../dados/equilibrio.js';

// cópia: os dados brutos ficam intactos para quem importar dados/arvore.js
const G = BRUTOS.map(g => g.fx ? { ...g, fx: g.fx.map(f => ({ ...f })) } : { ...g });
// equilíbrio (jan/2027): a primeira virada quebrava o jogo. Sementes de ouro ficaram raras (1 trilhão compra 1 saber) e cada multiplicador vale metade do ganho (x2 vira x1,5; x10 vira x5,5)
const vm = m => String(Math.round(m * 1000) / 1000).replace('.', ',');
for (const g of G) {
  for (const f of g.fx || []) if (f.m > 1) {
    const m2 = Math.min(SABER_MULT_MAX, Math.round((1 + (f.m - 1) * SABER_FRACAO) * 1000) / 1000);
    if (g.ef) g.ef = g.ef.split('x' + vm(f.m)).join('x' + vm(m2)).split('+' + Math.round((f.m - 1) * 100) + '%').join('+' + Math.round((m2 - 1) * 100) + '%');
    f.m = m2;
  }
}
export const GALHOS = G;
export { RAMOS, CAMINHOS };
export const porId = Object.fromEntries(G.map(g => [g.id, g]));
// o objeto que o jogo conhece como ARVORE (window.ARVORE no navegador)
export const ARVORE = { GALHOS: G, RAMOS, CAMINHOS, porId };
