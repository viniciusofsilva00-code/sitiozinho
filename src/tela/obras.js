// Enfeites, terreno e modo Obras: mover zonas e enfeites, grade, posição válida, desfazer e o desenho das Obras.
import { DECO } from '../dados/decos.js';
import * as Ob from '../regras/obras.js';
import { acerta } from '../regras/acerto.js';
import { TW, TH, $, S, zonaAtiva, custoDeco, som, vibra, aviso, modoArar, cantVer, tilesCant, caixaRoca, casaLivre, ZONAS, posZona, itensZona, PE_ITEM, caixaItem, dimZona, caixaZona, viraItem, RIO, clareira, naPrevia, bichos, montaBichos, c, W, H, zoom, camX, camY, proj, limitaCam, alvos, brotar, poofs, tempo, chaoCache, opcoesAcerto, avisoLongo, salvar, levanta, sombraLevanta, reguaHud, poeCantVer, poeNaPrevia, poeCamX, poeCamY, poeChaoCache } from '../modulos.js';
// ---------- decorações (como na Mini Fazenda): compradas na Loja, ficam onde você quiser, cada uma dá +1% de produção ----------
function lugarLivre(w = 1, h = 1) { const cl = clareira(); for (let r = 0; r < 30; r++) for (let k = 0; k < 40; k++) { const x = Math.round(2 + Math.cos(k) * r * 0.8), y = Math.round(6 + Math.sin(k) * r * 0.8); if (x < cl.x0 + 1 || x > cl.x1 - 2) continue; if (posValida({ x0: x, y0: y, x1: x + w, y1: y + h }, null)) return [x + 0.5 * w, y + 0.5 * h]; } return [2, 6]; }
function compraDeco(id) { const d = DECO[id], cst = custoDeco(d); if (!isFinite(cst) || S.saldo < cst) { som('erro'); return false; } S.saldo -= cst; const [x, y] = d.rio ? [8.5, -3.6] : lugarLivre(d.w, d.h); S.decos.push({ t: id, x, y }); som('compra'); vibra(15); brotar.push([x, y]); aviso(`${d.nome} colocado! Use Obras para mudar de lugar.`); salvar(); return true; }
function desenhaDecos(itens, s) {
  (S.decos || []).forEach((d, i) => { const D = DECO[d.t]; if (!D) return; itens.push({ d: d.x + d.y + (D.rio ? -2 : 0), f: () => { const [px, py0] = proj(d.x, d.y), lv = D.rio ? 0 : levanta('deco', i); if (lv) sombraLevanta(px, py0, s, 16); const py = py0 - lv * s; if (!D.rio) c.fillStyle = 'rgba(20,40,10,.18)', c.beginPath(), c.ellipse(px, py, 14 * s, 6 * s, 0, 0, 7), c.fill(); const vd = 'v' in d ? d.v : (i % 2 === 1 && d.t === 'cerejeira'); DES.spr(c, d.t, px, py, s, 1, vd); alvos.push({ ...DES.caixaSpr(d.t, px, py, s), r: DES.retSpr(d.t, px, py, s, 1, vd), tipo: 'deco', i, x: d.x, y: d.y }); } }); });
}
// lampiões acendem à noite
function luzDecos(a, s, luz) { for (const d of S.decos || []) if (d.t === 'd_lampiao') { const [px, py] = proj(d.x, d.y); luz(px, py - 40 * s, 70 * s, a * .7, '255,200,110'); } }

// ---------- terreno: ampliar a clareira abre espaço para mais zonas e decorações ----------
// TERRENO_MAX (equilibrio.js): acima disso a imagem do chão passa do que o celular aguenta (~16 Mpx) e o jogo trava ao abrir
function ampliaTerreno() { const r = Ob.ampliaTerreno(S); if (r === 'max') { som('erro'); aviso('O terreno já está no tamanho máximo.'); return false; } if (r !== 'ok') { som('erro'); return false; } som('fita'); vibra([20, 40, 20]); avisoLongo('Terreno ampliado! A mata recuou e a fazenda ficou maior.'); salvar(); return true; }

