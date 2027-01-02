// Produção em ciclos (lotes das construções), máquinas, tela dos funcionários e o trabalho dos funcionários da roça e especiais.
import { ARVORE as A } from '../regras/arvore.js';
import { EVOL } from '../dados/construcoes.js';
import * as Of from '../regras/offline.js';
import * as Col from '../regras/colheita.js';
import * as Esp from '../regras/especiais.js';
import { PRODUCAO } from '../dados/construcoes.js';
import { FUNC_NIVEIS, MAQUINAS, FUNC_ROCA, FUNC_ESP } from '../dados/funcionarios.js';
import { custoMaquina } from '../regras/funcionarios.js';
import { faixaEvol } from '../regras/evolucao.js';
import { ROCA_INTERVALO, ROCA_K, PESC_INT, PESC_K } from '../dados/equilibrio.js';
import { $, S, tem, zonaAtiva, temProducao, prontoZona, estadoCanteiro, especieAtual, temCruzador, sorteiaPeixe, nivelEvol, custoEvol, nivelFunc, custoFunc, tempoCiclo, contratar, temMaquina, comprarMaquina, podeBotaoRoca, nivelRoca, custoRoca, contratarRoca, espLiberado, espAtivo, teto, nivelPescador, custoPescador, contratarPescador, fmt, fmtT, ganhar, melhoriasDisponiveis, som, vibra, aviso, cantVer, ZONAS, itensZona, caixaZona, montaBichos, c, W, H, proj, alvos, voar, flutua, colher, plantar, tempo, confirma, evoluir, iniciarCruza, colherCruza, podeLago, temLago, guardaPeixe, poeCantVer, avisaReceita, avisaDivida } from '../modulos.js';
// ---------- produção em ciclos: cada construção enche um lote e espera a colheita (ou o funcionário colhe) ----------
// avança o relógio de todas as construções; quem tem funcionário colhe sozinho
// as regras (regras/colheita.js) passam o relógio e colhem; aqui ficam o balão, o aviso e o som
function passaCiclos(dt) { const r = Col.passaCiclos(S, dt); r.receitas.forEach(avisaReceita); r.colheitas.forEach(([z, v]) => autoColheu(z, v)); if (r.divida) avisaDivida(); return r.ganho; }
function colherZona(z, wx, wy) { const r = Col.colherZona(S, z, Math.random); if (!r) return 0; if (r.receita) avisaReceita(r.receita); if (r.divida) avisaDivida();
  if (r.cheio) { if (wx != null) { aviso('Paiol cheio! Venda ou amplie o paiol para colher as frutas.'); som('erro'); } return 0; }
  if (z === 'pomar') { if (wx != null) { flutua(wx, wy, `+${fmt(r.frutas.q)} ${r.frutas.f.nome.toLowerCase()}`, '#ffb347', 40); som('colhe'); vibra(8); } return r.v; }
  if (wx != null) { flutua(wx, wy, '+' + fmt(r.v), '#ffe14d', 40); voar(wx, wy, 0); som('colhe'); vibra(8); } return r.v; }
