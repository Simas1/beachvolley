import {test, expect} from '@playwright/test';

const teamOptions = ['Elimination', 'Double Elimination', 'Direct Playoffs'];
const individualOptions = [...teamOptions, 'Lord Have Mercy'];
const scenarios = [
  {format: 'Monster-DYP', title: 'Partner Shuffle', options: individualOptions, early: true},
  {format: 'Whist', title: 'Full Partner Rotation', options: individualOptions, matches: 14},
  {format: 'Round Robin', title: 'Round Robin, full schedule', options: teamOptions, matches: 6},
  {format: 'Round Robin', title: 'Round Robin, chosen rounds', options: teamOptions, early: true, chosenRounds: true},
  {format: 'Swiss System', options: teamOptions, early: true},
  {format: 'Last One Standing', title: 'Last One Standing, rotating'},
  {format: 'Last One Standing', title: 'Last One Standing, fixed', fixed: true},
  {format: 'Elimination'},
  {format: 'Double Elimination'}
];

async function setup(page, scenario, lang = 'en', players = 8) {
  await page.goto('/');
  if (lang === 'lt') await page.locator('#lang').click();
  await page.locator('[data-format="' + scenario.format + '"]').click();
  if (scenario.chosenRounds) await page.locator('#robin-schedule').selectOption('Rounds');
  if (scenario.fixed) await page.locator('#fixed').check();
  await page.locator('#names').fill(Array.from({length: players}, (_, i) => 'Player ' + (i + 1)).join('\n'));
  await page.locator('#courts').selectOption(String(Math.floor(players / 4)));
  if (scenario.minutes) await page.locator('#minutes').fill(String(scenario.minutes));
  if (scenario.extraMinutes) await page.locator('#extraMinutes').fill(String(scenario.extraMinutes));
  if (scenario.format === 'Last One Standing') await page.locator('#lives').fill('1');

  await page.locator('#help').click();
  await expect(page.locator('#manual-format')).toHaveValue(scenario.format);
  const rotationLabels = page.locator('#manual-format optgroup').first().locator('option');
  await expect(rotationLabels).toHaveText(lang === 'en'
    ? ['Partner Shuffle', 'Full Partner Rotation'] : ['Porų burtai', 'Visa porininkų rotacija']);
  const guide = await page.locator('#manual-rules p').last().innerText();
  await page.locator('.close').click();
  await page.locator('#setup .primary').click();
  await expect(page.locator('[data-score]').first()).toBeVisible();
  return guide;
}

async function saveMatch(page) {
  const form = page.locator('form[data-score]').first();
  if (!await form.count()) await page.locator('[data-start]').first().click();
  await form.locator('input').first().fill('21');
  await form.locator('[type=submit]').click();
}

async function checkChoices(page, expected, guide, lang) {
  await expect(page.locator('#start-playoffs')).toBeVisible();
  await expect(page.locator('#start-playoffs')).toBeEnabled();
  const options = page.locator('#playoff-format option');
  expect(await options.evaluateAll(items => items.map(item => item.value))).toEqual(expected);
  const labels = await options.allTextContents();
  const listed = new Intl.ListFormat(lang, {type: 'disjunction'}).format(labels);
  expect(guide).toContain((lang === 'en' ? 'Choose from ' : 'Galimi formatai – ') + listed + '.');
}

for (const lang of ['en', 'lt']) {
  for (const scenario of scenarios) {
    test((scenario.title ?? scenario.format) + ' playoff availability (' + lang + ')', async ({page}) => {
      const guide = await setup(page, scenario, lang);
      const start = page.locator('#start-playoffs');
      await expect(start).toBeHidden();
      await saveMatch(page);
      await expect(start).toBeHidden();

      if (!scenario.options) {
        expect(guide).toMatch(lang === 'en' ? /no playoff stage|already a playoff/ : /Papildomų atkrintamųjų nėra|jau yra atkrintamosios/);
        const done = page.getByText(lang === 'en' ? 'No more matches scheduled.' : 'Daugiau rungtynių nėra.', {exact: true});
        for (let i = 0; !await done.count(); i++) {
          expect(i).toBeLessThan(20);
          await saveMatch(page);
          await expect(start).toBeHidden();
        }
        return;
      }

      // Eight players occupy both courts. The second score closes round one.
      const threshold = scenario.early ? 2 : scenario.matches;
      for (let saved = 1; saved < threshold; saved++) {
        await expect(start).toBeHidden();
        await saveMatch(page);
      }
      await checkChoices(page, scenario.options, guide, lang);
      await expect(page.locator('#playoff-count')).toHaveCount(scenario.options === individualOptions ? 1 : 0);
      if (scenario.early) {
        await page.locator('[data-start]').first().click();
        await expect(start).toBeHidden();
        await saveMatch(page);
        if (scenario.format === 'Monster-DYP') await expect(start).toBeEnabled();
        else await expect(start).toBeHidden();
        await saveMatch(page);
        await checkChoices(page, scenario.options, guide, lang);
      }

      await page.locator('#playoff-format').selectOption('Direct Playoffs');
      await start.click();
      await expect(page.locator('.hero')).toContainText('Direct Playoffs');
      await expect(start).toBeHidden();
      await saveMatch(page);
      await saveMatch(page);
      await expect(start).toBeHidden();
    });
  }
}

