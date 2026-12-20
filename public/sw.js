// Service worker : met en cache l'interface ; les données (API) passent toujours par le réseau
const CACHE = 'presences-v3';
const FICHIERS = ['index.html', 'modules.html', 'etudiants.html', 'appel.html', 'fiche.html',
  'justificatifs.html', 'notes.html', 'bilan.html', 'profil.html', 'offline.html',
  'css/style.css', 'js/api.js', 'js/theme.js', 'js/connexion.js', 'js/modules.js', 'js/etudiants.js', 'js/appel.js',
  'js/fiche.js', 'js/justificatifs.js', 'js/notes.js', 'js/bilan.js', 'js/profil.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(noms => Promise.all(noms.filter(n => n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(e.request).then(rep => {
      const copie = rep.clone();
      caches.open(CACHE).then(c => c.put(e.request, copie));
      return rep;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r =>
      r || (e.request.mode === 'navigate' ? caches.match('offline.html') : Response.error())))
  );
});