// ---------- modo Obras: mover zonas e decorações pelo terreno ----------
let obras = false, arrasto = null;
function telaParaMundo(sx, sy) { const a = (sx - camX) / (32 * zoom), b = (sy - camY) / (16 * zoom); return [(a + b) / 2, (b - a) / 2]; }
function posValida(B, ignora) {
  const cl = clareira(); if (B.x0 < cl.x0 + 0.5 || B.x1 > cl.x1 - 0.5 || B.y0 < RIO[1] + 0.3 || B.y1 > cl.y1 - 0.3) return false;
  const sobre = (a, b) => a.x0 < b.x1 - 0.01 && a.x1 > b.x0 + 0.01 && a.y0 < b.y1 - 0.01 && a.y1 > b.y0 + 0.01;
  if (!(ignora && ignora.semRoca)) { const T = tilesCant(); for (let y = Math.floor(B.y0 + 0.01); y < B.y1 - 0.01; y++) for (let x = Math.floor(B.x0 + 0.01); x < B.x1 - 0.01; x++) if (T.has(x + ',' + y) && !(ignora && ignora.cant != null && S.rocaPos[ignora.cant] && S.rocaPos[ignora.cant][0] === x && S.rocaPos[ignora.cant][1] === y)) return false; } // canteiros arados
  for (const z of Object.keys(ZONAS).filter(zonaAtiva)) {
    if (ignora && ignora.zona === z) continue;
    if (ZONAS[z].itens) { const its = itensZona(z); for (let i = 0; i < its.length; i++) { if (ignora && ignora.item && ignora.item.z === z && ignora.item.i === i) continue; if (sobre(B, caixaItem(z, ...its[i]))) return false; } }
    else if (sobre(B, caixaZona(z))) return false;
  }
  for (let i = 0; i < (S.decos || []).length; i++) { const d = S.decos[i], D = DECO[d.t]; if (!D || D.rio || (ignora && ignora.deco === i)) continue; const w = D.w || 1, h = D.h || 1; if (sobre(B, { x0: d.x - w / 2, x1: d.x + w / 2, y0: d.y - h / 2, y1: d.y + h / 2 })) return false; }
  return true;
}
// desfazer: guarda como a fazenda estava antes de cada mudança feita no modo Obras
const histObras = [];
const fotoObras = () => JSON.stringify({ zonas: S.zonas || {}, itemPos: S.itemPos || {}, girada: S.girada || {}, vira: S.vira || {}, decos: (S.decos || []).map(d => [d.x, d.y, d.v]), roca: S.rocaPos || [] });
function guardaObras() { histObras.push(fotoObras()); if (histObras.length > 40) histObras.shift(); $('btDesfazer').disabled = false; }
function desfazObras() { if (!histObras.length) return false; const f = JSON.parse(histObras.pop());
  S.zonas = f.zonas; S.itemPos = f.itemPos; S.girada = f.girada; S.vira = f.vira; if (f.roca) { S.rocaPos = f.roca; poeCantVer(cantVer + 1); } (S.decos || []).forEach((d, i) => { const v = f.decos[i]; if (v) { d.x = v[0]; d.y = v[1]; if (v[2] === undefined) delete d.v; else d.v = v[2]; } });
  // bichos voltam para dentro do cercado de novo
  for (const b of bichos) { const z = Object.keys(ZONAS).find(k => (ZONAS[k].bichos || []).includes(b.id)); if (!z) continue; const B = caixaZona(z); if (b.x < B.x0 + 0.6 || b.x > B.x1 - 0.6 || b.y < B.y0 + 0.6 || b.y > B.y1 - 0.6) { b.x = B.x0 + 0.7 + Math.random() * (B.x1 - B.x0 - 1.4); b.y = B.y0 + 0.7 + Math.random() * (B.y1 - B.y0 - 1.4); } b.tx = b.x; b.ty = b.y; }
  montaBichos(); obrasSel = null; $('btGirar').disabled = true; $('btDesfazer').disabled = !histObras.length; som('pega'); vibra(6); salvar(); return true; }
