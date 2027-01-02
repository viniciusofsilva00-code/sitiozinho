// Economia do Sitiozinho (nome provisório). Tudo aqui é PROVISÓRIO até a Etapa 5 (balanceamento).
// Serve ao jogo (navegador) e à simulação (node: sim/simular.mjs).
(function (raiz) {
  const CRESC = 1.15; // cada unidade custa 15% a mais que a anterior

  // Produtores: bichos e construções que aparecem na fazenda e produzem sozinhos.
  // [id, nome, custo base, moedas/s base, frase, zona do mapa]
  const PRODUTORES = [
    ['pintinho', 'Pintinho', 15, 0.1, 'Pia o dia inteiro e cisca o que acha.', 'pasto'],
    ['galinha', 'Galinha', 100, 1, 'Põe ovo, cisca e não reclama.', 'pasto'],
    ['porco', 'Porco', 1100, 8, 'Come de tudo e engorda feliz.', 'pasto'],
    ['vaca', 'Vaca', 12000, 47, 'Leite de manhã cedinho.', 'pasto'],
    ['pomar', 'Pé de fruta', 130000, 260, 'Manga, goiaba e jabuticaba no pé.', 'pomar'],
    ['colmeia', 'Colmeia', 1.4e6, 1400, 'Mel e abelha polinizando tudo.', 'pomar'],
    ['estufa', 'Estufa', 2e7, 7800, 'Tomate até no inverno.', 'sede'],
    ['moinho', 'Moinho', 3.3e8, 44000, 'Fubá fininho pro bolo.', 'sede'],
    ['trator', 'Trator', 5.1e9, 260000, 'Ara em minutos o que levava o dia.', 'sede'],
    ['cooperativa', 'Cooperativa', 7.5e10, 1.6e6, 'Junta a produção da vizinhança.', 'sede'],
  ].map(([id, nome, custo, prod, frase, zona]) => ({ id, nome, custo, prod, frase, zona }));

  // Melhorias por marco de quantidade: dobram a produção do produtor.
  const MARCOS = [1, 5, 25, 50, 100, 150, 200];
  const MULT_CUSTO_MARCO = [10, 50, 500, 5e4, 5e6, 5e8, 5e10];
  const NOMES_MARCO = {
    pintinho: ['Quirera fina', 'Lâmpada quentinha', 'Cercadinho', 'Mãe galinha', 'Pintinho amarelinho', 'Ninhada grande', 'Chocadeira de ouro'],
    galinha: ['Milho quebrado', 'Poleiro novo', 'Galo cantador', 'Ninho de palha', 'Galinha caipira premiada', 'Galinheiro de tijolo', 'Galinheiro de luxo'],
    porco: ['Lavagem caprichada', 'Chiqueiro limpo', 'Lama fresquinha', 'Porco caipira', 'Leitão premiado', 'Pocilga modelo', 'Rei do chiqueiro'],
    vaca: ['Capim-elefante', 'Sino no pescoço', 'Ordenha à mão', 'Pasto rotacionado', 'Vaca mimosa', 'Música no curral', 'Curral modelo'],
    pomar: ['Poda de inverno', 'Enxertia', 'Escada de madeira', 'Adubo de casca', 'Jabuticabeira centenária', 'Pomar consorciado', 'Fruta o ano inteiro'],
    colmeia: ['Fumigador', 'Caixa nova', 'Rainha forte', 'Florada de laranjeira', 'Mel de aroeira', 'Apiário', 'Colmeia de ouro'],
    estufa: ['Lona nova', 'Janela de ventilação', 'Hidroponia', 'Mudas selecionadas', 'Sombrite', 'Estufa dupla', 'Estufa inteligente'],
    moinho: ['Pedra nova', 'Pá de madeira', 'Vento encanado', 'Peneira fina', 'Fubá mimoso', 'Moinho d’água', 'Moinho de ouro'],
    trator: ['Pneu novo', 'Arado de disco', 'Cabine com rádio', 'Plantadeira', 'Trator azul', 'Colheitadeira', 'Piloto automático'],
    cooperativa: ['Assembleia', 'Caminhão próprio', 'Selo de origem', 'Armazém', 'Exportação', 'Marca própria', 'Cooperativa estadual'],
  };

  // Sinergias: um produtor impulsiona outro (+5% por unidade do que impulsiona).
  const SINERGIAS = [
    ['soro', 'Soro do leite', 'vaca', 'porco', 15, 3e5, 'O soro engorda os porcos: +5% de porco por vaca.'],
    ['esterco', 'Esterco de galinha', 'galinha', 'pomar', 15, 2e6, 'O esterco aduba o pomar: +5% de pé de fruta por galinha.'],
    ['polinizacao', 'Abelhas no pomar', 'colmeia', 'pomar', 15, 3e7, 'As abelhas polinizam: +5% de pé de fruta por colmeia.'],
    ['farelo', 'Farelo do moinho', 'moinho', 'galinha', 15, 4e9, 'O farelo vira ração: +5% de galinha por moinho.'],
  ].map(([id, nome, de, para, req, custo, desc]) => ({ id, nome, de, para, req, custo, desc }));

  // Melhorias do toque (clique em bichos e canteiros)
  const TOQUE = [
    ['luva', 'Luva de couro', 'toque x2', 100, 'toqueX', 2, { pintinho: 1 }],
    ['chapeu', 'Chapéu de palha', 'toque x2', 500, 'toqueX', 2, { pintinho: 1 }],
    ['calo', 'Mão calejada', 'toque rende +1% da produção por segundo', 1500, 'toquePct', 0.01, { pintinho: 10 }],
    ['botina', 'Botina', 'toque rende +2% da produção por segundo', 5e4, 'toquePct', 0.02, { pintinho: 25 }],
    ['cesto', 'Cesto de vime', 'toque rende +2% da produção por segundo', 2e6, 'toquePct', 0.02, { pintinho: 50 }],
    ['mutirao', 'Mutirão', 'toque rende +2% da produção por segundo', 1e8, 'toquePct', 0.02, { pintinho: 100 }],
    ['enxada', 'Enxada afiada', 'toque x2', 5e3, 'toqueX', 2, { toques: 300 }],
    ['regador', 'Regador de lata', 'toque rende +3% da produção por segundo', 5e9, 'toquePct', 0.03, { toques: 800 }],
    ['carrinho', 'Carrinho de mão', 'toque rende +3% da produção por segundo', 1e13, 'toquePct', 0.03, { toques: 2500 }],
    ['sanfona', 'Sanfona do forró', 'toque rende +4% da produção por segundo', 1e16, 'toquePct', 0.04, { toques: 4000 }],
    ['chapeu2', 'Chapéu de couro', 'toque rende +4% da produção por segundo', 1e20, 'toquePct', 0.04, { toques: 10000 }],
    ['berrante', 'Berrante', 'toque rende +5% da produção por segundo', 1e24, 'toquePct', 0.05, { toques: 20000 }],
    ['maos', 'Mãos de fada', 'toque rende +6% da produção por segundo', 1e29, 'toquePct', 0.06, { toques: 40000 }],
    ['lenda', 'Lenda da roça', 'toque rende +10% da produção por segundo', 1e35, 'toquePct', 0.10, { toques: 80000 }],
  ].map(([id, nome, efeito, custo, tipo, valor, req]) => ({ id, nome, efeito, custo, tipo, valor, req }));

  // Canteiros (camada Mini Fazenda): arar mais canteiros custa cada vez mais.
  const CANTEIRO = { inicial: 1, max: 100000, custo: 40, cresc: 1.32, cresc2: 1.16 }; // depois de 64 canteiros a roça segue crescendo, com preço subindo mais devagar
  // Sementes com tempo real. Recompensa por canteiro = max(mínimo, produção/s × recompSeg).
  // Com muitos canteiros, colher tudo rende algumas vezes a produção: jogar ativo rende mais que esperar.
  const SEMENTES = [
    { id: 'rabanete', nome: 'Rabanete', tempo: 30, custoSeg: 0.5, minimo: 5, recompSeg: 2, minRecomp: 15, nivel: 1, desc: 'Rápido. Bom pra quem está por perto.' },
    { id: 'milho', nome: 'Milho', tempo: 180, custoSeg: 2, minimo: 20, recompSeg: 15, minRecomp: 90, nivel: 2, efeito: 'pamonha', desc: 'Na colheita: toque x3 por 60 s (pamonha!).' },
    { id: 'abobora', nome: 'Abóbora', tempo: 900, custoSeg: 6, minimo: 150, recompSeg: 60, minRecomp: 700, nivel: 4, desc: 'Vale a espera de um cafezinho.' },
    { id: 'girassol', nome: 'Girassol', tempo: 3600, custoSeg: 12, minimo: 1500, recompSeg: 180, minRecomp: 5000, nivel: 6, efeito: 'sol', desc: 'Na colheita: produção x2 por 10 min.' },
    { id: 'jabuticaba', nome: 'Muda de jabuticaba', tempo: 4 * 3600, custoSeg: 30, minimo: 1.5e4, recompSeg: 600, minRecomp: 6e4, nivel: 8, desc: 'Plante antes de dormir.' },
    // mutantes: só aparecem cruzando (plante entre duas plantas diferentes); depois de descobertas, viram semente
    { id: 'milhanete', nome: 'Milhanete', pais: ['rabanete', 'milho'], tempo: 60, custoSeg: 1, minimo: 12, recompSeg: 12, minRecomp: 80, desc: 'Rabanete com espiga. Rápido e forte.' },
    { id: 'rabuticaba', nome: 'Rabuticaba', pais: ['rabanete', 'jabuticaba'], tempo: 600, custoSeg: 12, minimo: 600, recompSeg: 180, minRecomp: 3000, desc: 'Rabanete que dá em cacho.' },
    { id: 'abomilho', nome: 'Abomilho', pais: ['milho', 'abobora'], tempo: 420, custoSeg: 8, minimo: 180, recompSeg: 110, minRecomp: 900, desc: 'Abóbora coroada de espigas.' },
    { id: 'abosol', nome: 'Abóbora-sol', pais: ['abobora', 'girassol'], tempo: 1500, custoSeg: 30, minimo: 1400, recompSeg: 420, minRecomp: 7000, desc: 'Girassol com miolo de abóbora.' },
    { id: 'jabusol', nome: 'Jabusol', pais: ['girassol', 'jabuticaba'], tempo: 7200, custoSeg: 150, minimo: 1.8e4, recompSeg: 2000, minRecomp: 9e4, desc: 'Jabuticaba com pétalas de sol.' },
    { id: 'milhocristal', nome: 'Milho de cristal', pais: ['milhanete', 'abomilho'], tempo: 300, custoSeg: 20, minimo: 1000, recompSeg: 240, minRecomp: 5000, efeito: 'pamonha', desc: 'Raro. Espigas de cristal: toque x3 por 60 s.' },
    { id: 'frutaestrela', nome: 'Fruta-estrela', pais: ['abosol', 'jabusol'], tempo: 3600, custoSeg: 300, minimo: 4e4, recompSeg: 4000, minRecomp: 2e5, efeito: 'sol', desc: 'Raríssima. Produção x2 por 10 min.' },
    { id: 'arcoiris', nome: 'Planta arco-íris', pais: ['milhocristal', 'frutaestrela'], tempo: 1800, custoSeg: 900, minimo: 2e5, recompSeg: 12000, minRecomp: 1e6, desc: 'Lendária. Só os melhores sítios têm.' },
  ];
  SEMENTES.forEach(s => { if (s.pais) { s.mutante = true; s.nivel = 1; } });
  const REGA_SEG = 1; // cada toque num canteiro crescendo adianta 1 s

  // Joaninha da sorte (análogo do cookie dourado)
  const JOANINHA = { minSeg: 60, maxSeg: 180, fica: 12 };
  const EFEITOS_JOANINHA = [
    { id: 'farta', nome: 'Safra farta!', peso: 45 },
    { id: 'sol', nome: 'Sol forte!', peso: 40, mult: 7, dur: 60 },
    { id: 'mutirao', nome: 'Mutirão!', peso: 12, toque: 30, dur: 10 },
    { id: 'chuva', nome: 'Chuva de moedas!', peso: 3, dur: 8 },
    { id: 'adubo', nome: 'Adubo mágico!', peso: 10 },
  ];

  // Renascimento: vender a safra e recomeçar com Sementes Sementes de ouro.
  const PRESTIGIO_DIV = 1e7;   // base da conta das sementes de ouro
  const PRESTIGIO_ESC = 5;     // a cada 5 ordens de grandeza acima de 1e7, um degrau: a primeira semente de ouro sai com 1 trilhão
  const PRESTIGIO_EXP = 2.6;   // sementes de ouro = (degraus) ^ 2,6: 1 trilhão dá 1, decilhão dá 72
  const BONUS_SEMENTE = 0.01;  // +1% de produção por semente semente de ouro
  const BONUS_FITA = 0.02;     // +2% por fita (conquista)

  const OFFLINE = { fracao: 0.5, maxHoras: 8 };

  function custoUnit(p, possui) { return Math.ceil(p.custo * Math.pow(CRESC, possui)); }
  function custoLote(p, possui, n) { let t = 0; for (let i = 0; i < n; i++) t += custoUnit(p, possui + i); return t; }
  function custoCanteiro(qtd) { const a = Math.min(qtd, 64) - CANTEIRO.inicial, b = Math.max(0, qtd - 64); return Math.ceil(CANTEIRO.custo * Math.pow(CANTEIRO.cresc, Math.max(0, a)) * Math.pow(CANTEIRO.cresc2, b)); }
  // antes era raiz cúbica: com decilhões dava centenas de milhões de sementes de ouro e comprava a árvore toda
  function nivelPrestigio(total) { const x = Math.log10(Math.max(1, total) / PRESTIGIO_DIV) / PRESTIGIO_ESC; return x > 0 ? Math.floor(Math.pow(x, PRESTIGIO_EXP) + 1e-9) : 0; }
  function totalDoNivel(n) { return PRESTIGIO_DIV * Math.pow(10, PRESTIGIO_ESC * Math.pow(Math.max(0, n), 1 / PRESTIGIO_EXP)); }

  const API = { CRESC, PRODUTORES, MARCOS, MULT_CUSTO_MARCO, NOMES_MARCO, SINERGIAS, TOQUE, CANTEIRO, SEMENTES, REGA_SEG, JOANINHA, EFEITOS_JOANINHA, PRESTIGIO_DIV, BONUS_SEMENTE, BONUS_FITA, OFFLINE, custoUnit, custoLote, custoCanteiro, nivelPrestigio, totalDoNivel };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.ECON = API;
})(typeof window !== 'undefined' ? window : globalThis);
