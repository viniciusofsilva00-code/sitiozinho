// Funcionários e máquinas (PLANO 0.8). Só dados; os números de custo e intervalo ficam em equilibrio.js.

// níveis do funcionário de cada construção: efeito e multiplicador de custo k
export const FUNC_NIVEIS = [
  { ef: 'Colhe sozinho, até com o jogo fechado', k: 1 },
  { ef: 'Produção ×2', k: 25 },
  { ef: 'Ciclo 25% mais rápido', k: 500 },
  { ef: 'Produção ×3', k: 1e4 },
  { ef: 'Ciclo 25% mais rápido e 10% de lote dobrado', k: 2e5 },
];
// máquinas da roça: liberam os botões Plantar e Colher tudo
export const MAQUINAS = {
  plantadeira: { nome: 'Plantadeira', ic: 'm_plantadeira', custo: 150, ef: 'Libera o botão "Plantar tudo".' },
  colheitadeira: { nome: 'Colheitadeira', ic: 'm_colheitadeira', custo: 400, ef: 'Libera o botão "Colher tudo".' },
};
// funcionários da roça (precisam da máquina)
export const FUNC_ROCA = {
  lavrador: { nome: 'Lavrador', fic: 'f_lavrador', maq: 'plantadeira', base: 2000, ef: 'Planta sozinho os canteiros vazios (com a semente escolhida).' },
  colhedor: { nome: 'Colhedor', fic: 'f_colhedor', maq: 'colheitadeira', base: 3000, ef: 'Colhe sozinho os canteiros prontos para o paiol.' },
};
// especiais: cada um se libera com um saber do Almanaque
export const FUNC_ESP = {
  vendedor: { nome: 'Vendedor', fic: 'f_vendedor', saber: 'esp_vendedor', ef: 'Vende sozinho o que passar de 70% do paiol, a 80% do preço.' },
  melhorista: { nome: 'Melhorista', fic: 'f_melhorista', saber: 'esp_melhorista', ef: 'Colhe os cruzamentos prontos e recomeça o mesmo par.' },
  capataz: { nome: 'Capataz', fic: 'f_capataz', saber: 'esp_capataz', ef: 'Construções com funcionário produzem 20% mais rápido; a roça trabalha 25% mais rápido.' },
  comprador: { nome: 'Comprador', fic: 'f_comprador', saber: 'esp_comprador', ef: 'Compra sozinho o bicho de melhor retorno (até 5% do saldo).' },
  administrador: { nome: 'Administrador', fic: 'f_administrador', saber: 'esp_administrador', ef: 'Compra sozinho as melhorias da Loja (até 10% do saldo).' },
  mestre: { nome: 'Mestre de obras', fic: 'f_mestre', saber: 'esp_mestre', ef: 'Evolui sozinho as construções (até 10% do saldo).' },
  gerente: { nome: 'Gerente geral', fic: 'f_gerente', saber: 'esp_gerente', ef: 'Os automáticos gastam até metade do saldo e trabalham 2× mais rápido.' },
};
