// Almanaque: a árvore de saberes com zoom e arraste, caminhos, painel do saber e compra.
import { ECON as E } from '../regras/economia.js';
import { ARVORE as A } from '../regras/arvore.js';
import { EVOL } from '../dados/construcoes.js';
import { icEvol } from '../regras/evolucao.js';
import { icone, $, S, tem, fmt, som, vibra, aviso, faisca, modoRenascer, recomecarSafra, confirma, salvar, poeModoRenascer } from '../modulos.js';
// ---------- Almanaque do Sítio: um livro com uma página por ramo; só abre na virada de safra ----------
// cada página é um canteiro de cadeias (colunas); rolagem só vertical; toque num saber abre o painel embaixo
const corCam = c => COR_RAMO[c.ramos[0]] || '#6b4423';
const COR_RAMO = { pomar: '#f08c2e', pesca: '#3a8fd6', esp: '#d4a017', base: '#6fae3a', m: '#e58a3a', t: '#8a5a2b', s: '#d9413a', o: '#5a7fc2', h: '#c9a227', f: '#8e5ac2', k: '#3aa7a0', fama: '#e0a21a', criacao: '#c25a7f', lavoura: '#4c9a2a', obras: '#7a7a7a', coop: '#2f6fb0' };
const ROMANOS_RE = / [IVXL]+$/;
let almPag = 'sum', almSel = null; const layoutsRamo = {};
const estadoGalho = g => tem(g.id) ? 'comprado' : g.req.every(x => tem(x)) ? (S.sementesLivres >= g.custo ? 'pode' : 'livre') : g.req.some(x => tem(x)) || g.req.length === 0 ? 'trancado' : 'oculto';
// ícone de cada saber: o bicho ou a planta de que ele fala; senão, o do ramo
function icGalho(g) { let m = /^b_([a-z]+?)\d+$/.exec(g.id); if (m && E.PRODUTORES.some(p => p.id === m[1])) return { c: m[1] };
  m = /^pl_([a-z]+?)\d+$/.exec(g.id); if (m && E.SEMENTES.some(p => p.id === m[1])) return { c: m[1] };
  m = /^ob_([a-z]+?)\d+$/.exec(g.id); if (m && EVOL[m[1]]) return { c: icEvol(m[1], 0) };
  const r = A.RAMOS.find(x => x.id === g.ramo); return { i: (r && r.ic) || 'i_arvore' }; }
// cadeias do ramo: cada saber continua a cadeia do seu pai do mesmo ramo (o primeiro filho); os outros abrem cadeia nova
function layoutRamo(r) { if (layoutsRamo[r]) return layoutsRamo[r];
  const gs = A.GALHOS.filter(g => g.ramo === r), ids = new Set(gs.map(g => g.id)), prof = {}, pai = {}, filho = {};
  const d = id => prof[id] !== undefined ? prof[id] : (prof[id] = Math.max(0, ...A.porId[id].req.filter(x => ids.has(x)).map(x => d(x) + 1)));
  gs.forEach(g => { d(g.id); const p = g.req.find(x => ids.has(x)); if (p) { pai[g.id] = p; if (!filho[p]) filho[p] = g.id; } });
  const seg = new Set(Object.values(filho)), cadeias = gs.filter(g => !seg.has(g.id)).map(g => { const c = [g.id]; while (filho[c[c.length - 1]]) c.push(filho[c[c.length - 1]]); return c; });
  // cadeias independentes (sem pai no ramo) viram blocos de até 4 colunas; cadeias que nascem de outra ficam ao lado dela
  const raizes = cadeias.filter(c => !pai[c[0]]), galhos = cadeias.filter(c => pai[c[0]]), COLS = 4, blocos = [];
  for (let k = 0; k < raizes.length; k += COLS) blocos.push(raizes.slice(k, k + COLS));
  const pos = {}; let y0 = 0, resto = galhos.slice();
  for (const bl of blocos) { const cols = bl.map(c => [c]);
    for (let volta = 0; volta < 4 && resto.length; volta++) resto = resto.filter(g => { const k = cols.findIndex(cs => cs.some(c => c.includes(pai[g[0]]))); if (k < 0) return true; cols.splice(k + 1, 0, [g]); return false; });
    let alt = 0; cols.forEach((cs, x) => cs.forEach(c => { const base = pai[c[0]] ? d(c[0]) : 0; c.forEach((id, m) => { pos[id] = { x, y: y0 + base + m }; alt = Math.max(alt, base + m + 1); }); }));
    bl.cols = cols.length; y0 += alt + 0.6; }
  resto.forEach((c, x) => c.forEach((id, m) => { pos[id] = { x, y: y0 + m }; })); if (resto.length) y0 += Math.max(...resto.map(c => c.length)) + 0.6;
  return (layoutsRamo[r] = { gs, pos, pai, linhas: y0, cols: Math.max(1, ...blocos.map(b => b.cols)), blocos }); }
