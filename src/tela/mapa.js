// Desenho do mapa: cercas, zonas, bichos, roça, céu e ciclo dia/noite, moinho, chão em cache e a mata do fundo.
import { ECON as E } from '../regras/economia.js';
import { EVOL } from '../dados/construcoes.js';
import { faixaEvol, idxArte } from '../regras/evolucao.js';
import { TW, TH, D, S, zonaAtiva, custoArar, estadoCanteiro, nivelEvol, sprEvol, fmt, aviso, INICIO_ROCA, modoArar, campo, casaDoMais, ZONAS, ZONA_DE, itensZona, PE_ITEM, caixaZona, viraItem, SEDE, LIMITE, RIO, hash, ilha, limpo, MATA, FLORES, mapaDe, MUNDO, chaveMapa, montaMapa, bichos, c, W, H, DPR, zoom, camX, camY, proj, flut, alvos, joaninha, moedasCai, poofs, pulos, faiscas, nuvens, passaros, voo, desenhaCaminhao, desenhaChuva, faseCasa, desenhaDecos, luzDecos, obras, desenhaArar, desenhaObras, levanta, sombraLevanta, festaEsc, desenhaEvolMapa, desenhaLotes, heroiPulo, poeAlvos } from '../modulos.js';
// lance de cerca desenhado pixel a pixel (16 px de lote, pixel grande como o resto da arte)
const LANCES = {};
function lanceCerca(porteira) {
  const ch = porteira === 'm' ? 'm' : porteira ? 'p' : 'c'; if (LANCES[ch]) return LANCES[ch]; const soMourao = ch === 'm'; if (soMourao) porteira = false;
  const W2 = 20, H2 = 22, cv2 = document.createElement('canvas'); cv2.width = W2; cv2.height = H2; const g = cv2.getContext('2d');
  const px = (x, y, cor) => { g.fillStyle = cor; g.fillRect(x, y, 1, 1); };
  const OL = '#3b2412', C1 = porteira ? '#e8b878' : '#d79a5a', C2 = porteira ? '#c98f4e' : '#b07238', C3 = porteira ? '#8e5a2a' : '#7a4a22';
  const chao = x => 12 + Math.floor((x - 2) / 2); // linha do chão, descendo 1 a cada 2 px
  // ripas (duas), com contorno, luz em cima e sombra embaixo; veio da madeira a cada tantos pixels
  if (!soMourao) for (const h of porteira ? [3, 6, 9] : [4, 8]) for (let x = 3; x <= 18; x++) { const y = chao(x) - h; px(x, y - 1, OL); px(x, y, C1); px(x, y + 1, (x * 7 + h) % 9 === 0 ? C3 : C2); px(x, y + 2, OL); }
  if (porteira) for (let x = 4; x <= 17; x++) { const y = chao(x) - 3 - Math.round((x - 4) * 6 / 13); px(x, y, C1); px(x, y + 1, OL); } // travessa da porteira
  // mourão no começo do lance: 3 px de largura, topo chanfrado
  const x0 = 1, yb = chao(2) + 1, yt = yb - 13;
  for (let y = yt; y <= yb; y++) { px(x0 - 1, y, OL); px(x0, y, '#9a6230'); px(x0 + 1, y, '#7a4a22'); px(x0 + 2, y, C3); px(x0 + 3, y, OL); }
  px(x0, yt - 1, OL); px(x0 + 1, yt - 1, OL); px(x0 + 2, yt - 1, OL); px(x0, yt, '#c98f4e'); px(x0 + 1, yt, '#c98f4e'); px(x0 - 1, yb + 1, '#2a4a1488'); px(x0 + 3, yb + 1, '#2a4a1488');
  return (LANCES[ch] = cv2);
}

