import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { collection, finalTrials } from '../src/content/collection';
import type { Proverb } from '../src/systems/content';
import { exportSave, initialSave, SAVE_KEY, type GameSave } from '../src/systems/save';
import { isWalkable, MAPS, type Position, type WorldTarget } from '../src/world/maps';

const proverbs: Proverb[] = JSON.parse(readFileSync(new URL('../src/content/proverbs.json', import.meta.url), 'utf8'));
const entry = (id: string) => proverbs.find((proverb) => proverb.id === id)!;
const overview = (page: Page) => page.getByRole('progressbar', { name: 'Colección de refranes' });
const currentScene = (page: Page) => page.locator('dialog[open]').last();
const targetNamed = (map: string, id: string) => MAPS[map].targets.find((target) => target.id === id)!;

async function start(page: Page) {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'El mundo de los refranes' })).toBeVisible();
}

function saved(page: Page): Promise<GameSave> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), SAVE_KEY);
}

async function choose(page: Page, id: string) {
  await expect(page.getByRole('dialog', { name: 'Elige tu primer refrán' })).toBeVisible();
  await expect(page.locator('.starter-card')).toHaveCount(3);
  await currentScene(page).getByRole('button', { name: `Elegir ${entry(id).expression}`, exact: true }).click();
  await currentScene(page).getByRole('button', { name: 'Continuar', exact: true }).click();
}

async function observe(page: Page) {
  await expect(page.getByRole('dialog', { name: 'Observar conversación' })).toBeVisible();
  for (const _ of [0, 1, 2]) {
    const next = currentScene(page).getByRole('button', { name: 'Seguir escuchando' });
    if (!(await next.isVisible())) break;
    await next.click();
  }
  await currentScene(page).getByRole('button', { name: 'Guardar refrán' }).click();
  await currentScene(page).getByRole('button', { name: 'Continuar', exact: true }).click();
}

async function offer(page: Page, id: string) {
  const dialog = currentScene(page);
  await dialog.getByRole('button', { name: 'Usar un refrán' }).click();
  await dialog.getByRole('button', { name: entry(id).expression, exact: true }).click();
  await dialog.getByRole('button', { name: 'Decir refrán' }).click();
}

const moves = [['ArrowUp', 0, -1], ['ArrowDown', 0, 1], ['ArrowLeft', -1, 0], ['ArrowRight', 1, 0]] as const;
type Move = typeof moves[number];
const faces = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' } as const;

function wayTo(position: Position, destination: WorldTarget, finalBossVisible: boolean): Move[] {
  const map = MAPS[position.map];
  const queue = [{ x: position.x, y: position.y, path: [] as Move[] }];
  const visited = new Set<string>();
  for (const point of queue) {
    const key = `${point.x},${point.y}`;
    if (visited.has(key)) continue;
    visited.add(key);
    if (point.x === destination.x && point.y === destination.y) return point.path;
    if (!destination.auto && Math.abs(point.x - destination.x) + Math.abs(point.y - destination.y) === 1) {
      const final = moves.find(([, dx, dy]) => point.x + dx === destination.x && point.y + dy === destination.y);
      if (final) return [...point.path, final];
    }
    for (const move of moves) {
      const [, dx, dy] = move;
      const x = point.x + dx;
      const y = point.y + dy;
      if (isWalkable(map, x, y, { finalBossVisible }) && !map.targets.some((target) => target.auto && target !== destination && target.x === x && target.y === y)) {
        queue.push({ x, y, path: [...point.path, move] });
      }
    }
  }
  throw new Error(`Unreachable: ${destination.id}`);
}

async function approach(page: Page, target: WorldTarget, finalBossVisible = false) {
  const position = (await saved(page)).position;
  const path = wayTo(position, target, finalBossVisible);
  const area = page.locator('.game-window');
  let { x, y } = position;
  for (const [key, dx, dy] of path) {
    await page.keyboard.press(key);
    x += dx;
    y += dy;
    if (x === target.x && y === target.y) break;
    await expect(area).toHaveAttribute('data-x', String(x));
    await expect(area).toHaveAttribute('data-y', String(y));
  }
  if (target.auto) await expect(area).toHaveAttribute('data-map', target.to!.map);
  else {
    await expect.poll(async () => (await saved(page)).position.facing).toBe(path.length ? faces[path.at(-1)![0]] : position.facing);
    await page.keyboard.press('e');
    await expect(currentScene(page)).toBeVisible();
  }
}

