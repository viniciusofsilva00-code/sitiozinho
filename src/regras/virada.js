// Virada de safra e desafios (PLANO 0.8): quantas sementes de ouro a safra rende, o que fica para a safra nova
// e as regras dos desafios. Puro: recebe o estado S.
import { ECON as E } from './economia.js';
import { BONUS_DESAFIO } from '../dados/equilibrio.js';
import { DESAFIOS } from '../dados/desafios.js';
import { tem, fxArv } from './saberes.js';
import { multMedalhas } from './heranca.js';
import { semente } from './roca.js';

// ---------- sementes de ouro ----------
export const ganhoRenascer = S => Math.max(0, Math.floor((E.nivelPrestigio(S.totalVida - (S.baseHeranca || 0)) * multMedalhas(S) - S.sementes) * (tem(S, 'flor') ? 1.1 : 1) * fxArv(S, 'sem')));
// total de moedas na vida em que sai a n-ésima semente de ouro (a mesma conta do menu e do botão lateral)
export const totalDaSemente = (S, n) => E.totalDoNivel(n / multMedalhas(S)) + (S.baseHeranca || 0);
export const proximaSementeEm = S => totalDaSemente(S, S.sementes + ganhoRenascer(S) + 1);
// quanto falta para a próxima semente de ouro (indicador da virada de safra)
export function progressoVirada(S) { const g = ganhoRenascer(S);
  const a = totalDaSemente(S, S.sementes + g), b = proximaSementeEm(S); return { g, pct: Math.max(0, Math.min(1, (S.totalVida - a) / (b - a))) }; }
export function virar(S, g) { S.sementes += g; S.sementesLivres += g; S.renascimentos++; }
// safra nova: parte de `novo` (estado zerado) e leva o que fica entre safras; os saberes dão canteiros e bichos de começo
export function novaSafra(S, novo) {
  const manter = { totalVida: S.totalVida, toques: S.toques, colheitas: S.colheitas, joaninhas: S.joaninhas, fitas: S.fitas, arvore: S.arvore, sementes: S.sementes, sementesLivres: S.sementesLivres, renascimentos: S.renascimentos, som: S.som, inicio: S.inicio, dicaVista: true, ultSemente: S.ultSemente, albumP: S.albumP, albumS: S.albumS, tiposJoaninha: S.tiposJoaninha, encFeitas: S.encFeitas, tipo: S.tipo, liberados: S.liberados,  cartas: S.cartas, presenteDia: S.presenteDia, sequencia: S.sequencia, vibra: S.vibra, ambiente: S.ambiente, sacola: Object.fromEntries(Object.entries(S.sacola || {}).filter(([id]) => semente(id) && semente(id).mutante)), albumR: S.albumR, receitas: S.receitas, caminhao: S.caminhao, viagens: S.viagens, chuvaProx: S.chuvaProx, chuvas: S.chuvas, desafiosFeitos: S.desafiosFeitos, heroi: S.heroi, nomeHeroi: S.nomeHeroi, mutantes: S.mutantes, frutasMut: S.frutasMut, albumF: S.albumF, albumP: S.albumP, peixes: S.peixes, plantaXp: S.plantaXp, medalhas: S.medalhas, herancas: S.herancas, baseHeranca: S.baseHeranca };
  const N = Object.assign(novo, manter);
  N.rocaPos = []; if (tem(N, 't1')) N.qtdCanteiros += 2; if (tem(N, 't5')) N.qtdCanteiros += 6;
  if (tem(N, 'h1')) { N.possui.galinha = 5; N.gratis.galinha = 5; }
  if (tem(N, 'h5')) { N.possui.pomar = 3; N.gratis.pomar = 3; }
  if (tem(N, 'h4')) { N.possui.pintinho = 10; N.gratis.pintinho = 10; N.possui.porco = 5; N.gratis.porco = 5; }
  return N;
}

// ---------- desafios ----------
export const desafio = (S, id) => S.desafio === id;
export const multDesafios = S => 1 + (S.desafiosFeitos || []).length * BONUS_DESAFIO;
// meta do desafio da safra batida: entra na lista dos vencidos e a regra acaba. Devolve o desafio vencido (ou null)
export function venceDesafio(S) { const d = S.desafio && DESAFIOS.find(x => x.id === S.desafio);
  if (!d || S.totalSafra < d.meta) return null; S.desafiosFeitos.push(d.id); S.desafio = null; return d; }
