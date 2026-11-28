import test from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import { KEEP_LIMIT, divideText, keepWithMath, leadingKeep, trailingKeep } from '../src/lib/math-glue.ts';

const typeset = (tex: string) => katex.renderToString(tex, { displayMode: false, output: 'htmlAndMathml', throwOnError: true });
const KEEP = '<span class="math-keep" style="white-space:nowrap">';
const KATEX_KEPT = '<span class="katex" style="white-space:nowrap">';
const count = (html: string, part: string) => html.split(part).length - 1;
/** A formula kept whole: its own KaTeX span does not wrap either (see math-glue.ts). */
const nowrap = (html: string) => html.replace(/^<span class="katex">/, KATEX_KEPT);

test('the text after a formula keeps its closing punctuation and attached letters', () => {
  const cases: [string, string][] = [
    [', then it does so for ever', ','],
    ['. Positive values give growth', '.'],
    [') that satisfies the relation', ')'],
    ['), which is the result', '),'],
    ['-th term of the long series', '-th'],
    ['’s values with the second', '’s'],
    ["'s values", "'s"],
    ['-decay within a few seconds', '-decay'],
    ['th power', 'th'],
    ['; it does not depend on scale', ';'],
    ['… and so on', '…'],
    ['% of the total', '%'],
    ['°C at noon', '°C'],
    ['–5 inclusive', '–5'],
    [' : une valeur', ' :'],
    ['»', '»'],
    ['，它是一个实数变量', '，'],
    ['。下一句', '。'],
    ['）的值', '）'],
    ['-фактор', '-фактор'],
    ['-ά', '-ά'],
    // A quotation mark that touches a formula closes there, whatever its shape: „x“ in German, »x« in Danish.
    ['“ und sie gilt', '“'],
    ['‘ ist klein', '‘'],
    ['« og derfor', '«'],
    ['” och sedan', '”'],
  ];
  for (const [text, kept] of cases) assert.equal(trailingKeep(text), kept, JSON.stringify(text));
});

test('nothing is kept after a formula when a space, a Chinese character or a markup character follows it', () => {
  for (const text of [' grows at a rate', '', '\n', '是一个实数变量', '的值', ' , spaced', '*', '[', '<b>', '&amp;', '—which']) {
    assert.equal(trailingKeep(text), '', JSON.stringify(text));
  }
});

test('the text before a formula keeps its opening punctuation and attached letters or digits', () => {
  const cases: [string, string][] = [
    ['the population is doubled every time (', '('],
    ['one full turn is an angle of 2', '2'],
    ['the famous and short relation (', '('],
    ['quoted “', '“'],
    ['German „', '„'],
    ['« ', ''],
    ['« ', '« '],
    ['（', '（'],
    ['记作「', '「'],
    ['a [', '['],
    ['¿', '¿'],
    // And one that touches a formula from the left opens there: »x« in Danish, ”x” in Swedish.
    ['formlen »', '»'],
    ['sagt ‚', '‚'],
    ['formeln ”', '”'],
  ];
  for (const [text, kept] of cases) assert.equal(leadingKeep(text), kept, JSON.stringify(text));
  for (const text of ['at a constant rate ', '', '其中我们把这个量记作', 'end.', 'x)', 'value:']) assert.equal(leadingKeep(text), '', JSON.stringify(text));
});

test('a kept run is at most 16 characters; beyond that only the punctuation stays', () => {
  assert.equal(KEEP_LIMIT, 16);
  assert.equal(trailingKeep('-abcdefghijklmno rest'), '-abcdefghijklmno', 'exactly 16 is kept');
  assert.equal(trailingKeep('-abcdefghijklmnop rest'), '-', '17 keeps only the hyphen');
  assert.equal(trailingKeep('abcdefghijklmnopqrstuvwxyz'), '');
  assert.equal(trailingKeep(')'.repeat(30)), ')'.repeat(16));
  assert.equal(leadingKeep('x (abcdefghijklmno'), '(abcdefghijklmno', 'exactly 16 is kept');
  assert.equal(leadingKeep('x (abcdefghijklmnop'), '', 'a run of 17 that ends in a letter keeps nothing');
  assert.equal(leadingKeep('x (Superlongwordindeed'), '', 'the bracket of a long word is not beside the formula');
  assert.equal(leadingKeep(`x ${'y'.repeat(20)}((`), '((', 'a long run keeps the brackets beside the formula');
  assert.equal(leadingKeep('Understandingexponential'), '');
  assert.equal(leadingKeep('('.repeat(30)), '('.repeat(16));
});

