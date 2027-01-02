// App instalável: service worker, instalar o PWA, exportar e importar o save.
import { $, CHAVE, aviso, salvar } from '../modulos.js';
// ---------- app instalável (Android/iOS), modo offline e levar o progresso ----------
(() => {
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let pedido = null; // evento beforeinstallprompt (Android/Chrome)
  const btI = $('btInstalar');
  const atualiza = () => { if (instalado()) { btI.hidden = true; $('txtInstalar').textContent = 'Você está jogando no app instalado.'; $('convite').hidden = true; } };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedido = e; });
  addEventListener('appinstalled', () => { pedido = null; aviso('Sitiozinho instalado!'); $('convite').hidden = true; atualiza(); });
  async function instalar() {
    $('convite').hidden = true;
    if (pedido) { pedido.prompt(); const r = await pedido.userChoice.catch(() => null); pedido = null; if (r && r.outcome === 'accepted') return; }
    $('instIos').hidden = !ios; $('instAndroid').hidden = ios; $('dlgInstalar').showModal();
  }
  btI.onclick = instalar; $('btConvite').onclick = instalar;
  $('btConviteX').onclick = () => { $('convite').hidden = true; localStorage.setItem('sitiozinho.convite', String(Date.now())); };
  atualiza();
  // convite discreto depois de 1 minuto de jogo, só em celular, e no máximo a cada 3 dias
  const recusou = +localStorage.getItem('sitiozinho.convite') || 0;
  if (!instalado() && matchMedia('(pointer: coarse)').matches && Date.now() - recusou > 3 * 864e5) setTimeout(() => { if (!instalado() && !document.querySelector('dialog[open]')) $('convite').hidden = false; }, 60000);

  // levar o progresso: código de texto
  const PREFIXO = 'SITIO1:';
  $('btCopiarSave').onclick = async () => {
    salvar(); const cod = PREFIXO + btoa(unescape(encodeURIComponent(localStorage.getItem(CHAVE) || '')));
    try { await navigator.clipboard.writeText(cod); aviso('Progresso copiado! Cole no outro aparelho.'); }
    catch (e) { $('saveTitulo').textContent = 'Seu código'; $('saveDica').textContent = 'Copie o texto abaixo e cole no outro aparelho em "Colar progresso".'; $('txtSave').value = cod; $('btCarregarSave').hidden = true; $('saveErro').textContent = ''; $('dlgSave').showModal(); $('txtSave').select(); }
  };
  $('btColarSave').onclick = () => { $('saveTitulo').textContent = 'Colar progresso'; $('saveDica').textContent = 'Cole aqui o código copiado no outro aparelho. A fazenda deste aparelho será substituída.'; $('txtSave').value = ''; $('btCarregarSave').hidden = false; $('saveErro').textContent = ''; $('dlgSave').showModal(); };
  $('btCarregarSave').onclick = () => {
    const t = $('txtSave').value.trim();
    try {
      if (!t.startsWith(PREFIXO)) throw 0;
      const json = decodeURIComponent(escape(atob(t.slice(PREFIXO.length)))); const d = JSON.parse(json);
      if (!d || typeof d !== 'object' || !(d.v >= 2) || typeof d.saldo !== 'number') throw 0; // o resto o carregar() confere ao abrir (valida.js)
      window.importandoSave = true; localStorage.setItem(CHAVE, json); location.reload();
    } catch (e) { $('saveErro').textContent = 'Código inválido. Copie de novo no outro aparelho, inteiro.'; }
  };

  // modo offline
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
