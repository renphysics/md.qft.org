import test from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import { KEEP_LIMIT, keepWithMath, keepsAfter, leadingKeep } from '../src/lib/math-glue.ts';

const typeset = (tex: string) => katex.renderToString(tex, { displayMode: false, output: 'htmlAndMathml', throwOnError: true });
const KEEP = '<span class="math-keep" style="white-space:nowrap">';
const KATEX_KEPT = '<span class="katex" style="white-space:nowrap">';
const HTML_OPEN = '<span class="katex-html" aria-hidden="true">';
const count = (html: string, part: string) => html.split(part).length - 1;
/** A formula kept whole: its own KaTeX span does not wrap either (see math-glue.ts). */
const nowrap = (html: string) => html.replace(/^<span class="katex">/, KATEX_KEPT);
/** The MathML and the boxes of KaTeX's markup, as the module reads them. */
function pieces(html: string) {
  const mathml = /^<span class="katex">(<span class="katex-mathml">[\s\S]*?<\/math><\/span>)/.exec(html)![1];
  const visual = html.slice(html.indexOf(HTML_OPEN) + HTML_OPEN.length, -'</span></span>'.length);
  const boxes = visual.split(/(?=<span class="katex-base">)/);
  assert.equal(boxes.join(''), visual);
  return { mathml, boxes };
}

test('a formula holds its last box when the text after it begins with closing punctuation or an attached letter', () => {
  const kept = [', then it does so for ever', '. Positive values give growth', ') that satisfies the relation', '), which is the result',
    '-th term of the long series', '’s values with the second', "'s values", 'th power', '; it does not depend on scale', '… and so on',
    '% of the total', '°C at noon', '–5 inclusive', '»', '，它是一个实数变量', '。下一句', '）的值', '-фактор', 'ά', '/2', ' m', ' kg',
    '‰', '′', '́ a combining mark',
    // A quotation mark that touches a formula closes there, whatever its shape: „x“ in German, »x« in Danish.
    '“ und sie gilt', '‘ ist klein', '« og derfor', '” och sedan',
    // Only the first character counts now: a long word is no reason to let go.
    '-abcdefghijklmnopqrstuvwxyz'];
  for (const text of kept) assert.equal(keepsAfter(text), true, JSON.stringify(text));
});

test('nothing is held after a formula when a space, a Chinese character or a markup character follows it', () => {
  for (const text of [' grows at a rate', '', '\n', '是一个实数变量', '的值', ' , spaced', '*', '[', '(', '<b>', '&amp;', '—which', 'क']) {
    assert.equal(keepsAfter(text), false, JSON.stringify(text));
  }
});

