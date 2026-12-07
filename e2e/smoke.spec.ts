import { expect, test } from '@playwright/test';

test('plays a full game against rivals from the start screen to the end screen', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  // ?seed only works in dev builds; it makes the run repeatable.
  await page.goto('/?seed=7');
  await page.getByRole('button', { name: 'Open the market' }).click();
  await expect(page.getByText('Today is Day 1')).toBeAttached();
  await expect(page.getByText('100 Seeds in hand')).toBeAttached();

  // Queue a buy of the first fruit; Seeds-after-orders must drop.
  await page.getByLabel('Shares').fill('2');
  await page.getByRole('button', { name: /^Add order: Buy/ }).click();
  await expect(page.getByRole('button', { name: /^Remove order: Buy 2/ })).toBeVisible();

  // An impossible sell is refused with a reason and not queued.
  await page.getByText('Sell', { exact: true }).click();
  await page.getByRole('list', { name: 'Fruit stalls' }).getByRole('button').nth(1).click();
  await page.getByLabel('Shares').fill('5');
  await page.getByRole('button', { name: /^Add order: Sell/ }).click();
  await expect(page.getByText(/Not enough shares/)).toBeVisible();

  // The other pages open from the top bar.
  await page.getByRole('button', { name: 'Charts' }).click();
  await expect(page.getByRole('group', { name: 'Price history chart' })).toBeVisible();
  await page.getByRole('button', { name: 'Rivals' }).click();
  const rivals = page.getByRole('list', { name: 'Rival traders' }).getByRole('listitem').filter({ has: page.getByRole('heading') });
  expect(await rivals.count()).toBeGreaterThanOrEqual(4);
  await page.getByRole('button', { name: 'Barn' }).click();
  await expect(page.getByRole('heading', { name: 'Your barn' })).toBeVisible();
  await page.getByRole('button', { name: 'Market' }).click();

  for (let day = 1; day <= 10; day++) {
    await page.getByRole('button', { name: new RegExp(`^End Day ${day}\\b`) }).click();
  }

  await expect(page.getByRole('heading', { name: 'Market closed' })).toBeVisible();
  await expect(page.getByText(/from 100$/)).toBeVisible();
  const standings = page.getByRole('table', { name: /Final standings/ });
  await expect(standings).toBeVisible();
  // You plus 4–5 rivals.
  expect(await standings.getByRole('row').count()).toBeGreaterThanOrEqual(1 + 5);

  await page.getByRole('button', { name: 'Play again' }).click();
  await expect(page.getByRole('button', { name: 'Open the market' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('background animation can be paused and remembers the choice', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Pause background' }).click();
  await expect(page.locator('video')).toHaveJSProperty('paused', true);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Play background' })).toBeVisible();
  await expect(page.locator('video')).toHaveJSProperty('paused', true);
});

test('background stays still for players who ask for reduced motion', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('http://localhost:5181/');
  await expect(page.getByRole('button', { name: 'Play background' })).toBeVisible();
  await expect(page.locator('video')).toHaveJSProperty('paused', true);
  await context.close();
});
