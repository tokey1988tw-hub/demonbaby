/* =========================================================================
   放置天堂：神話開端 — PWA Service Worker (v4.44b-fast-cache)
   策略：
   1. HTML 與未帶 ?v= 的檔案：網路優先（逾時 4 秒退回快取），確保推版即拿到新清單、斷網不白屏
   2. 帶 ?v= 版本號的 JS / CSS / JSON：Cache-First 持久快取（命中 0ms 秒開）；
      ?v= 變更時只精準抓取新版並自動清理同路徑舊版快取，未改動的檔案跨版本完全免重抓
   3. assets/** 與 public/assets/**：Cache-First 持久快取 + 上限 10,000 筆節流自動淘汰
   4. 絕不無預警 skipWaiting() 打斷戰鬥；由 pwa-manager.js 在回村／登入時安全觸發 SKIP_WAITING
   5. 絕不觸碰 localStorage 存檔，也不快取第三方統計腳本
   ========================================================================= */
const SW_VERSION = 'v4.61.18';
const SHELL_CACHE = 'myth-lineage-shell-' + SW_VERSION;
const VERSIONED_CODE_CACHE = 'myth-lineage-code-v1';
const ASSET_CACHE = 'myth-lineage-assets-v1';
const MAX_CODE_ENTRIES = 160;
const MAX_ASSET_ENTRIES = 10000;
const ASSET_TRIM_BATCH = 80;
const ASSET_TRIM_DEBOUNCE_MS = 3000;
const NETWORK_TIMEOUT_MS = 4000;

let _assetPutSinceTrim = 0;
let _assetTrimRunning = false;
let _assetTrimTimer = null;

const CORE_SHELL_URLS = [
  './',
  './index.html',
  './manifest.json',
  './pwa-manager.js',
  './safe-repair.html',
  './js/boot-loader.js',
  './wiki/index.html',
  './wiki/wiki.css',
  './wiki/wiki-boot.js',
  './wiki/wiki-app.js'
];

const INSTALL_FETCH_TIMEOUT_MS = 10000;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(SHELL_CACHE);
      await Promise.all(
        CORE_SHELL_URLS.map((url) =>
          fetchWithTimeout(new Request(url, { cache: 'no-cache' }), INSTALL_FETCH_TIMEOUT_MS)
            .then((res) => { if (res && res.ok) return cache.put(url, res); })
            .catch(() => {})
        )
      );
    } catch (e) {}
    // 若為首次安裝（尚無舊版控制中的 SW），立即啟用；否則留在 waiting 等回村／登入安全切換
    if (!self.registration || !self.registration.active) {
      try { await self.skipWaiting(); } catch (e) {}
    }
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(
        keys.map((k) => {
          if (k.startsWith('myth-lineage-shell-') && k !== SHELL_CACHE) {
            return caches.delete(k);
          }
          return Promise.resolve();
        })
      );
    } catch (e) {}
    try { await self.clients.claim(); } catch (e) {}
  })());
});

self.addEventListener('message', (event) => {
  const data = event && event.data;
  if (!data || typeof data !== 'object') return;
  if (data.type === 'SKIP_WAITING') {
    event.waitUntil(self.skipWaiting());
    return;
  }
  if (data.type === 'GET_VERSION') {
    if (event.ports && event.ports[0]) {
      event.ports[0].postMessage({ version: SW_VERSION });
    }
    return;
  }
  if (data.type === 'CLEAR_CACHES') {
    event.waitUntil((async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.filter((k) => k.startsWith('myth-lineage-')).map((k) => caches.delete(k)));
      } catch (e) {}
      if (event.ports && event.ports[0]) {
        event.ports[0].postMessage({ ok: true, version: SW_VERSION });
      }
    })());
  }
});

async function fetchWithTimeout(request, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(request.url, { cache: 'no-cache', credentials: 'same-origin', signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function trimCache(cacheName, maxEntries) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length <= maxEntries) return;
    const removeCount = keys.length - maxEntries;
    const CHUNK = 32;
    for (let i = 0; i < removeCount; i += CHUNK) {
      const end = Math.min(i + CHUNK, removeCount);
      const batch = [];
      for (let j = i; j < end; j++) batch.push(cache.delete(keys[j]));
      await Promise.all(batch);
    }
  } catch (e) {}
}

function scheduleAssetTrim(event) {
  _assetPutSinceTrim++;
  const runTrim = async () => {
    if (_assetTrimRunning) return;
    _assetTrimRunning = true;
    _assetPutSinceTrim = 0;
    if (_assetTrimTimer) {
      clearTimeout(_assetTrimTimer);
      _assetTrimTimer = null;
    }
    try {
      await trimCache(ASSET_CACHE, MAX_ASSET_ENTRIES);
    } finally {
      _assetTrimRunning = false;
      if (_assetPutSinceTrim >= ASSET_TRIM_BATCH) {
        runTrim();
      } else if (_assetPutSinceTrim > 0 && !_assetTrimTimer) {
        _assetTrimTimer = setTimeout(() => {
          _assetTrimTimer = null;
          runTrim();
        }, ASSET_TRIM_DEBOUNCE_MS);
      }
    }
  };
  if (_assetPutSinceTrim >= ASSET_TRIM_BATCH) {
    const p = runTrim();
    if (event && typeof event.waitUntil === 'function') event.waitUntil(p);
    return;
  }
  if (!_assetTrimTimer) {
    _assetTrimTimer = setTimeout(() => {
      _assetTrimTimer = null;
      runTrim();
    }, ASSET_TRIM_DEBOUNCE_MS);
  }
}

