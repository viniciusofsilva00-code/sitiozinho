// Enfeites (PLANO 0.8): comprados na Loja, ficam onde o jogador quiser; cada um dá +1% de produção (até o teto). Só dados.
export const DECOS = [
  { id: 'cruzador', nome: 'Estufa de cruzamento', custo: 2e4, ic: 'cruzador', unico: true, w: 2, h: 2, dica: 'Cruza duas plantas do paiol. Às vezes sai uma semente mutante.' },
  { id: 'lago', nome: 'Lago de pesca', custo: 3e4, ic: 'lago', unico: true, w: 3, h: 3, dica: 'Toque nele para pescar. Os peixes vão para o paiol.' },
  { id: 'cerejeira', nome: 'Cerejeira', custo: 500, ic: 'cerejeira' },
  { id: 'd_flores', nome: 'Canteiro de flores', custo: 800, ic: 'd_flores' },
  { id: 'd_banco', nome: 'Banco de madeira', custo: 2000, ic: 'd_banco' },
  { id: 'd_correio', nome: 'Caixa de correio', custo: 5000, ic: 'd_correio', dica: 'Fica bonita perto da estrada.' },
  { id: 'd_feno', nome: 'Fardos de feno', custo: 12000, ic: 'd_feno' },
  { id: 'd_carrinho', nome: 'Carrinho de abóboras', custo: 4e4, ic: 'd_carrinho' },
  { id: 'poco', nome: 'Poço', custo: 1e5, ic: 'poco' },
  { id: 'd_lampiao', nome: 'Lampião', custo: 3e5, ic: 'd_lampiao', dica: 'Acende à noite.' },
  { id: 'espantalho', nome: 'Espantalho', custo: 1e6, ic: 'espantalho' },
  { id: 'd_placa', nome: 'Placa do sítio', custo: 5e6, ic: 'd_placa' },
  { id: 'd_lago', nome: 'Laguinho', custo: 5e7, ic: 'd_lago', w: 2, h: 2 },
  { id: 'd_ponte', nome: 'Ponte do rio', custo: 1e9, ic: 'd_ponte', rio: true, dica: 'Vai sobre o rio.' },
];
export const DECO = Object.fromEntries(DECOS.map(d => [d.id, d]));
// enfeites de um sítio novo
export function decosPadrao() { return [{ t: 'cerejeira', x: 0.7, y: 5.2 }, { t: 'cerejeira', x: 5.6, y: 0.7 }, { t: 'poco', x: 0.6, y: 2.6 }, { t: 'espantalho', x: 3.8, y: 12.6 }, { t: 'd_correio', x: 4.4, y: 6.6 }]; }
