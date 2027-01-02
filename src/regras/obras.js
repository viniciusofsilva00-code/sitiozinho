// Construções, enfeites e terreno (PLANO 0.8): o que está construído, o que tem no terreno e quanto custa. Puro: recebe o estado S.
// Onde cada coisa cabe no mapa (posições, caixas, colisão) é da tela e fica no jogo.js até a etapa 0.9.
import { CUSTO_CONSTR, TERRENO_MAX, TERRENO_CUSTO, TERRENO_CRESC, BONUS_DECO, MAX_BONUS_DECO, DECO_CRESC } from '../dados/equilibrio.js';
import { fxArv } from './saberes.js';
import { desafio } from './virada.js';

// zona sem construção (ou a casa) está sempre ativa; as outras, depois de construídas
export const zonaAtiva = (S, z) => !z || z === 'casa' || !!(S.construido && S.construido[z]);
export const temLago = S => (S.decos || []).some(d => d.t === 'lago');
// enfeites: cada um dá +1% de produção até o teto; o mesmo enfeite fica mais caro a cada cópia; os únicos, uma vez só
export const multDecos = S => 1 + Math.min(MAX_BONUS_DECO, (S.decos || []).length) * BONUS_DECO;
export const custoDeco = (S, d) => d.unico && (S.decos || []).some(x => x.t === d.id) ? Infinity : Math.ceil(d.custo * Math.pow(DECO_CRESC, (S.decos || []).filter(x => x.t === d.id).length));
// terreno: cada ampliação multiplica o preço; no máximo TERRENO_MAX (acima disso a imagem do chão passa do que o celular aguenta)
export const custoTerreno = S => Math.ceil(TERRENO_CUSTO * Math.pow(TERRENO_CRESC, S.terreno || 0));
export function ampliaTerreno(S) { const c = custoTerreno(S); if ((S.terreno || 0) >= TERRENO_MAX) return 'max'; if (S.saldo < c) return 'caro'; S.saldo -= c; S.terreno = (S.terreno || 0) + 1; return 'ok'; }
// construção nova: preço fixo da tabela, em dobro no desafio da inflação, com o desconto dos saberes de bicho
export const custoConstr = (S, z) => Math.ceil(CUSTO_CONSTR[z] * (desafio(S, 'inflacao') ? 2 : 1) * fxArv(S, 'bicho'));