let obrasSel = null; // o que foi tocado por último no modo Obras (para o botão Girar)
function entraObras(on) { obras = on; arrasto = null; obrasSel = null; histObras.length = 0; $('btDesfazer').disabled = true; setTimeout(reguaHud, 0); document.body.classList.toggle('obras', on); $('barraObras').hidden = !on; $('btGirar').disabled = true; if (!on) { salvar(); poeChaoCache(null); } }
function pegaNoMundo(sx, sy) { const [wx, wy] = telaParaMundo(sx, sy);
  // pelo desenho (regras/acerto.js): enfeite, construção ou casinha que aparece na frente no ponto tocado
  { const a = acerta(alvos.filter(q => q.r && ((q.tipo === 'deco' && S.decos[q.i]) || (q.tipo === 'prod' && q.zona) || (q.tipo === 'casa' && (q.zid || q.casaPrincipal)))), sx, sy, opcoesAcerto());
    if (a && a.tipo === 'deco') { const d = S.decos[a.i]; return { deco: a.i, ox: wx - d.x, oy: wy - d.y }; }
    if (a && a.tipo === 'prod') return { item: { z: a.zona, i: a.i }, ox: wx - a.x, oy: wy - a.y };
    if (a && a.casaPrincipal) return { item: { z: 'casa', i: 0 }, ox: wx - a.x, oy: wy - a.y };
    if (a && a.tipo === 'casa') { const b = caixaZona(a.zid); return { zona: a.zid, ox: wx - b.x0, oy: wy - b.y0 }; } }
  for (let i = (S.decos || []).length - 1; i >= 0; i--) { const d = S.decos[i], D = DECO[d.t] || {}, w = D.w || 1, h = D.h || 1; if (Math.abs(wx - d.x) < w / 2 + 0.3 && Math.abs(wy - d.y) < h / 2 + 0.3) return { deco: i, ox: wx - d.x, oy: wy - d.y }; }
  // construções uma a uma (a mais da frente primeiro)
  const cand = []; for (const z of Object.keys(ZONAS).filter(zonaAtiva)) if (ZONAS[z].itens) itensZona(z).forEach(([x, y], i) => { const b = caixaItem(z, x, y); if (wx > b.x0 - 0.2 && wx < b.x1 + 0.2 && wy > b.y0 - 0.2 && wy < b.y1 + 0.2) cand.push({ item: { z, i }, ox: wx - x, oy: wy - y, d: x + y }); });
  if (cand.length) return cand.sort((a, b) => b.d - a.d)[0];
  { const tx = Math.floor(wx), ty = Math.floor(wy); const i = (S.rocaPos || []).findIndex(q => q && q[0] === tx && q[1] === ty); if (i >= 0 && i < S.qtdCanteiros) return { cant: i, ox: wx - tx - 0.5, oy: wy - ty - 0.5 }; }
  for (const z of Object.keys(ZONAS).filter(zonaAtiva)) { if (ZONAS[z].itens) continue; const b = caixaZona(z); if (wx > b.x0 && wx < b.x1 && wy > b.y0 && wy < b.y1) return { zona: z, ox: wx - b.x0, oy: wy - b.y0 }; }
  return null; }
