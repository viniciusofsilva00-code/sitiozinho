// Salvar e carregar (usam save.js, migra.js e valida.js) e o ganho de fora ao abrir e ao voltar.
import { ECON as E } from '../regras/economia.js';
import { ARVORE as A } from '../regras/arvore.js';
import { validaSave } from './valida.js';
import { migraSave } from './migra.js';
import { salvaSave, leSave } from './save.js';
import { FRUTAS } from '../dados/frutas.js';
import { DESAFIOS } from '../dados/desafios.js';
import { DECO } from '../dados/decos.js';
import { TIPOS } from '../dados/tipos.js';
import * as Of from '../regras/offline.js';
import { LIBERA } from '../regras/liberacao.js';
import { PRODUCAO } from '../dados/construcoes.js';
import { migraFunc } from '../regras/funcionarios.js';
import { TERRENO_MAX } from '../dados/equilibrio.js';
import { $, CHAVE, BACKUP, estadoNovo, S, multMedalhas, porSegSemBuff, temProducao, estadoCanteiro, temCruzador, offline, nivelFunc, fmt, fmtT, garanteCanteiros, ZONAS, avisoLongo, ENC, ajustaEvolSave, garanteDentro, garanteConstr, ganhoForaZonas, poeS } from '../modulos.js';
// ---------- salvar / carregar / offline ----------
function salvar() { if (window.importandoSave) return; S.salvoEm = Date.now(); try { salvaSave(localStorage, CHAVE, JSON.stringify(S), Date.now(), BACKUP); } catch (e) {} }
// ids que o schema do save confere (valida.js); o resto é checado pelo formato
const conhecidosSave = () => ({ produtores: E.PRODUTORES.map(p => p.id), saberes: Object.keys(A.porId), sementes: E.SEMENTES.map(x => x.id), frutas: FRUTAS.map(f => f.id), zonas: Object.keys(ZONAS), decos: Object.keys(DECO), tipos: Object.keys(TIPOS), desafios: DESAFIOS.map(d => d.id), enc: Object.keys(ENC) });
let avisosSave = [];
function carregar(dados) {
  let salvo = dados && dados.v >= 2 ? dados : null, origem = 'principal';
  if (!salvo) { const l = leSave(localStorage, CHAVE, BACKUP); if (l) { salvo = l.dados; origem = l.origem; } }
  if (!salvo) return;
  // migra para a versão atual e confere o schema: o que estiver fora do normal é corrigido e avisado, nunca descartado inteiro
  const val = validaSave(migraSave(salvo), conhecidosSave()); salvo = val.save; avisosSave = val.avisos;
  if (avisosSave.length) { console.warn('Save corrigido:', avisosSave); setTimeout(() => avisoLongo(`O save tinha ${avisosSave.length} valor${avisosSave.length > 1 ? 'es' : ''} fora do normal e foi corrigido.`), 1200); }
  if (origem !== 'principal') setTimeout(() => avisoLongo('O save estava com defeito: abrimos a cópia de segurança mais recente.'), 1500);
  const base = estadoNovo();
  poeS(Object.assign(base, salvo, { possui: Object.assign(base.possui, salvo.possui), gratis: Object.assign(base.gratis, salvo.gratis) }));
  S.terreno = Math.max(0, Math.min(TERRENO_MAX, Math.floor(+S.terreno || 0))); // saves de antes do limite travavam ao abrir
  if (S.heroi && S.heroi !== 'fazendeira' && S.heroi !== 'fazendeiro') S.heroi = null;
  // equilíbrio de jan/2027: recalcula as sementes de ouro pela conta nova, devolve todas e deixa reaprender os saberes sem virar a safra
  if (!salvo.equil2) { if ((S.arvore || []).length || S.sementes > 0) { S.sementes = Math.floor(E.nivelPrestigio(S.totalVida - (S.baseHeranca || 0)) * multMedalhas()); S.sementesLivres = S.sementes; S.arvore = []; S.refazAlm = true; } S.equil2 = true; }
  if (salvo.despensa && !salvo.paiol) S.paiol = Object.assign({}, salvo.despensa); delete S.despensa; S.paiol = S.paiol || {}; S.sacola = S.sacola || {}; S.cruzas = S.cruzas || []; S.cruzaFalhas = S.cruzaFalhas || {};
  S.buffs = S.buffs.filter(b => b.fim > Date.now()); if (!salvo.construido) S.construido = null; garanteConstr(); garanteCanteiros(); garanteDentro();
  if (!salvo.libMigrado) { const lib = new Set(S.arvore); if ((S.mutantes || []).length || temCruzador()) lib.add('lib_cruza'); if ((S.liberados || []).includes('cozinha') || S.receitas > 0) lib.add('lib_cozinha');
    if ((S.liberados || []).includes('chuva')) lib.add('lib_chuva'); if ((S.liberados || []).includes('encomendas')) lib.add('lib_encomendas'); if (lib.size > S.arvore.length) { if (!lib.has('raiz')) lib.add('raiz'); S.arvore = [...lib]; } S.libMigrado = true; }
  if (!salvo.func) { S.func = migraFunc(salvo); if (salvo.totalVida > 0) S.maquinas = { plantadeira: true, colheitadeira: true }; } // save antigo: produção era contínua
  S.ciclo = S.ciclo || {}; S.maquinas = S.maquinas || {}; S.func = S.func || {};
  if (!salvo.liberados) S.liberados = LIBERA.filter(l => l.cond(S)).map(l => l.id);
  if (!salvo.evol) ajustaEvolSave();
  const fora = (Date.now() - (S.salvoEm || Date.now())) / 1000;
  if (fora > 60) voltaDeFora(fora, 300);
}
// ganho fora do jogo: produção por segundo × tempo contado (até o limite) × força
function voltaDeFora(fora, espera = 0) {
  const o = offline(), seg = Math.min(fora, o.horas * 3600), ps = porSegSemBuff(), semFunc = Object.keys(PRODUCAO).filter(z => temProducao(z) && !nivelFunc(z)), psAuto = Of.prodComFuncionario(S), v = psAuto * seg * o.fracao;
  const prontosFora = [...Array(S.qtdCanteiros).keys()].filter(i => estadoCanteiro(i).pronto).length;
  if (!(v > 0 || prontosFora)) return;
  ganhoForaZonas(fora);
  $('txtVolta').innerHTML = `<div class="volta-ganho"><img class="pxi" src="img/moeda.png" alt=""><b>+${fmt(v)}</b></div>`
    + `<p>Você ficou fora <b>${fmtT(fora)}</b>${fora > seg ? ` (contamos ${fmtT(seg)}, o limite)` : ''}.</p>`
    + `<p class="volta-conta">${fmt(psAuto)} por segundo (com funcionário) × ${fmtT(seg)} × ${Math.round(o.fracao * 100)}% da força</p>`
    + (semFunc.length ? `<p class="volta-cant"><img class="pxi" src="img/i_func.png" alt=""> Sem funcionário, ${semFunc.map(z => PRODUCAO[z].produto.toLowerCase()).join(', ')} ficaram esperando: toque para colher.</p>` : '')
    + `<p class="dica">Fora do jogo, só construção com funcionário rende: ${Math.round(o.fracao * 100)}% por até ${o.horas} h. Saberes do Almanaque aumentam a força e o limite.</p>`
    + (prontosFora ? `<p class="volta-cant"><img class="pxi" src="img/i_cesto.png" alt=""> <b>${prontosFora} canteiro${prontosFora > 1 ? 's' : ''}</b> pronto${prontosFora > 1 ? 's' : ''} para colher!</p>` : '');
  setTimeout(() => { if (!$('dlgVolta').open) { document.querySelectorAll('dialog[open]').forEach(d => d.close()); $('dlgVolta').showModal(); } }, espera);
}
setInterval(salvar, 10000);
document.addEventListener('visibilitychange', () => { if (document.hidden) salvar(); });
addEventListener('pagehide', salvar);
export { salvar, avisosSave, carregar, voltaDeFora };