for (const lang of ['en', 'lt']) {
  for (const format of ['Monster-DYP', 'Whist']) {
    test(format + ' draws the top six from nine eligible players (' + lang + ')', async ({page}) => {
      const finished = format === 'Whist';
      const guide = await setup(page, {format}, lang, 9);
      for (let i = 0; i < (finished ? 18 : 2); i++) await saveMatch(page);
      const panel = page.locator('.playoff-settings');
      await checkChoices(page, individualOptions, guide, lang);
      const count = page.locator('#playoff-count');
      await expect(count).toHaveValue('8');
      await expect(count.locator('option')).toHaveText([8,6,4].map(n => lang === 'en' ? 'Top '+n+' of 9' : 'Pirmi '+n+' iš 9'));
      await page.locator('[data-info="playoff-count"]').click();
      await expect(page.locator('#info p')).toHaveText(guide.slice(guide.indexOf(lang === 'en' ? 'Choose an even' : 'Pasirinkite lyginį')));
      await page.locator('.close').click();
      await count.selectOption('6');
      await page.locator('[data-tab=standings]').click();
      await expect(count).toHaveValue('6');
      const names = await standingNames(page);
      await expect(page.locator('#playoff-roster')).toContainText(names.slice(0,6).join(', '));
      if (finished) {
        const winners = await page.locator('.board tbody tr')
          .filter({has: page.getByRole('img', {name: lang === 'en' ? 'First place' : 'Pirmoji vieta'})})
          .locator('td:nth-child(2)').allTextContents();
        expect(winners.length).toBeGreaterThan(0);
        const names = winners.map(name => name.replace('🏆', '').trim());
        await expect(panel).toContainText('🏆 ' + new Intl.ListFormat(lang).format(names) + ' ');
      } else {
        await expect(panel).not.toContainText('🏆');
      }
      await page.locator('#start-playoffs').click();
      await expect(page.locator('.hero')).toContainText(lang === 'en' ? '6 players' : '6 žaid.');
      await page.locator('[data-tab=standings]').click();
      expect(await standingNames(page)).toEqual(names.slice(0,6));
      await page.locator('[data-stage="1"]').click();
      expect(await standingNames(page)).toEqual(names);
    });
  }
}

async function standingNames(page) {
  const cells = await page.locator('.board tbody td:nth-child(2)').allTextContents();
  return cells.map(name => name.replace('🏆', '').trim());
}