function caixaArrasto(a) {
  if (a.cant != null) return { x0: a.pos[0], y0: a.pos[1], x1: a.pos[0] + 1, y1: a.pos[1] + 1 };
  if (a.zona) { const [w, h] = dimZona(a.zona); return { x0: a.pos[0], y0: a.pos[1], x1: a.pos[0] + w, y1: a.pos[1] + h }; }
  if (a.item) return caixaItem(a.item.z, a.pos[0], a.pos[1]);
  const D = DECO[S.decos[a.deco].t], w = D.w || 1, h = D.h || 1; return { x0: a.pos[0] - w / 2, x1: a.pos[0] + w / 2, y0: a.pos[1] - h / 2, y1: a.pos[1] + h / 2 };
}
function moveArrasto(sx, sy) { if (!arrasto) return; arrasto.sx = sx; arrasto.sy = sy; moveArrasto2(sx, sy); const k = arrasto.pos && arrasto.pos.join(','); if (k && k !== arrasto.ult) { if (arrasto.ult) { som('tic'); if (arrasto.ok) vibra(3); } arrasto.ult = k; } }
function moveArrasto2(sx, sy) { const [wx, wy] = telaParaMundo(sx, sy);
  if (arrasto.cant != null) { arrasto.pos = [Math.floor(wx - arrasto.ox), Math.floor(wy - arrasto.oy)]; arrasto.ok = posValida(caixaArrasto(arrasto), { cant: arrasto.cant }); return; }
  if (arrasto.zona) { arrasto.pos = [Math.round(wx - arrasto.ox), Math.round(wy - arrasto.oy)]; arrasto.ok = posValida(caixaArrasto(arrasto), { zona: arrasto.zona }); }
  else if (arrasto.item) { arrasto.pos = [Math.round((wx - arrasto.ox) * 2) / 2, Math.round((wy - arrasto.oy) * 2) / 2]; arrasto.ok = posValida(caixaArrasto(arrasto), { item: arrasto.item }); }
  else { const d = S.decos[arrasto.deco], D = DECO[d.t], w = D.w || 1, h = D.h || 1; let x = Math.round(wx - arrasto.ox - w / 2) + w / 2, y = Math.round(wy - arrasto.oy - h / 2) + h / 2;
    if (D.rio) { y = (RIO[0] + RIO[1]) / 2; arrasto.pos = [x, y]; arrasto.ok = true; } else { arrasto.pos = [x, y]; arrasto.ok = posValida(caixaArrasto(arrasto), { deco: arrasto.deco }); } } }
// cercado muda de lugar: os bichos vão junto
function moveBichosZona(z, dx, dy) { const esp = ZONAS[z].bichos || []; for (const b of bichos) if (esp.includes(b.id)) { b.x += dx; b.y += dy; b.tx += dx; b.ty += dy; } }
function soltaArrasto() { if (!arrasto) return;
  obrasSel = arrasto.cant != null ? { cant: arrasto.cant } : arrasto.zona ? { zona: arrasto.zona } : arrasto.item ? { item: arrasto.item } : { deco: arrasto.deco }; $('btGirar').disabled = false;
  if (arrasto.ok && arrasto.pos && arrasto.pos.join(',') !== (arrasto.ini || '')) guardaObras();
  if (arrasto.ok && arrasto.pos) {
    if (arrasto.zona) { const [ax, ay] = posZona(arrasto.zona); S.zonas = Object.assign({}, S.zonas, { [arrasto.zona]: arrasto.pos }); moveBichosZona(arrasto.zona, arrasto.pos[0] - ax, arrasto.pos[1] - ay); montaBichos(); }
    else if (arrasto.item) { const { z, i } = arrasto.item, [zx, zy] = posZona(z); S.itemPos = Object.assign({}, S.itemPos, { [z]: Object.assign({}, (S.itemPos || {})[z], { [i]: [arrasto.pos[0] - zx, arrasto.pos[1] - zy] }) }); }
    else if (arrasto.cant != null) { S.rocaPos[arrasto.cant] = arrasto.pos.slice(); poeCantVer(cantVer + 1); }
    else { S.decos[arrasto.deco].x = arrasto.pos[0]; S.decos[arrasto.deco].y = arrasto.pos[1]; }
    som('assenta'); vibra([10, 30, 14]); assenta(caixaArrasto(arrasto)); salvar();
  } else if (arrasto.pos) { som('erro'); vibra([30, 40, 30]); aviso('Aí não dá: está em cima de outra coisa ou da roça.'); }
  arrasto = null; }