let autoPop = {};
function autoColheu(z, v) { const ag = Date.now(); if (document.hidden || (autoPop[z] || 0) > ag - 2500) return; autoPop[z] = ag; const a = ancoraLote(z); if (a) flutua(a[0], a[1], '+' + fmt(v), '#ffe14d', 40, true); }
// fora do jogo: só construção com funcionário rende (com força e limite do offline); as outras ficam com um lote pronto
function ganhoForaZonas(seg) { const v = Of.ganhoFora(S, seg); if (v) ganhar(v); return v; }
// onde desenhar o balão do lote: em cima da casinha (cercados) ou no meio da construção
function ancoraLote(z) { if (!zonaAtiva(z)) return null; const B = caixaZona(z), Z = ZONAS[z]; if (Z.casinha) { const fx = faixaEvol(nivelEvol(z)); return [B.x0 + Math.min(1.6 + 0.45 * fx, (B.x1 - B.x0) / 2), B.y0 + Math.min(1.5 + 0.45 * fx, (B.y1 - B.y0) / 2)]; }
  const it = itensZona(z)[0]; return it ? [B.x0 + it[0], B.y0 + it[1]] : [(B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2]; }
function desenhaLotes(s) { for (const z in PRODUCAO) { if (!temProducao(z)) continue; const a = ancoraLote(z); if (!a) continue; const [px, py0] = proj(a[0], a[1]); if (px < -60 || px > W + 60 || py0 < -60 || py0 > H + 120) continue;
    const pronto = prontoZona(z), T = tempoCiclo(z), u = Math.min(1, ((S.ciclo && S.ciclo[z]) || 0) / T), auto = nivelFunc(z) >= 1, r = Math.max(19, 24 * Math.min(1.3, s)), py = py0 - (pronto ? 78 + Math.sin(tempo * 5) * 4 : 74) * Math.min(1.3, s);
    if (auto && T < 1.2) continue; // ciclo rápido demais: o balão vira borrão
    c.save(); c.globalAlpha = pronto ? 1 : 0.92;
    c.fillStyle = pronto ? '#fff6dc' : 'rgba(255,246,220,.85)'; c.strokeStyle = '#3b2412'; c.lineWidth = 3; c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.fill(); c.stroke();
    if (!pronto) { c.strokeStyle = auto ? '#4c9a2a' : '#e0a21a'; c.lineWidth = 4; c.beginPath(); c.arc(px, py, r - 4, -Math.PI / 2, -Math.PI / 2 + u * Math.PI * 2); c.stroke(); }
    c.beginPath(); c.moveTo(px - 5, py + r - 1); c.lineTo(px, py + r + 7); c.lineTo(px + 5, py + r - 1); c.fillStyle = '#fff6dc'; c.fill();
    const im = DES.IMG[z === 'pomar' ? especieAtual().id : PRODUCAO[z].ic]; if (im && im.complete && im.naturalWidth) { const k = r * 1.35; c.imageSmoothingEnabled = false; c.drawImage(im, px - k / 2, py - k / 2, k, k); }
    if (auto) { c.fillStyle = '#4c9a2a'; c.beginPath(); c.arc(px + r * 0.75, py - r * 0.75, 6, 0, Math.PI * 2); c.fill(); }
    c.restore();
    if (pronto) alvos.push({ x0: px - r - 6, x1: px + r + 6, y0: py - r - 6, y1: py + r + 10, tipo: 'lote', z, x: a[0], y: a[1] }); } }
// ---------- máquinas da roça ----------
function travaBotoesRoca() { for (const [bt, tipo, maq] of [['btColher', 'colher', 'colheitadeira'], ['btPlantar', 'plantar', 'plantadeira']]) { const b = $(bt), trava = !podeBotaoRoca(tipo); b.dataset.trava = trava ? '1' : ''; b.classList.toggle('travado', trava);
    let et = b.querySelector('.cadeado'); if (trava && !et) { et = document.createElement('small'); et.className = 'cadeado'; b.appendChild(et); } if (et) { et.hidden = !trava; et.textContent = '🔒 ' + fmt(custoMaquina(maq)); } } }
function pedeMaquina(id) { const M = MAQUINAS[id]; confirma(`Comprar a ${M.nome}?`, `${M.ef} Custa ${fmt(M.custo)} moedas. Até lá, toque nos canteiros um por um.`, () => { if (comprarMaquina(id)) { som('fita'); vibra([20, 30, 20]); aviso(`${M.nome} comprada!`); travaBotoesRoca(); } else { som('erro'); aviso(`Faltam ${fmt(M.custo - S.saldo)} moedas.`); } }); }
// ---------- tela dos funcionários e máquinas ----------
function abreFunc() {
  const L = $('listaFunc'); let h = '<p class="func-intro">Sem funcionário, a construção enche um lote e espera você tocar nela. Com funcionário, ele colhe sozinho, até com o jogo fechado.</p><h3 class="func-tit">Construções</h3>';
  for (const z in PRODUCAO) { const P = PRODUCAO[z], n = nivelFunc(z), ativa = zonaAtiva(z), prox = FUNC_NIVEIS[n], cst = custoFunc(z);
    h += `<div class="func-card${n ? ' tem' : ''}${ativa ? '' : ' apagado'}"><img class="pxi func-rosto" src="img/${P.fic}.png" alt=""><div class="func-txt"><b>${P.func}</b><small>${EVOL[z] ? ZONAS[z].nome : z} · ${P.produto} a cada ${fmtT(tempoCiclo(z))}</small>`
      + `<span class="func-estrelas">${'★'.repeat(n)}${'☆'.repeat(FUNC_NIVEIS.length - n)}</span>${prox ? `<small class="func-prox">Próximo: ${prox.ef}</small>` : '<small class="func-prox">Nível máximo!</small>'}</div>`
      + (prox ? `<button class="mini-bt func-bt" data-func="${z}" ${ativa && S.saldo >= cst ? '' : 'disabled'}>${!ativa ? 'Construa antes' : n ? 'Melhorar' : 'Contratar'}<br><small>${fmt(cst)}</small></button>` : '') + '</div>'; }
  h += '<h3 class="func-tit">Roça</h3>';
  for (const id in FUNC_ROCA) { const F = FUNC_ROCA[id], n = nivelRoca(id), cst = custoRoca(id), maq = temMaquina(F.maq);
    h += `<div class="func-card${n ? ' tem' : ''}${maq ? '' : ' apagado'}"><img class="pxi func-rosto" src="img/${F.fic}.png" alt=""><div class="func-txt"><b>${F.nome}</b><small>${F.ef}</small><span class="func-estrelas">${'★'.repeat(n)}${'☆'.repeat(ROCA_K.length - n)}</span><small class="func-prox">${n < ROCA_K.length ? `Próximo: trabalha a cada ${ROCA_INTERVALO[n]} s` : 'Nível máximo!'}</small></div>`
      + (n < ROCA_K.length ? `<button class="mini-bt func-bt" data-roca="${id}" ${maq && S.saldo >= cst ? '' : 'disabled'}>${!maq ? `Precisa da ${MAQUINAS[F.maq].nome.toLowerCase()}` : n ? 'Melhorar' : 'Contratar'}<br><small>${fmt(cst)}</small></button>` : '') + '</div>'; }
  if (podeLago()) { const n = nivelPescador(), cst = custoPescador(), lg = temLago();
    h += `<h3 class="func-tit">Lago</h3><div class="func-card${n ? ' tem' : ''}${lg ? '' : ' apagado'}"><img class="pxi func-rosto" src="img/f_pescador.png" alt=""><div class="func-txt"><b>Pescador</b><small>Pesca sozinho para o paiol, sem isca.</small><span class="func-estrelas">${'★'.repeat(n)}${'☆'.repeat(PESC_K.length - n)}</span><small class="func-prox">${n < PESC_K.length ? `Próximo: pesca a cada ${PESC_INT[n]} s` : 'Nível máximo!'}</small></div>`
      + (n < PESC_K.length ? `<button class="mini-bt func-bt" data-pesc="1" ${lg && S.saldo >= cst ? '' : 'disabled'}>${!lg ? 'Construa o lago' : n ? 'Melhorar' : 'Contratar'}<br><small>${fmt(cst)}</small></button>` : '') + '</div>'; }
  h += '<h3 class="func-tit">Especiais <small>(liberados no Almanaque do Sítio)</small></h3>';
  for (const id in FUNC_ESP) { const F = FUNC_ESP[id], lib = espLiberado(id), g = A.porId[F.saber], pausa = !!(S.espPausa && S.espPausa[id]);
    h += `<div class="func-card${lib && !pausa ? ' tem' : ''}${lib ? '' : ' apagado'}"><img class="pxi func-rosto" src="img/${F.fic}.png" alt="" ${lib ? '' : 'style="filter:brightness(0);opacity:.35"'}><div class="func-txt"><b>${lib ? F.nome : '???'}</b><small>${lib ? F.ef : `Aprenda "${g.nome}" no Almanaque (${fmt(g.custo)} sementes de ouro).`}</small></div>`
      + (lib ? `<button class="mini-bt func-bt" data-esp="${id}">${pausa ? 'Chamar de volta' : 'Dar folga'}</button>` : '<span class="func-ok">🔒</span>') + '</div>'; }
  h += '<h3 class="func-tit">Máquinas da roça</h3>';
  for (const id in MAQUINAS) { const M = MAQUINAS[id], t = temMaquina(id);
    h += `<div class="func-card${t ? ' tem' : ''}"><img class="pxi func-rosto" src="img/${M.ic}.png" alt=""><div class="func-txt"><b>${M.nome}</b><small>${M.ef}</small></div>${t ? '<span class="func-ok">✓</span>' : `<button class="mini-bt func-bt" data-maq="${id}" ${S.saldo >= M.custo ? '' : 'disabled'}>Comprar<br><small>${fmt(M.custo)}</small></button>`}</div>`; }
  L.innerHTML = h; if (!$('dlgFunc').open) $('dlgFunc').showModal(); }
$('listaFunc').addEventListener('click', ev => { const f = ev.target.closest('[data-func]'), m = ev.target.closest('[data-maq]');
  if (f) { const z = f.dataset.func, n0 = nivelFunc(z); if (contratar(z)) { som('fita'); vibra([20, 30, 20]); aviso(n0 ? `${PRODUCAO[z].func} subiu de nível!` : `${PRODUCAO[z].func} contratada! Agora ${PRODUCAO[z].produto.toLowerCase()} são colhidos sozinhos.`); } else som('erro'); abreFunc(); }
  const rr = ev.target.closest('[data-roca]'), es = ev.target.closest('[data-esp]'), pc = ev.target.closest('[data-pesc]');
  if (pc) { if (contratarPescador()) { som('fita'); aviso('Pescador no lago!'); } else som('erro'); abreFunc(); return; }
  if (rr) { if (contratarRoca(rr.dataset.roca)) { som('fita'); aviso(`${FUNC_ROCA[rr.dataset.roca].nome} no trabalho!`); } else som('erro'); abreFunc(); return; }
  if (es) { S.espPausa = Object.assign({}, S.espPausa, { [es.dataset.esp]: !(S.espPausa && S.espPausa[es.dataset.esp]) }); som('toque'); abreFunc(); return; }
  if (m) { if (comprarMaquina(m.dataset.maq)) { som('fita'); aviso(`${MAQUINAS[m.dataset.maq].nome} comprada!`); travaBotoesRoca(); } else som('erro'); abreFunc(); } });
$('btFunc').onclick = () => { som('toque'); abreFunc(); };
// ---------- funcionários da roça e especiais (os especiais se liberam no Almanaque) ----------
let relogioFunc = {};
function vez(id, seg) { return Esp.vez(S, relogioFunc, id, seg, Date.now()); }
function trabalhaFuncionarios() {
  if (nivelRoca('lavrador') && vez('lavrador', ROCA_INTERVALO[nivelRoca('lavrador') - 1])) { let n = 0; for (let i = 0; i < S.qtdCanteiros; i++) if (estadoCanteiro(i).vazio && plantar(i, S.ultSemente)) n++; if (n) poeCantVer(cantVer + 1); }
  if (nivelRoca('colhedor') && vez('colhedor', ROCA_INTERVALO[nivelRoca('colhedor') - 1])) { for (let i = 0; i < S.qtdCanteiros; i++) if (estadoCanteiro(i).pronto) colher(i, true); }
  if (nivelPescador() && temLago() && vez('pescador', PESC_INT[nivelPescador() - 1] * (tem('pe_ligeiro') ? 0.5 : 1))) guardaPeixe(sorteiaPeixe(1, Math.random()), 1);
  if (espAtivo('vendedor') && vez('vendedor', 5) && Esp.vendedor(S).divida) avisaDivida();
  if (espAtivo('melhorista') && temCruzador() && vez('melhorista', 3)) (S.cruzas || []).forEach((k, vaga) => { if (k && k.fim <= Date.now()) { const mid = k.m; colherCruza(vaga); iniciarCruza(mid, vaga); } });
  if (espAtivo('comprador') && vez('comprador', 3) && Esp.comprador(S)) montaBichos(true);
  if (espAtivo('administrador') && vez('administrador', 4)) Esp.administrador(S, melhoriasDisponiveis()[0]);
  if (espAtivo('mestre') && vez('mestre', 6)) for (const z of Object.keys(EVOL)) { if (!zonaAtiva(z)) continue; const cst = custoEvol(z); if (isFinite(cst) && cst <= S.saldo * teto(0.1) && evoluir(z)) break; }
}
// os outros módulos não podem trocar um valor importado: trocam por aqui
function poeRelogioFunc(v) { return (relogioFunc = v); }
export { passaCiclos, colherZona, ganhoForaZonas, desenhaLotes, travaBotoesRoca, pedeMaquina, relogioFunc, trabalhaFuncionarios, poeRelogioFunc };
