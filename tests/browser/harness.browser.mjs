/**
 * The harness itself, in its one exception. Every failed request fails a
 * suite, except a report that a download was aborted although the page had
 * received the file in full (see the class comment in harness.mjs). For the
 * site's Slidev example that proof is given for one request. This suite
 * holds the harness to it, with a context of its own whose records it reads:
 * no proof without the example saved, and a download that was really
 * stopped (before the proof, after it, or in another page) still counts as
 * failed.
 *
 * The browser on the development machine never reports a delivered download
 * as aborted, so that one report is made up here: the proved request is
 * handed to the harness's listener as the browser on GitHub's runner hands
 * it over, with the error "net::ERR_ABORTED".
 */
import assert from 'node:assert/strict';
import { SuiteContext, sleep, until } from './harness.mjs';

export const title = 'The test harness sets aside only what is proved';

const EXAMPLE_TITLE = 'Quantum interference — Slidev';

/** In the page: start a download of the example, read its first piece, and stop it, as the page does when it gives a download up. */
function stoppedDownload(page, url) {
  return page.evaluate(async (target) => {
    const controller = new AbortController();
    const answer = await fetch(target, { cache: 'no-store', signal: controller.signal });
    const reader = answer.body.getReader();
    await reader.read();
    controller.abort();
    try {
      for (;;) if ((await reader.read()).done) return 'read to the end';
    } catch (error) { return error.name; }
  }, url);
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
  try {
    const { page } = await inner.newPage();
    await inner.openWorkspace(page);
    let proved;

    await t.step('No proof for a page that has not asked for the example, and none for a download that was stopped', async () => {
      await assert.rejects(inner.exampleDelivered(page), /this page has asked for the example/);
      assert.equal(await stoppedDownload(page, url), 'AbortError');
      await until(() => inner.failedRequests.length === 1, 'the report of the stopped download', 5_000);
      // The request was answered, but no archive was saved: the proof waits for one and gives up.
      await assert.rejects(inner.exampleDelivered(page, { timeout: 1_500 }), /Timed out: the example to be saved/);
      assert.deepEqual(short(inner.failedRequests), [aborted], 'the stopped download is a failed request');
      assert.deepEqual(inner.deliveredDespiteAbort, []);
    });

    await t.step('With the example open and saved the proof is given, for that request only: the download stopped before it still counts', async () => {
      await page.locator('[data-open-presentations]').click();
      await page.locator('[data-pres-example]').click();
      await page.locator('[data-pres-start-button]').waitFor({ state: 'visible', timeout: 30_000 });
      await until(async () => (await page.locator('[data-pres-title]').textContent()) === EXAMPLE_TITLE, 'the example to open');
      await inner.exampleDelivered(page);
      proved = inner.latestRequests.get(page).get(url);
      assert.ok(inner.deliveredRequests.has(proved));
      assert.deepEqual(short(inner.failedRequests), [aborted], 'the earlier, stopped download is not covered by the later proof');
    });

    await t.step('A report that the proved request was aborted is set aside; any other error for it is not', async () => {
      const before = inner.deliveredDespiteAbort.length;
      reportAsFailed(page, proved, 'net::ERR_ABORTED');
      // One report here; one more where the browser itself reports this request so.
      const aside = short(inner.deliveredDespiteAbort.slice(before));
      assert.ok(aside.length >= 1 && aside.every((entry) => entry === aborted), JSON.stringify(aside));
      assert.equal(inner.failedRequests.length, 1, 'nothing more counts as failed');
      reportAsFailed(page, proved, 'net::ERR_FAILED');
      assert.deepEqual(short(inner.failedRequests), [aborted, 'net::ERR_FAILED interactive-physics.zip']);
    });

    await t.step('A download stopped after the proof, in the same page or in another, still counts as failed', async () => {
      assert.equal(await stoppedDownload(page, url), 'AbortError');
      await until(() => inner.failedRequests.length === 3, 'the report of the download stopped after the proof', 5_000);
      const { page: other } = await inner.newPage();
      await inner.openWorkspace(other);
      assert.equal(await stoppedDownload(other, url), 'AbortError');
      await until(() => inner.failedRequests.length === 4, 'the report of the download stopped in another page', 5_000);
      await sleep(300);
      assert.deepEqual(short(inner.failedRequests), [aborted, 'net::ERR_FAILED interactive-physics.zip', aborted, aborted]);
      assert.deepEqual(inner.pageErrors, []);
      assert.deepEqual(inner.externalRequests, []);
    });
  } finally {
    await inner.close();
  }
}