// girar: construção e enfeite viram de lado; cercado troca largura e profundidade (se couber)
function girar(sel) { sel = sel || obrasSel; if (!sel || sel.cant != null) return false; guardaObras();
  if (sel.zona) { const z = sel.zona, velho = caixaZona(z), p0 = posZona(z); S.girada = Object.assign({}, S.girada, { [z]: !(S.girada && S.girada[z]) }); const [w, h] = dimZona(z);
    // gira em volta do centro; se não couber, procura o lugar livre mais perto
    const cx0 = Math.round((velho.x0 + velho.x1 - w) / 2), cy0 = Math.round((velho.y0 + velho.y1 - h) / 2), cands = [];
    for (let dy = -10; dy <= 10; dy++) for (let dx = -10; dx <= 10; dx++) cands.push([cx0 + dx, cy0 + dy, dx * dx + dy * dy]);
    const achou = cands.sort((a, b) => a[2] - b[2]).find(([x, y]) => posValida({ x0: x, y0: y, x1: x + w, y1: y + h }, { zona: z }));
    if (!achou) { S.girada[z] = !S.girada[z]; histObras.pop(); $('btDesfazer').disabled = !histObras.length; som('erro'); aviso('Girado não cabe aqui. Mude de lugar antes.'); return false; }
    S.zonas = Object.assign({}, S.zonas, { [z]: [achou[0], achou[1]] }); moveBichosZona(z, achou[0] - p0[0], achou[1] - p0[1]); const novo = caixaZona(z); for (const b of bichos) if ((ZONAS[z].bichos || []).includes(b.id)) { b.x = Math.min(Math.max(b.x, novo.x0 + 0.7), novo.x1 - 0.7); b.y = Math.min(Math.max(b.y, novo.y0 + 0.7), novo.y1 - 0.7); b.tx = b.x; b.ty = b.y; } montaBichos(); }
  else if (sel.item) { const k = sel.item.z + ':' + sel.item.i, atual = viraItem(sel.item.z, sel.item.i, sel.item.z !== 'casa' && sel.item.i % 2 === 1); S.vira = Object.assign({}, S.vira, { [k]: !atual }); }
  else { const d = S.decos[sel.deco], atual = 'v' in d ? d.v : (sel.deco % 2 === 1 && d.t === 'cerejeira'); d.v = !atual; }
  som('planta'); vibra(10); salvar(); return true; }
// onde a coisa estava quando foi pega (fica marcada de leve enquanto arrasta)
function origemArrasto(a) { if (a.cant != null) { const q = S.rocaPos[a.cant]; return { x0: q[0], y0: q[1], x1: q[0] + 1, y1: q[1] + 1 }; } if (a.zona) return caixaZona(a.zona); if (a.item) { const [x, y] = itensZona(a.item.z)[a.item.i]; return caixaItem(a.item.z, x, y); } const d = S.decos[a.deco], D = DECO[d.t] || {}, w = D.w || 1, h = D.h || 1; return { x0: d.x - w / 2, x1: d.x + w / 2, y0: d.y - h / 2, y1: d.y + h / 2 }; }
// prévia: enquanto arrasta, a própria construção acompanha o dedo (o jogo desenha como se já estivesse lá)
function comPrevia(fn) { if (!obras || !arrasto || !arrasto.pos) return fn(); let desfaz = () => {}; poeNaPrevia(true);
  try {
    if (arrasto.cant != null) { const i = arrasto.cant, velho = S.rocaPos[i]; S.rocaPos[i] = arrasto.pos; poeCantVer(cantVer + 1); desfaz = () => { S.rocaPos[i] = velho; poeCantVer(cantVer + 1); }; }
    else if (arrasto.zona) { const z = arrasto.zona, velho = S.zonas, [ax, ay] = posZona(z), dx = arrasto.pos[0] - ax, dy = arrasto.pos[1] - ay; S.zonas = Object.assign({}, velho, { [z]: arrasto.pos }); moveBichosZona(z, dx, dy); desfaz = () => { S.zonas = velho; moveBichosZona(z, -dx, -dy); }; }
    else if (arrasto.item) { const { z, i } = arrasto.item, velho = S.itemPos, [zx, zy] = posZona(z); S.itemPos = Object.assign({}, velho, { [z]: Object.assign({}, (velho || {})[z], { [i]: [arrasto.pos[0] - zx, arrasto.pos[1] - zy] }) }); desfaz = () => { S.itemPos = velho; }; }
    else { const d = S.decos[arrasto.deco], x = d.x, y = d.y; d.x = arrasto.pos[0]; d.y = arrasto.pos[1]; desfaz = () => { d.x = x; d.y = y; }; }
    fn();
  } finally { desfaz(); poeNaPrevia(false); } }
