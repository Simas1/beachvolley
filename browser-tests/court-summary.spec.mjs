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

test('a short player list explains how many more players are needed', async ({page}) => {
  await page.goto('/');
  const names = page.locator('#names');
  const hint = page.locator('#roster-count');
  await names.fill('Simas\nTomas');
  await page.locator('#setup .primary').click();
  await expect(hint).toContainText('Add 2 more players to start. Doubles needs 4 players.');
  await expect(names).toBeFocused();
  await expect(page.locator('#error')).toBeEmpty();
  await page.locator('#lang').click();
  await expect(hint).toContainText('Pridėkite dar 2 žaidėjus.');
  await names.fill('Simas\nTomas\nMarius');
  await expect(hint).toContainText('Pridėkite dar 1 žaidėją.');
  await names.fill('Simas\nTomas\nMarius\nEdgaras');
  await expect(hint).not.toContainText('Pridėkite');
  await page.locator('#setup .primary').click();
  await expect(page.locator('[data-tab=matches]')).toBeVisible();
});
