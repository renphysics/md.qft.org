import test from 'node:test';
import assert from 'node:assert/strict';
import { renderMarkdown, renderMarkdownSlides, type MarkdownResult, type SlidesMarkdownResult } from '../src/lib/render-markdown.ts';
import { EXAMPLES } from '../src/lib/examples.ts';
import katex from 'katex';
import { DEFAULT_DOCUMENT_SETTINGS, prepareDocumentHtml } from '../src/lib/document-presentation.ts';

// Sources where text touches a formula in the ways people write it, and in
// the ways the renderer must leave alone (emphasis, links, footnotes, code).
const TRICKY = [
  "If a quantity $N(t)$ grows at a constant proportional rate $r$, then",
  "Lists: $a$, $b$ and $a$/$b$ and ($x$) and ($E=mc^2$). Also $a$-$b$-$c$ and $a$$b$.",
  "The $n$-th term, $f$’s values, 2$\\pi$ radians, a $\\beta$-decay, $x$th power, 20 $^\\circ$C.",
  "其中我们把这个量记作$x$，它是一个实数变量$y$是另一个（$z$）。",
  "<b>$x$</b> &amp; \"$y$\" '$z$' and <$w$> and &$v$&",
  "*$x$*, [$y$](#a), $z$[^1] and **($q$)**.\n\n[^1]: A note with $w$.",
  "A failure $\\frac{1}{$, then ($x$ and ($\\frac{$).",
  "# Heading with $x$, and ($y$)\n\nText $z$.\n\n## Second ($a+b$)'s",
  "Escaped a\\$5 $x$, and \\($y$\\) and \\(z\\), done.",
  "Long (a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+b$), done. ($a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+b$), done.",
  "| $x$, | ($y$) |\n|---|---|\n| $z$. | w |",
  "Line $x$\n, newline and (\n$y$) here.",
  "Word$x$word and Superlongwordwithoutend$y$Anotherverylongwordhere.",
  "Une valeur $x$ : nombre, « $y$ », et $z$ !",
  "- item ($x$),\n- [ ] task $y$.\n\n> quote $z$!\n\n```\ncode $x$, here\n```\n\nand `$y$`, inline.",
  "$$x = 1$$\n\nDisplay then $y$; and \\[z\\], end.",
  "Lines in a formula ($a \\\\ b$), and ($\\text{a, b}$).",
  "# S\n\n$x$, y\n\n---\n\n($z$) and $\\frac{a}{b}$.",
];
const SOURCES = [...EXAMPLES.map((example) => example.source), ...TRICKY];
assert.equal(EXAMPLES.length, 7, 'the seven built-in examples');
const KEEP = '<span class="math-keep" style="white-space:nowrap">';

/**
 * The rendered HTML with every formula replaced by one mark and the keeping
 * spans taken away: what a reader sees outside the formulas, with its markup.
 */
function outsideFormulas(html: string): string {
  let out = '';
  let skipping = 0;
  const open: boolean[] = [];
  for (const part of html.match(/<[^>]*>|[^<]+/g) ?? []) {
    const closing = part.startsWith('</');
    const tag = part.startsWith('<');
    const voidTag = tag && (/\/>$/.test(part) || /^<(?:br|img|hr|input|wbr|path|line)\b/i.test(part));
    if (skipping) {
      if (closing) skipping -= 1;
      else if (tag && !voidTag) skipping += 1;
      continue;
    }
    if (part === '<span class="katex">' || part === '<span class="katex" style="white-space:nowrap">') {
      skipping = 1;
      if (!out.endsWith('\u0000')) out += '\u0000';
      continue;
    }
    // The break opportunity between two kept boxes of one formula belongs to the formula.
    if (part === '<wbr>' && out.endsWith('\u0000')) continue;
    if (part === KEEP) { open.push(true); continue; }
    if (closing && part === '</span>' && open.length && open[open.length - 1]) { open.pop(); continue; }
    if (tag && !closing && !voidTag && /^<span\b/.test(part)) open.push(false);
    else if (closing && part === '</span>') open.pop();
    out += part;
  }
  return out;
}

/** Each formula's boxes and MathML, in the order of the document. */
function formulaParts(html: string) {
  return {
    boxes: html.match(/<span class="katex-base">/g)?.length ?? 0,
    mathml: [...html.matchAll(/<span class="katex-mathml">([\s\S]*?)<\/math><\/span>/g)].map((match) => match[1]),
    visual: [...html.matchAll(/<span class="katex-html" aria-hidden="true">/g)].length,
  };
}

const facts = ({ errors, headings, words, mathCount }: MarkdownResult) => ({ errors, headings, words, mathCount });

