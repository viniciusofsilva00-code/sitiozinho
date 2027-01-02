// Paiol (vender, virar semente, pomar) e a estufa de cruzamento na tela.
import { FRUTAS, FRUTA_ID } from '../dados/frutas.js';
import { semente, MUTANTES } from '../regras/roca.js';
import { DECO } from '../dados/decos.js';
import * as Pa from '../regras/paiol.js';
import { PAIS_Q, SEM_MUT } from '../dados/equilibrio.js';
import { icone, $, S, tem, fxArv, zonaAtiva, custoDeco, nivel, semPorColheita, capPaiol, ocupadoPaiol, custoAmpliar, custoAtravessador, precoVenda, virarSemente, especiesPomar, especieAtual, escolheEspecie, temCruzador, vagasCruza, custoVagaCruza, chanceEstufa, tempoCruza, fmt, fmtT, ganhar, som, vibra, aviso, pulsaMoedas, avisoLongo, contadores, salvar, receitaPronta, compraDeco } from '../modulos.js';
// ---------- paiol: a colheita fica guardada; daqui vende, vira semente, vai para a cozinha ou para a estufa de cruzamento ----------
function ampliarPaiol() { if (!Pa.ampliarPaiol(S)) { som('erro'); return false; } som('compra'); vibra(15); salvar(); return true; }
function vender(id, q) { const v = Pa.vende(S, id, q); if (v) ganhar(v); return v; }
function venderTudo() { let t = 0; for (const id of Object.keys(S.paiol)) t += vender(id, S.paiol[id]); return t; }
function botaoPaiol() { const o = ocupadoPaiol(), c = capPaiol(), pronta = (S.cruzas || []).some(k => k && k.fim <= Date.now());
  $('txtPaiol').textContent = `${fmt(o)}/${fmt(c)}`; $('btPaiol').classList.toggle('alerta', o >= c || pronta || receitaPronta()); $('btPaiol').classList.toggle('cheio', o >= c); }
const espPomarHtml = () => (zonaAtiva('pomar') ? `<h5>Pomar: qual fruta colher</h5><div class="esp-pomar">${FRUTAS.map(f => { const lib = especiesPomar().includes(f.id), at = especieAtual().id === f.id;
        return `<button class="esp${at ? ' at' : ''}" data-fr="${f.id}" ${lib ? '' : 'disabled'}><canvas data-ic="${f.id}" ${lib ? '' : 'data-sil="1"'}></canvas><small>${lib ? f.nome : f.mutante ? 'Cruzamento' : `Pomar nv ${f.nv}`}</small>${lib ? `<b>×${String(f.mult).replace('.', ',')}</b>` : ''}</button>`; }).join('')}</div>` : '');