test('observes a conversation, disengages after a wrong saying, and earns a new saying at the shop', async ({ page }) => {
  test.setTimeout(65_000);
  await start(page);
  await page.keyboard.press('e');
  await choose(page, 'tiempos');
  await expect(overview(page)).toHaveAttribute('aria-valuenow', '1');
  await approach(page, targetNamed('alba', 'alba-observe'));
  await observe(page);
  expect((await saved(page)).collection?.proverbs).toEqual(['tiempos', 'escribano']);
  const shop = MAPS.alba.targets.find((target) => target.to?.map === 'alba-tienda')!;
  await approach(page, shop);
  const host = targetNamed('alba-tienda', 'alba-shop');
  await approach(page, host);
  await offer(page, 'escribano');
  await expect(page.getByRole('dialog', { name: 'Refrán fuera de lugar' })).toBeVisible();
  await expect(currentScene(page).getByText('¿?', { exact: true })).toBeVisible();
  await currentScene(page).getByRole('button', { name: 'Retirarse' }).click();
  expect((await saved(page)).collection?.proverbs).toEqual(['tiempos', 'escribano']);

  await page.keyboard.press('e');
  await offer(page, 'tiempos');
  await expect(currentScene(page).getByRole('heading', { name: entry('gallo').expression })).toBeVisible();
  await currentScene(page).getByRole('button', { name: 'Continuar', exact: true }).click();
  await expect(overview(page)).toHaveAttribute('aria-valuenow', '3');
  expect((await saved(page)).collection?.proverbs).toEqual(['tiempos', 'escribano', 'gallo']);
});

