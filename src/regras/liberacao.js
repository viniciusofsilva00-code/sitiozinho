// Desbloqueio aos poucos (PLANO 0.8): cada recurso aparece quando faz sentido. Puro: recebe o estado S.
// msg (aviso de novidade) e bt (botão que acende) são usados pela tela.
import { tem } from './saberes.js';
import { nivel } from './producao.js';

// caminhão da feira desligado por enquanto (o código fica pronto para voltar de outro jeito)
export const FEIRA_ATIVA = false;
export const LIBERA = [
  { id: 'joaninha', cond: S => nivel(S) >= 2, msg: null },
  { id: 'encomendas', cond: S => nivel(S) >= 3 && tem(S, 'lib_encomendas'), msg: 'Novo: encomendas da cidade! Cumpra a meta antes do tempo acabar.' },
  { id: 'cozinha', cond: S => S.colheitas >= 8 && tem(S, 'lib_cozinha'), msg: 'Novo: Cozinha da vó! Suas colheitas viram receitas.', bt: 'btCozinha' },
  { id: 'feira', cond: S => FEIRA_ATIVA && nivel(S) >= 5, msg: 'Novo: caminhão da feira! Mande vender e ele volta com moedas.', bt: 'btFeira' },
  { id: 'chuva', cond: S => nivel(S) >= 6 && tem(S, 'lib_chuva'), msg: null },
  { id: 'obras', cond: S => nivel(S) >= 4, msg: 'Novo: Obras! Mude cercados, construções e enfeites de lugar. Enfeites estão na Loja.', bt: 'btObras' },
  { id: 'almanaque', cond: S => nivel(S) >= 8 || S.renascimentos > 0 || S.arvore.length > 0, msg: 'Na virada de safra você abre o Almanaque do Sítio e aprende saberes para sempre (menu ☰).' },
];
export const liberado = (S, id) => (S.liberados || []).includes(id);
// o que passou a valer agora: entra em S.liberados e volta na lista
export function novasLiberacoes(S) { const l = LIBERA.filter(x => !liberado(S, x.id) && x.cond(S)); for (const x of l) S.liberados.push(x.id); return l; }
