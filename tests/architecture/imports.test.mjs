import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { expect, test } from '@jest/globals';
import ts from 'typescript';

function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? files(path) : /\.[cm]?[jt]sx?$/.test(path) ? [path] : [];
  });
}

function imports(path) {
  const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true);
  const dependencies = [];
  function visit(node) {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
      dependencies.push(node.moduleSpecifier.text);
    }
    if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        node.expression.getText(source) === 'require') && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) {
      dependencies.push(node.arguments[0].text);
    }
    node.forEachChild(visit);
  }
  visit(source);
  return dependencies;
}

const server = 'src/server';
const sharedUi = ['src/components', 'src/hooks', 'src/http', 'src/styles', 'src/content', 'src/assets', 'shared'];
const rules = [
  [server + '/domain', [server + '/domain']],
  [server + '/application', [server + '/application', server + '/domain']],
  [server + '/infrastructure', [server + '/infrastructure', server + '/domain']],
  [server + '/transport', [server + '/transport', server + '/application', server + '/domain']],
  ['src/http', ['src/http', 'shared']],
  ['src/components', sharedUi],
  ['src/content', sharedUi],
  ['src/hooks', sharedUi],
  ['src/app/(student)', ['src/app/(student)', ...sharedUi]],
  ['src/app/(teacher)', ['src/app/(teacher)', ...sharedUi]],
  ['src/app/api', ['src/app/api', 'src/server/next-api.mjs']],
];

test('dependencies point towards public contracts or inward to game rules', () => {
  const violations = [];
  for (const [from, allowed] of rules) {
    for (const file of files(from)) {
      for (const specifier of imports(file)) {
        if (!specifier.startsWith('.') && !specifier.startsWith('@/')) {
          if ((from === server + '/domain' || from === server + '/application') && !specifier.startsWith('node:')) {
            violations.push([file, specifier]);
          }
          continue;
        }
        const target = specifier.startsWith('@/') ? 'src/' + specifier.slice(2)
          : relative(process.cwd(), resolve(dirname(file), specifier));
        if (!allowed.some((folder) => target === folder || target.startsWith(folder + '/'))) {
          violations.push([file, specifier]);
        }
      }
    }
  }
  expect(violations).toEqual([]);
  expect(imports('src/server/next-api.mjs')).toContain('server-only');
});
