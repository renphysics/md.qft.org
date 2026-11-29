/**
 * End-to-end checks that the text beside an inline formula stays on the formula's line, wherever rendered Markdown is shown.
 *
 * What depends on the browser's fonts and line breaking: the sweeps (whether a
 * kept character starts or ends a line, whether anything sticks out, on how
 * many lines a long formula sits) and the overflow step. They are measured in
 * Chromium, at widths at which every box fits on a line with the mark after
 * it (all boxes here are short). What does not: the markup (where the spans
 * are and which do not wrap, compared between the views), the text outside
 * the formulas, and the search step, which asks only whether a phrase is found.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { until } from './harness.mjs';

export const title = 'Text beside inline formulas';

// [name, text before, formula, text after, what happens to the text after, what is kept before the formula]
// 'held': the last box does not wrap, and Chromium 158 was measured not to
// break before such a character after it (, . ; : ! ? ) ] } and /, the
// quotation marks ' " ‘ ’ “ ” « » ‹ ›, a no-break space, the full-width
// closers except ： and ；). 'loose': the last box does not wrap either,
// which holds the text in Firefox, but Chromium may still break before a
// hyphen, a letter, a digit, % or °, the low quotation marks ‚ and „, and
// the full-width ： and ；, as it did before (see math-glue.ts). false: the
// text after is not kept. The text before is kept when it ends in an opening
// mark or a digit: its last character, unless the sixth entry names more
// (two marks, or a run of digits).
const CASES = [
  ['first example', 'If a quantity $N(t)$ grows at a constant proportional rate ', 'r', ', then', 'held'],
  ['full stop', 'the solution is ', 'N(t)=N_0e^{rt}', '. Positive values give growth', 'held'],
  ['closing bracket', 'with a doubling time (written ', 'T', ') that satisfies the relation', 'held'],
  ['opening bracket', 'the population is doubled every time (', 'T', ' hours) in this simple model', false],
  ['both brackets', 'a quantity that we shall call here (', 'x^2', ') for brevity in the text', 'held'],
  ['both, two boxes', 'the famous and short relation (', 'E=mc^2', ') holds in every such frame', 'held'],
  ['-th', 'this is true for the first and the ', 'n', '-th term of the long series', 'loose'],
  ['’s', 'we may now compare the first of ', 'f', '’s values with the second', 'held'],
  ['-decay', 'the nucleus then undergoes a ', '\\beta', '-decay within a few seconds', 'loose'],
  // A dollar sign right before a letter does not close a formula; \) does.
  ['th', 'we then raise the whole sum to the ', '\\(n\\)', 'th power in this case', 'loose'],
  ['°C', 'the water in the lake is then at ', '20', '°C at noon on most days', 'loose'],
  ['%', 'the rate of growth is then about ', '5', '% of the total in each year', 'loose'],
  // A dollar sign right after a digit does not open a formula; \( does.
  ['digit before', 'one full turn is an angle of 2', '\\(\\pi\\)', ' radians in these units', false],
  ['full-width comma', '其中我们把这个量记作', 'x', '，它是一个实数变量', 'held'],
  ['full-width bracket', '其中我们把这个量记作（', 'x', '）是一个实数变量并且随时间变化', 'held'],
  ['Chinese text after', '其中我们把这个量记作', 'x', '是一个实数变量并且随时间变化的量就是这样', false],
  ['long sum', 'we then obtain the long sum ', 'a+b+c+d+e+f+g+h+i+j=k+l+m+n+o+p+q', ', which is the result', 'held'],
  ['long, brackets', 'we then obtain the long sum (', 'a+b+c+d+e+f+g+h+i+j=k+l+m+n+o+p+q', '), which is the result', 'held'],
  ['colon', 'there is only one value that we need here, ', 'x', ': it is the length of the rod', 'held'],
  ['question mark', 'and so what is the value of the number ', 'x', '? Nobody knows it yet', 'held'],
  ['exclamation mark', 'and so we find at last the result ', 'x=1', '! This was easy to see', 'held'],
  ['square brackets', 'on the closed and bounded interval [', 'a', '] of the real line here', 'held'],
  ['curly brackets', 'the set is then written in short as {', 'a', '} in the rest of this text', 'held'],
  ['fraction', 'the ratio of the two is then ', '\\frac{a}{b}', '; it does not depend on scale', 'held'],
  // A formula with a line break of its own must keep wrapping: kept whole, it stuck out of a phone's screen.
  ['line break in formula', 'we get the two lines (', 'a+b+c+d+e+f+g+h+i+j+k+l+m+n+o=p \\\\ q+r=s', '), so it works', 'held'],
  // German closes a quotation with the mark that opens one in English.
  ['German quotes', 'die Formel der Energie lautet „', 'E=mc^2', '“ und sie gilt in jedem System', 'held'],
  ['English quotes', 'and then he wrote the short word “', 'x', '” in his notes on the board', 'held'],
  ['Danish quotes', 'og derfor skriver vi formlen »', 'x', '» i resten af denne tekst', 'held'],
  ['no-break space', 'the length of the rod is then about ', '20', ' m in this simple model', 'held'],
  ['slash', 'the ratio of the two values is then ', 'a', '/b in the units we use', 'held'],
  // Kept by the renderer, held by Firefox, not by Chromium.
  ['full-width colon', '其中我们把这个量记作', 'x', '：它是一个实数变量并且随时间变化', 'loose'],
  ['low quotation mark', 'der Wert der Energie ist hier dann ', 'E', '„ und so geht der Satz weiter', 'loose'],
  // The word before an opening bracket is not kept; the bracket is.
  ['word and bracket', 'we then take the value of the function f(', 'x', ') at this point of the line', 'held'],
  // Every opening mark that touches the formula is kept, and every digit of a run that touches it.
  ['two marks', 'so heißt es dann im Text an dieser Stelle („', 'x', '“) und der Satz geht weiter', 'held', '(„'],
  ['two digits', 'six full turns are then an angle of 12', '\\(\\pi\\)', ' radians in these units', false, '12'],
];
const SOURCE = `# Text beside formulas\n\n${CASES.map(([, before, tex, after]) => `${before}${tex.startsWith('\\(') ? tex : `$${tex}$`}${after}`).join('\n\n')}\n`;
// The first case has a formula of its own, of one box, before the one that is measured.
const MEASURED = CASES.map(([name, before, , after, kept, keptBefore]) => ({
  name, before: before.replace(/\$[^$]*\$/g, ''), after, keepBefore: /[([{\d„“»（]$/.test(before), keptBefore: keptBefore ?? (/[([{\d„“»（]$/.test(before) ? before.slice(-1) : ''),
  keepAfter: kept === 'held', holdBox: Boolean(kept), skipBoxes: /\$/.test(before) ? 1 : 0,
}));

/**
 * In the page: give the sized element each width in turn and record, for
 * each case paragraph, whether a kept character starts a line or is left at
 * the end of one, whether anything sticks out, and on how many lines the
 * formula's boxes sit. A width of null measures the page as it is; match
 * keeps only the paragraphs that contain that text.
 */