function abrePaiol() {
  const o = ocupadoPaiol(), c = capPaiol(), ids = Object.keys(S.paiol).filter(id => S.paiol[id] > 0 && semente(id)), total = ids.reduce((a, id) => a + precoVenda(id) * S.paiol[id], 0), ca = custoAmpliar();
  const sac = Object.entries(S.sacola || {}).filter(([id, q]) => q > 0 && semente(id));
  $('paiolLot').innerHTML = `<span class="marco"><span class="prog"><i style="width:${Math.min(100, o / c * 100)}%"></i></span><small>${fmt(o)}/${fmt(c)} no paiol${o >= c ? ' · <b class="falta">cheio</b>' : ''}</small></span>`;
  $('listaPaiol').innerHTML = `<div class="paiol-acoes"><button class="bt ${ids.length ? 'verde' : ''}" data-pa="tudo" ${ids.length ? '' : 'disabled'}>Vender tudo <b>+${fmt(total)}</b></button><button class="bt" data-pa="ampliar" ${S.saldo >= ca ? '' : 'disabled'}>Ampliar para ${fmt(Math.round(30 * Math.pow(1.6, (S.nivelPaiol || 0) + 1) * fxArv('paiol')))} <b>${fmt(ca)}</b></button></div>` + espPomarHtml()
    + (ids.length ? ids.map(id => { const sm = semente(id), q = S.paiol[id]; return `<div class="item paiol-item${sm.mutante ? ' mutante' : ''}"><canvas data-ic="${id}"></canvas><span><span class="nome">${sm.nome} <small class="tag">${fmt(q)}</small></span><span class="sub">Vende por ${fmt(precoVenda(id))} cada.${sm.peixe ? ' Peixe do lago.' : sm.fruta ? ' Fruta do pomar: dá para cruzar na estufa.' : ` 1 colheita vira ${semPorColheita()} sementes.`}</span><span class="paiol-bts"><button class="mini-bt" data-pv="${id}">Vender ${fmt(q)}</button>${sm.fruta || sm.peixe ? '' : `<button class="mini-bt" data-ps="${id}" data-q="1">1 em semente</button><button class="mini-bt" data-ps="${id}" data-q="${q}">Tudo em semente</button>`}</span></span></div>`; }).join('') : '<p class="dica">O paiol está vazio. Colha a roça: tudo o que você colhe fica guardado aqui.</p>')
    + `<h5>Sementes guardadas</h5>${sac.length ? `<p class="dica">${sac.map(([id, q]) => `${semente(id).nome}: <b>${fmt(q)}</b>`).join(' · ')}</p>` : '<p class="dica">Nenhuma. Sem semente guardada, as comuns são compradas na hora de plantar; as mutantes não estão à venda.</p>'}`
    + (S.atravessador ? '<p class="dica">Atravessador contratado: o que não couber no paiol é vendido na hora pela metade do preço.</p>' : `<button class="item ${S.saldo >= custoAtravessador() ? 'pode' : ''}" data-pa="atrav"><img class="tipo-ic" src="img/caminhao.png" alt=""><span><span class="nome">Contratar atravessador</span><span class="sub">Com o paiol cheio, a colheita é vendida na hora pela metade do preço, em vez de ficar esperando no canteiro.</span><span class="preco"><img class="pxi mini" src="img/moeda.png" alt="">${fmt(custoAtravessador())}</span></span></button>`);
  $('listaPaiol').querySelectorAll('canvas[data-ic]').forEach(k => icone(k, k.dataset.ic, !!k.dataset.sil));
  $('btCruzaLink').hidden = !temCruzador(); if (!$('dlgPaiol').open) $('dlgPaiol').showModal();
}
$('btPaiol').onclick = () => { som('toque'); abrePaiol(); };
$('btCruzaLink').onclick = () => { $('dlgPaiol').close(); abreCruza(); };
$('listaPaiol').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.pa === 'tudo') { const v = venderTudo(); if (v) { som('colhe'); pulsaMoedas(); aviso('Vendeu tudo: +' + fmt(v)); } }
  else if (b.dataset.pa === 'ampliar') { if (ampliarPaiol()) aviso(`Paiol ampliado: cabem ${fmt(capPaiol())}`); }
  else if (b.dataset.fr) { if (escolheEspecie(b.dataset.fr)) { som('toque'); aviso(`O pomar agora colhe ${FRUTA_ID[b.dataset.fr].nome.toLowerCase()}.`); } }
  else if (b.dataset.pa === 'atrav') { const c = custoAtravessador(); if (S.saldo >= c) { S.saldo -= c; S.atravessador = true; som('compra'); aviso('Atravessador contratado!'); } else som('erro'); }
  else if (b.dataset.pv) { const v = vender(b.dataset.pv, S.paiol[b.dataset.pv] || 0); if (v) { som('colhe'); pulsaMoedas(); aviso('+' + fmt(v)); } }
  else if (b.dataset.ps) { if (virarSemente(b.dataset.ps, +b.dataset.q)) { som('planta'); aviso(`+${fmt(+b.dataset.q * semPorColheita())} sementes de ${semente(b.dataset.ps).nome.toLowerCase()}`); } }
  salvar(); abrePaiol(); contadores(); });

// ---------- estufa de cruzamento: gasta 3 de cada planta do paiol; nem sempre dá certo ----------
let cruzaForcada = null; const forcaCruza = v => { cruzaForcada = v; };
function iniciarCruza(mid, vaga) { if (!Pa.iniciarCruza(S, mid, vaga, Date.now())) return false; som('planta'); salvar(); return true; }
function colherCruza(vaga) { const r = Pa.colherCruza(S, vaga, Date.now(), cruzaForcada !== null ? (cruzaForcada ? -1 : 2) : Math.random()); if (!r) return null; cruzaForcada = null; const { m, nova } = r;
  if (!r.deu) { som('erro'); aviso('O cruzamento não pegou. Não veio nada.'); salvar(); return 'falhou'; }
  som('fita'); vibra([30, 30, 60]); avisoLongo(m.fruta ? `Deu certo! ${SEM_MUT} ${m.nome.toLowerCase()} no paiol${nova ? '. Nova espécie no pomar!' : ''}` : `Deu certo! ${SEM_MUT} sementes de ${m.nome}${nova ? '. Mutante nova!' : ''}`); salvar(); return 'mutante'; }
