// Gerado por scripts/gerar-sw.py. Não edite à mão.
const CACHE = 'sitiozinho-ee681f1524';
const ARQUIVOS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'economia.js?v=21',
  'arvore.js?v=21',
  'desenho.js?v=21',
  'jogo.js?v=21',
  'img/abobora.png',
  'img/agua.png',
  'img/app-180.png',
  'img/app-192.png',
  'img/app-512.png',
  'img/araucaria.png',
  'img/arbusto.png',
  'img/arvore_grande.png',
  'img/broto.png',
  'img/caminhao.png',
  'img/caminho.png',
  'img/casa.png',
  'img/casa2.png',
  'img/casarao.png',
  'img/cerca.png',
  'img/cerejeira.png',
  'img/colmeia.png',
  'img/cooperativa.png',
  'img/coqueiro.png',
  'img/espantalho.png',
  'img/estufa.png',
  'img/galinha.png',
  'img/girassol.png',
  'img/grama.png',
  'img/i_arvore.png',
  'img/i_cesto.png',
  'img/i_estrela.png',
  'img/i_fita.png',
  'img/i_loja.png',
  'img/i_luva.png',
  'img/i_panela.png',
  'img/i_semente.png',
  'img/ipe.png',
  'img/jabuticaba.png',
  'img/joaninha.png',
  'img/mangueira.png',
  'img/mata.png',
  'img/mata_escura.png',
  'img/milho.png',
  'img/moeda.png',
  'img/moinho.png',
  'img/moita.png',
  'img/pintinho.png',
  'img/poco.png',
  'img/pomar.png',
  'img/porco.png',
  'img/rabanete.png',
  'img/terra.png',
  'img/torre.png',
  'img/trator.png',
  'img/vaca.png'
];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sitiozinho-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  // página: rede primeiro (pega atualização), cache se estiver sem internet
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put('index.html', cp)); return res; }).catch(() => caches.match('index.html'))); return; }
  // resto (scripts, imagens, fontes): cache primeiro, atualiza por trás
  e.respondWith(caches.match(r).then(hit => {
    const rede = fetch(r).then(res => { if (res && (res.ok || res.type === 'opaque')) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; }).catch(() => hit);
    return hit || rede;
  }));
});
