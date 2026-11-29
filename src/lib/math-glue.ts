/**
 * Keep the text that belongs to an inline formula on the formula's line.
 *
 * KaTeX draws an inline formula as a row of boxes (one per stretch between
 * relations and operators, each an inline-block), and Chromium allows a line
 * break before and after each box whatever character stands beside it, so a
 * comma could start a line and an opening bracket could end one. Firefox has
 * the same fault.
 *
 * After a formula: the break right after a box is decided by the white-space
 * of the box's parent. When the text after a formula begins with a character
 * that belongs to it, the last box therefore goes into a KaTeX span of its own
 * that does not wrap, and the text stays outside, as ordinary text. Measured
 * in Firefox 159, this holds every such character. Measured in Chromium 158,
 * it holds , . ; : ! ? ) ] } and /, the quotation marks ' " ‘ ’ “ ” « » ‹ ›,
 * a no-break space, a no-break hyphen, a combining mark and the full-width
 * closers except ： and ；. It does not hold a hyphen, an en dash, …, %, ‰,
 * °, ′, ″, a letter, a digit, the low quotation marks ‚ and „, or the
 * full-width ： and ；: before these Chromium can still break, as before this
 * work (an em dash is not kept at all: it is spaced punctuation). The
 * text is not wrapped with the box: Chromium's search (window.find and the
 * search bar) does not find a phrase that starts in text after an
 * inline-block inside an element and goes on outside it, so ", then" or
 * "-th term" could not be found.
 *
 * Before a formula: a nowrap parent does nothing in Chromium for the text
 * before a box, so the kept text and the first box go together into a span
 * that does not wrap; text before the box inside such a span does not disturb
 * the search. Kept are the opening marks that touch the formula (brackets,
 * ¿ ¡, quotation marks, a no-break space; the 16 nearest). The word before
 * them is not kept: a kept word could not be broken where it does not fit.
 * (A line seldom ends between a letter and such a mark anyway: only before
 * a full-width bracket, or, in Chromium, where the word, the mark and the
 * first box together do not fit on a line. The mark then goes to the next
 * line with the formula. In Firefox the word is broken before its last
 * letter in that case.) Where a letter or digit touches the formula
 * instead, as the 2 in 2π, that run of Latin, Greek or Cyrillic letters or
 * digits is kept, when it is at most 16 characters.
 *
 * A formula of one box is kept whole; the boxes between the first and the
 * last wrap as before. A formula with a line break of its own (written with
 * \\) has parts that are not boxes: only a box is ever moved, and such a
 * formula is never kept whole, so it still wraps.
 *
 * Which quotation mark opens and which closes differs between languages (“x”
 * in English, „x“ in German, »x« in Danish), so a mark that touches a formula
 * counts on either side. Chinese or Japanese text is not kept: a break beside
 * it is normal there. A full-width comma is kept.
 *
 * What is not achieved:
 * - In Chromium the characters named above ("$n$-th", "$20$°C") can still go
 *   to the next line after a formula; in Firefox they stay. Holding them in
 *   Chromium needs a span around the text, and that span hides it from
 *   Chromium's search.
 * - When what stays together does not fit on one line (the last box and the
 *   mark after it; for a formula of one box also the mark kept before it,
 *   and the word that no browser parts from that mark), the mark after can
 *   still go to the next line. With an opening mark kept before a formula of
 *   one box, this also happens where the box and the mark after it alone
 *   would fit. Before this work the opening mark was then left at the end
 *   of the line above, and the mark after stayed with the formula: one of
 *   the two has to go, and the opening mark is the one that is kept.
 * - Before a formula the kept text and the first box are one piece that is
 *   not broken. A first box that nearly fills its line sticks out by the
 *   width of the kept text (in Firefox also by the last letter of a word
 *   that touches a kept mark), and a kept word of up to 16 letters is not
 *   broken where the page would otherwise break it.
 * - A mark that is held adds its width to the narrowest its box can be, and
 *   a word that touches a kept opening mark stands in one piece with the
 *   mark and the first box. A table column cannot become narrower than
 *   that, so a table that is squeezed can stick out by that much more.
 * - Formulas with nothing between them but a no-break space or a quotation
 *   mark stay together, as words joined that way do. A long row of them has
 *   no place where a line may end: Chromium breaks it only where it must,
 *   in Firefox it sticks out, and a table column cannot become narrower
 *   than the whole row. In Firefox a table column also cannot become
 *   narrower than a row of formulas joined by hyphens, although a
 *   paragraph wraps such a row.
 * - In slides, the text that Reveal.js keeps for screen readers has a space
 *   between a word and a kept opening mark ("f (" for "f(").
 * - Safari was not tested.
 */

/** The most characters (code points) that are kept before a formula: a longer run of letters or digits is not kept at all. */
export const KEEP_LIMIT = 16;

const WORD = String.raw`\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Nd}\p{M}`;
// A no-break space and a narrow no-break space, written as escapes because they cannot be seen in source.
const SPACE = String.raw`\u00a0\u202f`;
const QUOTES = String.raw`'"‘’‚“”„«»‹›`;
const CLOSERS = String.raw`,.;:!?%)\]}\-\/‐‑–…‰°′″` + QUOTES
  + String.raw`、。，．：；！？）］｝〉》」』】〕〗` + SPACE;
const OPENERS = String.raw`(\[{¿¡` + QUOTES
  + String.raw`（［｛〈《「『【〔〖` + SPACE;
