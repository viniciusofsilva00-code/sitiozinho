// Nomes globais que continuam existindo para quem não é módulo: testes de navegador (window.ECON, window.ARVORE)
// e o console do desenvolvedor. O jogo em si importa direto de regras/.
import { ECON } from './regras/economia.js';
import { ARVORE } from './regras/arvore.js';

window.ECON = ECON;
window.ARVORE = ARVORE;
