import {test, expect} from '@playwright/test';
import {create} from '../docs/engine.mjs';

// Five completed Partner Shuffle rounds, four matches per player, ten distinct places.
// Each row holds the two sides and their final score on each court.
const results = [
  [[[0,1],[4,5],[21,0]], [[2,3],[6,7],[1,21]]],
  [[[4,6],[8,7],[1,21]], [[1,2],[5,9],[21,3]]],
  [[[7,3],[8,5],[21,4]], [[0,9],[2,4],[5,21]]],
  [[[9,6],[4,8],[9,21]], [[1,3],[0,7],[21,7]]],
  [[[8,0],[1,9],[21,8]], [[2,6],[3,5],[17,21]]]
];
const names = Array.from({length: 10}, (_, i) => 'Player ' + (i + 1));
const qualifying = create({format: 'Monster-DYP', names, courts: 2, rounds: 5, target: 21, shuffle: false});
qualifying.rounds = results.map(round => {
  const matches = round.map(([a, b, score], i) => ({sides: [a, b], score, court: i + 1, wave: 1}));
  const playing = matches.flatMap(match => match.sides.flat());
  return {matches, rest: qualifying.order.filter(id => !playing.includes(id))};
});

const ranks = [1,2,3,4,5,6,7,8,9,10];
const options = [
  {value: 'ends', pairs: [[1,10],[2,9],[3,8],[4,7],[5,6]]},
  {value: 'middle', pairs: [[1,6],[2,7],[3,8],[4,9],[5,10]]},
  {value: 'adjacent', pairs: [[1,2],[3,4],[5,6],[7,8],[9,10]]},
  {value: 'half-random'},
  {value: 'random'}
];

function canonical(pairs) {
  return pairs.map(pair => [...pair].sort((a,b) => a-b)).sort((a,b) => a[0]-b[0]);
}

function checkPairs(pairs, option) {
  expect(pairs.map(pair => pair.length)).toEqual([2,2,2,2,2]);
  expect(pairs.flat().sort((a,b) => a-b)).toEqual(ranks);
  if (option.pairs) expect(canonical(pairs)).toEqual(option.pairs);
  if (option.value === 'half-random') {
    for (const pair of pairs) expect(pair.filter(rank => rank <= 5)).toHaveLength(1);
  }
}

// Read the actual saved draw, including teams that received a first-round bye.
// Later Lord Have Mercy matches deliberately remix the opening teams.
async function openingPairs(page) {
  return page.evaluate(() => {
    const stage = JSON.parse(sessionStorage.getItem('beachvolley.session.v1'));
    if (stage.format === 'Direct Playoffs') return stage.teamRoster;
    return stage.tree.flatMap(node => [node.a, node.b])
      .filter(ref => ref.entry).map(ref => ref.entry.map(id => stage.names[id]));
  });
}

for (const mode of ['Elimination', 'Double Elimination', 'Direct Playoffs', 'Lord Have Mercy']) {
  for (const option of options) {
    test(mode + ' forms ten-player pairs using ' + option.value, async ({page}) => {
      const lang = ['Elimination','Direct Playoffs'].includes(mode) ? 'en' : 'lt';
      await page.addInitScript(({qualifying, lang}) => {
        sessionStorage.setItem('beachvolley.session.v1', JSON.stringify(qualifying));
        sessionStorage.setItem('bv.lang', lang);
      }, {qualifying, lang});
      await page.goto('/');
      await page.locator('[data-tab=standings]').click();
      const rows = page.locator('.board tbody tr');
      expect((await rows.locator('td:first-child').allTextContents()).map(Number)).toEqual(ranks);
      const rankedNames = (await rows.locator('td:nth-child(2)').allTextContents())
        .map(name => name.replace('🏆', '').trim());
      expect(rankedNames).not.toEqual(names);
      await page.locator('#playoff-seed').selectOption(option.value);
      const label = await page.locator('#playoff-seed option:checked').innerText();
      await page.locator('[data-info="playoff-seed"]').click();
      const example = page.locator('.pairing-examples tr').filter({
        has: page.getByRole('rowheader', {name: label, exact: true})
      });
      const examplePairs = (await example.locator('td span').allTextContents())
        .map(text => text.split(' + ').map(Number));
      checkPairs(examplePairs, option);
      await page.locator('.close').click();

      const draws = [];
      for (const seed of option.pairs ? [1] : [1, 25, 197]) {
        if (draws.length) await page.reload(); // Restore identical qualifying standings.
        await page.locator('#playoff-format').selectOption(mode);
        await page.locator('#playoff-seed').selectOption(option.value);
        await page.evaluate(seed => {
          Math.random = () => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            return seed / 4294967296;
          };
        }, seed);
        await page.locator('#start-playoffs').click();
        const pairs = (await openingPairs(page)).map(pair => pair.map(name => rankedNames.indexOf(name) + 1));
        checkPairs(pairs, option);
        draws.push(canonical(pairs));
      }
      if (!option.pairs) expect(new Set(draws.map(draw => JSON.stringify(draw))).size).toBeGreaterThan(1);
      if (option.value === 'random') {
        // A whole-field draw can pair two top-five players, unlike the half-random draw.
        expect(draws.some(draw => draw.some(pair => pair.every(rank => rank <= 5)))).toBe(true);
      }
    });
  }
}
