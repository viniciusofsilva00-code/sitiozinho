// Atalhos das regras (PLANO 0.8): a regra f(S, ...) de src/regras/ vira f(...) com o S de agora.
// E ganhar(), que soma as moedas e avisa quando a dívida com o banco foi paga.
import * as Sab from '../regras/saberes.js';
import * as Ev from '../regras/evolucao.js';
import * as Vi from '../regras/virada.js';
import * as He from '../regras/heranca.js';
import * as Ro from '../regras/roca.js';
import * as Pr from '../regras/producao.js';
import * as Pa from '../regras/paiol.js';
import * as Of from '../regras/offline.js';
import * as Pe from '../regras/pesca.js';
import * as Li from '../regras/liberacao.js';
import * as Ob from '../regras/obras.js';
import * as Fu from '../regras/funcionarios.js';
import { S, som, vibra, aviso, vizinhos } from '../modulos.js';
// atalho: a regra f(S, ...) vira f(...) lendo o S de agora (o S é trocado ao carregar e ao virar a safra)
const comS = f => (...a) => f(S, ...a);
const tem = comS(Sab.tem), temM = comS(Sab.temM), fxArv = comS(Sab.fxArv);
// virada de safra, desafios e herança: regras em src/regras/virada.js e src/regras/heranca.js
const desafio = comS(Vi.desafio), multDesafios = comS(Vi.multDesafios), ganhoRenascer = comS(Vi.ganhoRenascer), totalDaSemente = comS(Vi.totalDaSemente), proximaSementeEm = comS(Vi.proximaSementeEm), progressoVirada = comS(Vi.progressoVirada);
const ganhoHeranca = comS(He.ganhoHeranca), multMedalhas = comS(He.multMedalhas);
// construções, enfeites e terreno: regras em src/regras/obras.js
const zonaAtiva = comS(Ob.zonaAtiva), multDecos = comS(Ob.multDecos), custoDeco = comS(Ob.custoDeco), custoTerreno = comS(Ob.custoTerreno), custoConstr = comS(Ob.custoConstr);
// produção, toque, preços, nível da fazenda e lote das construções: regras em src/regras/producao.js
const descontoProd = comS(Sab.descontoProd), descontoMelh = comS(Sab.descontoMelh);
const bonusSemente = comS(Pr.bonusSemente), bonusFita = comS(Pr.bonusFita), pctSinergia = comS(Pr.pctSinergia), multArvore = comS(Pr.multArvore), multTipo = comS(Pr.multTipo), multProdutor = comS(Pr.multProdutor), multFixo = comS(Pr.multFixo), multBuff = comS(Pr.multBuff);
const prodBase = comS(Pr.prodBase), porSegSemBuff = comS(Pr.porSegSemBuff), porSeg = comS(Pr.porSeg), prodDe = comS(Pr.prodDe), valorToque = comS(Pr.valorToque), custoProd = comS(Pr.custoProd), custoArar = comS(Pr.custoArar), velCresc = comS(Pr.velCresc), multColheita = comS(Pr.multColheita);
const nivel = comS(Pr.nivel), totalDoNivel = Pr.totalDoNivelFazenda, taxaZona = comS(Pr.taxaZona), temProducao = comS(Pr.temProducao), prontoZona = comS(Pr.prontoZona), loteDobrado = z => Pr.loteDobrado(S, z, Math.random());
// roça: regras em src/regras/roca.js
const aduboDe = comS(Ro.aduboDe), tempoPlanta = comS(Ro.tempoPlanta), custoSemente = comS(Ro.custoSemente), nivelPlanta = comS(Ro.nivelPlanta), recompSemente = comS(Ro.recompSemente), sementesDisponiveis = comS(Ro.sementesDisponiveis), chanceCruza = comS(Ro.chanceCruza);
const estadoCanteiro = i => Ro.estadoCanteiro(S, i, Date.now()), parCruza = i => Ro.parCruza(S, () => vizinhos(i));
// paiol, pomar e estufa de cruzamento: regras em src/regras/paiol.js
const semPorColheita = comS(Pa.semPorColheita), capPaiol = comS(Pa.capPaiol), ocupadoPaiol = comS(Pa.ocupadoPaiol), custoAmpliar = comS(Pa.custoAmpliar), custoAtravessador = comS(Pa.custoAtravessador), precoVenda = comS(Pa.precoVenda), virarSemente = comS(Pa.virarSemente);
const especiesPomar = comS(Pa.especiesPomar), especieAtual = comS(Pa.especieAtual), escolheEspecie = comS(Pa.escolheEspecie), precoFrutaBase = comS(Pa.precoFrutaBase);
const temCruzador = comS(Pa.temCruzador), vagasCruza = comS(Pa.vagasCruza), custoVagaCruza = comS(Pa.custoVagaCruza), chanceEstufa = comS(Pa.chanceEstufa), tempoCruza = Pa.tempoCruza;
// offline e pesca: regras em src/regras/offline.js e src/regras/pesca.js
const liberado = comS(Li.liberado), offline = comS(Of.offline), janelaPesca = comS(Pe.janelaPesca), sorteiaPeixe = comS(Pe.sorteiaPeixe);
// evolução: regras em src/regras/evolucao.js
const nivelEvol = comS(Ev.nivelEvol), capDe = comS(Ev.capDe), multEvol = comS(Ev.multEvol), sprEvol = comS(Ev.sprEvol), custoEvol = comS(Ev.custoEvol);
// funcionários, máquinas e produção por construção: regras em src/regras/funcionarios.js
const nivelFunc = comS(Fu.nivelFunc), custoFunc = comS(Fu.custoFunc), multFunc = comS(Fu.multFunc), tempoCiclo = comS(Fu.tempoCiclo), contratar = comS(Fu.contratar);
const temMaquina = comS(Fu.temMaquina), comprarMaquina = comS(Fu.comprarMaquina), podeBotaoRoca = comS(Fu.podeBotaoRoca);
const nivelRoca = comS(Fu.nivelRoca), custoRoca = comS(Fu.custoRoca), contratarRoca = comS(Fu.contratarRoca), espLiberado = comS(Fu.espLiberado), espAtivo = comS(Fu.espAtivo), ritmo = comS(Fu.ritmo), teto = comS(Fu.teto);
const nivelPescador = comS(Fu.nivelPescador), custoPescador = comS(Fu.custoPescador), contratarPescador = comS(Fu.contratarPescador);

