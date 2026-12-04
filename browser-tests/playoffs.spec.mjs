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
  if (scenario.format === 'Last One Standing') await page.locator('#lives').fill('1');

  await page.locator('#help').click();
  await expect(page.locator('#manual-format')).toHaveValue(scenario.format);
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
      if (scenario.early) {
        await page.locator('[data-start]').first().click();
        await expect(start).toBeHidden();
        await saveMatch(page);
        await expect(start).toBeHidden();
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

for (const format of ['Monster-DYP','Whist']) {
  test(format + ' requires an even eligible roster', async ({page}) => {
    await setup(page, {format}, 'en', 5);
    const matches = format === 'Whist' ? 5 : 1;
    for (let i = 0; i < matches; i++) await saveMatch(page);
    await expect(page.locator('.playoff-settings')).toContainText('an even count');
    await expect(page.locator('#start-playoffs')).toBeHidden();
  });
}

test('Partner Shuffle counts only eligible players when offering playoffs', async ({page}) => {
  const guide = await setup(page, {format: 'Monster-DYP'}, 'en', 4);
  await saveMatch(page);
  await checkChoices(page, individualOptions, guide, 'en');
  for (const [member, status] of [['0', 'paused'], ['1', 'removed']]) {
    await page.getByRole('button', {name: 'Manage players'}).click();
    await page.locator('#member').selectOption(member);
    await page.locator('#status-choice').selectOption(status);
    await page.locator('#apply').click();
    await expect(page.locator('.playoff-settings')).toContainText('at least four eligible players');
    await expect(page.locator('#start-playoffs')).toBeHidden();
  }
});