const podeNoRamo = r => A.GALHOS.some(g => g.ramo === r && estadoGalho(g) === 'pode');
function abreArvore(r) { poeModoRenascer(r); almSel = null; almPag = 'centro'; vpPronto = false; if (!$('dlgArvore').open) $('dlgArvore').showModal(); desenhaArvore(); } // abre antes de desenhar: o contêiner precisa ter tamanho para centrar o mapa
// ---------- Almanaque: uma árvore só, para arrastar e dar zoom. Centro = plantio e produção; cada direção = um setor ----------
const ANG_CAM = { n: -90, ne: -45, e: 0, se: 45, s: 90, sw: 135, w: 180, nw: -135 };
let mapaL = null, vpX = 0, vpY = 0, vpZ = 0.7, vpPronto = false;
function layoutMapa() { if (mapaL) return mapaL;
  const CAM = {}; A.CAMINHOS.forEach(c => c.ramos.forEach(r => { CAM[r] = c; }));
  const P = {}, CW = 80, RH = 92;
  const centro = A.GALHOS.filter(g => CAM[g.ramo] && CAM[g.ramo].id === 'centro'), ids = new Set(centro.map(g => g.id)), prof = {};
  const d = id => prof[id] !== undefined ? prof[id] : (prof[id] = Math.max(0, ...A.porId[id].req.filter(x => ids.has(x)).map(x => d(x) + 1)));
  // cada cadeia do centro ganha um ângulo; o anel é a profundidade (assim as ligações saem do meio para fora)
  const raizC = centro.filter(g => d(g.id) <= 1), ang = {};
  centro.forEach(g => d(g.id));
  const cadeiaDe = id => { let x = id; for (;;) { const r = A.porId[x].req.find(q => ids.has(q) && d(q) >= 1); if (!r) return x; x = r; } };
  const chefes = [...new Set(centro.filter(g => d(g.id) >= 1).map(g => cadeiaDe(g.id)))];
  chefes.forEach((c, i) => { ang[c] = -Math.PI / 2 + (i + 0.5) / chefes.length * 2 * Math.PI; });
  const porAnel = {};
  for (const g of centro) { const dd = d(g.id); if (dd === 0) { P[g.id] = [0, 0]; continue; } (porAnel[dd] = porAnel[dd] || []).push(g); }
  let Rc = 0;
  for (const dd of Object.keys(porAnel).map(Number).sort((a, b) => a - b)) { const r = 30 + dd * 74, gs = porAnel[dd].sort((a, b) => ang[cadeiaDe(a.id)] - ang[cadeiaDe(b.id)]);
    const minSep = 74 / r; let ult = -1e9; gs.forEach(g => { let a = ang[cadeiaDe(g.id)]; if (a - ult < minSep) a = ult + minSep; ult = a; P[g.id] = [Math.cos(a) * r, Math.sin(a) * r]; }); Rc = r; }
  const R0 = Math.max(Rc + 190, 600), placas = [];
  for (const c of A.CAMINHOS) { if (c.id === 'centro') continue; const th = ANG_CAM[c.id] * Math.PI / 180, ux = Math.cos(th), uy = Math.sin(th), vx = -uy, vy = ux; let row = 0;
    for (const rid of c.ramos) { if (!A.GALHOS.some(g => g.ramo === rid)) continue; const L = layoutRamo(rid), mid = (L.cols - 1) / 2;
      for (const g of L.gs) { const q = L.pos[g.id], al = R0 + (row + q.y) * RH, pe = (q.x - mid) * CW; P[g.id] = [ux * al + vx * pe, uy * al + vy * pe]; }
      row += L.linhas + 0.9; }
    placas.push({ c, x: ux * (R0 - 115), y: uy * (R0 - 115) }); }
  const xs = [...Object.values(P).map(p => p[0]), ...placas.map(p => p.x)], ys = [...Object.values(P).map(p => p[1]), ...placas.map(p => p.y)], M = 160;
  const ox = -Math.min(...xs) + M, oy = -Math.min(...ys) + M;
  return (mapaL = { P, placas, ox, oy, Rc, W: Math.max(...xs) + ox + M, H: Math.max(...ys) + oy + M }); }
