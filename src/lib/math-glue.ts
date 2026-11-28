/**
 * Keep the text that belongs to an inline formula on the formula's line.
 *
 * KaTeX draws an inline formula as a row of boxes (one per stretch between
 * relations and operators), and Chromium allows a line break before and after
 * each box whatever character stands beside it, so a comma could start a line
 * and an opening bracket could end one. Only the white-space of a box's parent
 * decides that break. We therefore move the first and the last box into a
 * KaTeX span of their own that does not wrap and put each, with its
 * neighbouring text, into a span that does not wrap either; the boxes between
 * them can still wrap as before. A formula of one box is kept whole. A
 * formula with a line break of its own (written with \\) has parts that are
 * not boxes: only a box is ever moved, and the formula is never kept whole,
 * so it wraps as before.
 *
 * What stays with a formula: after it, closing punctuation, an apostrophe or a
 * hyphen and a directly attached run of Latin, Greek or Cyrillic letters or
 * digits (as in "-th", "’s", "°C"); before it, opening punctuation and such a
 * run (as the 2 in 2π). The quotation marks ' " ‘ ’ ‚ “ ” „ « » ‹ › are kept
 * on either side: which mark opens and which closes differs between
 * languages (“x” in English, „x“ in German, »x« in Danish), but a mark that
 * touches a formula belongs to it. A non-breaking space is kept on either
 * side, because whoever typed it asked for no break there. Chinese or
 * Japanese text is not kept: a break beside it is normal there. A full-width
 * comma is kept.
 *
 * The price: a box and the marks kept with it cannot be parted, so a box that
 * nearly fills its line sticks out by the width of those marks, where before
 * the marks went to the next line.
 */

/** A kept run longer than this keeps only its punctuation. */
export const KEEP_LIMIT = 16;

const WORD = String.raw`\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Nd}\p{M}`;
// A no-break space and a narrow no-break space, written as escapes because they cannot be seen in source.
const SPACE = String.raw`\u00a0\u202f`;
const QUOTES = String.raw`'"‘’‚“”„«»‹›`;
const CLOSERS = String.raw`,.;:!?%)\]}\-\/‐‑–…‰°′″` + QUOTES
  + String.raw`、。，．：；！？）］｝〉》」』】〕〗` + SPACE;
const OPENERS = String.raw`(\[{¿¡` + QUOTES
  + String.raw`（［｛〈《「『【〔〖` + SPACE;
const AFTER = new RegExp(`^[${CLOSERS}${WORD}]+`, 'u');
const AFTER_PUNCTUATION = new RegExp(`^[${CLOSERS}]+`, 'u');
const BEFORE = new RegExp(`[${OPENERS}${WORD}]+$`, 'u');
const BEFORE_PUNCTUATION = new RegExp(`[${OPENERS}]+$`, 'u');

/** The characters at the start of the text after a formula that stay with it. */
export function trailingKeep(text: string): string {
  const head = text.slice(0, KEEP_LIMIT + 1);
  const run = AFTER.exec(head)?.[0] ?? '';
  if (run.length <= KEEP_LIMIT) return run;
  return (AFTER_PUNCTUATION.exec(head)?.[0] ?? '').slice(0, KEEP_LIMIT);
}

/** The characters at the end of the text before a formula that stay with it. */
export function leadingKeep(text: string): string {
  // Only the end of the text can matter; a long paragraph is never searched.
  const tail = text.slice(-(KEEP_LIMIT + 1));
  const run = BEFORE.exec(tail)?.[0] ?? '';
  if (run.length <= KEEP_LIMIT) return run;
  return (BEFORE_PUNCTUATION.exec(tail)?.[0] ?? '').slice(-KEEP_LIMIT);
}

export interface DividedText {
  /** Kept by the formula before this text. */
  forPrevious: string;
  /** Shown as ordinary text. */
  rest: string;
  /** Kept by the formula after this text. */
  forNext: string;
}

/**
 * Share a text between the formulas beside it. The renderer asks this both
 * for the text itself and for each formula, so every character is shown
 * exactly once. Text between two formulas goes first to the one before it.
 */
export function divideText(text: string, afterFormula: boolean, beforeFormula: boolean): DividedText {
  const forPrevious = afterFormula ? trailingKeep(text) : '';
  const remaining = text.slice(forPrevious.length);
  const forNext = beforeFormula ? leadingKeep(remaining) : '';
  return { forPrevious, rest: remaining.slice(0, remaining.length - forNext.length), forNext };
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
 * The markup of a typeset inline formula with the text kept before and after
 * it. Where the text cannot be kept safely it stands beside the formula, as
 * it did before: beside markup that is not KaTeX's (a formula that failed),
 * beside KaTeX markup of a shape we do not know, and on a side where the
 * formula does not begin or end with a box. Only a formula of one box is
 * kept whole, because it could not wrap anyway; a longer one keeps wrapping
 * between its parts.
 */
export function keepWithMath(leading: string, html: string, trailing: string): string {
  if (!leading && !trailing) return html;
  const before = escapeText(leading);
  const after = escapeText(trailing);
  const split = splitParts(html);
  if (!split || !split.parts.length) return `${before}${html}${after}`;
  const { mathml } = split;
  const parts = [...split.parts];
  if (parts.length === 1) {
    return isBox(parts[0]) ? `${KEEP}${before}${KATEX_KEPT}${html.slice(KATEX_OPEN.length)}${after}</span>` : `${before}${html}${after}`;
  }
  const first = leading && isBox(parts[0]) ? parts.shift()! : '';
  const last = trailing && isBox(parts[parts.length - 1]) ? parts.pop()! : '';
  // The MathML is what a screen reader reads and what comes first when the
  // formula is copied: it stays once, with the first part of the formula.
  const head = first ? `${KEEP}${before}${KATEX_KEPT}${mathml}${HTML_OPEN}${first}${CLOSE}</span>` : before;
  const middle = parts.length || !first ? `${KATEX_OPEN}${first ? '' : mathml}${HTML_OPEN}${parts.join('')}${CLOSE}` : '';
  const tail = last ? `${KEEP}${KATEX_KEPT}${HTML_OPEN}${last}${CLOSE}${after}</span>` : after;
  return `${head}${middle}${tail}`;
}
