import test from 'node:test';
import assert from 'node:assert/strict';
import {formatInstructions} from '../docs/manual.mjs';

for (const [language, adjustment, repeat] of [
  ['en', 'adjusted for missed matches', 'their average counts twice'],
  ['lt', 'pakoreguotas dėl praleistų rungtynių', 'jo vidurkis įskaičiuojamas du kartus']
]) {
  test('Partner Shuffle manual explains both standings averages in ' + language, () => {
    const paragraphs = formatInstructions('Monster-DYP', language);
    assert.ok(paragraphs.some(p => p.includes('ØP*') && p.includes('(*)') && p.includes(adjustment)));
    assert.ok(paragraphs.some(p => p.includes('ØBH') && p.includes(repeat)));
  });
}
