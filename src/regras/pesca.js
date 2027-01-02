// Pesca no lago (PLANO 0.8): janela para fisgar e sorteio do peixe (mais raro, mais valioso). Puro: recebe o estado S.
import { PEIXES } from '../dados/frutas.js';
import { tem } from './saberes.js';

// segundos para puxar depois que o peixe morde; as varas do Almanaque alargam
export const janelaPesca = S => 0.7 + (tem(S, 'pe_vara1') ? 0.25 : 0) + (tem(S, 'pe_vara2') ? 0.25 : 0) + (tem(S, 'pe_vara3') ? 0.3 : 0);
// r: força da isca (cada peixe mais raro pesa r vezes mais); rnd: sorteio de 0 a 1
export function sorteiaPeixe(S, r, rnd) { const k = r * (tem(S, 'pe_sorte') ? 1.3 : 1), w = PEIXES.map((x, i) => x.peso * Math.pow(k, i)), tot = w.reduce((a, b) => a + b, 0); let acc = 0;
  for (let i = 0; i < PEIXES.length; i++) { acc += w[i]; if (rnd * tot < acc) return PEIXES[i].id; } return PEIXES[PEIXES.length - 1].id; }