for (const [format,lang] of [['Monster-DYP','en'],['Swiss System','lt']]) {
  test(format + ' uses playoff minutes in the preview and Progress (' + lang + ')', async ({page}) => {
    await page.setViewportSize({width:375,height:812});
    const guide = await setup(page, {format,minutes:18,extraMinutes:3}, lang);
    const label = lang === 'en' ? 'Minutes per match' : 'Minutės rungtynėms';
    expect(guide).toContain(label);
    await saveMatch(page);
    await saveMatch(page);
    const minutes = page.locator('#playoff-minutes');
    const target = page.locator('#playoff-target');
    const estimate = page.locator('#playoff-estimate');
    const start = page.locator('#start-playoffs');
    await expect(minutes).toHaveAccessibleName(label);
    await expect(minutes).toHaveValue('18');
    await page.locator('[data-info="playoff-minutes"]').click();
    await expect(page.locator('#info p')).toContainText(lang === 'en' ? 'enter 8' : 'įveskite 8');
    await page.locator('.close').click();
    await target.fill('11');
    // Two simultaneous semifinals get the extra three minutes. The final does not.
    await expect(estimate).toContainText('39 min');
    for (const value of ['', '0', '1.5', '241']) {
      await minutes.fill(value);
      await expect(start).toBeDisabled();
      await expect(page.locator('#playoff-minutes-error')).toBeVisible();
      await expect(estimate).toBeHidden();
    }
    await target.fill('');
    await minutes.fill('8');
    await expect(start).toBeDisabled();
    await target.fill('11');
    await expect(start).toBeEnabled();
    await expect(estimate).toContainText('19 min');
    await page.locator('#playoff-courts').selectOption('1');
    await expect(estimate).toContainText('24 min');
    await page.reload();
    await expect(minutes).toHaveValue('8');
    await expect(estimate).toContainText('24 min');
    await start.click();
    await page.reload();
    await page.locator('[data-tab=overview]').click();
    const remaining = page.locator('p.meta').filter({hasText:lang === 'en' ? 'Estimated time remaining' : 'Numatomas likęs laikas'});
    await expect(remaining).toContainText('24 min');
    await page.locator('[data-tab=matches]').click();
    const form = page.locator('form[data-score]');
    if (!await form.count()) await page.locator('[data-start]').click();
    await form.locator('input').first().fill('11');
    await form.locator('[type=submit]').click();
    await page.locator('[data-tab=overview]').click();
    await expect(remaining).toContainText('16 min');
    const stage = await page.evaluate(() => JSON.parse(sessionStorage.getItem('beachvolley.session.v1')));
    expect(stage).toMatchObject({minutes:8,target:11,previous:{minutes:18,target:21}});
  });

  test(format + ' can switch to one playoff court and a new winning score (' + lang + ')', async ({page}) => {
    await page.setViewportSize({width:375,height:812});
    const guide = await setup(page, {format}, lang);
    expect(guide).toContain(lang === 'en' ? 'number of courts and the winning score' : 'aikštelių skaičių ir pergalei');
    await saveMatch(page);
    await saveMatch(page);
    const courts = page.locator('#playoff-courts');
    const target = page.locator('#playoff-target');
    const start = page.locator('#start-playoffs');
    const estimate = page.locator('#playoff-estimate');
    await expect(courts).toHaveAccessibleName(lang === 'en' ? 'Courts' : 'Aikštelės');
    await expect(target).toHaveAccessibleName(lang === 'en' ? 'Winning score' : 'Taškai pergalei');
    await expect(courts).toHaveValue('2');
    await expect(target).toHaveValue('21');
    await expect(estimate).toContainText('30 min');
    if (format === 'Monster-DYP') {
      await page.locator('#playoff-count').selectOption('6');
      await expect(courts.locator('option')).toHaveText(['1']);
      await page.locator('#playoff-count').selectOption('8');
      await expect(courts).toHaveValue('2');
    }
    await courts.selectOption('1');
    await expect(estimate).toContainText('45 min');
    for (const value of ['', '0', '1.5', '100']) {
      await target.fill(value);
      await expect(start).toBeDisabled();
      await expect(page.locator('#playoff-target-error')).toBeVisible();
    }
    await target.fill('11');
    await expect(start).toBeEnabled();
    await expect(page.locator('#playoff-target-error')).toBeHidden();
    await page.reload();
    await expect(courts).toHaveValue('1');
    await expect(target).toHaveValue('11');
    await expect(estimate).toContainText('45 min');
    expect(await page.locator('.playoff-settings').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await start.click();
    await page.reload();
    await expect(page.locator('.court-box')).toHaveCount(1);
    await expect(page.locator('.court-rule')).toContainText(lang === 'en' ? 'Play to 11.' : 'Žaiskite iki 11 taškų.');
    const form = page.locator('form[data-score]');
    if (!await form.count()) await page.locator('[data-start]').click();
    await form.locator('input').first().fill('11');
    await form.locator('input').last().fill('10');
    await form.locator('[type=submit]').click();
    await expect(form.locator('.score-feedback.error')).toContainText('11');
    await form.locator('input').first().fill('12');
    await form.locator('[type=submit]').click();
    const stage = await page.evaluate(() => JSON.parse(sessionStorage.getItem('beachvolley.session.v1')));
    expect(stage.rounds[0].matches[0].score).toEqual([12,10]);
    expect(stage.previous).toMatchObject({courts:2,target:21});
    expect(stage.previous.rounds[0].matches[0].score).toEqual([21,0]);
  });
}

test('Partner Shuffle can end qualifying between groups on two free courts', async ({page}) => {
  await page.goto('/');
  await page.locator('#names').fill(Array.from({length:12},(_,i)=>'Player '+(i+1)).join('\n'));
  await page.locator('#courts').selectOption('2');
  await page.locator('#setup .primary').click();
  await saveMatch(page);
  await expect(page.locator('#start-playoffs')).toBeHidden();
  await saveMatch(page);
  await expect(page.locator('[data-start]')).toHaveCount(2);
  await expect(page.locator('#start-playoffs')).toBeEnabled();
  await expect(page.locator('.playoff-settings')).toContainText('Saved matches · 2 / 33 · Matches to skip · 31');
  await page.locator('#lang').click();
  await expect(page.locator('.playoff-settings')).toContainText('Įrašyta rungtynių · 2 / 33 · Bus praleista rungtynių · 31');
  await page.locator('#lang').click();
  await page.locator('[data-tab=standings]').click();
  const qualifying=await page.locator('.board tbody').innerText();
  await page.locator('#playoff-count').selectOption('8');
  await page.locator('#start-playoffs').click();
  await page.reload();
  await expect(page.locator('.hero')).toContainText('8 players');
  await page.locator('[data-tab=overview]').click();
  await page.locator('[data-stage="1"]').click();
  await expect(page.getByText('Qualifying ended after 2 of 33 planned matches.')).toBeVisible();
  await expect(page.locator('.ov-card')).toHaveCount(2);
  await expect(page.locator('.ov-card.finished')).toHaveCount(2);
  await page.locator('[data-tab=standings]').click();
  expect(await page.locator('.board tbody').innerText()).toBe(qualifying);
});

test('12 players on two courts, one withdrawal and a smaller playoff field', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await setup(page, {format:'Monster-DYP'}, 'en', 12);
  for (let i=0; i<3; i++) await saveMatch(page);
  await page.locator('[data-tab=standings]').click();
  const [leader] = await standingNames(page);
  await page.getByRole('button', {name:'Manage players'}).click();
  await page.locator('#member').selectOption({label:leader});
  await page.locator('#status-choice').selectOption('removed');
  await page.locator('#apply').click();
  const names = await standingNames(page);
  const top = names.filter(name => name !== leader).slice(0,8);
  const count = page.locator('#playoff-count');
  await expect(count.locator('option')).toHaveText(['Top 10 of 11','Top 8 of 11','Top 6 of 11','Top 4 of 11']);
  await expect(count).toHaveValue('10');
  const estimate = page.locator('#playoff-estimate');
  await expect(estimate).toContainText('45 min · Total matches · 4');
  await count.selectOption('8');
  await expect(estimate).toContainText('30 min · Total matches · 3');
  await page.locator('#playoff-bronze').check();
  await count.selectOption('6');
  await expect(page.locator('#playoff-bronze')).toBeHidden();
  await expect(estimate).toContainText('30 min · Total matches · 2');
  await count.selectOption('4');
  await expect(estimate).toContainText('15 min · Total matches · 1');
  await count.selectOption('8');
  await page.reload();
  await expect(count).toHaveValue('8');
  await expect(page.locator('#playoff-roster')).toContainText(top.join(', '));
  await page.locator('#playoff-format').selectOption('Direct Playoffs');
  await expect(estimate).toContainText('15 min · Total matches · 2');
  await page.locator('#start-playoffs').click();
  await expect(page.locator('.hero')).toContainText('4 teams');
  await page.locator('[data-tab=standings]').click();
  expect(await standingNames(page)).toEqual(top.slice(0,4).map((name,i)=>name+' / '+top[7-i]));
  await page.locator('[data-stage="1"]').click();
  expect(await standingNames(page)).toEqual(names);
});

test('Partner Shuffle counts only eligible players when offering playoffs', async ({page}) => {
  const guide = await setup(page, {format: 'Monster-DYP'}, 'en', 4);
  await saveMatch(page);
  await checkChoices(page, individualOptions, guide, 'en');
  for (const [member, status] of [['0', 'paused'], ['1', 'removed']]) {
    await page.getByRole('button', {name: 'Manage players'}).click();
    await page.locator('#member').selectOption(member);
    await page.locator('#status-choice').selectOption(status);
    await page.locator('#apply').click();
    await expect(page.locator('.playoff-settings')).toContainText('Eligible players · ' + (status === 'paused' ? 3 : 2) + '. At least four players are needed to form two pairs.');
    await expect(page.locator('#start-playoffs')).toBeHidden();
  }
});