// ---------- desenho ----------
let tempo = 0, prontos = 0;
function desenha() {
  c.setTransform(DPR, 0, 0, DPR, 0, 0); c.imageSmoothingEnabled = false;
  const s = zoom; poeAlvos([]); const spr = DES.spr, cx = DES.caixaSpr;
  if (MUNDO && mapaDe !== chaveMapa()) montaMapa();
  { if (!fundoCeu || fundoCeu.h !== H) { fundoCeu = c.createLinearGradient(0, 0, 0, H); fundoCeu.addColorStop(0, '#4f9a33'); fundoCeu.addColorStop(1, '#438a2b'); fundoCeu.h = H; } c.fillStyle = fundoCeu; c.fillRect(0, 0, W, H); }
  // chão pronto numa imagem só (grama, rio, caminho)
  const ch = chao();
  // desenha só o pedaço do chão que aparece na tela (a imagem inteira, grande, travava o celular a cada quadro)
  if (ch) { const dx = camX - ch.ox * s, dy = camY - ch.oy * s, u0 = Math.max(0, Math.floor(-dx / s)), v0 = Math.max(0, Math.floor(-dy / s)), u1 = Math.min(ch.cv.width, Math.ceil((W - dx) / s) + 1), v1 = Math.min(ch.cv.height, Math.ceil((H - dy) / s) + 1);
    if (u1 > u0 && v1 > v0) c.drawImage(ch.cv, u0, v0, u1 - u0, v1 - v0, dx + u0 * s, dy + v0 * s, (u1 - u0) * s, (v1 - v0) * s); }
  // brilho da água
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = Math.max(1, 1.5 * s);
  // brilhos do rio num traço só (24 traços separados travavam o quadro no celular)
  c.globalAlpha = 0.7; c.beginPath(); for (let i = 0; i < 24; i++) { if (Math.sin(tempo * 2 + i) < -0.2) continue; const k = ((tempo * 0.03 + i / 24) % 1) * 56 - 16; const [x1, y1] = proj(k, RIO[0] + 0.5 + (i % 2) * 1.0); c.moveTo(x1 - 6 * s, y1); c.lineTo(x1 + 6 * s, y1 + 3 * s); } c.stroke();
  c.globalAlpha = 1;
  const somb = (px, py, rx) => { c.fillStyle = 'rgba(20,40,10,.22)'; c.beginPath(); c.ellipse(px, py, rx * s, rx * 0.45 * s, 0, 0, 7); c.fill(); };
  // itens ordenados por profundidade
  const itens = [];
  MATA.forEach(([x, y, k, n, anel], i) => { const [qx, qy] = proj(x, y); if (qx < -90 * s || qx > W + 90 * s || qy < -20 || qy > H + 160 * s) return; itens.push({ d: x + y, f: () => { const [px, py] = [qx, qy]; if (anel >= 0) somb(px, py, 18 * k); spr(c, anel >= 2 ? n + '_e' : n, px, py, s, k * (n === 'ipe' ? 0.8 : 0.95), i % 2 === 1); } }); });
  FLORES.forEach(([x, y, cor], i) => itens.push({ d: x + y - 0.5, f: () => { const [px, py] = proj(x, y); if (i % 4 === 0) { spr(c, 'arbusto', px, py, s); return; } const q = Math.max(1, Math.round(2 * s)); c.fillStyle = cor; c.fillRect(px - q, py - 2 * q, q * 2, q * 2); c.fillRect(px + 3 * q, py - q, q * 2, q * 2); c.fillRect(px - 4 * q, py, q * 2, q * 2); c.fillStyle = '#ffe14d'; c.fillRect(px - q / 2, py - 1.5 * q, q, q); } }));
  // cerca em volta da fazenda inteira: mesmo lance dos cercados, porteira onde a estrada sai, aberta sobre o rio
  { const I = ilha(), k4 = [[I.x0, I.y0], [I.x1, I.y0], [I.x1, I.y1], [I.x0, I.y1]], sc = 2 * s;
    for (let k = 0; k < 4; k++) { const [ax, ay] = k4[k], [bx, by] = k4[(k + 1) % 4], n = Math.round(Math.hypot(bx - ax, by - ay));
      for (let i = 0; i < n; i++) { let x1 = ax + (bx - ax) * i / n, y1 = ay + (by - ay) * i / n, x2 = ax + (bx - ax) * (i + 1) / n, y2 = ay + (by - ay) * (i + 1) / n; if (x2 + y2 < x1 + y1) [x1, y1, x2, y2] = [x2, y2, x1, y1];
        const ym = (y1 + y2) / 2; if (ym > RIO[0] && ym < RIO[1] && x1 === x2) continue; // rio passa por baixo
        const [pa, pb] = proj(x1, y1); if (pa < -80 * s || pa > W + 80 * s || pb < -60 * s || pb > H + 60 * s) continue;
        const porteira = x1 === x2 && x1 === I.x1 && ym > 5 && ym < 6;
        itens.push({ d: (x1 + x2) / 2 + ym, f: () => { const [pa, pb] = proj(x1, y1), [qa, qb] = proj(x2, y2), esq = qa < pa, im = lanceCerca(porteira), x = Math.min(pa, qa), y = Math.min(pb, qb);
          c.save(); if (esq) { c.translate(pa + 2 * sc, 0); c.scale(-1, 1); c.drawImage(im, 0, y - 12 * sc, im.width * sc, im.height * sc); } else c.drawImage(im, x - 2 * sc, y - 12 * sc, im.width * sc, im.height * sc); c.restore(); } }); } }
    { const [x, y] = k4[2]; itens.push({ d: x + y, f: () => { const [pa, pb] = proj(x, y), im = lanceCerca('m'); c.drawImage(im, pa - 2 * sc, pb - 12 * sc, im.width * sc, im.height * sc); } }); } }
  // cercados em pixel art: um lance por lote, mourões nos cantos, porteira no lado de cima; casinha de cada bicho no canto
  for (const zid of Object.keys(ZONAS)) { const Z = ZONAS[zid]; if (!Z.cerca || !zonaAtiva(zid)) continue; if (false) continue; const B = caixaZona(zid), k4 = [[B.x0, B.y0], [B.x1, B.y0], [B.x1, B.y1], [B.x0, B.y1]], sc = 2 * s;
    for (let k = 0; k < 4; k++) { const [ax, ay] = k4[k], [bx, by] = k4[(k + 1) % 4], n = Math.round(Math.hypot(bx - ax, by - ay));
      for (let i = 0; i < n; i++) { let x1 = ax + (bx - ax) * i / n, y1 = ay + (by - ay) * i / n, x2 = ax + (bx - ax) * (i + 1) / n, y2 = ay + (by - ay) * (i + 1) / n; if (x2 + y2 < x1 + y1) [x1, y1, x2, y2] = [x2, y2, x1, y1];
        const porteira = k === 0 && i === Math.floor(n / 2);
        itens.push({ d: (x1 + x2) / 2 + (y1 + y2) / 2, f: () => { const [pa, pb] = proj(x1, y1), [qa, qb] = proj(x2, y2); const esq = qa < pa;
          const im = lanceCerca(porteira), x = Math.min(pa, qa), y = Math.min(pb, qb);
          c.save(); if (esq) { c.translate(pa + 2 * sc, 0); c.scale(-1, 1); c.drawImage(im, 0, y - 12 * sc, im.width * sc, im.height * sc); } else c.drawImage(im, x - 2 * sc, y - 12 * sc, im.width * sc, im.height * sc); c.restore(); } }); } }
    { const [x, y] = k4[2]; itens.push({ d: x + y, f: () => { const [pa, pb] = proj(x, y), im = lanceCerca('m'); c.drawImage(im, pa - 2 * sc, pb - 12 * sc, im.width * sc, im.height * sc); } }); }
    if (Z.casinha) { const fx = EVOL[zid] ? faixaEvol(nivelEvol(zid)) : 0, cx2 = B.x0 + Math.min(1.6 + 0.45 * fx, (B.x1 - B.x0) / 2), cy2 = B.y0 + Math.min(1.5 + 0.45 * fx, (B.y1 - B.y0) / 2), sp = EVOL[zid] ? sprEvol(zid) : Z.casinha; itens.push({ d: cx2 + cy2, f: () => { const [px, py] = proj(cx2, cy2); c.fillStyle = 'rgba(122,82,44,.55)'; c.beginPath(); c.ellipse(px, py - 2 * s, (26 + 5 * fx) * s, (13 + 2.5 * fx) * s, 0, 0, Math.PI * 2); c.fill(); somb(px, py, 20); const kc = (EVOL[zid] ? 1.2 + 0.14 * fx + 0.01 * (nivelEvol(zid) % 7) : 1) * festaEsc(zid), gc = !!(S.girada && S.girada[zid]); spr(c, sp, px, py, s, kc, gc); alvos.push({ ...cx(sp, px, py, s), r: DES.retSpr(sp, px, py, s, kc, gc), tipo: 'casa', x: cx2, y: cy2, zid }); } }); } }
  // canteiros
  prontos = 0;
  for (let i = 0; i < S.qtdCanteiros; i++) {
    const [x, y] = campo(i), st = estadoCanteiro(i); if (st.pronto) prontos++;
    itens.push({ d: x + y - 0.9, f: () => { const [px, py] = proj(x, y); spr(c, 'terra', px, py, s); alvos.push({ x0: px - 30 * s, x1: px + 30 * s, y0: py - 28 * s, y1: py + 16 * s, tipo: 'canteiro', i }); } });
    if (!st.vazio) itens.push({ d: x + y, f: () => { const [px, py] = proj(x, y);
      if (st.frac < 0.55) spr(c, 'broto', px, py, s, 0.7 + st.frac * 0.6);
      else { const bal = st.pronto ? 1 + Math.sin(tempo * 3 + i) * 0.025 : 0.75 + st.frac * 0.2; if (!st.pronto) c.globalAlpha = 0.9; spr(c, st.s.id, px, py, s, bal); c.globalAlpha = 1; }
      if (st.pronto) D.brilho(c, px, py, s, tempo + i); } });
  }
  // canteiro para arar
  if (S.qtdCanteiros < E.CANTEIRO.max && !modoArar) { const [cx0, cy0] = casaDoMais(), x = cx0 + 0.5, y = cy0 + 0.5; itens.push({ d: x + y, f: () => { const [px, py] = proj(x, y); const pul = 1 + Math.sin(tempo * 4) * 0.04; DES.losango(c, px, py, TW / 2 * s * .84 * pul, TH / 2 * s * .84 * pul); c.fillStyle = 'rgba(255,255,255,.18)'; c.fill(); c.setLineDash([5 * s, 4 * s]); c.strokeStyle = '#fff'; c.lineWidth = 2 * s; c.stroke(); c.setLineDash([]); c.fillStyle = '#fff'; c.strokeStyle = '#3b6d12'; c.lineWidth = 3 * s; c.font = `800 ${20 * s}px "Baloo 2", Nunito`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('+', px, py - 4 * s); c.fillText('+', px, py - 4 * s); { const t2 = isFinite(custoArar()) ? fmt(custoArar()) : 'Limite do desafio'; c.font = `800 ${Math.max(10, 11 * s)}px "Baloo 2", Nunito`; c.lineWidth = 3; c.strokeStyle = '#3b2412'; c.fillStyle = S.saldo >= custoArar() ? '#ffe14d' : '#ffb3a6'; c.strokeText(t2, px, py + 10 * s); c.fillText(t2, px, py + 10 * s); } alvos.push({ x0: px - 28 * s, x1: px + 28 * s, y0: py - 14 * s, y1: py + 14 * s, tipo: 'arar' }); } }); }
  // enfeites fixos: cerejeiras, poço, espantalho
  desenhaDecos(itens, s);
  // casa (sempre)
  { const [x, y] = itensZona('casa')[0]; itens.push({ d: x + y, f: () => { const [px, py] = proj(x, y); const fc = faseCasa(); spr(c, fc, px, py, s, 1, viraItem('casa', 0, false)); fumaca(px + 14 * s, py - (fc === 'casa' ? 122 : fc === 'casa2' ? 140 : 160) * s, s); alvos.push({ ...cx(fc, px, py, s, 1, .4), r: DES.retSpr(fc, px, py, s, 1, viraItem('casa', 0, false)), tipo: 'casa', casaPrincipal: true, x, y }); } }); }
  // construções e árvores compradas
  const lugar = (id, pos, zona) => { const q = Math.min(LIMITE[id], S.possui[id]); for (let i = 0; i < q; i++) { let [x, y] = pos[i] || pos[0]; let vira = zona ? viraItem(zona, i, i % 2 === 1) : i % 2 === 1; if (id === 'trator') { const B = zonaAtiva('celeiro') ? caixaZona('celeiro') : null; if (B) { x = B.x1 + 0.7; y = B.y0 + 0.9 + i * 1.2; } vira = true; } /* estacionados ao lado do celeiro */ itens.push({ d: x + y, f: () => { const [px, py0] = proj(x, y), lv = zona ? levanta('item', zona, i) : 0; if (lv) sombraLevanta(px, py0, s, PE_ITEM[zona] * 14); const py = py0 - lv * s; if (id === 'pomar' || id === 'colmeia' || id === 'trator') somb(px, py, id === 'pomar' ? 16 : 12); const bal = (id === 'pomar' ? 1 + Math.sin(tempo * 1.5 + i) * 0.012 : 1) * (zona ? festaEsc(zona, i) : 1); const sp = (id === 'pomar' || id === 'estufa' || id === 'colmeia' || id === 'cooperativa') ? sprEvol(ZONA_DE[id]) : id; if (id === 'moinho') desenhaMoinho(px, py, s * festaEsc('moinhos', i), i, vira); else spr(c, sp, px, py, s, bal, vira); alvos.push({ ...cx(id, px, py, s), r: id === 'moinho' ? null : DES.retSpr(sp, px, py, s, bal, vira), tipo: 'prod', id, x, y, zona, i }); } }); } };
  for (const id of ['pomar', 'colmeia', 'estufa', 'moinho', 'cooperativa']) lugar(id, itensZona(ZONA_DE[id]), ZONA_DE[id]);
  lugar('trator', SEDE.trator);
  // muitos bichos: fora da tela não desenha; de longe vai sem sombra e sem toque (fica leve no celular)
  const longe = s < 0.5 && bichos.length > 60;
  for (const b of bichos) if (b.nasce !== -1) { const [qx, qy] = proj(b.x, b.y); if (qx < -40 || qx > W + 40 || qy < -40 || qy > H + 60) continue;
    if (longe) { itens.push({ d: b.x + b.y, f: () => spr(c, b.id, qx, qy, s, 1, b.v < 0) }); continue; }
    itens.push({ d: b.x + b.y, f: () => { const [px, py] = proj(b.x, b.y); const kn = b.nasce >= 1 ? 1 : 1 + 2.7 * Math.pow(b.nasce - 1, 3) + 1.7 * Math.pow(b.nasce - 1, 2); const pulo = Math.sin(b.pulo * Math.PI) * 14 * s; const passo = Math.abs(Math.sin((tempo + b.fase) * 8)) * (b.espera > 0 ? 0 : 1.5) * s; somb(px, py, { pintinho: 6, galinha: 8, porco: 11, vaca: 14 }[b.id]); spr(c, b.id, px, py - pulo - passo, s, Math.max(0.01, kn), b.v < 0); alvos.push({ ...cx(b.id, px, py - pulo, s, 1, .5), r: DES.retSpr(b.id, px, py - pulo - passo, s, Math.max(0.01, kn), b.v < 0), tipo: 'bicho', b }); } }); }
  if (S.heroi && !obras) { const B = caixaZona('casa'), a = [B.x1 + 0.6, (B.y0 + B.y1) / 2 + 0.9], q = (S.rocaPos || [])[0] || INICIO_ROCA, bq = [q[0] - 0.9, q[1] - 0.7];
    const u = (tempo % 28) / 28, k = u < 0.35 ? u / 0.35 : u < 0.5 ? 1 : u < 0.85 ? 1 - (u - 0.5) / 0.35 : 0, anda = u < 0.35 || (u >= 0.5 && u < 0.85), volta = u >= 0.5 && u < 0.85;
    const hx = a[0] + (bq[0] - a[0]) * k, hy = a[1] + (bq[1] - a[1]) * k, dx = (bq[0] - bq[1]) - (a[0] - a[1]), vira = volta ? dx > 0 : dx < 0;
    itens.push({ d: hx + hy, f: () => { const [px, py] = proj(hx, hy), sp = 'h_' + S.heroi, pul = heroiPulo > tempo ? Math.sin((heroiPulo - tempo) / 0.45 * Math.PI) * 12 * s : 0, bob = anda ? Math.abs(Math.sin(tempo * 8)) * 2 * s : 0;
      c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(px, py, 11 * s, 4.5 * s, 0, 0, 6.283); c.fill(); spr(c, sp, px, py - pul - bob, s, 1, vira); alvos.push({ ...cx(sp, px, py, s), r: DES.retSpr(sp, px, py - pul - bob, s, 1, vira), tipo: 'heroi', x: hx, y: hy }); } }); }
  desenhaCaminhao(itens, s);
  itens.sort((a, b) => a.d - b.d); for (const it of itens) it.f();
  desenhaEvolMapa(s);
  for (const p of poofs) { const [px, py] = proj(p.wx, p.wy); for (let k = 0; k < 8; k++) { const a = k * 0.785, r = (8 + p.t * 34) * s, q = (10 - p.t * 7) * s; c.globalAlpha = 1 - p.t; c.fillStyle = k % 2 ? '#ffffff' : '#fff2c4'; c.fillRect(px + Math.cos(a) * r - q / 2, py - 18 * s + Math.sin(a) * r * 0.6 - q / 2, q, q); } } c.globalAlpha = 1;
  for (const p of pulos) { const [px, py] = proj(p.wx, p.wy); c.globalAlpha = 1 - p.t * p.t; spr(c, p.id, px, py - Math.sin(p.t * Math.PI) * 40 * s - p.t * 20 * s, s, 1 + p.t * 0.3); } c.globalAlpha = 1;
  // sombra de nuvens passando
  for (const n of nuvens) { const [px, py] = proj(n.x, n.y); c.fillStyle = 'rgba(10,40,0,.08)'; c.beginPath(); c.ellipse(px, py, n.r * 70 * s, n.r * 32 * s, 0, 0, 7); c.ellipse(px + n.r * 40 * s, py + 10 * s, n.r * 50 * s, n.r * 24 * s, 0, 0, 7); c.fill(); }
  // passarinhos
  c.fillStyle = '#3b2412'; for (const p of passaros) { const b = Math.sin(tempo * 14 + p.fase) > 0 ? 1 : 0, q = 2; const x = Math.round(p.x), y = Math.round(p.y + Math.sin(tempo * 2 + p.fase) * 4); c.fillRect(x - 3 * q, y - b * q, 2 * q, q); c.fillRect(x - q, y, 2 * q, q); c.fillRect(x + q, y - b * q, 2 * q, q); }
  noite();
  desenhaArar(s); desenhaObras(s);
  desenhaChuva();
  // flutuantes
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (!obras) desenhaLotes(s);
  for (const f of flut) { const [px, py] = proj(f.wx, f.wy); const a = (1 - f.t) * (f.leve ? 0.75 : 1); c.globalAlpha = Math.max(0, a); c.font = `800 ${Math.max(f.leve ? 12 : 14, (f.leve ? 15 : 20) * s)}px "Baloo 2", Nunito`; c.lineWidth = 4; c.strokeStyle = '#3b2412'; const yy = py - f.alto * s - f.t * 50; c.strokeText(f.txt, px, yy); c.fillStyle = f.cor; c.fillText(f.txt, px, yy); c.globalAlpha = 1; }
  // joaninha (na tela)
  if (joaninha) { const j = joaninha, jx = W * (j.x0 + Math.sin(j.t * j.fx) * 0.18), jy = H * (j.y0 + Math.sin(j.t * j.fy * 1.3) * 0.12); const sc = Math.max(2.8, zoom * 2.8); const al = Math.max(0, Math.min(1, j.t * 2, (j.dur - j.t) * 2));
    c.save(); c.globalAlpha = al; c.translate(jx, jy);
    // raios dourados girando
    c.save(); c.rotate(tempo * 0.8); c.fillStyle = 'rgba(255,206,60,.55)'; for (let k = 0; k < 10; k++) { c.rotate(Math.PI / 5); c.beginPath(); c.moveTo(0, 0); c.lineTo(-8, -62); c.lineTo(8, -62); c.fill(); } c.restore();
    // brilho suave (sem disco sólido: no celular o disco claro estourava e virava uma bola branca)
    { const g = c.createRadialGradient(0, 0, 6, 0, 0, 46); g.addColorStop(0, 'rgba(255,214,70,.5)'); g.addColorStop(1, 'rgba(255,214,70,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 46 + Math.sin(tempo * 6) * 4, 0, 7); c.fill(); }
    c.rotate(Math.sin(tempo * 6) * 0.2); if (j.ouro) c.filter = 'sepia(1) saturate(5) hue-rotate(-12deg) brightness(1.3)'; spr(c, 'joaninha', 0, 0, sc); c.filter = 'none'; c.restore();
    // brilhinhos
    for (let k = 0; k < 5; k++) { const a = tempo * 2 + k * 1.26, r = 34 + Math.sin(tempo * 3 + k) * 8; const q = 3 + (k % 2) * 2; c.globalAlpha = al * (0.5 + 0.5 * Math.sin(tempo * 7 + k)); c.fillStyle = '#fff'; c.fillRect(jx + Math.cos(a) * r - q / 2, jy + Math.sin(a) * r - q / 2, q, q); }
    c.globalAlpha = 1; alvos.push({ x0: jx - 40, x1: jx + 40, y0: jy - 40, y1: jy + 40, tipo: 'joaninha' }); }
  for (const f of faiscas) { c.globalAlpha = 1 - f.t; c.fillStyle = f.cor; const q = 4 * (1 - f.t * 0.5); c.fillRect(f.x - q / 2, f.y - q / 2, q, q); } c.globalAlpha = 1;
  for (const m of voo) { if (m.t < 0) continue; const k = m.t * m.t * (3 - 2 * m.t), x = m.x0 + (m.x1 - m.x0) * k, y = m.y0 + (m.y1 - m.y0) * k - Math.sin(m.t * Math.PI) * 70; spr(c, 'moeda', x, y, 1.1 - m.t * 0.3); }
  for (const m of moedasCai) { spr(c, 'moeda', m.x, m.y, 1.4); alvos.push({ x0: m.x - 24, x1: m.x + 24, y0: m.y - 24, y1: m.y + 24, tipo: 'moeda', m }); }
}
// dia e noite: um ciclo a cada 7 minutos, no relógio real
const CICLO = 420;
const VAGA = []; { let sd = 11; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 12; i++) VAGA.push({ x: [-1, 21.6, 7][i % 3] + rnd() * (i % 3 === 2 ? 7 : 1.2), y: i % 3 === 2 ? 20 + rnd() * 1.5 : 1 + rnd() * 18, f: rnd() * 6.28 }); for (let i = 0; i < 8; i++) VAGA.push({ x: 3 + rnd() * 11, y: 3 + rnd() * 11, f: rnd() * 6.28 }); }
const vagaPegos = new Map(); let avisouNoite = -1;
function luzDoDia() { const u = window.SITIO_U ?? (Date.now() / 1000 % CICLO) / CICLO; const sm = v => v * v * (3 - 2 * v);
  const n = u < .58 ? 0 : u < .68 ? sm((u - .58) / .1) : u < .9 ? 1 : sm(1 - (u - .9) / .1);
  const q = u > .52 && u < .7 ? Math.sin(Math.PI * (u - .52) / .18) : u > .88 ? Math.sin(Math.PI * (u - .88) / .12) * .6 : 0;
  return { n, q, id: Math.floor(Date.now() / 1000 / CICLO) }; }
function noite() { const L = luzDoDia(), s = zoom; if (L.n < 0.01 && L.q < 0.01) return;
  c.save();
  if (L.q > 0.01) { c.globalCompositeOperation = 'overlay'; c.fillStyle = `rgba(255,120,40,${L.q * 0.42})`; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgba(255,200,170,${L.q * 0.25})`; c.fillRect(0, 0, W, H); }
  if (L.n > 0.01) { c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgba(78,92,158,${L.n * 0.62})`; c.fillRect(0, 0, W, H); }
  // luzes: janelas da casa, estufas e cooperativa
  c.globalCompositeOperation = 'lighter';
  const luz = (x, y, r, a, cor) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${cor},${a})`); g.addColorStop(1, `rgba(${cor},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  const a = L.n * (0.85 + Math.sin(tempo * 3) * 0.05);
  { const [px, py] = proj(...itensZona('casa')[0]); const fc = faseCasa(); for (const [dx, dy] of fc === 'casa' ? [[-45, -32], [-17, -32]] : fc === 'casa2' ? [[-30, -40], [10, -40], [-30, -80]] : [[-50, -45], [0, -45], [40, -50], [-20, -95]]) { luz(px + dx * s, py + dy * s, 34 * s, a * .75, '255,200,110'); if (fc === 'casa') { c.fillStyle = `rgba(255,214,120,${a * .55})`; c.fillRect(px + (dx - 6) * s, py + (dy - 6) * s, 12 * s, 11 * s); } } luz(px + 36 * s, py - 34 * s, 30 * s, a * .45, '255,190,100'); luz(px, py - 30 * s, 110 * s, a * .22, '255,170,90'); }
  for (let i = 0; i < Math.min(3, S.possui.estufa); i++) { const [px, py] = proj(...itensZona('estufas')[i]); luz(px, py - 36 * s, 80 * s, a * .35, '190,255,150'); }
  luzDecos(a, s, luz);
  if (S.possui.cooperativa) { const [px, py] = proj(...itensZona('celeiro')[0]); luz(px, py - 40 * s, 90 * s, a * .3, '255,196,110'); }
  { const [px, py] = proj(1.1, 3.4); luz(px, py - 50 * s, 60 * s, a * .4, '255,210,140'); }
  // vaga-lumes: tocáveis à noite
  if (L.n > 0.6) { if (avisouNoite !== L.id) { avisouNoite = L.id; aviso('Anoiteceu! Toque nos vaga-lumes'); }
    VAGA.forEach((v, i) => { if (vagaPegos.get(i) === L.id) return; const [px, py] = proj(v.x + Math.sin(tempo * .7 + v.f) * .6, v.y + Math.cos(tempo * .5 + v.f) * .6); const y = py - 26 * s - Math.sin(tempo * 1.3 + v.f) * 10 * s; const pisca = 0.6 + 0.4 * Math.sin(tempo * 5 + v.f * 3);
      luz(px, y, 22 * s + 6, (L.n - .5) * 1.6 * pisca, '230,255,120'); c.fillStyle = `rgba(255,255,200,${pisca})`; const q = Math.max(3, 4 * s); c.fillRect(px - q / 2, y - q / 2, q, q);
      alvos.push({ x0: px - 30, x1: px + 30, y0: y - 30, y1: y + 30, tipo: 'vagalume', i, id: L.id, px, py: y }); }); }
  c.restore(); }
// pás do moinho (desenhadas em pixel, giram sempre)
// moinho por nível: vento (pás), pedra (pás), vapor (fumaça), moageira (fumaça leve)
function desenhaMoinho(px, py, s, i, vira) {
  const n = idxArte('moinhos', nivelEvol('moinhos')), spr = DES.spr;
  if (n === 0) { spr(c, 'torre', px, py, s); pas(px - 5 * 1.3 * s, py - 57.5 * 1.3 * s, s, tempo * 1.6 + i); return; }
  if (n === 1) { spr(c, 'torre2', px, py, s, 1, vira); pas(px + (vira ? 2 : -2) * 1.3 * s, py - 78 * 1.3 * s, s, tempo * 2 + i); return; }
  if (n >= 4) { spr(c, EVOL.moinhos.spr[n], px, py, s, 1, vira); return; }
  spr(c, n === 2 ? 'moinho3' : 'moinho4', px, py, s, 1, vira);
  if (n === 3) return; const ox = -12, oy = 110, k = 1.2;
  for (let j = 0; j < 3; j++) { const u = (tempo * 0.5 + j / 3 + i * 0.37) % 1, r = (3 + u * 7) * s * k;
    c.fillStyle = `rgba(235,235,235,${0.55 * (1 - u)})`; c.beginPath(); c.arc(px + ((vira ? -ox : ox) + u * 8) * s, py - (oy + u * 26) * s, r, 0, 7); c.fill(); }
}
function pas(x, y, s, a) { const q = Math.max(1, Math.round(2 * s)); c.save(); c.translate(x, y); c.scale(0.8, 1); c.rotate(a);
  for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.fillStyle = '#4a2a12'; c.fillRect(-q, -q, q * 2, -52 * s); c.fillStyle = '#f3ead6'; c.fillRect(q, -12 * s, 12 * s, -38 * s); c.fillStyle = '#8a5a2e'; for (let t = 0; t < 5; t++) c.fillRect(q, -12 * s - t * 9 * s, 12 * s, q); c.fillRect(q + 11 * s, -12 * s, q, -38 * s); }
  c.fillStyle = '#3b2412'; c.beginPath(); c.arc(0, 0, 5 * s, 0, 7); c.fill(); c.fillStyle = '#c98a4b'; c.beginPath(); c.arc(0, 0, 3 * s, 0, 7); c.fill(); c.restore(); }
