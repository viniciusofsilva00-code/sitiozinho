// Avisos: fila de avisos na tela e as fitas (conquistas) que viram aviso.
import { FITAS, fitasNovas } from '../regras/fitas.js';
import { S, som, obras } from '../modulos.js';
// ---------- fitas ----------
// fitas (conquistas): regras em src/regras/fitas.js
const FITA_POR = Object.fromEntries(FITAS.map(f => [f.id, f]));
// ícone de cada fita: mostra o que ela premia
const ICONE_FITA = { t: 'i_luva', pi: 'pintinho', g: 'galinha', po: 'porco', v: 'vaca', p1: 'pomar', cm: 'colmeia', e1: 'estufa', mo: 'moinho', tr: 'trator', co: 'cooperativa', a: 'terra', s: 'moeda', ps: 'moeda', c: 'milho', j: 'joaninha', r: 'i_semente', ar: 'i_arvore', rc: 'i_panela', fe: 'caminhao', ch: 'girassol', de: 'i_estrela', en: 'i_cesto', he: 'casarao' };
const iconeFita = id => (FITA_POR[id] && FITA_POR[id].ic) || ICONE_FITA[id] || ICONE_FITA[id.replace(/\d+$/, '')] || ICONE_FITA[id[0]] || 'i_fita';
function checarFitas() { const novas = fitasNovas(S).map(f => f.nome); if (novas.length) { aviso(novas.length === 1 ? 'Fita: ' + novas[0] : `${novas.length} fitas novas: ${novas.slice(0, 2).join(', ')}${novas.length > 2 ? '…' : ''}`); som('fita'); } }
// fila de avisos: empilhados numa coluna (nunca um por cima do outro), no máximo 2 na tela; no modo Obras só os da obra
const filaAvisos = [];
function pilhaAvisos() { let p = document.getElementById('avisos'); if (!p) { p = document.createElement('div'); p.id = 'avisos'; p.setAttribute('aria-live', 'polite'); document.body.appendChild(p); } return p; }
function mostraAviso(txt, longo) { const d = document.createElement('div'); d.className = 'aviso' + (longo ? ' longo' : ''); d.textContent = txt; pilhaAvisos().appendChild(d); setTimeout(() => { d.remove(); proximoAviso(); }, longo ? 6000 : 2400); }
function proximoAviso() { while (filaAvisos.length && pilhaAvisos().children.length < 2) { const i = obras ? filaAvisos.findIndex(f => f[2]) : 0; if (i < 0) return; const [t, l] = filaAvisos.splice(i, 1)[0]; mostraAviso(t, l); } }
function aviso(txt, longo = false, daObra = false) { if (filaAvisos.some(f => f[0] === txt) || [...pilhaAvisos().children].some(e => e.textContent === txt)) return; filaAvisos.push([txt, longo, daObra || /^(Obras|Aí não dá|Girado)/.test(txt)]); if (filaAvisos.length > 8) filaAvisos.shift(); proximoAviso(); }
setInterval(() => { if (!obras) proximoAviso(); }, 500);
export { iconeFita, checarFitas, aviso };
