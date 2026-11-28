import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { parse } from 'parse5';
import { CURRENT_SLIDEV_EXAMPLE, EARLIER_SLIDEV_EXAMPLES, earlierExamplesAttribute } from '../src/lib/slidev-example-versions.ts';

/**
 * The "Starter ZIP" that the site hands out (public/slidev/interactive-physics.zip)
 * is made from tools/slidev by its own packager. When tools/slidev changes,
 * regenerate it: npm ci --prefix tools/slidev, then in tools/slidev
 * npm run build and node pack.mjs --dist .build --source . --out ../../public/slidev/interactive-physics.zip --title 'Quantum interference — Slidev'.
 * Then, in src/lib/slidev-example-versions.ts, move the CURRENT entry to the
 * start of the earlier versions and enter the new ZIP's SHA-256 and size as
 * CURRENT, so that copies of the old example saved in visitors' browsers are
 * replaced when they open the new one. The tests below print the values and
 * fail until that is done.
 */
const starterBytes = readFileSync(new URL('../public/slidev/interactive-physics.zip', import.meta.url));
const starter = unzipSync(new Uint8Array(starterBytes));
const tool = (name: string) => readFileSync(new URL(`../tools/slidev/${name}`, import.meta.url));

test('the Starter ZIP carries the current tools/slidev source', () => {
  const sources = Object.keys(starter).filter((name) => name.startsWith('source/') && !name.endsWith('/'));
  for (const required of ['source/README.md', 'source/package.json', 'source/package-lock.json', 'source/pack.mjs', 'source/slides.md']) {
    assert.ok(sources.includes(required), `${required} is in the ZIP`);
  }
  for (const name of sources) {
    assert.ok(Buffer.from(starter[name]).equals(tool(name.slice('source/'.length))),
      `${name} differs from tools/slidev/${name.slice('source/'.length)}: regenerate the Starter ZIP (see this test's header)`);
  }
});

/**
 * The files of tools/slidev as git sees them: tracked files that still exist
 * and new files that are not ignored. Without git (an exported tree), every
 * file outside the folders that .gitignore names.
 */
function toolFiles(): string[] {
  const root = fileURLToPath(new URL('../', import.meta.url));
  try {
    const listed = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z', '--', 'tools/slidev'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return listed.split('\0').filter((path) => path && existsSync(`${root}${path}`)).map((path) => path.slice('tools/slidev/'.length));
  } catch {
    const walk = (folder: string): string[] => readdirSync(`${root}tools/slidev/${folder}`, { withFileTypes: true }).flatMap((entry) => {
      const path = `${folder}${entry.name}`;
      if (entry.isDirectory()) return ['node_modules', '.build', '.slidev'].includes(entry.name) ? [] : walk(`${path}/`);
      return /\.zip$/i.test(entry.name) ? [] : [path];
    });
    return walk('');
  }
}

test('the Starter ZIP has every file of tools/slidev, so a new file means regenerating it', () => {
  const sources = new Set(Object.keys(starter).filter((name) => name.startsWith('source/')).map((name) => name.slice('source/'.length)));
  const files = toolFiles();
  assert.ok(files.includes('slides.md') && files.includes('components/QuantumInterference.vue'), 'the listing works');
  // pack.mjs leaves out files that are not part of a Slidev project, such as .gitignore.
  for (const path of files.filter((name) => name !== '.gitignore')) {
    assert.ok(sources.has(path), `tools/slidev/${path} is not in the Starter ZIP: regenerate it (see this test's header)`);
  }
});

