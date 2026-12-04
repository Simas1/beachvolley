import {test, expect} from '@playwright/test';

test('setup summarizes occupied courts and resting players in both languages', async ({page}) => {
  await page.goto('/');
  await page.locator('#names').fill(Array.from({length: 10}, (_, i) => 'Player ' + (i + 1)).join('\n'));
  const summary = page.locator('#court-preview');
  await expect(summary).toHaveText('1 court in use · 6 players resting');
  await page.locator('#courts').selectOption('2');
  await expect(summary).toHaveText('2 courts in use · 2 players resting');
  await page.locator('#lang').click();
  await expect(summary).toHaveText('Naudojama: 2 aikštelės · Ilsisi: 2 žaidėjai');
  await page.locator('#courts').selectOption('1');
  await expect(summary).toHaveText('Naudojama: 1 aikštelė · Ilsisi: 6 žaidėjai');
});
