// Tipos de sítio (PLANO 0.8): escolhidos a cada safra, cada um triplica um grupo de bichos (ou a roça). Só dados.
export const TIPOS = {
  granja: { nome: 'Granja', desc: 'Pintinhos e galinhas produzem x3.', ids: ['pintinho', 'galinha'], ic: 'galinha' },
  leite: { nome: 'Sítio leiteiro', desc: 'Porcos e vacas produzem x3.', ids: ['porco', 'vaca'], ic: 'vaca' },
  pomar: { nome: 'Sítio de pomar', desc: 'Pomar e colmeias produzem x3.', ids: ['pomar', 'colmeia'], ic: 'pomar' },
  roca: { nome: 'Roça', desc: 'Colheitas valem x3 e crescem 25% mais rápido.', ids: [], ic: 'milho' },
};
