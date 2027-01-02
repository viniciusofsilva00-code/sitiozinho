// Roça na tela: colher e plantar nos canteiros (com aviso, som e efeito), botões Colher tudo e Plantar e a escolha de sementes.
import { ECON as E } from '../regras/economia.js';
import * as Ro from '../regras/roca.js';
import * as Col from '../regras/colheita.js';
import { semente, MUTANTES } from '../regras/roca.js';
import { icone, $, S, nivel, tempoPlanta, custoSemente, nivelPlanta, recompSemente, sementesDisponiveis, estadoCanteiro, capPaiol, ocupadoPaiol, podeBotaoRoca, fmt, fmtT, som, vibra, aviso, campo, zoom, proj, poofs, pulos, faisca, voo, voar, flutua, avisoLongo, contadores, pedeMaquina, avisaDivida, avisaReceita } from '../modulos.js';
// ---------- canteiros ----------
// adubos: 4 por planta, cada um divide o tempo por 2; pedem nível da planta e custam N colheitas dela; nunca abaixo de 5 s
const ADUBO_NOME = ['Esterco curtido', 'Adubo de minhoca', 'Compostagem', 'Adubo da vó'];
// cruzamento: plantar num canteiro vazio entre (4 lados) duas plantas diferentes pode gerar a mutante daquele par
function vizinhos(i) { const p0 = campo(i), out = []; for (let j = 0; j < S.qtdCanteiros; j++) { if (j === i) continue; const q = campo(j); if (Math.abs(q[0] - p0[0]) + Math.abs(q[1] - p0[1]) === 1) out.push(j); } return out; }
let mutForcada = -1; const forcaMutacao = i => { mutForcada = i; };
// a regra (regras/colheita.js) colhe e guarda; aqui ficam o aviso, o som e os efeitos
function colher(i, silencioso) {
  const r = Col.colher(S, i, Date.now(), Math.random); if (!r) return 0;
  if (r.cheio) { if (!silencioso) { aviso('Paiol cheio! Venda, cozinhe ou amplie o paiol.'); som('erro'); } return 0; }
  const { s, q, vendeu } = r;
  if (r.subiu) { const [x, y] = campo(i); flutua(x, y, `${s.nome} nível ${r.subiu}!`, '#9be26a', 60); }
  if (r.divida) avisaDivida(); if (r.receita) avisaReceita(r.receita);
  const [x, y] = campo(i); pulos.push({ wx: x, wy: y, id: s.id, t: 0 });
  if (vendeu) { if (!silencioso) flutua(x, y, '+' + fmt(vendeu), '#ffe14d', 40); voar(x, y, voo.length * 0.035); }
  else { if (!silencioso) { flutua(x, y, `+${q} ${s.nome.toLowerCase()}`, '#c9f29b', 40); som('colhe'); } voar(x, y, silencioso ? voo.length * 0.035 : 0, 'btPaiol'); }
  return q;
}
function plantar(i, sid) {
  const r = Ro.plantar(S, i, sid, Date.now(), () => vizinhos(i), mutForcada === i ? -1 : Math.random()); if (!r) return false;
  const m = r.mutante; if (m) { mutForcada = -1;
    const [x, y] = campo(i), [px, py] = proj(x, y); faisca(px, py - 20 * zoom); faisca(px, py - 30 * zoom); poofs.push({ wx: x, wy: y, t: 0 }); som('fita'); vibra([30, 30, 60]); flutua(x, y, 'Mutação!', '#d18cff', 30);
    if (r.nova) avisoLongo(`Mutação nova: ${m.nome}! Colha e transforme em semente no paiol.`); }
  return true;
}
$('btColher').onclick = () => { if (!podeBotaoRoca('colher')) return pedeMaquina('colheitadeira'); let n = 0, esperando = 0; for (let i = 0; i < S.qtdCanteiros; i++) { if (colher(i, true)) n++; else if (estadoCanteiro(i).pronto) esperando++; } if (n) som('colhe'); if (esperando) { aviso(`${n ? `Colheu ${n}. ` : ''}Paiol cheio: ${esperando} esperando no canteiro`); if (!n) som('erro'); } else if (n) aviso(`Colheu ${n} · paiol ${ocupadoPaiol()}/${capPaiol()}`); else aviso('Nada pronto ainda'); contadores(); };
// semente liberada que o jogador ainda não viu no seletor deixa o ⇄ dourado
const vistas = () => { try { return JSON.parse(localStorage.getItem('sitiozinho.vistas') || '[]'); } catch (e) { return []; } };
$('btTroca').onclick = ev => { ev.stopPropagation(); som('toque'); localStorage.setItem('sitiozinho.vistas', JSON.stringify(E.SEMENTES.filter(x => nivel() >= x.nivel).map(x => x.id))); abreSementes(-1); };
$('btPlantar').onclick = () => { if (!podeBotaoRoca('plantar')) return pedeMaquina('plantadeira');
  const sid = S.ultSemente; let n = 0;
  for (let i = 0; i < S.qtdCanteiros; i++) if (estadoCanteiro(i).vazio && plantar(i, sid)) n++;
  if (n) { som('planta'); aviso(`Plantou ${n} de ${semente(sid).nome.toLowerCase()}`); } else if (semente(sid).mutante && !(S.sacola[sid] > 0) && [...Array(S.qtdCanteiros).keys()].some(i => estadoCanteiro(i).vazio)) { aviso(`Sem sementes de ${semente(sid).nome}. Vire colheita em semente no paiol.`); abreSementes(-1); } else if ([...Array(S.qtdCanteiros).keys()].some(i => estadoCanteiro(i).vazio)) abreSementes(-1); else aviso('Todos os canteiros estão plantados');
};
let canteiroSel = -1;
function dicaCruzas() { const temS = id => sementesDisponiveis().some(x => x.id === id), nome = id => E.SEMENTES.find(x => x.id === id).nome;
  const l = MUTANTES.filter(m => m.pais.every(temS)); if (!l.length) return '';
  return `<div class="cruzas"><h5>Cruzamentos</h5><p class="dica">Cruze na Estufa de cruzamento (Loja → Enfeites). Plantar entre duas plantas diferentes também pode dar mutante, mas é raro.</p>${l.map(m => `<div class="cruza ${(S.mutantes || []).includes(m.id) ? 'feita' : ''}"><canvas data-ic="${m.pais[0]}"></canvas>+<canvas data-ic="${m.pais[1]}"></canvas>=<canvas data-ic="${m.id}" ${(S.mutantes || []).includes(m.id) ? '' : 'data-sil="1"'}></canvas><b>${(S.mutantes || []).includes(m.id) ? m.nome : '???'}</b></div>`).join('')}</div>`; }
