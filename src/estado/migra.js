// Migração do save (PLANO 0.6): um passo por versão, do mais velho para o atual.
// Cada passo recebe uma cópia do save e só muda formato; regra de jogo não muda aqui.
// As migrações leves que dependem de regra (libMigrado, equil2, func, evol) continuam no carregar() do jogo.js, por marca.
export const VERSAO = 3;
const PASSOS = {
  // v2 → v3: só marca a versão nova. A despensa antiga vira paiol (o carregar() fazia isso à mão).
  2: s => { if (s.despensa && !s.paiol) s.paiol = Object.assign({}, s.despensa); delete s.despensa; s.v = 3; },
};
export function migraSave(salvo) {
  const s = Object.assign({}, salvo);
  if (s.v === undefined) s.v = 2; // saves de antes do número de versão
  while (PASSOS[s.v]) PASSOS[s.v](s);
  return s;
}
