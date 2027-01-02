// Escapa texto para pôr dentro de HTML (innerHTML e atributos). Todo texto que vem do save passa por aqui (PLANO 0.6).
const TROCA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => TROCA[c]);