function aplicaVp(anima) { const m = $('almMundo'); if (!m) return; m.style.transition = anima ? 'transform .45s ease' : 'none'; m.style.transform = `translate(${vpX}px,${vpY}px) scale(${vpZ})`; const t = $('almZoomTxt'); if (t) t.textContent = Math.round(vpZ * 100) + '%'; }
function centraEm(wx, wy, anima) { const L = layoutMapa(), vp = $('almVp'); if (!vp) return; vpX = vp.clientWidth / 2 - (wx + L.ox) * vpZ; vpY = vp.clientHeight / 2 - (wy + L.oy) * vpZ; aplicaVp(anima); }
function zoomAlm(f, cx, cy) { const vp = $('almVp'); if (!vp) return; const z = Math.max(0.12, Math.min(1.6, vpZ * f)); if (cx == null) { cx = vp.clientWidth / 2; cy = vp.clientHeight / 2; } vpX = cx - (cx - vpX) * z / vpZ; vpY = cy - (cy - vpY) * z / vpZ; vpZ = z; aplicaVp(false); }
function verTudoArv() { const L = layoutMapa(), vp = $('almVp'); vpZ = Math.max(0.12, Math.min(vp.clientWidth / L.W, vp.clientHeight / L.H)); vpX = (vp.clientWidth - L.W * vpZ) / 2; vpY = (vp.clientHeight - L.H * vpZ) / 2; aplicaVp(true); }
function desenhaMapa() {
  const L = layoutMapa(), pg = $('almPagina'), o = (p, k) => p[k] + (k ? L.oy : L.ox);
  let svg = `<circle cx="${L.ox}" cy="${L.oy}" r="${L.Rc + 52}" class="alm-anel"/>`;
  const camDe = {}; A.CAMINHOS.forEach(c => c.ramos.forEach(r => { camDe[r] = c.id; }));
  // galho grosso do anel do centro até a placa de cada setor, e da placa até a primeira melhoria de cada ramo
  for (const pl of L.placas) { const th = ANG_CAM[pl.c.id] * Math.PI / 180, r0 = L.Rc + 52, x0 = Math.cos(th) * r0, y0 = Math.sin(th) * r0, aberto = pl.c.ramos.some(r => A.GALHOS.some(g => g.ramo === r && tem(g.id)));
    svg += `<line x1="${x0 + L.ox}" y1="${y0 + L.oy}" x2="${pl.x + L.ox}" y2="${pl.y + L.oy}" class="alm-tronco${aberto ? ' ok' : ''}" style="--cr:${corCam(pl.c)}"/>`;
    for (const g of A.GALHOS) if (pl.c.ramos.includes(g.ramo) && !g.req.some(r => camDe[A.porId[r].ramo] === pl.c.id) && L.P[g.id]) { const b = L.P[g.id]; svg += `<line x1="${pl.x + L.ox}" y1="${pl.y + L.oy}" x2="${o(b, 0)}" y2="${o(b, 1)}" class="alm-lig${tem(g.id) ? ' ok' : ''}" style="--cr:${corCam(pl.c)}"/>`; } }
  for (const g of A.GALHOS) { const b = L.P[g.id]; if (!b) continue; for (const r of g.req) { const a = L.P[r]; if (!a || camDe[A.porId[r].ramo] !== camDe[g.ramo]) continue; const ok = tem(g.id), perto = tem(r);
    svg += `<line x1="${o(a, 0)}" y1="${o(a, 1)}" x2="${o(b, 0)}" y2="${o(b, 1)}" class="alm-lig${ok ? ' ok' : perto ? ' perto' : ''}" style="--cr:${COR_RAMO[g.ramo]}"/>`; } }
  const nos = A.GALHOS.map(g => { const p = L.P[g.id]; if (!p) return ''; const st = estadoGalho(g), ic = icGalho(g);
    return `<button type="button" class="no ${st}${g.lib ? ' lib' : ''}${almSel === g.id ? ' sel' : ''}" data-g="${g.id}" style="left:${o(p, 0)}px;top:${o(p, 1)}px;--cr:${COR_RAMO[g.ramo]}" aria-label="${st === 'oculto' ? 'Saber escondido' : g.nome}">${st === 'oculto' ? '<span class="cova">?</span>' : ic.c ? `<canvas data-ic="${ic.c}" ${st === 'trancado' ? 'data-sil="1"' : ''}></canvas>` : `<img class="pxi" src="img/${ic.i}.png" alt="">`}${st === 'comprado' ? '<i class="ok">✓</i>' : st !== 'oculto' ? `<small>${fmt(g.custo)}</small>` : ''}</button>`; }).join('');
  const placas = L.placas.map(({ c, x, y }) => { const libs = A.GALHOS.filter(g => g.lib && c.ramos.includes(g.ramo)), vazio = !A.GALHOS.some(g => c.ramos.includes(g.ramo));
    return `<div class="alm-placa" style="left:${x + L.ox}px;top:${y + L.oy}px;--cr:${corCam(c)}"><b>${c.seta} ${c.nome}</b><small>${vazio ? 'em breve' : c.desc}</small>${libs.length ? `<em>Libera: ${libs.map(g => g.nome).join(', ')}</em>` : ''}</div>`; }).join('')
    + `<div class="alm-placa centro" style="left:${L.ox}px;top:${L.oy - L.Rc - 92}px"><b>● Plantio e produção</b><small>O meio da árvore: melhorias de produção para toda safra.</small></div>`;
  pg.classList.add('mapa');
  pg.innerHTML = `<div class="alm-vp" id="almVp"><div class="alm-mundo" id="almMundo" style="width:${L.W}px;height:${L.H}px"><svg width="${L.W}" height="${L.H}" aria-hidden="true">${svg}</svg>${placas}${nos}</div>
    <div class="alm-zoom"><button type="button" data-z="menos" aria-label="Afastar">−</button><span id="almZoomTxt"></span><button type="button" data-z="mais" aria-label="Aproximar">+</button><button type="button" data-z="tudo">Ver tudo</button><button type="button" data-z="meio">Meio</button></div>
    <p class="alm-dica">${modoRenascer === 'refaz' ? 'Almanaque reequilibrado: suas sementes de ouro voltaram. Aprenda os saberes de novo.' : modoRenascer ? 'Safra virada! Arraste para explorar a árvore e toque num saber.' : 'Saberes só podem ser aprendidos na virada de safra.'} Pinça ou +/− para zoom.</p></div>`;
  pg.querySelectorAll('canvas[data-ic]').forEach(k => icone(k, k.dataset.ic, !!k.dataset.sil));
  if (!vpPronto) { vpPronto = true; vpZ = 0.7; requestAnimationFrame(() => centraEm(0, 0, false)); } else aplicaVp(false);
}
// arrastar, pinça e roda do mouse (o clique depois de arrastar não conta como toque no saber)
{ const pg = $('almPagina'), ptr = new Map(); let arr = null, pin = null, moveu = false;
  pg.addEventListener('pointerdown', e => { if (!e.target.closest('.alm-vp') || e.target.closest('.alm-zoom')) return; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 1) { arr = { x: e.clientX, y: e.clientY, vx: vpX, vy: vpY }; moveu = false; pin = null; }
    else if (ptr.size === 2) { const [a, b] = [...ptr.values()], r = $('almVp').getBoundingClientRect(); pin = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: vpZ, cx: (a[0] + b[0]) / 2 - r.left, cy: (a[1] + b[1]) / 2 - r.top }; arr = null; moveu = true; } });
  pg.addEventListener('pointermove', e => { if (!ptr.has(e.pointerId)) return; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (pin && ptr.size >= 2) { const [a, b] = [...ptr.values()], f = Math.hypot(a[0] - b[0], a[1] - b[1]) / pin.d; zoomAlm(pin.z * f / vpZ, pin.cx, pin.cy); }
    else if (arr) { const dx = e.clientX - arr.x, dy = e.clientY - arr.y; if (Math.abs(dx) + Math.abs(dy) > 7) moveu = true; if (moveu) { vpX = arr.vx + dx; vpY = arr.vy + dy; aplicaVp(false); } } });
  const solta = e => { ptr.delete(e.pointerId); if (ptr.size < 2) pin = null; if (!ptr.size) arr = null; };
  pg.addEventListener('pointerup', solta); pg.addEventListener('pointercancel', solta);
  pg.addEventListener('click', e => { if (moveu && e.target.closest('.alm-vp')) { e.stopPropagation(); e.preventDefault(); moveu = false; } }, true);
  pg.addEventListener('wheel', e => { if (!e.target.closest('.alm-vp')) return; e.preventDefault(); const r = $('almVp').getBoundingClientRect(); zoomAlm(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  pg.addEventListener('click', e => { const z = e.target.closest('[data-z]'); if (!z) return; e.stopPropagation(); som('toque');
    if (z.dataset.z === 'mais') zoomAlm(1.25); else if (z.dataset.z === 'menos') zoomAlm(1 / 1.25); else if (z.dataset.z === 'tudo') verTudoArv(); else { vpZ = 0.7; centraEm(0, 0, true); } }); }
function desenhaArvore() {
  const feitos = A.GALHOS.filter(g => tem(g.id)).length;
  $('sementesLivres').textContent = fmt(S.sementesLivres); $('almTotal').textContent = `${feitos}/${A.GALHOS.length} saberes`;
  $('almFitas').innerHTML = A.CAMINHOS.map(c => `<button type="button" data-cam="${c.id}" class="${almPag === c.id ? 'ativa' : ''}${c.ramos.some(podeNoRamo) ? ' tem' : ''}" style="--cr:${corCam(c)}"><img class="pxi" src="img/${c.ic}.png" alt=""><span>${c.seta ? c.seta + ' ' : '● '}${c.curto}</span></button>`).join('');
  desenhaMapa();
  painelGalho();
  $('btRecomecar').textContent = modoRenascer === 'refaz' ? 'Voltar ao jogo' : modoRenascer ? 'Começar a nova safra' : 'Fechar';
}
function painelGalho() {
  const pn = $('almPainel'), g = almSel && A.porId[almSel]; pn.hidden = !g; if (!g) return;
  const st = estadoGalho(g), ic = icGalho(g), R = A.RAMOS.find(x => x.id === g.ramo), pode = modoRenascer && st === 'pode';
  if (st === 'oculto') { pn.innerHTML = `<button type="button" class="alm-x" data-fecha-painel aria-label="Fechar">✕</button><p><b>Saber escondido.</b> Aprenda o saber de cima para descobrir.</p>`; return; }
  const reqs = g.req.map(x => `<li class="${tem(x) ? 'sim' : 'nao'}">${tem(x) ? '✓' : '✗'} ${A.porId[x].nome}${A.porId[x].ramo !== g.ramo ? ` <small>(${A.RAMOS.find(y => y.id === A.porId[x].ramo).nome})</small>` : ''}</li>`).join('');
  pn.innerHTML = `<button type="button" class="alm-x" data-fecha-painel aria-label="Fechar">✕</button><div class="alm-pn-cab" style="--cr:${COR_RAMO[g.ramo]}">${ic.c ? `<canvas data-ic="${ic.c}"></canvas>` : `<img class="pxi" src="img/${ic.i}.png" alt="">`}<div><b>${g.nome}</b><small>${R ? R.nome : ''}</small></div></div><p class="alm-ef">${g.ef}</p>${reqs ? `<ul class="alm-reqs">${reqs}</ul>` : ''}`
    + (st === 'comprado' ? '<p class="alm-ja">Já é seu, para sempre.</p>' : `<button type="button" class="grande alm-comprar" id="btGalho" ${pode ? '' : 'disabled'}>${!modoRenascer ? 'Só na virada de safra' : st === 'trancado' ? 'Aprenda os de cima antes' : pode ? `Aprender · <img class="pxi mini" src="img/i_semente.png" alt=""> ${fmt(g.custo)}` : `Faltam ${fmt(g.custo - S.sementesLivres)} sementes de ouro`}</button>`);
  pn.querySelectorAll('canvas[data-ic]').forEach(k => icone(k, k.dataset.ic));
}
function aprenderGalho(id) { const g = A.porId[id]; if (!modoRenascer || estadoGalho(g) !== 'pode') return false;
  S.sementesLivres -= g.custo; S.arvore = [...S.arvore, g.id]; som('fita'); vibra([12, 30, 12]); salvar(); desenhaArvore();
  const no = $('almPagina').querySelector(`[data-g="${id}"]`); if (no) { no.classList.add('brotou'); const r = no.getBoundingClientRect(); for (let k = 0; k < 6; k++) faisca(r.left + r.width / 2, r.top + r.height / 2); }
  aviso(`${g.nome} aprendido!`); return true; }
$('almFitas').addEventListener('click', ev => { const b = ev.target.closest('[data-cam]'); if (!b) return; const id = b.dataset.cam; almPag = id; som('toque'); const L = layoutMapa();
  if (id === 'centro') { vpZ = 0.7; centraEm(0, 0, true); } else { const pl = L.placas.find(p => p.c.id === id); vpZ = 0.6; const th = ANG_CAM[id] * Math.PI / 180; centraEm(pl.x + Math.cos(th) * 260, pl.y + Math.sin(th) * 260, true); }
  $('almFitas').querySelectorAll('[data-cam]').forEach(x => x.classList.toggle('ativa', x === b)); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); });
$('almPagina').addEventListener('click', ev => { const m = ev.target.closest('.alm-medalha, .alm-ponta, .alm-centro'); if (m) { almPag = m.dataset.pag; almSel = null; som('toque'); desenhaArvore(); $('almPagina').scrollTop = 0; const f = $('almFitas').querySelector(`[data-pag="${almPag}"]`); if (f) f.scrollIntoView({ inline: 'center', block: 'nearest' }); return; }
  const b = ev.target.closest('[data-g]'); if (!b) return; almSel = b.dataset.g; som('toque'); desenhaArvore(); });
$('almPainel').addEventListener('click', ev => { if (ev.target.closest('[data-fecha-painel]')) { almSel = null; desenhaArvore(); return; } if (ev.target.closest('#btGalho')) aprenderGalho(almSel); });
$('btRecomecar').onclick = () => { const r = modoRenascer; if (!r) { $('dlgArvore').close(); return; }
  if (r === 'refaz') { poeModoRenascer(false); S.refazAlm = false; $('dlgArvore').close(); salvar(); return; }
  const faltam = A.GALHOS.filter(g => estadoGalho(g) === 'pode').length, vai = () => { $('dlgArvore').close(); recomecarSafra(); };
  if (faltam) confirma('Começar a safra?', `Ainda dá para aprender ${faltam} saber${faltam === 1 ? '' : 'es'}. As sementes de ouro que sobrarem ficam guardadas para a próxima virada.`, vai); else vai(); };
$('btFechaArv').onclick = () => $('dlgArvore').close();
$('dlgArvore').addEventListener('cancel', ev => { if (modoRenascer) ev.preventDefault(); });
export { abreArvore };
