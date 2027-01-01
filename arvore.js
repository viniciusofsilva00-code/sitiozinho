// Almanaque do Sítio: saberes permanentes comprados com sementes crioulas, só na virada de safra.
// ramo = seção do Almanaque; req = saberes que precisam estar comprados. (x,y antigos ficam por compatibilidade.)
(function (raiz) {
  const G = [
    // tronco
    { id: 'raiz', nome: 'Raiz funda', custo: 1, req: [], x: 50, y: 92, ef: 'Produção +10%.' },
    { id: 'tronco', nome: 'Tronco grosso', custo: 5, req: ['raiz'], x: 50, y: 78, ef: 'Produção +25%.' },
    { id: 'forquilha', nome: 'Forquilha', custo: 25, req: ['tronco'], x: 50, y: 62, ef: 'Produção +50%.' },
    { id: 'copa', nome: 'Copa cheia', custo: 250, req: ['forquilha'], x: 50, y: 40, ef: 'Produção x2.' },
    { id: 'ninho', nome: 'Ninho de sabiá', custo: 2500, req: ['copa'], x: 50, y: 22, ef: 'Cada semente crioula vale +3% (em vez de +2%).' },
    { id: 'flor', nome: 'Ipê florido', custo: 25000, req: ['ninho'], x: 50, y: 7, ef: 'Produção x3. Na virada de safra, +10% de sementes.' },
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
    // saberes novos (rodadas 85+)
    { id: 'm6', nome: 'Calo de enxada', custo: 1200, req: ['m5'], ef: 'Toque x3.' },
    { id: 'm7', nome: 'Toque de sorte', custo: 5000, req: ['m6'], ef: 'Cada toque tem 2% de chance de valer 50x.' },
    { id: 't7', nome: 'Regador grande', custo: 2000, req: ['t6'], ef: 'Regar adianta o dobro.' },
    { id: 't8', nome: 'Sementes escolhidas', custo: 8000, req: ['t7'], ef: '15% de chance de colheita em dobro.' },
    { id: 's6', nome: 'Joaninha da fortuna', custo: 1400, req: ['s5'], ef: 'Joaninha dourada aparece 3x mais.' },
    { id: 'o6', nome: 'Diário do caseiro', custo: 1200, req: ['o5'], ef: 'Fora do jogo rende 100%.' },
    { id: 'h5', nome: 'Pomar de herança', custo: 600, req: ['h4'], ef: 'Recomeça com 3 pés de fruta grátis.' },
    { id: 'c6', nome: 'Encomenda graúda', custo: 3000, req: ['c5'], ef: 'Prêmio das encomendas x3.' },
    { id: 'f1', nome: 'Freguês fiel', custo: 3, req: ['raiz'], ef: 'A feira rende +50%.' },
    { id: 'f2', nome: 'Estrada cascalhada', custo: 12, req: ['f1'], ef: 'Viagens do caminhão 25% mais rápidas.' },
    { id: 'f3', nome: 'Tempero da vó', custo: 40, req: ['f2'], ef: 'Receitas pedem 25% menos colheitas.' },
    { id: 'f4', nome: 'Panela grande', custo: 150, req: ['f3'], ef: 'Efeitos das receitas duram o dobro.' },
    { id: 'f5', nome: 'Cesta farta', custo: 700, req: ['f4'], ef: 'Cesta extra da feira 2x mais comum.' },
    { id: 'f6', nome: 'Caminhão baú', custo: 4000, req: ['f5'], ef: 'A feira rende o triplo.' },
    { id: 'k1', nome: 'Nuvem carregada', custo: 4, req: ['tronco'], ef: 'Chuva de frutas vem 40% mais vezes.' },
    { id: 'k2', nome: 'Fruta madura', custo: 15, req: ['k1'], ef: 'Frutas da chuva valem o dobro.' },
    { id: 'k3', nome: 'Noite clara', custo: 50, req: ['k2'], ef: 'Vaga-lumes valem o triplo.' },
    { id: 'k4', nome: 'Temporal', custo: 200, req: ['k3'], ef: 'Chuva de frutas dura 25 segundos.' },
    { id: 'k5', nome: 'Arco-íris', custo: 900, req: ['k4'], ef: 'Fruta dourada 3x mais comum.' },
    { id: 'k6', nome: 'Estação das águas', custo: 5000, req: ['k5'], ef: 'Produção x2.' },
  ];
  const ramo = id => /^(raiz|tronco|forquilha|copa|ninho|flor)$/.test(id) ? 'base' : /^c\d/.test(id) ? 'fama' : id[0];
  G.forEach(g => { g.ramo = ramo(g.id); });
  const RAMOS = [
    { id: 'base', nome: 'Terra boa', desc: 'Produção de tudo.', ic: 'i_arvore' },
    { id: 'm', nome: 'Mãos', desc: 'Toques valem mais.', ic: 'i_luva' },
    { id: 't', nome: 'Roça', desc: 'Canteiros e colheitas.', ic: 'milho' },
    { id: 's', nome: 'Sorte', desc: 'Joaninhas.', ic: 'joaninha' },
    { id: 'o', nome: 'Descanso', desc: 'Ganho fora do jogo.', ic: 'casa' },
    { id: 'h', nome: 'Começo rápido', desc: 'Recomeçar mais forte e preços.', ic: 'galinha' },
    { id: 'f', nome: 'Feira e cozinha', desc: 'Caminhão e receitas.', ic: 'caminhao' },
    { id: 'k', nome: 'Clima', desc: 'Chuva de frutas e noite.', ic: 'girassol' },
    { id: 'fama', nome: 'Fama', desc: 'Fitas, marcos e encomendas.', ic: 'i_fita' },
  ];
  const API = { GALHOS: G, RAMOS, porId: Object.fromEntries(G.map(g => [g.id, g])) };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.ARVORE = API;
})(typeof window !== 'undefined' ? window : globalThis);
