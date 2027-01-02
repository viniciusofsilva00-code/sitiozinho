// Desenhos da fazenda em canvas (visão isométrica). Arte PROVISÓRIA feita em código, no clima das fazendinhas.
// Cada função recebe (c, x, y, s, t): contexto, ponto no chão (centro do lote), escala (1 = lote de 64 px) e tempo em s.
(function (raiz) {
  const TW = 64, TH = 32;

  function losango(c, x, y, hw, hh) { c.beginPath(); c.moveTo(x, y - hh); c.lineTo(x + hw, y); c.lineTo(x, y + hh); c.lineTo(x - hw, y); c.closePath(); }
  function elipse(c, x, y, rx, ry, cor, borda) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = cor; c.fill(); if (borda) { c.strokeStyle = borda; c.lineWidth = 1.2; c.stroke(); } }
  function sombra(c, x, y, rx, ry) { elipse(c, x, y, rx, ry, 'rgba(0,40,0,.28)'); }
  // caixa isométrica: base losango (hw,hh) no chão em (x,y), altura h
  function caixa(c, x, y, hw, hh, h, topo, esq, dir, linha) {
    c.lineJoin = 'round'; c.lineWidth = 1.2; c.strokeStyle = linha || 'rgba(0,0,0,.35)';
    c.beginPath(); c.moveTo(x - hw, y); c.lineTo(x, y + hh); c.lineTo(x, y + hh - h); c.lineTo(x - hw, y - h); c.closePath(); c.fillStyle = esq; c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x + hw, y); c.lineTo(x, y + hh); c.lineTo(x, y + hh - h); c.lineTo(x + hw, y - h); c.closePath(); c.fillStyle = dir; c.fill(); c.stroke();
    losango(c, x, y - h, hw, hh); c.fillStyle = topo; c.fill(); c.stroke();
  }
  // telhado de duas águas ao longo do eixo x-y
  function telhado(c, x, y, hw, hh, h, rh, cor1, cor2) {
    const top = y - h;
    c.lineWidth = 1.2; c.strokeStyle = 'rgba(0,0,0,.4)';
    // cumeeira vai do meio do lado esquerdo-trás ao meio do lado direito-frente
    const ax = x - hw / 2, ay = top - hh / 2 - rh, bx = x + hw / 2, by = top + hh / 2 - rh;
    c.beginPath(); c.moveTo(x - hw, top); c.lineTo(ax, ay); c.lineTo(bx, by); c.lineTo(x, top + hh); c.closePath(); c.fillStyle = cor1; c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x, top - hh); c.lineTo(ax, ay); c.lineTo(bx, by); c.lineTo(x + hw, top); c.closePath(); c.fillStyle = cor2; c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x + hw, top); c.lineTo(bx, by); c.lineTo(x, top + hh); c.closePath(); c.fillStyle = cor2; c.fill(); c.stroke();
  }

  const D = {};
  D.grama = (c, x, y, s, par) => { losango(c, x, y, TW / 2 * s + .5, TH / 2 * s + .5); c.fillStyle = par ? '#5cc234' : '#54b82f'; c.fill(); };
  D.canteiro = (c, x, y, s, molhado) => {
    const hw = TW / 2 * s * 0.92, hh = TH / 2 * s * 0.92;
    losango(c, x, y + 2 * s, hw, hh); c.fillStyle = '#5b3516'; c.fill();
    losango(c, x, y, hw, hh); c.fillStyle = molhado ? '#6e4420' : '#8d592b'; c.fill();
    c.strokeStyle = molhado ? '#4f2f12' : '#6e4420'; c.lineWidth = 1.4 * s;
    for (const k of [0.2, 0.4, 0.6, 0.8]) { c.beginPath(); c.moveTo(x - hw + hw * k, y - hh * k); c.lineTo(x + hw * k, y + hh - hh * k); c.stroke(); }
  };
  D.broto = (c, x, y, s, f) => {
    const k = s * (0.5 + f * 0.6);
    for (const [dx, dy] of [[-8, -2], [8, -2], [0, 4]]) {
      const px = x + dx * s, py = y + dy * s;
      c.strokeStyle = '#3f8a23'; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(px, py); c.lineTo(px, py - 8 * k); c.stroke();
      elipse(c, px - 3 * k, py - 8 * k, 4 * k, 2.2 * k, '#6fd13f'); elipse(c, px + 3 * k, py - 9 * k, 4 * k, 2.2 * k, '#5fbf35');
    }
  };
  D.planta = {
    rabanete(c, x, y, s) { for (const [dx, dy] of [[-9, -2], [9, -2], [0, 4]]) { const px = x + dx * s, py = y + dy * s; elipse(c, px, py - 3 * s, 5 * s, 4.5 * s, '#e0365d', '#8d1533'); elipse(c, px - 1.5 * s, py - 4.5 * s, 1.5 * s, 1 * s, '#fff8'); c.fillStyle = '#4fae36'; c.beginPath(); c.ellipse(px - 3 * s, py - 10 * s, 2.2 * s, 5 * s, -0.5, 0, 7); c.ellipse(px + 3 * s, py - 10 * s, 2.2 * s, 5 * s, 0.5, 0, 7); c.fill(); } },
    milho(c, x, y, s) { for (const [dx, dy] of [[-10, -2], [10, -2], [0, 4]]) { const px = x + dx * s, py = y + dy * s; c.strokeStyle = '#3f8a23'; c.lineWidth = 2.5 * s; c.beginPath(); c.moveTo(px, py); c.lineTo(px, py - 24 * s); c.stroke(); c.fillStyle = '#5fbf35'; c.beginPath(); c.ellipse(px - 5 * s, py - 12 * s, 7 * s, 2 * s, -0.5, 0, 7); c.ellipse(px + 5 * s, py - 17 * s, 7 * s, 2 * s, 0.5, 0, 7); c.fill(); elipse(c, px + 3 * s, py - 16 * s, 2.6 * s, 6 * s, '#ffc631', '#c98a0c'); } },
    abobora(c, x, y, s) { for (const [dx, dy] of [[-9, -1], [9, -1], [0, 5]]) { const px = x + dx * s, py = y + dy * s; elipse(c, px - 3 * s, py - 4 * s, 4 * s, 4.5 * s, '#e57c12'); elipse(c, px + 3 * s, py - 4 * s, 4 * s, 4.5 * s, '#e57c12'); elipse(c, px, py - 4 * s, 4 * s, 5 * s, '#ff9d2e', '#b85d08'); c.strokeStyle = '#3f8a23'; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(px, py - 9 * s); c.lineTo(px + 2 * s, py - 12 * s); c.stroke(); } },
    girassol(c, x, y, s, t) { for (const [dx, dy] of [[-10, -2], [10, -2], [0, 4]]) { const px = x + dx * s, py = y + dy * s; c.strokeStyle = '#3f8a23'; c.lineWidth = 2.5 * s; c.beginPath(); c.moveTo(px, py); c.lineTo(px, py - 22 * s); c.stroke(); const cy = py - 24 * s; c.fillStyle = '#ffc631'; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + (t || 0) * 0.3; c.beginPath(); c.ellipse(px + Math.cos(a) * 5 * s, cy + Math.sin(a) * 5 * s, 3.2 * s, 1.8 * s, a, 0, 7); c.fill(); } elipse(c, px, cy, 3.6 * s, 3.6 * s, '#7a4a22'); } },
    jabuticaba(c, x, y, s) { c.fillStyle = '#a08670'; c.fillRect(x - 2 * s, y - 16 * s, 4 * s, 16 * s); elipse(c, x, y - 22 * s, 14 * s, 11 * s, '#3f9a2b', '#2b6e1c'); c.fillStyle = '#2a1030'; for (const [dx, dy] of [[-3, -12], [2, -9], [-1, -6], [3, -14], [-6, -20], [6, -24], [0, -27]]) { c.beginPath(); c.arc(x + dx * s, y + dy * s, 2 * s, 0, 7); c.fill(); } },
  };
  D.brilho = (c, x, y, s, t) => { c.save(); c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 6); c.fillStyle = '#fff6b0'; for (const [dx, dy] of [[-14, -20], [12, -26], [2, -34]]) { const k = (1 + Math.sin(t * 5 + dx)) * 1.6 * s; c.beginPath(); c.moveTo(x + dx * s, y + dy * s - k * 2); c.lineTo(x + dx * s + k * .6, y + dy * s); c.lineTo(x + dx * s, y + dy * s + k * 2); c.lineTo(x + dx * s - k * .6, y + dy * s); c.fill(); } c.restore(); };

  D.pintinho = (c, x, y, s, t, v) => { const b = Math.abs(Math.sin(t * 8)) * 1.5 * s; sombra(c, x, y, 5 * s, 2 * s); elipse(c, x, y - 5 * s - b, 5 * s, 4.2 * s, '#ffe14d', '#d4a800'); elipse(c, x + 3.5 * s * v, y - 9 * s - b, 3 * s, 3 * s, '#ffe14d', '#d4a800'); c.fillStyle = '#f08a1c'; c.beginPath(); c.moveTo(x + 6 * s * v, y - 9.5 * s - b); c.lineTo(x + 8.5 * s * v, y - 8.5 * s - b); c.lineTo(x + 6 * s * v, y - 7.8 * s - b); c.fill(); elipse(c, x + 4 * s * v, y - 10 * s - b, .8 * s, .8 * s, '#222'); };
  D.galinha = (c, x, y, s, t, v) => { const b = Math.abs(Math.sin(t * 5)) * 1 * s; sombra(c, x, y, 8 * s, 3 * s); c.strokeStyle = '#e8860c'; c.lineWidth = 1.5 * s; c.beginPath(); c.moveTo(x - 2 * s, y - 3 * s); c.lineTo(x - 2 * s, y); c.moveTo(x + 2 * s, y - 3 * s); c.lineTo(x + 2 * s, y); c.stroke(); elipse(c, x - 5 * s * v, y - 10 * s - b, 3.5 * s, 5 * s, '#f4efe6', '#b9ab95'); elipse(c, x, y - 8 * s - b, 8 * s, 6 * s, '#fff', '#b9ab95'); elipse(c, x + 6 * s * v, y - 15 * s - b, 4 * s, 4 * s, '#fff', '#b9ab95'); c.fillStyle = '#e33'; c.beginPath(); c.arc(x + 6 * s * v, y - 19.5 * s - b, 2 * s, 0, 7); c.fill(); elipse(c, x + 8 * s * v, y - 12.5 * s - b, 1.2 * s, 1.8 * s, '#e33'); c.fillStyle = '#f3a40c'; c.beginPath(); c.moveTo(x + 9.5 * s * v, y - 16 * s - b); c.lineTo(x + 12.5 * s * v, y - 15 * s - b); c.lineTo(x + 9.5 * s * v, y - 14 * s - b); c.fill(); elipse(c, x + 7 * s * v, y - 16 * s - b, .9 * s, .9 * s, '#222'); };
  D.porco = (c, x, y, s, t, v) => { const b = Math.abs(Math.sin(t * 3)) * .8 * s; sombra(c, x, y, 11 * s, 4 * s); c.fillStyle = '#e58a9a'; for (const dx of [-6, -2, 3, 7]) c.fillRect(x + dx * s, y - 5 * s, 2.2 * s, 5 * s); elipse(c, x, y - 10 * s - b, 11 * s, 7 * s, '#f7a9b6', '#c76b7c'); elipse(c, x + 10 * s * v, y - 12 * s - b, 5.5 * s, 5 * s, '#f7a9b6', '#c76b7c'); elipse(c, x + 14 * s * v, y - 11 * s - b, 2.6 * s, 2 * s, '#e5788c', '#c76b7c'); elipse(c, x + 10 * s * v, y - 14.5 * s - b, .9 * s, .9 * s, '#222'); c.fillStyle = '#e5788c'; c.beginPath(); c.moveTo(x + 7 * s * v, y - 16 * s - b); c.lineTo(x + 9 * s * v, y - 20 * s - b); c.lineTo(x + 11 * s * v, y - 16 * s - b); c.fill(); c.strokeStyle = '#c76b7c'; c.lineWidth = 1.3 * s; c.beginPath(); c.arc(x - 11.5 * s * v, y - 12 * s - b, 2 * s, 0, 5); c.stroke(); };
  D.vaca = (c, x, y, s, t, v) => { const b = Math.abs(Math.sin(t * 2)) * .6 * s; sombra(c, x, y, 14 * s, 5 * s); c.fillStyle = '#6b5443'; for (const dx of [-9, -5, 5, 9]) c.fillRect(x + dx * s, y - 7 * s, 2.6 * s, 7 * s); elipse(c, x, y - 14 * s - b, 14 * s, 8.5 * s, '#fff', '#8d7b6a'); c.fillStyle = '#2d2019'; c.beginPath(); c.ellipse(x - 5 * s, y - 16 * s - b, 4 * s, 3 * s, .4, 0, 7); c.ellipse(x + 4 * s, y - 11 * s - b, 3 * s, 2.4 * s, -.3, 0, 7); c.fill(); elipse(c, x + 14 * s * v, y - 18 * s - b, 5.5 * s, 6 * s, '#fff', '#8d7b6a'); elipse(c, x + 16 * s * v, y - 14 * s - b, 4.5 * s, 3 * s, '#f4a7b0'); elipse(c, x + 14 * s * v, y - 20 * s - b, 1 * s, 1 * s, '#222'); c.strokeStyle = '#d8c39a'; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(x + 11 * s * v, y - 23 * s - b); c.lineTo(x + 9 * s * v, y - 27 * s - b); c.moveTo(x + 16 * s * v, y - 23 * s - b); c.lineTo(x + 18 * s * v, y - 27 * s - b); c.stroke(); elipse(c, x + 13 * s * v, y - 11 * s - b, 1.6 * s, 1.6 * s, '#ffc631', '#b86e00'); };
  D.pomar = (c, x, y, s, t, v) => { sombra(c, x, y, 16 * s, 6 * s); c.fillStyle = '#7a4a22'; c.fillRect(x - 3 * s, y - 20 * s, 6 * s, 20 * s); const w = Math.sin(t * 1.3 + x) * 1 * s; elipse(c, x + w, y - 32 * s, 18 * s, 15 * s, '#3f9a2b', '#2b6e1c'); elipse(c, x - 8 * s + w, y - 28 * s, 10 * s, 8 * s, '#4fae36'); elipse(c, x + 8 * s + w, y - 36 * s, 9 * s, 7 * s, '#5cc23e'); const frutas = ['#f2a516', '#e33b2b', '#ffd23a'][v > 0 ? 0 : 1]; c.fillStyle = frutas; for (const [dx, dy] of [[-8, -30], [6, -26], [9, -38], [-3, -40], [1, -32], [-12, -36]]) { c.beginPath(); c.arc(x + dx * s + w, y + dy * s, 2.4 * s, 0, 7); c.fill(); } };
  D.colmeia = (c, x, y, s, t) => { sombra(c, x, y, 10 * s, 4 * s); c.fillStyle = '#7a4a22'; c.fillRect(x - 6 * s, y - 6 * s, 2 * s, 6 * s); c.fillRect(x + 4 * s, y - 6 * s, 2 * s, 6 * s); caixa(c, x, y - 6 * s, 9 * s, 4.5 * s, 7 * s, '#fff6d8', '#f1d98f', '#e3c06a'); caixa(c, x, y - 13 * s, 9 * s, 4.5 * s, 7 * s, '#fff6d8', '#f6e19c', '#e8c878'); caixa(c, x, y - 20 * s, 10 * s, 5 * s, 2 * s, '#c98a4b', '#a86d36', '#8a5527'); c.fillStyle = '#2a1a12'; for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2; c.beginPath(); c.arc(x + Math.cos(a) * 14 * s, y - 20 * s + Math.sin(a * 1.3) * 6 * s, 1.3 * s, 0, 7); c.fill(); } };
  D.estufa = (c, x, y, s) => { sombra(c, x, y, 28 * s, 12 * s); caixa(c, x, y, 28 * s, 14 * s, 16 * s, 'rgba(210,240,255,.75)', 'rgba(170,220,240,.85)', 'rgba(150,205,230,.85)', '#6b9db5'); telhado(c, x, y, 28 * s, 14 * s, 16 * s, 10 * s, 'rgba(225,246,255,.9)', 'rgba(190,230,248,.9)'); c.fillStyle = '#d9412b'; for (const [dx, dy] of [[-14, -6], [-8, -3], [10, -5], [16, -8]]) { c.beginPath(); c.arc(x + dx * s, y + dy * s, 2.2 * s, 0, 7); c.fill(); } };
  D.moinho = (c, x, y, s, t) => { sombra(c, x, y, 14 * s, 6 * s); c.fillStyle = '#f3e3c3'; c.strokeStyle = '#8a5527'; c.lineWidth = 1.5 * s; c.beginPath(); c.moveTo(x - 10 * s, y); c.lineTo(x - 5 * s, y - 42 * s); c.lineTo(x + 5 * s, y - 42 * s); c.lineTo(x + 10 * s, y); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#8a5527'; c.fillRect(x - 3 * s, y - 10 * s, 6 * s, 10 * s); c.fillStyle = '#d9412b'; c.beginPath(); c.moveTo(x - 7 * s, y - 42 * s); c.lineTo(x, y - 50 * s); c.lineTo(x + 7 * s, y - 42 * s); c.fill(); const hx = x, hy = y - 40 * s; for (let i = 0; i < 4; i++) { const a = t * 1.5 + i * Math.PI / 2; c.save(); c.translate(hx, hy); c.rotate(a); c.fillStyle = '#fff6e3'; c.strokeStyle = '#8a5527'; c.fillRect(2 * s, -3 * s, 22 * s, 6 * s); c.strokeRect(2 * s, -3 * s, 22 * s, 6 * s); c.restore(); } elipse(c, hx, hy, 3 * s, 3 * s, '#7a4a22'); };
  D.trator = (c, x, y, s) => { sombra(c, x, y, 16 * s, 6 * s); caixa(c, x - 2 * s, y - 4 * s, 12 * s, 6 * s, 10 * s, '#f0564a', '#d9412b', '#b22f1d'); caixa(c, x + 5 * s, y - 14 * s, 6 * s, 3 * s, 10 * s, '#c9ecff', '#d9412b', '#b22f1d'); elipse(c, x - 10 * s, y - 6 * s, 6 * s, 8 * s, '#333'); elipse(c, x - 10 * s, y - 6 * s, 2.5 * s, 3 * s, '#ffc631'); elipse(c, x + 9 * s, y - 2 * s, 4 * s, 5 * s, '#333'); elipse(c, x + 9 * s, y - 2 * s, 1.6 * s, 2 * s, '#ffc631'); c.fillStyle = '#555'; c.fillRect(x - 4 * s, y - 24 * s, 2 * s, 8 * s); };
  D.cooperativa = (c, x, y, s) => { sombra(c, x, y, 34 * s, 15 * s); caixa(c, x, y, 32 * s, 16 * s, 24 * s, '#f0564a', '#d9412b', '#b22f1d'); telhado(c, x, y, 32 * s, 16 * s, 24 * s, 16 * s, '#8a8f96', '#6b7076'); c.fillStyle = '#fff6e3'; c.strokeStyle = '#8a1f12'; c.lineWidth = 1.5 * s; c.beginPath(); c.moveTo(x + 6 * s, y + 10 * s); c.lineTo(x + 22 * s, y + 2 * s); c.lineTo(x + 22 * s, y - 12 * s); c.lineTo(x + 6 * s, y - 4 * s); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(x + 6 * s, y + 10 * s); c.lineTo(x + 22 * s, y - 12 * s); c.moveTo(x + 22 * s, y + 2 * s); c.lineTo(x + 6 * s, y - 4 * s); c.stroke(); };
  D.casa = (c, x, y, s, t) => { sombra(c, x, y, 36 * s, 16 * s); caixa(c, x, y, 32 * s, 16 * s, 26 * s, '#fffaf0', '#f3ead8', '#ddd1b8'); telhado(c, x, y, 32 * s, 16 * s, 26 * s, 18 * s, '#d9412b', '#b22f1d'); c.fillStyle = '#7a4a22'; c.beginPath(); c.moveTo(x + 10 * s, y + 11 * s); c.lineTo(x + 18 * s, y + 7 * s); c.lineTo(x + 18 * s, y - 8 * s); c.lineTo(x + 10 * s, y - 4 * s); c.fill(); c.fillStyle = '#7cc8f0'; c.strokeStyle = '#fff'; c.lineWidth = 1.5 * s; c.beginPath(); c.moveTo(x - 22 * s, y - 2 * s); c.lineTo(x - 12 * s, y + 3 * s); c.lineTo(x - 12 * s, y - 8 * s); c.lineTo(x - 22 * s, y - 13 * s); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(x + 22 * s, y + 0 * s); c.lineTo(x + 28 * s, y - 3 * s); c.lineTo(x + 28 * s, y - 13 * s); c.lineTo(x + 22 * s, y - 10 * s); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#8a5527'; c.fillRect(x - 16 * s, y - 52 * s, 5 * s, 12 * s); c.fillStyle = 'rgba(255,255,255,.5)'; const f = (t % 3) / 3; elipse(c, x - 13 * s + f * 6 * s, y - 56 * s - f * 14 * s, (3 + f * 4) * s, (2 + f * 3) * s, 'rgba(255,255,255,' + (0.6 - f * 0.6) + ')'); };
  D.cercaX = (c, x1, y1, x2, y2, s) => { c.strokeStyle = '#8a5527'; c.lineWidth = 2 * s; for (const h of [6, 11]) { c.beginPath(); c.moveTo(x1, y1 - h * s); c.lineTo(x2, y2 - h * s); c.stroke(); } };
  D.poste = (c, x, y, s) => { c.fillStyle = '#a86d36'; c.fillRect(x - 1.5 * s, y - 14 * s, 3 * s, 14 * s); c.fillStyle = '#7a4a22'; c.fillRect(x - 1.5 * s, y - 14 * s, 3 * s, 2 * s); };
  D.arvoreMata = (c, x, y, s, k) => { c.fillStyle = '#6b4a2a'; c.fillRect(x - 3 * s, y - 14 * s, 6 * s, 14 * s); elipse(c, x, y - 26 * s * k, 16 * s * k, 16 * s * k, '#2f8a22', '#1f6016'); elipse(c, x - 5 * s, y - 30 * s * k, 8 * s * k, 7 * s * k, '#3da02d'); };
  D.flor = (c, x, y, s, cor) => { c.fillStyle = cor; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; c.beginPath(); c.arc(x + Math.cos(a) * 2 * s, y - 3 * s + Math.sin(a) * 1.2 * s, 1.5 * s, 0, 7); c.fill(); } elipse(c, x, y - 3 * s, 1 * s, 1 * s, '#ffe27a'); };
  D.joaninha = (c, x, y, s, t) => { const a = Math.sin(t * 30) * 0.4; c.save(); c.translate(x, y); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-9 * s, -4 * s, 8 * s, 4 * s, -0.6 + a, 0, 7); c.ellipse(9 * s, -4 * s, 8 * s, 4 * s, 0.6 - a, 0, 7); c.fill(); elipse(c, 0, 0, 9 * s, 8 * s, '#e3261b', '#6b0f08'); c.strokeStyle = '#6b0f08'; c.lineWidth = 1.2 * s; c.beginPath(); c.moveTo(0, -8 * s); c.lineTo(0, 8 * s); c.stroke(); elipse(c, 0, -8 * s, 4.5 * s, 3.5 * s, '#2a1a12'); c.fillStyle = '#2a1a12'; for (const [dx, dy] of [[-4, -2], [4, -2], [-4, 4], [4, 4]]) { c.beginPath(); c.arc(dx * s, dy * s, 1.8 * s, 0, 7); c.fill(); } c.restore(); c.save(); c.globalAlpha = .5 + .5 * Math.sin(t * 8); c.strokeStyle = '#fff6b0'; c.lineWidth = 2 * s; c.beginPath(); c.arc(x, y, 14 * s, 0, 7); c.stroke(); c.restore(); };
  D.moeda = (c, x, y, s) => { elipse(c, x, y, 7 * s, 7 * s, '#e89b0c'); elipse(c, x, y - .8 * s, 6 * s, 6 * s, '#ffc631'); c.fillStyle = '#b86e00'; c.font = `800 ${8 * s}px Nunito`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', x, y - .5 * s); };

  // ---------- sprites em pixel art (gerados no PixelLab) ----------
  // s: escala no zoom 1; ay: linha do pixel que pisa no chão (centro do lote); grupo: mesmo fator para variantes
  const SPR = {
    grama: { s: 1, ay: 39 }, agua: { s: 1, ay: 39 }, terra: { s: 1, ay: 39 }, caminho: { s: 1, ay: 39 },
    casa: { s: 1.45, ay: 92 }, estufa: { s: 1.25, ay: 88 }, cooperativa: { s: 1.45, ay: 84 }, colmeia2: { s: 1.0, ay: 'a' }, celeiro2: { s: 1.6, ay: 'a' }, colmeia3: { s: 1.0, ay: 'a' }, celeiro3: { s: 1.6, ay: 'a' }, colmeia4: { s: 1.0, ay: 'a' }, celeiro4: { s: 1.6, ay: 'a' }, colmeia5: { s: 1.0, ay: 'a' }, celeiro5: { s: 1.6, ay: 'a' }, colmeia6: { s: 1.0, ay: 'a' }, celeiro6: { s: 1.6, ay: 'a' }, colmeia7: { s: 1.0, ay: 'a' }, celeiro7: { s: 1.6, ay: 'a' }, colmeia8: { s: 1.0, ay: 'a' }, celeiro8: { s: 1.6, ay: 'a' }, moinho: { s: 1.3, ay: 97 },
    trator: { s: 0.8, ay: 62 }, pomar: { s: 0.95, ay: 82 }, cerejeira: { s: 0.9, ay: 80 }, colmeia: { s: 0.85, ay: 40 },
    poco: { s: 0.85, ay: 52 }, cruzador: { s: 0.95, ay: 'a' }, h_fazendeira: { s: 0.82, ay: 'a' }, h_fazendeiro: { s: 0.82, ay: 'a' }, r_fazendeira: { s: 1, ay: 24 }, r_fazendeiro: { s: 1, ay: 24 }, lago: { s: 1.3, ay: 'a' }, px_lambari: { s: 1, ay: 24 }, px_tilapia: { s: 1, ay: 24 }, px_tucunare: { s: 1, ay: 24 }, px_pintado: { s: 1, ay: 24 }, px_dourado: { s: 1, ay: 24 }, px_pirarucu: { s: 1, ay: 24 }, f_pescador: { s: 1, ay: 24 }, i_pesca: { s: 1, ay: 24 }, fr_laranja: { s: 1, ay: 24 }, fr_manga: { s: 1, ay: 24 }, fr_goiaba: { s: 1, ay: 24 }, fr_caju: { s: 1, ay: 24 }, fr_acerola: { s: 1, ay: 24 }, fr_abacate: { s: 1, ay: 24 }, fr_laranjanga: { s: 1, ay: 24 }, fr_goiacaju: { s: 1, ay: 24 }, fr_aceracate: { s: 1, ay: 24 }, fr_dragao: { s: 1, ay: 24 }, fr_ouro: { s: 1, ay: 24 }, p_ovos: { s: 1, ay: 24 }, p_leite: { s: 1, ay: 24 }, p_carne: { s: 1, ay: 24 }, p_mel: { s: 1, ay: 24 }, p_frutas: { s: 1, ay: 24 }, p_tomates: { s: 1, ay: 24 }, p_fuba: { s: 1, ay: 24 }, p_graos: { s: 1, ay: 24 }, i_func: { s: 1, ay: 24 }, m_colheitadeira: { s: 1, ay: 24 }, m_plantadeira: { s: 1, ay: 24 }, f_granjeira: { s: 1, ay: 24 }, f_fruticultor: { s: 1, ay: 24 }, f_porqueiro: { s: 1, ay: 24 }, f_vaqueira: { s: 1, ay: 24 }, f_apicultora: { s: 1, ay: 24 }, f_estufeiro: { s: 1, ay: 24 }, f_moleiro: { s: 1, ay: 24 }, f_tratorista: { s: 1, ay: 24 }, espantalho: { s: 1.15, ay: 55 }, mata: { s: 1.05, ay: 84 }, coqueiro: { s: 1, ay: 90 }, arbusto: { s: 0.75, ay: 26 },
    cerca: { s: 1, ay: 34 }, vaca: { s: 0.95, ay: 51 }, galinha: { s: 0.72, ay: 39 }, porco: { s: 0.62, ay: 57 }, pintinho: { s: 0.55, ay: 26 },
    rabanete: { s: 0.85, ay: 40 }, milho: { s: 0.8, ay: 60 }, abobora: { s: 0.85, ay: 41 }, girassol: { s: 0.8, ay: 56 }, jabuticaba: { s: 0.9, ay: 54 }, broto: { s: 0.75, ay: 38 }, milhanete: { s: 0.8, ay: 'a' }, rabuticaba: { s: 0.8, ay: 'a' }, abomilho: { s: 0.8, ay: 'a' }, abosol: { s: 0.8, ay: 'a' }, jabusol: { s: 0.8, ay: 'a' }, milhocristal: { s: 0.8, ay: 'a' }, frutaestrela: { s: 0.85, ay: 'a' }, arcoiris: { s: 0.85, ay: 'a' },
    joaninha: { s: 1.2, ay: 16 }, moeda: { s: 0.7, ay: 16 }, i_luva: { s: 1, ay: 16 },
    mangueira: { s: 1.05, ay: 'a' }, araucaria: { s: 1.05, ay: 'a' }, ipe: { s: 1, ay: 'a' }, moita: { s: 0.8, ay: 'a' }, mata_escura: { s: 1.05, ay: 'a' }, torre: { s: 1.3, ay: 92 }, torre2: { s: 1.3, ay: 'a' }, moinho3: { s: 1.25, ay: 'a' }, moinho4: { s: 1.2, ay: 'a' }, galinheiro_c5: { s: 0.9, ay: 'a' }, chiqueiro_c5: { s: 0.9, ay: 'a' }, curral_c5: { s: 0.9, ay: 'a' }, estufa5: { s: 1.25, ay: 'a' }, moinho5: { s: 1.2, ay: 'a' }, pomar5: { s: 0.95, ay: 'a' }, galinheiro_c6: { s: 0.9, ay: 'a' }, chiqueiro_c6: { s: 0.9, ay: 'a' }, curral_c6: { s: 0.9, ay: 'a' }, estufa6: { s: 1.25, ay: 'a' }, moinho6: { s: 1.2, ay: 'a' }, pomar6: { s: 0.95, ay: 'a' }, galinheiro_c7: { s: 0.9, ay: 'a' }, chiqueiro_c7: { s: 0.9, ay: 'a' }, curral_c7: { s: 0.9, ay: 'a' }, estufa7: { s: 1.25, ay: 'a' }, moinho7: { s: 1.2, ay: 'a' }, pomar7: { s: 0.95, ay: 'a' }, galinheiro_c8: { s: 0.9, ay: 'a' }, chiqueiro_c8: { s: 0.9, ay: 'a' }, curral_c8: { s: 0.9, ay: 'a' }, estufa8: { s: 1.25, ay: 'a' }, moinho8: { s: 1.2, ay: 'a' }, pomar8: { s: 0.95, ay: 'a' }, estufa2: { s: 1.25, ay: 'a' }, estufa3: { s: 1.25, ay: 'a' }, estufa4: { s: 1.25, ay: 'a' }, pomar2: { s: 0.95, ay: 'a' }, pomar3: { s: 0.95, ay: 'a' }, pomar4: { s: 0.95, ay: 'a' }, caminhao: { s: 0.75, ay: 'a' }, casa2: { s: 1.3, ay: 'a' }, casarao: { s: 1.45, ay: 'a' }, flamboyant: { s: 1, ay: 'a' }, jacaranda: { s: 1, ay: 'a' }, bananeira: { s: 0.95, ay: 'a' }, embauba: { s: 1, ay: 'a' }, pitangueira: { s: 0.95, ay: 'a' }, galinheiro_c: { s: 0.9, ay: 'a' }, galinheiro_c2: { s: 0.9, ay: 'a' }, galinheiro_c3: { s: 0.9, ay: 'a' }, galinheiro_c4: { s: 0.9, ay: 'a' }, chiqueiro_c2: { s: 0.9, ay: 'a' }, chiqueiro_c3: { s: 0.9, ay: 'a' }, chiqueiro_c4: { s: 0.9, ay: 'a' }, curral_c2: { s: 0.9, ay: 'a' }, curral_c3: { s: 0.9, ay: 'a' }, curral_c4: { s: 0.9, ay: 'a' }, caminhao2: { s: 0.75, ay: 'a' }, carreta: { s: 0.8, ay: 'a' }, i_evoluir: { s: 1, ay: 30 }, i_semente2: { s: 1, ay: 16 }, chiqueiro_c: { s: 0.85, ay: 'a' }, curral_c: { s: 0.9, ay: 'a' }, d_correio: { s: 0.85, ay: 'a' }, d_banco: { s: 0.9, ay: 'a' }, d_ponte: { s: 1, ay: 'a' }, d_feno: { s: 0.9, ay: 'a' }, d_lampiao: { s: 0.9, ay: 'a' }, d_placa: { s: 0.9, ay: 'a' }, d_flores: { s: 0.85, ay: 'a' }, d_carrinho: { s: 0.85, ay: 'a' }, d_lago: { s: 1, ay: 'a' },
  };
  const IMG = {};
  let faltam = 0;
  for (const n in SPR) { const im = new Image(); faltam++; im.onload = () => { faltam--; if (SPR[n].ay === 'a') { const [, by, , bh] = recorte(im); SPR[n].ay = by + bh - 3; } }; im.onerror = () => { faltam--; }; im.src = 'img/' + n + '.png'; IMG[n] = im; }
  // desenha o sprite com o pé no ponto (x,y) do chão; s = zoom; k = escala extra; flip = espelhar
  function spr(c, n, x, y, s, k = 1, flip = false) {
    if (!IMG[n] && n.endsWith('_e')) { const b = IMG[n.slice(0, -2)]; if (!b || !b.naturalWidth || SPR[n.slice(0, -2)].ay === 'a') return false; const cv = document.createElement('canvas'); cv.width = b.naturalWidth; cv.height = b.naturalHeight; const x = cv.getContext('2d'); x.filter = 'brightness(.74) saturate(.85)'; x.drawImage(b, 0, 0); cv.complete = true; cv.naturalWidth = cv.width; cv.naturalHeight = cv.height; IMG[n] = cv; SPR[n] = SPR[n.slice(0, -2)]; }
    const im = IMG[n], d = SPR[n]; if (!im || !im.complete || !im.naturalWidth || d.ay === 'a') return false;
    const e = d.s * s * k, w = im.naturalWidth * e, h = im.naturalHeight * e;
    if (flip) { c.save(); c.translate(x, 0); c.scale(-1, 1); c.drawImage(im, -w / 2, y - d.ay * e, w, h); c.restore(); }
    else c.drawImage(im, x - w / 2, y - d.ay * e, w, h);
    return true;
  }
  // retângulo de tela do sprite desenhado por spr() com os mesmos argumentos (para o acerto pelo desenho, regras/acerto.js)
  function retSpr(n, x, y, s, k = 1, flip = false) {
    const im = IMG[n], d = SPR[n]; if (!im || !im.complete || !im.naturalWidth || d.ay === 'a') return null;
    const e = d.s * s * k; return { n, x: x - im.naturalWidth * e / 2, y: y - d.ay * e, w: im.naturalWidth * e, h: im.naturalHeight * e, flip: !!flip };
  }
  const carregado = () => faltam === 0;
  // caixa de toque de um sprite já desenhado no chão (x,y)
  function caixaSpr(n, x, y, s, k = 1, larg = 0.36) {
    const im = IMG[n], d = SPR[n]; const e = d.s * s * k; const w = (im && im.naturalWidth ? im.naturalWidth : 48) * e * larg;
    return { x0: x - w, x1: x + w, y0: y - d.ay * e * 0.92, y1: y + 8 * s };
  }

  // caixa dos pixels visíveis de uma imagem (para ícones grandes)
  function recorte(im) {
    if (im._rec) return im._rec;
    const k = document.createElement('canvas'); k.width = im.naturalWidth; k.height = im.naturalHeight; const g = k.getContext('2d'); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, k.width, k.height).data; let x0 = k.width, y0 = k.height, x1 = 0, y1 = 0;
    for (let y = 0; y < k.height; y++) for (let x = 0; x < k.width; x++) if (d[(y * k.width + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return (im._rec = x1 >= x0 ? [x0, y0, x1 - x0 + 1, y1 - y0 + 1] : [0, 0, k.width, k.height]);
  }
  // ícone num canvas pequeno (loja)
  function icone(cv, id, sil = false) {
    const c = cv.getContext('2d'), r = window.devicePixelRatio || 1; cv.width = 56 * r; cv.height = 56 * r; c.scale(r, r);
    const im = IMG[id];
    if (im && im.complete && im.naturalWidth) { c.imageSmoothingEnabled = false; const [bx, by, bw, bh] = recorte(im); const f = Math.min(48 / bw, 48 / bh); const w = bw * f, h = bh * f; if (sil) c.filter = 'brightness(0) opacity(.45)'; c.drawImage(im, bx, by, bw, bh, (56 - w) / 2, (56 - h) / 2 + 1, w, h); c.filter = 'none'; return; }
    if (im && !im.complete) { im.addEventListener('load', () => icone(cv, id, sil), { once: true }); }
    const esc = { pintinho: 2.6, galinha: 1.7, porco: 1.4, vaca: 1.1, pomar: 0.95, colmeia: 1.3, estufa: 0.85, moinho: 0.85, trator: 1.2, cooperativa: 0.7, casa: 0.7 }[id] || 1;
    const fn = D[id] || (D.planta[id] ? (cc, x, y, s) => { D.canteiro(cc, x, y, s); D.planta[id](cc, x, y, s, 0); } : null);
    if (!fn) return;
    const yb = { moinho: 52, pomar: 52, cooperativa: 44, estufa: 40, casa: 46 }[id] || 46;
    fn(c, 28, yb, esc, 0, 1);
  }

  raiz.DES = { TW, TH, D, losango, icone, spr, IMG, carregado, caixaSpr, retSpr, SPR };
})(window);
