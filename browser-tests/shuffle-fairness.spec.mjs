import {test, expect} from '@playwright/test';

const players=['Paulius','Marius','Sarunas','Arta','Ernestas','Donatas','Nerijus','Simonas','Arturas','Edgaras','Erika','Darius'];
async function start(page,n){
  await page.clock.install({time:new Date('2026-06-21T11:00:00Z')});
  await page.goto('/');
  await page.locator('#names').fill(players.slice(0,n).join('\n'));
  await page.locator('#shuffle').uncheck();
  await page.locator('#minutes').fill('10');
  if(n===12)await page.locator('#courts').selectOption('2');
  else await page.locator('#rounds').fill('4');
  await page.clock.pauseAt(new Date('2026-06-21T11:01:00Z'));
  await page.locator('#setup .primary').click();
}
async function score(page){
  const form=page.locator('form[data-score]').first();
  await form.locator('input').first().fill('21');
  await form.locator('button[type=submit]').click();
}
test('12 players and 2 courts show next pairs only on a free court, with timers and roster suggestions',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await start(page,12);
  await expect(page.locator('.court-box .clock')).toHaveText(['00:00','00:00']);
  await expect(page.locator('.get-ready, .next-pairs')).toHaveCount(0);
  await page.clock.fastForward(8*60000);
  await score(page);
  await expect(page.locator('.get-ready')).toHaveCount(0);
  const freeCourt=page.locator('.court-box').filter({has:page.locator('[data-start]')});
  await expect(freeCourt.locator('.next-pairs')).toContainText('Ernestas / Donatas');
  await expect(freeCourt.locator('.next-pairs')).toContainText('Erika / Darius');
  await page.locator('[data-start]').first().click();
  await page.clock.fastForward(60000);
  await page.reload();
  await expect(page.locator('.court-box .clock')).toHaveText(['01:00','09:00']);
  await page.getByRole('button',{name:'Manage players'}).click();
  await page.locator('#member').selectOption('9');
  await page.locator('#status-choice').selectOption('removed');
  await page.locator('#apply').click();
  await expect(page.locator('.coverage')).toContainText('Suggested extra rounds');
  await page.locator('[data-tab=overview]').click();
  await expect(page.locator('.ov-card.finished')).toContainText('08:00');
  const summary=page.locator('.fairness');
  await expect(summary.locator('.player-stats')).toHaveCount(12);
  await expect(summary).toContainText('Withdrawn');
  await summary.locator('summary').first().click();
  await expect(summary.locator('details[open]')).toContainText('Yet to partner with');
  await expect(summary.locator('details[open] p').last()).not.toContainText('Edgaras');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.locator('#lang').click();
  await expect(summary).toContainText('Žaidimo balansas');
  await expect(summary).toContainText('Poilsio laikas');
  await page.locator('.coverage button').click();
  await expect(page.locator('.coverage')).toHaveCount(0);
  await page.locator('[data-tab=matches]').click();
  await expect(page.locator('.get-ready, .next-pairs')).toHaveCount(0);
  await expect(page.locator('.court-box .clock')).toHaveText(['01:00','09:00']);
});

test('a short break shows a countdown and gaps accumulate only between matches',async({page})=>{
  await start(page,4);
  for(let n=0;n<3;n++){
    if(n){
      await page.clock.fastForward(60000);
      await page.locator('[data-start]').click();
    }
    await page.clock.fastForward(10*60000);
    await score(page);
  }
  await expect(page.locator('.rest-warning')).toContainText('05:00');
  await page.clock.fastForward(5*60000);
  await expect(page.locator('.rest-warning')).toBeHidden();
  await page.locator('[data-tab=overview]').click();
  const stats=page.locator('.player-stats summary').first();
  await expect(stats).toContainText('30:00');
  await expect(stats).toContainText('02:00');
  await page.locator('[data-edit-match]').first().click();
  await page.locator('dialog input').nth(1).fill('12');
  await page.locator('dialog button[type=submit]').click();
  await expect(stats).toContainText('30:00');
});

test('after six games Edgaras leaves, the organizer can finish the two-court schedule and cover all partners',async({page})=>{
  await page.addInitScript(()=>{
    let seed=42;
    Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
  });
  await start(page,12);
  let played=0,withdrawn=false;
  async function finish(){
    for(let i=0;i<45;i++){
      const ready=page.locator('[data-start]');
      while(await ready.count())await ready.first().click();
      const forms=page.locator('form[data-score]');
      if(!await forms.count())return;
      const live=await forms.allTextContents();
      if(withdrawn)expect(live.join(' ')).not.toContain('Edgaras');
      await page.clock.fastForward(5*60000);
      await score(page);
      if(live[0].includes('Edgaras')&&++played===6){
        await page.getByRole('button',{name:'Manage players'}).click();
        await page.locator('#member').selectOption('9');
        await page.locator('#status-choice').selectOption('removed');
        await page.locator('#apply').click();
        withdrawn=true;
      }
    }
    throw Error('Tournament did not finish');
  }
  await finish();
  expect(withdrawn).toBe(true);
  await page.locator('[data-tab=overview]').click();
  await expect(page.locator('.ov-games .ov-card:not(.finished)')).toHaveCount(0);
  await expect(page.locator('.player-stats summary').nth(9)).toContainText('Played6');
  await expect(page.locator('.player-stats summary span:nth-child(4)')).toHaveText(Array(12).fill('Repeated0'));
  await page.locator('.coverage button').click();
  await page.locator('[data-tab=matches]').click();
  await finish();
  await page.locator('[data-tab=overview]').click();
  await expect(page.locator('.fairness .meta')).toContainText('55 / 55');
});
