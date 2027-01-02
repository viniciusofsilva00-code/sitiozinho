// Loja: abas, lote (x1/x10/x100/Máx), lista de bichos, melhorias e enfeites, marcos e contadores.
import { ECON as E } from '../regras/economia.js';
import { EVOL, ZONA_CONSTR } from '../dados/construcoes.js';
import { semente } from '../regras/roca.js';
import { DECOS } from '../dados/decos.js';
import { faixaEvol, maxEvolDe, nomeEvol, icEvol, zonaEvolDe } from '../regras/evolucao.js';
import { ADUBO_NIVEL, ADUBO_CUSTO, TEMPO_MIN, TERRENO_MAX, MAX_BONUS_DECO } from '../dados/equilibrio.js';
import { icone, $, S, tem, temM, zonaAtiva, custoDeco, custoTerreno, custoConstr, descontoMelh, porSegSemBuff, valorToque, custoProd, custoArar, velCresc, nivel, aduboDe, tempoPlanta, custoSemente, nivelPlanta, recompSemente, estadoCanteiro, nivelEvol, capDe, custoEvol, fmt, fmtT, som, vibra, aviso, entraArar, ZONAS, ZONA_DE, itensZona, caixaZona, cercadoDe, LIMITE, montaBichos, brotar, ADUBO_NOME, vistas, prontos, CICLO, compraDeco, ampliaTerreno, txtNivel, txtCap, evolVisivel, abreEvol, construir, libCruza, podeLago } from '../modulos.js';
function barraMarco(id) { const n = S.possui[id], q = E.MARCOS.find(x => x > n); if (!q) return '<span class="marco"><small>Todos os marcos!</small></span>'; const a = [0, ...E.MARCOS].filter(x => x <= n).pop(); const pct = Math.round((n - a) / (q - a) * 100);
  return `<span class="marco"><span class="prog"><i style="width:${pct}%"></i></span><small>${n}/${q} · melhoria x2</small></span>`; }
function melhoriasDisponiveis() {
  const l = [];
  for (const u of E.TOQUE) if (!temM(u.id) && Object.entries(u.req).every(([k, v]) => (k === 'toques' ? S.toques : S.possui[k]) >= v))
    l.push({ id: u.id, nome: u.nome, desc: 'Toque: ' + u.efeito, custo: u.custo * descontoMelh(), icone: 'i_luva' });
  for (const p of E.PRODUTORES) E.MARCOS.forEach((q, i) => {
    const id = `${p.id}:${i}`;
    if (!temM(id) && S.possui[p.id] >= q) l.push({ id, nome: E.NOMES_MARCO[p.id][i], desc: `${p.nome}: produção x${tem('c3') && q >= 50 ? 3 : 2}`, custo: p.custo * E.MULT_CUSTO_MARCO[i] * descontoMelh(), icone: p.id });
  });
  // adubos (como as melhorias de velocidade do AdVenture Capitalist): cada um corta o tempo da planta pela metade
  for (const sm of E.SEMENTES) { if (sm.mutante ? !(S.mutantes || []).includes(sm.id) : nivel() < sm.nivel) continue; const k = aduboDe(sm.id) + 1; if (k > ADUBO_NIVEL.length || nivelPlanta(sm.id) < ADUBO_NIVEL[k - 1]) continue;
    const t0 = tempoPlanta(sm); l.push({ id: `adubo:${sm.id}:${k}`, nome: `${ADUBO_NOME[k - 1]} de ${sm.nome.toLowerCase()}`, desc: `${sm.nome} cresce na metade do tempo: ${fmtT(t0)} → ${fmtT(Math.max(TEMPO_MIN, t0 / 2))}`, custo: recompSemente(sm) * ADUBO_CUSTO[k - 1] * descontoMelh(), icone: sm.id }); }
  for (const s of E.SINERGIAS) if (!temM(s.id) && S.possui[s.de] >= s.req && S.possui[s.para] >= s.req)
    l.push({ id: s.id, nome: s.nome, desc: s.desc, custo: s.custo * descontoMelh(), icone: s.para });
  return l.sort((a, b) => a.custo - b.custo);
}

