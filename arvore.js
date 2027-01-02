// Almanaque do Sítio: saberes permanentes comprados com sementes de ouro, só na virada de safra.
// ramo = seção do Almanaque; req = saberes que precisam estar comprados. (x,y antigos ficam por compatibilidade.)
(function (raiz) {
  const G = [
    // tronco
    { id: 'raiz', nome: 'Raiz funda', custo: 1, req: [], x: 50, y: 92, ef: 'Produção +10%.' },
    { id: 'tronco', nome: 'Tronco grosso', custo: 5, req: ['raiz'], x: 50, y: 78, ef: 'Produção +25%.' },
    { id: 'forquilha', nome: 'Forquilha', custo: 25, req: ['tronco'], x: 50, y: 62, ef: 'Produção +50%.' },
    { id: 'copa', nome: 'Copa cheia', custo: 250, req: ['forquilha'], x: 50, y: 40, ef: 'Produção x2.' },
    { id: 'ninho', nome: 'Ninho de sabiá', custo: 2500, req: ['copa'], x: 50, y: 22, ef: 'Cada semente de ouro vale +1,5% (em vez de +1%).' },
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
    { id: 'f1', nome: 'Freguês fiel', custo: 3, req: ['raiz'], ef: 'Vender do paiol rende +50%.', fx: [{ k: 'venda', m: 1.5 }] },
    { id: 'f2', nome: 'Paiol de alvenaria', custo: 12, req: ['f1'], ef: 'Cabe 50% mais no paiol.', fx: [{ k: 'paiol', m: 1.5 }] },
    { id: 'f3', nome: 'Tempero da vó', custo: 40, req: ['f2'], ef: 'Receitas pedem 25% menos colheitas.' },
    { id: 'f4', nome: 'Panela grande', custo: 150, req: ['f3'], ef: 'Efeitos das receitas duram o dobro.' },
    { id: 'f5', nome: 'Sementeira caprichada', custo: 700, req: ['f4'], ef: 'Cada colheita vira 3 sementes em vez de 2.' },
    { id: 'f6', nome: 'Comprador da capital', custo: 4000, req: ['f5'], ef: 'Vender do paiol rende o triplo.', fx: [{ k: 'venda', m: 3 }] },
    { id: 'k1', nome: 'Nuvem carregada', custo: 4, req: ['tronco'], ef: 'Chuva de frutas vem 40% mais vezes.' },
    { id: 'k2', nome: 'Fruta madura', custo: 15, req: ['k1'], ef: 'Frutas da chuva valem o dobro.' },
    { id: 'k3', nome: 'Noite clara', custo: 50, req: ['k2'], ef: 'Vaga-lumes valem o triplo.' },
    { id: 'k4', nome: 'Temporal', custo: 200, req: ['k3'], ef: 'Chuva de frutas dura 25 segundos.' },
    { id: 'k5', nome: 'Arco-íris', custo: 900, req: ['k4'], ef: 'Fruta dourada 3x mais comum.' },
    { id: 'k6', nome: 'Estação das águas', custo: 5000, req: ['k5'], ef: 'Produção x2.' },
  ];
  const A0 = id => G.some(g => g.id === id);
  // ---------- árvore gigante: cadeias por bicho, por planta, mestres de obras e cooperativas que ligam ramos ----------
  // fx: efeitos genéricos lidos pelo jogo (k = chave, m = multiplicador)
  const ROMANO = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const BICHOS = [['pintinho', 'Pintinhos', 'raiz', 1], ['galinha', 'Galinhas', 'raiz', 2], ['porco', 'Porcos', 'tronco', 6], ['vaca', 'Vacas', 'tronco', 15],
    ['pomar', 'Pés de fruta', 'forquilha', 40], ['colmeia', 'Colmeias', 'forquilha', 100], ['estufa', 'Estufas', 'copa', 300], ['moinho', 'Moinhos', 'copa', 800],
    ['trator', 'Tratores', 'ninho', 2500], ['cooperativa', 'Cooperativas', 'ninho', 7000]];
  const MULT_CADEIA = [1.5, 2, 2, 3, 3, 5];
  BICHOS.forEach(([id, nome, base, c0], bi) => MULT_CADEIA.forEach((m, t) => {
    const req = [t ? `b_${id}${t}` : base];
    if (t === 3 && bi > 0) req.push(`b_${BICHOS[bi - 1][0]}2`); // cruza com o bicho anterior
    G.push({ id: `b_${id}${t + 1}`, nome: `${nome} ${ROMANO[t]}`, custo: Math.round(c0 * Math.pow(6, t)), req, ef: `${nome} produzem x${String(m).replace('.', ',')}.`, fx: [{ k: 'p:' + id, m }], ramo: 'criacao' });
  }));
  const PLANTAS = [['rabanete', 'Rabanete', 'raiz', 2], ['milho', 'Milho', 't1', 5], ['abobora', 'Abóbora', 't2', 20], ['girassol', 'Girassol', 't3', 80], ['jabuticaba', 'Jabuticaba', 't4', 300]];
  PLANTAS.forEach(([id, nome, base, c0], pi) => [2, 2, 3, 5].forEach((m, t) => {
    const req = [t ? `pl_${id}${t}` : (A0(base) ? base : 'raiz')];
    if (t === 2 && pi > 0) req.push(`pl_${PLANTAS[pi - 1][0]}2`);
    G.push({ id: `pl_${id}${t + 1}`, nome: `${nome} graúdo ${ROMANO[t]}`, custo: Math.round(c0 * Math.pow(7, t)), req, ef: `Colheita de ${nome.toLowerCase()} rende x${m}.`, fx: [{ k: 'planta:' + id, m }], ramo: 'lavoura' });
  }));
  const OBRAS = [['galinheiro', 'galinheiro', 'b_galinha1', 4], ['chiqueiro', 'chiqueiro', 'b_porco1', 12], ['curral', 'curral', 'b_vaca1', 30], ['pomar', 'pomar', 'b_pomar1', 80],
    ['apiario', 'apiário', 'b_colmeia1', 200], ['estufas', 'estufas', 'b_estufa1', 600], ['moinhos', 'moinhos', 'b_moinho1', 1500], ['celeiro', 'celeiro', 'b_trator1', 5000]];
  OBRAS.forEach(([z, nome, base, c0]) => [0.8, 0.7, 0.5].forEach((m, t) => {
    G.push({ id: `ob_${z}${t + 1}`, nome: `Mestre de obras: ${nome} ${ROMANO[t]}`, custo: Math.round(c0 * Math.pow(10, t)), req: [t ? `ob_${z}${t}` : base], ef: `Evoluir o ${nome} custa ${Math.round((1 - m) * 100)}% menos.`, fx: [{ k: 'evol:' + z, m }], ramo: 'obras' });
  }));
  // cooperativas: cada uma junta dois ramos e multiplica tudo
  const COOP = [['b_galinha2', 'pl_rabanete2'], ['b_porco2', 'pl_milho2'], ['b_vaca3', 'ob_galinheiro2'], ['b_pomar3', 'pl_abobora3'], ['b_colmeia3', 'ob_curral2'],
    ['b_estufa4', 'pl_girassol3'], ['b_moinho4', 'ob_estufas2'], ['b_trator4', 'pl_jabuticaba3'], ['b_cooperativa5', 'ob_moinhos3'], ['b_cooperativa6', 'ob_celeiro3']];
  COOP.forEach((req, i) => G.push({ id: `coop${i + 1}`, nome: `Cooperativa regional ${ROMANO[i] || i + 1}`, custo: Math.round(50 * Math.pow(8, i)), req: i ? [...req, `coop${i}`] : req, ef: `Produção de tudo x${i < 5 ? 2 : 3}.`, fx: [{ k: 'prod', m: i < 5 ? 2 : 3 }], ramo: 'coop' }));
  // toque, colheita, sementes e descontos
  [['to', 'Calo na mão', 'toque', 'Toque', [2, 2, 3, 3, 5, 10], 'm1', 5], ['co', 'Cesto largo', 'colheita', 'Colheitas', [1.5, 2, 2, 3, 5, 10], 't1', 5],
   ['se', 'Sementeira', 'sem', 'Sementes de ouro na virada', [1.1, 1.15, 1.2, 1.25, 1.5], 'ninho', 3000], ['de', 'Barganha', 'bicho', 'Bichos e construções', [0.95, 0.9, 0.9, 0.85, 0.8], 'f1', 10]]
    .forEach(([pre, nome, k, txt, ms, base, c0]) => ms.forEach((m, t) => {
      G.push({ id: `${pre}${t + 1}`, nome: `${nome} ${ROMANO[t]}`, custo: Math.round(c0 * Math.pow(9, t)), req: [t ? `${pre}${t}` : base], ef: m < 1 ? `${txt} custam ${Math.round((1 - m) * 100)}% menos.` : `${txt} rendem x${String(m).replace('.', ',')}.`, fx: [{ k, m }], ramo: k === 'toque' ? 'm' : k === 'colheita' ? 't' : k === 'sem' ? 'base' : 'f' });
    }));
  // saberes especiais: liberam funcionários e mecânicas únicas (não são só multiplicadores)
  [['esp_vendedor', 'Vendedor da feira', 15, ['raiz'], 'Libera o Vendedor: vende sozinho o excedente do paiol.'],
   ['esp_melhorista', 'Melhorista', 60, ['esp_vendedor'], 'Libera o Melhorista: colhe os cruzamentos prontos e já recomeça o mesmo par.'],
   ['esp_capataz', 'Capataz', 250, ['esp_melhorista'], 'Libera o Capataz: construções com funcionário produzem 20% mais rápido e a roça trabalha 25% mais rápido.'],
   ['esp_comprador', 'Comprador de bichos', 1200, ['esp_capataz'], 'Libera o Comprador: compra sozinho o bicho de melhor retorno quando custa menos de 5% do saldo.'],
   ['esp_administrador', 'Administrador', 6000, ['esp_comprador'], 'Libera o Administrador: compra sozinho as melhorias da Loja quando custam menos de 10% do saldo.'],
   ['esp_mestre', 'Mestre de obras', 30000, ['esp_administrador'], 'Libera o Mestre de obras: evolui sozinho as construções quando custa menos de 10% do saldo.'],
   ['esp_gerente', 'Gerente geral', 150000, ['esp_mestre'], 'Libera o Gerente geral: os automáticos gastam até metade do saldo e trabalham 2× mais rápido.']]
    .forEach(([id, nome, custo, req, ef]) => G.push({ id, nome, custo, req, ef, ramo: 'esp' }));
  // centro (plantio e produção): muitas melhorias baratas e crescentes, para as primeiras viradas escalarem a produção
  for (let t = 0; t < 12; t++) G.push({ id: `ta${t + 1}`, nome: `Terra adubada ${ROMANO[t] || t + 1}`, custo: Math.round(2 * Math.pow(3, t)), req: [t ? `ta${t}` : 'raiz'], ef: 'Produção x1,25.', fx: [{ k: 'prod', m: 1.25 }], ramo: 'base' });
  for (let t = 0; t < 10; t++) G.push({ id: `cf${t + 1}`, nome: `Colheita farta ${ROMANO[t] || t + 1}`, custo: Math.round(3 * Math.pow(3, t)), req: [t ? `cf${t}` : 't1'], ef: 'Colheitas rendem x1,3.', fx: [{ k: 'colheita', m: 1.3 }], ramo: 't' });
  for (let t = 0; t < 8; t++) G.push({ id: `pj${t + 1}`, nome: `Preço justo ${ROMANO[t] || t + 1}`, custo: Math.round(4 * Math.pow(3, t)), req: [t ? `pj${t}` : 'tronco'], ef: 'Tudo o que vai para a venda vale x1,2.', fx: [{ k: 'venda', m: 1.2 }], ramo: 'base' });
  // mecânicas novas: só se liberam com saberes (na virada de safra); cada run escolhe o que abrir primeiro
  [['lib_cruza', 'Cruzamento de plantas', 3, 'lavoura', 'Libera a Estufa de cruzamento e as mutações entre canteiros vizinhos.'],
   ['lib_enxertia', 'Enxertia', 3, 'pomar', 'Libera as frutas mutantes na Estufa de cruzamento.'],
   ['lib_cozinha', 'Cozinha da vó', 2, 'f', 'Libera a Cozinha: colheitas viram receitas com efeitos fortes.'],
   ['lib_chuva', 'Chuva de frutas', 2, 'k', 'Libera a chuva de frutas: de tempos em tempos, frutas caem do céu para você pegar.'],
   ['lib_encomendas', 'Encomendas da cidade', 2, 'criacao', 'Libera as encomendas: metas com prazo e prêmio.']]
    .forEach(([id, nome, custo, ramo, ef]) => G.push({ id, nome, custo, req: ['raiz'], ef, ramo, lib: true }));
  // pomar: frutas valendo mais, espécies mais cedo, enxertos fortes
  [1.5, 1.5, 1.6, 1.8, 2].forEach((m, t) => G.push({ id: `fru${t + 1}`, nome: `Fruticultura ${ROMANO[t]}`, custo: Math.round(8 * Math.pow(7, t)), req: [t ? `fru${t}` : 'raiz'], ef: `Frutas valem x${String(m).replace('.', ',')}.`, fx: [{ k: 'fruta', m }], ramo: 'pomar' }));
  G.push({ id: 'po_cedo', nome: 'Pomar precoce', custo: 40, req: ['fru1'], ef: 'Cada espécie de fruta se libera 3 níveis de pomar antes.', ramo: 'pomar' });
  G.push({ id: 'po_enxerto', nome: 'Enxerto forte', custo: 60, req: ['lib_enxertia'], ef: 'Frutas mutantes pegam 50% mais na estufa.', fx: [{ k: 'cruzafruta', m: 1.5 }], ramo: 'pomar' });
  G.push({ id: 'po_cesto', nome: 'Cesto de feira', custo: 150, req: ['fru2'], ef: 'O que não cabe no paiol vai para a feira por 80% do preço, em vez de 50%.', ramo: 'pomar' });
  // pesca: lago, varas, iscas, peixes graúdos e o Pescador
  G.push({ id: 'lib_pesca', nome: 'Lago de pesca', custo: 4, req: ['raiz'], ef: 'Libera o Lago de pesca (na Loja, aba Enfeites): toque nele e fisgue na hora certa.', ramo: 'pesca', lib: true });
  [0.25, 0.25, 0.3].forEach((d, t) => G.push({ id: `pe_vara${t + 1}`, nome: `Vara boa ${ROMANO[t]}`, custo: Math.round(6 * Math.pow(8, t)), req: [t ? `pe_vara${t}` : 'lib_pesca'], ef: `Mais ${String(d).replace('.', ',')} s para fisgar quando o peixe morde.`, ramo: 'pesca' }));
  [1.5, 1.6, 1.8, 2].forEach((m, t) => G.push({ id: `pe_grau${t + 1}`, nome: `Peixe graúdo ${ROMANO[t]}`, custo: Math.round(10 * Math.pow(8, t)), req: [t ? `pe_grau${t}` : 'lib_pesca'], ef: `Peixes valem x${String(m).replace('.', ',')}.`, fx: [{ k: 'peixe', m }], ramo: 'pesca' }));
  G.push({ id: 'pe_sorte', nome: 'Sorte de pescador', custo: 80, req: ['pe_vara1'], ef: 'Peixes raros aparecem mais.', ramo: 'pesca' });
  G.push({ id: 'pe_isca', nome: 'Isca farta', custo: 120, req: ['pe_grau1'], ef: 'A isca tem 30% de chance de não ser gasta.', ramo: 'pesca' });
  G.push({ id: 'pe_ligeiro', nome: 'Pescador ligeiro', custo: 300, req: ['pe_sorte'], ef: 'O Pescador pesca 2× mais rápido.', ramo: 'pesca' });
  G.push({ id: 'pe_rede', nome: 'Rede de arrasto', custo: 2000, req: ['pe_ligeiro', 'pe_grau2'], ef: 'Cada peixe fisgado tem 25% de chance de vir em dobro.', ramo: 'pesca' });
  const ramo = id => /^(raiz|tronco|forquilha|copa|ninho|flor)$/.test(id) ? 'base' : /^c\d/.test(id) ? 'fama' : id[0];
  G.forEach(g => { g.ramo = g.ramo || ramo(g.id); });
  const RAMOS = [
    { id: 'base', nome: 'Terra boa', desc: 'Produção de tudo.', ic: 'i_arvore' },
    { id: 'm', nome: 'Mãos', desc: 'Toques valem mais.', ic: 'i_luva' },
    { id: 't', nome: 'Roça', desc: 'Canteiros e colheitas.', ic: 'milho' },
    { id: 's', nome: 'Sorte', desc: 'Joaninhas.', ic: 'joaninha' },
    { id: 'o', nome: 'Descanso', desc: 'Ganho fora do jogo.', ic: 'casa' },
    { id: 'h', nome: 'Começo rápido', desc: 'Recomeçar mais forte e preços.', ic: 'galinha' },
    { id: 'f', nome: 'Paiol e cozinha', desc: 'Venda, sementes e receitas.', ic: 'i_paiol' },
    { id: 'k', nome: 'Clima', desc: 'Chuva de frutas e noite.', ic: 'girassol' },
    { id: 'fama', nome: 'Fama', desc: 'Fitas, marcos e encomendas.', ic: 'i_fita' },
    { id: 'criacao', nome: 'Criação', desc: 'Cada bicho produz mais.', ic: 'vaca' },
    { id: 'lavoura', nome: 'Lavoura', desc: 'Cada planta colhe mais.', ic: 'abobora' },
    { id: 'obras', nome: 'Obras', desc: 'Evoluir fica mais barato.', ic: 'i_evoluir' },
    { id: 'coop', nome: 'Cooperativas', desc: 'Juntam dois ramos e multiplicam tudo.', ic: 'cooperativa' },
    { id: 'esp', nome: 'Especiais', desc: 'Funcionários especiais e automações.', ic: 'i_func' },
    { id: 'pomar', nome: 'Pomar', desc: 'Frutas, espécies e enxertos.', ic: 'fr_laranja' },
    { id: 'pesca', nome: 'Pesca', desc: 'Lago, varas, iscas e peixes.', ic: 'i_pesca' },
  ];
  // caminhos: o centro é plantio e produção; 8 ramificações saem dele (cima, diagonais, lados e baixo)
  const CAMINHOS = [
    { id: 'centro', nome: 'Plantio e produção', curto: 'Centro', desc: 'O começo de tudo: produção geral e a roça.', ramos: ['base', 't'], ic: 'i_arvore' },
    { id: 'n', seta: '↑', nome: 'Gente e automação', curto: 'Automação', desc: 'Funcionários especiais, começo rápido e descanso.', ramos: ['esp', 'h', 'o'], ic: 'i_func' },
    { id: 'ne', seta: '↗', nome: 'Mãos e sorte', curto: 'Mãos', desc: 'O toque vale mais; joaninhas e sorte.', ramos: ['m', 's'], ic: 'i_luva' },
    { id: 'e', seta: '→', nome: 'Criação', curto: 'Criação', desc: 'Bichos, cercados e encomendas da cidade.', ramos: ['criacao'], ic: 'vaca' },
    { id: 'se', seta: '↘', nome: 'Obras e fama', curto: 'Obras', desc: 'Construções, cooperativas e fitas.', ramos: ['obras', 'coop', 'fama'], ic: 'i_evoluir' },
    { id: 's', seta: '↓', nome: 'Pomar e clima', curto: 'Pomar', desc: 'Frutas, frutas mutantes e chuva de frutas.', ramos: ['pomar', 'k'], ic: 'fr_laranja' },
    { id: 'sw', seta: '↙', nome: 'Pesca', curto: 'Pesca', desc: 'Lago, peixes, iscas e o Pescador.', ramos: ['pesca'], ic: 'i_pesca' },
    { id: 'w', seta: '←', nome: 'Lavoura e mutações', curto: 'Lavoura', desc: 'Plantas mais fortes e cruzamento de plantas.', ramos: ['lavoura'], ic: 'abobora' },
    { id: 'nw', seta: '↖', nome: 'Paiol e cozinha', curto: 'Cozinha', desc: 'Paiol maior, vendas e a Cozinha da vó.', ramos: ['f'], ic: 'i_paiol' },
  ];
  // equilíbrio (jan/2027): a primeira virada quebrava o jogo. Sementes de ouro ficaram raras (1 trilhão compra 1 saber) e cada multiplicador vale metade do ganho (x2 vira x1,5; x10 vira x5,5)
  const vm = m => String(Math.round(m * 1000) / 1000).replace('.', ',');
  for (const g of G) {
    for (const f of g.fx || []) if (f.m > 1) {
      const m2 = Math.min(6, Math.round((1 + (f.m - 1) / 2) * 1000) / 1000);
      if (g.ef) g.ef = g.ef.split('x' + vm(f.m)).join('x' + vm(m2)).split('+' + Math.round((f.m - 1) * 100) + '%').join('+' + Math.round((m2 - 1) * 100) + '%');
      f.m = m2;
    }
  }
  const API = { GALHOS: G, RAMOS, CAMINHOS, porId: Object.fromEntries(G.map(g => [g.id, g])) };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.ARVORE = API;
})(typeof window !== 'undefined' ? window : globalThis);
