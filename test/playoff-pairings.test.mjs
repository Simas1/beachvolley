import test from 'node:test';
import assert from 'node:assert/strict';
import {advance, create, saveScore, standings, startPlayoff} from '../docs/engine.mjs';

const modes = ['Elimination', 'Double Elimination', 'Lord Have Mercy', 'Direct Playoffs'];
const options = ['ends', 'middle', 'adjacent', 'half-random', 'random'];

function randomSequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function qualifyingFields(count, t) {
  const names = Array.from({length: count}, (_, i) => 'Player ' + (i + 1));
  t.mock.method(Math, 'random', randomSequence(count));
  const game = create({names, format: 'Monster-DYP', courts: 1, rounds: 5, target: 21, shuffle: false});
  for (let r = 0; r < game.limit; r++) {
    if (r) advance(game);
    game.rounds[r].matches.forEach((_, i) => {
      const loss = (r * 3 + i) % 20;
      saveScore(game, i, (r + i) % 2 ? [21, loss] : [loss, 21]);
    });
  }
  const reversed = structuredClone(game);
  for (const round of reversed.rounds) {
    for (const match of round.matches) match.score.reverse();
  }
  assert.notDeepEqual(standings(game).map(row => row.id), standings(reversed).map(row => row.id));
  return [game, reversed];
}

function verifyPairs(pairs, count, option) {
  const ranks = Array.from({length: count}, (_, i) => i + 1);
  assert.deepEqual(pairs.flat().sort((a, b) => a - b), ranks);
  pairs.forEach((pair, i) => {
    assert.equal(pair.length, 2);
    if (option === 'ends') assert.deepEqual(pair, [i + 1, count - i]);
    if (option === 'middle') assert.deepEqual(pair, [i + 1, count / 2 + i + 1]);
    if (option === 'adjacent') assert.deepEqual(pair, [2 * i + 1, 2 * i + 2]);
    if (option === 'half-random') {
      assert.equal(pair[0], i + 1);
      assert.ok(pair[1] > count / 2);
    }
  });
}

function verifyOpening(stage, teams) {
  const count = teams.length;
  if (stage.format === 'Direct Playoffs') {
    const {matches, rest} = stage.rounds[0];
    assert.deepEqual(matches.map(m => m.sides), Array.from({length: Math.floor(count / 2)},
      (_, i) => [[2 * i], [2 * i + 1]]));
    assert.deepEqual(rest, count % 2 ? [count - 1] : []);
    return;
  }

  const size = 2 ** Math.ceil(Math.log2(count));
  const byes = size - count;
  const seedOf = ref => ref.entry && teams.findIndex(pair =>
    pair[0] === ref.entry[0] && pair[1] === ref.entry[1]) + 1;
  const seeds = stage.tree.flatMap(node => [node.a, node.b]).filter(ref => ref.entry).map(seedOf);
  assert.deepEqual(seeds.sort((a, b) => a - b), teams.map((_, i) => i + 1));

  // Opening opponents' seeds sum to size + 1. A missing opponent advances the seed.
  const prelim = new Map();
  for (let seed = byes + 1; seed <= size / 2; seed++) {
    const id = stage.tree.findIndex(node => node.label === 'upper' &&
      [node.a, node.b].some(ref => seedOf(ref) === seed) &&
      [node.a, node.b].some(ref => seedOf(ref) === size + 1 - seed));
    assert.ok(id >= 0, 'missing opening match for seed ' + seed);
    const match = stage.rounds[0].matches.find(m => m.node === id);
    assert.deepEqual(match.sides, [stage.tree[id].a.entry, stage.tree[id].b.entry]);
    prelim.set(seed, id);
  }

  if (byes) {
    // Resolve the opening matches so the first actual match for each bye is visible.
    stage.rounds[0].matches.forEach((_, i) => saveScore(stage, i, [10, 21]));
    advance(stage);
  }
  const matches = new Map(stage.rounds.flatMap(round => round.matches.map(m => [m.node, m])));
  // Check where every bye enters, even when two bye recipients can already play.
  for (let seed = 1; seed <= byes; seed++) {
    const node = stage.tree.find(n => [n.a, n.b].some(ref => seedOf(ref) === seed));
    assert.equal(node.label, 'upper');
    const other = seedOf(node.a) === seed ? node.b : node.a;
    const opposingSeed = size / 2 + 1 - seed;
    if (opposingSeed <= byes) assert.equal(seedOf(other), opposingSeed);
    else {
      assert.equal(other.id, prelim.get(opposingSeed));
      assert.equal(other.side, 'winner');
    }
    const [a, b] = [node.a, node.b].map(ref => ref.entry ?? matches.get(ref.id).sides[1]);
    const expectedSides = stage.format === 'Lord Have Mercy' ? [[a[0], b[0]], [a[1], b[1]]] : [a, b];
    assert.deepEqual(matches.get(stage.tree.indexOf(node)).sides, expectedSides);
  }
}

