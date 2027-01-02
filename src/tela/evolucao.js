// Evolução das construções (tela e festa), régua do HUD e comprar uma construção.
import { ECON as E } from '../regras/economia.js';
import { EVOL, ZONA_CONSTR } from '../dados/construcoes.js';
import { FEIRA_ATIVA } from '../regras/liberacao.js';
import { faixaEvol, capEvol, maxEvolDe, nomeEvol, icEvol } from '../regras/evolucao.js';
import { CUSTO_CONSTR } from '../dados/equilibrio.js';
import * as Cons from '../regras/construcoes.js';
import { icone, $, S, zonaAtiva, custoConstr, nivelEvol, custoEvol, fmt, som, vibra, aviso, cantVer, garanteCanteiros, ZONAS, posZona, itensZona, caixaItem, caixaZona, RIO, clareira, montaBichos, c, zoom, proj, animaCam, alvos, poofs, faisca, tempo, desenhaLista, avisoLongo, salvar, obras, arrasto, posValida, entraObras, poeCantVer, poeChaoCache, poeObrasSel } from '../modulos.js';
// ---------- evolução dos estabelecimentos (como no Egg, Inc.): cada um tem 4 níveis; cada nível cabe mais bichos e dobra a produção ----------
const txtNivel = (z, n) => isFinite(maxEvolDe(z)) ? `Nv ${n + 1}/${maxEvolDe(z) + 1}` : `Nv ${n + 1}`;
const txtCap = n => isFinite(capEvol(n)) ? 'cabem ' + capEvol(n) : 'sem limite';
const escalaFaixa = z => EVOL[z] && !EVOL[z].veiculo ? 1 + 0.12 * faixaEvol(nivelEvol(z)) : 1;
// só aparece o que o jogador já tem (ou o caminhão, depois de liberar a feira)
const evolVisivel = z => EVOL[z].veiculo ? FEIRA_ATIVA && ((S.liberados || []).includes('feira') || (S.viagens || 0) > 0) : EVOL[z].bichos.some(id => S.possui[id] > 0);
// peça pega no modo Obras: sobe um pouco e deixa a sombra no chão (sensação de levantar)
function levanta(tipo, a, b) { if (!obras || !arrasto) return 0; const ok = tipo === 'item' ? arrasto.item && arrasto.item.z === a && arrasto.item.i === b : arrasto.deco === a; return ok ? 12 + Math.sin(tempo * 6) * 2 : 0; }
function sombraLevanta(px, py, s, r) { c.fillStyle = 'rgba(20,30,10,.35)'; c.beginPath(); c.ellipse(px, py, r * s, r * 0.45 * s, 0, 0, 7); c.fill(); }
// festa da evolução: as construções daquela zona dão um pulinho, uma depois da outra
let festa = null;
function festaEsc(z, i = 0) { if (!festa || festa.z !== z) return 1; const u = festa.t - i * 0.09; return u > 0 && u < 0.6 ? 1 + Math.sin(u / 0.6 * Math.PI) * 0.22 : 1; }
// a regra (regras/construcoes.js) paga e sobe o nível; aqui ficam a medida do espaço no mapa, o aviso e a festa
function evoluir(z) {
  const r = Cons.evoluir(S, z, !!ZONAS[z], () => cabeCrescer(z)); if (!r) return false;
  if (r.fruta) { const nf = r.fruta; setTimeout(() => avisoLongo(`Nova fruta no pomar: ${nf.nome}! Escolha no Paiol.`), 900); }
  if (r.semEspaco) { som('erro'); aviso('Sem espaço para crescer! Abra espaço em volta nas Obras ou amplie o terreno.', true, true); return false; }
  poeChaoCache(null);
  som('fita'); vibra([20, 40, 20, 40, 60]);
  festa = { z, t: 0 };
  if (ZONAS[z] && ZONAS[z].itens) itensZona(z).forEach(([x, y], k) => setTimeout(() => { poofs.push({ wx: x, wy: y, t: 0 }); const [px, py] = proj(x, y); faisca(px, py - 40 * zoom); faisca(px, py - 20 * zoom); }, k * 90));
  else if (ZONAS[z]) { const B = caixaZona(z); for (let k = 0; k < 10; k++) poofs.push({ wx: B.x0 + Math.random() * (B.x1 - B.x0), wy: B.y0 + Math.random() * (B.y1 - B.y0), t: 0 }); const [px, py] = proj(B.x0 + 1.3, B.y0 + 1.1); faisca(px, py - 50 * zoom); }
  { const n = nivelEvol(z); avisoLongo(`${nomeEvol(z, n)} · ${txtNivel(z, n)}! Produção x${EVOL[z].veiculo ? 2 : '1,6'}${!EVOL[z].veiculo && faixaEvol(n) > faixaEvol(n - 1) ? ' · ficou maior' : ''}`); }
  montaBichos(); salvar(); return true;
}
// ao mudar de faixa a construção cresce: cabe se o espaço novo está livre (cresce para baixo/direita, ou puxa para cima/esquerda)
function cabeCrescer(z) {
  const Z = ZONAS[z];
  if (Z.itens) return itensZona(z).every(([x, y]) => posValida(caixaItem(z, x, y), { zona: z }));
  const [x0, y0] = posZona(z);
  for (const [dx, dy] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) if (posValida(caixaZonaEm(z, x0 + dx, y0 + dy), { zona: z })) { if (dx || dy) S.zonas = Object.assign({}, S.zonas, { [z]: [x0 + dx, y0 + dy] }); return true; }
  return false;
}
// save antigo com mais bichos do que cabe: ganha o nível que comporta o que já tem
function ajustaEvolSave() {
  S.evol = S.evol || {}; // com 50 níveis, quem tem mais bichos que a capacidade só não compra mais até evoluir
}
let evolAberta = null;
function abreEvol(z) {
  evolAberta = z; const n = nivelEvol(z), E2 = EVOL[z], cst = custoEvol(z), max = n >= maxEvolDe(z);
  const cap = k => E2.veiculo ? `leva x${2 ** k}` : isFinite(capEvol(k)) ? `cabem ${capEvol(k)} de cada` : 'sem limite';
  $('evolTitulo').textContent = nomeEvol(z, n);
  $('evolCorpo').innerHTML = `<div class="evol-par"><figure><canvas data-ic="${icEvol(z, n)}"></canvas><figcaption>${txtNivel(z, n)}<br>${cap(n)}</figcaption></figure>`
    + (max ? '' : `<span class="evol-seta">➜</span><figure class="prox"><canvas data-ic="${icEvol(z, n + 1)}"></canvas><figcaption><b>${nomeEvol(z, n + 1)}</b><br>${txtNivel(z, n + 1)}<br>${cap(n + 1)}</figcaption></figure>`) + '</div>'
    + (max ? '<p class="dica">Nível máximo. Este já é o maior da região!</p>'
      : `<ul class="evol-ganhos"><li>${E2.veiculo ? 'Cada viagem à feira rende' : 'Produção de ' + E2.bichos.map(id => E.PRODUTORES.find(p => p.id === id).nome.toLowerCase()).join(' e ')} <b>x${E2.veiculo ? 2 : '1,6'}</b></li>${E2.veiculo ? '' : `<li>Capacidade: <b>${isFinite(capEvol(n)) ? capEvol(n) : '∞'} → ${isFinite(capEvol(n + 1)) ? capEvol(n + 1) : 'sem limite'}</b></li>${faixaEvol(n + 1) > faixaEvol(n) ? '<li><b>Cresce!</b> Precisa de espaço livre em volta.</li>' : ''}`}</ul>`);
  $('evolCorpo').querySelectorAll('canvas[data-ic]').forEach(k => icone(k, k.dataset.ic));
  const bt = $('btEvoluir'); bt.hidden = max; bt.disabled = S.saldo < cst; bt.innerHTML = `Evoluir · <img class="pxi mini" src="img/moeda.png" alt="">${fmt(cst)}`;
  if (!$('dlgEvol').open) $('dlgEvol').showModal();
}
$('btEvoluir').onclick = () => { const z = evolAberta; if (z && evoluir(z)) { $('dlgEvol').close(); if ($('dlgLoja').open) { $('lista')._h = ''; desenhaLista(); } } };
// seta verde em cima do estabelecimento quando dá para evoluir; estrelas mostram o nível
function desenhaEvolMapa(s) {
  for (const z of Object.keys(EVOL)) {
    if (EVOL[z].veiculo || !ZONAS[z] || !evolVisivel(z)) continue;
    const n = nivelEvol(z), fx = faixaEvol(n), B = caixaZona(z), [px, py] = proj(B.x0 + 1.3 + 0.45 * fx, B.y0 + 1.1 + 0.45 * fx), topo = py - 70 * (1.2 + 0.14 * fx) * s;
    if (n > 0) { c.font = `bold ${Math.max(10, Math.round(12 * s))}px sans-serif`; c.textAlign = 'center'; c.fillStyle = faixaEvol(n) >= 5 ? '#ffd23f' : '#fff'; c.strokeStyle = '#3b2412'; c.lineWidth = 3; const t = 'Nv ' + (n + 1); c.strokeText(t, px, topo + 6 * s); c.fillText(t, px, topo + 6 * s); }
    if (S.saldo >= custoEvol(z) && !obras) { const y = topo - 14 * s + Math.sin(tempo * 4) * 4 * s; DES.spr(c, 'i_evoluir', px, y, s, 0.9); alvos.push({ x0: px - 20 * s, x1: px + 20 * s, y0: y - 34 * s, y1: y + 6 * s, tipo: 'evol', z }); }
  }
}