test('the list of example versions names the committed Starter ZIP as current, and every earlier version once', () => {
  const regenerated = 'public/slidev/interactive-physics.zip is not CURRENT_SLIDEV_EXAMPLE: in src/lib/slidev-example-versions.ts move the CURRENT entry to the start of EARLIER_SLIDEV_EXAMPLES, '
    + `then enter the new ZIP as CURRENT: { sha256: '${createHash('sha256').update(starterBytes).digest('hex')}', size: ${starterBytes.length} }`;
  assert.equal(CURRENT_SLIDEV_EXAMPLE.sha256, createHash('sha256').update(starterBytes).digest('hex'), regenerated);
  assert.equal(CURRENT_SLIDEV_EXAMPLE.size, starterBytes.length, regenerated);
  assert.ok(EARLIER_SLIDEV_EXAMPLES.length >= 5, 'the earlier versions in git history are listed');
  for (const version of EARLIER_SLIDEV_EXAMPLES) {
    assert.match(version.sha256, /^[0-9a-f]{64}$/, 'a SHA-256 in lowercase hexadecimal');
    assert.ok(Number.isSafeInteger(version.size) && version.size > 0, 'a size in bytes');
    assert.notEqual(version.sha256, CURRENT_SLIDEV_EXAMPLE.sha256, 'the current example is not an earlier version: a copy of it would be removed');
  }
  assert.equal(new Set(EARLIER_SLIDEV_EXAMPLES.map((version) => version.sha256)).size, EARLIER_SLIDEV_EXAMPLES.length, 'each earlier version once');
  // The library element carries the list in an attribute that the page script reads strictly.
  assert.match(earlierExamplesAttribute(), /^[0-9a-f]{64}:\d+( [0-9a-f]{64}:\d+)*$/);
});

/**
 * The versions of the example ZIP in the git history that leads to HEAD, newest
 * first, or a reason why the history cannot be read. --full-history also walks
 * a merged branch whose ZIP the merge did not keep: that version was committed,
 * and may have been previewed or deployed. A shallow clone holds only part of
 * the history, and a pass there would compare almost nothing: the test is
 * skipped, with that reason. The Check workflow fetches the whole history
 * (fetch-depth: 0), and a test below holds it to that.
 */
