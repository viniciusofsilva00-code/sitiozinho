// Números de equilíbrio do Sitiozinho (PLANO 0.2): custos, tempos, multiplicadores e tetos num lugar só.
// Só números, sem lógica. Os valores são os de hoje, sem mudança (o balanceamento novo é a etapa 1.7).
// Mudou um valor aqui: `npm test -- igualdade` acusa (simuladores e jogo antes × depois); se foi de propósito, atualize a foto (ver o teste).
// Tabelas que misturam número com nome e texto (produtores, sementes, frutas, peixes, saberes, receitas...)
// continuam nos seus arquivos; a lista de onde está cada uma fica em docs/MAPA-DO-CODIGO.md.

// ---------- bichos (dados/economia.js, regras/economia.js) ----------
export const CRESC = 1.15; // cada unidade custa 15% a mais que a anterior
export const MARCOS = [1, 5, 25, 50, 100, 150, 200]; // melhorias por marco de quantidade: dobram a produção do produtor
export const MULT_CUSTO_MARCO = [10, 50, 500, 5e4, 5e6, 5e8, 5e10]; // custo da melhoria = custo base do produtor × isto

// ---------- roça ----------
export const CANTEIRO = { inicial: 1, max: 100000, custo: 40, cresc: 1.32, cresc2: 1.16 }; // depois de 64 canteiros a roça segue crescendo, com preço subindo mais devagar
export const CANTEIRO_VIRADA = 64; // a partir deste canteiro o preço passa a subir por cresc2
export const REGA_SEG = 1; // cada toque num canteiro crescendo adianta 1 s
// adubos: 4 por planta, cada um divide o tempo por 2; pedem nível da planta e custam N colheitas dela; nunca abaixo de 5 s
export const ADUBO_NIVEL = [3, 10, 20, 35], ADUBO_CUSTO = [30, 120, 500, 2000], TEMPO_MIN = 5;
// nível de cada planta: sobe colhendo (cada nível rende +10% naquela planta), até 50
export const PLANTA_NIVEL_MAX = 50, PLANTA_XP_DIV = 3, PLANTA_MULT_NIVEL = 1.1;

// ---------- joaninha (análogo do cookie dourado) ----------
export const JOANINHA = { minSeg: 60, maxSeg: 180, fica: 12 };

// ---------- renascimento (virada de safra) e herança ----------
export const PRESTIGIO_DIV = 1e7;   // base da conta das sementes de ouro
export const PRESTIGIO_ESC = 5;     // a cada 5 ordens de grandeza acima de 1e7, um degrau: a primeira semente de ouro sai com 1 trilhão
export const PRESTIGIO_EXP = 2.6;   // sementes de ouro = (degraus) ^ 2,6: 1 trilhão dá 1, decilhão dá 72
export const BONUS_SEMENTE = 0.01;  // +1% de produção por semente de ouro
export const BONUS_FITA = 0.02;     // +2% por fita (conquista)
export const MIN_HERANCA = 1000;    // sementes de ouro para poder passar a herança
export const HERANCA_DIV = 125;     // medalhas = raiz cúbica de (sementes de ouro / 125)
// Almanaque (equilíbrio de jan/2027): cada multiplicador de saber vale metade do ganho (x2 vira x1,5), com teto
export const SABER_FRACAO = 0.5, SABER_MULT_MAX = 6;
export const BONUS_DESAFIO = 0.25;  // +25% de produção por desafio vencido

// ---------- fora do jogo ----------
export const OFFLINE = { fracao: 0.5, maxHoras: 8 };

// ---------- nível da fazenda (barra de experiência pela produção na vida) ----------
export const NIVEL_FAZENDA_BASE = 50, NIVEL_FAZENDA_CRESC = 2.2;

// ---------- construções e evolução ----------
export const CUSTO_CONSTR = { galinheiro: 60, chiqueiro: 3000, curral: 4e4, pomar: 6e5, apiario: 8e6, estufas: 1.2e8, moinhos: 2e9, celeiro: 3e10 };
// 50 níveis por construção (10 bichos de cada por nível; no 50, sem limite), em 8 faixas de aparência (uma a cada 7 níveis); cada nível multiplica a produção por 1,6
export const MAX_EVOL = 49, FAIXAS = 8, MULT_NIVEL = 1.6, BICHOS_POR_NIVEL = 10, NIVEIS_POR_FAIXA = 7;
// custo de evoluir: base × EVOL_CRESC^(bichos) × EVOL_MULT × EVOL_CRESC^(nível); o caminhão: EVOL_VEICULO × EVOL_VEICULO_CRESC^(nível)
export const EVOL_CRESC = 1.15, EVOL_MULT = 3, EVOL_VEICULO = 2e5, EVOL_VEICULO_CRESC = 1000;

// ---------- terreno ----------
// limite: acima disso a imagem do chão passa do que o celular aguenta (~16 Mpx) e o jogo trava ao abrir
export const TERRENO_MAX = 8, TERRENO_CUSTO = 2e4, TERRENO_CRESC = 12;

// ---------- paiol ----------
export const PAIOL_CAP = 30, PAIOL_CAP_CRESC = 1.6; // capacidade = 30 × 1,6^nível
export const PAIOL_CUSTO = 300, PAIOL_CUSTO_CRESC = 5, PAIOL_CUSTO_SEG = 90, PAIOL_CUSTO_SEG_CRESC = 1.7; // ampliar: o maior entre 300 × 5^n e 90 s de produção × 1,7^n
export const ATRAVESSADOR_MIN = 2e4, ATRAVESSADOR_SEG = 900;

// ---------- estufa de cruzamento: gasta 3 de cada planta do paiol; nem sempre dá certo ----------
export const PAIS_Q = 3, SEM_MUT = 3, CHANCE_TIER = [0, 0.12, 0.07, 0.04];
export const CRUZA_FALHA = 0.02, CRUZA_CHANCE_MAX = 0.5; // cada falha soma 2% de chance, até 50%
export const CRUZA_TEMPO_MULT = 3, CRUZA_TEMPO_MIN = 300, CRUZA_TEMPO_MAX = 4 * 3600;
export const VAGA_CRUZA_MIN = 5e4, VAGA_CRUZA_SEG = 600, VAGA_CRUZA_CRESC = 8;

// ---------- cozinha ----------
// o fogão esfria entre uma receita e outra; a salada só adianta (antes terminava tudo e quebrava o jogo com jabuticaba)
export const FOGAO_SEG = 600, SALADA_SEG = 300;

// ---------- decorações ----------
export const BONUS_DECO = 0.01, MAX_BONUS_DECO = 50, DECO_CRESC = 1.6; // +1% de produção por enfeite (até 50); cada cópia custa 60% a mais

// ---------- funcionários ----------
export const FUNC_BASE_GALINHEIRO = 250, FUNC_BASE_MULT = 5; // preço base: galinheiro fixo; os outros = 5 × o bicho mais caro da construção
export const ROCA_INTERVALO = [20, 6, 2], ROCA_K = [1, 20, 400]; // lavrador e colhedor: segundos entre ações e multiplicador de custo por nível
export const PESC_INT = [30, 12, 5], PESC_K = [1, 20, 400], PESCADOR_BASE = 5000; // pescador: idem, com preço base 5000
