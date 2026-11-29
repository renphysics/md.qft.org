/**
 * The harness itself, in its one exception. Every failed request fails a
 * suite, except a report that a download was aborted although the page had
 * received the file in full (see the class comment in harness.mjs). For the
 * site's Slidev example that proof is given for one request. This suite
 * holds the harness to it, with a context of its own whose records it reads:
 * no proof without the example saved and on show, and a download that was
 * really stopped (before the proof, after it, or in another page) still
 * counts as failed.
 *
 * The browser on the development machine never reports a delivered download
 * as aborted, so that one report is made up here: the proved request is
 * handed to the harness's listener as the browser on GitHub's runner hands
 * it over, with the error "net::ERR_ABORTED".
 *
 * A download that is stopped on purpose is held back before any answer.
 * Stopped after its first piece, it could already have arrived whole (a
 * local server sends 1.6 MB at once), and then the browser reports nothing.
 *
 * Where a step needs a request that was answered, the page reads the whole
 * file with a script of its own. Whatever a browser reports about those
 * requests of the suite itself is left out of the count: the runner's
 * browser reported even a request for the headers alone as aborted.
 */
import assert from 'node:assert/strict';
import { strToU8, zipSync } from 'fflate';
import { SuiteContext, sleep, until } from './harness.mjs';

export const title = 'The test harness sets aside only what is proved';

const EXAMPLE_TITLE = 'Quantum interference — Slidev';

/** In the page: ask for the example and stop the request before it is answered, as the page does when it gives a download up. */
async function stoppedDownload(page, url) {
  let release;
  const held = new Promise((resolve) => { release = resolve; });
  const hold = async (route) => { await held; await route.abort().catch(() => {}); };
  await page.route(url, hold);
  try {
    return await page.evaluate(async (target) => {
      const controller = new AbortController();
      const pending = fetch(target, { cache: 'no-store', signal: controller.signal });
      await new Promise((resolve) => setTimeout(resolve, 200));
      controller.abort();
      try { await pending; return 'answered'; } catch (error) { return error.name; }
    }, url);
  } finally {
    release();
    await page.unroute(url, hold);
  }
}

/** A small package of one's own that carries the example's title, as a teacher's own lesson might. */
function ownPackage() {
  const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Mine</title></head><body><main><h1>Mine</h1></main></body></html>';
  return Buffer.from(zipSync({
    'qft-presentation.json': strToU8(JSON.stringify({ format: 'qft-presentation', version: 1, engine: 'slidev', title: EXAMPLE_TITLE, entry: 'presentation.html' })),
    'presentation.html': strToU8(html),
  }));
}

/** The suite's own requests that were answered: what a browser reports about them is not counted. */
const answeredByTheSuite = new WeakSet();

/** In the page: read the whole example with a script of the page's own, so that the page's latest request for it was answered. */
async function readWhole(inner, page, url) {
  const size = await page.evaluate(async (target) => (await (await fetch(target, { cache: 'no-store' })).blob()).size, url);
  assert.ok(size > 1_000_000, `the whole example was read (${size} bytes)`);
  answeredByTheSuite.add(inner.latestRequests.get(page).get(url));
}

/** Hand a request to the harness's listener as failed with `error`, as the browser would report it. */
function reportAsFailed(page, request, error) {
  request.failure = () => ({ errorText: error });
  try { page.emit('requestfailed', request); } finally { delete request.failure; }
}

const short = (records) => records.map((record) => `${record.error} ${new URL(record.url).pathname.split('/').pop()}`);