function sweep({ paragraphs: selector, sizer, widths, cases, match }) {
  const paragraphs = [...document.querySelectorAll(selector)].filter((p) => p.querySelector('.katex') && (!match || p.textContent.includes(match)));
  if (paragraphs.length !== cases.length) return { error: `${paragraphs.length} paragraphs with formulas for ${cases.length} cases` };
  const sized = sizer ? [document.querySelector(sizer)] : paragraphs;
  const found = { strandedAfter: [], strandedBefore: [], overflow: [], textChanged: [], markup: [], lines: {} };
  // The text outside the formulas is the text of the source: no kept character lost, doubled or moved.
  paragraphs.forEach((p, index) => {
    const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    let outside = '';
    for (let node; (node = walker.nextNode());) if (!node.parentElement.closest('.katex')) outside += node.data;
    const expected = cases[index].before + cases[index].after;
    if (outside !== expected) found.textChanged.push(`${cases[index].name}: ${JSON.stringify(outside)} for ${JSON.stringify(expected)}`);
    // Nothing stands in a kept span after its formula: Chromium's search does not find a phrase that starts there.
    for (const keep of p.querySelectorAll('.math-keep')) {
      const katex = [...keep.childNodes].findIndex((node) => node.nodeType === 1 && node.classList.contains('katex'));
      if (katex < 0 || katex !== keep.childNodes.length - 1) found.markup.push(`${cases[index].name}: something after the formula in a kept span`);
    }
    // A kept span holds, before its formula, exactly the marks or the digits that touch the formula: not the word before them.
    const kept = [...p.querySelectorAll('.math-keep')].map((keep) => [...keep.childNodes].filter((node) => node.nodeType === 3).map((node) => node.data).join(''));
    const expectedKept = cases[index].keptBefore ? [cases[index].keptBefore] : [];
    if (JSON.stringify(kept) !== JSON.stringify(expectedKept)) found.markup.push(`${cases[index].name}: kept before the formula ${JSON.stringify(kept)}, not ${JSON.stringify(expectedKept)}`);
    // Two elements that do not wrap never stand side by side in one formula, as Firefox does not break between them:
    // after a kept span comes text, or a part that wraps, or a <wbr>. An element without text between them changes nothing.
    for (const keep of p.querySelectorAll('.math-keep')) {
      let next = keep.nextSibling;
      // A comment, like an element without text, gives a line no place to break.
      while (next && (next.nodeType === 8 || (next.nodeType === 1 && next.localName !== 'wbr' && !next.textContent))) next = next.nextSibling;
      if (next?.nodeType === 1 && next.localName !== 'wbr' && getComputedStyle(next).whiteSpace === 'nowrap') found.markup.push(`${cases[index].name}: two elements that do not wrap stand side by side`);
    }
    // The text after the formula is ordinary text; when it is kept, the last box's own KaTeX span does not wrap.
    const boxes = [...p.querySelectorAll('.katex-html > .katex-base')];
    const holder = boxes[boxes.length - 1].closest('.katex');
    if (cases[index].holdBox && getComputedStyle(holder).whiteSpace !== 'nowrap') found.markup.push(`${cases[index].name}: the last box wraps`);
    const textAfter = [...p.childNodes].filter((node) => node.nodeType === 3 && node.data.startsWith(cases[index].after));
    if (textAfter.length !== 1) found.markup.push(`${cases[index].name}: the text after the formula is not ordinary text of the paragraph`);
  });
  for (const width of widths) {
    for (const element of width === null ? [] : sized) {
      element.style.setProperty('width', `${width}px`, 'important');
      element.style.setProperty('max-width', 'none', 'important');
    }
    paragraphs.forEach((p, index) => {
      const item = cases[index];
      // The measured formula's boxes, wherever the keeping has put them; in
      // the first case they follow the one box of N(t).
      const boxes = [...p.querySelectorAll('.katex-html > .katex-base')].slice(item.skipBoxes);
      const first = boxes[0].getBoundingClientRect();
      const last = boxes[boxes.length - 1].getBoundingClientRect();
      const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      const nodes = [];
      for (let node; (node = walker.nextNode());) if (!node.parentElement.closest('.katex')) nodes.push(node);
      const at = (offset) => {
        let rest = offset;
        for (const node of nodes) {
          if (rest < node.data.length) {
            const range = document.createRange();
            range.setStart(node, rest);
            range.setEnd(node, rest + 1);
            return { rect: range.getBoundingClientRect(), char: node.data[rest] };
          }
          rest -= node.data.length;
        }
        return undefined;
      };
      const previous = at(item.before.length - 1);
      const next = at(item.before.length);
      if (item.keepAfter && next && next.rect.top > last.top + last.height * 0.6) found.strandedAfter.push(`${item.name} at ${width}`);
      if (item.keepBefore && previous && first.top > previous.rect.top + previous.rect.height * 0.6) found.strandedBefore.push(`${item.name} at ${width}`);
      const right = p.getBoundingClientRect().right;
      if (p.scrollWidth > p.clientWidth + 1 || [...p.querySelectorAll('.katex-base, .math-keep')].some((element) => element.getBoundingClientRect().right > right + 1)) {
        found.overflow.push(`${item.name} at ${width}`);
      }
      const lines = new Set(boxes.map((box) => Math.round(box.getBoundingClientRect().top))).size;
      found.lines[item.name] = Math.max(found.lines[item.name] ?? 0, lines);
    });
  }
  for (const element of sized) { element.style.removeProperty('width'); element.style.removeProperty('max-width'); }
  return found;
}