test('Only the top eligible players enter every pairing draw, including byes', t => {
  const [game] = qualifyingFields(12, t);
  const [first, second] = standings(game);
  game.members = {[first.id]:{status:'removed'}, [second.id]:{status:'paused'}};
  const before = structuredClone(game);
  const eligible = standings(game).filter(row => !game.members[row.id]).map(row => row.id);
  for (const playerCount of [4,6,8,10]) {
    const selected = eligible.slice(0,playerCount);
    for (const seeding of options) {
      for (const mode of modes) {
        Math.random.mock.mockImplementation(randomSequence(123));
        const direct = startPlayoff(game,'Direct Playoffs',{playerCount,seeding});
        const teams = direct.teamRoster.map(pair => pair.map(name => game.names.indexOf(name)));
        verifyPairs(teams.map(pair => pair.map(id => selected.indexOf(id)+1)),playerCount,seeding);
        Math.random.mock.mockImplementation(randomSequence(123));
        const stage = startPlayoff(game,mode,{playerCount,seeding});
        if (stage.tree) assert.deepEqual(stage.order,selected);
        verifyOpening(stage,teams);
        assert.deepEqual(stage.previous,before);
      }
    }
  }
  for (const playerCount of [0,2,5,6.5,'8',12]) {
    assert.throws(()=>startPlayoff(game,'Elimination',{playerCount}),/pairs/);
  }
});

for (let count = 4; count <= 24; count += 2) {
  test(count + ' players drawn from qualifying standings', async t => {
    const fields = qualifyingFields(count, t);
    for (const mode of modes) {
      for (const option of options) {
        await t.test(mode + ' / ' + option, () => {
          const draws = [];
          for (const seed of ['random', 'half-random'].includes(option) ? [1, 197, 1000, 2000] : [1]) {
            const rankedDraws = fields.map(game => {
              const draw = format => {
                Math.random.mock.mockImplementation(randomSequence(seed));
                return startPlayoff(game, format, {seeding: option});
              };
              // Direct Playoffs exposes every pair in seed order, including a resting pair.
              const direct = draw('Direct Playoffs');
              const teams = direct.teamRoster.map(pair => pair.map(name => game.names.indexOf(name)));
              const order = standings(game).map(row => row.id);
              const pairs = teams.map(pair => pair.map(id => order.indexOf(id) + 1));
              verifyPairs(pairs, count, option);
              verifyOpening(mode === 'Direct Playoffs' ? direct : draw(mode), teams);
              return pairs;
            });
            assert.deepEqual(rankedDraws[0], rankedDraws[1], 'same draw must follow the new places');
            draws.push(rankedDraws[0]);
          }
          if (draws.length > 1) {
            const distinct = draws.map(pairs => pairs.map(pair => [...pair].sort((a,b) => a-b).join('/')).sort().join(','));
            assert.ok(new Set(distinct).size > 1, 'random partners should vary');
          }
          if (option === 'random') {
            assert.ok(draws.some(pairs => pairs.some(pair => pair.every(rank => rank <= count / 2))));
          }
        });
      }
    }
  });
}