// régua: a sementinha fica sempre 8px abaixo do nível (contando contorno e sombra), em qualquer tela
function reguaHud() { const e = $('hudNivel'), b = e.offsetTop + e.offsetHeight; if (b) document.documentElement.style.setProperty('--semente-top', (b + 24) + 'px');
  const o = !$('barraObras').hidden ? $('barraObras') : $('barraArar'); if (o && !o.hidden && o.offsetHeight) document.documentElement.style.setProperty('--obras-top', (o.offsetTop + o.offsetHeight + 18) + 'px'); }
addEventListener('resize', reguaHud); setInterval(reguaHud, 1000);
// ---------- comprar uma construção: paga, acha um lugar livre perto do lugar de costume e abre as Obras para o jogador ajeitar ----------
function caixaZonaEm(z, x, y) { const [zx, zy] = posZona(z), b = caixaZona(z); return { x0: b.x0 + x - zx, x1: b.x1 + x - zx, y0: b.y0 + y - zy, y1: b.y1 + y - zy }; }
function foraDaFazenda(B) { const cl = clareira(); return B.x0 < cl.x0 + 0.5 || B.x1 > cl.x1 - 0.5 || B.y0 < RIO[1] + 0.3 || B.y1 > cl.y1 - 0.3; }
function garanteDentro() {
  { const cl = clareira(); let mudou = false; (S.rocaPos || []).forEach((q, i) => { if (q && (q[0] < cl.x0 + 0.5 || q[0] + 1 > cl.x1 - 0.5 || q[1] < RIO[1] + 0.3 || q[1] + 1 > cl.y1 - 0.3)) { S.rocaPos[i] = null; mudou = true; } }); if (mudou) { poeCantVer(cantVer + 1); garanteCanteiros(); } }
  for (const z of Object.keys(ZONAS)) { if (!zonaAtiva(z) || z === 'casa') continue;
  const fora = ZONAS[z].itens ? itensZona(z).some(it => foraDaFazenda(caixaItem(z, ...it))) : foraDaFazenda(caixaZona(z)) || !posValida(caixaZona(z), { zona: z }); // fora da cerca ou em cima de outro cercado
  if (!fora) continue; if (ZONAS[z].itens && S.itemPos) delete S.itemPos[z]; const p = lugarLivreZona(z); if (p) { S.zonas = S.zonas || {}; S.zonas[z] = p; } } }