const KATEX_KEPT = '<span class="katex" style="white-space:nowrap">';
const HTML_OPEN = '<span class="katex-html" aria-hidden="true">';
/** A formula as the renderer typesets it, without any keeping. */
const formula = (tex: string) => katex.renderToString(tex, { displayMode: false, output: 'htmlAndMathml', throwOnError: true, trust: false, strict: 'ignore', maxExpand: 1000, maxSize: 20 });
/** The inside of the only paragraph of a rendering. */
const paragraph = (html: string) => /^<p [^>]*>([\s\S]*)<\/p>\n$/.exec(html)![1];
/** One box of a formula's markup, and the parts around it. */
function split(html: string) {
  const mathml = /^<span class="katex">(<span class="katex-mathml">[\s\S]*?<\/math><\/span>)/.exec(html)![1];
  const visual = html.slice(html.indexOf(HTML_OPEN) + HTML_OPEN.length, -'</span></span>'.length);
  return { mathml, boxes: visual.split(/(?=<span class="katex-base">)/) };
}
const nowrap = (html: string) => html.replace(/^<span class="katex">/, KATEX_KEPT);
/** Every character outside the tags, MathML included: what is copied and read aloud, in order. */
const textOf = (html: string) => html.replace(/<[^>]*>/g, '');

test('a formula of one box followed by a comma: the formula does not wrap, and the comma and the rest are ordinary text', () => {
  const r = formula('r');
  assert.equal(paragraph(renderMarkdown('rate $r$, then').html), `rate ${nowrap(r)}, then`);
  assert.equal(paragraph(renderMarkdown('rate $r$, then', { keepTextWithMath: false }).html), `rate ${r}, then`);
  const study = renderMarkdown(EXAMPLES.find((example) => example.id === 'study-notes')!.source).html;
  assert.ok(study.includes(`proportional rate ${nowrap(r)}, then</p>`), 'the first example');
});

test('a formula of several boxes followed by a comma: only its last box is held, in a KaTeX span of its own', () => {
  const html = formula('a+b=c');
  const { mathml, boxes } = split(html);
  assert.equal(boxes.length, 3);
  assert.equal(paragraph(renderMarkdown('The sum $a+b=c$, then more.').html),
    `The sum <span class="katex">${mathml}${HTML_OPEN}${boxes[0]}${boxes[1]}</span></span>${KATEX_KEPT}${HTML_OPEN}${boxes[2]}</span></span>, then more.`);
});

test('a formula of one box with a bracket before it and a bracket and comma after it', () => {
  const x = formula('x');
  assert.equal(paragraph(renderMarkdown('so ($x$), done').html), `so ${KEEP}(${nowrap(x)}</span>), done`);
  const two = split(formula('E=mc^2'));
  // Two boxes, both kept: the <wbr> lets a line break between them (Firefox would not break there otherwise).
  assert.equal(paragraph(renderMarkdown('or ($E=mc^2$).').html),
    `or ${KEEP}(${KATEX_KEPT}${two.mathml}${HTML_OPEN}${two.boxes[0]}</span></span></span><wbr>${KATEX_KEPT}${HTML_OPEN}${two.boxes[1]}</span></span>).`);
});

test('a formula followed by a space, by a Chinese character or by text at the end is left as it is', () => {
  for (const source of ['A $a+b$ then', 'A $x$ then', '记作$x$是一个实数', '记作$a+b$是', 'End $a+b$']) {
    assert.equal(renderMarkdown(source).html, renderMarkdown(source, { keepTextWithMath: false }).html, source);
  }
});

test('a code span, a link or emphasis beside a formula gives it nothing, and nothing is shown twice', () => {
  // A mutation that took the kept text from any neighbour, not only from plain text, showed the code twice.
  const x = formula('x');
  const cases: [string, string][] = [
    ['a $x$`, c`', `a ${x}<code>, c</code>`],
    ['a `c(`$x$ b', `a <code>c(</code>${x} b`],
    ['a $x$[, l](#a) b', `a ${x}<a href="#a">, l</a> b`],
    ['a [l (](#a)$x$ b', `a <a href="#a">l (</a>${x} b`],
    ['a $x$*, e* b', `a ${x}<em>, e</em> b`],
    ['a *e (*$x$ b', `a <em>e (</em>${x} b`],
    ['a **($x$)** b', `a <strong>${KEEP}(${nowrap(x)}</span>)</strong> b`],
  ];
  for (const [source, expected] of cases) assert.equal(paragraph(renderMarkdown(source).html), expected, source);
});

