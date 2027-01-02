// Buffs com tempo e a joaninha: quando aparece, o voo e o que ela dá.
import { esc } from './esc.js';
import * as Bu from '../regras/buffs.js';
import * as Jo from '../regras/joaninha.js';
import { $, S, fmt, fmtT, som, aviso, W, joaninha, moedasCai, avisoLongo, cardEncomenda, poeJoaninha, avisaDivida } from '../modulos.js';
// ---------- buffs ----------
function addBuff(b) { Bu.addBuff(S, b); }
function desenhaBuffs() { const ag = Date.now(); let h; const ic = { 'sol-g': 'girassol', pamonha: 'milho', 'sol-j': 'joaninha', mutirao: 'joaninha', ouro: 'joaninha', adubo: 'broto', freguesia: 'i_cesto' }; h = S.buffs.map(b => `<span class="buff" title="${esc(b.nome)}"><img class="pxi" src="img/${ic[b.id] || 'moeda'}.png" alt=""><span class="bn">${esc(b.nome)}</span><span class="bc">${esc((String(b.nome).match(/x\d+/) || [''])[0])}</span> · ${fmtT((b.fim - ag) / 1000)}</span>`).join(''); h = cardEncomenda() + h; if ($('buffs')._h !== h) { $('buffs').innerHTML = h; $('buffs')._h = h; } }

// ---------- joaninha ----------
let proxJoaninha = Date.now() + 25000;
function agendaJoaninha() { proxJoaninha = Jo.proximaJoaninha(S, Date.now(), Math.random); }
function soltaJoaninha() { poeJoaninha(Jo.novaJoaninha(S, Math.random)); som('joaninha'); }
// a regra (regras/joaninha.js) sorteia e aplica o efeito; aqui ficam o som, o aviso e a chuva de moedas
function pegaJoaninha(forcar) {
  const ouro = forcar === 'ouro' || (!forcar && joaninha && joaninha.ouro);
  som('joaninha'); poeJoaninha(null);
  const { e, valor, n, fim, divida } = Jo.pegaJoaninha(S, forcar, ouro, Date.now(), Math.random); if (divida) avisaDivida();
  if (e.id === 'ouro') { avisoLongo(`Joaninha dourada! +${fmt(valor)} e produção x15`); return; }
  if (e.id === 'adubo') { aviso(n ? `${e.nome} ${n} canteiro${n > 1 ? 's' : ''} pronto${n > 1 ? 's' : ''}!` : `${e.nome} Plante e tudo cresce na hora!`); return; }
  if (e.id === 'farta') aviso(`${e.nome} +${fmt(valor)}`);
  else if (e.id === 'sol') aviso(e.nome + ' Produção x7');
  else if (e.id === 'mutirao') aviso(e.nome + ' Toque x30: toque nos bichos!');
  else { aviso(e.nome + ' Pegue as moedas!'); const solta = () => { if (Date.now() > fim) return; moedasCai.push({ x: 20 + Math.random() * (W - 40), y: -20, vy: 120 + Math.random() * 80 }); setTimeout(solta, 280); }; solta(); }
}
export { addBuff, desenhaBuffs, proxJoaninha, agendaJoaninha, soltaJoaninha, pegaJoaninha };
