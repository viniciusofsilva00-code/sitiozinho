// Fitas (conquistas) (PLANO 0.8): cada uma tem id, nome e a condição sobre o estado S; as em degraus são geradas.
// Puro: recebe o estado S. O ícone e o aviso de fita nova são da tela (jogo.js).
import { ECON as E } from './economia.js';
import { FRUTAS } from '../dados/frutas.js';
import { porSegSemBuff } from './producao.js';
import { nivelEvol } from './evolucao.js';
import { nivelPlanta } from './roca.js';
import { zonaAtiva } from './obras.js';
import { FEIRA_ATIVA } from './liberacao.js';

export const FITAS = [
  ['t1', 'Primeiro toque', S => S.toques >= 1], ['t2', 'Mão na massa', S => S.toques >= 500], ['t3', 'Calejado', S => S.toques >= 5000],
  ['pi', 'Piu-piu', S => S.possui.pintinho >= 1], ['g1', 'Primeira galinha', S => S.possui.galinha >= 1], ['g2', 'Galinheiro', S => S.possui.galinha >= 25],
  ['po', 'Oinc!', S => S.possui.porco >= 1], ['v1', 'Primeira vaca', S => S.possui.vaca >= 1], ['v2', 'Boiada', S => S.possui.vaca >= 50],
  ['p1', 'Pé de fruta', S => S.possui.pomar >= 1], ['cm', 'Docinho', S => S.possui.colmeia >= 1], ['e1', 'Estufa de pé', S => S.possui.estufa >= 1],
  ['mo', 'Vento a favor', S => S.possui.moinho >= 1], ['tr', 'Motor ligado', S => S.possui.trator >= 1], ['co', 'Juntos somos mais', S => S.possui.cooperativa >= 1],
  ['a1', 'Terra arada', S => S.qtdCanteiros >= 10], ['a2', 'Roçado grande', S => S.qtdCanteiros >= 30], ['a3', 'A perder de vista', S => S.qtdCanteiros >= 64],
  ['s1', 'Mil moedas', S => S.totalVida >= 1e3], ['s2', 'Um milhão', S => S.totalVida >= 1e6], ['s3', 'Um bilhão', S => S.totalVida >= 1e9], ['s4', 'Um trilhão', S => S.totalVida >= 1e12],
  ['ps', '100 por segundo', S => porSegSemBuff(S) >= 100], ['ps2', '10 mil por segundo', S => porSegSemBuff(S) >= 1e4], ['ps3', '1 milhão por segundo', S => porSegSemBuff(S) >= 1e6],
  ['c1', 'Primeira colheita', S => S.colheitas >= 1], ['c2', 'Mão de horta', S => S.colheitas >= 100], ['c3', 'Safra cheia', S => S.colheitas >= 1000],
  ['j1', 'Pegou a joaninha', S => S.joaninhas >= 1], ['j2', 'Sortudo', S => S.joaninhas >= 25], ['j3', 'Amigo das joaninhas', S => S.joaninhas >= 150],
  ['r1', 'Primeira virada', S => S.renascimentos >= 1], ['r2', 'Cinco safras', S => S.renascimentos >= 5], ['ar1', 'Leitor do almanaque', S => S.arvore.length >= 5], ['ar2', 'Sabe tudo', S => S.arvore.length >= 20],
  ['rc1', 'Cozinheiro', S => (S.receitas || 0) >= 1], ['rc2', 'Chef da roça', S => (S.receitas || 0) >= 25], ['fe1', 'Pé na estrada', S => (S.viagens || 0) >= 1], ['fe2', 'Feirante', S => (S.viagens || 0) >= 20],
  ['ch1', 'Chuva boa', S => (S.chuvas || 0) >= 1], ['ch2', 'Temporada das águas', S => (S.chuvas || 0) >= 20], ['de1', 'Desafiante', S => (S.desafiosFeitos || []).length >= 1], ['de2', 'Invencível', S => (S.desafiosFeitos || []).length >= 4],
  ['en1', 'Entregador', S => (S.encFeitas || 0) >= 1], ['en2', 'Fornecedor da cidade', S => (S.encFeitas || 0) >= 50], ['he1', 'Avô orgulhoso', S => (S.herancas || 0) >= 1],
].map(([id, nome, cond]) => ({ id, nome, cond }));
// fitas em degraus (geradas): cada bicho, dinheiro, produção, níveis das construções e das plantas, mutantes, roça e saberes
(() => { const add = (id, nome, cond, ic) => FITAS.push({ id, nome, cond, ic });
  const NB = { pintinho: 'pintinhos', galinha: 'galinhas', porco: 'porcos', vaca: 'vacas', pomar: 'pés de fruta', colmeia: 'colmeias', estufa: 'estufas', moinho: 'moinhos', trator: 'tratores', cooperativa: 'cooperativas' };
  for (const id in NB) for (const q of [10, 50, 100, 250, 500, 1000]) add(`q_${id}_${q}`, `${q} ${NB[id]}`, S => S.possui[id] >= q, id);
  const SUFX = ['mil', 'milhão', 'bilhão', 'trilhão', 'quatrilhão', 'quintilhão', 'sextilhão', 'septilhão', 'octilhão', 'nonilhão', 'decilhão', 'undecilhão', 'duodecilhão', 'tredecilhão', 'quatuordecilhão', 'quindecilhão', 'sexdecilhão', 'septendecilhão', 'octodecilhão', 'novendecilhão'];
  for (let e = 15; e <= 60; e += 3) add(`sv_${e}`, `Um ${SUFX[e / 3 - 1]} na vida`, S => S.totalVida >= Math.pow(10, e), 'moeda');
  for (let e = 9; e <= 45; e += 3) add(`pv_${e}`, `Um ${SUFX[e / 3 - 1]} por segundo`, S => porSegSemBuff(S) >= Math.pow(10, e), 'moeda');
  const NZ = { galinheiro: 'Galinheiro', chiqueiro: 'Chiqueiro', curral: 'Curral', pomar: 'Pomar', apiario: 'Apiário', estufas: 'Estufas', moinhos: 'Moinhos', celeiro: 'Celeiro' };
  for (const z in NZ) for (const n of [10, 25, 50]) add(`ev_${z}_${n}`, `${NZ[z]} nível ${n}`, S => nivelEvol(S, z) + 1 >= n, 'i_evoluir');
  for (const sid of ['rabanete', 'milho', 'abobora', 'girassol', 'jabuticaba']) for (const n of [10, 25, 50]) add(`pn_${sid}_${n}`, `${E.SEMENTES.find(x => x.id === sid).nome} nível ${n}`, S => nivelPlanta(S, sid) >= n, sid);
  for (const m of E.SEMENTES.filter(x => x.mutante)) add(`mu_${m.id}`, `Descobriu: ${m.nome}`, S => (S.mutantes || []).includes(m.id), m.id);
  for (const f of FRUTAS.filter(x => x.mutante)) add(`mf_${f.id}`, `Fruta nova: ${f.nome}`, S => (S.frutasMut || []).includes(f.id), f.id);
  add('pesca1', 'Primeiro peixe', S => (S.peixes || 0) >= 1, 'i_pesca'); add('pesca100', 'Pescador de verdade', S => (S.peixes || 0) >= 100, 'i_pesca'); add('pesca1000', 'Rei do lago', S => (S.peixes || 0) >= 1000, 'i_pesca');
  add('px_dourado', 'Pegou um Dourado', S => (S.albumP || []).includes('px_dourado'), 'px_dourado'); add('px_pirarucu', 'Pegou um Pirarucu', S => (S.albumP || []).includes('px_pirarucu'), 'px_pirarucu');
  add('pomar_var', 'Pomar variado', S => FRUTAS.filter(x => !x.mutante).every(f => (S.albumF || []).includes(f.id)), 'fr_abacate');
  add('mu_todas', 'Cientista da roça', S => E.SEMENTES.filter(x => x.mutante).every(m => (S.mutantes || []).includes(m.id)), 'arcoiris');
  for (const q of [100, 200, 400]) add(`ca_${q}`, `${q} canteiros`, S => S.qtdCanteiros >= q, 'terra');
  add('to_5', 'Mão de ferro', S => S.toques >= 5e4, 'i_luva'); add('to_6', 'Mão lendária', S => S.toques >= 5e5, 'i_luva');
  add('cl_4', 'Celeiro cheio', S => S.colheitas >= 1e4, 'milho'); add('cl_5', 'Rei da colheita', S => S.colheitas >= 1e5, 'milho'); add('jo_4', 'Colecionador de joaninhas', S => S.joaninhas >= 500, 'joaninha');
  add('co_tudo', 'Fazenda completa', S => ['galinheiro', 'chiqueiro', 'curral', 'pomar', 'apiario', 'estufas', 'moinhos', 'celeiro'].every(z => zonaAtiva(S, z)), 'casa');
  for (const q of [50, 100, 192]) add(`sa_${q}`, q === 192 ? 'Almanaque completo' : `${q} saberes`, S => S.arvore.length >= q, 'i_arvore');
})();
if (!FEIRA_ATIVA) for (let i = FITAS.length - 1; i >= 0; i--) if (/^fe\d$|^ev_feira_/.test(FITAS[i].id)) FITAS.splice(i, 1);
// fitas que o estado acabou de ganhar: entram em S.fitas e voltam na lista
export function fitasNovas(S) { const novas = []; for (const f of FITAS) if (!S.fitas.includes(f.id) && f.cond(S)) { S.fitas.push(f.id); novas.push(f); } return novas; }