// arrastando perto da borda da tela, a câmera anda sozinha
function bordaObras(dt) { if (!obras || !arrasto || arrasto.sx == null) return; const m = 56, v = 420 * dt; let vx = 0, vy = 0;
  if (arrasto.sx < m) vx = v; else if (arrasto.sx > W - m) vx = -v; if (arrasto.sy < m + 60) vy = v; else if (arrasto.sy > H - m) vy = -v;
  if (vx || vy) { poeCamX(camX + (vx)); poeCamY(camY + (vy)); limitaCam(); moveArrasto(arrasto.sx, arrasto.sy); } }
// ao assentar: poeirinha e um anel que se abre no chão
let aneis = [];
function assenta(B) { aneis.push({ B, t: 0 }); const n = Math.max(4, Math.round((B.x1 - B.x0 + B.y1 - B.y0) * 1.5)); for (let k = 0; k < Math.min(n, 14); k++) { const u = k / n; const [x, y] = u < 0.25 ? [B.x0 + (B.x1 - B.x0) * u * 4, B.y1] : u < 0.5 ? [B.x1, B.y0 + (B.y1 - B.y0) * (u - 0.25) * 4] : u < 0.75 ? [B.x0 + (B.x1 - B.x0) * (u - 0.5) * 4, B.y0] : [B.x0, B.y0 + (B.y1 - B.y0) * (u - 0.75) * 4]; poofs.push({ wx: x, wy: y, t: 0.25 }); } }
// modo arar: mostra de leve as casas livres em volta da roça
function desenhaArar(s) { if (!modoArar) return; const r = caixaRoca(), c0 = clareira(); c.lineWidth = 1.5;
  for (let y = Math.max(Math.floor(RIO[1]) + 1, Math.floor(r.y0) - 4); y < Math.min(c0.y1, r.y1 + 4); y++) for (let x = Math.max(Math.floor(c0.x0), Math.floor(r.x0) - 4); x < Math.min(c0.x1, r.x1 + 4); x++) { if (!casaLivre(x, y)) continue; const [px, py] = proj(x + 0.5, y + 0.5); DES.losango(c, px, py, TW / 2 * s * .8, TH / 2 * s * .8); c.strokeStyle = 'rgba(255,255,255,.35)'; c.stroke(); } }
