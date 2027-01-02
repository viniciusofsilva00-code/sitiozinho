// Funcionários, máquinas e o ciclo de cada construção (PLANO 0.8). Puro: recebe o estado S, não mexe na tela.
// Sem funcionário, a construção enche um lote e espera; com ele, colhe sozinha (nível 1), e os níveis seguintes
// dobram, aceleram e triplicam. A roça tem lavrador e colhedor (pedem a máquina); o lago, o pescador.
import { ECON as E } from './economia.js';
import { EVOL, PRODUCAO } from '../dados/construcoes.js';
import { FUNC_NIVEIS, MAQUINAS, FUNC_ROCA, FUNC_ESP } from '../dados/funcionarios.js';
import { FUNC_BASE_GALINHEIRO, FUNC_BASE_MULT, ROCA_K, PESC_K, PESCADOR_BASE } from '../dados/equilibrio.js';
import { tem, descontoMelh } from './saberes.js';
import { zonaAtiva, temLago } from './obras.js';

// ---------- construções ----------
export const nivelFunc = (S, z) => (S.func && S.func[z]) || 0;
export function baseFunc(z) { if (z === 'galinheiro') return FUNC_BASE_GALINHEIRO; const ps = EVOL[z].bichos.map(id => E.PRODUTORES.find(p => p.id === id).custo); return Math.round(FUNC_BASE_MULT * Math.max(...ps)); }
export function custoFunc(S, z, n = nivelFunc(S, z) + 1) { if (n > FUNC_NIVEIS.length) return Infinity; return baseFunc(z) * FUNC_NIVEIS[n - 1].k * descontoMelh(S); }
export const multFunc = (S, z) => { const n = nivelFunc(S, z); return (n >= 2 ? 2 : 1) * (n >= 4 ? 3 : 1); };
export const zonaDoBicho = id => Object.keys(PRODUCAO).find(z => EVOL[z].bichos.includes(id));
export function tempoCiclo(S, z) { const n = nivelFunc(S, z); return PRODUCAO[z].t * (n >= 3 ? 0.75 : 1) * (n >= 5 ? 0.75 : 1) * (n >= 1 && tem(S, 'esp_capataz') && !(S.espPausa && S.espPausa.capataz) ? 0.8 : 1); }
export function contratar(S, z) { const n = nivelFunc(S, z) + 1, cst = custoFunc(S, z, n); if (!isFinite(cst) || S.saldo < cst || !zonaAtiva(S, z)) return false; S.saldo -= cst; S.func = Object.assign({}, S.func, { [z]: n }); return true; }
// save antigo (produção contínua): quem já usava a construção ganha o funcionário nível 1
export function migraFunc(salvo) { const f = {}; if (!(salvo.totalVida > 0)) return f; for (const z in PRODUCAO) if (EVOL[z].bichos.some(id => (salvo.possui || {})[id] > 0)) f[z] = 1; return f; }

// ---------- máquinas da roça ----------
export const temMaquina = (S, id) => !!(S.maquinas && S.maquinas[id]);
export const custoMaquina = id => MAQUINAS[id].custo;
export function comprarMaquina(S, id) { if (temMaquina(S, id) || S.saldo < custoMaquina(id)) return false; S.saldo -= custoMaquina(id); S.maquinas = Object.assign({}, S.maquinas, { [id]: true }); return true; }
export const podeBotaoRoca = (S, tipo) => temMaquina(S, tipo === 'plantar' ? 'plantadeira' : 'colheitadeira');

// ---------- roça, especiais e pescador ----------
export const nivelRoca = (S, id) => (S.funcRoca && S.funcRoca[id]) || 0;
export const custoRoca = (S, id, n = nivelRoca(S, id) + 1) => n > ROCA_K.length ? Infinity : FUNC_ROCA[id].base * ROCA_K[n - 1] * descontoMelh(S);
export function contratarRoca(S, id) { const F = FUNC_ROCA[id], n = nivelRoca(S, id) + 1, cst = custoRoca(S, id, n); if (!isFinite(cst) || !temMaquina(S, F.maq) || S.saldo < cst) return false; S.saldo -= cst; S.funcRoca = Object.assign({}, S.funcRoca, { [id]: n }); return true; }
export const espLiberado = (S, id) => tem(S, FUNC_ESP[id].saber);
export const espAtivo = (S, id) => espLiberado(S, id) && !(S.espPausa && S.espPausa[id]);
// ritmo dos automáticos (capataz 25% mais rápido, gerente 2×) e quanto do saldo eles podem gastar (o gerente libera metade)
export const ritmo = S => (espAtivo(S, 'capataz') ? 0.75 : 1) * (espAtivo(S, 'gerente') ? 0.5 : 1);
export const teto = (S, k) => espAtivo(S, 'gerente') ? 0.5 : k;
export const nivelPescador = S => S.pescador || 0;
export const custoPescador = (S, n = nivelPescador(S) + 1) => n > PESC_K.length ? Infinity : PESCADOR_BASE * PESC_K[n - 1] * descontoMelh(S);
export function contratarPescador(S) { const n = nivelPescador(S) + 1, c = custoPescador(S, n); if (!isFinite(c) || !temLago(S) || S.saldo < c) return false; S.saldo -= c; S.pescador = n; return true; }