/** The markup of each case paragraph, for comparing where the same Markdown is shown. */
function caseMarkup(selector) {
  return [...document.querySelectorAll(selector)].filter((p) => p.querySelector('.katex')).map((p) => p.innerHTML);
}

// The search phrases begin in the text right after a formula and go on in the text of the paragraph.
const FIND_PHRASES = [', then', '-th term', '’s values', ') that'];
const FIND_SOURCE = '# Find\n\nThe rate $r$, then it grows.\n\nThe $n$-th term of the series.\n\nWe compare $f$’s values here.\n\nA time (written $T$) that holds.\n';
const OVERFLOW_SOURCE = '# Die $\\mathrm{CO_2}$-Konzentrationen\n\nDie $\\mathrm{CO_2}$-Konzentrationen\n\n| Stoff | Wert |\n|---|---|\n| $\\mathrm{CO_2}$-Konzentrationen | $\\frac{a+b}{c}$-abhängig |\n';

const range = (from, to, step) => Array.from({ length: Math.floor((from - to) / step) + 1 }, (_, index) => from - index * step);

function assertKept(found, label) {
  assert.equal(found.error, undefined, `${label}: ${found.error}`);
  assert.deepEqual(found.strandedAfter, [], `${label}: kept text after a formula started a line`);
  assert.deepEqual(found.strandedBefore, [], `${label}: kept text before a formula was left at the end of a line`);
  assert.deepEqual(found.overflow, [], `${label}: something sticks out of its paragraph`);
  assert.deepEqual(found.textChanged, [], `${label}: the text outside the formulas is not the text of the source`);
  assert.deepEqual(found.markup, [], `${label}: the markup around the formulas`);
}

