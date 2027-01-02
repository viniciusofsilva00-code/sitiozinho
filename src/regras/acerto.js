// Acerto do toque pelo desenho (PLANO 0.7, docs/plano/07-sistemas.md §1.2).
// Cada alvo tem a caixa de toque de sempre (x0, x1, y0, y1: o "pé" e o corpo) e, se veio de um sprite,
// o retângulo do sprite na tela r = { n, x, y, w, h, flip }. A máscara de alfa de cada sprite é gerada uma vez,
// a 1/4 do tamanho, por quem tem o canvas (jogo.js); aqui só tem conta, para rodar no Node também.
// Regra: da frente para trás (o último desenhado primeiro), vale o primeiro alvo cujo desenho tem pixel perto do ponto
// (ou, sem sprite, cuja caixa contém o ponto). Se nenhum desenho pegar, vale a caixa do pé. Toda caixa tem no mínimo 44 px.
export const FOLGA = 10, FOLGA_CEL = 16, VIZINHANCA = 6, MIN_TOQUE = 44, ESCALA = 4, ALFA_MIN = 20;

// máscara reduzida: uma célula por bloco k×k, marcada se algum pixel do bloco tem alfa > ALFA_MIN
export function mascaraDe(rgba, w, h, k = ESCALA) {
  const mw = Math.ceil(w / k), mh = Math.ceil(h / k), a = new Uint8Array(mw * mh);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rgba[(y * w + x) * 4 + 3] > ALFA_MIN) a[Math.floor(y / k) * mw + Math.floor(x / k)] = 1;
  return { w: mw, h: mh, k, lw: w, lh: h, a };
}
// há pixel desenhado a até `raio` do ponto (u, v)? Tudo em pixels da imagem original.
export function temAlfa(m, u, v, raio = 0) {
  const c0 = Math.max(0, Math.floor((u - raio) / m.k)), c1 = Math.min(m.w - 1, Math.floor((u + raio) / m.k));
  const l0 = Math.max(0, Math.floor((v - raio) / m.k)), l1 = Math.min(m.h - 1, Math.floor((v + raio) / m.k));
  for (let l = l0; l <= l1; l++) for (let c = c0; c <= c1; c++) if (m.a[l * m.w + c]) return true;
  return false;
}
// caixa com pelo menos `min` px de lado, crescendo em volta do centro
export function caixaMin(b, min = MIN_TOQUE) {
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, mw = Math.max(b.x1 - b.x0, min) / 2, mh = Math.max(b.y1 - b.y0, min) / 2;
  return { x0: cx - mw, x1: cx + mw, y0: cy - mh, y1: cy + mh };
}
const dentro = (b, x, y, f = 0) => x >= b.x0 - f && x <= b.x1 + f && y >= b.y0 - f && y <= b.y1 + f;
// o desenho do alvo tem pixel perto de (x, y)? null = sem sprite ou máscara ainda não disponível
function peloDesenho(a, x, y, o) {
  const r = a.r, m = r && o.mascara(r.n); if (!m || !(r.w > 0) || !(r.h > 0)) return null;
  if (!dentro({ x0: r.x, x1: r.x + r.w, y0: r.y, y1: r.y + r.h }, x, y, o.folga)) return false;
  const e = m.lw / r.w; let u = (x - r.x) * e; if (r.flip) u = m.lw - u;
  return temAlfa(m, u, (y - r.y) * (m.lh / r.h), o.vizinhanca * e);
}
// alvos na ordem em que foram desenhados; devolve o alvo tocado ou null
export function acerta(alvos, x, y, opcoes = {}) {
  const o = { folga: FOLGA, vizinhanca: VIZINHANCA, min: MIN_TOQUE, mascara: () => null, ...opcoes };
  for (let i = alvos.length - 1; i >= 0; i--) {
    const a = alvos[i], d = peloDesenho(a, x, y, o);
    if (d === true || (d === null && dentro(caixaMin(a, o.min), x, y))) return a;
  }
  // nenhum desenho no ponto: vale a caixa do pé (também com 44 px no mínimo)
  for (let i = alvos.length - 1; i >= 0; i--) if (alvos[i].r && dentro(caixaMin(alvos[i], o.min), x, y)) return alvos[i];
  return null;
}
