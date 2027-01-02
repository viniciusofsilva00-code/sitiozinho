// Menu: abas, virada de safra, recomeçar, apagar tudo, confirmação e opções (som, ambiente, vibração).
import * as Vi from '../regras/virada.js';
import { DESAFIOS } from '../dados/desafios.js';
import { FITAS } from '../regras/fitas.js';
import { BONUS_DESAFIO } from '../dados/equilibrio.js';
import { $, estadoNovo, S, ganhoRenascer, proximaSementeEm, ganhoHeranca, bonusSemente, porSegSemBuff, valorToque, fmt, iconeFita, som, vibra, aviso, entraArar, cantVer, garanteCanteiros, bichos, montaBichos, abreArvore, salvar, htmlAlbum, perguntaTipo, textoHeranca, CARTAS, desfazObras, entraObras, girar, poeS, poeCantVer, poeBichos } from '../modulos.js';
// ---------- menu, renascimento e árvore ----------
function abreMenu() {
  const st = [['Produção', fmt(porSegSemBuff()) + '/s'], ['Por toque', fmt(valorToque())], ['Nesta safra', fmt(S.totalSafra)], ['Na vida toda', fmt(S.totalVida)], ['Toques', fmt(S.toques)], ['Colheitas', fmt(S.colheitas)], ['Joaninhas', S.joaninhas], ['Viradas de safra', S.renascimentos], ['Sementes de ouro', S.sementes + ' (+' + Math.round(S.sementes * bonusSemente() * 100) + '%)']];
  $('estat').innerHTML = '<div class="stats">' + st.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('') + '</div>';
  $('album').innerHTML = htmlAlbum();
  $('contFitas').textContent = `(${S.fitas.length}/${FITAS.length})`;
  $('fitas').onclick = ev => { const f = ev.target.closest('.fita'); if (f) $('fitaNome').textContent = f.getAttribute('aria-label'); };
  $('fitas').innerHTML = FITAS.map(f => `<div class="fita ${S.fitas.includes(f.id) ? '' : 'nao'}" title="${f.nome}" role="img" aria-label="${f.nome}${S.fitas.includes(f.id) ? '' : ' (ainda não)'}"><img class="pxi fita-ic" src="img/${iconeFita(f.id)}.png" alt=""><img class="pxi fita-laco" src="img/i_fita.png" alt=""></div>`).join('');
  const g = ganhoRenascer();
  $('txtPrest').innerHTML = `Virar a safra zera moedas, bichos, construções, melhorias e canteiros. Ficam as fitas, o Almanaque do Sítio e você ganha <b>${g} semente${g === 1 ? '' : 's'} de ouro</b>: cada uma dá +${Math.round(bonusSemente() * 100)}% de produção para sempre e compra galhos na árvore. ` + (g < 1 ? `A próxima semente vem com ${fmt(proximaSementeEm())} juntadas na vida.` : '');
  $('txtDesafios').innerHTML = S.renascimentos ? DESAFIOS.map(d => `<div class="desafio ${S.desafiosFeitos.includes(d.id) ? 'feito' : ''}"><b>${d.nome}</b>${S.desafio === d.id ? ' <small class="tag">em andamento</small>' : S.desafiosFeitos.includes(d.id) ? ' <small class="tag">vencido</small>' : ''}<br><small>${d.regra} Meta: ${fmt(d.meta)} numa safra.</small></div>`).join('') + `<p class="dica">Cada desafio vencido dá +${BONUS_DESAFIO * 100}% de produção para sempre (${S.desafiosFeitos.length}/${DESAFIOS.length}). Você escolhe um na virada de safra.</p>` : '<p class="dica">Liberam depois da primeira virada de safra.</p>';
  $('txtHeranca').innerHTML = textoHeranca(); $('btHeranca').hidden = ganhoHeranca() < 1;
  $('btPrest').textContent = g >= 1 ? `Virar a safra (+${fmt(g)} sementes de ouro)` : 'Virar a safra (ainda sem sementes de ouro)'; $('btPrest').classList.toggle('apagado', g < 1);
  opcoes(); $('dlgMenu').showModal();
}
$('btMenu').onclick = abreMenu;
$('btPrest').onclick = () => {
  const g = ganhoRenascer();
  if (g < 1) { aviso('Ainda não dá: junte mais moedas para ganhar a primeira semente de ouro.'); som('erro'); return; }
  confirma('Virar a safra?', `Você começa uma safra nova com ${S.sementes + g} sementes de ouro (+${Math.round((S.sementes + g) * bonusSemente() * 100)}% de produção) e pode aprender saberes no Almanaque do Sítio.`, () => { Vi.virar(S, g); $('dlgMenu').close(); abreArvore(true); });
};
let modoRenascer = false;