// ---------- regras ----------
function ganhar(v) { if (Pr.ganhar(S, v)) avisaDivida(); }
// as regras de src/regras/ que somam moedas devolvem divida: true quando ela foi paga; a tela avisa por aqui
function avisaDivida() { setTimeout(() => { aviso('Dívida com o banco paga! Agora o sítio é todo seu, e o céu é o limite.'); som('fita'); vibra([20, 40, 20]); }, 0); }
export { comS, tem, temM, fxArv, ganhoRenascer, proximaSementeEm, progressoVirada, ganhoHeranca, multMedalhas, zonaAtiva, multDecos, custoDeco, custoTerreno, custoConstr, descontoMelh, bonusSemente, multTipo, porSegSemBuff, porSeg, prodDe, valorToque, custoProd, custoArar, velCresc, nivel, totalDoNivel, taxaZona, temProducao, prontoZona, loteDobrado, aduboDe, tempoPlanta, custoSemente, nivelPlanta, recompSemente, sementesDisponiveis, chanceCruza, estadoCanteiro, parCruza, semPorColheita, capPaiol, ocupadoPaiol, custoAmpliar, custoAtravessador, precoVenda, virarSemente, especiesPomar, especieAtual, escolheEspecie, precoFrutaBase, temCruzador, vagasCruza, custoVagaCruza, chanceEstufa, tempoCruza, liberado, offline, janelaPesca, sorteiaPeixe, nivelEvol, capDe, sprEvol, custoEvol, nivelFunc, custoFunc, tempoCiclo, contratar, temMaquina, comprarMaquina, podeBotaoRoca, nivelRoca, custoRoca, contratarRoca, espLiberado, espAtivo, ritmo, teto, nivelPescador, custoPescador, contratarPescador, ganhar, avisaDivida };
