// Salvar e ler o save com 3 backups rotativos (PLANO 0.6).
// `ls` é o localStorage (ou qualquer objeto com getItem/setItem, para os testes no Node).
// Cada backup guarda { t: quando, h: checksum, s: texto do save }; um backup novo entra no lugar do mais velho,
// no máximo a cada INTERVALO_BACKUP. Se o save principal não abrir (truncado, corrompido), abre o backup válido mais novo.
export const INTERVALO_BACKUP = 10 * 60000;
export const CHAVES_BACKUP = base => ['a', 'b', 'c'].map(l => `${base}.${l}`);
export const checksum = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; };
const objeto = d => d && typeof d === 'object' && !Array.isArray(d);
const cabecalho = (ls, k) => { try { const b = JSON.parse(ls.getItem(k)); return objeto(b) ? b : null; } catch (e) { return null; } };
function leBackup(ls, k) {
  const b = cabecalho(ls, k); if (!b || typeof b.s !== 'string' || checksum(b.s) !== b.h) return null;
  try { const d = JSON.parse(b.s); return objeto(d) ? { t: +b.t || 0, d } : null; } catch (e) { return null; }
}
// grava o principal e, se o backup mais novo tiver mais de INTERVALO_BACKUP, gira os backups. Devolve true se girou.
export function salvaSave(ls, chave, json, agora, base) {
  ls.setItem(chave, json);
  const ks = CHAVES_BACKUP(base), ts = ks.map(k => { const b = cabecalho(ls, k); return (b && +b.t) || 0; });
  if (agora - Math.max(...ts) < INTERVALO_BACKUP) return false;
  const i = ts.indexOf(Math.min(...ts)); // o mais velho (ou o vazio)
  ls.setItem(ks[i], JSON.stringify({ t: agora, h: checksum(json), s: json }));
  return true;
}
// { dados, origem: 'principal' | chave do backup } ou null se não houver nada que abra
export function leSave(ls, chave, base) {
  let txt = null; try { txt = ls.getItem(chave); } catch (e) { txt = null; }
  if (txt) { try { const d = JSON.parse(txt); if (objeto(d)) return { dados: d, origem: 'principal' }; } catch (e) { /* cai para o backup */ } }
  const bs = CHAVES_BACKUP(base).map(k => [k, leBackup(ls, k)]).filter(([, b]) => b).sort((x, y) => y[1].t - x[1].t);
  return bs.length ? { dados: bs[0][1].d, origem: bs[0][0] } : null;
}