async function cleanupOldVersions(cache, currentUrl) {
  try {
    const keys = await cache.keys();
    for (const k of keys) {
      let ku;
      try { ku = new URL(k.url); } catch (e) { continue; }
      if (ku.pathname === currentUrl.pathname && ku.search !== currentUrl.search) {
        await cache.delete(k);
      }
    }
    await trimCache(VERSIONED_CODE_CACHE, MAX_CODE_ENTRIES);
  } catch (e) {}
}

function isAssetPath(pathname) {
  return /\/(assets|public\/assets)\//i.test(pathname) ||
    /\.(png|jpg|jpeg|webp|gif|svg|ico|ogg|mp3|wav|woff2?)$/i.test(pathname);
}

function isVersionedCodeRequest(request, url) {
  if (request.mode === 'navigate') return false;
  const v = url.searchParams.get('v');
  if (!v) return false;
  return /\.(js|css|json)$/i.test(url.pathname);
}

function isCodeOrDocPath(request, pathname) {
  if (request.mode === 'navigate') return true;
  const dest = request.destination || '';
  if (dest === 'document' || dest === 'script' || dest === 'style') return true;
  return /\.(html|js|css|json)$/i.test(pathname) || pathname.endsWith('/');
}

async function handleVersionedCacheFirst(request, url, event) {
  const cache = await caches.open(VERSIONED_CODE_CACHE);
  const exact = await cache.match(request);
  if (exact) return exact;

  try {
    const res = await fetch(request);
    if (res && res.ok && res.type === 'basic') {
      const copy = res.clone();
      const saveTask = cache.put(request, copy)
        .then(() => cleanupOldVersions(cache, url))
        .catch(() => {});
      if (event && typeof event.waitUntil === 'function') event.waitUntil(saveTask);
    }
    return res;
  } catch (e) {
    const fallback = await cache.match(request, { ignoreSearch: true });
    if (fallback) return fallback;
    const shell = await caches.open(SHELL_CACHE);
    const shellFb = await shell.match(request, { ignoreSearch: true });
    if (shellFb) return shellFb;
    throw e;
  }
}

async function handleNetworkFirst(request, pathname) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const res = await fetchWithTimeout(request, NETWORK_TIMEOUT_MS);
    if (res && res.ok && res.type === 'basic') {
      cache.put(request, res.clone()).catch(() => {});
    }
    return res;
  } catch (e) {
    const exact = await cache.match(request);
    if (exact) return exact;
    const ignoreSearch = await cache.match(request, { ignoreSearch: true });
    if (ignoreSearch) return ignoreSearch;
    if (request.mode === 'navigate') {
      const fallbackUrl = pathname.includes('/wiki/') ? './wiki/index.html' : './index.html';
      const fb = await cache.match(fallbackUrl, { ignoreSearch: true });
      if (fb) return fb;
    }
    throw e;
  }
}

// 🖼️ 靜態怪物／特效／圖示圖檔採 Cache-First（命中即 0ms 回傳、不發多餘背景重連請求，
//    獨立存於 Cache Storage，完全不佔用 localStorage 5MB 角色存檔空間；上限 10,000 張＋節流淘汰，
//    避免首次進圖大量抓圖時每張都全表掃描 cache.keys() 造成卡頓）。
async function handleAssetCacheFirst(request, event) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;

  try {
    const res = await fetch(request);
    if (res && res.ok && res.type === 'basic') {
      const copy = res.clone();
      const saveTask = cache.put(request, copy)
        .then(() => scheduleAssetTrim(event))
        .catch(() => {});
      if (event && typeof event.waitUntil === 'function') event.waitUntil(saveTask);
    }
    return res;
  } catch (e) {
    return new Response('', { status: 504, statusText: 'Offline Asset Miss' });
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js') || url.pathname === '/sw.js') return;
  if (url.pathname.endsWith('/version.json')) return;   // 🔎 版本檔永不進 SW 快取，永遠直連取得最新資訊
  if (url.pathname.endsWith('/safe-repair.html')) {
    event.respondWith(handleNetworkFirst(req, url.pathname));
    return;
  }

  if (isAssetPath(url.pathname)) {
    event.respondWith(handleAssetCacheFirst(req, event));
    return;
  }
  if (isVersionedCodeRequest(req, url)) {
    event.respondWith(handleVersionedCacheFirst(req, url, event));
    return;
  }
  if (isCodeOrDocPath(req, url.pathname)) {
    event.respondWith(handleNetworkFirst(req, url.pathname));
  }
});