// fumaça da chaminé
function fumaca(x, y, s) { for (let k = 0; k < 3; k++) { const f = ((tempo * 0.35 + k / 3) % 1); c.globalAlpha = 0.55 * (1 - f); c.fillStyle = '#f4f1ea'; const r = (3 + f * 6) * s; c.fillRect(Math.round(x + f * 10 * s - r), Math.round(y - f * 34 * s - r), r * 2, r * 2); } c.globalAlpha = 1; }
// chão desenhado uma vez numa imagem grande
let chaoCache = null, fundoMata = null, fundoCeu = null; 
function chao() {
  if (chaoCache) return chaoCache;
  if (!DES.carregado()) return null;
  if (!MUNDO || mapaDe !== chaveMapa()) montaMapa();
  const { x0, x1, y0, y1 } = MUNDO, nx = x1 - x0, ny = y1 - y0;
  const ox = (y1 - 1 - x0) * 32 + 64, oy = 64; const cv2 = document.createElement('canvas'); cv2.width = (nx + ny) * 32 + 128; cv2.height = (nx + ny) * 16 + 128;
  const g = cv2.getContext('2d'); g.imageSmoothingEnabled = false;
  const gr = document.createElement('canvas'); gr.width = gr.height = 64; { const q = gr.getContext('2d'); if (DES.IMG.grama.naturalWidth) q.drawImage(DES.IMG.grama, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.3; q.fillStyle = '#66c63e'; q.fillRect(0, 0, 64, 64); }
  const gr2 = document.createElement('canvas'); gr2.width = gr2.height = 64; { const q = gr2.getContext('2d'); q.drawImage(gr, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.07; q.fillStyle = '#143d05'; q.fillRect(0, 0, 64, 64); }
  const gr3 = document.createElement('canvas'); gr3.width = gr3.height = 64; { const q = gr3.getContext('2d'); q.drawImage(gr, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.28; q.fillStyle = '#0d3a06'; q.fillRect(0, 0, 64, 64); }
  // estrada, carreadores da roça e trilha da casa
  const caminho = new Set(); // sem estrada: a casa e tudo mais mudam de lugar, e o caminhão está desligado
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const px = (x - y) * 32 + ox, py = (x + y - x0 - y0 + 1) * 16 + oy;
    const agua = y + 0.5 > RIO[0] && y + 0.5 < RIO[1];
    if (!limpo(x + .5, y + .5)) continue; // fora da fazenda: só o fundo
    const n = agua ? 'agua' : caminho.has(x + ',' + y) ? 'caminho' : 'grama';
    const im = n === 'grama' ? (limpo(x + .5, y + .5) ? ((x + y) & 1 ? gr2 : gr) : gr3) : DES.IMG[n]; if (im.width) g.drawImage(im, px - 32, py - 39, 64, 64);
  }
  chaoCache = { cv: cv2, ox, oy: oy - (x0 + y0) * 16 }; return chaoCache; // oy: linha do ponto (0,0) do mundo
}
// fundo além do mapa: copa de mata fechada, para a fazenda nunca "acabar" na tela
function padraoMata() {
  if (fundoMata || !DES.IMG.mata_escura || !DES.IMG.mata_escura.naturalWidth) return fundoMata;
  const TW2 = 384, TH2 = 256, t = document.createElement('canvas'); t.width = TW2; t.height = TH2; const q = t.getContext('2d'); q.imageSmoothingEnabled = false;
  q.fillStyle = '#173d10'; q.fillRect(0, 0, TW2, TH2); q.filter = 'brightness(.45) saturate(.7)';
  const tipos = ['mata_escura', 'mata_escura', 'araucaria', 'mangueira', 'mata', 'pitangueira', 'jacaranda', 'flamboyant'], pts = [];
  for (let gy = -60; gy < TH2 + 40; gy += 22) for (let gx = -40; gx < TW2 + 40; gx += 30) pts.push([gx + hash(gx, gy, 11) * 22 + (gy / 22 % 2) * 15, gy + hash(gx, gy, 12) * 12, tipos[Math.floor(hash(gx, gy, 13) * tipos.length)]]);
  pts.sort((a, b) => a[1] - b[1]);
  for (const [x, y, n] of pts) { const im = DES.IMG[n]; if (!im || !im.naturalWidth) continue; for (const ox of [-TW2, 0, TW2]) for (const oy of [-TH2, 0, TH2]) q.drawImage(im, x + ox - im.width / 2, y + oy - im.height * 0.8); }
  fundoMata = c.createPattern(t, 'repeat'); return fundoMata;
}
// os outros módulos não podem trocar um valor importado: trocam por aqui
function poeTempo(v) { return (tempo = v); }
function poeChaoCache(v) { return (chaoCache = v); }
export { tempo, prontos, desenha, CICLO, vagaPegos, luzDoDia, chaoCache, chao, poeTempo, poeChaoCache };
