// Roça (PLANO 0.8): sementes, canteiros, crescimento, colheita e cruzamento. Puro: recebe o estado S, não mexe na tela.
import { ECON as E } from './economia.js';
import { FRUTAS, FRUTA_ID, PEIXE_ID } from '../dados/frutas.js';
import { TEMPO_MIN, PLANTA_NIVEL_MAX, PLANTA_XP_DIV, PLANTA_MULT_NIVEL } from '../dados/equilibrio.js';
import { tem, temM, fxArv } from './saberes.js';
import { velCresc, porSegSemBuff, multColheita, nivel } from './producao.js';

// semente, fruta do pomar ou peixe do lago pelo id (tudo que vai para o paiol)
export const semente = id => E.SEMENTES.find(s => s.id === id) || FRUTA_ID[id] || PEIXE_ID[id];

// ---------- crescimento e preço ----------
// adubos: 4 por planta, cada um divide o tempo por 2; nunca abaixo de TEMPO_MIN
export const aduboDe = (S, id) => { let k = 0; while (temM(S, `adubo:${id}:${k + 1}`)) k++; return k; };
export const tempoPlanta = (S, s) => Math.max(TEMPO_MIN, s.tempo / velCresc(S) / Math.pow(2, aduboDe(S, s.id)));
export const custoSemente = (S, s) => Math.ceil(Math.max(s.minimo, porSegSemBuff(S) * s.custoSeg));
// nível de cada planta: sobe colhendo (cada nível rende +10% naquela planta), até 50
export const nivelPlanta = (S, id) => Math.min(PLANTA_NIVEL_MAX, 1 + Math.floor(Math.sqrt(((S.plantaXp || {})[id] || 0) / PLANTA_XP_DIV)));
export const multPlanta = (S, id) => Math.pow(PLANTA_MULT_NIVEL, nivelPlanta(S, id) - 1);
export const recompSemente = (S, s) => Math.max(s.minRecomp, porSegSemBuff(S) * s.recompSeg) * multColheita(S) * fxArv(S, 'colheita') * fxArv(S, 'planta:' + s.id) * multPlanta(S, s.id);
export const sementesDisponiveis = S => E.SEMENTES.filter(x => x.mutante ? (S.mutantes || []).includes(x.id) : nivel(S) >= x.nivel);

// ---------- canteiro ----------
export function estadoCanteiro(S, i, agora) {
  const k = S.canteiros[i];
  if (!k || !k.s) return { vazio: true };
  const s = semente(k.s), dur = tempoPlanta(S, s);
  const passou = (agora - k.em) / 1000 + (k.rega || 0);
  return { s, dur, passou, pronto: passou >= dur, frac: Math.min(1, passou / dur) };
}

// ---------- cruzamento no canteiro ----------
// plantar num canteiro vazio entre (4 lados) duas plantas diferentes pode gerar a mutante daquele par
export const MUTANTES = [...E.SEMENTES.filter(x => x.mutante), ...FRUTAS.filter(x => x.mutante)];
// vizinhos(): índices dos canteiros ao lado (quem sabe onde fica cada canteiro é o mapa)
export function parCruza(S, vizinhos) { if (!tem(S, 'lib_cruza')) return null; const ids = vizinhos().map(j => S.canteiros[j] && S.canteiros[j].s).filter(Boolean);
  for (let k = MUTANTES.length - 1; k >= 0; k--) { const m = MUTANTES[k], [a, b] = m.pais; const ia = ids.indexOf(a); if (ia < 0) continue; const resto = ids.slice(); resto.splice(ia, 1); if (resto.includes(b)) return m; } return null; }
export const chanceCruza = S => 0.03 * fxArv(S, 'cruza'); // rara: o caminho certo é a estufa de cruzamento
// planta sid no canteiro i: usa a semente guardada ou compra na hora (mutante não se compra). Com buff de adubo, nasce pronta.
// rnd: sorteio da mutação (negativo força). Devolve false, ou { mutante, nova } (mutante null quando não houve)
export function plantar(S, i, sid, agora, vizinhos, rnd) {
  const s = semente(sid); if (!s || !estadoCanteiro(S, i, agora).vazio) return false;
  if ((S.sacola[sid] || 0) > 0) S.sacola[sid]--;
  else { const custo = custoSemente(S, s); if (s.mutante || nivel(S) < s.nivel || S.saldo < custo) return false; S.saldo -= custo; }
  S.canteiros[i] = { s: sid, em: S.buffs.some(b => b.id === 'adubo') ? agora - 1e10 : agora, rega: 0 }; S.ultSemente = sid;
  const m = parCruza(S, vizinhos); if (!m || !(rnd < chanceCruza(S))) return { mutante: null, nova: false };
  S.canteiros[i].s = m.id; const nova = !(S.mutantes || []).includes(m.id); if (nova) S.mutantes = [...(S.mutantes || []), m.id];
  return { mutante: m, nova };
}
