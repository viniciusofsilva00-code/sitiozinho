// Construções do sítio (PLANO 0.8): de que zona é cada bicho e a evolução de cada estabelecimento. Só dados.

// construção que cada bicho precisa para ser comprado
export const ZONA_CONSTR = { pintinho: 'galinheiro', galinha: 'galinheiro', porco: 'chiqueiro', vaca: 'curral', pomar: 'pomar', colmeia: 'apiario', estufa: 'estufas', moinho: 'moinhos', trator: 'celeiro', cooperativa: 'celeiro' };
// evolução dos estabelecimentos: bichos de cada um, nome e sprite por faixa de aparência (8 faixas)
export const EVOL = {
  galinheiro: { bichos: ['pintinho', 'galinha'], nomes: ['Galinheiro de madeira', 'Galinheiro de tijolo', 'Granja', 'Avícola', 'Avícola industrial', 'Complexo avícola', 'Metrópole das galinhas', 'Império do ovo'], spr: ['galinheiro_c', 'galinheiro_c2', 'galinheiro_c3', 'galinheiro_c4', 'galinheiro_c5', 'galinheiro_c6', 'galinheiro_c7', 'galinheiro_c8'] },
  chiqueiro: { bichos: ['porco'], nomes: ['Chiqueiro', 'Pocilga de tijolo', 'Granja de porcos', 'Suinocultura', 'Suinocultura industrial', 'Complexo suíno', 'Cidade dos porcos', 'Império do torresmo'], spr: ['chiqueiro_c', 'chiqueiro_c2', 'chiqueiro_c3', 'chiqueiro_c4', 'chiqueiro_c5', 'chiqueiro_c6', 'chiqueiro_c7', 'chiqueiro_c8'] },
  curral: { bichos: ['vaca'], nomes: ['Curral', 'Estábulo', 'Fazenda leiteira', 'Laticínio', 'Laticínio industrial', 'Complexo leiteiro', 'Metrópole do leite', 'Império do queijo'], spr: ['curral_c', 'curral_c2', 'curral_c3', 'curral_c4', 'curral_c5', 'curral_c6', 'curral_c7', 'curral_c8'] },
  pomar: { bichos: ['pomar'], nomes: ['Pomar', 'Pomar irrigado', 'Fruticultura', 'Pomar de exportação', 'Vale das frutas', 'Polo frutícola', 'Floresta de frutas', 'Império das frutas'], ic: 'pomar', spr: ['pomar', 'pomar2', 'pomar3', 'pomar4', 'pomar5', 'pomar6', 'pomar7', 'pomar8'] },
  apiario: { bichos: ['colmeia'], nomes: ['Apiário', 'Apiário cercado', 'Casa do mel', 'Entreposto de mel', 'Meliponário', 'Polo do mel', 'Vale das abelhas', 'Império do mel'], ic: 'colmeia', spr: ['colmeia', 'colmeia2', 'colmeia3', 'colmeia4', 'colmeia5', 'colmeia6', 'colmeia7', 'colmeia8'] },
  estufas: { bichos: ['estufa'], nomes: ['Estufas de lona', 'Estufas de vidro', 'Estufas climatizadas', 'Hortifrúti automático', 'Fazenda vertical', 'Cúpula agrícola', 'Biodomo', 'Império verde'], ic: 'estufa', spr: ['estufa', 'estufa2', 'estufa3', 'estufa4', 'estufa5', 'estufa6', 'estufa7', 'estufa8'] },
  moinhos: { bichos: ['moinho'], nomes: ['Moinho de vento', 'Moinho de pedra', 'Moinho a vapor', 'Moageira', 'Moinho industrial', 'Parque eólico', 'Usina de farinha', 'Império do fubá'], ic: 'moinho', spr: ['moinho', 'torre2', 'moinho3', 'moinho4', 'moinho5', 'moinho6', 'moinho7', 'moinho8'] },
  celeiro: { bichos: ['trator', 'cooperativa'], nomes: ['Celeiro', 'Armazém', 'Silo graneleiro', 'Central de grãos', 'Porto seco', 'Terminal de grãos', 'Metrópole dos silos', 'Império dos grãos'], ic: 'cooperativa', spr: ['cooperativa', 'celeiro2', 'celeiro3', 'celeiro4', 'celeiro5', 'celeiro6', 'celeiro7', 'celeiro8'] },
  feira: { bichos: [], nomes: ['Caminhão da roça', 'Caminhão baú', 'Carreta', 'Carreta frigorífica', 'Comboio', 'Frota da feira', 'Ferrovia da roça', 'Império da logística'], spr: ['caminhao', 'caminhao2', 'carreta', 'carreta'], veiculo: true },
};
// produção em ciclos: cada construção enche um lote a cada t segundos; produto, ícone e o funcionário que colhe sozinho
export const PRODUCAO = {
  galinheiro: { produto: 'Ovos', ic: 'p_ovos', t: 6, func: 'Granjeira', fic: 'f_granjeira' },
  pomar: { produto: 'Frutas', ic: 'p_frutas', t: 10, func: 'Fruticultor', fic: 'f_fruticultor' },
  chiqueiro: { produto: 'Carne de porco', ic: 'p_carne', t: 15, func: 'Porqueiro', fic: 'f_porqueiro' },
  curral: { produto: 'Leite', ic: 'p_leite', t: 20, func: 'Vaqueira', fic: 'f_vaqueira' },
  apiario: { produto: 'Mel', ic: 'p_mel', t: 30, func: 'Apicultora', fic: 'f_apicultora' },
  estufas: { produto: 'Tomates', ic: 'p_tomates', t: 45, func: 'Estufeiro', fic: 'f_estufeiro' },
  moinhos: { produto: 'Fubá', ic: 'p_fuba', t: 60, func: 'Moleiro', fic: 'f_moleiro' },
  celeiro: { produto: 'Grãos', ic: 'p_graos', t: 120, func: 'Tratorista', fic: 'f_tratorista' },
};