export default async function run(t) {
  // A context of its own: the failures made here on purpose are read from it, and the suite's own record stays empty.
  const inner = new SuiteContext({ browser: t.browser, baseUrl: t.baseUrl, artifacts: t.artifacts, name: `${t.name} (inner)` });
  const url = new URL('slidev/interactive-physics.zip', t.baseUrl).href;
  const aborted = 'net::ERR_ABORTED interactive-physics.zip';
  const failed = 'net::ERR_FAILED interactive-physics.zip';
  /** The failed requests that count: all but reports about the suite's own answered requests. */
  const counted = () => inner.failedRequests.filter((record) => !answeredByTheSuite.has(record.request));
  try {
    const { page } = await inner.newPage();
    await inner.openWorkspace(page);
    let proved;

    await t.step('No proof for a page that has not asked for the example, does not show it, was never answered, or shows a package of one’s own with its title', async () => {
      await assert.rejects(inner.exampleDelivered(page), /this page has asked for the example/);
      // The page asks for the file and is answered, but shows no presentation.
      await readWhole(inner, page, url);
      await assert.rejects(inner.exampleDelivered(page, { timeout: 1_500 }), /the page shows the example open/);
      assert.deepEqual(counted(), []);
      // A download that the page stops before it is answered.
      assert.equal(await stoppedDownload(page, url), 'AbortError');
      await until(() => counted().length === 1, 'the report of the stopped download', 5_000);
      await assert.rejects(inner.exampleDelivered(page), /the request for the example was answered/);
      // A package of one's own with the example's title is on show, and the page was answered: the saved archive is not the file on the server.
      await page.locator('[data-open-presentations]').click();
      await page.locator('[data-pres-library]').waitFor({ state: 'visible' });
      await page.locator('[data-pres-input]').setInputFiles({ name: 'quantum-interference-slidev.zip', mimeType: 'application/zip', buffer: ownPackage() });
      await until(async () => /Saved in this browser/.test(await page.locator('[data-pres-storage]').textContent()), 'the package of one’s own to be saved');
      assert.equal(await page.locator('[data-pres-title]').textContent(), EXAMPLE_TITLE);
      await readWhole(inner, page, url);
      await assert.rejects(inner.exampleDelivered(page, { timeout: 1_500 }), /Timed out: the example to be saved/);
      assert.deepEqual(short(counted()), [aborted], 'the stopped download is a failed request');
      assert.deepEqual(inner.deliveredDespiteAbort, []);
    });

    await t.step('With the example open and saved the proof is given, for that request only: what was reported of it before is set aside, the download stopped earlier still counts', async () => {
      await page.locator('[data-pres-back]').click();
      await page.locator('[data-pres-library]').waitFor({ state: 'visible' });
      await until(async () => (await page.locator('[data-pres-list]').getAttribute('aria-busy')) === null, 'the saved list to be read');
      await page.locator('[data-pres-example]').click();
      await page.locator('[data-pres-start-button]').waitFor({ state: 'visible', timeout: 30_000 });
      await until(async () => (await page.locator('[data-pres-title]').textContent()) === EXAMPLE_TITLE, 'the example to open');
      proved = inner.latestRequests.get(page).get(url);
      assert.ok(!answeredByTheSuite.has(proved), 'the library’s own download is the page’s latest request for the example');
      // Before the proof is asked for, the browser reports the request as aborted (GitHub's runner does that), and once with another error.
      const sofar = counted().length;
      reportAsFailed(page, proved, 'net::ERR_ABORTED');
      reportAsFailed(page, proved, 'net::ERR_FAILED');
      assert.equal(counted().length, sofar + 2, 'until the proof, both count as failed');
      const before = inner.deliveredDespiteAbort.length;
      await inner.exampleDelivered(page);
      assert.ok(inner.deliveredRequests.has(proved));
      // One report here; one more where the browser itself reports this request so.
      const aside = short(inner.deliveredDespiteAbort.slice(before));
      assert.ok(aside.length >= 1 && aside.every((entry) => entry === aborted), JSON.stringify(aside));
      assert.deepEqual(short(counted()), [aborted, failed], 'the download stopped earlier and the other error are not covered by the proof');
    });

    await t.step('A report that the proved request was aborted is set aside also when it comes after the proof; any other error for it is not', async () => {
      const before = inner.deliveredDespiteAbort.length;
      reportAsFailed(page, proved, 'net::ERR_ABORTED');
      const aside = short(inner.deliveredDespiteAbort.slice(before));
      assert.ok(aside.length >= 1 && aside.every((entry) => entry === aborted), JSON.stringify(aside));
      assert.equal(counted().length, 2, 'nothing more counts as failed');
      reportAsFailed(page, proved, 'net::ERR_FAILED');
      assert.deepEqual(short(counted()), [aborted, failed, failed]);
    });

    await t.step('A download stopped after the proof, in the same page or in another, still counts as failed; and no proof for a page that does not show the example', async () => {
      assert.equal(await stoppedDownload(page, url), 'AbortError');
      await until(() => counted().length === 4, 'the report of the download stopped after the proof', 5_000);
      const { page: other } = await inner.newPage();
      await inner.openWorkspace(other);
      assert.equal(await stoppedDownload(other, url), 'AbortError');
      await until(() => counted().length === 5, 'the report of the download stopped in another page', 5_000);
      // The other page asks once more and is answered, but it does not show the example.
      await readWhole(inner, other, url);
      await assert.rejects(inner.exampleDelivered(other, { timeout: 1_500 }), /the page shows the example open/);
      await sleep(300);
      assert.deepEqual(short(counted()), [aborted, failed, failed, aborted, aborted]);
      assert.deepEqual(inner.pageErrors, []);
      assert.deepEqual(inner.externalRequests, []);
    });
  } finally {
    await inner.close();
  }
}
