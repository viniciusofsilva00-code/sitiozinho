// Lições dos clickers na tela: marcos, encomendas, álbum de joaninhas, tipo de sítio e liberações.
import { ECON as E } from '../regras/economia.js';
import { ARVORE as A } from '../regras/arvore.js';
import { esc } from './esc.js';
import * as En from '../regras/encomendas.js';
import { ENC } from '../regras/encomendas.js';
import { DESAFIOS } from '../dados/desafios.js';
import { MUTANTES } from '../regras/roca.js';
import { TIPOS } from '../dados/tipos.js';
import * as Li from '../regras/liberacao.js';
import { LIBERA, FEIRA_ATIVA } from '../regras/liberacao.js';
import { FITAS } from '../regras/fitas.js';
import { $, S, temM, liberado, fmt, fmtT, som, vibra, aviso, avisoLongo, salvar, RECEITAS, perguntaDesafio, CARTAS, avisaDivida } from '../modulos.js';
// ---------- lições dos melhores clickers ----------
// marcos (AdVenture Capitalist): avisa quando um bicho chega no próximo marco
const marcoVisto = {};
function checaMarcos() { for (const p of E.PRODUTORES) { const n = S.possui[p.id], q = [...E.MARCOS].reverse().find(x => x <= n) || 0; if (marcoVisto[p.id] === undefined) { marcoVisto[p.id] = q; continue; } if (q > marcoVisto[p.id]) { marcoVisto[p.id] = q; if (!temM(`${p.id}:${E.MARCOS.indexOf(q)}`)) avisoLongo(`${n} ${p.nome.toLowerCase()}${n > 1 ? 's' : ''}! Melhoria x2 liberada na Loja.`); } if (n > 0 && !S.albumP.includes(p.id)) S.albumP.push(p.id); } }

// encomendas da cidade (Egg, Inc.): meta, prazo e prêmio em regras/encomendas.js; aqui fica o texto de cada tipo
const TXT_ENC = { toque: a => `Toque ${a} vezes`, colher: a => `Colha ${a} canteiros`, comprar: a => `Compre ${a} bichos ou construções`, joaninha: () => 'Pegue uma joaninha', ganhar: a => `Junte ${fmt(a)} moedas` };
function novaEncomenda(tipo, alvo) { En.novaEncomenda(S, Date.now(), Math.random, tipo, alvo); }
function checaEncomenda() {
  const r = En.checaEncomenda(S, Date.now(), Math.random); if (!r) return;
  if (r.entregue) {
    if (r.divida) avisaDivida(); som('fita');
    avisoLongo(`Encomenda entregue! +${fmt(r.entregue)}`);
    if (r.freguesia) setTimeout(() => avisoLongo('5 encomendas! Freguesia fiel: produção x2 por 5 min'), 1500);
  } else if (r.venceu) aviso('A encomenda venceu. Outra chega em 1 min.');
}
function cardEncomenda() { const e = S.enc; if (!e) return ''; const feito = Math.min(e.alvo, En.feitoEncomenda(S)), pct = Math.round(feito / e.alvo * 100);
  return `<span class="buff enc"><img class="pxi" src="img/i_cesto.png" alt=""><span><b>Encomenda:</b> ${esc(TXT_ENC[e.tipo](e.alvo))} <small>· ${esc(e.tipo === 'ganhar' ? pct + '%' : feito + '/' + e.alvo)} · ${fmtT(Math.max(0, (e.fim - Date.now()) / 1000))}</small><span class="prog"><i style="width:${pct}%"></i></span></span></span>`; }