/** Download the workspace's standalone HTML and check that the math fonts it embeds reached the page in full. */
async function exportHtml(t, page, name) {
  const fonts = new Set();
  page.on('request', (request) => {
    if (request.resourceType() === 'fetch' && /\/KaTeX_[^/]+\.woff2$/.test(new URL(request.url()).pathname)) fonts.add(request.url());
  });
  await page.locator('[data-export-toggle]').click();
  const downloading = page.waitForEvent('download');
  await page.locator('[data-export-html]').click();
  const file = resolve(t.artifacts, name);
  await (await downloading).saveAs(file);
  const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
  const embedded = new Set([...(await readFile(file, 'utf8')).matchAll(/url\("data:font\/woff2;base64,([A-Za-z0-9+/=]+)"\)/g)]
    .map((match) => digest(Buffer.from(match[1], 'base64'))));
  const delivered = new Set();
  for (const url of fonts) {
    const answer = await fetch(url);
    if (answer.ok && embedded.has(digest(Buffer.from(await answer.arrayBuffer())))) delivered.add(url);
  }
  // As in the slides suite: GitHub's runner can report such fetches as aborted all the same.
  t.setAsideDelivered((url) => delivered.has(url));
  return file;
}

async function openOffline(t, file) {
  const offline = await t.newContext({ offline: true });
  const page = t.observe(await offline.newPage());
  await page.goto(pathToFileURL(file).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  return { offline, page };
}

export default async function run(t) {
  const { context, page } = await t.newPage({ acceptDownloads: true, viewport: { width: 1280, height: 880 } });
  await context.addInitScript(() => { window.print = () => {}; });
  let preview;

  await t.step('In the first example, in the Split view of a window of 1280 by 880, the comma after r stays on the line of r, also at 401 widths of that sentence', async () => {
    await t.openWorkspace(page, '?example=study-notes');
    const sentence = page.locator('[data-preview] p', { hasText: 'If a quantity' });
    await sentence.locator('.katex').first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    // This is the width at which the comma used to start a line with the fonts of the development machine.
    const found = await page.evaluate(sweep, { paragraphs: '[data-preview] p', match: 'If a quantity', sizer: null, widths: [null], cases: [MEASURED[0]] });
    assertKept(found, 'first example');
    // With other fonts the line ends elsewhere: every width of the sentence is tried, so the place is passed whatever the fonts are.
    const swept = await page.evaluate(sweep, { paragraphs: '[data-preview] p', match: 'If a quantity', sizer: null, widths: range(640, 240, 1), cases: [MEASURED[0]] });
    assertKept(swept, 'first example, 401 widths');
    assert.equal(await sentence.locator('.math-keep').count(), 0, 'the comma is ordinary text, in no kept span');
    assert.equal(await sentence.locator('.katex').last().evaluate((katex) => getComputedStyle(katex).whiteSpace), 'nowrap', 'the formula r does not wrap');
  });

  await t.step('In the preview, across 401 widths, no held character starts a line or kept one ends a line, nothing sticks out, and a long formula still wraps', async () => {
    await page.locator('[data-file-input]').setInputFiles({ name: 'beside-formulas.md', mimeType: 'text/markdown', buffer: Buffer.from(SOURCE) });
    await until(async () => (await page.locator('[data-preview] h1').first().textContent().catch(() => '')) === 'Text beside formulas', 'the imported document');
    await page.evaluate(() => document.fonts.ready);
    preview = await page.evaluate(caseMarkup, '[data-preview] p');
    assert.equal(preview.length, CASES.length);
    const found = await page.evaluate(sweep, { paragraphs: '[data-preview] p', sizer: '[data-preview]', widths: range(640, 240, 1), cases: MEASURED });
    assertKept(found, 'preview');
    assert.ok(found.lines['long sum'] >= 3 && found.lines['long, brackets'] >= 3, `the long formulas still wrap (${JSON.stringify(found.lines)})`);
    assert.equal(found.lines['first example'], 1);
  });

  await t.step('The print copy of Save PDF has the same markup and keeps the same text', async () => {
    await page.locator('[data-pdf]').click();
    await page.locator('[data-pdf-dialog]').waitFor({ state: 'visible' });
    await page.locator('[data-pdf-print]').click();
    await page.locator('.qft-print-document').waitFor({ state: 'attached' });
    await page.emulateMedia({ media: 'print' });
    try {
      await page.evaluate(() => document.fonts.ready);
      assert.deepEqual(await page.evaluate(caseMarkup, '.qft-print-document p'), preview);
      assertKept(await page.evaluate(sweep, { paragraphs: '.qft-print-document p', sizer: '.qft-print-document', widths: range(420, 240, 3), cases: MEASURED }), 'print');
    } finally {
      await page.emulateMedia({ media: 'screen' });
      await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    }
  });

  await t.step('The exported HTML document has the same markup and keeps the same text', async () => {
    const file = await exportHtml(t, page, 'math-glue-document.html');
    const { offline, page: exported } = await openOffline(t, file);
    assert.deepEqual(await exported.evaluate(caseMarkup, '.document-body p'), preview);
    assertKept(await exported.evaluate(sweep, { paragraphs: '.document-body p', sizer: null, widths: range(420, 240, 3), cases: MEASURED }), 'exported document');
    await offline.close();
  });

  await t.step('The Markdown slides preview and the exported slides have the same markup and keep the same text', async () => {
    await page.locator('[data-content-mode="slides"]').click();
    await page.locator('[data-slide-host] .reveal .slides p .katex').first().waitFor({ state: 'attached' });
    await page.evaluate(() => document.fonts.ready);
    assert.deepEqual(await page.evaluate(caseMarkup, '[data-slide-host] .reveal .slides p'), preview);
    assertKept(await page.evaluate(sweep, { paragraphs: '[data-slide-host] .reveal .slides p', sizer: null, widths: range(420, 240, 3), cases: MEASURED }), 'slides preview');
    const file = await exportHtml(t, page, 'math-glue-slides.html');
    const { offline, page: exported } = await openOffline(t, file);
    assert.deepEqual(await exported.evaluate(caseMarkup, '.reveal .slides p'), preview);
    assertKept(await exported.evaluate(sweep, { paragraphs: '.reveal .slides p', sizer: null, widths: range(420, 240, 3), cases: MEASURED }), 'exported slides');
    await offline.close();
  });

  await t.step('In the preview, the browser\'s search finds a phrase that begins right after a formula', async () => {
    // Chromium did not find these when the text after a formula was put into a span with the formula's last box.
    const search = await t.newPage({ viewport: { width: 1280, height: 880 } });
    await t.openWorkspace(search.page);
    await search.page.locator('[data-file-input]').setInputFiles({ name: 'find.md', mimeType: 'text/markdown', buffer: Buffer.from(FIND_SOURCE) });
    await until(async () => (await search.page.locator('[data-preview] h1').first().textContent().catch(() => '')) === 'Find', 'the imported document');
    await search.page.locator('[data-view-mode="preview"]').click();
    const results = await search.page.evaluate((phrases) => phrases.map((phrase) => {
      getSelection().removeAllRanges();
      const found = window.find(phrase, true, false, true);
      const selected = getSelection().toString();
      return { phrase, found, inPreview: Boolean(getSelection().anchorNode?.parentElement?.closest('[data-preview]')), selected };
    }), FIND_PHRASES);
    assert.deepEqual(results, FIND_PHRASES.map((phrase) => ({ phrase, found: true, inPreview: true, selected: phrase })));
    await search.context.close();
  });

  await t.step('At a window 360 pixels wide, a word joined to a formula by a hyphen does not make the preview scroll sideways', async () => {
    // Before, the whole word stayed with the formula and stuck out 38 pixels; the line breaks after the hyphen as it did before this work.
    const narrow = await t.newPage({ viewport: { width: 360, height: 800 } });
    await t.openWorkspace(narrow.page);
    await narrow.page.locator('[data-file-input]').setInputFiles({ name: 'co2.md', mimeType: 'text/markdown', buffer: Buffer.from(OVERFLOW_SOURCE) });
    await until(async () => ((await narrow.page.locator('[data-preview] h1').first().textContent().catch(() => '')) ?? '').startsWith('Die'), 'the imported document');
    await narrow.page.locator('[data-view-mode="preview"]').click();
    await narrow.page.evaluate(() => document.fonts.ready);
    await narrow.page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    const measured = await narrow.page.evaluate(() => {
      const preview = document.querySelector('[data-preview]');
      const scroller = document.querySelector('.preview-scroll');
      const heading = preview.querySelector('h1');
      const table = preview.querySelector('table');
      const right = (element) => element.getBoundingClientRect().right - parseFloat(getComputedStyle(element).paddingRight);
      // The right edge of everything in the block, text included, line by line.
      const furthest = (block) => {
        const contents = document.createRange();
        contents.selectNodeContents(block);
        return Math.max(...[...contents.getClientRects()].map((rect) => rect.right));
      };
      return {
        heading: Math.round(furthest(heading) - right(heading)) <= 0,
        paragraph: Math.round(furthest(preview.querySelector('p')) - right(preview.querySelector('p'))) <= 0,
        scroll: scroller.scrollWidth - scroller.clientWidth,
        table: [table.scrollWidth, table.clientWidth],
      };
    });
    assert.deepEqual(measured, { heading: true, paragraph: true, scroll: 0, table: [measured.table[1], measured.table[1]] }, JSON.stringify(measured));
    await narrow.context.close();
  });

  await context.close();
}