test('the text after a formula is rendered whole and escaped exactly as without the option', () => {
  const x = formula('x');
  assert.equal(paragraph(renderMarkdown('a $x$"<&> b').html), `a ${nowrap(x)}&quot;&lt;&amp;&gt; b`);
  assert.equal(paragraph(renderMarkdown('a $x$, <b> & "c"').html), `a ${nowrap(x)}, &lt;b&gt; &amp; &quot;c&quot;`);
  assert.equal(paragraph(renderMarkdown('a $x$ <&"').html), paragraph(renderMarkdown('a $x$ <&"', { keepTextWithMath: false }).html));
  assert.equal(paragraph(renderMarkdown('"$x$" and <$y$>&').html), `${KEEP}&quot;${nowrap(x)}</span>&quot; and &lt;${formula('y')}&gt;&amp;`,
    'kept text before a formula is escaped too; an angle bracket is not kept');
});

test('for every example and tricky source, the text outside the formulas is exactly what it was', () => {
  for (const [index, source] of SOURCES.entries()) {
    for (const render of [renderMarkdown, renderMarkdownSlides]) {
      const kept = render(source);
      const plain = render(source, { keepTextWithMath: false });
      const label = `${render.name} of source ${index + 1}`;
      assert.equal(outsideFormulas(kept.html), outsideFormulas(plain.html), label);
      assert.deepEqual(formulaParts(kept.html).mathml, formulaParts(plain.html).mathml, `${label}: the MathML of each formula, once and in order`);
      assert.equal(formulaParts(kept.html).boxes, formulaParts(plain.html).boxes, `${label}: every box is still there`);
      assert.deepEqual(facts(kept), facts(plain), `${label}: headings, words, formulas and errors`);
      const failed = (kept.html.match(/class="math-error/g) ?? []).length;
      assert.equal(formulaParts(kept.html).mathml.length + failed, kept.mathCount, `${label}: one MathML part per formula`);
      const spans = (result: MarkdownResult) => 'slides' in result ? (result as SlidesMarkdownResult).slides.map((slide) => [slide.startLine, slide.endLine]) : [];
      assert.deepEqual(spans(kept), spans(plain), `${label}: the lines of each slide`);
    }
  }
});

test('the examples do have kept text and held boxes, so the comparison above is not empty', () => {
  const total = (part: RegExp) => SOURCES.reduce((sum, source) => sum + (renderMarkdown(source).html.match(part) ?? []).length, 0);
  const wrapped = total(/class="math-keep"/g);
  const held = total(/<span class="katex" style="white-space:nowrap">/g) - wrapped;
  assert.ok(wrapped > 10, `${wrapped} kept runs before a formula`);
  assert.ok(held > 30, `${held} boxes held for the text after them`);
});

test('with the option on and off, the text of the rendering is the same, character for character', () => {
  for (const [index, source] of SOURCES.entries()) {
    for (const render of [renderMarkdown, renderMarkdownSlides]) {
      assert.equal(textOf(render(source).html), textOf(render(source, { keepTextWithMath: false }).html), `${render.name} of source ${index + 1}`);
    }
  }
});

/**
 * The text and elements that stand inside a math-keep span after its KaTeX
 * span. Chromium's search does not find a phrase that starts in such text
 * and goes on outside the span, so there must never be any.
 */
function afterKatexInKeep(html: string): string[] {
  const found: string[] = [];
  // For each open element: whether it is a math-keep span, whether its KaTeX child has closed, whether it is a KaTeX span.
  const stack: { keep: boolean; katexClosed: boolean; katex: boolean }[] = [];
  for (const part of html.match(/<[^>]*>|[^<]+/g) ?? []) {
    const parent = stack[stack.length - 1];
    if (part.startsWith('</')) {
      const closed = stack.pop();
      const holder = stack[stack.length - 1];
      if (closed?.katex && holder?.keep) holder.katexClosed = true;
      continue;
    }
    if (parent?.keep && parent.katexClosed) found.push(part);
    if (!part.startsWith('<')) continue;
    if (/\/>$/.test(part) || /^<(?:br|img|hr|input|wbr)\b/i.test(part)) continue;
    stack.push({ keep: part.startsWith('<span class="math-keep"'), katexClosed: false, katex: /^<span class="katex"[ >]/.test(part) });
  }
  return found;
}

test('no math-keep span holds anything after its formula, over the examples and over every combination of a few pieces', () => {
  assert.deepEqual(afterKatexInKeep('<p><span class="math-keep" style="white-space:nowrap">(<span class="katex">x</span>,</span></p>'), [','], 'the check finds such text');
  const sources = [...SOURCES];
  const before = ['', '(', 'a', ' ', '2', '« ', '[', 'कि', '“', '*e*', '`c`'];
  const tex = ['x', 'a+b', 'a\\\\ b', '\\frac{'];
  const after = [',', ' then', '-th', '’s', '),', '', '，', '是', '`c`', '*e*', '[l](#a)', '”'];
  for (const b of before) for (const t of tex) for (const a of after) {
    for (const second of ['$y$', '$c+d$']) for (const end of ['', '.', ') x', '-1']) sources.push(`${b}$${t}$${a}${second}${end}`);
  }
  assert.ok(sources.length > 4000);
  for (const source of sources) {
    for (const render of [renderMarkdown, renderMarkdownSlides]) {
      const html = render(source).html;
      assert.deepEqual(afterKatexInKeep(html), [], `${render.name}: ${JSON.stringify(source)}`);
      assert.equal(textOf(html), textOf(render(source, { keepTextWithMath: false }).html), `${render.name}: ${JSON.stringify(source)}`);
    }
  }
});

test('text between two formulas: the formula before it holds its last box, the one after it takes its opening bracket', () => {
  const x = formula('x');
  const y = formula('y');
  assert.equal(paragraph(renderMarkdown('$x$) and ($y$').html), `${nowrap(x)}) and ${KEEP}(${nowrap(y)}</span>`);
  assert.equal(paragraph(renderMarkdown('$x$/$y$').html), `${nowrap(x)}/${y}`);
  assert.equal(paragraph(renderMarkdown(String.raw`$x$(a\(y\)`).html), `${x}(${KEEP}a${nowrap(y)}</span>`, 'the text after x begins with a bracket, which x does not hold; y keeps the letter that touches it');
  assert.equal(paragraph(renderMarkdown('with f($x$) here').html), `with f${KEEP}(${nowrap(x)}</span>) here`, 'the bracket is kept, the word before it is not');
  assert.equal(paragraph(renderMarkdown(String.raw`$x$-2\(y\)`).html), `${nowrap(x)}-${KEEP}2${nowrap(y)}</span>`);
});

test('a source with no text beside its formulas renders byte for byte as before', () => {
  const source = '# Title $x$\n\nA formula $a+b$ in a sentence and $c$ here.\n\n$$\\int_0^1 f$$\n\n- $x$\n- *$y$*\n\n[link $z$](#title)';
  for (const render of [renderMarkdown, renderMarkdownSlides]) {
    const kept = render(source);
    assert.doesNotMatch(kept.html, /math-keep/);
    assert.deepEqual(kept, render(source, { keepTextWithMath: false }));
  }
});

test('text beside a formula that failed stays beside it, once', () => {
  const html = renderMarkdown('A failure ($\\frac{1}{$), then.').html;
  assert.match(html, /A failure \(<span class="math-error" title="[^"]*">\\frac\{1\}\{<\/span>\), then\./);
  assert.doesNotMatch(html, /math-keep/);
});

test('text that is not plain text beside a formula is left as it was', () => {
  const html = renderMarkdown('*($x$)*, [$y$](#a), $z$[^1] and `($w$)`.\n\n[^1]: Note.').html;
  assert.match(html, /<em><span class="math-keep"[^>]*>\(<span class="katex" style="white-space:nowrap">/, 'inside the emphasis, the brackets are plain text');
  assert.match(html, /<\/em>, <a href="#a"><span class="katex">/, 'the formula in the link is not held for the comma after the link');
  assert.match(html, /<\/span><\/a>, /);
  assert.match(html, / <span class="katex"><span class="katex-mathml">(?:(?!<\/sup>)[\s\S])*?<sup class="footnote-ref">/, 'nor the formula before a footnote mark');
  assert.match(html, /<code>\(\$w\$\)<\/code>/);
});

test('the table of contents of an exported document reads the same heading text', () => {
  const source = '# Title ($x$), done\n\n## Growth of ($a+b$)’s size\n\n## The $n$-th term\n\nText.';
  const contents = (html: string) => /<nav class="document-contents"[\s\S]*?<\/nav>/.exec(prepareDocumentHtml(html, 'T', { ...DEFAULT_DOCUMENT_SETTINGS, toc: true }))?.[0];
  const kept = contents(renderMarkdown(source).html);
  assert.ok(kept?.includes('Growth of (a+b)’s size'), kept);
  assert.equal(kept, contents(renderMarkdown(source, { keepTextWithMath: false }).html));
});

test('a digit written against a formula stays with it; a dollar sign after a digit does not open a formula', () => {
  const html = renderMarkdown(String.raw`an angle of 2\(\pi\) radians, not 2$\pi$`).html;
  assert.match(html, /an angle of <span class="math-keep" style="white-space:nowrap">2<span class="katex" style="white-space:nowrap">/);
  assert.match(html, /not 2\$\\pi\$<\/p>/);
});
