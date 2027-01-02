// Paiol e estufa de cruzamento (PLANO 0.8). A colheita fica guardada no paiol; daqui vende, vira semente, vai para a cozinha
// ou para a estufa, que gasta 3 de cada planta de um par e nem sempre dá certo. Puro: recebe o estado S, não mexe na tela.
import { EVOL } from '../dados/construcoes.js';
import { FRUTAS, FRUTA_ID, PEIXE_ID } from '../dados/frutas.js';
import { PAIOL_CAP, PAIOL_CAP_CRESC, PAIOL_CUSTO, PAIOL_CUSTO_CRESC, PAIOL_CUSTO_SEG, PAIOL_CUSTO_SEG_CRESC, ATRAVESSADOR_MIN, ATRAVESSADOR_SEG, PAIS_Q, SEM_MUT, CHANCE_TIER, CRUZA_FALHA, CRUZA_CHANCE_MAX, CRUZA_TEMPO_MULT, CRUZA_TEMPO_MIN, CRUZA_TEMPO_MAX, VAGA_CRUZA_MIN, VAGA_CRUZA_SEG, VAGA_CRUZA_CRESC } from '../dados/equilibrio.js';
import { tem, fxArv } from './saberes.js';
import { porSegSemBuff, taxaZona } from './producao.js';
import { nivelEvol } from './evolucao.js';
import { tempoCiclo } from './funcionarios.js';
import { semente, recompSemente, MUTANTES } from './roca.js';

// ---------- paiol ----------
export const semPorColheita = S => tem(S, 'f5') ? 3 : 2;
export const capPaiol = S => Math.round(PAIOL_CAP * Math.pow(PAIOL_CAP_CRESC, S.nivelPaiol || 0) * fxArv(S, 'paiol'));
export const ocupadoPaiol = S => Object.values(S.paiol || {}).reduce((a, q) => a + q, 0);
export const custoAmpliar = S => Math.ceil(Math.max(PAIOL_CUSTO * Math.pow(PAIOL_CUSTO_CRESC, S.nivelPaiol || 0), porSegSemBuff(S) * PAIOL_CUSTO_SEG * Math.pow(PAIOL_CUSTO_SEG_CRESC, S.nivelPaiol || 0)));
export const custoAtravessador = S => Math.ceil(Math.max(ATRAVESSADOR_MIN, porSegSemBuff(S) * ATRAVESSADOR_SEG));
export function ampliarPaiol(S) { const c = custoAmpliar(S); if (S.saldo < c) return false; S.saldo -= c; S.nivelPaiol = (S.nivelPaiol || 0) + 1; return true; }
// tira q do paiol e devolve quanto vale (quem soma as moedas é o jogo, que avisa da dívida paga)
export function vende(S, id, q) { q = Math.min(q, S.paiol[id] || 0); if (q <= 0) return 0; const v = precoVenda(S, id) * q; S.paiol[id] -= q; if (!S.paiol[id]) delete S.paiol[id]; return v; }
export function virarSemente(S, id, q) { q = Math.min(q, S.paiol[id] || 0); if (q <= 0) return false; S.paiol[id] -= q; if (!S.paiol[id]) delete S.paiol[id]; S.sacola[id] = (S.sacola[id] || 0) + q * semPorColheita(S); return true; }
// preço de venda: peixe em segundos de produção (com mínimo), fruta pelo lote do pomar, planta pela recompensa da colheita
export const precoVenda = (S, id) => PEIXE_ID[id] ? Math.max(PEIXE_ID[id].min, porSegSemBuff(S) * PEIXE_ID[id].seg) * fxArv(S, 'peixe') * fxArv(S, 'venda') : FRUTA_ID[id] ? precoFrutaBase(S) * FRUTA_ID[id].mult * fxArv(S, 'venda') * fxArv(S, 'fruta') : recompSemente(S, semente(id)) * fxArv(S, 'venda');

