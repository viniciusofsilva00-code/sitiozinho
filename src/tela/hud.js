// HUD: formato dos números (fmt, fmtT) e o topo da tela (moedas, por segundo, nível e XP).
import { PRODUCAO } from '../dados/construcoes.js';
import { MAQUINAS } from '../dados/funcionarios.js';
import { custoMaquina } from '../regras/funcionarios.js';
import { $, S, zonaAtiva, porSegSemBuff, porSeg, nivel, totalDoNivel, custoFunc, temMaquina, som, vibra, ganhoToquesPorSeg, avisoLongo, travaBotoesRoca } from '../modulos.js';
// ---------- números ----------
const SUF = ['', ' mil', ' mi', ' bi', ' tri', ' quatri', ' quinti', ' sexti', ' septi', ' octi', ' noni', ' deci', ' undeci', ' duodeci', ' tredeci', ' quatuordeci', ' quindeci', ' sexdeci', ' septendeci', ' octodeci', ' novendeci', ' vigint'];
function fmt(n) {
  if (!isFinite(n)) return '∞';
  if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1).replace('.', ',') : Math.floor(n).toLocaleString('pt-BR');
  const e = Math.floor(Math.log10(n) / 3);
  if (e >= SUF.length) return n.toExponential(2).replace('.', ',').replace('e+', 'e');
  const v = n / Math.pow(1000, e);
  return v.toFixed(v < 10 ? 2 : v < 100 ? 1 : 0).replace('.', ',') + SUF[e];
}
const fmtT = s => { s = Math.max(0, Math.ceil(s)); if (s < 60) return s + ' s'; if (s < 3600) return Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + (s % 60) + ' s' : ''); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h + ' h' + (m ? ' ' + m + ' min' : ''); };

// ---------- topo ----------
let nivelVisto = 0;
function atualizaTopo() { travaBotoesRoca(); { const b = $('btFunc'); if (b) { const pode = Object.keys(PRODUCAO).some(z => zonaAtiva(z) && S.saldo >= custoFunc(z)) || Object.keys(MAQUINAS).some(id => !temMaquina(id) && S.saldo >= custoMaquina(id)); b.classList.toggle('alerta', pode); b.hidden = false; } }
  $('saldo').textContent = fmt(S.saldo); { const tq = ganhoToquesPorSeg(); $('porSeg').textContent = fmt(porSeg() + tq); $('hudMoedas').classList.toggle('turbo', porSeg() > porSegSemBuff() * 1.01 || tq > 0); $('hudMoedas').classList.toggle('tocando', tq > 0); $('porSegToque').textContent = tq > 0 ? `👆 +${fmt(tq)}/s tocando` : ''; }
  const n = nivel(), a = totalDoNivel(n), b = totalDoNivel(n + 1);
  if (nivelVisto && n > nivelVisto) { som('nivel'); vibra([15, 50, 15]); avisoLongo(`Nível ${n}!`); $('hudNivel') && $('hudNivel').classList.add('sobe'); setTimeout(() => $('hudNivel') && $('hudNivel').classList.remove('sobe'), 900); } nivelVisto = n;
  $('nivel').textContent = n; $('xp').style.width = Math.min(100, (S.totalVida - a) / (b - a) * 100) + '%';
}
export { fmt, fmtT, atualizaTopo };