function abreSementes(i) {
  canteiroSel = i; const nv = nivel();
  $('listaSementes').innerHTML = (i < 0 ? `<p class="dica"><b>${[...Array(S.qtdCanteiros).keys()].some(k => estadoCanteiro(k).vazio) ? 'Plantar em todos os canteiros vazios.' : 'Escolha a semente do botão Plantar.'}</b></p>` : '') + E.SEMENTES.filter(s => !s.mutante || (S.mutantes || []).includes(s.id)).map(s => {
    const cst = custoSemente(s), sac = S.sacola[s.id] || 0, ok = s.mutante ? sac > 0 : nv >= s.nivel, pode = ok && (sac > 0 || S.saldo >= cst), falta = ok && !pode ? ` <b class="falta">Faltam ${fmt(cst - S.saldo)} moedas.</b>` : '';
    return `<button class="item ${pode ? 'pode' : ''}${s.mutante ? ' mutante' : ''}" data-s="${s.id}" ${ok ? '' : 'disabled'}><canvas data-ic="${s.id}"></canvas><span><span class="nome">${s.nome}${s.id === S.ultSemente ? ' <small class="tag">atual</small>' : ''}</span><span class="sub">${ok ? `<small class="tag nv">Nv ${nivelPlanta(s.id)}</small>${s.mutante ? ' <small class="tag mut">mutante</small>' : ''} ${fmtT(tempoPlanta(s))} · colhe ~${fmt(recompSemente(s))}. ${s.desc}${falta}` : s.mutante ? 'Sem sementes. Colha e vire semente no paiol, ou cruze na estufa.' : `Libera no nível ${s.nivel}`}</span><span class="preco">${sac > 0 ? `<small class="tag">${fmt(sac)} guardadas</small>` : s.mutante ? '<small class="tag mut">não vende</small>' : `<img class="pxi mini" src="img/moeda.png" alt="">${fmt(cst)}`}</span></span></button>`;
  }).join('') + dicaCruzas();
  $('listaSementes').querySelectorAll('canvas[data-ic]').forEach(k => icone(k, k.dataset.ic, !!k.dataset.sil));
  $('dlgSemente').showModal();
}
$('listaSementes').addEventListener('click', ev => {
  const b = ev.target.closest('[data-s]'); if (!b || b.disabled) return;
  const sid = b.dataset.s; let n = 0;
  if (canteiroSel >= 0) n = plantar(canteiroSel, sid) ? 1 : 0;
  else for (let i = 0; i < S.qtdCanteiros; i++) if (estadoCanteiro(i).vazio && plantar(i, sid)) n++;
  S.ultSemente = sid; if (n) som('planta'); else if (!(S.sacola[sid] > 0) && S.saldo < custoSemente(semente(sid))) aviso(`${semente(sid).nome} escolhido. Planta quando juntar ${fmt(custoSemente(semente(sid)))} moedas.`); else if (canteiroSel < 0) aviso(`${semente(sid).nome} escolhido para Plantar`);
  $('dlgSemente').close(); contadores();
});
export { ADUBO_NOME, vizinhos, forcaMutacao, colher, plantar, vistas, abreSementes };