// ---------- loja ----------
let aba = 'prod', lote = 1;
// quantos comprar de uma vez: 1, 10, 100 ou o máximo que o dinheiro (e o espaço) permitem
function nLote(p) { if (lote !== 'max') return lote; const u = custoProd(p, 1); if (!isFinite(u)) return 1;
  // estimativa pela fórmula fechada; o ajuste final cobre o arredondamento para cima do preço e o limite de espaço
  let n = Math.min(1e6, E.nMaxLote(u, S.saldo), Math.max(0, capDe(p.id) - S.possui[p.id]));
  while (n > 0 && S.saldo < custoProd(p, n)) n--;
  while (n < 1e6 && S.saldo >= custoProd(p, n + 1)) n++;
  return Math.max(1, n); }
// quanto cada compra melhora: simula a compra e mede a diferença (e em quanto tempo se paga)
function valorCompra(p) { const n = nLote(p), cst = custoProd(p, n); if (!isFinite(cst)) return { ganho: 0, paga: Infinity }; const a = porSegSemBuff(); S.possui[p.id] += n; const d = porSegSemBuff() - a; S.possui[p.id] -= n; return { ganho: d, paga: d > 0 ? cst / d : Infinity }; }
function valorMelhoria(id, cst) { const a = porSegSemBuff(), t0 = valorToque(); S.melhorias.push(id); const d = porSegSemBuff() - a, dt = valorToque() - t0; S.melhorias.pop();
  if (d > 0.0001) return { paga: cst / d, txt: `+${fmt(d)}/s · se paga em ${fmtT(cst / d)}` };
  return { paga: Infinity, txt: dt > 0 ? `Toque: +${fmt(dt)} por toque (${fmt(t0)} → ${fmt(t0 + dt)})` : '' }; }