function historyOfExample(root = fileURLToPath(new URL('../', import.meta.url))): { versions: { commit: string; sha256: string; size: number }[] } | { skip: string } {
  const path = 'public/slidev/interactive-physics.zip';
  if (!existsSync(join(root, '.git'))) return { skip: 'no git repository here (an exported tree)' };
  let commits: string[];
  try {
    const shallow = execFileSync('git', ['rev-parse', '--is-shallow-repository'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (shallow === 'true') return { skip: 'a shallow clone holds only part of the history: run npm test in a full clone' };
    commits = execFileSync('git', ['log', '--full-history', '--format=%H', 'HEAD', '--', path], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean);
  } catch (error) {
    return { skip: `git log failed: ${(error as Error).message.split('\n')[0]}` };
  }
  if (!commits.length) return { skip: 'the git history has no version of the example' };
  const versions = [];
  for (const commit of commits) {
    let bytes: Buffer;
    try {
      bytes = execFileSync('git', ['show', `${commit}:${path}`], { cwd: root, maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
    } catch {
      continue; // The commit removed the file: there is no version to list.
    }
    versions.push({ commit, sha256: createHash('sha256').update(bytes).digest('hex'), size: bytes.length });
  }
  return { versions };
}

test('every version of the example in the git history is the current one or an earlier one in the list', (context) => {
  const history = historyOfExample();
  if ('skip' in history) {
    context.skip(history.skip);
    return;
  }
  const listed = [CURRENT_SLIDEV_EXAMPLE, ...EARLIER_SLIDEV_EXAMPLES];
  // Newest first, as the list says: the order in which the history first shows each version.
  const order = [...new Set(history.versions.map((version) => version.sha256))];
  assert.deepEqual(listed.map((entry) => entry.sha256).filter((sha256) => order.includes(sha256)), order.filter((sha256) => listed.some((entry) => entry.sha256 === sha256)),
    'the versions stand in the list newest first: the current one, then the earlier ones in the order of the history');
  for (const version of history.versions) {
    assert.ok(listed.some((entry) => entry.sha256 === version.sha256 && entry.size === version.size),
      `public/slidev/interactive-physics.zip of commit ${version.commit.slice(0, 7)} is missing from src/lib/slidev-example-versions.ts: `
      + `add { sha256: '${version.sha256}', size: ${version.size} } to EARLIER_SLIDEV_EXAMPLES (when the ZIP is rebuilt, move the CURRENT entry there first), so that visitors' saved copies of it are replaced`);
  }
});

test('the history of the example includes a merged branch whose ZIP the merge did not keep', (context) => {
  const root = mkdtempSync(join(tmpdir(), 'slidev-history-'));
  try {
    const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.org', '-c', 'commit.gpgsign=false', ...args], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] });
    const commitZip = (content: string) => {
      writeFileSync(join(root, 'public/slidev/interactive-physics.zip'), content);
      git('add', '-A');
      git('commit', '-q', '-m', content);
    };
    try {
      git('init', '-q', '-b', 'main');
    } catch {
      context.skip('git is not available');
      return;
    }
    mkdirSync(join(root, 'public/slidev'), { recursive: true });
    commitZip('A');
    git('checkout', '-q', '-b', 'side');
    commitZip('X');
    git('checkout', '-q', 'main');
    commitZip('Z');
    git('merge', '-q', '-s', 'ours', '-m', 'merge side, keep Z', 'side');
    const history = historyOfExample(root);
    assert.ok(!('skip' in history), 'the toy history is read');
    const name = new Map(['A', 'X', 'Z'].map((content) => [createHash('sha256').update(content).digest('hex'), content]));
    const found = new Set(history.versions.map((version) => name.get(version.sha256)));
    assert.deepEqual([...found].sort(), ['A', 'X', 'Z'], 'every version reachable from HEAD is found, also the side branch\'s X');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

/**
 * Whether the step of a workflow that uses actions/checkout asks for the
 * whole history: `fetch-depth: 0` among the inputs of that step, and nowhere
 * else. Read from the text: the step's lines are the list item that holds
 * the `uses:` line, and its inputs are the lines indented deeper than its
 * `with:` (or a mapping on the `with:` line itself). A workflow with more
 * than one checkout step is not accepted: the text does not say which of
 * them the tests run on (another repository, another job). The plain ways
 * of writing the step are read; a rarer one that GitHub would accept (a
 * quoted key, an expression for the number) fails here and is to be written plainly.
 */
function checkoutFetchesAll(workflow: string): boolean {
  const lines = workflow.split('\n').map((line) => line.replace(/\s+$/, ''));
  const indent = (line: string) => line.length - line.trimStart().length;
  const checkout = /^\s*(?:-\s+)?uses:\s*['"]?actions\/checkout@/;
  if (lines.filter((line) => checkout.test(line)).length !== 1) return false;
  const uses = lines.findIndex((line) => checkout.test(line));
  // The list item that holds the uses line: back to its dash, on to the next line that is not deeper than the dash.
  let start = uses;
  while (start > 0 && !/^\s*-\s/.test(lines[start])) start -= 1;
  const dash = indent(lines[start]);
  let end = start + 1;
  while (end < lines.length && (!lines[end].trim() || indent(lines[end]) > dash)) end += 1;
  const step = lines.slice(start, end);
  const depth = /fetch-depth:\s*(['"]?)0\1\s*(?:#.*)?$/;
  const at = step.findIndex((line) => /^\s*(?:-\s+)?with:/.test(line));
  if (at < 0) return false;
  const inline = /with:\s*\{(.*)\}\s*(?:#.*)?$/.exec(step[at]);
  if (inline) return inline[1].split(',').some((entry) => depth.test(entry.trim()));
  const key = indent(step[at].replace(/^(\s*)-\s/, '$1  '));
  const inputs = [];
  for (const line of step.slice(at + 1)) {
    if (line.trim() && indent(line) <= key) break;
    inputs.push(line);
  }
  return inputs.some((line) => /^\s*fetch-depth:/.test(line) && depth.test(line));
}

test('the Check workflow fetches the whole history, so that every version of the example is compared there', () => {
  const workflow = readFileSync(new URL('../.github/workflows/check.yml', import.meta.url), 'utf8');
  assert.ok(checkoutFetchesAll(workflow), 'with a shallow checkout the history test is skipped and can no longer notice a version that was dropped from the list');
  // The reading itself: other ways of writing it count, the setting in another step or in a script does not.
  const step = (inputs: string) => `jobs:\n  check:\n    steps:\n      - name: Check out source\n        uses: actions/checkout@abc # v7\n${inputs}      - name: Set up Node\n        uses: actions/setup-node@abc\n        with:\n          node-version: 24\n`;
  for (const inputs of ['        with:\n          persist-credentials: false\n          fetch-depth: 0\n', "        with:\n          fetch-depth: '0'\n", '        with:\n          fetch-depth: "0"  # whole history\n',
    '        with:   \n          # a comment\n          fetch-depth:   0   \n', '        with: { persist-credentials: false, fetch-depth: 0 }\n']) {
    assert.equal(checkoutFetchesAll(step(inputs)), true, inputs);
  }
  assert.equal(checkoutFetchesAll('steps:\n  - uses: actions/checkout@abc\n    with:\n      fetch-depth: 0\n  - run: echo\n'), true, 'the uses line as the first line of the step');
  for (const inputs of ['', '        with:\n          persist-credentials: false\n', '        with:\n          fetch-depth: 1\n', '        with:\n          fetch-depth: 00\n', '        with:\n          # fetch-depth: 0\n          persist-credentials: false\n']) {
    assert.equal(checkoutFetchesAll(step(inputs)), false, inputs);
  }
  const elsewhere = step('        with:\n          persist-credentials: false\n').replace('          node-version: 24\n', '          node-version: 24\n          fetch-depth: 0\n      - run: |\n          echo "fetch-depth: 0"\n');
  assert.equal(checkoutFetchesAll(elsewhere), false, 'the setting in another step, or in a script, does not count');
  // Two checkout steps: another repository in full before a shallow one of this repository, or a second job with a shallow one.
  const full = '        with:\n          fetch-depth: 0\n';
  const other = step(full).replace('      - name: Set up Node\n', '      - name: Check out this repository\n        uses: actions/checkout@abc\n      - name: Set up Node\n');
  assert.equal(checkoutFetchesAll(other), false, 'a second checkout step, which may be the shallow one the tests run on');
  assert.equal(checkoutFetchesAll(`${step(full)}  test:\n    steps:\n      - uses: actions/checkout@abc\n      - run: npm test\n`), false, 'a second job with a checkout of its own');
});

/** A text as a regular expression that matches exactly that text. */
const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Every selector of the style sheets that the compiled presentation carries:
 * the text before each "{". One pass over the text, because the sheets hold
 * megabytes of embedded fonts.
 */
function compiledSelectors(): string[] {
  const sheets: string[] = [];
  const walk = (node: any): void => {
    if (node.tagName === 'style') sheets.push((node.childNodes ?? []).map((child: any) => child.value ?? '').join(''));
    for (const child of node.childNodes ?? []) walk(child);
    if (node.content) walk(node.content);
  };
  walk(parse(Buffer.from(starter['presentation.html']).toString('utf8')));
  const selectors: string[] = [];
  for (const css of sheets) {
    let start = 0;
    for (let index = 0; index < css.length; index += 1) {
      const code = css.charCodeAt(index);
      if (code === 123) { selectors.push(css.slice(start, index)); start = index + 1; }
      else if (code === 125) start = index + 1;
    }
  }
  return selectors;
}

/**
 * Slidev applies a <style> block written in slides.md to the one slide it is
 * written in (it compiles the block as a scoped style). The starter once kept
 * its whole design in such a block on the last slide, so the other slides
 * played with the plain theme and a label ran into the text beside it
 * ("In phaseAt φ = 0"). Styles that several slides share belong in style.css,
 * which Slidev loads for the whole presentation.
 */
test('the Starter ZIP styles every class of its slides for the whole presentation, not for one slide', () => {
  const slides = Buffer.from(starter['source/slides.md']).toString('utf8');
  // Plain class attributes only: a Vue binding (:class="...") holds an expression, not a list of names.
  const classes = [...new Set([...slides.matchAll(/(?<![:\w-])class="([^"]+)"/g)].flatMap((match) => match[1].split(/\s+/)).filter(Boolean))];
  for (const expected of ['eyebrow', 'lead', 'concept-grid', 'question-list', 'lesson-note']) assert.ok(classes.includes(expected), `the slides use .${expected}`);
  const compiled = compiledSelectors();
  assert.ok(compiled.length > 100, 'the compiled style sheets were read');
  for (const name of classes) {
    // A style sheet writes a class such as md:flex or w-1/2 with a backslash before the punctuation mark.
    // (A name that begins with a digit is written in yet another way; the slides have none.)
    const written = name.replace(/[^\w\u0080-\uffff-]/g, (character) => `\\${character}`);
    const uses = new RegExp(`\\.${literal(written)}(?![\\w-])`);
    const selectors = compiled.filter((selector) => uses.test(selector));
    assert.ok(selectors.length, `.${name} has a rule in the compiled presentation`);
    assert.ok(selectors.some((selector) => !selector.includes('[data-v-')),
      `.${name} is styled only inside one slide (a scoped rule): move its rules from the <style> block in slides.md to style.css`);
  }
});

test('the Starter ZIP keeps its styles in style.css: its slides.md has no <style> block', () => {
  // The test above cannot see a single rule that moves back into one slide while its class keeps
  // other rules in style.css. The starter therefore keeps every rule in style.css.
  const slides = Buffer.from(starter['source/slides.md']).toString('utf8');
  assert.doesNotMatch(slides, /<style\b/i,
    'Slidev applies a <style> block in slides.md to the one slide it is written in: put the rule in style.css (see tools/slidev/README.md)');
  assert.ok(Buffer.from(starter['source/style.css'] ?? []).toString('utf8').includes('.slidev-layout'), 'source/style.css holds the design');
});

test('the Starter ZIP keeps a label apart from the text beside it even where no style sheet applies', () => {
  const slides = Buffer.from(starter['source/slides.md']).toString('utf8');
  const inline = '(?:strong|b|em|i|span|a|code|small|mark)';
  const touching = slides.match(new RegExp(`[^\\s>]</${inline}><${inline}[\\s>][^<]*`, 'g')) ?? [];
  assert.deepEqual(touching, [], 'two inline elements with text touch: without their styles a reader sees one run-together word');
});

test('the Starter ZIP asks for the Node.js that its Slidev needs', () => {
  const manifest = JSON.parse(Buffer.from(starter['source/package.json']).toString('utf8'));
  assert.equal(manifest.engines.node, '>=22.22.0');
  assert.match(Buffer.from(starter['source/README.md']).toString('utf8'), /Node\.js 22\.22 or newer/);
});

test('the Slidev build fixture names what it contains and carries the license texts', () => {
  const notice = readFileSync(new URL('./fixtures/slidev-default-build.NOTICE.txt', import.meta.url), 'utf8');
  assert.equal(notice.match(/Permission is hereby granted, free of charge/g)?.length, 1, 'the MIT text once');
  for (const name of ['@slidev/client 53.1.0', 'vue 3.5.46', 'vue-router 5.5.1', 'katex 0.19.1', 'yaml 2.9.1', 'fuse.js 7.5.0', 'tslib 2.4.0']) {
    assert.ok(notice.includes(name), name);
  }
  assert.match(notice, /Apache License\s+Version 2\.0, January 2004/);
  assert.match(notice, /ISC License/);
  assert.match(notice, /KaTeX fonts are part of the katex package and are distributed under its\s+MIT License/);
  assert.doesNotMatch(notice, /Open Font License|OFL/, 'KaTeX ships its fonts under MIT');
});
