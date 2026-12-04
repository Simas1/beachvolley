import {test, expect} from '@playwright/test';
import {create, startPlayoff} from '../docs/engine.mjs';

const names = ['Simas','Tomas','Darius','Marius','Ieva','Ona','Jonas','Asta'];
const formats = ['Monster-DYP','Whist','Round Robin','Rounds','Swiss System','Last One Standing','Elimination','Double Elimination','Direct Playoffs','Lord Have Mercy'];

for (const format of formats) {
  test(format + ' shows saved match contributions in Progress', async ({page}) => {
    const playoff = ['Direct Playoffs','Lord Have Mercy'].includes(format);
    let game = create({format: playoff ? 'Monster-DYP' : format, names, title:'Test', rounds:1, courts:2, target:21, shuffle:false});
    if (playoff) {
      for (const match of game.rounds[0].matches) match.score = [21,18];
      game = startPlayoff(game,format);
    }
    const match = game.rounds[0].matches[0];
    match.score = [16,21];
    game.rounds[0].matches[1].draftScore = [7,9];
    await page.addInitScript(game => sessionStorage.setItem('beachvolley.session.v1', JSON.stringify(game)), game);
    await page.goto('/');
    await page.locator('[data-tab=overview]').click();
    for (const lt of [false,true]) {
      if (lt) await page.locator('#lang').click();
      const details = page.locator('.match-details');
      await expect(details).toHaveCount(1);
      const summary = details.locator('summary');
      await expect(summary).toHaveText(lt ? 'Šių rungtynių taškai' : 'Points from this match');
      await summary.click();
      const rows = details.locator('p');
      for (const [i,side] of match.sides.entries()) {
        const row = rows.nth(i);
        await expect(row.locator('b')).toHaveText(side.map(id => game.names[id]).join(' / '));
        await expect(row).toContainText((lt ? 'Tšk.' : 'Pts') + (i ? ' +2' : ' 0'));
        await expect(row).toContainText('+/− ' + (i ? '+5' : '−5'));
        if (side.length > 1) await expect(row).toContainText(lt ? 'Kiekvienam žaidėjui' : 'Each player');
      }
      if (format==='Monster-DYP') await expect(details).toContainText('ØBH');
      if (format==='Swiss System') await expect(details).toContainText('BH₂');
      if (format==='Last One Standing') await expect(rows.first()).toContainText(lt ? 'Prarasta 1 gyvybė' : 'Lost 1 life');
      if (format==='Double Elimination') await expect(rows.first()).toContainText(lt ? 'apatiniame tinklelyje' : 'lower bracket');
      if (format==='Direct Playoffs') await expect(rows.last()).toContainText(lt ? 'Užimta vieta · 1' : 'Place earned · 1');
      if (['Elimination','Lord Have Mercy'].includes(format)) await expect(rows.last()).toContainText(lt ? 'Toliau žais rungtynėse' : 'Advance to match');
      await expect(page.locator('#info')).toBeHidden();
    }
    if (playoff) {
      await page.locator('[data-stage="1"]').click();
      await expect(page.locator('.match-details')).toHaveCount(2);
      await expect(page.locator('[data-edit-match]')).toHaveCount(0);
    }
  });
}

test('saving and correcting a score updates the match breakdown', async ({page}) => {
  await page.goto('/');
  await page.locator('#names').fill(names.slice(0,4).join('\n'));
  await page.locator('#setup .primary').click();
  const form = page.locator('form[data-score]').first();
  await form.locator('input').nth(0).fill('21');
  await form.locator('input').nth(1).fill('16');
  await page.locator('[data-tab=overview]').click();
  await expect(page.locator('.match-details')).toHaveCount(0);
  await page.locator('[data-tab=matches]').click();
  await form.locator('[type=submit]').click();
  await page.locator('[data-tab=overview]').click();
  const details = page.locator('.match-details');
  await details.locator('summary').click();
  await expect(details.locator('p').first()).toContainText('Pts +2 · +/− +5');
  await page.locator('[data-edit-match]').click();
  const editor = page.locator('dialog form');
  await editor.locator('input').nth(0).fill('17');
  await editor.locator('input').nth(1).fill('21');
  await editor.locator('[type=submit]').click();
  await details.locator('summary').click();
  await expect(details.locator('p').first()).toContainText('Pts 0 · +/− −4');
  await page.locator('[data-tab=standings]').click();
  await page.getByText('What are ØP* and ØBH?').click();
  await expect(page.getByText(/An asterisk beside your value/)).toBeVisible();
});
