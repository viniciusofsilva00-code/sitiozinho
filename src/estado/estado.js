// Estado do jogo: a chave do save (e o modo demo), o lado do terreno, estadoNovo() com todos os campos do save e o S de agora.
// O S é trocado ao carregar e ao virar a safra (poeS), e os outros módulos leem sempre o valor de agora.
import { ECON as E } from '../regras/economia.js';
import { VERSAO } from './migra.js';
// ?demo=1: abre um sítio avançado num save separado (não mexe no jogo de quem já joga)
const DEMO = /[?&]demo=/.test(location.search);
const CHAVE = DEMO ? 'sitiozinho.demo' : 'sitiozinho.v2'; // o nome da chave ficou; a versão do save está no campo v
const BACKUP = DEMO ? 'sitiozinho.demo' : 'sitiozinho.v3'; // backups em BACKUP.a, .b e .c
const N = 20; // lado do terreno em lotes

// ---------- estado ----------
function estadoNovo() {
  return {
    v: VERSAO, saldo: 0, totalSafra: 0, totalVida: 0, toques: 0, colheitas: 0, joaninhas: 0,
    possui: Object.fromEntries(E.PRODUTORES.map(p => [p.id, 0])),
    gratis: Object.fromEntries(E.PRODUTORES.map(p => [p.id, 0])),
    melhorias: [], fitas: [], arvore: [], sementes: 0, sementesLivres: 0, renascimentos: 0,
    qtdCanteiros: E.CANTEIRO.inicial, canteiros: [], ultSemente: 'rabanete',
    buffs: [], som: true, salvoEm: Date.now(), inicio: Date.now(), dicaVista: false,
    enc: null, encFeitas: 0, encProx: Date.now() + 30000, tipo: null, albumP: [], albumS: [], tiposJoaninha: [], liberados: [], vibra: true, ambiente: true, cartas: [], zonas: {}, decos: [], construido: { casa: true }, mutantes: [], plantaXp: {}, terreno: 0,
    libMigrado: true, equil2: true, func: {}, funcRoca: {}, espPausa: {}, especiePomar: 'fr_laranja', frutasMut: [], albumF: [], ciclo: {}, maquinas: {}, paiol: {}, sacola: {}, nivelPaiol: 0, cruzas: [], vagasCruza: 0, cruzaFalhas: {}, atravessador: false, albumR: [], receitas: 0, caminhao: null, viagens: 0, chuvaProx: Date.now() + 5 * 60000, chuvas: 0, desafio: null, desafiosFeitos: [], medalhas: 0, herancas: 0, baseHeranca: 0, evol: {}, itemPos: {}, girada: {}, vira: {},
  };
}
let S = estadoNovo();
// os outros módulos não podem trocar um valor importado: trocam por aqui
function poeS(v) { return (S = v); }
export { DEMO, CHAVE, BACKUP, estadoNovo, S, poeS };