function recomecarSafra() {
  poeS(Vi.novaSafra(S, estadoNovo()));
  poeCantVer(cantVer + 1); garanteCanteiros();
  modoRenascer = false; poeBichos([]); montaBichos(); salvar(); aviso('Nova safra!'); setTimeout(perguntaTipo, 400);
}
function confirma(t, txt, ok) { $('cfTitulo').textContent = t; $('cfTexto').textContent = txt; $('cfSim').onclick = () => { $('dlgConfirma').close(); ok(); }; $('dlgConfirma').showModal(); }
$('btZerar').onclick = () => confirma('Apagar tudo?', 'Isso apaga todo o progresso neste aparelho, inclusive fitas e Almanaque. Não dá para desfazer.', () => { poeS(estadoNovo()); poeBichos([]); montaBichos(); salvar(); $('dlgMenu').close(); });
document.querySelectorAll('[data-fecha]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
const iconeSom = () => { $('btSom').innerHTML = `<svg><use href="#s-${S.som ? 'som' : 'mudo'}"/></svg>`; };
$('btSom').onclick = () => { S.som = !S.som; iconeSom(); if (S.som) som('compra'); };
function opcoes() { $('opSom').setAttribute('aria-pressed', !!S.som); $('opAmb').setAttribute('aria-pressed', S.ambiente !== false); $('opVib').setAttribute('aria-pressed', S.vibra !== false); }
$('opSom').onclick = () => { S.som = !S.som; iconeSom(); opcoes(); if (S.som) som('compra'); salvar(); };
$('opAmb').onclick = () => { S.ambiente = S.ambiente === false; opcoes(); salvar(); };
$('opVib').onclick = () => { S.vibra = S.vibra === false; opcoes(); if (S.vibra) vibra(30); salvar(); };
document.addEventListener('click', ev => { const b = ev.target.closest('[data-carta]'); if (!b) return; const k = +b.dataset.carta; $('cartaTxt').textContent = CARTAS[k].txt; $('cartaNum').textContent = `Carta ${k + 1} de ${CARTAS.length}`; $('dlgCarta').showModal(); });
$('btObras').onclick = () => entraObras(true); $('btObrasOk').onclick = () => entraObras(false); $('btArarOk').onclick = () => entraArar(false); $('btGirar').onclick = () => girar(); $('btDesfazer').onclick = () => desfazObras();
function abaMenu(t) { document.querySelectorAll('[data-mt]').forEach(b => b.setAttribute('aria-selected', b.dataset.mt === t)); document.querySelectorAll('[data-mp]').forEach(x => x.hidden = x.dataset.mp !== t); }
document.querySelectorAll('[data-mt]').forEach(b => b.onclick = () => abaMenu(b.dataset.mt));
$('btVirada').onclick = () => { abaMenu('safra'); abreMenu(); setTimeout(() => $('txtPrest').scrollIntoView({ block: 'center' }), 60); };
// os outros módulos não podem trocar um valor importado: trocam por aqui
function poeModoRenascer(v) { return (modoRenascer = v); }
export { abreMenu, modoRenascer, recomecarSafra, confirma, iconeSom, poeModoRenascer };
