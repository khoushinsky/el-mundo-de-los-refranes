import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

async function filesUnder(dir) {
  const groups = await Promise.all((await readdir(dir, { withFileTypes: true })).map((entry) => {
    const name = join(dir, entry.name);
    return entry.isDirectory() ? filesUnder(name) : name;
  }));
  return groups.flat();
}

const files = (await filesUnder('dist')).filter((name) => !name.endsWith('/sw.js') && !name.endsWith('/.nojekyll')).sort();
const version = createHash('sha256');
for (const file of files) version.update(await readFile(file));
const assets = files.map((name) => './' + name.slice('dist/'.length));
await writeFile('dist/sw.js', `
const prefix = 'refranes-' + self.registration.scope + '-';
const cacheName = prefix + '${version.digest('hex').slice(0, 14)}';
const index = new URL('./index.html', self.registration.scope).href;
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then(async (cache) => {
    const assets = ${JSON.stringify(assets)};
    for (let offset = 0; offset < assets.length; offset += 32) {
      await cache.addAll(assets.slice(offset, offset + 32));
    }
    await self.skipWaiting();
  }));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys
    .filter((key) => key.startsWith(prefix) && key !== cacheName)
    .map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith(caches.open(cacheName).then(async (cache) => {
    if (event.request.mode === 'navigate') {
      // Use the latest release online without replacing the fully precached offline copy.
      try {
        const latest = await fetch(event.request, { cache: 'no-cache' });
        if (latest.ok) return latest;
        return (await cache.match(index)) || latest;
      } catch (error) {
        const offline = await cache.match(index);
        if (offline) return offline;
        throw error;
      }
    }
    // Static assets have a single representation across same-origin request modes.
    const cached = await cache.match(event.request.url, { ignoreVary: true });
    if (!cached) return fetch(event.request);
    const range = event.request.headers.get('range');
    if (!range || !new URL(event.request.url).pathname.endsWith('.mp3')) return cached;

    // Safari and other media engines can request an initial slice of an MP3.
    const match = /^bytes=(\\d*)-(\\d*)$/.exec(range);
    const data = await cached.arrayBuffer();
    const start = match?.[1] ? Number(match[1]) : Math.max(0, data.byteLength - Number(match?.[2]));
    const end = match?.[1] && match[2] ? Math.min(data.byteLength - 1, Number(match[2])) : data.byteLength - 1;
    if (!match || !Number.isSafeInteger(start) || start > end) {
      return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + data.byteLength } });
    }
    return new Response(data.slice(start, end + 1), { status: 206, headers: {
      'Accept-Ranges': 'bytes',
      'Content-Length': String(end - start + 1),
      'Content-Range': 'bytes ' + start + '-' + end + '/' + data.byteLength,
      'Content-Type': cached.headers.get('Content-Type') || 'audio/mpeg',
    } });
  }));
});
`.trimStart());
