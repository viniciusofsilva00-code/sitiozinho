// Câmera: canvas, tamanho da tela, zoom, pan, proj (mundo → tela) e zoom suave.
import { TW, TH, $, S, som, INICIO_ROCA, RIO, clareira, telaParaMundo } from '../modulos.js';
// ---------- câmera ----------
const cv = $('tela'), c = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, zoom = 1, camX = 0, camY = 0;
// celular fraco: se os quadros demoram demais por alguns segundos, desenha em resolução 1x (pixel art continua nítida)
let qualidadeBaixa = localStorage.getItem('sitiozinho.leve') === '1', mediaQuadro = 16, quadrosLentos = 0;
function vigiaQuadro(dt) { if (qualidadeBaixa || document.hidden || dt > 500) return; mediaQuadro = mediaQuadro * 0.95 + dt * 0.05; quadrosLentos = mediaQuadro > 30 ? quadrosLentos + 1 : 0;
  if (quadrosLentos > 120 && (window.devicePixelRatio || 1) > 1) { qualidadeBaixa = true; localStorage.setItem('sitiozinho.leve', '1'); tamanho(); } }
function tamanho() {
  DPR = Math.min(qualidadeBaixa ? 1 : 2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  cv.width = W * DPR; cv.height = H * DPR;
}
function centraliza() { const g = Math.min(1, (S.possui.galinha + S.possui.porco + S.qtdCanteiros / 8) / 30); zoom = Math.max(H > W ? 0.66 : 0.55, Math.min(1.2, W / (420 + g * 300))); const [sx, sy] = proj(INICIO_ROCA[0] - 2 * (1 - g) + 0.5, INICIO_ROCA[1] - 2 * (1 - g) + 0.5); camX += W / 2 - sx; camY += H * (H > W ? 0.5 : 0.54) - sy; }
const proj = (x, y) => [(x - y) * TW / 2 * zoom + camX, (x + y) * TH / 2 * zoom + camY];
function limitaCam() { const wx = ((W / 2 - camX) / (32 * zoom) + (H / 2 - camY) / (16 * zoom)) / 2, wy = ((H / 2 - camY) / (16 * zoom) - (W / 2 - camX) / (32 * zoom)) / 2; const cl = clareira(), nx = Math.min(cl.x1 - 3, Math.max(cl.x0 + 2, wx)), ny = Math.min(cl.y1 - 2, Math.max(-1, wy)); if (nx !== wx || ny !== wy) { const [px, py] = proj(nx, ny); camX += W / 2 - px; camY += H / 2 - py; } }
// zoom: afasta até caber a fazenda inteira (calculado pelo tamanho dela) e aproxima até 2,6x
const ZOOM_MAX = 2.6;
function zoomCabe() { const c = clareira(), d = (c.x1 - c.x0) + (c.y1 - RIO[0]); return Math.min(1, (W - 24) / (d * 32), (H - 170) / (d * 16)); }
function zoomMin() { const c = clareira(), d = (c.x1 - c.x0) + (c.y1 - RIO[0]); return Math.max(0.1, Math.min(0.35, (W - 24) / (d * 32), (H - 170) / (d * 16))); }
function poeCentro(wx, wy, sy = H / 2) { const [px, py] = proj(wx, wy); camX += W / 2 - px; camY += sy - py; }
let camAnim = null; // animação suave de câmera (botões de zoom e "ver tudo")
function animaCam(z1, w1, sy) { const w0 = telaParaMundo(W / 2, H / 2); camAnim = { t: 0, z0: zoom, z1, w0, w1: w1 || w0, sy: sy || H / 2 }; }
function passoCam(dt) { if (!camAnim) return; const a = camAnim; a.t = Math.min(1, a.t + dt / 0.28); const e = 1 - Math.pow(1 - a.t, 3);
  zoom = a.z0 + (a.z1 - a.z0) * e; poeCentro(a.w0[0] + (a.w1[0] - a.w0[0]) * e, a.w0[1] + (a.w1[1] - a.w0[1]) * e, H / 2 + (a.sy - H / 2) * e); if (a.t >= 1) { camAnim = null; if (!verTudoAtivo) limitaCam(); } }
let verTudoAtivo = false;
function zoomSuave(f) { const base = camAnim ? camAnim.z1 : zoom; verTudoAtivo = false; animaCam(Math.min(ZOOM_MAX, Math.max(zoomMin(), base * f)), camAnim ? camAnim.w1 : null); }
function verTudo() { const c = clareira(); verTudoAtivo = true; animaCam(Math.max(zoomMin(), zoomCabe()), [(c.x0 + c.x1) / 2, (RIO[0] + c.y1) / 2], H / 2 + 20); som('pega'); }
function zoomEm(f, px = W / 2, py = H / 2) { camAnim = null; verTudoAtivo = false; const z0 = zoom; zoom = Math.min(ZOOM_MAX, Math.max(zoomMin(), zoom * f)); const k = zoom / z0; camX = px - (px - camX) * k; camY = py - (py - camY) * k; limitaCam(); }
$('zMais').onclick = () => zoomSuave(1.3); $('zMenos').onclick = () => zoomSuave(1 / 1.3); $('zTudo').onclick = verTudo;
addEventListener('resize', () => { const cx = W / 2, cy = H / 2; tamanho(); camX += W / 2 - cx; camY += H / 2 - cy; limitaCam(); });
// os outros módulos não podem trocar um valor importado: trocam por aqui
function poeZoom(v) { return (zoom = v); }
function poeCamX(v) { return (camX = v); }
function poeCamY(v) { return (camY = v); }
export { cv, c, W, H, DPR, zoom, camX, camY, vigiaQuadro, tamanho, centraliza, proj, limitaCam, animaCam, passoCam, zoomEm, poeZoom, poeCamX, poeCamY };
