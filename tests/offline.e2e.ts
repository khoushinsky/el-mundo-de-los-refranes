import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { expect, test } from '@playwright/test';

test('an installed worker serves current online HTML and its complete cached release offline', async ({ page, context }) => {
  const sw = (await readFile(new URL('../dist/sw.js', import.meta.url), 'utf8'))
    .replace(/const assets = \[[^\n]+\];/, 'const assets = ["./index.html"];');
  let version = 1;
  const server = createServer((request, response) => {
    if (request.url === '/refranes/sw.js') {
      response.writeHead(200, { 'Content-Type': 'text/javascript' }).end(sw);
    } else if (request.url === '/refranes/' || request.url === '/refranes/index.html') {
      response.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-cache' })
        .end(`<!doctype html><h1>Release ${version}</h1><script>navigator.serviceWorker.register('./sw.js');</script>`);
    } else response.writeHead(404).end();
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('HTTP fixture did not start');
    await page.goto(`http://127.0.0.1:${address.port}/refranes/`);
    await expect(page.getByRole('heading', { name: 'Release 1' })).toBeVisible();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    version = 2;
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Release 2' })).toBeVisible();

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Release 1' })).toBeVisible();
  } finally {
    await page.close();
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