test('the text before a formula keeps the opening marks that touch it, or else the letters or digits that touch it', () => {
  const cases: [string, string][] = [
    ['the population is doubled every time (', '('],
    ['one full turn is an angle of 2', '2'],
    // The word before an opening mark is not kept: no line breaks between a letter and the mark anyway,
    // and kept with the formula the word could not be broken where it does not fit.
    ['the function f(', '('],
    ['ein Gleichgewichts(', '('],
    ['sin(', '('],
    ['he wrote x“', '“'],
    ['about 5\u00a0', '\u00a0'],
    ['2(', '('],
    // A digit that touches the formula is kept; the bracket before it cannot be parted from the digit anyway.
    ['a turn of (2', '2'],
    ['the wave ψ', 'ψ'],
    ['the famous and short relation (', '('],
    ['quoted “', '“'],
    ['German „', '„'],
    ['« ', ''],
    ['«\u00a0', '«\u00a0'],
    ['« \u00a0', '\u00a0'],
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

test('at most 16 characters are kept before a formula: a longer run of letters is not kept, and of many opening marks the 16 nearest', () => {
  assert.equal(KEEP_LIMIT, 16);
  assert.equal(leadingKeep('x abcdefghijklmnop'), 'abcdefghijklmnop', 'a run of exactly 16 letters is kept');
  assert.equal(leadingKeep('x (abcdefghijklmnop'), 'abcdefghijklmnop', 'the bracket before the letters is not part of the run');
  assert.equal(leadingKeep('x abcdefghijklmnopq'), '', 'a run of 17 letters is not kept');
  assert.equal(leadingKeep('x (Superlongwordindeed'), '', 'the bracket of a long word is not beside the formula');
  assert.equal(leadingKeep(`x ${'y'.repeat(20)}((`), '((', 'the brackets beside the formula, without the word before them');
  assert.equal(leadingKeep('Understandingexponential'), '');
  assert.equal(leadingKeep('('.repeat(30)), '('.repeat(16));
  // A run of mixed brackets longer than the limit keeps the 16 nearest the formula, not the first 16.
  assert.equal(leadingKeep(`x ${'[{('.repeat(7)}`), '([{([{([{([{([{(', 'the last 16 of 21, not the first 16');
  assert.equal(leadingKeep(`a ${'['.repeat(5)}${'('.repeat(16)}`), '('.repeat(16));
});

test('the limit before a formula counts characters, not UTF-16 code units, and never cuts a character in two', () => {
  const digit = '\u{1D7CE}'; // MATHEMATICAL BOLD DIGIT ZERO, a Nd character outside the BMP
  assert.equal(digit.length, 2);
  assert.equal(leadingKeep(`x ${digit.repeat(9)}`), digit.repeat(9), 'nine such digits are 18 code units but 9 characters');
  assert.equal(leadingKeep(`x ${digit.repeat(16)}`), digit.repeat(16), 'exactly 16 characters');
  assert.equal(leadingKeep(`x ${digit.repeat(17)}`), '', '17 characters: nothing');
  assert.equal(leadingKeep(`x ${digit.repeat(20)}(`), '(', 'the bracket alone, whatever stands before it');
  for (let n = 0; n < 40; n += 1) {
    for (const text of [digit.repeat(n), `(${digit.repeat(n)}`, `${'('.repeat(n)}${digit}`, `a${digit.repeat(n)}(`]) {
      const kept = leadingKeep(text);
      assert.ok(text.endsWith(kept), JSON.stringify(text));
      assert.doesNotMatch(kept, /^[\uDC00-\uDFFF]/, 'no lone low surrogate at the start');
      assert.ok(Array.from(kept).length <= KEEP_LIMIT);
    }
  }
});

test('a kept run before a formula never begins with a combining mark whose base letter stays outside', () => {
  assert.equal(leadingKeep('कि'), '', 'the Devanagari vowel sign without its letter is not kept');
  assert.equal(leadingKeep('इसमें कि'), '');
  assert.equal(leadingKeep('בְּ'), '', 'Hebrew points');
  assert.equal(leadingKeep('بِ'), '', 'an Arabic vowel mark');
  assert.equal(leadingKeep('é'), 'é', 'é written as e and a combining accent is kept whole');
  assert.equal(leadingKeep('caf é'), 'é');
  assert.equal(leadingKeep('कि('), '(', 'the marks are dropped from the start; the bracket stays');
  assert.equal(leadingKeep('́́'), '');
});

test('a formula of one box followed by a kept mark: its one KaTeX span does not wrap, with nothing else in it', () => {
  const html = typeset('r');
  assert.equal(count(html, 'class="katex-base"'), 1);
  assert.equal(keepWithMath('', html, true), nowrap(html));
  assert.equal(keepWithMath('', html, false), html, 'without kept text the formula is unchanged');
});

test('a formula of several boxes followed by a kept mark: the last box gets a KaTeX span of its own that does not wrap', () => {
  const html = typeset('a+b=c');
  const { mathml, boxes } = pieces(html);
  assert.equal(boxes.length, 3);
  assert.equal(keepWithMath('', html, true),
    `<span class="katex">${mathml}${HTML_OPEN}${boxes[0]}${boxes[1]}</span></span>${KATEX_KEPT}${HTML_OPEN}${boxes[2]}</span></span>`);
});

test('text before a formula goes with its first box into a span that does not wrap, and the MathML stays once, at the front', () => {
  const html = typeset('a+b=c');
  const { mathml, boxes } = pieces(html);
  assert.equal(keepWithMath('(', html, false),
    `${KEEP}(${KATEX_KEPT}${mathml}${HTML_OPEN}${boxes[0]}</span></span></span><span class="katex">${HTML_OPEN}${boxes[1]}${boxes[2]}</span></span>`);
  assert.equal(keepWithMath('(', html, true),
    `${KEEP}(${KATEX_KEPT}${mathml}${HTML_OPEN}${boxes[0]}</span></span></span><span class="katex">${HTML_OPEN}${boxes[1]}</span></span>${KATEX_KEPT}${HTML_OPEN}${boxes[2]}</span></span>`);
  const two = typeset('E=mc^2');
  const parts = pieces(two);
  // Firefox does not break between two elements that both do not wrap: without the <wbr>, (E=mc²) could not wrap at all.
  assert.equal(keepWithMath('(', two, true),
    `${KEEP}(${KATEX_KEPT}${parts.mathml}${HTML_OPEN}${parts.boxes[0]}</span></span></span><wbr>${KATEX_KEPT}${HTML_OPEN}${parts.boxes[1]}</span></span>`,
    'two boxes with kept text on both sides: a line may still break between them');
  assert.doesNotMatch(keepWithMath('(', two, false), /<wbr>/, 'the second box wraps by itself when it is not held');
  assert.doesNotMatch(keepWithMath('', two, true), /<wbr>/, 'and so does the first when nothing is kept before it');
  assert.doesNotMatch(keepWithMath('(', html, true), /<wbr>/, 'three boxes have a part between the two that wraps');
});

/** What stands side by side at the top of a piece of markup: each element by its opening tag, each text as it is. */
function siblings(markup: string): string[] {
  const top: string[] = [];
  let depth = 0;
  for (const part of markup.match(/<[^>]*>|[^<]+/g) ?? []) {
    if (part.startsWith('</')) { depth -= 1; continue; }
    if (depth === 0) top.push(part);
    if (part.startsWith('<') && !/\/>$/.test(part) && !/^<(?:br|img|hr|input|wbr|path|line)\b/i.test(part)) depth += 1;
  }
  return top;
}

test('two elements that do not wrap never stand side by side inside one formula', () => {
  const fixed = (tag: string | undefined) => !!tag && /^<span [^>]*style="white-space:nowrap"/.test(tag);
  assert.deepEqual(siblings('<span class="a">x<b>y</b></span>z<wbr><span class="b"></span>'), ['<span class="a">', 'z', '<wbr>', '<span class="b">']);
  let pairs = 0;
  for (const tex of ['r', 'a+b', 'E=mc^2', 'a+b=c', '\\frac{a}{b}=\\frac{c}{d}', 'a+b\\\\ c+d', 'a=b=c=d', '\\sqrt{x}+1']) {
    const html = typeset(tex);
    for (const leading of ['', '(', '„', '2']) for (const hold of [false, true]) {
      const top = siblings(keepWithMath(leading, html, hold));
      for (let index = 1; index < top.length; index += 1) {
        assert.ok(!(fixed(top[index - 1]) && fixed(top[index])), `${tex} ${JSON.stringify(leading)} ${hold}: ${top.join(' ')}`);
      }
      if (top.includes('<wbr>')) pairs += 1;
    }
  }
  assert.ok(pairs >= 9, `${pairs} formulas of two boxes with both ends kept were among them`);
});

test('a formula of one box with a bracket on both sides: the wrapper holds the opening bracket and the whole formula, not the closing one', () => {
  const html = typeset('r');
  assert.equal(keepWithMath('(', html, true), `${KEEP}(${nowrap(html)}</span>`);
  assert.equal(keepWithMath('(', html, false), `${KEEP}(${nowrap(html)}</span>`);
});

/** Every character of the markup outside its tags, the MathML's included: what is copied and what is read aloud. */
const text = (markup: string) => markup.replace(/<[^>]+>/g, '');

test('the characters of a formula are the same, in the same order, whatever is kept', () => {
  for (const tex of ['r', 'a+b=c', 'E=mc^2', '\\frac{a}{b}', 'a+b\\\\ c+d']) {
    const html = typeset(tex);
    for (const leading of ['', '(', '2', '« ']) for (const hold of [false, true]) {
      assert.equal(text(keepWithMath(leading, html, hold)), `${leading}${text(html)}`, `${tex} ${JSON.stringify(leading)} ${hold}`);
      assert.equal(count(keepWithMath(leading, html, hold), 'class="katex-mathml"'), 1);
      assert.equal(count(keepWithMath(leading, html, hold), 'class="katex-base"'), count(html, 'class="katex-base"'));
    }
  }
});

test('kept text is escaped like the rest of the text', () => {
  const html = typeset('x');
  assert.equal(keepWithMath('<&"', html, true), `${KEEP}&lt;&amp;&quot;${nowrap(html)}</span>`);
  assert.ok(keepWithMath('"', typeset('a+b'), true).startsWith(`${KEEP}&quot;${KATEX_KEPT}`));
});

test('a formula with a line break of its own is never kept whole, so it still wraps', () => {
  // Kept whole, 'a+b+…=p \\\\ q+r=s' could not wrap and stuck out of a phone's screen.
  const lines = typeset('a+b\\\\ c+d');
  assert.match(lines, /katex-newline/);
  const kept = keepWithMath('(', lines, true);
  assert.equal(count(kept, KEEP), 1, 'the first box is kept with the bracket');
  assert.equal(count(kept, KATEX_KEPT), 2, 'and the last box is held');
  const middle = kept.slice(kept.indexOf('<span class="katex">'), kept.lastIndexOf(KATEX_KEPT));
  assert.match(middle, /katex-newline/, 'the line break stays between the parts');
  assert.doesNotMatch(middle, /white-space:nowrap/, 'the parts between the first and the last box wrap as before');
  assert.equal(text(kept), `(${text(lines)}`);
  // A side on which the formula does not begin or end with a box is left as it is.
  const endsWithBreak = typeset('a+b').replace(/<\/span><\/span>$/, '<span class="mspace katex-newline"></span></span></span>');
  assert.equal(keepWithMath('', endsWithBreak, true), endsWithBreak);
  const mixed = keepWithMath('(', endsWithBreak, true);
  assert.equal(count(mixed, KEEP), 1, 'the first box is kept with the bracket');
  assert.equal(count(mixed, KATEX_KEPT), 1, 'and nothing is held at the end');
  assert.ok(mixed.endsWith('<span class="mspace katex-newline"></span></span></span>'));
});

test('markup of a shape we do not know, and a formula that failed, are left as they are, with the text beside them', () => {
  const mathml = katex.renderToString('a+b', { output: 'mathml' });
  assert.equal(keepWithMath('(', mathml, true), `(${mathml}`, 'no visual part');
  const textBetween = typeset('a+b').replace('</span><span class="katex-base">', '</span>stray<span class="katex-base">');
  assert.equal(keepWithMath('', textBetween, true), textBetween, 'text between the boxes');
  const unclosed = '<span class="katex"><span class="katex-html" aria-hidden="true"><span class="katex-base"><br>';
  assert.equal(keepWithMath('', unclosed, true), unclosed, 'markup that does not close');
  const followed = `${typeset('a+b')}<span>z</span>`;
  assert.equal(keepWithMath('(', followed, true), `(${followed}`, 'something after the end of the formula');
  const empty = '<span class="katex"><span class="katex-html" aria-hidden="true"></span></span>';
  assert.equal(keepWithMath('(', empty, true), `(${empty}`, 'no parts at all');
  const error = '<span class="math-error" title="x">\\frac{</span>';
  assert.equal(keepWithMath('(', error, true), `(${error}`, 'a formula that failed');
  assert.equal(keepWithMath('<', error, false), `&lt;${error}`, 'and the text is still escaped');
});
