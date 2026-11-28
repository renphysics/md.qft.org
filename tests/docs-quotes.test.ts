import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { formatDeckReport, namedAsOpened } from '../src/lib/deck-report';
import { describePresentationLimit } from '../src/lib/presentation-runtime';
import { SLIDEV_PROMPT_RELEASE, generateSlidevPrompt } from '../src/lib/slidev-prompt';
import { detectDeck } from '../src/lib/deck-detect';
import { siteFaqs } from '../src/lib/site-faq';

/** A documentation file with its line breaks and Markdown emphasis folded away, so a wrapped quotation reads as one line. */
function doc(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\*\*/g, '').replace(/\s+/g, ' ');
}

test('the documentation quotes the player\'s form and print sentences as the code writes them', () => {
  const readme = doc('README.md');
  const architecture = doc('docs/ARCHITECTURE.md');
  for (const code of ['form', 'print']) {
    const text = describePresentationLimit(code)?.text;
    assert.ok(text, code);
    assert.ok(readme.includes(text), `README.md quotes the ${code} sentence`);
    assert.ok(architecture.includes(text), `docs/ARCHITECTURE.md quotes the ${code} sentence`);
  }
});

test('the documentation quotes the report\'s Reveal.js rule for files and its reply for a ZIP as the code writes them', () => {
  const report = formatDeckReport({ kind: 'reveal', engine: 'reveal', entry: 'index.html', issues: [{ code: 'page-empty', severity: 'error', message: 'index.html is empty.', where: 'index.html' }] });
  const rule = 'Every other script, stylesheet, font and picture must be inside the presentation (inline in a single HTML file, pictures as data: URIs or inline SVG, or files in the ZIP beside it); nothing else may load from the internet while the presentation plays.';
  const reply = 'Reply: send back the complete corrected presentation as a ZIP with the same file names (the entry above at the top), fixing the notes above and changing nothing else.';
  assert.ok(report.includes(rule), 'the Reveal.js rules line');
  assert.ok(report.split('\n').includes(reply), 'the reply for a ZIP');
  for (const path of ['README.md', 'docs/ARCHITECTURE.md']) {
    const text = doc(path);
    assert.ok(text.includes(rule), `${path} quotes the rule`);
    assert.ok(text.includes(reply), `${path} quotes the reply`);
  }
});

test('the documentation quotes the advice for a single HTML file as the report writes it', () => {
  const issue = { code: 'missing-file', severity: 'warning' as const, message: 'The presentation refers to pic.png, but that file is not in it. Add the file to the ZIP.', where: 'pic.png' };
  const advice = namedAsOpened(issue, 'index.html', 'lesson.html').message.replace('The presentation refers to pic.png, but that file is not in it.', '');
  assert.equal(advice, ' Ask your AI assistant to put it inside the HTML file (a picture as a data: URI or inline SVG, a script or style inline), or make a ZIP of the HTML file together with that file.');
  for (const path of ['README.md', 'docs/ARCHITECTURE.md']) assert.ok(doc(path).includes(advice.trim()), `${path} quotes the advice`);
});

test('the documentation names the Slidev release that the Slidev instructions ask for', () => {
  const asked = `@slidev/cli ${SLIDEV_PROMPT_RELEASE} or newer`;
  assert.ok(generateSlidevPrompt({ topic: '', audience: '', language: '', duration: 45, mathLevel: '', demos: '' }).includes(asked));
  // A sentence may break anywhere in a document, so line breaks count as spaces.
  const plain = (path: string) => doc(path).replace(/<\/?code>/g, '').replace(/`/g, '').replace(/\s+/g, ' ');
  for (const path of ['README.md', 'src/pages/guide.astro', 'public/slidev/README.md', 'tools/slidev/README.md', 'docs/ARCHITECTURE.md']) {
    assert.ok(plain(path).includes(asked), `${path} names ${asked}`);
  }
  // The note for an older build is given below the same release.
  for (const path of ['README.md', 'src/pages/guide.astro', 'tools/slidev/README.md', 'docs/ARCHITECTURE.md']) {
    assert.ok(plain(path).includes(`a Slidev older than ${SLIDEV_PROMPT_RELEASE}`), `${path} says below which release a build gets the note`);
  }
});

test('the documentation describes the Slidev list in the words of the note', () => {
  // A small Slidev build that names a release older than the one the instructions ask for.
  const page = '<!doctype html><html><head><meta property="slidev:version" content="52.14.1"><script type="module" src="./assets/index-a.js"></script></head><body><div id="app"></div></body></html>';
  const files = new Map([['index.html', new TextEncoder().encode(page)], ['assets/index-a.js', new TextEncoder().encode('export{}')]]);
  const note = detectDeck(files).issues.find((issue) => issue.code === 'slidev-old-version')?.message ?? '';
  const words = "Slidev's own list of slide titles at the top right of every slide";
  assert.ok(note.includes(words), note);
  // Typographic apostrophes and line breaks do not count as a difference.
  const plain = (path: string) => doc(path).replace(/<\/?code>/g, '').replace(/[’‘]/g, "'");
  for (const path of ['README.md', 'src/pages/guide.astro', 'tools/slidev/README.md', 'docs/ARCHITECTURE.md']) {
    const text = plain(path);
    assert.ok(text.includes(words), `${path} describes the list as the note does`);
    // Every mention of the list in these documents uses the same words.
    for (const mention of text.matchAll(/list of slide[^.;:)]*/g)) assert.ok(mention[0].startsWith('list of slide titles at the top right of every slide'), `${path}: "${mention[0].slice(0, 80)}"`);
  }
  // Only a Slidev 52 build older than the release is said to play: Slidev 51 and 0.x builds may not.
  assert.doesNotMatch(plain('README.md'), /A build from a Slidev older than [\d.]+ \([^)]*\) plays/);
  // public/slidev/README.md names the release but does not describe the list.
  assert.doesNotMatch(plain('public/slidev/README.md'), /list of slide/);
});

test('the FAQ about Create with AI names the Slidev release that the instructions ask for', () => {
  const answer = siteFaqs.find((faq) => faq.question.startsWith('How do I ask AI to create slides'))?.answer ?? '';
  assert.ok(answer.includes(`Slidev needs an assistant that can run commands, or a computer with Node.js. Its instructions ask for Slidev ${SLIDEV_PROMPT_RELEASE} or newer;`), answer);
});