// ---------- pomar ----------
export const especiesPomar = S => FRUTAS.filter(f => f.mutante ? (S.frutasMut || []).includes(f.id) : nivelEvol(S, 'pomar') + 1 >= f.nv - (tem(S, 'po_cedo') ? 3 : 0)).map(f => f.id);
export const especieAtual = S => FRUTA_ID[especiesPomar(S).includes(S.especiePomar) ? S.especiePomar : 'fr_laranja'];
export function escolheEspecie(S, id) { if (!especiesPomar(S).includes(id)) return false; S.especiePomar = id; return true; }
export const frutasPorLote = S => { const nb = EVOL.pomar.bichos.reduce((a, id) => a + (S.possui[id] || 0), 0); return Math.max(2, Math.min(30, Math.ceil(nb / 3))); };
export const precoFrutaBase = S => Math.max(1, taxaZona(S, 'pomar') * tempoCiclo(S, 'pomar') / frutasPorLote(S));

// ---------- estufa de cruzamento ----------
export const temCruzador = S => (S.decos || []).some(d => d.t === 'cruzador');
export const vagasCruza = S => 1 + (S.vagasCruza || 0);
export const custoVagaCruza = S => Math.ceil(Math.max(VAGA_CRUZA_MIN, porSegSemBuff(S) * VAGA_CRUZA_SEG) * Math.pow(VAGA_CRUZA_CRESC, S.vagasCruza || 0));
export const tierMut = m => 1 + Math.max(0, ...m.pais.map(p => { const pm = MUTANTES.find(x => x.id === p); return pm ? tierMut(pm) : 0; }));
// chance sobe a cada falha seguida do mesmo par, até o teto
export const chanceEstufa = (S, m) => Math.min(CRUZA_CHANCE_MAX, (CHANCE_TIER[Math.min(3, tierMut(m))] + CRUZA_FALHA * ((S.cruzaFalhas || {})[m.id] || 0)) * fxArv(S, 'cruza') * (m.fruta ? fxArv(S, 'cruzafruta') : 1));
export const tempoCruza = m => Math.min(CRUZA_TEMPO_MAX, Math.max(CRUZA_TEMPO_MIN, m.tempo * CRUZA_TEMPO_MULT));
// começa o cruzamento do par da mutante mid na vaga: gasta PAIS_Q de cada pai do paiol
export function iniciarCruza(S, mid, vaga, agora) { const m = MUTANTES.find(x => x.id === mid); if (!m || !temCruzador(S)) return false; S.cruzas = S.cruzas || [];
  if (vaga >= vagasCruza(S) || S.cruzas[vaga]) return false; if (m.pais.some(p => (S.paiol[p] || 0) < PAIS_Q)) return false;
  m.pais.forEach(p => { S.paiol[p] -= PAIS_Q; if (!S.paiol[p]) delete S.paiol[p]; }); S.cruzas[vaga] = { m: mid, em: agora, fim: agora + tempoCruza(m) * 1000 }; return true; }
// abre a vaga pronta. rnd: sorteio de 0 a 1 (negativo força o acerto, acima de 1 força a falha).
// Devolve null (nada pronto), { m, deu: false } ou { m, deu: true, nova }; a mutante vai para o paiol (fruta) ou a sacola (semente)
export function colherCruza(S, vaga, agora, rnd) { const k = (S.cruzas || [])[vaga]; if (!k || k.fim > agora) return null; const m = MUTANTES.find(x => x.id === k.m);
  const deu = rnd < chanceEstufa(S, m); S.cruzas[vaga] = null; S.cruzaFalhas = S.cruzaFalhas || {};
  if (!deu) { S.cruzaFalhas[m.id] = (S.cruzaFalhas[m.id] || 0) + 1; return { m, deu: false }; }
  S.cruzaFalhas[m.id] = 0; let nova; if (m.fruta) { S.paiol[m.id] = (S.paiol[m.id] || 0) + SEM_MUT; nova = !(S.frutasMut || []).includes(m.id); if (nova) S.frutasMut = [...(S.frutasMut || []), m.id]; } else { S.sacola[m.id] = (S.sacola[m.id] || 0) + SEM_MUT; nova = !(S.mutantes || []).includes(m.id); if (nova) S.mutantes = [...(S.mutantes || []), m.id]; }
  return { m, deu: true, nova }; }
