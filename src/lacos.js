// Laços: lógica a cada 100 ms (relógio real), quadro por requestAnimationFrame e iniciar().
import { ECON as E } from './regras/economia.js';
import { decosPadrao } from './dados/decos.js';
import { LIBERA } from './regras/liberacao.js';
import { $, DEMO, CHAVE, estadoNovo, S, porSegSemBuff, prodDe, liberado, fmt, checarFitas, ambiente, INICIO_ROCA, cantVer, proximaCasa, ZONA_DE, itensZona, bichos, montaBichos, mexeBichos, W, H, vigiaQuadro, tamanho, centraliza, passoCam, flut, joaninha, moedasCai, poofs, pulos, faiscas, nuvens, passaros, proxPassaro, voo, pulsaMoedas, flutua, desenhaBuffs, proxJoaninha, agendaJoaninha, soltaJoaninha, tempo, desenha, chaoCache, desenhaLista, avisoLongo, contadores, abreArvore, iconeSom, salvar, carregar, voltaDeFora, atualizaTopo, checaMarcos, checaEncomenda, checaLiberacoes, botoesExtras, poeira, passoChuva, checaDesafio, checaFase, hoje, presenteDoDia, desceFervor, checaCartas, comPrevia, bordaObras, festa, passaCiclos, saudacao, abreHeroi, trabalhaFuncionarios, poeCantVer, poeFlut, poeJoaninha, poeMoedasCai, poePoofs, poePulos, poeFaiscas, poePassaros, poeProxPassaro, poeVoo, poeTempo, poePoeira, poeFesta } from './modulos.js';
// ---------- laços ----------
let ult = Date.now(), acum = 0, pop = 0;
function logica() { // relógio real: segue em segundo plano
  const t = Date.now(), pulo = (t - ult) / 1000; ult = t;
  if (pulo > 60) { voltaDeFora(pulo); salvar(); return; }
  const dt = pulo; passaCiclos(dt); trabalhaFuncionarios();
  if (S.buffs.some(b => b.fim <= t)) S.buffs = S.buffs.filter(b => b.fim > t);
  if (t > proxJoaninha && !document.hidden && !joaninha && liberado('joaninha')) { soltaJoaninha(); agendaJoaninha(); }
  acum += dt; pop += dt;
  // moedinhas subindo dos bichos e construções: mostra a produção acontecendo
  if (pop > 2.4 && porSegSemBuff() > 0) { pop = 0; const ids = E.PRODUTORES.filter(p => S.possui[p.id] > 0); if (ids.length) { const p = ids[Math.floor(Math.random() * ids.length)]; let x, y; const bs = bichos.filter(b => b.id === p.id); if (bs.length) { const b = bs[Math.floor(Math.random() * bs.length)]; x = b.x; y = b.y; } else { const pos = ZONA_DE[p.id] ? itensZona(ZONA_DE[p.id])[0] : [6, 6]; [x, y] = pos; } flutua(x, y, '+' + fmt(prodDe(p.id) * Math.min(S.possui[p.id], 1e9)), '#ffe9a6', 34, true); } }
  if (acum > 0.5) { acum = 0; checaLiberacoes(); checaCartas(); checaEncomenda(); checaMarcos(); checaDesafio(); checaFase(); botoesExtras(); atualizaTopo(); desenhaBuffs(); desenhaLista(); contadores(); checarFitas(); }
}
let tAnt = performance.now();
function quadro(t) {
  if (tAnt) vigiaQuadro(t - tAnt);
  const dt = Math.min(0.1, (t - tAnt) / 1000); tAnt = t; poeTempo(tempo + (dt));
  mexeBichos(dt); passoChuva(dt); ambiente(tempo); desceFervor(dt); for (const p of poeira) p.t += dt * 1.4; poePoeira(poeira.filter(p => p.t < 1));
  for (const f of flut) f.t += dt / 1.2; poeFlut(flut.filter(f => f.t < 1));
  for (const m of voo) { const a = m.t; m.t += dt / 0.75; if (a < 1 && m.t >= 1) pulsaMoedas(); } poeVoo(voo.filter(m => m.t < 1));
  if (joaninha) { joaninha.t += dt; if (joaninha.t > joaninha.dur) poeJoaninha(null); }
  for (const b of bichos) if (b.nasce >= 0 && b.nasce < 1) b.nasce = Math.min(1, b.nasce + dt * 2.2);
  for (const p of pulos) p.t += dt * 1.8; poePulos(pulos.filter(p => p.t < 1));
  if (festa) { festa.t += dt; if (festa.t > 3) poeFesta(null); }
  for (const p of poofs) p.t += dt * 1.6; poePoofs(poofs.filter(p => p.t < 1));
  for (const f of faiscas) { f.t += dt * 2.2; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 300 * dt; } poeFaiscas(faiscas.filter(f => f.t < 1));
  for (const n of nuvens) { n.x += dt * 0.25; n.y += dt * 0.12; if (n.x > 36) { n.x = -14; n.y = Math.random() * 30 - 6; } }
  poeProxPassaro(proxPassaro - (dt)); if (proxPassaro < 0) { poeProxPassaro(14 + Math.random() * 20); const y0 = H * (0.15 + Math.random() * 0.4); for (let k = 0; k < 3; k++) passaros.push({ x: -30 - k * 26, y: y0 + (k % 2) * 14, fase: k }); }
  for (const p of passaros) p.x += dt * 90; poePassaros(passaros.filter(p => p.x < W + 40));
  for (const m of moedasCai) m.y += m.vy * dt; poeMoedasCai(moedasCai.filter(m => m.y < H + 30));
  passoCam(dt); bordaObras(dt); comPrevia(desenha); requestAnimationFrame(quadro);
  if (DES.carregado() && chaoCache) { const sp = $('splash'); if (sp && !sp.classList.contains('some')) { sp.classList.add('some'); setTimeout(() => sp.remove(), 500); } }
}