const AFTER = new RegExp(`^[${CLOSERS}${WORD}]`, 'u');
const BEFORE_MARKS = new RegExp(`[${OPENERS}]+$`, 'u');
const BEFORE_WORD = new RegExp(`[${WORD}]+$`, 'u');
const COMBINING = /^\p{M}+/u;

/** Whether the text after a formula begins with a character that belongs to the formula. */
export function keepsAfter(text: string): boolean {
  return AFTER.test(text);
}

/** The last characters (code points) of a string, never cutting a surrogate pair. */
function lastCodePoints(text: string, count: number): string {
  // A code point is at most two code units; only the end of the text can matter.
  return Array.from(text.slice(-2 * count)).slice(-count).join('');
}

/**
 * The characters at the end of the text before a formula that stay with it:
 * the opening marks that touch the formula, or else the letters or digits
 * that touch it.
 */
export function leadingKeep(text: string): string {
  const tail = lastCodePoints(text, KEEP_LIMIT + 1);
  const marks = BEFORE_MARKS.exec(tail)?.[0];
  if (marks) return lastCodePoints(marks, KEEP_LIMIT);
  const word = BEFORE_WORD.exec(tail)?.[0] ?? '';
  if (Array.from(word).length > KEEP_LIMIT) return '';
  // A combining mark whose base letter stays outside (the vowel sign of कि) is not kept without it.
  return word.replace(COMBINING, '');
}

/** The same escaping as markdown-it gives a text token. */
function escapeText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const KEEP = '<span class="math-keep" style="white-space:nowrap">';
const KATEX_OPEN = '<span class="katex">';
// The site's style sheets reset text-wrap on .katex (to undo text-wrap:
// pretty), and that also resets the inherited nowrap. A style on the KaTeX
// span itself wins over any style sheet, so a kept box's parent never wraps.
const KATEX_KEPT = '<span class="katex" style="white-space:nowrap">';
const HTML_OPEN = '<span class="katex-html" aria-hidden="true">';
const BOX_OPEN = '<span class="katex-base">';
const TAG = String.raw`<(\/)?[A-Za-z][\w:-]*[^>]*?(\/)?>`;

const CLOSE = '</span></span>';

/**
 * The MathML and the parts of the visual half of KaTeX's inline markup. A
 * part is a box, or the marker of a line break written in the formula.
 * Undefined for markup of any other shape: no visual half, text between the
 * parts, tags that do not close, or anything after the formula's own end.
 */
function splitParts(html: string): { mathml: string; parts: string[] } | undefined {
  if (!html.startsWith(KATEX_OPEN)) return undefined;
  const start = html.indexOf(HTML_OPEN);
  if (start < 0) return undefined;
  const from = start + HTML_OPEN.length;
  const tag = new RegExp(TAG, 'g');
  tag.lastIndex = from;
  const parts: string[] = [];
  let depth = 0;
  let begin = from;
  for (let match; (match = tag.exec(html));) {
    if (match[1]) {
      if (depth === 0) {
        return match.index === begin && html.slice(match.index) === CLOSE ? { mathml: html.slice(KATEX_OPEN.length, start), parts } : undefined;
      }
      depth -= 1;
      if (depth === 0) {
        parts.push(html.slice(begin, tag.lastIndex));
        begin = tag.lastIndex;
      }
    } else if (!match[2]) {
      // Text between two parts is not a shape we know.
      if (depth === 0 && match.index !== begin) return undefined;
      depth += 1;
    }
  }
  return undefined;
}

const isBox = (part: string) => part.startsWith(BOX_OPEN);

/**
 * The markup of a typeset inline formula with the text kept before it, and
 * with its last box held when the text after it begins with a kept character
 * (that text is not part of this markup). Where nothing can be kept safely
 * the formula is as it was and the text stands beside it: beside markup that
 * is not KaTeX's (a formula that failed), beside KaTeX markup of a shape we
 * do not know, and on a side where the formula does not begin or end with a
 * box. Only a formula of one box is kept whole, because it could not wrap
 * anyway; a longer one keeps wrapping between its parts.
 */
export function keepWithMath(leading: string, html: string, holdEnd: boolean): string {
  if (!leading && !holdEnd) return html;
  const before = escapeText(leading);
  const split = splitParts(html);
  if (!split || !split.parts.length) return `${before}${html}`;
  const { mathml } = split;
  const parts = [...split.parts];
  if (parts.length === 1) {
    if (!isBox(parts[0])) return `${before}${html}`;
    const whole = `${KATEX_KEPT}${html.slice(KATEX_OPEN.length)}`;
    return leading ? `${KEEP}${before}${whole}</span>` : whole;
  }
  const first = leading && isBox(parts[0]) ? parts.shift()! : '';
  const last = holdEnd && isBox(parts[parts.length - 1]) ? parts.pop()! : '';
  // The MathML is what a screen reader reads and what comes first when the
  // formula is copied: it stays once, with the first part of the formula.
  const head = first ? `${KEEP}${before}${KATEX_KEPT}${mathml}${HTML_OPEN}${first}${CLOSE}</span>` : before;
  // Nothing is left between the two only when a formula of two boxes has both
  // of them kept. Firefox does not break between two elements that both do
  // not wrap, so such a formula could not wrap at all: a <wbr> says that a
  // line may break between the two boxes, as it could before.
  const middle = parts.length ? `${KATEX_OPEN}${first ? '' : mathml}${HTML_OPEN}${parts.join('')}${CLOSE}` : '<wbr>';
  const tail = last ? `${KATEX_KEPT}${HTML_OPEN}${last}${CLOSE}` : '';
  return `${head}${middle}${tail}`;
}
