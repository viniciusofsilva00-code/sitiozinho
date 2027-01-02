// Frutas do pomar e peixes do lago (PLANO 0.8). Só dados.

// espécies de fruta (liberadas pelo nível do pomar) e frutas mutantes (estufa de cruzamento)
export const FRUTAS = [
  { id: 'fr_laranja', nome: 'Laranja', nv: 1, mult: 1 }, { id: 'fr_manga', nome: 'Manga', nv: 3, mult: 1.3 }, { id: 'fr_goiaba', nome: 'Goiaba', nv: 6, mult: 1.7 },
  { id: 'fr_caju', nome: 'Caju', nv: 10, mult: 2.2 }, { id: 'fr_acerola', nome: 'Acerola', nv: 15, mult: 3 }, { id: 'fr_abacate', nome: 'Abacate', nv: 21, mult: 4 },
  { id: 'fr_laranjanga', nome: 'Laranjanga', pais: ['fr_laranja', 'fr_manga'], mult: 2.2, tempo: 200 },
  { id: 'fr_goiacaju', nome: 'Goiacaju', pais: ['fr_goiaba', 'fr_caju'], mult: 3.6, tempo: 400 },
  { id: 'fr_aceracate', nome: 'Aceracate', pais: ['fr_acerola', 'fr_abacate'], mult: 6, tempo: 800 },
  { id: 'fr_dragao', nome: 'Fruta-dragão dourada', pais: ['fr_laranjanga', 'fr_goiacaju'], mult: 9, tempo: 1200 },
  { id: 'fr_ouro', nome: 'Pomo de ouro', pais: ['fr_dragao', 'fr_aceracate'], mult: 15, tempo: 1800 },
];
FRUTAS.forEach(f => { f.fruta = true; f.nivel = 1; if (f.pais) f.mutante = true; });
export const FRUTA_ID = Object.fromEntries(FRUTAS.map(f => [f.id, f]));
// peixes do lago: mais raro, mais valioso (valor = segundos de produção)
export const PEIXES = [
  { id: 'px_lambari', nome: 'Lambari', peso: 50, seg: 20, min: 10 }, { id: 'px_tilapia', nome: 'Tilápia', peso: 28, seg: 45, min: 30 },
  { id: 'px_tucunare', nome: 'Tucunaré', peso: 13, seg: 120, min: 80 }, { id: 'px_pintado', nome: 'Pintado', peso: 6, seg: 300, min: 200 },
  { id: 'px_dourado', nome: 'Dourado', peso: 2.5, seg: 900, min: 600 }, { id: 'px_pirarucu', nome: 'Pirarucu', peso: 0.5, seg: 3600, min: 2400 },
];
PEIXES.forEach(x => { x.peixe = true; x.nivel = 1; });
export const PEIXE_ID = Object.fromEntries(PEIXES.map(x => [x.id, x]));
// iscas da pesca: força r (peixes mais raros) e a colheita do paiol que gastam
export const ISCAS = { nada: { nome: 'Sem isca', r: 1 }, milho: { nome: 'Milho', r: 1.5, gasta: 'milho' }, jabuticaba: { nome: 'Jabuticaba', r: 2.2, gasta: 'jabuticaba' } };
