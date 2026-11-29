/**
 * The site's own Slidev example replaces copies of its earlier versions that
 * the library saved. The real earlier ZIPs are 1.6 MB each, so two small
 * stand-in packages take their place: one is named as an earlier version in
 * the element's data-example-earlier attribute, the other has the example's
 * own title and file name but other bytes, as a teacher's own package might.
 * Only the first is replaced. A second tab that is playing the replaced copy
 * goes on playing it, and its list is right once it is read again. A
 * download that fails, through the link or the workspace's button, is said
 * once, above the saved list, and nothing of it stays above the next
 * presentation. A file chosen while the example is on its way comes first,
 * also when the library then refuses that file: while the example downloads,
 * and once it has arrived and only the saved list is still being read.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { strToU8, zipSync } from 'fflate';
import { sleep, until } from './harness.mjs';

export const title = 'Earlier copies of the site’s example';

const EXAMPLE_TITLE = 'Quantum interference — Slidev';
const EXAMPLE_ZIP = '**/slidev/interactive-physics.zip';
const CONNECTION = 'The example could not be downloaded. Check the internet connection and try again.';
/** The part of the site that reads the saved list (a file of the build, loaded when the library first opens). */
const STORE_PART = /\/presentation-store\.[^/]*\.js$/;

/** A minimal portable package that plays without errors. */
function standIn(heading) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${heading}</title></head><body><main><h1>${heading}</h1></main></body></html>`;
  return Buffer.from(zipSync({
    'qft-presentation.json': strToU8(JSON.stringify({ format: 'qft-presentation', version: 1, engine: 'slidev', title: heading === 'Earlier example' ? heading : EXAMPLE_TITLE, entry: 'presentation.html' })),
    'presentation.html': strToU8(html),
  }));
}

/** The saved rows as people read them: title and detail line. */
function rows(page) {
  return page.locator('[data-pres-list] .presentation-saved-row').evaluateAll((items) => items.map((item) => ({
    title: item.querySelector('strong').textContent, detail: item.querySelector('small').textContent,
  })));
}

/** The saved records and archives in the browser's database, by title and size. */
function stored(page) {
  return page.evaluate(async () => {
    const name = (await indexedDB.databases()).map((entry) => entry.name).find((entry) => entry.startsWith('qft-presentations'));
    if (!name) return null;
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(name);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction(['presentations', 'archives']);
        const records = transaction.objectStore('presentations').getAll();
        const archives = transaction.objectStore('archives').count();
        transaction.oncomplete = () => { resolve({ records: records.result.map((record) => `${record.title} ${record.archiveSize}`).sort(), archives: archives.result }); db.close(); };
        transaction.onerror = () => reject(transaction.error);
      };
    });
  });
}

/** The messages people can see in the open presentation dialog. */
function shownMessages(page) {
  return page.evaluate(() => [...document.querySelectorAll('[data-pres-dialog] [data-pres-notice], [data-pres-dialog] [data-dialog-notice]')]
    .filter((element) => !element.hidden && element.getClientRects().length > 0).map((element) => element.textContent.trim()));
}

/**
 * Take out of the suite's record the example downloads this suite failed or
 * stopped on purpose, after checking that there are exactly `count` of them
 * (or, with `atMost`, no more than that; with `step`, only those of that
 * step); any other failed request is still reported.
 */
function setAsideFailedExample(t, count, { error = 'net::ERR_FAILED', atMost = false, step } = {}) {
  const failed = t.failedRequests.filter((request) => request.error === error && /\/slidev\/interactive-physics\.zip$/.test(request.url) && (!step || request.step === step));
  if (atMost) assert.ok(failed.length <= count, `no more than ${count} such report of the example download`);
  else assert.equal(failed.length, count, 'the example download, failed on purpose');
  t.failedRequests.splice(0, t.failedRequests.length, ...t.failedRequests.filter((request) => !failed.includes(request)));
}

async function backToLibrary(page) {
  await page.locator('[data-pres-back]').click();
  await page.locator('[data-pres-library]').waitFor({ state: 'visible' });
  await until(async () => (await page.locator('[data-pres-list]').getAttribute('aria-busy')) === null, 'the saved list to be read');
}

async function importPackage(page, name, buffer) {
  await page.locator('[data-pres-input]').setInputFiles({ name, mimeType: 'application/zip', buffer });
  await until(async () => /Saved in this browser/.test(await page.locator('[data-pres-storage]').textContent()), `${name} to be saved`);
  await backToLibrary(page);
}

async function openExample(t, page) {
  await page.locator('[data-pres-example]').click();
  await page.locator('[data-pres-start-button]').waitFor({ state: 'visible', timeout: 30_000 });
  await until(async () => (await page.locator('[data-pres-title]').textContent()) === EXAMPLE_TITLE, 'the example to open');
  await t.exampleDelivered(page);
}

export default async function run(t) {
  const { context, page } = await t.newPage();
  await t.openWorkspace(page);
  const earlier = standIn('Earlier example');
  const own = standIn('My own interference lesson');
  const notice = page.locator('[data-pres-notice]');
  let second;

  await t.step('Two stand-in packages are imported through the library: an “earlier example” and a package of one’s own with the example’s name', async () => {
    await page.locator('[data-open-presentations]').click();
    await page.locator('[data-pres-library]').waitFor({ state: 'visible' });
    await importPackage(page, 'earlier-example.zip', earlier);
    await importPackage(page, 'quantum-interference-slidev.zip', own);
    assert.equal(await page.locator('[data-pres-count]').textContent(), '2');
    const attribute = await page.locator('qft-presentation-library').getAttribute('data-example-earlier');
    assert.match(attribute, /^[0-9a-f]{64}:\d+( [0-9a-f]{64}:\d+){3,}$/, 'the page names the real earlier versions');
    // The stand-in becomes one more earlier version.
    const digest = createHash('sha256').update(earlier).digest('hex');
    await page.locator('qft-presentation-library').evaluate((element, entry) => { element.dataset.exampleEarlier += ` ${entry}`; }, `${digest}:${earlier.length}`);
  });

  await t.step('A second tab plays the earlier copy', async () => {
    second = t.observe(await context.newPage());
    await t.openWorkspace(second);
    await second.locator('[data-open-presentations]').click();
    await second.getByRole('button', { name: 'Open Earlier example' }).click();
    await second.locator('[data-pres-start-button]').click();
    await until(async () => (await second.locator('[data-pres-player-status]').textContent()) === 'Playing locally', 'the earlier copy to play in the second tab');
  });

  await t.step('Opening the example replaces the earlier copy and says so; the package of one’s own stays', async () => {
    await openExample(t, page);
    await until(async () => (await notice.textContent()) === 'A newer version of the example replaces the earlier copy in your library.', 'the notice about the replaced copy');
    assert.equal(await notice.isVisible(), true);
    assert.match(await page.locator('[data-pres-storage]').textContent(), /Saved in this browser/);
    await backToLibrary(page);
    const listed = await rows(page);
    assert.equal(await page.locator('[data-pres-count]').textContent(), '2');
    assert.equal(listed.length, 2);
    assert.ok(!listed.some((row) => row.title === 'Earlier example'), 'the earlier copy is gone');
    assert.deepEqual(listed.map((row) => row.title), [EXAMPLE_TITLE, EXAMPLE_TITLE], 'the example and the package of one’s own');
    assert.ok(listed.some((row) => /1\.6 MB/.test(row.detail)), 'the example’s row');
    assert.ok(listed.some((row) => / KB /.test(row.detail)), 'the package of one’s own, with the same name and title, is kept');
  });

  await t.step('Opening the example a second time changes nothing', async () => {
    const before = await rows(page);
    await openExample(t, page);
    await until(async () => (await notice.textContent()) === 'This presentation is already in your library, so it was not added again.', 'the example to be recognised');
    await backToLibrary(page);
    assert.deepEqual(await rows(page), before);
    assert.equal(await page.locator('[data-pres-count]').textContent(), '2');
  });

  await t.step('The second tab goes on playing the removed copy, and its list is right once read again', async () => {
    assert.equal(await second.locator('[data-pres-player-status]').textContent(), 'Playing locally');
    await second.locator('[data-pres-stop]').click();
    await backToLibrary(second);
    assert.deepEqual((await rows(second)).map((row) => row.title), [EXAMPLE_TITLE, EXAMPLE_TITLE]);
    await second.close();
  });

  // From here on the example's download is failed on purpose (page.route), and Chromium reports each such request in the console.
  t.allowConsoleError(/^Failed to load resource: net::ERR_FAILED$/);

  await t.step('A failed download through the link says so above the saved list, and changes nothing that is saved', async () => {
    const { context: own, page: linked } = await t.newPage();
    await t.openWorkspace(linked);
    await linked.locator('[data-open-presentations]').click();
    await linked.locator('[data-pres-library]').waitFor({ state: 'visible' });
    await importPackage(linked, 'my-lesson.zip', standIn('My lesson'));
    const before = await stored(linked);
    assert.equal(before.records.length, 1);
    let requests = 0;
    await linked.route(EXAMPLE_ZIP, (route) => { requests++; return route.abort('failed'); });
    await t.openWorkspace(linked, '?presentation=slidev-example');
    await until(async () => (await linked.locator('[data-pres-notice]').textContent()) === CONNECTION, 'the message about the download');
    assert.deepEqual(await shownMessages(linked), [CONNECTION]);
    assert.equal(await linked.locator('[data-pres-library]').isVisible(), true);
    assert.equal(await linked.locator('[data-pres-list]').getAttribute('aria-busy'), null, 'the list has been read');
    assert.equal(await linked.locator('[data-pres-count]').textContent(), '1');
    assert.equal((await rows(linked)).length, 1);
    assert.equal(await linked.locator('.presentation-empty').count(), 0, 'not the empty-list text');
    assert.deepEqual(await stored(linked), before);
    assert.equal(requests, 1);
    setAsideFailedExample(t, 1);
    await own.close();
  });

  await t.step('A failed download through the workspace button is said once, and nothing of it stays above the next presentation', async () => {
    await page.locator('[data-pres-close]').click();
    await page.locator('[data-pres-dialog]').waitFor({ state: 'hidden' });
    const before = await stored(page);
    await page.route(EXAMPLE_ZIP, (route) => route.abort('failed'));
    // The Create with AI button may sit in the closed sidebar on a narrow window.
    await page.evaluate(() => document.querySelector('[data-create-ai]').click());
    await page.locator('[data-ai-dialog]').waitFor({ state: 'visible' });
    await page.locator('[data-ai-format]').selectOption('slidev');
    const status = await page.locator('[data-ai-status]').textContent();
    await page.locator('[data-ai-example]').click();
    await until(async () => (await notice.textContent()) === CONNECTION, 'the message about the download');
    assert.deepEqual(await shownMessages(page), [CONNECTION], 'one message, and no “Opening…” beside it');
    assert.equal(await page.locator('[data-dialog-notice]').count(), 0);
    assert.equal(await page.locator('[data-ai-status]').textContent(), status, 'nothing is written into the closed AI dialog');
    assert.notEqual(await page.locator('[data-ai-status]').getAttribute('data-error'), 'true');
    assert.equal(await page.locator('[data-pres-library]').isVisible(), true);
    assert.equal(await page.locator('[data-pres-count]').textContent(), '2');
    assert.deepEqual(await stored(page), before);
    await page.unroute(EXAMPLE_ZIP);
    setAsideFailedExample(t, 1);
    await page.locator('[data-pres-input]').setInputFiles({ name: 'next-lesson.zip', mimeType: 'application/zip', buffer: standIn('Next lesson') });
    await until(async () => /Saved in this browser/.test(await page.locator('[data-pres-storage]').textContent()), 'the next presentation to be saved');
    assert.deepEqual(await shownMessages(page), [], 'nothing about the example above the next presentation');
    assert.equal(await page.locator('[data-dialog-notice]').count(), 0);
  });

  await t.step('A file chosen while the example downloads comes first: when the library refuses it, the example does not open over the refusal', async () => {
    await backToLibrary(page);
    const before = await stored(page);
    // The example's answer is held back until the chosen file has been refused.
    let release;
    const held = new Promise((resolve) => { release = resolve; });
    await page.route(EXAMPLE_ZIP, async (route) => { await held; await route.continue().catch(() => {}); });
    await page.locator('[data-pres-example]').click();
    await until(async () => (await notice.textContent()) === 'Opening the interactive Slidev example…', 'the example to start');
    await page.locator('[data-pres-input]').setInputFiles({ name: 'broken.zip', mimeType: 'application/zip', buffer: Buffer.from('this is no ZIP archive at all') });
    await until(async () => /damaged or incomplete/.test(await notice.textContent()), 'the refusal of the chosen file');
    const refusal = await notice.textContent();
    release();
    // Long enough for the example to open, were its download still wanted.
    await sleep(2_000);
    await page.unroute(EXAMPLE_ZIP);
    assert.equal(await notice.textContent(), refusal, 'the refusal stays');
    assert.equal(await page.locator('[data-pres-library]').isVisible(), true, 'the library, not the example');
    assert.deepEqual(await stored(page), before);
    // The page stopped the download itself when the file was chosen, and the browser reports that request as aborted.
    // The harness's proof of delivery is of the earlier requests, not of this one: it is taken out here, as a stop on purpose.
    await until(() => t.failedRequests.length > 0, 'the report that the download was stopped', 5_000);
    setAsideFailedExample(t, 1, { error: 'net::ERR_ABORTED' });
  });

  await t.step('A file chosen once the example has arrived, while the saved list is still being read, comes first too', async () => {
    const broken = { name: 'broken.zip', mimeType: 'application/zip', buffer: Buffer.from('this is no ZIP archive at all') };
    // Through the link, where the example opens the library itself, and through the library's own button.
    for (const way of ['link', 'button']) {
      const { context: own, page: late } = await t.newPage();
      if (way === 'button') await t.openWorkspace(late);
      // The part of the site that reads the saved list is held back: the list is still being read when the example has arrived.
      let release;
      const held = new Promise((resolve) => { release = resolve; });
      let heldBack = 0;
      await late.route(STORE_PART, async (route) => { heldBack += 1; await held; await route.continue().catch(() => {}); });
      // The example is handed to the page whole, so the moment it has arrived is known.
      let arrived;
      const whole = new Promise((resolve) => { arrived = resolve; });
      await late.route(EXAMPLE_ZIP, async (route) => { await route.fulfill({ response: await route.fetch() }); arrived(); });
      if (way === 'link') await late.goto(new URL('?presentation=slidev-example', t.baseUrl).href, { waitUntil: 'domcontentloaded' });
      else {
        await late.locator('[data-open-presentations]').click();
        await late.locator('[data-pres-example]').click();
      }
      await late.locator('[data-pres-library]').waitFor({ state: 'visible' });
      await whole;
      // Long enough for the page to have read the example; it now waits for the list only.
      await sleep(500);
      assert.equal(await late.locator('[data-pres-list]').getAttribute('aria-busy'), 'true', `${way}: the list is still being read`);
      assert.equal(await late.locator('[data-pres-deck]').isVisible(), false, `${way}: the example has not opened yet`);
      await late.locator('[data-pres-input]').setInputFiles(broken);
      await sleep(300);
      release();
      const lateNotice = late.locator('[data-pres-notice]');
      const outcome = await until(async () => (await late.locator('[data-pres-deck]').isVisible()) ? 'the example opened'
        : /damaged or incomplete/.test(await lateNotice.textContent()) ? 'refused' : '', `${way}: the refusal of the chosen file`);
      assert.equal(outcome, 'refused', `${way}: the example opened over the refusal of the chosen file`);
      const refusal = await lateNotice.textContent();
      // Long enough for the example to open, were it still wanted.
      await sleep(2_000);
      assert.ok(heldBack > 0, `${way}: the part that reads the saved list was held back (has its file been renamed?)`);
      assert.equal(await lateNotice.textContent(), refusal, `${way}: the refusal stays`);
      assert.equal(await late.locator('[data-pres-library]').isVisible(), true, `${way}: the library, not the example`);
      assert.equal(await late.locator('[data-pres-deck]').isVisible(), false, `${way}: the example did not open`);
      const saved = await stored(late);
      assert.ok(!saved || (saved.records.length === 0 && saved.archives === 0), `${way}: nothing was saved`);
      await own.close();
    }
    // The example arrived in full each time and was then not wanted. Some builds of the browser report such a download as
    // aborted (the harness's class comment tells of it); with nothing saved there is no proof to give, and the stop was on purpose.
    await sleep(300);
    setAsideFailedExample(t, 2, { error: 'net::ERR_ABORTED', atMost: true, step: t.currentStep });
  });
}