function desenhaLista() {
  if (!$('dlgLoja').open) return;
  const el = $('lista'); let h = '';
  if (aba === 'prod') {
    const vis = E.PRODUTORES.filter(p => S.possui[p.id] > 0 || S.totalVida >= p.custo * 0.4 || p.id === 'pintinho');
    const val = Object.fromEntries(vis.map(p => [p.id, valorCompra(p)])); const pb = vis.filter(p => isFinite(val[p.id].paga)).sort((x, y) => val[x.id].paga - val[y.id].paga);
    const melhor = pb.length > 1 ? pb[0].id : null;
    for (const p of E.PRODUTORES) {
      const visivel = S.possui[p.id] > 0 || S.totalVida >= p.custo * 0.4 || p.id === 'pintinho';
      if (!visivel) { h += `<div class="item oculto"><canvas data-ic="${p.id}" data-sil="1"></canvas><span><span class="nome">???</span><span class="sub">Junte ${fmt(p.custo * 0.4)} no total para descobrir</span></span></div>`; break; }
      if (!zonaAtiva(ZONA_CONSTR[p.id])) { const z = ZONA_CONSTR[p.id], cc = custoConstr(z); h += `<div class="item cheio"><canvas data-ic="${p.id}"></canvas><span><span class="nome">${p.nome}</span><span class="sub">Precisa de ${ZONAS[z].nome.toLowerCase().replace(/^./, m => m.toUpperCase())} antes. Compre e escolha o lugar na fazenda.</span><button class="evol-bt ${S.saldo >= cc ? 'pode' : ''}" data-constr="${z}">🔨 Construir · ${fmt(cc)}</button></span></div>`; if (!S.possui[p.id]) break; continue; }
      if (S.possui[p.id] >= capDe(p.id)) { const z = zonaEvolDe(p.id); h += `<div class="item cheio" data-cheio="${p.id}"><canvas data-ic="${p.id}"></canvas><span><span class="nome">${p.nome} <b class="qtd-txt">${S.possui[p.id]}/${capDe(p.id)}</b></span><span class="sub">Cheio! Evolua para ${txtNivel(z, nivelEvol(z) + 1)}: ${txtCap(nivelEvol(z) + 1)} e produção x1,6.</span><button class="evol-bt ${S.saldo >= custoEvol(z) ? 'pode' : ''}" data-evol="${z}"><img class="pxi mini" src="img/i_evoluir.png" alt="">Evoluir · ${fmt(custoEvol(z))}</button></span></div>`; continue; }
      const nq = nLote(p), cst = custoProd(p, nq), pode = S.saldo >= cst;
      h += `<button class="item ${pode ? 'pode' : ''}" data-p="${p.id}"><canvas data-ic="${p.id}"></canvas><span><span class="nome">${p.nome}</span><span class="sub">${p.frase}</span><span class="valor">${melhor === p.id ? '<b class="melhor">Melhor compra</b>' : ''}+${fmt(val[p.id].ganho)}/s na próxima${lote > 1 ? ' (x' + lote + ')' : ''}${isFinite(val[p.id].paga) ? ' · se paga em ' + fmtT(val[p.id].paga) : ''}</span>${barraMarco(p.id)}<span class="preco">${isFinite(cst) ? `<img class="pxi mini" src="img/moeda.png" alt="">${fmt(cst)}` : 'Proibido no desafio'}</span></span><span class="qtd">${S.possui[p.id] || ""}</span></button>`;
    }
  } else if (aba === 'cant') {
    const cst = custoArar(), cheio = S.qtdCanteiros >= E.CANTEIRO.max;
    const ct = custoTerreno(), tMax = (S.terreno || 0) >= TERRENO_MAX; h = `<button class="item ${!tMax && S.saldo >= ct ? 'pode' : ''}" data-terreno="1" ${tMax ? 'disabled' : ''}><canvas data-ic="mata"></canvas><span><span class="nome">Ampliar terreno</span><span class="sub">A fazenda cresce nos lados e no fundo: mais espaço para cercados e enfeites. Ampliações: ${S.terreno || 0} de ${TERRENO_MAX}.</span><span class="preco">${tMax ? 'Tamanho máximo' : `<img class="pxi mini" src="img/moeda.png" alt="">${fmt(ct)}`}</span></span></button>` + `<button class="item ${!cheio && S.saldo >= cst ? 'pode' : ''}" data-arar="1" ${cheio ? 'disabled' : ''}><canvas data-ic="rabanete"></canvas><span><span class="nome">Arar canteiro</span><span class="sub">Mais terra para plantar. Você tem ${S.qtdCanteiros} canteiros em ${Math.ceil(S.qtdCanteiros / 16)} talhão(ões); a roça cresce sem limite.</span></span><span class="preco"><img class="pxi mini" src="img/moeda.png" alt="">${cheio ? '—' : fmt(cst)}</span></button>` +
      E.SEMENTES.map(s => `<div class="item" style="${nivel() >= s.nivel ? '' : 'opacity:.5'}"><canvas data-ic="${s.id}"></canvas><span><span class="nome">${s.nome}</span><span class="sub">${nivel() >= s.nivel ? `${fmtT(s.tempo / velCresc())} · semente ${fmt(custoSemente(s))} · colhe ~${fmt(recompSemente(s))}. ${s.desc}` : `Libera no nível ${s.nivel}`}</span></span></div>`).join('');
  } else if (aba === 'evol') {
    h = `<p class="dica">São 50 níveis. Cabem 10 de cada bicho por nível: comprou 10, evolui para abrir mais 10. No nível 50 os bichos não têm limite. Cada nível multiplica a produção por 1,6. A cada 7 níveis a construção muda de cara e cresce: precisa de espaço livre em volta. Na virada de safra tudo volta ao nível 1.</p>` + Object.keys(EVOL).filter(evolVisivel).map(z => { const n = nivelEvol(z), cst = custoEvol(z), max = n >= maxEvolDe(z), muda = !max && (EVOL[z].veiculo || faixaEvol(n + 1) > faixaEvol(n)); return `<button class="item ${!max && S.saldo >= cst ? 'pode' : ''}" data-evol="${z}"><canvas data-ic="${icEvol(z, n)}"></canvas><span><span class="nome">${nomeEvol(z, n)} <b class="estrelas">${txtNivel(z, n)}</b></span><span class="sub">${max ? 'Nível máximo.' : `${muda ? 'Vira ' + nomeEvol(z, n + 1) + ' · ' : ''}${EVOL[z].veiculo ? 'feira rende x2' : 'produção x1,6 · ' + txtCap(n + 1) + (muda ? ' · cresce' : '')}`}</span>${max ? '' : `<span class="preco"><img class="pxi mini" src="img/moeda.png" alt="">${fmt(cst)}</span>`}</span></button>`; }).join('');
  } else if (aba === 'deco') {
    h = `<p class="dica">Cada enfeite dá +1% de produção (até ${MAX_BONUS_DECO}%). Depois de comprar, toque em Obras para mudar de lugar.</p>` + DECOS.filter(d => (d.id !== 'cruzador' || libCruza()) && (d.id !== 'lago' || podeLago())).map(d => { const cst = custoDeco(d), n = S.decos.filter(x => x.t === d.id).length; return `<button class="item ${S.saldo >= cst ? 'pode' : ''}" data-deco="${d.id}"><canvas data-ic="${d.ic}"></canvas><span><span class="nome">${d.nome}</span><span class="sub">${d.dica || 'Enfeite para a fazenda.'} +1% de produção.</span><span class="preco"><img class="pxi mini" src="img/moeda.png" alt="">${fmt(cst)}</span></span><span class="qtd">${n}</span></button>`; }).join('');
  } else {
    const l = melhoriasDisponiveis();
    const vm = Object.fromEntries(l.map(m => [m.id, valorMelhoria(m.id, m.custo)])); const bm = l.filter(m => isFinite(vm[m.id].paga)).sort((x, y) => vm[x.id].paga - vm[y.id].paga); const mm = bm.length > 1 ? bm[0].id : null;
    const nd = (() => { let sd = S.saldo, n = 0; for (const m of [...l].sort((x, y) => x.custo - y.custo)) if (sd >= m.custo) { sd -= m.custo; n++; } return n; })();
    h = (nd > 1 ? `<button class="grande todas" data-todas="1">Comprar as ${nd} que dá</button>` : '') + (l.length ? l.map(m => `<button class="item ${S.saldo >= m.custo ? 'pode' : ''}" data-m="${m.id}"><canvas data-ic="${m.icone}"></canvas><span><span class="nome">${m.nome}</span><span class="sub">${m.desc}</span><span class="valor">${mm === m.id ? '<b class="melhor">Melhor compra</b>' : ''}${vm[m.id].txt}</span><span class="preco"><img class="pxi mini" src="img/moeda.png" alt="">${fmt(m.custo)}</span></span></button>`).join('')
      : '<p class="vazio">Nenhuma melhoria agora. Novas melhorias aparecem quando você tem 1, 5, 25, 50 e 100 de cada bicho ou construção, e conforme você toca mais na fazenda.</p>');
  }
  if (el._h !== h) { el.innerHTML = h; el._h = h; el.querySelectorAll('canvas[data-ic]').forEach(k => icone(k, k.dataset.ic, !!k.dataset.sil)); }
  $('lote').style.display = aba === 'prod' ? 'flex' : 'none';
}
function ceu() { const el = document.getElementById('ceu'); if (!el) return; const u = (Date.now() / 1000 % CICLO) / CICLO; const noiteJa = u >= .66 && u < .92; el.classList.toggle('noite', noiteJa);
  const falta = Math.round(((noiteJa ? .92 : (u < .66 ? .66 : 1.66)) - u) * CICLO); const mm = Math.floor(falta / 60) + ':' + String(falta % 60).padStart(2, '0');
  const txt = noiteJa ? `Noite · vaga-lumes · dia em ${mm}` : `Noite em ${mm}`; if (el.lastChild.textContent !== txt) el.lastChild.textContent = txt; }
