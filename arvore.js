// Árvore do Sítio: melhorias permanentes compradas com Sementes Crioulas, só na tela de Renascimento.
// x,y em % do desenho (0,0 = canto superior esquerdo). req = galhos que precisam estar comprados.
// PROVISÓRIO: 36 galhos nesta rodada; a versão completa cresce em "anéis" liberados por renascimentos.
(function (raiz) {
  const G = [
    // tronco
    { id: 'raiz', nome: 'Raiz funda', custo: 1, req: [], x: 50, y: 92, ef: 'Produção +10%.' },
    { id: 'tronco', nome: 'Tronco grosso', custo: 5, req: ['raiz'], x: 50, y: 78, ef: 'Produção +25%.' },
    { id: 'forquilha', nome: 'Forquilha', custo: 25, req: ['tronco'], x: 50, y: 62, ef: 'Produção +50%.' },
    { id: 'copa', nome: 'Copa cheia', custo: 250, req: ['forquilha'], x: 50, y: 40, ef: 'Produção x2.' },
    { id: 'ninho', nome: 'Ninho de sabiá', custo: 2500, req: ['copa'], x: 50, y: 22, ef: 'Cada semente crioula vale +3% (em vez de +2%).' },
    { id: 'flor', nome: 'Ipê florido', custo: 25000, req: ['ninho'], x: 50, y: 7, ef: 'Produção x3. Ao renascer, +10% de sementes.' },
    // mãos (toque) — galho baixo esquerdo
    { id: 'm1', nome: 'Mão de herança', custo: 2, req: ['raiz'], x: 34, y: 86, ef: 'Toque x2, para sempre.' },
    { id: 'm2', nome: 'Amigo dos pintinhos', custo: 6, req: ['m1'], x: 22, y: 82, ef: 'Cada pintinho soma +0,5 ao toque.' },
    { id: 'm3', nome: 'Mutirão longo', custo: 20, req: ['m2'], x: 11, y: 75, ef: 'Mutirão da joaninha dura o dobro.' },
    { id: 'm4', nome: 'Mão de ouro', custo: 80, req: ['m3'], x: 6, y: 63, ef: 'Toque rende +3% da produção por segundo.' },
    { id: 'm5', nome: 'Pamonha gigante', custo: 400, req: ['m4'], x: 9, y: 50, ef: 'O milho dá toque x6 (em vez de x3).' },
    // terra (canteiros) — galho baixo direito
    { id: 't1', nome: 'Cerca nova', custo: 2, req: ['raiz'], x: 66, y: 86, ef: 'Recomeça com +2 canteiros arados.' },
    { id: 't2', nome: 'Adubo de casca', custo: 5, req: ['t1'], x: 78, y: 82, ef: 'Plantas crescem 25% mais rápido.' },
    { id: 't3', nome: 'Cerca comprida', custo: 12, req: ['t2'], x: 89, y: 75, ef: 'Arar canteiro fica 25% mais barato.' },
    { id: 't4', nome: 'Colheita gorda', custo: 35, req: ['t3'], x: 94, y: 63, ef: 'Colheitas rendem +50%.' },
    { id: 't5', nome: 'Terreno vizinho', custo: 120, req: ['t4'], x: 91, y: 50, ef: 'Recomeça com +6 canteiros arados.' },
    { id: 't6', nome: 'Terra de barranco', custo: 600, req: ['t5'], x: 84, y: 38, ef: 'Colheitas rendem o dobro e crescem mais 25% rápido.' },
    // sorte (joaninha) — galho médio esquerdo
    { id: 's1', nome: 'Folha de trevo', custo: 3, req: ['tronco'], x: 36, y: 70, ef: 'Joaninha aparece 20% mais.' },
    { id: 's2', nome: 'Sol de verão', custo: 9, req: ['s1'], x: 26, y: 64, ef: 'Efeitos da joaninha duram 50% mais.' },
    { id: 's3', nome: 'Joaninha mansa', custo: 24, req: ['s2'], x: 20, y: 54, ef: 'Joaninha fica o dobro do tempo na tela.' },
    { id: 's4', nome: 'Jardim de joaninhas', custo: 90, req: ['s3'], x: 22, y: 42, ef: 'Joaninha aparece 30% mais.' },
    { id: 's5', nome: 'Casal de joaninhas', custo: 350, req: ['s4'], x: 28, y: 31, ef: '20% de chance de vir uma segunda joaninha.' },
    // sono (offline) — galho médio direito
    { id: 'o1', nome: 'Rede na varanda', custo: 2, req: ['tronco'], x: 64, y: 70, ef: 'Fora do jogo rende 60% (em vez de 50%).' },
    { id: 'o2', nome: 'Caseiro de confiança', custo: 7, req: ['o1'], x: 74, y: 64, ef: 'Fora do jogo conta até 12 h.' },
    { id: 'o3', nome: 'Cachorro de guarda', custo: 22, req: ['o2'], x: 80, y: 54, ef: 'Fora do jogo rende 75%.' },
    { id: 'o4', nome: 'Sítio que não dorme', custo: 70, req: ['o3'], x: 78, y: 42, ef: 'Fora do jogo conta até 24 h.' },
    { id: 'o5', nome: 'Lua cheia', custo: 300, req: ['o4'], x: 72, y: 31, ef: 'Fora do jogo rende 90%.' },
    // herança (começo rápido) — galho alto esquerdo
    { id: 'h1', nome: 'Galinhas de herança', custo: 4, req: ['forquilha'], x: 40, y: 54, ef: 'Recomeça com 5 galinhas grátis.' },
    { id: 'h2', nome: 'Pechincha', custo: 15, req: ['h1'], x: 36, y: 44, ef: 'Produtores 5% mais baratos.' },
    { id: 'h3', nome: 'Caderno do avô', custo: 45, req: ['h2'], x: 38, y: 33, ef: 'Melhorias 10% mais baratas.' },
    { id: 'h4', nome: 'Horta pronta', custo: 150, req: ['h3'], x: 40, y: 22, ef: 'Recomeça com 10 pintinhos e 5 porcos grátis.' },
    // copa (fitas e escala) — galho alto direito
    { id: 'c1', nome: 'Fita azul', custo: 10, req: ['forquilha'], x: 60, y: 54, ef: 'Cada fita vale +3% (em vez de +2%).' },
    { id: 'c2', nome: 'Sinergia antiga', custo: 40, req: ['c1'], x: 64, y: 44, ef: 'Sinergias valem +8% por unidade (em vez de +5%).' },
    { id: 'c3', nome: 'Marco dourado', custo: 130, req: ['c2'], x: 62, y: 33, ef: 'Melhorias de marco triplicam (em vez de dobrar) a partir do 50º.' },
    { id: 'c4', nome: 'Fama na região', custo: 500, req: ['c3'], x: 60, y: 22, ef: 'Produção +1% por produtor de tipo diferente que tiver 100+.' },
    { id: 'c5', nome: 'Raízes profundas', custo: 1500, req: ['c4', 'h4'], x: 50, y: 30, ef: 'Produção x2 e joaninha aparece 20% mais.' },
  ];
  const API = { GALHOS: G, porId: Object.fromEntries(G.map(g => [g.id, g])) };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.ARVORE = API;
})(typeof window !== 'undefined' ? window : globalThis);
