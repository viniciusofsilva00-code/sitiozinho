// Gestos: toque, arraste, pinça e roda do mouse; toque pelo desenho (máscaras) e toques por segundo.
import { ECON as E } from '../regras/economia.js';
import { FEIRA_ATIVA } from '../regras/liberacao.js';
import { zonaDoBicho } from '../regras/funcionarios.js';
import { acerta, mascaraDe, FOLGA, FOLGA_CEL } from '../regras/acerto.js';
import { $, S, tem, porSegSemBuff, valorToque, custoArar, prontoZona, estadoCanteiro, fmt, ganhar, som, vibra, aviso, modoArar, atualizaArar, casaLivre, campo, ararEm, cv, camX, camY, limitaCam, zoomEm, alvos, moedasCai, faisca, flutua, colher, abreSementes, pegaJoaninha, tempo, desenha, vagaPegos, abreFeira, pegaFruta, sobeFervor, achaCarta, segredoToque, obras, arrasto, telaParaMundo, pegaNoMundo, moveArrasto, soltaArrasto, origemArrasto, comPrevia, abreEvol, abreCruza, colherZona, abrePesca, heroiPulo, FALAS_HEROI, poeCamX, poeCamY, poeMoedasCai, poeArrasto, poeHeroiPulo } from '../modulos.js';
// ---------- toque e arraste ----------
const toques = new Map(); let arrastou = false, pinca = 0;
// toque limpo (PLANO 0.7): sem menu do toque longo, sem lupa do iOS e sem arrastar as imagens da interface
cv.addEventListener('contextmenu', ev => ev.preventDefault());
document.addEventListener('dragstart', ev => { if (ev.target && ev.target.tagName === 'IMG') ev.preventDefault(); });
cv.addEventListener('pointerdown', ev => { if (ev.pointerType === 'touch') ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) {} if (obras && toques.size === 0) { desenha(); const pg = pegaNoMundo(ev.clientX, ev.clientY); if (pg) { poeArrasto(pg); pg.orig = origemArrasto(pg); som('pega'); vibra(8); moveArrasto(ev.clientX, ev.clientY); pg.ini = pg.pos && pg.pos.join(','); toques.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, obra: true }); return; } } toques.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY }); arrastou = false; if (toques.size === 2) { const [a, b] = [...toques.values()]; pinca = Math.hypot(a.x - b.x, a.y - b.y); } });
cv.addEventListener('pointermove', ev => {
  const t = toques.get(ev.pointerId); if (!t) { if (obras && ev.pointerType === 'mouse') cv.style.cursor = pegaNoMundo(ev.clientX, ev.clientY) ? 'grab' : 'default'; return; }
  if (t.obra) { moveArrasto(ev.clientX, ev.clientY); return; }
  if (toques.size === 2) { t.x = ev.clientX; t.y = ev.clientY; const [a, b] = [...toques.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinca) zoomEm(d / pinca, (a.x + b.x) / 2, (a.y + b.y) / 2); pinca = d; arrastou = true; return; }
  const dx = ev.clientX - t.x, dy = ev.clientY - t.y; t.x = ev.clientX; t.y = ev.clientY;
  if (Math.hypot(t.x - t.x0, t.y - t.y0) > 10) arrastou = true;
  if (arrastou) { poeCamX(camX + (dx)); poeCamY(camY + (dy)); limitaCam(); cv.style.cursor = 'grabbing'; }
});
// toque fantasma: o navegador gera um clique logo depois do toque, no mesmo ponto. Se o toque abriu um diálogo
// (sementes, evolução, feira…), esse clique cairia dentro dele. O primeiro clique fora do mapa nos 350 ms seguintes é engolido.
let engoleCliqueAte = 0;
addEventListener('click', ev => { if (!engoleCliqueAte) return; const dentro = performance.now() < engoleCliqueAte; engoleCliqueAte = 0; if (dentro && ev.target !== cv) { ev.preventDefault(); ev.stopImmediatePropagation(); } }, true);
const solta = ev => { const t = toques.get(ev.pointerId); toques.delete(ev.pointerId); if (t && t.obra) { soltaArrasto(); return; } if (obras) { cv.style.cursor = 'grab'; return; } cv.style.cursor = 'grab'; if (toques.size < 2) pinca = 0; if (t && !arrastou && ev.type === 'pointerup') { engoleCliqueAte = performance.now() + 350; tocar(ev.clientX, ev.clientY); } };
cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
cv.addEventListener('wheel', ev => { ev.preventDefault(); zoomEm(ev.deltaY < 0 ? 1.1 : 1 / 1.1, ev.clientX, ev.clientY); }, { passive: false });

// máscara de alfa de cada sprite, gerada uma vez (a 1/4 do tamanho) no primeiro toque que precisar dela
const MASCARAS = {};
function mascaraSpr(n) { if (MASCARAS[n]) return MASCARAS[n]; const im = DES.IMG[n]; if (!im || !im.complete || !im.naturalWidth) return null;
  try { const k = document.createElement('canvas'); k.width = im.naturalWidth; k.height = im.naturalHeight; const g = k.getContext('2d'); g.drawImage(im, 0, 0); MASCARAS[n] = mascaraDe(g.getImageData(0, 0, k.width, k.height).data, k.width, k.height); } catch (e) { return null; }
  return MASCARAS[n]; }