const anunciadas = new Set();
function anunciaSementes() { const v = vistas(), nv = nivel(); const novas = E.SEMENTES.filter(x => !x.mutante && x.id !== 'rabanete' && nv >= x.nivel && !v.includes(x.id) && x.id !== S.ultSemente && !anunciadas.has(x.id)); if (!novas.length) return; novas.forEach(x => anunciadas.add(x.id));
  const nomes = novas.map(x => x.nome); avisoLongo(`${nomes.length > 1 ? nomes.slice(0, -1).join(', ') + ' e ' + nomes.at(-1) + ' liberados' : nomes[0] + ' liberado'}! Toque na sementinha embaixo do seu nível para trocar.`); }
function avisoLongo(txt) { aviso(txt, true); }
function contadores() { ceu(); anunciaSementes();
  const n = melhoriasDisponiveis().filter(m => S.saldo >= m.custo).length;
  $('contMelh').textContent = n ? `(${n})` : ''; { const ne = Object.keys(EVOL).filter(z => evolVisivel(z) && S.saldo >= custoEvol(z)).length; $('contEvol').textContent = ne || ''; }
  const podeProd = E.PRODUTORES.some(p => S.saldo >= custoProd(p, 1) && (S.possui[p.id] > 0 || S.totalVida >= p.custo * 0.4 || p.id === 'pintinho'));
  const tot = n + (podeProd ? 1 : 0); $('contLoja').hidden = !tot; $('contLoja').textContent = '!';
  $('contProntos').hidden = !prontos; $('contProntos').textContent = prontos; $('btColher').classList.toggle('chama', prontos > 0);
  { let vaz = 0; for (let i = 0; i < S.qtdCanteiros; i++) if (estadoCanteiro(i).vazio) vaz++; const se = semente(S.ultSemente); { const v = vistas(); if ($('icTroca').dataset.s !== se.id) { $('icTroca').src = `img/${se.id}.png`; $('icTroca').dataset.s = se.id; } $('btTroca').hidden = E.SEMENTES.filter(x => nivel() >= x.nivel).length < 2; $('btTroca').classList.toggle('novo', E.SEMENTES.some(x => nivel() >= x.nivel && x.id !== 'rabanete' && !v.includes(x.id))); }
    $('btPlantar').classList.toggle('chama', vaz > 0 && S.saldo >= custoSemente(se) && nivel() >= se.nivel); }
  { const se = semente(S.ultSemente); if ($('icPlantar').dataset.s !== se.id) { $('icPlantar').dataset.s = se.id; $('icPlantar').src = 'img/' + se.id + '.png'; $('txtPlantar').textContent = 'Plantar ' + se.nome.toLowerCase(); } }
}
$('btLoja').onclick = () => { $('dlgLoja').showModal(); $('lista')._h = ''; desenhaLista(); };
$('lista').addEventListener('click', ev => {
  const bp = ev.target.closest('[data-p]'), bm = ev.target.closest('[data-m]'), ba = ev.target.closest('[data-arar]');
  { const bc = ev.target.closest('[data-constr]'); if (bc) { if (construir(bc.dataset.constr)) $('dlgLoja').close(); else { som('erro'); aviso(`Construir custa ${fmt(custoConstr(bc.dataset.constr))}`); } return; } }
  { const be = ev.target.closest('[data-evol]'); if (be) { abreEvol(be.dataset.evol); return; } }
  if (bp) { const p = E.PRODUTORES.find(x => x.id === bp.dataset.p), nq = nLote(p), cst = custoProd(p, nq); if (S.saldo >= cst) { const antes = S.possui[p.id]; S.saldo -= cst; S.possui[p.id] += nq; som('compra'); montaBichos(true); if (antes === 0 && cercadoDe(p.id)) { const B = caixaZona(cercadoDe(p.id)); for (let k = 0; k < 6; k++) brotar.push([B.x0 + Math.random() * (B.x1 - B.x0), B.y0 + Math.random() * (B.y1 - B.y0)]); aviso(`${ZONAS[cercadoDe(p.id)].nome} construído!`); } const pos = ZONA_DE[p.id] ? itensZona(ZONA_DE[p.id]) : null; if (pos && p.id !== 'trator') for (let k = antes; k < Math.min(S.possui[p.id], LIMITE[p.id]); k++) brotar.push(pos[k]); } }
  else if (bm) { const m = melhoriasDisponiveis().find(x => x.id === bm.dataset.m); if (m && S.saldo >= m.custo) { S.saldo -= m.custo; S.melhorias.push(m.id); som('compra'); aviso(m.nome + '!'); } }
  else if (ev.target.closest('[data-todas]')) { let n = 0; for (const m of melhoriasDisponiveis().sort((x, y) => x.custo - y.custo)) if (S.saldo >= m.custo) { S.saldo -= m.custo; S.melhorias.push(m.id); n++; } if (n) { som('fita'); vibra([10, 20, 10]); aviso(`${n} melhorias compradas!`); } }
  else if (ev.target.closest('[data-deco]')) compraDeco(ev.target.closest('[data-deco]').dataset.deco);
  else if (ev.target.closest('[data-terreno]')) ampliaTerreno();
  else if (ba) { $('dlgLoja').close(); entraArar(true); }
  desenhaLista();
});
document.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => { aba = b.dataset.aba; document.querySelectorAll('[data-aba]').forEach(x => x.setAttribute('aria-selected', x === b)); desenhaLista(); });
$('lote').addEventListener('click', ev => { const b = ev.target.closest('[data-n]'); if (!b) return; lote = b.dataset.n === 'max' ? 'max' : +b.dataset.n; $('lote').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); desenhaLista(); });
// os outros módulos não podem trocar um valor importado: trocam por aqui
function poeLote(v) { return (lote = v); }
export { melhoriasDisponiveis, lote, nLote, desenhaLista, avisoLongo, contadores, poeLote };
