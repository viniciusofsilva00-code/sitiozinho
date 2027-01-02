// Cozinha e feira: receitas e fogão, caminhão da feira, botões extras e o desenho do caminhão.
import { ECON as E } from '../regras/economia.js';
import { FEIRA_ATIVA } from '../regras/liberacao.js';
import { RECEITAS } from '../dados/receitas.js';
import { VIAGENS } from '../dados/feira.js';
import * as Coz from '../regras/cozinha.js';
import * as Fe from '../regras/feira.js';
import { $, S, progressoVirada, porSegSemBuff, liberado, sprEvol, fmt, fmtT, som, aviso, MUNDO, c, proj, alvos, joaninha, soltaJoaninha, tempo, avisoLongo, salvar, botaoPaiol, avisaDivida, comS } from '../modulos.js';
// ---------- lições 6 a 10: cozinha, feira, chuva de frutas, desafios, fases da casa e herança ----------
// Cozinha: colheitas vão para a despensa e viram receitas com efeito.
// receitas em dados/receitas.js e regras em regras/cozinha.js; aqui ficam os avisos e a tela
const fogaoFalta = () => Coz.fogaoFalta(S, Date.now());
function guardaNoPaiol(id, q = 1) { const r = Coz.guardaNoPaiol(S, id, q); if (r) avisaReceita(r); }
function avisaReceita(r) { aviso(`Dá para fazer ${r.nome} na Cozinha!`); }
const qRec = r => Coz.qRec(S, r);
const receitaPronta = () => Coz.receitaPronta(S, Date.now());
function abreCozinha() {
  const fria = fogaoFalta(), mm = Math.floor(fria / 60), ss = String(Math.floor(fria % 60)).padStart(2, '0');
  $('listaCozinha').innerHTML = `<p class="dica">${fria > 0 ? `<b>O fogão está esfriando: ${mm}:${ss}.</b> ` : ''}Depois de cada receita o fogão descansa 10 minutos.</p>` + RECEITAS.map(r => { const tem_ = S.paiol[r.s] || 0, q = qRec(r), ok = tem_ >= q && fria <= 0, sem = E.SEMENTES.find(x => x.id === r.s);
    return `<button class="item ${ok ? 'pode' : ''}" data-rec="${r.id}" ${ok ? '' : 'disabled'}><img class="tipo-ic" src="img/${r.s}.png" alt=""><span><span class="nome">${r.nome}</span><span class="sub">${r.desc}</span><span class="marco"><span class="prog"><i style="width:${Math.min(100, tem_ / q * 100)}%"></i></span><small>${Math.min(tem_, q)}/${q} ${sem ? sem.nome.toLowerCase() : r.s}</small></span></span></button>`; }).join('');
  $('dlgCozinha').showModal();
}
function cozinhar(id) {
  const k = Coz.cozinhar(S, id, Date.now()); if (!k) return false; const r = k.r; som('fita');
  if (r.id === 'salada') { const { n, p } = k; aviso(`${r.nome}: ${n} canteiro${n === 1 ? '' : 's'} adiantado${n === 1 ? '' : 's'} 5 min` + (p ? `, ${p} pronto${p === 1 ? '' : 's'}!` : '')); }
  if (r.id === 'pamonha2') aviso(r.nome + '! Produção x3');
  if (r.id === 'doce') aviso(r.nome + '! Toque x20');
  if (r.id === 'oleo') { if (k.divida) avisaDivida(); aviso(`${r.nome} vendido: +${fmt(k.valor)}`); }
  if (r.id === 'licor') { soltaJoaninha(); joaninha.ouro = true; aviso(r.nome + '! Olha a joaninha dourada!'); }
  salvar(); return true;
}
$('listaCozinha').addEventListener('click', ev => { const b = ev.target.closest('[data-rec]'); if (b && cozinhar(b.dataset.rec)) { $('dlgCozinha').close(); } });
$('btCozinha').onclick = () => { $('dlgPaiol').close(); abreCozinha(); };