const opcoesAcerto = () => ({ mascara: mascaraSpr, folga: matchMedia('(pointer: coarse)').matches ? FOLGA_CEL : FOLGA });
// ganho dos toques nos últimos 2 s: entra no "por segundo" do topo enquanto você toca
let toquesRecentes = [];
const ganhoToquesPorSeg = () => { const ag = Date.now(); toquesRecentes = toquesRecentes.filter(q => ag - q.t < 2000); return toquesRecentes.length ? toquesRecentes.reduce((a, q) => a + q.v, 0) / 2 : 0; };
function ganhaToque(wx, wy) { sobeFervor(); const sorte = tem('m7') && Math.random() < 0.02, v = valorToque() * (sorte ? 50 : 1); ganhar(v); toquesRecentes.push({ t: Date.now(), v }); S.toques++; flutua(wx, wy, (sorte ? 'SORTE! +' : '+') + fmt(v), sorte ? '#ffe14d' : undefined, sorte ? 44 : undefined); if (sorte) som('fita'); return v; }
function tocar(x, y) {
  if (modoArar) { const [wx, wy] = telaParaMundo(x, y), tx = Math.floor(wx), ty = Math.floor(wy); if (ararEm(tx, ty)) { atualizaArar(); } else if (!casaLivre(tx, ty)) { som('erro'); aviso('Aí não dá para arar.'); } else { som('erro'); aviso(`Arar custa ${fmt(custoArar())}`); } return; }
  comPrevia(desenha); // garante caixas de toque atualizadas com a câmera atual
  const alvo = acerta(alvos, x, y, opcoesAcerto());
  if (!alvo) return;
  faisca(x, y); vibra(alvo.tipo === 'joaninha' || alvo.tipo === 'fruta' ? 20 : 8);
  if (!S.dicaVista) { S.dicaVista = true; $('dicaIni').hidden = true; }
  segredoToque(alvo);
  if (alvo.tipo === 'joaninha') return pegaJoaninha();
  if (alvo.tipo === 'fruta') return pegaFruta(alvo.f, (alvo.x0 + alvo.x1) / 2, (alvo.y0 + alvo.y1) / 2);
  if (alvo.tipo === 'caminhao') return FEIRA_ATIVA ? abreFeira() : undefined;
  if (alvo.tipo === 'evol') return abreEvol(alvo.z);
  if (alvo.tipo === 'vagalume') { vagaPegos.set(alvo.i, alvo.id); if ([...vagaPegos.values()].filter(v => v === alvo.id).length >= 12) achaCarta('c4'); const v = (porSegSemBuff() * 30 + 5) * (tem('k3') ? 3 : 1); ganhar(v); faisca(alvo.px, alvo.py); for (let k = 0; k < 3; k++) faisca(alvo.px + (k - 1) * 14, alvo.py - 6); aviso('Vaga-lume! +' + fmt(v)); som('colhe'); return; }
  if (alvo.tipo === 'moeda') { const v = porSegSemBuff() * 30 + 10; ganhar(v); poeMoedasCai(moedasCai.filter(m => m !== alvo.m)); aviso('+' + fmt(v)); som('colhe'); return; }
  if (alvo.tipo === 'lote') { colherZona(alvo.z, alvo.x, alvo.y); return; }
  { const zt = alvo.tipo === 'bicho' ? zonaDoBicho(alvo.b.id) : alvo.tipo === 'prod' ? zonaDoBicho(alvo.id) : alvo.zid; if (zt && prontoZona(zt)) { colherZona(zt, alvo.x || alvo.b.x, alvo.y || alvo.b.y); if (alvo.b) alvo.b.pulo = 1; return; } }
  if (alvo.tipo === 'heroi') { poeHeroiPulo(tempo + 0.45); ganhaToque(alvo.x, alvo.y); flutua(alvo.x, alvo.y - 1, FALAS_HEROI[Math.floor(Math.random() * FALAS_HEROI.length)], '#ffffff', 30); som('toque'); vibra(8); return; }
  if (alvo.tipo === 'bicho') { alvo.b.pulo = 1; ganhaToque(alvo.b.x, alvo.b.y); som('bicho'); return; }
  if (alvo.tipo === 'deco' && S.decos[alvo.i] && S.decos[alvo.i].t === 'cruzador') { som('toque'); abreCruza(); return; }
  if (alvo.tipo === 'deco' && S.decos[alvo.i] && S.decos[alvo.i].t === 'lago') { som('toque'); abrePesca(); return; }
  if (alvo.tipo === 'casa' || alvo.tipo === 'prod' || alvo.tipo === 'deco') { ganhaToque(alvo.x, alvo.y); som('toque'); return; }
  if (alvo.tipo === 'arar') { const cst = custoArar(); if (ararEm()) { som('compra'); aviso('Canteiro arado!'); } else aviso(`Arar custa ${fmt(cst)}`); return; }
  if (alvo.tipo === 'canteiro') {
    const i = alvo.i, st = estadoCanteiro(i), [wx, wy] = campo(i);
    if (st.vazio) return abreSementes(i);
    if (st.pronto) return colher(i);
    S.canteiros[i].rega = (S.canteiros[i].rega || 0) + E.REGA_SEG * (tem('t7') ? 2 : 1);
    ganhaToque(wx, wy); flutua(wx, wy, `${st.s.nome} ${Math.floor(st.frac * 100)}%`, '#c9f29b', 8); som('toque');
  }
}
export { opcoesAcerto, ganhoToquesPorSeg, ganhaToque };