window.claude?.hot?.snapshot?.(() => (salvar(), S));
function saveDemo() { const agora = Date.now(), ev = { galinheiro: 6, chiqueiro: 6, curral: 5, pomar: 5, apiario: 4, estufas: 4, moinhos: 3, celeiro: 2 };
  return Object.assign(estadoNovo(), { v: 2, saldo: 5e10, totalSafra: 8e12, totalVida: 3e15, toques: 6000, colheitas: 900, joaninhas: 40, renascimentos: 3, sementes: 3, sementesLivres: 0, dicaVista: true, introVista: true, dividaPaga: true, heroi: 'fazendeira', nomeHeroi: 'Rosa', salvoEm: agora, terreno: 3,
    possui: Object.assign(estadoNovo().possui, { pintinho: 70, galinha: 70, porco: 70, vaca: 60, pomar: 60, colmeia: 50, estufa: 50, moinho: 40, trator: 30, cooperativa: 30 }),
    construido: { casa: true, galinheiro: true, chiqueiro: true, curral: true, pomar: true, apiario: true, estufas: true, moinhos: true, celeiro: true }, evol: ev, func: { galinheiro: 3, chiqueiro: 2, curral: 2, pomar: 1, apiario: 1, estufas: 1 }, maquinas: { plantadeira: true, colheitadeira: true }, ciclo: { moinhos: 999, celeiro: 999 },
    melhorias: ['luva', 'chapeu', 'calo', 'botina', 'cesto', 'enxada', 'mutirao', 'regador', 'adubo:rabanete:1', 'adubo:rabanete:2', 'adubo:milho:1'],
    arvore: ['raiz', 'tronco', 'forquilha', 'copa', 'b_galinha1', 'b_pintinho1', 'b_galinha2', 'm1', 'm2', 't1', 't2', 'f1', 'f2', 's1', 'o1', 'h1', 'pl_rabanete1', 'ob_galinheiro1', 'lib_cruza', 'lib_enxertia', 'lib_cozinha', 'lib_chuva', 'lib_encomendas', 'esp_vendedor', 'esp_melhorista'],
    qtdCanteiros: 20, nivelPaiol: 3, paiol: { rabanete: 24, milho: 18, abobora: 12, girassol: 6, jabuticaba: 4 }, sacola: { milho: 10, milhanete: 3 }, mutantes: ['milhanete', 'abomilho'],
    plantaXp: { rabanete: 900, milho: 400, abobora: 150, girassol: 40, jabuticaba: 12, milhanete: 20 }, albumS: ['rabanete', 'milho', 'abobora', 'girassol', 'jabuticaba', 'milhanete', 'abomilho'],
    decos: [...decosPadrao(), { t: 'cruzador', x: 9, y: 17 }], libMigrado: true, liberados: LIBERA.map(l => l.id), ultSemente: 'milho', presenteDia: hoje() }); }
function iniciar(d) {
  if (DEMO && !localStorage.getItem(CHAVE) && !(d && d.v >= 2)) d = saveDemo();
  carregar(d); tamanho(); centraliza(); montaBichos(); iconeSom(); atualizaTopo();
  if (S.dicaVista) $('dicaIni').hidden = true;
  // jogo antigo que ainda tem só o primeiro canteiro (no lugar velho, atrás): leva para o meio da fazenda
  if (S.qtdCanteiros === 1 && S.rocaPos && S.rocaPos[0] && (S.rocaPos[0][0] !== INICIO_ROCA[0] || S.rocaPos[0][1] !== INICIO_ROCA[1])) { const v = S.rocaPos[0]; S.rocaPos[0] = null; const [x, y] = proximaCasa(); if (Math.hypot(x - INICIO_ROCA[0], y - INICIO_ROCA[1]) < Math.hypot(v[0] - INICIO_ROCA[0], v[1] - INICIO_ROCA[1])) S.rocaPos[0] = [x, y]; else S.rocaPos[0] = v; poeCantVer(cantVer + 1); }
  // a motivação, numa carta curta, só no começo do jogo
  if (!S.heroi) setTimeout(() => abreHeroi(), 900);
  else if (S.refazAlm) setTimeout(() => { abreArvore('refaz'); avisoLongo('O Almanaque foi reequilibrado: suas sementes de ouro voltaram. Aprenda os saberes de novo.'); }, 900);
  else if (!S.introVista && S.totalVida < 50) { S.introVista = true; setTimeout(() => { $('cartaTxt').textContent = saudacao() + ', o Vô Bento te deixou este sítio… e uma dívida de 1 milhão de moedas no banco da cidade. Plante, crie bicho e faça a fazenda render antes que o banco bata na porteira!'; $('cartaNum').textContent = 'Carta do banco · meta: 1 milhão'; $('dlgCarta').showModal(); }, 900); }
  ult = Date.now(); setInterval(logica, 100); requestAnimationFrame(quadro); setTimeout(presenteDoDia, 2500);
}
export { iniciar };
