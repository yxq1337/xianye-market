const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

const read = (relativePath) => fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
const exists = (relativePath) => fs.existsSync(path.join(ROOT, relativePath));
const readJson = (relativePath) => JSON.parse(read(relativePath));

const PAGE_FILES = ['.js', '.json', '.wxml', '.wxss'];
const COMPONENT_FILES = ['index.js', 'index.json', 'index.wxml', 'index.wxss'];
const VOID_TAGS = new Set();

function collectFiles(directory, extension, results = []) {
  if (!fs.existsSync(directory)) {
    return results;
  }
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules') {
        collectFiles(fullPath, extension, results);
      }
    } else if (entry.name.endsWith(extension)) {
      results.push(fullPath);
    }
  }
  return results;
}

function checkTagBalance(source, file) {
  const stack = [];
  const tagPattern = /<\/?([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g;
  let match;
  while ((match = tagPattern.exec(source))) {
    const [raw, name, , selfClosing] = match;
    if (raw.startsWith('</')) {
      const open = stack.pop();
      assert.equal(open, name, `Unbalanced </${name}> in ${file}`);
    } else if (!selfClosing && !VOID_TAGS.has(name)) {
      stack.push(name);
    }
  }
  assert.deepEqual(stack, [], `Unclosed tags in ${file}: ${stack.join(', ')}`);
}

function collectHandlers(source) {
  const handlers = new Set();
  const pattern = /(?:bind|catch)(?::)?[a-zA-Z]+="([a-zA-Z_$][\w$]*)"/g;
  let match;
  while ((match = pattern.exec(source))) {
    handlers.add(match[1]);
  }
  return handlers;
}

test('every page and component file declared by the app exists', () => {
  const app = readJson('app.json');
  assert.ok(Array.isArray(app.pages) && app.pages.length >= 9);

  for (const page of app.pages) {
    for (const extension of PAGE_FILES) {
      assert.ok(exists(`${page}${extension}`), `missing ${page}${extension}`);
    }
  }

  assert.equal(app.tabBar.custom, true);
  assert.equal(app.tabBar.list.length, 4);
  for (const tab of app.tabBar.list) {
    assert.ok(app.pages.includes(tab.pagePath), `tab ${tab.pagePath} is not a page`);
  }
  for (const file of COMPONENT_FILES) {
    assert.ok(exists(`custom-tab-bar/${file}`), `missing custom-tab-bar/${file}`);
  }
});

test('page component declarations resolve to real components', () => {
  for (const file of collectFiles(path.join(ROOT, 'pages'), '.json')) {
    const config = JSON.parse(fs.readFileSync(file, 'utf8'));
    const components = config.usingComponents || {};
    for (const [name, target] of Object.entries(components)) {
      const relative = target.replace(/^\//, '');
      assert.ok(exists(`${relative}.json`), `${name} in ${file} points at a missing component`);
      assert.ok(exists(`${relative}.wxml`), `${name} in ${file} is missing wxml`);
      assert.ok(exists(`${relative}.js`), `${name} in ${file} is missing js`);
    }
  }
});

test('WXML tags balance and bound handlers exist in the matching script', () => {
  const wxmlFiles = collectFiles(ROOT, '.wxml');
  assert.ok(wxmlFiles.length >= 10);

  for (const file of wxmlFiles) {
    const source = fs.readFileSync(file, 'utf8');
    checkTagBalance(source, path.relative(ROOT, file));

    const script = file.replace(/\.wxml$/, '.js');
    assert.ok(fs.existsSync(script), `missing script for ${file}`);
    const js = fs.readFileSync(script, 'utf8');
    for (const handler of collectHandlers(source)) {
      const escaped = handler.replace(/[$]/g, '\\$');
      const found = new RegExp(`\\b${escaped}\\s*\\(`).test(js);
      assert.ok(found, `handler ${handler} not found in ${path.relative(ROOT, script)}`);
    }
  }
});

test('referenced local artwork exists', () => {
  const sources = [
    ...collectFiles(path.join(ROOT, 'pages'), '.wxml'),
    ...collectFiles(path.join(ROOT, 'pages'), '.js'),
    ...collectFiles(path.join(ROOT, 'components'), '.wxml'),
    ...collectFiles(path.join(ROOT, 'data'), '.js'),
  ].map((file) => fs.readFileSync(file, 'utf8'));

  const paths = new Set();
  for (const source of sources) {
    const pattern = /["'](\/assets\/[^"']+)["']/g;
    let match;
    while ((match = pattern.exec(source))) {
      paths.add(match[1]);
    }
  }
  assert.ok(paths.size >= 10);
  for (const asset of paths) {
    assert.ok(exists(asset.replace(/^\//, '')), `missing artwork ${asset}`);
  }
});

test('custom tab bar order matches app.json', () => {
  const app = readJson('app.json');
  const source = read('custom-tab-bar/index.js');
  const declared = [...source.matchAll(/pagePath:\s*'([^']+)'/g)].map((match) => match[1]);
  assert.deepEqual(
    declared,
    app.tabBar.list.map((tab) => `/${tab.pagePath}`)
  );
});

test('mini program package stays under the 2 MB main-package budget', () => {
  const included = [
    ...collectFiles(ROOT, '.js'),
    ...collectFiles(ROOT, '.json'),
    ...collectFiles(ROOT, '.wxml'),
    ...collectFiles(ROOT, '.wxss'),
    ...collectFiles(path.join(ROOT, 'assets'), '.jpg'),
    ...collectFiles(path.join(ROOT, 'assets'), '.png'),
  ].filter((file) => !file.includes(`${path.sep}tests${path.sep}`));
  const bytes = included.reduce((sum, file) => sum + fs.statSync(file).size, 0);
  assert.ok(bytes < 2 * 1024 * 1024, `package is ${(bytes / 1024 / 1024).toFixed(2)} MB`);
});
