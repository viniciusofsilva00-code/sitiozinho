// Buffs com tempo (PLANO 0.9): joaninha, receitas, encomendas e colheitas especiais. Puro: recebe o estado S.
// o buff novo troca o de mesmo id
export function addBuff(S, b) { S.buffs = S.buffs.filter(x => x.id !== b.id); S.buffs.push(b); }
