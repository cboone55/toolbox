// Toolbox offline worker. build.mjs fills in the version, scope and the start files.
// Pages: network first, the saved copy when offline. Files in a/: saved after first use.
// A share from another app (Android "Share to Toolbox") posts to share-in/; the files are
// kept on this device in IndexedDB and the home page's smart box reads them. Nothing is uploaded.
const V = 'tb-__VERSION__', SCOPE = '__SCOPE__', SHELL = __SHELL__;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('tb-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

function idbPut(key, val){
  return new Promise((ok, no) => {
    const r = indexedDB.open('toolbox', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onerror = () => no(r.error);
    r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'); tx.objectStore('kv').put(val, key); tx.oncomplete = () => ok(); tx.onerror = () => no(tx.error); };
  });
}

async function shareIn(req){
  try {
    const f = await req.formData(), files = f.getAll('files').filter(x => x && typeof x === 'object' && x.size >= 0);
    const text = [f.get('title'), f.get('text'), f.get('url')].filter(Boolean).join('\n').trim();
    await idbPut('shared', {files, text, at: Date.now()});
  } catch (e) {}
  return Response.redirect(SCOPE + '?shared=1', 303);
}

async function page(req){
  const c = await caches.open(V);
  try {
    const r = await fetch(req);
    if (r.ok && r.type === 'basic') c.put(req, r.clone());
    return r;
  } catch (e) {
    return (await c.match(req, {ignoreSearch: true})) || (await c.match(SCOPE + 'offline/')) || new Response('Offline', {status: 503, headers: {'content-type': 'text/plain'}});
  }
}

async function file(req, fresh){
  const c = await caches.open(V), hit = await c.match(req);
  const net = fetch(req).then(r => { if (r.ok && r.type === 'basic') c.put(req, r.clone()); return r; });
  if (hit) { if (fresh) net.catch(() => {}); return hit; }
  return net;
}

self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (u.origin !== location.origin || !u.pathname.startsWith(SCOPE) || u.pathname.startsWith('/api/')) return;
  if (req.method === 'POST' && u.pathname === SCOPE + 'share-in/') { e.respondWith(shareIn(req)); return; }
  if (req.method !== 'GET' || req.headers.has('range')) return;
  if (req.mode === 'navigate') { e.respondWith(page(req)); return; }
  if (u.pathname.startsWith(SCOPE + 'a/')) e.respondWith(file(req, u.pathname.startsWith(SCOPE + 'a/v/') || !u.search));
});
