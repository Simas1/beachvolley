import {test, expect} from '@playwright/test';

test('phone standings keep names on one line and scroll to the last column', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('/');
  await page.locator('#names').fill('Darius\nSimas\nPaulius\nTomas');
  await page.locator('#setup .primary').click();
  await page.locator('[data-tab=standings]').click();

  const board = page.locator('.board');
  const name = board.getByRole('cell', {name: 'Paulius', exact: true});
  expect(await name.evaluate(cell => {
    const range = document.createRange();
    range.selectNodeContents(cell);
    return range.getClientRects().length;
  })).toBe(1);
  const lastColumnVisible = await board.evaluate(container => {
    container.scrollLeft = container.scrollWidth;
    const last = container.querySelector('thead th:last-child');
    return container.scrollLeft > 0 && last.getBoundingClientRect().right <= container.getBoundingClientRect().right + 1;
  });
  expect(lastColumnVisible).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