// álbum do sítio (Melvor Idle): coleção com porcentagem
const JOANINHAS_ALBUM = [['farta', 'Safra farta'], ['sol', 'Sol forte'], ['mutirao', 'Mutirão'], ['chuva', 'Chuva de moedas'], ['adubo', 'Adubo mágico'], ['ouro', 'Joaninha dourada']];
function htmlAlbum() {
  const grupos = [
    ['Bichos e construções', E.PRODUTORES.map(p => [p.id, p.nome, S.albumP.includes(p.id) || S.possui[p.id] > 0])],
    ['Colheitas', E.SEMENTES.filter(x => !x.mutante).map(x => [x.id, x.nome, S.albumS.includes(x.id)])],
    ['Mutantes', MUTANTES.map(x => [x.id, x.nome, (S.mutantes || []).includes(x.id)])],
    ['Joaninhas', JOANINHAS_ALBUM.map(([id, n]) => ['joaninha', n, S.tiposJoaninha.includes(id), id === 'ouro'])],
    ['Receitas da vó', RECEITAS.map(r => [r.s, r.nome, S.albumR.includes(r.id)])],
  ];
  const itens = grupos.flatMap(g => g[1]); const tot = itens.length + FITAS.length + A.GALHOS.length + DESAFIOS.length + CARTAS.length;
  const tem_ = itens.filter(x => x[2]).length + S.fitas.length + S.arvore.length + S.desafiosFeitos.length + (S.cartas || []).length; const pct = Math.floor(tem_ / tot * 100);
  return `<h3 style="margin-top:14px">Álbum do Sítio <span class="alb-pct">${pct}%</span></h3><span class="prog grande-b"><i style="width:${pct}%"></i></span>`
    + grupos.map(([t, l]) => `<p class="dica alb-t">${t} (${l.filter(x => x[2]).length}/${l.length})</p><div class="album">` + l.map(([ic, n, ok, ouro]) => `<span class="alb ${ok ? 'ok' : ''} ${ouro ? 'ouro' : ''}" title="${ok ? n : '???'}"><img src="img/${ic}.png" alt="${ok ? n : 'ainda não'}"></span>`).join('') + '</div>').join('')
    + `<p class="dica alb-t">Cartas do vô (${(S.cartas || []).length}/${CARTAS.length})</p><div class="cartas">` + CARTAS.map((c2, k) => { const ok = (S.cartas || []).includes(c2.id), prev = k === 0 || (S.cartas || []).includes(CARTAS[k - 1].id); return ok ? `<button class="carta ok" data-carta="${k}"><img src="img/i_carta.png" alt="">Carta ${k + 1}</button>` : `<span class="carta"><img src="img/i_carta.png" alt="">${prev ? c2.dica : '???'}</span>`; }).join('') + `</div>`
    + `<p class="dica">Fitas ${S.fitas.length}/${FITAS.length} · Saberes ${S.arvore.length}/${A.GALHOS.length} · Desafios ${S.desafiosFeitos.length}/${DESAFIOS.length}</p>`;
}

// tipo de sítio ao renascer (Realm Grinder): cada safra com uma estratégia
function perguntaTipo() {
  $('listaTipos').innerHTML = Object.entries(TIPOS).map(([id, t]) => `<button class="item pode" data-tipo="${id}"><img class="tipo-ic" src="img/${t.ic}.png" alt=""><span><span class="nome">${t.nome}${S.tipo === id ? ' <small class="tag">atual</small>' : ''}</span><span class="sub">${t.desc}</span></span></button>`).join('');
  $('dlgTipo').showModal();
}
$('listaTipos').addEventListener('click', ev => { const b = ev.target.closest('[data-tipo]'); if (!b) return; S.tipo = b.dataset.tipo; salvar(); $('dlgTipo').close(); avisoLongo(`${TIPOS[S.tipo].nome}! ${TIPOS[S.tipo].desc}`); setTimeout(perguntaDesafio, 300); });
$('dlgTipo').addEventListener('cancel', ev => ev.preventDefault());


// ---------- desbloqueio aos poucos: cada recurso aparece quando faz sentido, com aviso de novidade ----------
function checaLiberacoes() {
  for (const l of Li.novasLiberacoes(S)) { if (l.msg) { avisoLongo(l.msg); som('fita'); vibra([20, 40, 20]); } if (l.bt) $(l.bt).classList.add('novo-bt'); }
  for (const l of LIBERA) if (l.bt) $(l.bt).hidden = !liberado(l.id) || (l.id === 'feira' && !FEIRA_ATIVA);
}
['btCozinha', 'btFeira', 'btObras'].forEach(id => $(id).addEventListener('click', () => $(id).classList.remove('novo-bt')));
export { checaMarcos, ENC, novaEncomenda, checaEncomenda, cardEncomenda, htmlAlbum, perguntaTipo, checaLiberacoes };