test('text between two formulas belongs first to the formula before it', () => {
  assert.deepEqual(divideText('/', true, true), { forPrevious: '/', rest: '', forNext: '' });
  assert.deepEqual(divideText(', ', true, true), { forPrevious: ',', rest: ' ', forNext: '' });
  assert.deepEqual(divideText(') and (', true, true), { forPrevious: ')', rest: ' and ', forNext: '(' });
  assert.deepEqual(divideText('-2', true, true), { forPrevious: '-2', rest: '', forNext: '' });
  assert.deepEqual(divideText(') and (', false, true), { forPrevious: '', rest: ') and ', forNext: '(' });
  assert.deepEqual(divideText(') and (', true, false), { forPrevious: ')', rest: ' and (', forNext: '' });
  assert.deepEqual(divideText(') and (', false, false), { forPrevious: '', rest: ') and (', forNext: '' });
  for (const text of ['x', '((', '))', '-th (', 'a', '', '(2', '2(']) {
    for (const before of [false, true]) for (const after of [false, true]) {
      const parts = divideText(text, before, after);
      assert.equal(parts.forPrevious + parts.rest + parts.forNext, text, 'nothing is lost or doubled');
    }
  }
});

test('a formula of one box is wrapped whole with its kept text', () => {
  const html = typeset('r');
  assert.equal(count(html, 'class="katex-base"'), 1);
  assert.equal(keepWithMath('', html, ','), `${KEEP}${nowrap(html)},</span>`);
  assert.equal(keepWithMath('(', html, ')'), `${KEEP}(${nowrap(html)})</span>`);
  assert.equal(keepWithMath('', html, ''), html, 'without kept text the formula is unchanged');
});

/** Every character of the markup outside its tags, the MathML's included: what is copied and what is read aloud. */
const text = (markup: string) => markup.replace(/<[^>]+>/g, '');

test('the first box goes with the text before, the last with the text after, and the MathML stays once, at the front', () => {
  const html = typeset('a+b=c');
  assert.equal(count(html, 'class="katex-base"'), 3);
  const both = keepWithMath('(', html, '),');
  assert.equal(count(both, 'class="katex-mathml"'), 1);
  assert.equal(count(both, 'class="katex-base"'), 3);
  assert.equal(count(both, KEEP), 2);
  const head = both.slice(0, both.indexOf('<span class="katex">'));
  assert.ok(head.startsWith(`${KEEP}(${KATEX_KEPT}<span class="katex-mathml">`), 'the MathML comes first, with the first box');
  assert.equal(count(head, 'class="katex-base"'), 1);
  const rest = both.slice(head.length);
  const middle = rest.slice(0, rest.indexOf(KEEP));
  const tail = rest.slice(middle.length);
  assert.equal(count(middle, 'class="katex-base"'), 1, 'the box between them is in no kept span');
  assert.equal(count(middle, 'class="katex-mathml"'), 0);
  assert.doesNotMatch(middle, /white-space:nowrap/);
  assert.ok(tail.startsWith(`${KEEP}${KATEX_KEPT}<span class="katex-html" aria-hidden="true"><span class="katex-base">`));
  assert.ok(tail.endsWith('),</span>'));
  // What is copied or read aloud does not change: the same characters in the same order, the MathML's first.
  assert.equal(text(both), `(${text(html)}),`);

  const after = keepWithMath('', typeset('E=mc^2'), '.');
  assert.equal(count(after, KEEP), 1);
  assert.match(after, /^<span class="katex"><span class="katex-mathml">/, 'without text before, the MathML stays where it was');
  assert.ok(after.endsWith('</span></span>.</span>'));
  assert.equal(text(after), `${text(typeset('E=mc^2'))}.`);
  const before = keepWithMath('(', typeset('E=mc^2'), '');
  assert.ok(before.startsWith(`${KEEP}(${KATEX_KEPT}<span class="katex-mathml">`));
  assert.equal(count(before, KEEP), 1);
  assert.equal(count(before, 'class="katex-mathml"'), 1);
  assert.equal(text(before), `(${text(typeset('E=mc^2'))}`);
});

