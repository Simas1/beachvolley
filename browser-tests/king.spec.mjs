import {test,expect} from '@playwright/test';

for(const lang of ['en','lt']){
  test('King of the Court can be scored, resumed and finished in '+lang,async({page})=>{
    await page.goto('/');
    if(lang==='lt')await page.locator('#lang').click();
    await page.locator('[data-format="King of the Court"]').click();
    await page.locator('#names').fill('Simas\nTomas\nJonas\nDarius\nIeva\nOna');
    await page.locator('#shuffle').uncheck();
    await page.locator('#kingTarget').fill('2');
    await page.locator('#setup .primary').click();
    const action=id=>page.locator('[data-king="'+id+'"]');
    await action('start').click();
    await action('challenger').click();
    await expect(action('king')).toContainText('Jonas / Darius');
    await action('king').click();
    await page.reload();
    await expect(action('king')).toContainText('Jonas / Darius');
    await page.locator('[data-tab=overview]').click();
    await expect(page.locator('tbody tr').first()).toContainText('Jonas / Darius');
    await page.locator('[data-tab=matches]').click();
    await action('king').click();
    await page.locator('[data-tab=standings]').click();
    await expect(page.locator('.meta')).toContainText('🏆');
    await expect(page.locator('.meta')).toContainText('Jonas / Darius');
    await page.locator('#help').click();
    await expect(page.locator('#manual-format')).toHaveValue('King of the Court');
    await expect(page.locator('#manual-rules')).toContainText(lang==='en'?'longest scoring streak':'taškų serija');
  });
}

test('a five-pair heat keeps the clock across reloads and advances through timed rounds',async({page})=>{
  await page.clock.install();
  await page.goto('/');
  await page.locator('[data-format="King of the Court"]').click();
  await page.locator('#names').fill(Array.from({length:10},(_,i)=>'Player '+(i+1)).join('\n'));
  await page.locator('#kingMinutes').fill('1');
  await page.locator('#setup .primary').click();
  const action=id=>page.locator('[data-king="'+id+'"]');
  for(let i=0;i<3;i++){
    await action('start').click();
    await action('king').click();
    await page.clock.fastForward(61000);
    if(i===0)await page.reload();
    await expect(action('finish')).toBeVisible();
    if(i===1)await action('challenger').click();
    else await action('finish').click();
    if(i<2)await action('next').click();
  }
  await expect(page.getByText('First place',{exact:false})).toBeVisible();
  await page.locator('[data-tab=standings]').click();
  await expect(page.locator('tbody tr')).toHaveCount(5);
});
