// Herança (PLANO 0.8): a segunda camada de renascimento. Passa o sítio para os netos e ganha medalhas da família,
// que multiplicam a produção e as sementes de ouro para sempre. Puro: recebe o estado S.
import { MIN_HERANCA, HERANCA_DIV } from '../dados/equilibrio.js';

export const ganhoHeranca = S => S.sementes >= MIN_HERANCA ? Math.floor(Math.cbrt(S.sementes / HERANCA_DIV)) : 0;
export const multMedalhas = S => 1 + (S.medalhas || 0);
// passa o sítio: ganha g medalhas, zera sementes de ouro e Almanaque; a próxima contagem de sementes começa do total de agora
export function herda(S, g) { S.medalhas += g; S.herancas = (S.herancas || 0) + 1; S.baseHeranca = S.totalVida; S.sementes = 0; S.sementesLivres = 0; S.arvore = []; }
