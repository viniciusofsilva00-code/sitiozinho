// Protagonista: escolha da fazendeira ou do fazendeiro, nome e falas.
import { $, S, som, aviso, salvar } from '../modulos.js';
// ---------- protagonista: a fazendeira ou o fazendeiro, escolhido no começo; anda entre a casa e a roça ----------
let heroiPulo = 0, heroiSel = null;
const FALAS_HEROI = ['Bora trabalhar!', 'Que dia bonito!', 'Vô Bento ia gostar!', 'Mais um pouco!', 'Cadê a joaninha?', 'Esse sítio vai longe!'];
const saudacao = () => (S.heroi === 'fazendeiro' ? 'Querido neto' : 'Querida neta') + (S.nomeHeroi ? `, ${S.nomeHeroi}` : '');
function abreHeroi() { heroiSel = S.heroi || null; $('nomeHeroi').value = S.nomeHeroi || ''; marcaHeroi(); if (!$('dlgHeroi').open) $('dlgHeroi').showModal(); }
function marcaHeroi() { document.querySelectorAll('#dlgHeroi [data-heroi]').forEach(b => b.classList.toggle('at', b.dataset.heroi === heroiSel)); $('btHeroiOk').disabled = !heroiSel; }
function escolheHeroi(tipo, nome) { if (tipo !== 'fazendeira' && tipo !== 'fazendeiro') return false; const novo = !S.heroi; S.heroi = tipo; S.nomeHeroi = String(nome || '').trim().slice(0, 14); salvar();
  if (novo && !S.introVista && S.totalVida < 50) { S.introVista = true; setTimeout(() => { $('cartaTxt').textContent = saudacao() + ', o Vô Bento te deixou este sítio… e uma dívida de 1 milhão de moedas no banco da cidade. Plante, crie bicho e faça a fazenda render antes que o banco bata na porteira!'; $('cartaNum').textContent = 'Carta do banco · meta: 1 milhão'; $('dlgCarta').showModal(); }, 350); }
  return true; }
document.querySelectorAll('#dlgHeroi [data-heroi]').forEach(b => b.onclick = () => { heroiSel = b.dataset.heroi; som('toque'); marcaHeroi(); });
$('btHeroiOk').onclick = () => { if (!heroiSel) return; $('dlgHeroi').close(); escolheHeroi(heroiSel, $('nomeHeroi').value); som('fita'); aviso(`${S.nomeHeroi || (S.heroi === 'fazendeiro' ? 'O fazendeiro' : 'A fazendeira')} chegou ao sítio!`); };
$('btTrocaHeroi').onclick = () => { $('dlgMenu').close(); abreHeroi(); };
// os outros módulos não podem trocar um valor importado: trocam por aqui
function poeHeroiPulo(v) { return (heroiPulo = v); }
export { heroiPulo, FALAS_HEROI, saudacao, abreHeroi, escolheHeroi, poeHeroiPulo };
