// Efeitos dos saberes do Almanaque e das melhorias compradas (PLANO 0.8). Puro: recebe o estado S.
import { ARVORE as A } from './arvore.js';

export const tem = (S, id) => S.arvore.includes(id);
export const temM = (S, id) => S.melhorias.includes(id);
// efeitos genéricos dos saberes (fx): produto dos multiplicadores comprados com a chave k (cache pela lista de saberes)
let fxCache = { n: -1, m: {} };
export function fxArv(S, k) { const arv = S.arvore || []; if (fxCache.n !== arv.length || fxCache.ref !== arv) { const m = {}; for (const id of arv) { const g = A.porId[id]; if (g && g.fx) for (const f of g.fx) m[f.k] = (m[f.k] || 1) * f.m; } fxCache = { n: arv.length, ref: arv, m }; } return fxCache.m[k] || 1; }
// descontos dos saberes: bichos (h2 e fx 'bicho') e melhorias/funcionários (h3)
export const descontoProd = S => (tem(S, 'h2') ? 0.95 : 1) * fxArv(S, 'bicho');
export const descontoMelh = S => tem(S, 'h3') ? 0.9 : 1;
