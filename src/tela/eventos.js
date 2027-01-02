// Chuva de frutas, desafios, fases da casa, herança, Rádio do Sítio, presente do dia, embalo (combo) e cartas do vô.
import * as Vi from '../regras/virada.js';
import * as He from '../regras/heranca.js';
import { DESAFIOS } from '../dados/desafios.js';
import { MIN_HERANCA, BONUS_DESAFIO } from '../dados/equilibrio.js';
import { $, S, tem, ganhoHeranca, multMedalhas, porSegSemBuff, valorToque, nivel, liberado, fmt, ganhar, som, vibra, aviso, c, W, H, alvos, faisca, addBuff, tempo, luzDoDia, avisoLongo, recomecarSafra, confirma, salvar, obras } from '../modulos.js';
// Chuva de frutas: de tempos em tempos, 15 s de frutas caindo para pegar.
let chuva = null; const FRUTAS_CHUVA = ['rabanete', 'milho', 'abobora', 'girassol', 'jabuticaba'];
function comecaChuva() { chuva = { fim: tempo + (tem('k4') ? 25 : 15), prox: 0, frutas: [], pegas: 0, ganho: 0 }; S.chuvaProx = Date.now() + (8 + Math.random() * 6) * 60000 / (tem('k1') ? 1.4 : 1); som('chuva'); avisoLongo(`Chuva de frutas! Pegue o máximo que puder em ${tem('k4') ? 25 : 15} segundos!`); som('fita'); }
function passoChuva(dt) {
  if (!chuva) { if (Date.now() > (S.chuvaProx || 0) && liberado('chuva') && !document.hidden && !document.querySelector('dialog[open]')) comecaChuva(); return; }
  if (tempo < chuva.fim && tempo > chuva.prox) { chuva.prox = tempo + 0.32; chuva.frutas.push({ x: 30 + Math.random() * (W - 60), y: -30, vy: 90 + Math.random() * 70, r: Math.random() * 6.28, n: FRUTAS_CHUVA[Math.floor(Math.random() * Math.min(FRUTAS_CHUVA.length, 1 + nivel() / 3))], ouro: Math.random() < (tem('k5') ? 0.15 : 0.05) }); }
  for (const f of chuva.frutas) { f.y += f.vy * dt; f.r += dt * 2; }
  chuva.frutas = chuva.frutas.filter(f => f.y < H + 40);
  if (tempo > chuva.fim && !chuva.frutas.length) { if (chuva.pegas) avisoLongo(`Fim da chuva: ${chuva.pegas} fruta${chuva.pegas === 1 ? '' : 's'}, +${fmt(chuva.ganho)}`); S.chuvas = (S.chuvas || 0) + 1; chuva = null; }
}
function desenhaChuva() {
  if (!chuva) return;
  const rest = Math.max(0, Math.ceil(chuva.fim - tempo));
  if (rest > 0) { c.save(); c.font = '800 18px "Baloo 2", Nunito'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#3b2412'; c.fillStyle = '#ffe14d'; const t = `Chuva de frutas: ${rest} s · ${chuva.pegas} pegas`; c.strokeText(t, W / 2, 128); c.fillText(t, W / 2, 128); c.restore(); }
  for (const f of chuva.frutas) { c.save(); c.translate(f.x, f.y); c.rotate(Math.sin(f.r) * 0.3); if (f.ouro) c.filter = 'sepia(1) saturate(4) brightness(1.2)'; DES.spr(c, f.n, 0, 18, 0.9); c.restore(); alvos.push({ x0: f.x - 26, x1: f.x + 26, y0: f.y - 30, y1: f.y + 24, tipo: 'fruta', f }); }
}
function pegaFruta(f, px, py) { if (!chuva) return; chuva.frutas = chuva.frutas.filter(x => x !== f); const v = (porSegSemBuff() * 4 + valorToque() * 3 + 5) * (f.ouro ? 10 : 1) * (tem('k2') ? 2 : 1); ganhar(v); chuva.pegas++; chuva.ganho += v; faisca(px, py); som('colhe'); if (chuva.pegas >= 15) achaCarta('c9'); }

// Desafios de safra: uma safra com regra difícil; cumprir a meta dá bônus para sempre.
function checaDesafio() {
  if (!S.desafio) return; const d = DESAFIOS.find(x => x.id === S.desafio);
  if (d && Vi.venceDesafio(S)) { som('fita'); avisoLongo(`Desafio "${d.nome}" vencido! +${BONUS_DESAFIO * 100}% de produção para sempre. A regra acabou.`); salvar(); }
}
function perguntaDesafio() {
  const livres = DESAFIOS.filter(d => !S.desafiosFeitos.includes(d.id)); if (!S.renascimentos || !livres.length) return;
  $('listaDesafios').innerHTML = livres.map(d => `<button class="item pode" data-des="${d.id}"><span><span class="nome">${d.nome}</span><span class="sub">${d.regra} Meta: juntar ${fmt(d.meta)} nesta safra.</span></span></button>`).join('') + `<button class="item" data-des=""><span><span class="nome">Safra normal</span><span class="sub">Sem regra extra.</span></span></button>`;
  $('dlgDesafio').showModal();
}
$('listaDesafios').addEventListener('click', ev => { const b = ev.target.closest('[data-des]'); if (!b) return; S.desafio = b.dataset.des || null; $('dlgDesafio').close(); salvar(); if (S.desafio) { const d = DESAFIOS.find(x => x.id === S.desafio); avisoLongo(`Desafio "${d.nome}": ${d.regra} Junte ${fmt(d.meta)}.`); } });

// Fases da casa: a sede cresce com o nível da fazenda.
function faseCasa() { return nivel() >= 25 ? 'casarao' : nivel() >= 12 ? 'casa2' : 'casa'; }
let faseVista = null;
function checaFase() { const f = faseCasa(); if (faseVista && f !== faseVista) { avisoLongo(f === 'casa2' ? 'A casa cresceu: ganhou varanda e segundo andar!' : 'Sua casa virou um casarão de fazendeiro rico!'); som('fita'); } faseVista = f; }

// Herança: segunda camada de renascimento. Passa o sítio para os netos e ganha medalhas da família.
function passaHeranca() {
  const g = ganhoHeranca(); if (g < 1) return;
  confirma('Passar o sítio para os netos?', `Zera a safra, as sementes de ouro e o Almanaque. Você ganha ${g} medalha${g === 1 ? '' : 's'} da família: produção x${1 + S.medalhas + g} e sementes de ouro rendem x${1 + S.medalhas + g} a cada virada de safra, para sempre.`, () => {
    He.herda(S, g); $('dlgMenu').close(); recomecarSafra(); avisoLongo(`Os netos assumiram o sítio! ${S.medalhas} medalha${S.medalhas === 1 ? '' : 's'} da família.`); });
}
$('btHeranca').onclick = passaHeranca;
function textoHeranca() { const g = ganhoHeranca();
  return (S.medalhas ? `Você tem <b>${S.medalhas} medalha${S.medalhas === 1 ? '' : 's'} da família</b> (produção x${multMedalhas()}). ` : '') + (g ? `Passar o sítio agora dá <b>${g} medalha${g === 1 ? '' : 's'}</b>.` : `Libera com ${MIN_HERANCA} sementes de ouro (você tem ${S.sementes}). Zera sementes e Árvore, mas cada medalha multiplica tudo.`); }


// ---------- Rádio do Sítio (como o noticiário do Cookie Clicker): frases que mudam com o progresso ----------
const RADIO = [
  [() => true, 'Rádio do Sítio: bom dia, roça! Previsão de sol e muita colheita.'],
  [() => true, 'Galo da vizinha reclama que você acorda antes dele.'],
  [() => S.possui.pintinho >= 5, 'Pintinhos fazem fila para ganhar carinho. Prefeitura estuda criar faixa exclusiva.'],
  [() => S.possui.galinha >= 10, 'Ovos da região batem recorde; padaria lança "pão de ló de sítio".'],
  [() => S.possui.porco >= 5, 'Porcos descobrem a lama mais fofinha do estado. Especialistas confirmam.'],
  [() => S.possui.vaca >= 5, 'Vacas pedem música sertaneja na ordenha. Produção de leite sobe 12%.'],
  [() => S.possui.colmeia >= 1, 'Abelhas fazem greve por mais flores. Girassóis apoiam o movimento.'],
  [() => S.possui.trator >= 1, 'Trator passa a 20 km/h e causa o primeiro engarrafamento da estrada de terra.'],
  [() => S.possui.moinho >= 1, 'Moinho gira tão rápido que um passarinho pediu carona.'],
  [() => S.possui.cooperativa >= 1, 'Cooperativa elege presidente: uma galinha chamada Dona Cocó.'],
  [() => S.colheitas >= 50, 'Espantalho pede aumento: "ninguém respeita meu trabalho".'],
  [() => S.colheitas >= 500, 'Milho do sítio vira tema de festa junina em três cidades.'],
  [() => S.joaninhas >= 5, 'Joaninhas fundam fã-clube do fazendeiro. Carteirinha é uma folha de couve.'],
  [() => (S.viagens || 0) >= 1, 'Feira da vila: fregueses brigam pela última abóbora do seu caminhão.'],
  [() => (S.receitas || 0) >= 1, 'Cheiro da pamonha da vó chega na cidade. Trânsito para na rodovia.'],
  [() => S.qtdCanteiros >= 32, 'Satélite confirma: dá para ver sua roça do espaço.'],
  [() => S.totalVida >= 1e6, 'Banco da cidade pede empréstimo ao seu sítio.'],
  [() => S.totalVida >= 1e9, 'Economistas criam nova moeda: o "ovo de ouro".'],
  [() => S.totalVida >= 1e12, 'ONU pede que você pare de produzir um pouco. O planeta não tem mais geladeira.'],
  [() => S.renascimentos >= 1, 'Almanaque do Sítio entra na lista dos mais vendidos da banca.'],
  [() => (S.medalhas || 0) >= 1, 'Netos assumem o sítio e já pedem Wi-Fi no galinheiro.'],
  [() => luzDoDia().n > 0.5, 'Madrugada no sítio: grilos fazem show, vaga-lumes cuidam da iluminação.'],
  [() => !!S.desafio, 'Comentaristas acompanham seu desafio: "será que consegue?"'],
];
let radioIdx = -1;
function tocaRadio() { const el = $('radio'); if (!el || !liberado('encomendas')) return; const ok = RADIO.filter(r => r[0]()); if (!ok.length) return; let i; do { i = Math.floor(Math.random() * ok.length); } while (ok.length > 1 && i === radioIdx); radioIdx = i;
  el.textContent = ok[i][1]; el.classList.remove('passa'); void el.offsetWidth; el.classList.add('passa'); el.parentElement.hidden = false; }
setInterval(tocaRadio, 22000); setTimeout(tocaRadio, 6000);

// ---------- presente do dia: voltar todo dia dá prêmio que cresce com a sequência ----------
const hoje = () => new Date().toLocaleDateString('sv');
function presenteDoDia() {
  const h = hoje(); if (S.presenteDia === h || S.totalVida < 200) return;
  if (obras || document.querySelector('dialog[open]')) return void setTimeout(presenteDoDia, 4000); // não interrompe outra tela
  const ontem = new Date(Date.now() - 864e5).toLocaleDateString('sv'); S.sequencia = S.presenteDia === ontem ? (S.sequencia || 0) + 1 : 1; S.presenteDia = h;
  const dias = Math.min(S.sequencia, 7), v = Math.max(100, porSegSemBuff() * 600 * dias);
  $('txtPresente').innerHTML = `<div class="volta-ganho"><img class="pxi" src="img/i_cesto.png" alt=""><b>+${fmt(v)}</b></div><p>Dia ${S.sequencia} seguido no sítio! ${dias < 7 ? `Amanhã o presente é ainda maior (dia ${dias + 1} de 7).` : 'Sequência máxima: presente cheio todo dia.'}</p>`
    + `<div class="dias">${[1, 2, 3, 4, 5, 6, 7].map(d => `<span class="${d <= dias ? 'ok' : ''}">${d}</span>`).join('')}</div>`;
  $('btPresente').onclick = () => { ganhar(v); som('fita'); vibra([20, 40, 20]); $('dlgPresente').close(); salvar(); };
  setTimeout(() => { if (!document.querySelector('dialog[open]')) $('dlgPresente').showModal(); else setTimeout(() => { if (!document.querySelector('dialog[open]')) $('dlgPresente').showModal(); }, 4000); }, 1500);
}

// ---------- combo de toques: tocar rápido enche a barra; cheia vira "Mutirão" por alguns segundos ----------
let fervor = 0;
function sobeFervor() { if (!liberado('joaninha')) return; fervor = Math.min(100, fervor + 3.2); if (fervor >= 100 && !S.buffs.some(b => b.id === 'fervor')) { addBuff({ id: 'fervor', nome: 'Embalo: toque x5', toque: 5, fim: Date.now() + 10000 }); fervor = 0; som('nivel'); vibra([10, 30, 10, 30, 10]); aviso('Embalo! Toque x5 por 8 s'); } }
function desceFervor(dt) { fervor = Math.max(0, fervor - dt * 9); const el = $('fervor'); if (el) { el.style.width = fervor + '%'; el.parentElement.classList.toggle('vazio', fervor < 1); } }



// ---------- cartas do vô: segredos escondidos pela fazenda (lore curta, sem textão) ----------
// cada carta tem um gatilho secreto; a dica só aparece no Álbum depois que a anterior foi achada
const CARTAS = [
  { id: 'c1', dica: 'Alguém deixou algo na caixa de correio.', txt: 'Neto, se você está lendo, o sítio agora é seu. Cuide das galinhas primeiro: elas sempre sabem quando vai chover. — Vô Bento' },
  { id: 'c2', dica: 'O poço guarda um eco. Chame por ele várias vezes.', txt: 'Cavei este poço em 1961, com uma pá emprestada. A água é doce porque a terra é boa. Não venda a terra.' },
  { id: 'c3', dica: 'O espantalho só conversa quando a lua sai.', txt: 'O espantalho tem meu chapéu velho. Dizem que à noite ele vigia a roça. Eu nunca desmenti.' },
  { id: 'c4', dica: 'Pegue muitos vaga-lumes numa noite só.', txt: 'Sua vó dizia que os vaga-lumes são as sementes que ainda não nasceram, procurando um canteiro.' },
  { id: 'c5', dica: 'Bata na porta de casa com vontade. Muitas vezes.', txt: 'Quando a casa era só um quarto, a gente jantava na varanda que ainda não existia. Sonhar também é plantar.' },
  { id: 'c6', dica: 'Veja a joaninha dourada.', txt: 'A joaninha dourada apareceu no dia em que você nasceu. Desde então, toda safra boa começa com ela.' },
  { id: 'c7', dica: 'Vire a safra pela primeira vez.', txt: 'Toda roça um dia volta a ser terra. O que fica é a semente que você guardou. Guarde as sementes de ouro.' },
  { id: 'c8', dica: 'Encha o pasto: 60 bichos ou mais.', txt: 'Sessenta bichos! Seu bisavô tinha uma vaca e um sonho. A vaca chamava Estrela. O sonho é você.' },
  { id: 'c9', dica: 'Pegue 15 frutas numa chuva só.', txt: 'A chuva de frutas vem do pé de manga que plantei no morro. Ele ainda está lá, em algum lugar da mata.' },
  { id: 'c10', dica: 'Alguém senta no banco para ver o pôr do sol.', txt: 'Neste banco pedi sua vó em casamento. Ela disse: só se você plantar um ipê. Plantei sete.' },
  { id: 'c11', dica: 'Atravesse a ponte à noite.', txt: 'Do outro lado do rio fica a mata que nunca derrubamos. Algumas coisas valem mais em pé.' },
  { id: 'c12', dica: 'Deixe o sítio como herança.', txt: 'Um dia você vai escrever uma carta como esta. Comece assim: neto, o sítio agora é seu.' },
];
const contaSegredo = {};
function achaCarta(id) { if (!S.cartas) S.cartas = []; if (S.cartas.includes(id)) return; const k = CARTAS.findIndex(c => c.id === id); S.cartas.push(id); som('fita'); vibra([15, 30, 15]);
  const bonus = porSegSemBuff() * 120 + 50; ganhar(bonus); salvar();
  $('cartaTxt').textContent = CARTAS[k].txt; $('cartaNum').textContent = `Carta ${k + 1} de ${CARTAS.length} · +${fmt(bonus)} moedas`; $('dlgCarta').showModal(); }
// chamado em cada toque no mapa
function segredoToque(alvo) { const L = luzDoDia(), noite = L.n > 0.5;
  const conta = (k, n) => (contaSegredo[k] = (contaSegredo[k] || 0) + 1) >= n;
  if (alvo.tipo === 'deco') { const d = S.decos[alvo.i]; if (!d) return;
    if (d.t === 'd_correio') achaCarta('c1');
    if (d.t === 'poco' && conta('poco', 12)) achaCarta('c2');
    if (d.t === 'espantalho' && noite && conta('esp', 3)) achaCarta('c3');
    if (d.t === 'd_banco' && L.q > 0.3) achaCarta('c10');
    if (d.t === 'd_ponte' && noite) achaCarta('c11'); }
  if (alvo.tipo === 'casa' && alvo.casaPrincipal && conta('casa', 60)) achaCarta('c5'); }
function checaCartas() { if (!S.cartas) S.cartas = [];
  const bichos2 = ['pintinho', 'galinha', 'porco', 'vaca'].reduce((a, k) => a + S.possui[k], 0);
  if (bichos2 >= 60) achaCarta('c8'); if (S.renascimentos > 0) achaCarta('c7'); if (S.herancas > 0) achaCarta('c12'); if (S.tiposJoaninha.includes('ouro')) achaCarta('c6'); }
export { chuva, comecaChuva, passoChuva, desenhaChuva, pegaFruta, checaDesafio, perguntaDesafio, faseCasa, checaFase, textoHeranca, hoje, presenteDoDia, sobeFervor, desceFervor, CARTAS, achaCarta, segredoToque, checaCartas };