for (const [index, viewport] of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 430, height: 932 }].entries()) {
  test.describe(`portrait ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    test('chooses a starter, moves with the D-pad, and opens the saved purse', async ({ page }) => {
      await start(page);
      const a = page.getByRole('button', { name: 'A · Interactuar' });
      const left = page.getByRole('button', { name: 'Izquierda' });
      const area = page.locator('.game-window');
      await expect(a).toBeInViewport();
      await expect(left).toBeInViewport();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
      await left.tap();
      await expect(area).toHaveAttribute('data-x', '16');
      await page.getByRole('button', { name: 'Derecha' }).tap();
      await expect(area).toHaveAttribute('data-x', '17');
      await a.tap();
      const id = ['escribano', 'manana', 'tiempos'][index];
      await choose(page, id);
      await page.getByRole('button', { name: 'B · Bolsa de refranes' }).tap();
      await expect(page.getByRole('dialog', { name: 'Bolsa de refranes' }).getByRole('button', { name: entry(id).expression, exact: true })).toBeVisible();
      expect((await saved(page)).collection?.starter).toBe(id);
    });
  });
}

test('restores an exported collection and plays character recordings offline over a repository path', async ({ page, context }) => {
  test.setTimeout(65_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const Original = window.Audio;
    window.Audio = new Proxy(Original, {
      construct(target, args) {
        const clip = Reflect.construct(target, args) as HTMLAudioElement;
        clip.addEventListener('playing', () => {
          document.documentElement.dataset.playingVoice = clip.currentSrc;
        });
        return clip;
      },
    });
  });
  await start(page);
  await page.keyboard.press('e');
  await expect.poll(() => page.locator('html').getAttribute('data-playing-voice')).toMatch(/\/field-guide\/voices\/d226f044\.mp3$/);
  const mentorClip = (await page.locator('html').getAttribute('data-playing-voice'))!;
  await choose(page, 'manana');

  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Voz de Inés' }).click();
  await expect.poll(() => page.locator('html').getAttribute('data-playing-voice')).toBe(mentorClip);
  await page.getByRole('button', { name: 'Voz de don Acacio' }).click();
  await expect.poll(() => page.locator('html').getAttribute('data-playing-voice')).toMatch(/\/field-guide\/voices\/8516853a\.mp3$/);
  await page.getByLabel('Idioma').selectOption('intermediate');
  const downloadPending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar partida' }).click();
  const archive = await (await downloadPending).path();
  if (!archive) throw new Error('Missing exported save');
  await page.getByLabel('Idioma').selectOption('immersion');
  await page.locator('input[type=file]').setInputFiles(archive);
  await page.getByRole('button', { name: 'Restaurar', exact: true }).click();
  expect((await saved(page)).settings.language).toBe('intermediate');

  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise<void>((resolve) => navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true }));
  });
  await context.setOffline(true);
  await page.reload();
  await expect(overview(page)).toHaveAttribute('aria-valuenow', '1');
  const slice = await page.evaluate(async (url) => {
    const response = await fetch(url, { headers: { Range: 'bytes=0-127' } });
    return { status: response.status, length: (await response.arrayBuffer()).byteLength };
  }, mentorClip);
  expect(slice).toEqual({ status: 206, length: 128 });
  await page.keyboard.press('e');
  await currentScene(page).getByRole('button', { name: 'Escuchar diálogo' }).click();
  await expect.poll(() => page.locator('html').getAttribute('data-playing-voice')).toMatch(/\/voices\/[a-f0-9]+\.mp3$/);
  expect(errors).toEqual([]);
});

test.describe('recorded lines during a media failure', () => {
  test.use({ serviceWorkers: 'block' });

  test('reports a failed dialogue recording and still plays the same take on retry', async ({ page }) => {
    await page.addInitScript(() => {
      const voice = { name: 'Device voice', voiceURI: 'test', lang: 'es-MX', localService: true, default: true };
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: class {} });
      Object.defineProperty(window, 'speechSynthesis', { value: {
        getVoices: () => [voice],
        speak: () => { document.documentElement.dataset.deviceVoiceUsed = 'true'; },
        cancel: () => {},
      } });
      const Original = window.Audio;
      window.Audio = new Proxy(Original, {
        construct(target, args) {
          const clip = Reflect.construct(target, args) as HTMLAudioElement;
          clip.addEventListener('playing', () => { document.documentElement.dataset.playingVoice = clip.currentSrc; });
          return clip;
        },
      });
    });
    const recording = '**/voices/d226f044.mp3';
    await page.route(recording, (route) => route.abort());
    await start(page);
    await page.keyboard.press('e');
    await expect(currentScene(page).getByRole('status')).toContainText('No se pudo reproducir la grabación');
    await expect(page.locator('html')).not.toHaveAttribute('data-device-voice-used', 'true');

    await page.unroute(recording);
    await currentScene(page).getByRole('button', { name: 'Escuchar diálogo' }).click();
    await expect.poll(() => page.locator('html').getAttribute('data-playing-voice')).toMatch(/\/voices\/d226f044\.mp3$/);
    await expect(currentScene(page).getByRole('status')).toHaveCount(0);
  });
});

test('finds the final saying, unlocks Don Acacio, and beats him using the full purse', async ({ page }) => {
  test.setTimeout(80_000);
  const missing = 'garibay';
  const boss = targetNamed('castillo', 'castillo-master');
  const before: GameSave = {
    ...initialSave(), started: true, discovered: ['alba', 'castillo'],
    position: { map: 'castillo', x: boss.x, y: boss.y, facing: 'down' },
    collection: { starter: 'tiempos', proverbs: proverbs.filter(({ id }) => id !== missing).map(({ id }) => id) },
  };
  await page.addInitScript(({ key, content }) => localStorage.setItem(key, content), { key: SAVE_KEY, content: exportSave(before) });
  await start(page);
  await expect(overview(page)).toHaveAttribute('aria-valuenow', '42');
  await expect(page.locator('.game-window')).toHaveAttribute('data-x', String(boss.x));
  await expect(page.locator('.game-window')).toHaveAttribute('data-y', String(boss.y));
  await page.keyboard.press('e');
  await expect(page.getByRole('heading', { name: 'Don Acacio' })).toHaveCount(0);

  const source = collection.find((item) => item.proverb === missing)!;
  await approach(page, targetNamed('castillo', source.target));
  await observe(page);
  await expect(overview(page)).toHaveAttribute('aria-valuenow', '43');
  await approach(page, boss, true);
  await currentScene(page).getByRole('button', { name: 'Aceptar el desafío' }).click();
  for (let index = 0; index < 6; index += 1) {
    const dialog = currentScene(page);
    await expect(dialog.locator('.purse-option')).toHaveCount(43);
    const prompt = await dialog.locator('.boss-scenario p').first().textContent();
    const trial = finalTrials.find((candidate) => candidate.prompt.es === prompt)!;
    expect(trial).toBeTruthy();
    await dialog.getByRole('textbox', { name: 'Buscar en la bolsa' }).fill(entry(trial.answer).expression);
    await dialog.getByRole('button', { name: entry(trial.answer).expression, exact: true }).click();
    await dialog.getByRole('button', { name: 'Decir refrán' }).click();
    await expect(dialog.getByText('Bien dicho')).toBeVisible();
    await dialog.getByRole('button', { name: 'Continuar', exact: true }).click();
  }
  await expect(currentScene(page).getByRole('heading', { name: 'Maestría refranera' })).toBeVisible();
  expect((await saved(page)).finished).toBe(true);
});