const libCruza = () => tem('lib_cruza') || tem('lib_enxertia');
function abreCruza() {
  if (!libCruza()) { $('listaCruza').innerHTML = '<p class="dica"><b>Ainda trancado.</b> A Estufa de cruzamento se libera no Almanaque do Sítio, na virada de safra: aprenda <b>Cruzamento de plantas</b> (caminho Lavoura) ou <b>Enxertia</b> (caminho Pomar).</p>'; if (!$('dlgCruza').open) $('dlgCruza').showModal(); return; }
  if (!temCruzador()) { const d = DECO.cruzador, c = custoDeco(d); $('listaCruza').innerHTML = `<p class="dica">Construa a Estufa de cruzamento para cruzar as plantas do paiol.</p><button class="item ${S.saldo >= c ? 'pode' : ''}" data-cz="comprar"><canvas data-ic="cruzador"></canvas><span><span class="nome">${d.nome}</span><span class="sub">${d.dica}</span><span class="preco"><img class="pxi mini" src="img/moeda.png" alt="">${fmt(c)}</span></span></button>`; }
  else { const nome = id => semente(id).nome, conhece = id => (S.mutantes || []).includes(id) || (S.frutasMut || []).includes(id), disp = id => semente(id).fruta ? especiesPomar().includes(id) : !semente(id).mutante ? nivel() >= semente(id).nivel : conhece(id), livre = [...Array(vagasCruza()).keys()].find(v => !(S.cruzas || [])[v]);
    const vagas = [...Array(vagasCruza()).keys()].map(v => { const k = (S.cruzas || [])[v]; if (!k) return `<div class="vaga livre">Vaga ${v + 1}: livre</div>`; const m = MUTANTES.find(x => x.id === k.m), falta = (k.fim - Date.now()) / 1000;
      return falta > 0 ? `<div class="vaga"><canvas data-ic="${m.pais[0]}"></canvas>+<canvas data-ic="${m.pais[1]}"></canvas><span>Cruzando… ${fmtT(falta)}</span><i class="xprog"><b style="width:${Math.min(100, (Date.now() - k.em) / (k.fim - k.em) * 100).toFixed(1)}%"></b></i></div>` : `<button class="vaga pronta" data-abre="${v}"><canvas data-ic="${m.pais[0]}"></canvas>+<canvas data-ic="${m.pais[1]}"></canvas><span><b>Pronto!</b> Toque para ver se deu certo</span></button>`; }).join('');
    const pares = MUTANTES.filter(m => (m.fruta ? tem('lib_enxertia') : tem('lib_cruza')) && m.pais.every(disp)).map(m => { const tem_ = m.pais.map(p => S.paiol[p] || 0), pode = livre !== undefined && tem_.every(q => q >= PAIS_Q), c = chanceEstufa(m);
      return `<button class="item cruza-par ${pode ? 'pode' : ''}" data-cruza="${m.id}" ${pode ? '' : 'disabled'}><span class="par"><canvas data-ic="${m.pais[0]}"></canvas>+<canvas data-ic="${m.pais[1]}"></canvas>=<canvas data-ic="${m.id}" ${conhece(m.id) ? '' : 'data-sil="1"'}></canvas></span><span><span class="nome">${conhece(m.id) ? m.nome : '???'} <small class="tag mut">${Math.round(c * 100)}%</small></span><span class="sub">${m.pais.map((p, i) => `${nome(p)} ${Math.min(tem_[i], PAIS_Q)}/${PAIS_Q}`).join(' · ')} · ${fmtT(tempoCruza(m))}</span></span></button>`; }).join('');
    const cv = custoVagaCruza();
    $('listaCruza').innerHTML = `<div class="vagas">${vagas}</div>${vagasCruza() < 4 ? `<button class="bt" data-cz="vaga" ${S.saldo >= cv ? '' : 'disabled'}>Mais uma vaga <b>${fmt(cv)}</b></button>` : ''}<h5>Pares</h5>${pares || '<p class="dica">Libere mais sementes para descobrir pares.</p>'}`; }
  $('listaCruza').querySelectorAll('canvas[data-ic]').forEach(k => icone(k, k.dataset.ic, !!k.dataset.sil));
  if (!$('dlgCruza').open) $('dlgCruza').showModal();
}
$('listaCruza').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.cz === 'comprar') { if (compraDeco('cruzador')) { $('dlgCruza').close(); return; } }
  else if (b.dataset.cz === 'vaga') { const c = custoVagaCruza(); if (S.saldo >= c) { S.saldo -= c; S.vagasCruza = (S.vagasCruza || 0) + 1; som('compra'); salvar(); } }
  else if (b.dataset.cruza) { const v = [...Array(vagasCruza()).keys()].find(x => !(S.cruzas || [])[x]); if (v !== undefined && iniciarCruza(b.dataset.cruza, v)) aviso('Cruzamento começou!'); }
  else if (b.dataset.abre) colherCruza(+b.dataset.abre);
  abreCruza(); contadores(); });
setInterval(() => { if ($('dlgCruza').open) abreCruza(); }, 1000);
export { ampliarPaiol, vender, venderTudo, botaoPaiol, forcaCruza, iniciarCruza, colherCruza, libCruza, abreCruza };