// contorno das zonas no modo Obras
function desenhaObras(s) { if (!obras) return;
  const caixa = (B, cor, fundo) => { const p = [proj(B.x0, B.y0), proj(B.x1, B.y0), proj(B.x1, B.y1), proj(B.x0, B.y1)]; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); if (fundo) { c.fillStyle = fundo; c.fill(); } c.setLineDash([6, 4]); c.lineDashOffset = cor === '#fff' ? 0 : -tempo * 18; c.lineWidth = cor === '#fff' ? 2 : 3; c.strokeStyle = cor; c.stroke(); c.setLineDash([]); c.lineDashOffset = 0; };
  const nome = (t, x, y) => { const [px, py] = proj(x, y); c.font = '800 13px "Baloo 2", Nunito'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#3b2412'; c.fillStyle = '#fff'; c.strokeText(t, px, py + 14); c.fillText(t, px, py + 14); };
  for (const z of Object.keys(ZONAS).filter(zonaAtiva)) {
    if (ZONAS[z].itens) { itensZona(z).forEach(([x, y], i) => { const sel = obrasSel && obrasSel.item && obrasSel.item.z === z && obrasSel.item.i === i; caixa(caixaItem(z, x, y), sel ? '#ffd23f' : '#fff', sel ? 'rgba(255,210,63,.2)' : 'rgba(255,255,255,.08)'); }); const [x, y] = itensZona(z)[0]; nome(ZONAS[z].nome, x, y - PE_ITEM[z] / 2); }
    else { const b = caixaZona(z), sel = obrasSel && obrasSel.zona === z; caixa(b, sel ? '#ffd23f' : '#fff', sel ? 'rgba(255,210,63,.18)' : 'rgba(255,255,255,.08)'); nome(ZONAS[z].nome, (b.x0 + b.x1) / 2, b.y0); }
  }
  if (obrasSel && obrasSel.cant != null && S.rocaPos[obrasSel.cant]) { const q = S.rocaPos[obrasSel.cant]; caixa({ x0: q[0], y0: q[1], x1: q[0] + 1, y1: q[1] + 1 }, '#ffd23f', 'rgba(255,210,63,.2)'); }
  if (arrasto && arrasto.pos) { const B = caixaArrasto(arrasto);
    if (arrasto.orig) { c.globalAlpha = 0.5; caixa(arrasto.orig, '#cfc3a8', 'rgba(60,40,20,.12)'); c.globalAlpha = 1; }
    // grade de encaixe em volta do que está sendo arrastado
    const cx0 = (B.x0 + B.x1) / 2, cy0 = (B.y0 + B.y1) / 2, R = 3.5; c.fillStyle = '#fff';
    for (let gy = Math.floor(B.y0 - R); gy <= Math.ceil(B.y1 + R); gy++) for (let gx = Math.floor(B.x0 - R); gx <= Math.ceil(B.x1 + R); gx++) { const dd = Math.max(0, Math.hypot(Math.max(B.x0 - gx, 0, gx - B.x1), Math.max(B.y0 - gy, 0, gy - B.y1))); if (dd > R) continue; const [px, py] = proj(gx, gy); c.globalAlpha = 0.55 * (1 - dd / R); c.fillRect(px - 1.5, py - 1, 3, 2); }
    c.globalAlpha = 1; caixa(B, arrasto.ok ? '#7dff5a' : '#ff5a4a', arrasto.ok ? 'rgba(125,255,90,.25)' : 'rgba(255,90,74,.3)'); }
  for (const a of aneis) { a.t += 1 / 60; const k = a.t * 1.6, B = a.B, e = 0.15 + k * 0.9; c.globalAlpha = Math.max(0, 1 - k); caixa({ x0: B.x0 - e, x1: B.x1 + e, y0: B.y0 - e, y1: B.y1 + e }, '#fff8c8'); c.globalAlpha = 1; }
  aneis = aneis.filter(a => a.t < 0.6); }
// os outros módulos não podem trocar um valor importado: trocam por aqui
function poeArrasto(v) { return (arrasto = v); }
function poeObrasSel(v) { return (obrasSel = v); }
export { compraDeco, desenhaDecos, luzDecos, ampliaTerreno, obras, arrasto, telaParaMundo, posValida, fotoObras, desfazObras, obrasSel, entraObras, pegaNoMundo, moveArrasto, soltaArrasto, girar, origemArrasto, comPrevia, bordaObras, desenhaArar, desenhaObras, poeArrasto, poeObrasSel };