function lugarLivreZona(z) { const [x0, y0] = posZona(z); for (let r = 0; r < 30; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = Math.round(x0) + dx, y = Math.round(y0) + dy; if (posValida(caixaZonaEm(z, x, y), { zona: z })) return [x, y]; } return null; }
function construir(z) { if (zonaAtiva(z) || !CUSTO_CONSTR[z]) return false; const cst = custoConstr(z); if (S.saldo < cst) return false;
  S.construido = Object.assign({}, S.construido, { [z]: true }); const lugar = lugarLivreZona(z); if (!lugar) { S.construido[z] = false; aviso('Não há espaço livre: amplie o terreno ou reorganize a fazenda.', true); return false; }
  S.saldo -= cst; S.zonas = Object.assign({}, S.zonas, { [z]: lugar }); poeChaoCache(null); som('compra'); vibra([20, 40, 20]);
  const B = caixaZona(z); for (let k = 0; k < 12; k++) poofs.push({ wx: B.x0 + Math.random() * (B.x1 - B.x0), wy: B.y0 + Math.random() * (B.y1 - B.y0), t: 0 });
  entraObras(true); poeObrasSel(ZONAS[z].itens ? { item: { z, i: 0 } } : { zona: z }); $('btGirar').disabled = false; centraNa(z);
  aviso(`${ZONAS[z].nome} construído! Arraste para onde quiser e toque em Pronto.`, true, true); salvar(); return true; }
function centraNa(z) { const B = caixaZona(z); animaCam(Math.max(zoom, 0.8), [(B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2]); }
// saves antigos: as construções que já tinham bichos continuam construídas
function garanteConstr() { if (S.construido) return; S.construido = { casa: true }; for (const id in ZONA_CONSTR) if (S.possui[id] > 0) S.construido[ZONA_CONSTR[id]] = true; }
// os outros módulos não podem trocar um valor importado: trocam por aqui
function poeFesta(v) { return (festa = v); }
export { txtNivel, txtCap, escalaFaixa, evolVisivel, levanta, sombraLevanta, festa, festaEsc, evoluir, ajustaEvolSave, abreEvol, desenhaEvolMapa, reguaHud, garanteDentro, construir, centraNa, garanteConstr, poeFesta };
