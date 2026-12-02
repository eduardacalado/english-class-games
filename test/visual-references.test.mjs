import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { stationRules } from '../server/stations.mjs';

const inventoryUrl = new URL('../referencias/INVENTARIO.md', import.meta.url);
const indexUrl = new URL('../referencias/assets/INDICE.md', import.meta.url);
const inventory = readFileSync(inventoryUrl, 'utf8');
const index = readFileSync(indexUrl, 'utf8');

test('os links do inventário e do índice apontam para as referências preservadas', () => {
  for (const [document, base] of [[inventory, inventoryUrl], [index, indexUrl]]) {
    for (const [, target] of document.matchAll(/\]\(([^)]+)\)/g)) {
      assert.ok(existsSync(new URL(target, base)), target);
    }
  }
  const indexedImages = new Set([...index.matchAll(/^\| \[[^\]]+\]\(([^)]+\.png)\)/gm)].map(([, path]) => path));
  const retainedImages = readdirSync(new URL('.', indexUrl)).filter((name) => name.endsWith('.png'));
  assert.deepEqual(indexedImages, new Set(retainedImages));
});

test('a retirada dos PNGs preserva os atributos, enunciados e gabarito transcritos', () => {
  const attributes = JSON.parse(readFileSync(new URL('../src/tribute-attributes.json', import.meta.url), 'utf8'));
  const chartRows = [...inventory.matchAll(/^\| (?:5|7|9) \| [^|]+ \| (\d) \| (\d) \| (\d) \| (\d) \| (\d) \|$/gm)];
  assert.deepEqual(chartRows.map((row) => row.slice(1).map(Number)), Object.values(attributes));
  const questions = [...inventory.matchAll(/^### Página[s]? (15|20|25|30–31)[^\n]*\n([\s\S]*?)(?=^#{2,3} |(?![\s\S]))/gm)];
  assert.deepEqual(questions.map(([, pages, body]) => [
    pages, [...body.matchAll(/^(?:- [a-g]\)|\d+\.) /gm)].length,
  ]), [['15', 7], ['20', 7], ['25', 7], ['30–31', 14]]);
  assert.ok(inventory.includes(stationRules.trident.answerKey.join(', ')));
});
