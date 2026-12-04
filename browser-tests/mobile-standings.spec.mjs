import {test, expect} from '@playwright/test';

for (const width of [390, 720]) {
  test('standings keep names and headers on one line at width ' + width, async ({page}) => {
    await page.setViewportSize({width, height: 844});
    await page.goto('/');
    await page.locator('#names').fill('Darius Labai Ilga Pavardė Su Keliomis Dalimis\nSimas\nPaulius\nTomas');
    await page.locator('#setup .primary').click();
    await page.locator('[data-tab=standings]').click();

    const board = page.locator('.board');
    const lineCounts = await board.locator('th, td:nth-child(2)').evaluateAll(cells => cells.map(cell => {
      const range = document.createRange();
      range.selectNodeContents(cell);
      return range.getClientRects().length;
    }));
    expect(lineCounts.length).toBeGreaterThan(4);
    expect(lineCounts.every(count => count === 1)).toBe(true);
    const lastColumnVisible = await board.evaluate(container => {
      container.scrollLeft = container.scrollWidth;
      const last = container.querySelector('thead th:last-child');
      return container.scrollLeft > 0 && last.getBoundingClientRect().right <= container.getBoundingClientRect().right + 1;
    });
    expect(lastColumnVisible).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