test('two boxes with kept text on both sides: each box goes with its own text, and nothing empty is left between them', () => {
  const html = typeset('E=mc^2');
  const both = keepWithMath('(', html, ')');
  assert.equal(count(both, KEEP), 2);
  assert.equal(count(both, 'class="katex-mathml"'), 1);
  assert.equal(count(both, 'class="katex-base"'), 2);
  assert.equal(count(both, '<span class="katex">'), 0);
  assert.equal(text(both), `(${text(html)})`);
});

test('kept text is escaped like the rest of the text', () => {
  const html = typeset('x');
  assert.equal(keepWithMath('<&"', html, '>\''), `${KEEP}&lt;&amp;&quot;${nowrap(html)}&gt;'</span>`);
  const long = typeset('a+b');
  const both = keepWithMath('"', long, '"&');
  assert.ok(both.startsWith(`${KEEP}&quot;${KATEX_KEPT}`));
  assert.ok(both.endsWith('&quot;&amp;</span>'));
});

test('a formula with a line break of its own is never kept whole, so it still wraps', () => {
  // Kept whole, 'a+b+…=p \\\\ q+r=s' could not wrap and stuck out of a phone's screen.
  const lines = typeset('a+b\\\\ c+d');
  assert.match(lines, /katex-newline/);
  const kept = keepWithMath('(', lines, ').');
  assert.equal(count(kept, KEEP), 2, 'the first and the last box are kept with their text');
  assert.equal(count(kept, 'class="katex-mathml"'), 1);
  const headEnd = kept.indexOf('<span class="katex">');
  const middle = kept.slice(headEnd, kept.lastIndexOf(KEEP));
  assert.match(middle, /katex-newline/, 'the line break stays between the parts');
  assert.doesNotMatch(middle, /white-space:nowrap/, 'the parts between the first and the last box wrap as before');
  assert.equal(text(kept), `(${text(lines)}).`);
  // A side on which the formula does not begin or end with a box keeps its text beside it, unwrapped.
  const endsWithBreak = typeset('a+b').replace(/<\/span><\/span>$/, '<span class="mspace katex-newline"></span></span></span>');
  assert.equal(keepWithMath('', endsWithBreak, ','), `${endsWithBreak},`);
  const mixed = keepWithMath('(', endsWithBreak, ',');
  assert.equal(count(mixed, KEEP), 1, 'the first box is kept with the bracket');
  assert.ok(mixed.endsWith('</span></span>,'), 'the comma stands beside the formula');
  assert.equal(text(mixed), `(${text(endsWithBreak)},`);
});

test('markup of a shape we do not know, and a formula that failed, keep their text beside them as before', () => {
  const mathml = katex.renderToString('a+b', { output: 'mathml' });
  assert.equal(keepWithMath('(', mathml, ','), `(${mathml},`, 'no visual part');
  const textBetween = typeset('a+b').replace('</span><span class="katex-base">', '</span>stray<span class="katex-base">');
  assert.equal(keepWithMath('', textBetween, ','), `${textBetween},`, 'text between the boxes');
  const unclosed = '<span class="katex"><span class="katex-html" aria-hidden="true"><span class="katex-base"><br>';
  assert.equal(keepWithMath('', unclosed, ','), `${unclosed},`, 'markup that does not close');
  const followed = `${typeset('a+b')}<span>z</span>`;
  assert.equal(keepWithMath('(', followed, ')'), `(${followed})`, 'something after the end of the formula');
  const empty = '<span class="katex"><span class="katex-html" aria-hidden="true"></span></span>';
  assert.equal(keepWithMath('(', empty, ')'), `(${empty})`, 'no parts at all');
  const error = '<span class="math-error" title="x">\\frac{</span>';
  assert.equal(keepWithMath('(', error, ')'), `(${error})`, 'a formula that failed');
  assert.equal(keepWithMath('<', error, '>'), `&lt;${error}&gt;`, 'and the text is still escaped');
});