// Caminhão da feira: sai vazio, volta com a venda. Conta o tempo real, mesmo com o jogo fechado (viagens em dados/feira.js, regras em regras/feira.js).
function abreFeira() {
  const k = S.caminhao;
  if (k && Date.now() >= k.volta) return recebeFeira();
  $('listaFeira').innerHTML = k ? `<p class="dica">O caminhão está na ${VIAGENS[k.v].nome}. Volta em <b>${fmtTempo((k.volta - Date.now()) / 1000)}</b> com cerca de <b>${fmt(k.valor)}</b>.</p>`
    : VIAGENS.map((v, i) => `<button class="item pode" data-via="${i}"><img class="tipo-ic" src="img/caminhao.png" alt=""><span><span class="nome">${v.nome}</span><span class="sub">Volta em ${fmtTempo(tempoFeira(v) / 1000)} com ${fmt((porSegSemBuff() * v.min * 60 * v.fr + 50) * multFeira())}. Às vezes traz uma cesta extra.</span></span></button>`).join('');
  $('dlgFeira').showModal();
}
const multFeira = comS(Fe.multFeira), tempoFeira = comS(Fe.tempoFeira);
function mandaFeira(i) { som('caminhao'); const v = Fe.mandaFeira(S, i, Date.now()); salvar(); som('compra'); aviso(`Caminhão saiu para a ${v.nome}!`); }
function recebeFeira() {
  const k = Fe.recebeFeira(S, Date.now(), Math.random); if (!k) return; if (k.divida) avisaDivida(); som('fita');
  som('caminhao'); avisoLongo(`O caminhão voltou da feira: +${fmt(k.valor)}${k.cesta ? ' (veio cesta extra: valor em dobro!)' : ''}`); salvar();
}
$('listaFeira').addEventListener('click', ev => { const b = ev.target.closest('[data-via]'); if (b) { mandaFeira(+b.dataset.via); $('dlgFeira').close(); } });
$('btFeira').onclick = abreFeira;
// botões da Cozinha e da Feira: mostram quando há algo pronto
// quanto falta para a próxima semente de ouro (indicador da virada de safra)
// total de moedas na vida em que sai a próxima semente de ouro (a mesma conta do menu e do botão lateral)
function botoesExtras() {
  { const v = progressoVirada(), mostra = v.g >= 1 || S.renascimentos > 0 || S.totalVida >= E.PRESTIGIO_DIV * 0.05; $('btVirada').hidden = !mostra;
    if (mostra) { $('btVirada').classList.toggle('alerta', v.g >= 1); $('txtVirada').textContent = v.g >= 1 ? `+${fmt(v.g)} prontas` : `Próxima ${Math.floor(v.pct * 100)}%`; $('barVirada').style.width = (v.pct * 100).toFixed(1) + '%'; $('btVirada').title = 'Sementes de ouro para a virada de safra'; } }
  const k = S.caminhao, volta = k && Date.now() >= k.volta;
  $('btFeira').classList.toggle('alerta', !k || volta); $('txtFeira').textContent = !k ? 'Feira' : volta ? 'Voltou!' : fmtT((k.volta - Date.now()) / 1000);
  $('btCozinha').classList.toggle('alerta', receitaPronta());
  botaoPaiol();
}
// caminhão estacionado no fim da estrada (some quando está na feira)
function desenhaCaminhao(itens, s) { if (!FEIRA_ATIVA || !liberado('feira')) return;
  const k = S.caminhao, ag = Date.now(), P0 = 16.4, P1 = MUNDO ? MUNDO.x1 - 2 : 46, Y = 5.5, T = 5000; let x = P0, vira = false, anda = false;
  if (k) { const saiu = k.saiu || (k.volta - 600000);
    if (ag - saiu < T) { const u = (ag - saiu) / T; x = P0 + (P1 - P0) * u * u; anda = true; }            // saindo: acelera pela estrada
    else if (ag < k.volta - T) return;                                                                     // na feira
    else if (ag < k.volta) { const u = (k.volta - ag) / T; x = P0 + (P1 - P0) * u * u; vira = true; anda = true; } } // voltando: freia até a porteira
  const volta = k && ag >= k.volta;
  if (anda && Math.random() < 0.5) poeira.push({ x: x + (vira ? 0.7 : -0.7), y: Y + 0.2, t: 0 });
  itens.push({ d: x + Y, f: () => { const [px, py0] = proj(x, Y), py = py0 - (anda ? Math.abs(Math.sin(tempo * 18)) * 2 * s : 0);
    c.fillStyle = 'rgba(20,40,10,.22)'; c.beginPath(); c.ellipse(px, py0, 22 * s, 10 * s, 0, 0, 7); c.fill(); DES.spr(c, sprEvol('feira'), px, py, s, 1, vira);
    if (!anda) alvos.push({ x0: px - 34 * s, x1: px + 34 * s, y0: py - 56 * s, y1: py + 10 * s, tipo: 'caminhao' });
    if (volta) { const b = Math.sin(tempo * 5) * 3 * s; c.font = `800 ${22 * s}px "Baloo 2", Nunito`; c.textAlign = 'center'; c.lineWidth = 4 * s; c.strokeStyle = '#3b2412'; c.fillStyle = '#ffe14d'; c.strokeText('$', px, py - 62 * s + b); c.fillText('$', px, py - 62 * s + b); } } });
  for (const p of poeira) itens.push({ d: p.x + p.y - 0.1, f: () => { const [px, py] = proj(p.x, p.y); c.globalAlpha = 0.45 * (1 - p.t); c.fillStyle = '#e8d4a8'; const r = (4 + p.t * 10) * s; c.fillRect(px - r / 2, py - r - p.t * 12 * s, r, r); c.globalAlpha = 1; } });
}
let poeira = [];

function fmtTempo(seg) { seg = Math.max(0, Math.round(seg)); const h = Math.floor(seg / 3600), m = Math.floor(seg % 3600 / 60), s2 = seg % 60; return h ? `${h} h${m ? ' ' + m + ' min' : ''}` : m ? `${m} min${s2 && m < 10 ? ' ' + s2 + ' s' : ''}` : `${s2} s`; }
// os outros módulos não podem trocar um valor importado: trocam por aqui
function poePoeira(v) { return (poeira = v); }
export { RECEITAS, guardaNoPaiol, avisaReceita, receitaPronta, cozinhar, VIAGENS, abreFeira, multFeira, mandaFeira, recebeFeira, botoesExtras, desenhaCaminhao, poeira, poePoeira };
