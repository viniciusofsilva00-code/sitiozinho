// Pesca: lago, iscas, fisgar na hora certa e o desenho da pesca.
import { PEIXES, PEIXE_ID, ISCAS } from '../dados/frutas.js';
import * as Ob from '../regras/obras.js';
import { PESC_INT } from '../dados/equilibrio.js';
import { icone, $, S, comS, tem, capPaiol, ocupadoPaiol, precoVenda, janelaPesca, sorteiaPeixe, nivelPescador, fmt, ganhar, som, vibra, avisoLongo, guardaNoPaiol } from '../modulos.js';
// ---------- pesca: lago, fisgar na hora certa, iscas do paiol, peixes no paiol e o Pescador ----------
const podeLago = () => tem('lib_pesca');
const temLago = comS(Ob.temLago);
function guardaPeixe(id, q) { const livre = Math.max(0, capPaiol() - ocupadoPaiol()), g = Math.min(q, livre), sobra = q - g; if (g) guardaNoPaiol(id, g); if (sobra) ganhar(sobra * precoVenda(id) * 0.5);
  S.peixes = (S.peixes || 0) + q; if (!(S.albumP || []).includes(id)) S.albumP = [...(S.albumP || []), id]; }
let pesca = null;
// lança a linha; `morde` é quando o peixe morde (padrão: daqui a 1,5 a 4 s). Isca do paiol é gasta na hora.
function lanca(isca, morde) { const I = ISCAS[isca] || ISCAS.nada;
  if (I.gasta) { if ((S.paiol[I.gasta] || 0) < 1) return false; if (!(tem('pe_isca') && Math.random() < 0.3)) { S.paiol[I.gasta]--; if (!S.paiol[I.gasta]) delete S.paiol[I.gasta]; } }
  pesca = { isca, r: I.r, morde: morde != null ? morde : Date.now() + 1500 + Math.random() * 2500, avisou: false }; return true; }
function puxarEm(agora) { if (!pesca) return null; const P = pesca; pesca = null;
  if (agora < P.morde) return 'cedo'; if (agora > P.morde + janelaPesca() * 1000) return 'escapou';
  const id = sorteiaPeixe(P.r, Math.random()), q = tem('pe_rede') && Math.random() < 0.25 ? 2 : 1; guardaPeixe(id, q); return id; }
let iscaSel = 'nada';
function abrePesca() {
  const L = $('iscas'); L.innerHTML = Object.entries(ISCAS).map(([id, I]) => { const q = I.gasta ? (S.paiol[I.gasta] || 0) : Infinity;
    return `<button class="isca${iscaSel === id ? ' at' : ''}" data-isca="${id}" ${q < 1 ? 'disabled' : ''}>${I.gasta ? `<canvas data-ic="${I.gasta}"></canvas>` : '<span class="sem">—</span>'}<small>${I.nome}${I.gasta ? ` (${fmt(q)})` : ''}</small></button>`; }).join('');
  L.querySelectorAll('canvas[data-ic]').forEach(k => icone(k, k.dataset.ic));
  $('pescaInfo').innerHTML = `Peixes pescados: <b>${fmt(S.peixes || 0)}</b>. Isca de milho ou jabuticaba (do paiol) atrai peixes mais raros.${nivelPescador() ? ` O Pescador pesca sozinho a cada ${Math.round(PESC_INT[nivelPescador() - 1] * (tem('pe_ligeiro') ? 0.5 : 1))} s.` : ' Contrate o Pescador em Funcionários para pescar sozinho.'}`;
  desenhaPesca(); if (!$('dlgPesca').open) $('dlgPesca').showModal(); }
function desenhaPesca() { const ag = Date.now(), b = $('boia'), m = $('pescaMsg'), bt = $('btPescar');
  if (!pesca) { b.className = 'boia parada'; bt.textContent = 'Lançar a linha'; bt.classList.remove('puxa'); return; }
  const j = janelaPesca() * 1000;
  if (ag < pesca.morde) { b.className = 'boia espera'; m.textContent = 'Espere o peixe morder…'; bt.textContent = 'Puxar!'; bt.classList.remove('puxa'); }
  else if (ag <= pesca.morde + j) { b.className = 'boia mordeu'; m.textContent = 'Mordeu! Puxa!'; bt.textContent = 'Puxar!'; bt.classList.add('puxa'); if (!pesca.avisou) { pesca.avisou = true; vibra([40, 30, 40]); som('toque'); } }
  else { pesca = null; m.textContent = 'Escapou! Puxe logo que a boia afundar.'; som('erro'); desenhaPesca(); } }
setInterval(() => { if ($('dlgPesca').open) desenhaPesca(); }, 50);
$('iscas').addEventListener('click', ev => { const b = ev.target.closest('[data-isca]'); if (!b || b.disabled || pesca) return; iscaSel = b.dataset.isca; som('toque'); abrePesca(); });
$('btPescar').onclick = () => { const m = $('pescaMsg');
  if (!pesca) { if (!lanca(iscaSel)) { som('erro'); m.textContent = 'Acabou essa isca no paiol.'; iscaSel = 'nada'; abrePesca(); return; } som('planta'); m.textContent = 'Linha na água…'; abrePesca(); return; }
  const r = puxarEm(Date.now());
  if (r === 'cedo') { som('erro'); m.textContent = 'Cedo demais! O peixe fugiu.'; }
  else if (r === 'escapou') { som('erro'); m.textContent = 'Escapou! Puxe logo que a boia afundar.'; }
  else if (r) { const x = PEIXE_ID[r]; som('fita'); vibra(20); m.innerHTML = `Pegou: <b>${x.nome}</b>! Vale ${fmt(precoVenda(r))} no paiol.`; if (PEIXES.indexOf(x) >= 4) avisoLongo(`Peixe raro: ${x.nome}!`); }
  abrePesca(); };
export { podeLago, temLago, guardaPeixe, lanca, puxarEm, abrePesca };
