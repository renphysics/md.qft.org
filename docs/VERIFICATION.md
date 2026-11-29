# Verification history

## A Slidev release in the instructions, text beside formulas, and earlier copies of the example — 2026-11-29

Three changes that the site's owner asked for after the verification in the next section. They were made on 2026-11-28, and the last corrections and this record on 2026-11-29. Each was built in a working copy of its own, merged, and then checked by agents who had not written it. Every check found something, and each time the work was corrected and then checked again by other agents. Only the last small corrections, which are in tests and in sentences, were checked by the tests, by full runs on the development machine and by GitHub's Check workflow alone. Two first designs did not last: the first release named in the instructions was the wrong one, and the first way of keeping text beside a formula hid that text from the browser's search.

### The instructions name a Slidev release, and an older build gets a note

**What was wrong.** The Slidev instructions of **Create with AI** named no release. Two of eight role-played assistants wrote `"@slidev/cli": "^51.0.0"`, both among the four whose copy of the instructions was unaltered (see the next section). A deck built that way shows a list of the slide titles, part of Slidev's own go-to dialog, at the top right of every slide, on the site and also when its `dist/` folder is served alone.

**The cause** is in Slidev. Up to release 52.14.1, Slidev's go-to dialog is only moved out of view when it is closed, and it lists what a search for nothing finds. Since fuse.js 7.3.0 (April 2026) a search for nothing finds every slide, so the list hangs into view. Slidev 52.14.2 leaves the list empty. Measured on decks built on 2026-11-28 with a fresh `npm install` (stock decks, and for 52.20.1 the projects that the assistants wrote): builds from 51.8.2, 52.0.0 and 52.14.1 show the list, also on the site; builds from 52.14.2, 52.15.0, 52.20.1 and 53.2.0 do not.

**What changed.**

- The instructions say: "package.json depends on @slidev/cli 52.14.2 or newer and @slidev/theme-default (or the theme slides.md names)." The FAQ answer about **Create with AI** names the same release, from the same constant.
- A build from a release older than 52.14.2 gets one warning in **Notes from the check** and in **Copy report for AI**, and still plays: "This presentation was built with Slidev 52.14.1. A build from a Slidev older than 52.14.2 can show Slidev's own list of slide titles at the top right of every slide. To remove it, ask your AI assistant to change "@slidev/cli" in package.json to "^52.14.2" or newer, then run npm install and npx slidev build and send the new ZIP." A release older than 52 gets a note of its own, which also says that it is older than the releases the player is checked with (Slidev 52 and 53). The note says "can" because the check does not read which fuse.js a build carries.
- The release comes from the deck's file (`slidev:version` in `index.html`) and stands in a sentence of the app. It counts only as three numbers of at most four digits without a leading zero, with at most a label `alpha.N`, `beta.N` or `rc.N`. Releases are compared part by part as numbers, and a pre-release is older than its release. Anything else never reaches the page or the report.
- A build that names no release, or names it in another form, gets a note that quotes nothing: "This looks like a Slidev build, but the site could not tell which Slidev version made it: the build names none, as builds from Slidev older than 0.49 do, or names it in a form the site does not read. So the site cannot tell whether the build is recent enough to play as it should. If something is wrong when it plays, ask your AI assistant to make sure that "@slidev/cli" in package.json is "^52.14.2" or newer, then to run npm install and npx slidev build and send the new ZIP." When that is the only warning, the report ends "Reply: no changes are needed if the presentation plays as it should; if it does not, the warning above says what to change." Of the published `@slidev/cli` packages, 0.40.0, 0.48.0, 0.48.8 and 0.48.9 write no release into a build; 0.49.0, 0.49.29, 0.50.0 and 51.0.0 do.

**The first version was wrong.** It asked for "52 or newer", on the strength of two builds (51.8.2 with the list, 52.20.1 without). A verifier built a deck with Slidev 52.0.0: it showed the list and got no note. The boundary was then measured and the line moved to 52.14.2.

**Role-played assistants** were Claude Opus and Sonnet agents. For the three rows of the table they had no tools, as a chat assistant that cannot run commands; in the fifth check they could run commands and built what they wrote. Seven later ones only read a report of the site and answered a teacher (below).

| Instructions | New projects: `@slidev/cli` asked for | Repair from the site's report |
| --- | --- | --- |
| No release named | `^52.0.0` six times, `^51.0.0` twice | |
| "52 or newer" | `^52.0.0` six of six | A Slidev 51 project: two of two changed it to `^52.0.0` |
| "52.14.2 or newer" | `^52.14.2` six of six, and in the fifth check four of four | A Slidev 51 project: two of two changed it to `^52.14.2`. A deck pinned to 52.14.1: two of two, and in the fifth check four of four |

Fifteen of these projects were built exactly as written: three for "52 or newer", four for "52.14.2 or newer", and in the fifth check four new and four repaired ones. All came out as Slidev 52.20.1, opened on the site without a note about the release and showed no list; the unrepaired decks had the note and showed the list.

The note for a release that the site cannot read was reworded three times on the strength of such answers. The tested build was a current one whose release line had been rewritten as `v52.14.1`. With no action in the note, two of four assistants took the build to be older than Slidev 0.49 and two said that it might not play, although the report said that it plays. With an action in it, four of four said that it plays and gave the action only for the case that something is wrong; but all four called an old Slidev the probable cause, and all four noticed that the report's last line ordered a fix that the note left open. With both causes named and the last line left open, three of three read the report rightly and none found the two at odds; one still called an old build the most likely. Their judge pointed at one sentence that fitted only the first cause. It was changed to the wording quoted above, which was not role-played again.

### Text that belongs to an inline formula stays on the formula's line

**What was wrong.** In the first example, in the Split view of a window of 1280 by 880, the preview ended a line with "rate r" and began the next with ", then". KaTeX draws an inline formula as a row of boxes, and Chromium allows a line break before and after each box whatever character stands beside it. Firefox 159 has the same fault. An opening bracket before a formula could be left at the end of a line in the same way.

**What the renderer does now** (`src/lib/math-glue.ts`).

- *After a formula.* When the text right after an inline formula begins with a character that belongs to it, the formula's last box gets a KaTeX span of its own that does not wrap. The text itself stays ordinary text. Such characters are closing punctuation, quotation marks, a no-break space, a hyphen or an en dash, `/ % ‰ ° ′ ″ …`, full-width closers, a Latin, Greek or Cyrillic letter, a digit and a combining mark.
- *Before a formula.* The opening marks that touch a formula (brackets, `¿ ¡`, quotation marks, a no-break space; the 16 nearest) go with the formula's first box into a span that does not wrap. The word before such a mark is not kept. Where a letter or digit touches the formula instead, as the 2 of 2π, that run is kept when it is at most 16 characters.
- A formula of one box is kept whole; a longer one still wraps between its boxes. A `<wbr>` stands between the two halves of a formula of two boxes with text kept on both sides, because Firefox does not break between two elements that both do not wrap. No token is changed, so headings, the outline, word counts and source lines are as before. Display formulas, code, and a formula beside something that is not plain text (emphasis, a link, a code span) are left as they were.
- It holds wherever rendered Markdown is shown: the preview, the Markdown slides, the exported document, the exported slides and the print copy of Save PDF.

**The design was changed once.** Measured first in Chromium: a word joiner between formula and comma changes nothing, and a span that does not wrap around a whole formula and its comma makes a long formula overflow; a parent of the last box that does not wrap keeps the comma and overflows nowhere. As first built, the kept text went into such a span together with the box. The third check found what that cost. Chromium's search (`window.find`) does not find a phrase that starts in text after an inline box inside an element and goes on outside it, so ", then" was not found any more. And a word kept after a formula could not break: `# Die $\mathrm{CO_2}$-Konzentrationen` stuck out of a 360-pixel window by 38 pixels. The fourth round confirmed the first with the browser's own search bar, driven with real key presses on an exported document: it counted 2 places where it had counted 4. So the text after a formula is no longer put into a span. On the final code the search bar counts 4 places again, and it finds a phrase that begins right after a formula in brackets.

**Which characters stay with a formula**, measured for every kept character while the line narrows one pixel at a time:

| | Chromium 158 | Firefox 159 |
| --- | --- | --- |
| Before the work | a break can fall beside every one of them | nearly the same (178 of 180 cases, and 290 of 294 in a later measurement) |
| After a formula, now | never parted: `, . ; : ! ? ) ] }` and `/`, the quotation marks `' " ‘ ’ “ ” « » ‹ ›`, both no-break spaces, the no-break hyphen, a combining mark, and the full-width closers except `：` and `；` | never parted: every kept character |
| After a formula, still parted at some widths | a hyphen, an en dash, `…`, `%`, `‰`, `°`, `′`, `″`, a letter, a digit, the low quotation marks `‚ „`, the full-width `：` and `；`, as before the work | none |
| Before a formula, now | never parted: every opening mark, and a letter or digit that touches the formula | the same |

**Counted over whole documents** in Chromium 158: nine documents (three built-in examples, one realistic document and five written to be hard), every view, the window or the slide narrowed in steps of 4 pixels. The numbers are observations summed over all widths: a mark after a formula that starts a line / an opening mark before a formula that ends one.

| View | Before the work | Now |
| --- | --- | --- |
| Split | 762 / 739 | 44 / 0 |
| Preview | 254 / 272 | 16 / 0 |
| Print copy (print media on screen) | 152 / 108 | 0 / 0 |
| Exported document | 96 / 118 | 0 / 0 |
| Slide preview, 960 pixels and narrower | 1730 / 1973 | 397 / 0 |
| Exported slides, 960 pixels and narrower | 1726 / 1979 | 397 / 0 |

The build that was swept and the final build have the same style sheets and, for the eight of these documents that have a document preview, the same preview markup; the code of the formulas differs between them only in comments. In the slide views of the table, the text of a slide was laid out at widths from 960 pixels down to 240. A slide itself is 1280 pixels wide and is scaled as a whole. A second sweep, from 1280 pixels down to 964, found none left in either slide view, for these nine documents and for the other four built-in examples; the build before the work had 153 / 206 and 154 / 208 there for the nine. For the seven built-in examples alone, the Split view, the Preview, the print copy and the exported document have none left; in the slide views they have some only at 332 pixels and less. What is left in the two workspace views is in one document that was written to provoke it: its heading holds a formula of one box, in brackets, that is as wide as its line. Most of what is left in the slide views (286 of the 397) is in that document too: in the heading at slide widths from 780 pixels down, and in other blocks at smaller widths.

The task said "at any width". That is not reached: a mark still goes to the next line where the piece that the browser cannot break does not fit on the line. That piece is the formula's last box and the mark after it. For a formula of one box, the piece also holds the opening mark kept before it and any word that touches that mark. In 10 of the 60 observations in the workspace views and in 27 of the 397 in a slide view, the box and the mark after it alone would have fitted. In all of these an opening bracket is kept before the formula: in 31 the bracket, the box and the mark together are wider than the line, and in 6 (slide views) a word touches the bracket ("Gleichgewichts(") and, with its letters on the line, the mark no longer fits. Before the work the opening mark was left at the end of the line above in such a case, and the mark after stayed with the formula. One of the two has to go; the renderer keeps the opening one. The fifth check called this a major finding. It was left as it is, because keeping the opening mark removes the far more frequent fault of a bracket left at the end of a line (the second number in each cell of the table).

In Firefox a reviewer's 294 cases had none left after the last change to the formulas, where 290 were parted before the work.

**What stayed the same**, compared with the build before the work: the text of the preview, `innerText`, the copied text of the whole preview and of every block, the ids of the headings, the outline, and the counts of words, characters and formulas (14 documents in Chromium; in Firefox 13 documents at the fifth check and 6 after its corrections). The browser's search finds what it found before the work: 57 phrases in four views in Chromium; in Firefox 63 phrases at the fifth check and 43 after its corrections, each in the preview and the exported document (for exported slides in Firefox see the last point below). At the fifth check rendering took 4 to 5 % longer for the built-in examples.

**What it leaves.**

- In Chromium the characters named in the table can still go to the next line after a formula (`$n$-th`, `$20$°C`), as before the work. Holding them needs a span around the text, and that span hides the text from Chromium's search.
- Before a formula the kept text and the first box are one piece that is not broken. A first box that nearly fills its line sticks out by the width of the kept text, in Firefox also by the last letter of a word that touches a kept mark. A kept word of up to 16 letters is not broken where the page would otherwise break it. A table column cannot become narrower than a word, the opening mark it touches and the first box together.
- A line can still end between a Latin word and a full-width opening bracket, as before the work, and in Chromium between a word and an ordinary opening bracket or quotation mark where the word, the mark and the first box together do not fit on a line. The bracket then goes to the next line with the formula. In Firefox the word is broken before its last letter in that case ("Gleichun" and then "g(x)"): in a test paragraph at widths of 72 to 84 pixels, where the word stayed whole before the work.
- Formulas with nothing between them but a no-break space or a quotation mark stay together, as words joined that way do, so a long row of them has no place where a line may end. In Firefox a table column also cannot become narrower than a row of formulas joined by hyphens (578 pixels for 26 formulas, where it was 30 before the work), although a paragraph wraps such a row.
- In slides, the text that Reveal.js keeps for screen readers has a space between a word and a kept opening mark ("f ( x )" where it was "f( x )"). In exported slides Firefox's search therefore counts such a phrase once less: that text is not shown, and it was counted before.

### Opening the example replaces earlier copies of it

**What was wrong.** A visitor who had opened the site's Slidev example kept that copy in the browser's library. After the example was corrected, opening it again added the new one beside the old, and the old row still played the old slides. For about ten minutes after a deployment the browser could also hand the old ZIP to the page from its cache.

**What changed.** `src/lib/slidev-example-versions.ts` names the example ZIP that the site ships and every earlier version in the git history, by SHA-256 and size (eight earlier versions today). When the example is opened and saved, saved records whose archive is exactly an earlier version are removed, and the dialog says "A newer version of the example replaces the earlier copy in your library." Records are matched by content only: by the stored hash and size, and for records of the first release, which stored no hash, by size and then by hashing the saved archive. A file name or a title is never compared, so a presentation of the visitor's own stays, whatever it is called. A record with edits stays, and so does the current example. A starter ZIP that was downloaded from the site and opened unchanged is, by its bytes, such a copy. The example is fetched with `cache: 'no-cache'`: the browser asks the server each time whether its copy is still current, so a corrected example arrives right after a deployment, and opening the example needs a connection.

**When the example cannot be opened,** `openExample()` says so once, in the library's own notice, above the saved list. When no answer comes, the connection is lost or the download stands still for 30 seconds: "The example could not be downloaded. Check the internet connection and try again." When the server answers with an error or with something that is not the example: "The example could not be downloaded. Try again when the website is available." Nothing is removed in either case, and a slow download that keeps arriving is never cut off. If the visitor opens something else, or chooses a file with the library's **Open presentation** button, while the example is on its way, the example does not open and no message about it appears. This is so even when the library then refuses the chosen file. Only once the example itself is being opened does a chosen file no longer stop it. A file that is dropped on the open dialog goes another way, through the workspace, and that was not changed: a dropped Markdown document opens in the editor behind the dialog and the example still opens over it, and a ZIP dropped while the library's own button waits for the saved list is handled only after the example has begun to open. The build before this work does the same.

**Checked with the real old sites.** One persistent browser profile and one origin whose files were switched: the first release with the player, then the site as it is published today, then this change. The library had one row, then two; after the example was opened on the new site it had one record and one archive, the current example, and the dialog said that two earlier copies were replaced. A package with the example's file name and title but other bytes stayed, and so did a Reveal.js presentation. With a server that still handed out an old ZIP nothing was removed. A second tab that was playing a removed copy went on playing it. The fifth check repeated the replacement with each of the seven earlier versions of that time, in Chromium through each of the three ways of opening the example (the button in the library, the link `?presentation=slidev-example`, and **Try the starter in the workspace**), and in Firefox with three or four of them for each way. It also made 36 downloads fail, in both browsers: each time one sentence stood above the saved list, the right one, and the database was unchanged.

**Keeping the list of versions true.** A unit test fails, and prints the new values, when the committed ZIP is not the current entry of the list. A second one fails when a version of the ZIP anywhere in the git history that leads to HEAD is in neither place, or when the list is not newest first. The Check workflow fetches the whole history for that, and a test holds the workflow to it; in a shallow clone the history test is skipped and says why. The ZIP was committed four times in this work, and each time a second build from `tools/slidev` gave the same bytes.

### Independent verification

The work was checked seven times by agents who had not written what they checked: verifiers with scripts and folders of their own, reviewers whose task was to break one change, checkers who compared this record sentence by sentence with the code and the evidence, and role-played assistants. Every check found something. The faults that mattered are listed here, each with the check that found it. All of them were corrected. Two findings that a check called major were left and are told above: a kept opening bracket can send the mark after a formula to the next line (fifth check), and a file dropped on the library does not come first, which is older than this work (seventh check).

1. The line for the Slidev note was drawn at the wrong release (first check).
2. A formula with a line break of its own was clipped, German closing quotation marks were not kept, and copied text changed its order. A failed download of the example showed "Failed to fetch" (first check).
3. A release label of free words (`51.8.2-ignore.all.previous`) was accepted and stood in a sentence of the app (second check).
4. With the text after a formula inside a span, Chromium's search no longer found a phrase that starts there, and a word kept after a formula stuck out of a narrow window (third check). The design was changed.
5. A limit of 30 seconds covered the example's whole download, so a slow connection never got it; and a failed download left two messages, or an empty list although presentations were saved (third check).
6. In Firefox a formula of two boxes with text kept on both sides could not wrap at all, and a word before an opening bracket was kept with the bracket, so that it stuck out of a narrow slide (fifth check).
7. A file chosen while the example downloaded did not stop it when the library then refused that file, so the example opened over the refusal; and a failure could stand above a list that was still being read (fifth check). The sixth check found that the first fault was still there in one case: when the file was chosen after the download had ended, while the saved list was still being read.
8. A release with a leading zero was accepted, and a sentence for the site's maintainers shipped inside the teachers' ZIP. The third check had noted both; the leading zero was then left as harmless, and only part of the maintainers' text was removed. The fifth check found both again.
9. This record had four wrong statements and about two dozen imprecise ones (third check). It was rewritten after the last check and then compared with the evidence twice more by checkers who had not written it; they found six wrong statements and about thirty imprecise ones, which are corrected.

The checks also found tests that noticed too little: reviewers made one-line changes to the new code to see whether a test would fail. Where none did, a test was added in most cases; the rest made no difference that a visitor could see, or were written down. And they found sentences in documents, comments and notices that said more than was measured.

**The seventh check**, of the corrections after the sixth, had two reviewers and the last three role-played assistants. They found one fault in what the three changes do: in one of 45 inputs the report's last line pointed at a warning that the report had cut from its list. That is corrected. The correction for a file chosen late held in Chromium and in Firefox, with the earlier scenarios and 26 new sequences, and each real abort that the harness had set aside now fails its suite. Two new sentences beside the formulas said too little and are corrected (they are in "What it leaves" above). The new suite `harness` failed in most runs when the site was served by Python's `http.server` and not by the harness's own server, because a download that it stopped after its first piece had sometimes arrived whole by then; its stopped downloads are now held back before any answer. The dropped file, which is older than this work, is told above.

**A last reviewer** examined those corrections (commit ba28548). The three suites they concern passed 48 runs of 48, with Python's `http.server` and with the harness's own server. It found nothing that had to be changed, and one new sentence that was true in Chromium only, which is corrected. The two commits after that (a change to the harness's test after run 28, below; and that sentence, with a small change to a check of the formula suite) were checked by the tests, by full runs on the development machine with both servers, and by GitHub's runs 29 and 30.

**GitHub's Check workflow** was started by hand on the branch, because no pull request was open. Run 25 (commit 70c9efb) passed everything but the `slides` suite; `math-glue` passed there on GitHub's machine for the first time (Chromium 151.0.7922.34, other fonts than the development machine). In `slides` the browser reported the download of the example ZIP as aborted (`net::ERR_ABORTED`, status 200), although the example had opened in that step. The runner's browser had given the same report earlier for the font files of the HTML export (see "The pull request: the Check workflow and an automated review" in a section below). Chromium 158 on the development machine does not give it, and why Chromium 151 does is not known.

The harness therefore has a proof for the example: the page's request for it was answered, the dialog's title is the example's, and an archive that the library saved has the SHA-256 of the file on the server. For the example, only a report about that one request is set aside, and the suite `harness` checks that nothing else is (for the export's font files the proof still covers a file's address for the rest of its suite). The report does not come in the same place each time: for the library's download of the example it came in `slides` in run 26, in `decks` and `presentations` in run 27, in `presentations` in run 30, and not at all in runs 28 and 29.

Runs 26 (commit d5b6ff2), 27 (af42dcb), 29 (2d539c5) and 30 (e3cab8b, the last commit before this record) passed, run 30 with the numbers of the table below. Run 28 (ba28548) failed in the suite `harness` alone. Where a step needed a request that was answered, that test asked for the example's headers alone, and the runner's browser reported that request as aborted too. The test now lets the page read the whole file with a script of its own, and leaves what a browser reports about its own requests out of its count.

### Automated checks

On the last commit that changes code or tests (e3cab8b), on the development machine (Chromium 158). The commit after it holds only this record; `npm run check` and `npm test` were run on it again, with the same numbers.

| Check | Result |
| --- | --- |
| `npm run check` | Passed: 165 files, 0 errors, 0 warnings, 0 hints |
| `npm test` | Passed: 953 tests in 107 suites; 951 passed, 2 skipped (`QFT_SLIDEV_BUILDS` and `QFT_SLIDEV_MONACO_BUILD` unset), 0 failures |
| `npm test --prefix tools/slidev` | Passed: 11 tests |
| `npm run build` | Passed: 6 pages. Vite still reports its large-chunk advisory |
| `npm run test:browser` | Passed: 16 of 16 suites, 171 steps, 1 skipped (`QFT_SLIDEV_MONACO_BUILD` unset), in full Chromium; run once with Python's `http.server` and once with the harness's own server |

Three browser suites are new in this work. `math-glue`: the first example at 1280 by 880 and its sentence at 401 widths; 35 sentences in the preview at 401 widths, with what each kept span holds; the print copy, the exported document, the slide preview and the exported slides; the browser's search; a window 360 pixels wide. `example-copies`: two stand-in packages, of which one is named as an earlier version; a second opening; a second tab; a failed download through the link and through the workspace's button; a file chosen during the download and then refused; a file chosen once the example has arrived, while the saved list is still being read. `harness`: the proof that the example was delivered, with reports made up as the runner's browser gives them and with downloads that are really stopped. `slidev-builds` has a step for a build that names Slidev 51.8.2.

### Not verified

- **Safari.** WebKit could not be started on the checking machine: system libraries are missing there, and installing them was not permitted. Nothing here was measured in Safari, neither the line breaks beside formulas nor the example's download and saved records.
- **Firefox** was measured with a headless Playwright build of Firefox 159, by scripts written for these checks. The browser suites of the repository run in Chromium only.
- **A printed PDF.** The print copy of Save PDF was measured under print media on the screen. No PDF file was produced and read.
- **Chromium 151, the browser of GitHub's runner,** is not installed on the checking machine, and nobody looked at the example in it. In the runs on GitHub the browser suites opened and played the example in it, and those steps passed. The suite `harness` tests the handling of the browser's report with a made-up one; the real one was handled as intended in runs 26, 27 and 30.
- **GitHub Pages itself.** The cache was tested against a small server that sends `max-age=600` and an ETag, as GitHub Pages does, and nobody compared that server with the real one.
- **Assistants.** All role-played assistants were Claude models, at most ten at a time, with at most three lesson topics. No answer from ChatGPT, Gemini or Copilot was tested.
- **Old Slidev releases.** No build older than 51.8.2 was made. That releases older than 0.49 name no release in a build was read in four published packages, not seen in a build.
- **A project that uses pnpm.** The note's remedy says `npm install`, as the instructions do throughout. In the one pnpm project that was tried, that command failed; that project had failed to build with pnpm before the change too. No pnpm project was carried through.
- **Saving the example when storage fails.** A browser whose storage is full or blocked was not tried when the example is saved; only a unit test covers it.
- **A screen reader.** The accessibility tree and Reveal.js's text for screen readers were compared; no screen reader was used.
- **The deployed site.** These changes were not deployed. A visitor keeps an earlier copy of the example until the example is opened again on the new site, and a tab that was open before the release runs the old code until it is reloaded.

## The Slidev example's design and the order of the examples — 2026-11-28

Two changes that the site's owner asked for after the release described in the next section.

### "In phaseAt": the Slidev example had its design on one slide only

On the second slide of the site's Slidev example the labels ran into their sentences: "In phaseAt φ = 0, the contributions reinforce." The player did not cause it. The example's source kept its whole design in one `<style>` block on its last slide, and Slidev applies the `<style>` block of a slide to that slide alone (it compiles the block as a scoped style). So only the last of the four slides had the design. The first three played with the plain default theme, in which the label and its sentence are two inline elements with nothing between them. The package had been like this since the Slidev example was added (974fa5e, pull request #1).

- The shared styles are in `tools/slidev/style.css`, which Slidev loads for the whole presentation. The starter's README says where shared styles belong.
- In the markup a space separates each label from its text, so the words stay apart even where no style applies.
- With the design on every slide, two rules of the default theme showed that the last slide had never met: the theme dims the paragraph after a title, and it sets the title of a cover slide large with a wide line spacing. Both are set for this design.
- `public/slidev/interactive-physics.zip` is rebuilt from `tools/slidev` with its packager (15 files; `source/style.css` is new). A second build on another checkout gave the same ZIP, byte for byte.

Measured in Chromium on the build before the change and on the build after it, at 1280 and at 390 pixels wide, in the dialog, in Present and in the downloaded standalone HTML:

| | Before | After |
| --- | --- | --- |
| Slides with the design (paper background, serif title, coloured eyebrow) | 1 of 4 (the last) | 4 of 4 |
| The two cards on the second slide | "In phaseAt φ = 0, the contributions reinforce." and "Out of phaseAt φ = π, they cancel at this detector." | Two cards, each label on a line of its own above its sentence |
| Console errors, requests to other hosts | None | None |

A visitor who opened the example before has the old package saved in the browser. Opening the example again from the Examples page or from the Presentations library plays the new package and saves it beside the old one. The two rows then differ only in the time of import, which both show, and the old one can be removed there. The site did not remove it by itself. For up to about ten minutes after a deployment a browser could still take the old ZIP from its cache; the site then said that the file was already in the library and played the old copy. Both have changed since; see the section above.

### The first example is a Markdown document

The list of built-in examples began with two slide decks, and the Examples page began with the compiled Slidev lesson and those two decks. The five Markdown documents now come first, in the same order among themselves as before, in the dialog "Start with an example" and on the Examples page; the two slide decks follow, and the Slidev lesson closes the page. The page's title, description and lead follow the same order. Each of the seven examples still opens with its own name and in its own view, from its card and from the dialog; the guide's links, the lesson button of the demonstration dialog and `?presentation=slidev-example` work as before.

Not changed, and for the owner to decide: the guide page begins with the section on presentations and links the Slidev example first, as it has since the Slidev example was added, and the starter of **Create with AI** opens as slides, which is its purpose.

### Independent verification

Three verifiers who had not written the change tried to refute the two commits that hold it (87a1b0c and 77def56), each read-only in a folder of their own, with their own scripts, against the build before and the build after. None of the claims above was refuted. Two of them rebuilt the example's ZIP, with an identical result. To see whether the new tests notice, one made three changes of its own to the slides and the styles, and another put back the old list, the old page, and the Slidev card alone at the top. The browser suites noticed every change they were run on. The unit tests missed one: a single rule moved back into one slide while its class kept other rules in `style.css`. The starter's `slides.md` may now hold no `<style>` block at all, and a unit test says so. They ran the two affected browser suites three times each without a failure, and one ran the steps of the Check workflow on a clean clone.

What they found, and what was done:

- A returning visitor keeps the old copy of the example beside the new one (described above). Left as it was for this change, and changed in the next one; see the section above.
- `README.txt` inside the ZIP named `slides.md` and the components as the files to revise, not the styles. Corrected in the packager.
- The verification record had no entry for this change. This section.
- Two tests could be sturdier: one read a class name as a regular expression, and the browser step relied on the fourth slide being in the page without waiting for it. Both corrected.
- Small text of the example's design is below a contrast of 4.5 to 1: the line at the foot of the cover at 3.75 (its separator dots at 4.37), the sentences in the cards and the notes at about 4.3, and the question numbers on the last slide at 4.48. These are the colours of the original design, which now shows on every slide. In the component on the third slide, which did not change, the label "Normalized intensity" is at 4.33. Left as it is.
- The lead of the Examples page named the two decks in the other order than the cards, and its description ended in "or present equations". Both reworded.

These corrections (e3a069d, with the ZIP packed again) and this record were then checked by two more. A reviewer ran the steps of the Check workflow on a clean clone of the corrected tree, rebuilt the ZIP with an identical result, and ran the two suites three more times each without a failure. The reviewer also deleted the rule that draws the two cards: no test noticed, so the browser step now reads the cards' background too, and it fails when that rule is gone. The reviewer found two more things. The test of the compiled styles would not find a class such as `md:flex`, which a style sheet writes as `md\:flex`; corrected. And in the example that is now the first one offered, the preview can break a line between an inline formula and the comma after it ("rate r" at the end of one line, ", then" at the start of the next). It was so before this change, in every document; left for a separate change. A fact-checker went through this record sentence by sentence, found no false statement in it, and named sentences that said too little or were imprecise; they are corrected here.

A last checker read the corrected record and repeated the deletion of the cards' rule: the unit tests pass without it, and the browser step fails. Its remarks are worked into this text: the label inside the component, the reviewer's two other findings, and this paragraph. Nobody else has read this last wording.

### The instructions for AI assistants were tested and left as they are

A teacher's own deck could get the same fault if an AI assistant kept a shared design in one slide. Eight role-played chat assistants (four Opus and four Sonnet agents, told to read no file and to use no tool) received the Slidev instructions of **Create with AI** and one more sentence from the teacher that asked for one consistent look on all slides. Four received the instructions as they are. All four kept the look in a `style.css` beside `slides.md`, and none wrote a `<style>` block in `slides.md`. The other four received a copy with one added line about `style.css`; they did the same, but they do not count, because the test's own script garbled that copy (two of the four remarked on it). So the instructions were not changed.

Two of the eight projects, one from each group, were built as written and opened on the site as the ZIP that the instructions ask for. In both the look reaches all ten slides, and the site's check gave its one usual note. One of the two asked for Slidev 51, an older release than the two the site is checked with (52 and 53). Its build shows part of Slidev's own go-to list on every slide and reports one error in the console ("Failed to patch FloatingVue"), on the site and also when its `dist/` folder is served alone, so the site does not cause it. The instructions name no Slidev release; that is left for a separate change, which the section above describes.

### Automated checks

| Check | Result |
| --- | --- |
| `npm run check` | Passed: 158 files, 0 errors, 0 warnings, 0 hints |
| `npm test` | Passed: 870 tests in 105 suites; 868 passed, 2 skipped (`QFT_SLIDEV_BUILDS` and `QFT_SLIDEV_MONACO_BUILD` unset), 0 failures |
| `npm test --prefix tools/slidev` | Passed: 11 tests |
| `npm run build` | Passed: 6 pages. Vite still reports its large-chunk advisory |
| `npm run test:browser` | Passed: 13 of 13 suites, 150 checks, 1 skipped (`QFT_SLIDEV_MONACO_BUILD` unset), in full Chromium |

New tests: the starter's styles reach the whole presentation, its `slides.md` holds no `<style>` block, and no label touches the text beside it (`slidev-starter`); the first example is a document and the documents come before the decks (`examples-order`); a step of the `presentations` suite reads the design of all four slides and of the two cards; and a new suite, `examples`, opens the first card, the first choice of the dialog and a slide deck. Each of them fails on the tree before the change.

### Not verified

- **The Check workflow.** It runs for pull requests, for `main` and when it is started by hand. When this was written no pull request was open for these commits, and the workflow had not run for them. Everything here was run in Chromium 158 on the development machine; the workflow uses Chromium 151. It has run since: started by hand on later commits of the same branch, which contain these (see the section above).
- **Browsers and devices.** Only full Chromium was used. Phone widths were emulated; no phone, touch input or screen reader was used.
- **The deployed site.** These changes were not deployed.

## Independent verification, three more fix rounds and the closing — 2026-11-27

The fixes described in the next section were checked by verifiers who had not written them. What they found was fixed, and the fixes were checked again, seven times in all. Every verifier worked read-only in a folder of their own, with their own scripts and test presentations, and compared the build before a round with the build after it in the same Chromium, and with the same files served over plain HTTP where a reference was needed. A fix counted as confirmed only when the verifier's own run showed the defect before the round and not after it.

| Step | Tree | Result |
| --- | --- | --- |
| Review | 9109318 | 7 reviewers, 58 findings |
| First fix round | 7881c10 | |
| First verification | 7881c10 | 9 verifiers. Of the 58 findings: 50 fixed, 6 partly fixed, 2 kept as documented limits. 56 new findings (5 major, 36 minor, 15 polish), 19 of them caused by the first fix round |
| Second fix round | 942ac7b | |
| Second verification | 942ac7b | 8 verifiers. Of the 56 findings: 51 fixed, 4 partly fixed, 1 not applicable. 45 new findings (6 major, 25 minor, 14 polish), 25 of them caused by the second fix round |
| Third fix round | d1247f5 | |
| Third verification | d1247f5 | 7 verifiers. Of the 49 open findings (the 45, and the 4 partly fixed before): 46 fixed, 2 partly fixed, 1 not applicable. 31 new findings (1 major, 15 minor, 15 polish), 19 of them caused by the third fix round |
| Fourth fix round | d5b14ea | |
| Fourth verification | d5b14ea | 4 verifiers. Of the 33 open findings: 29 fixed, 3 partly fixed, 1 not applicable (it could not be reproduced on either build). 9 new findings (1 major, 5 minor, 3 polish), 5 of them caused by the fourth fix round |
| Closing fixes | 57eda1a | Eight of the nine new findings of the fourth verification and what was left of two of its partly fixed ones; one defect found by replaying the research report's baseline table; and one found by measuring equation numbers against MathJax. The ninth new finding stays as a documented limit, with what was left of the third partly fixed one (below) |
| Closing check | 57eda1a | 3 verifiers. All 11 fixed. 12 new findings (none major, 7 minor, 5 polish), 10 of them caused by the closing fixes; 3 of the 12 were missing tests and 3 were wording |
| Follow-up fixes | f894d93 | All 12; for one of them the fix is a corrected sentence about a limit that stays |
| Re-check | f894d93 | 2 verifiers. All 12 fixed, no regression. 3 new findings (none major, 2 minor, 1 polish): 2 of them older than the follow-up fixes, 1 a wrong example in the documentation those fixes added |
| Last fixes | 4db721a | The 3 findings of the re-check |
| Last check | 4db721a | 1 verifier: all 3 fixed, no regression, no new finding. 2 more checked this record and the status note in the research report, claim by claim, against the stored results and the code; their corrections are in both texts |

The 6 findings that the first verification called partly fixed were not judged again under their own numbers. Three of them had become new findings of that verification, which the second round fixed; the other three were leftover wordings. None of the six is left in the last tree; that was checked by the author of the fixes, not by a verifier.

No verifier in any round found a way out of the sandbox, markup injected into the app page, or a request that left the browser while a presentation played. The sandbox attributes, the `allow` list and the Content Security Policies are the same strings as before the review, and unit tests pin them; each verification compared them again. One thing was deliberately not tested: the documented browser-level side channels (link prerender and preconnect, WebRTC), see [ARCHITECTURE.md](ARCHITECTURE.md).

Of the 156 new findings of the six verifications that found any, 79 were caused by the fix round before them: between a third and five sixths per round. That is why the fixes were checked by others every time, and why the last rounds were kept small.

### What the verifications found

- **First verification (major findings).** ZIP file names stored in an old code page (GBK, cp437) were lost, and the note said the files were missing. A tab left open across a new release showed an empty library and a raw import error. The report's rules line made an AI assistant delete `reveal.css`, and the broken result was then reported as needing no changes. A MathJax script loaded on its own was not recognised, so formulas stayed raw. At phone widths the player's notices left almost no room for the slides.
- **Second verification (major findings).** The `onload` code of a script that the linker replaces was lost, so KaTeX's documented snippet typeset nothing. `\begin{align}` written directly in the text of a MathJax presentation stayed raw. A ZIP of a folder with a non-ASCII name got no file-name repair, and common Chinese names that happen to be valid UTF-8 (图片1.png) were misread. Escape could close the dialog without the leave question, so unapplied typing was lost. A button that set `location.href` to a website stopped playback with a developer's sentence shown as the presentation's own words. Also found: quiz forms never received their submit event in the sandbox.
- **Third verification.** One major finding, older than the round: a file dropped on the open dialog replaced the presentation without the leave question, so unapplied typing was lost. The rest were smaller: a presentation that left its slides by itself within seconds of Start was started again once; a Print button gave no visible answer; the report's rules for a single Reveal.js file asked for a ZIP; one misleading name in the page text renamed every file of a correct UTF-8 ZIP; bare `multline` and `flalign` stayed raw; eight behaviours had no test that would notice their removal.
- **Fourth verification.** One major finding, again older than the round and found with a presentation an AI assistant had just written: its "Print handout" button hid the slides and showed them again on the browser's `afterprint` event, which the player never sent, so the slides were gone until Restart, and the report said no changes were needed. Smaller: unused pictures of a Windows ZIP whose names happen to be valid UTF-8 kept a garbled name (a regression of the fourth round); `multline` got a number on every line; for a single HTML file a note still said "Add the file to the ZIP."; a file that was not a presentation, dropped on unapplied typing, asked the leave question and then discarded nothing; the print sentence pushed the basic-settings sentence off the notice. One finding stays as a documented limit: in a correct UTF-8 ZIP of a folder with a non-ASCII name, one mis-encoded name in the page text still makes the site read the names of that folder in the old code page (naming the ZIP after its folder avoids it). All 18 AI-made presentations of the earlier rounds behaved on the fourth-round build exactly as before it or better.
- **Found by the author of the fixes on the fourth-round build.** Replaying the nine kinds of file in the research report's baseline table (section 3): eight played or were explained; the ninth, a Slidev `slides.md` on its own, still opened as a Markdown document without a word, and Check lesson passed it (a defect of the report's section 9). And a measurement nobody had made: in a Reveal.js presentation whose MathJax numbers its equations, the twelfth slide showed (1) where MathJax shows (5), references showed "(?)", and with MathJax's default setting numbers appeared where MathJax shows none. KaTeX's own numbers come from a CSS counter, which skips slides that are not displayed.
- **Closing check.** Nothing major. The equation numbers were compared with real MathJax on 51 generated pages (860 formulas and references, in MathJax 2, 3 and 4 pages and Reveal's plugin forms): every difference traced to a documented limit, to a formula that MathJax itself rejects, or to six edge cases, among them MathJax 4's numbering of a `\label` on a row without a number (now a documented limit) and Reveal.js's hidden text copy for screen readers (see the re-check). Two findings were regressions of the closing fixes that a teacher could meet: a numbered environment became an error box from 84 rows that use a macro six times each, or 167 plain rows, because KaTeX counts the added `\tag` against its limit of macro expansions; and the new test for Slidev source took time with the square of the length of one odd line, so a Markdown file with a line of 100,000 letters after `<A` froze the tab for 13 seconds. The rest: the new ZIP-name rule also renamed the unused neighbours of one mis-encoded name in a correct UTF-8 ZIP; the long Slidev notice was a column half a phone's screen wide; "Opening NAME…" stayed in the dialog when a dropped ZIP was refused (older than the closing fixes); repeated typesetting typeset the formulas again inside KaTeX's hidden copy of their TeX when a presentation set its own skipped tags (also older); a documented limit said that MathJax leaves a later-pass reference unresolved, which it does not, and another sentence named the wrong source of a ZIP-name rule; three behaviours of the closing fixes had no test that would notice their removal; two sentences could be clearer. All 20 AI-made presentations behaved on the closing build as on the build before it, except the two that the closing fixes repaired.
- **Re-check of the follow-up fixes.** No regression: the 860 formulas and references were compared again and one differed, by timing (next sentence); the 20 AI-made presentations and their 4 repaired copies played as on the closing build. Three findings. Reveal.js keeps a hidden text copy of the current slide for screen readers; whether it still held raw TeX when the formulas were first typeset depended on timing, and then its equations took numbers too, so a formula added to a slide later was numbered (5) in some runs and (7) in others (the numbers of the slides' own formulas never changed). A presentation ZIP of 2 MB or more, opened while the presentation dialog was open, left "Opening NAME…" at the top of the dialog after it had opened. Both are older than the follow-up fixes. And the documentation's new example of a long environment, 120 rows, was one that MathJax itself rejects.
- **Last check.** The three fixes hold. A formula added later is now (5) in 10 of 10 runs, as in MathJax, where the build before gave (5) six times and (7) four times; the 860 formulas and references are unchanged. The price is a documented difference: when the numbered equations of the first slide have no label, MathJax counts the hidden copy and numbers a formula added later higher than this site does. The copy of "Opening NAME…" goes when the file has opened, also after a real drop and when one large file follows another, and the notices that should stay in a dialog (why a file was refused) stay. Each of the five mutants the verifier made of the changed lines fails a test.

### Presentations written by AI assistants

In the review and in each of the first four verifications, role-played chat assistants (Claude models that never saw this repository) wrote new presentations: 7 from the site's own prompts (p1 to p3, q1 to q3, s1) and 13 from casual requests. From the first verification on, when the check asked for changes, the assistant received only the text of **Copy report for AI** and answered it once; the 7 presentations of the review were not sent back. The closing check, the re-check and a last replay by the author of the fixes on the last tree played all 20, and the 4 repaired copies, again. In that last replay 23 of the 24 runs matched the re-check's records in every step, note, status line and report; the 24th differed in one reading of a running simulation, which also differs between two runs on the same build. On the last tree all 20 open; 12 play completely as they were first written, 3 more after the assistant's one answer to the report, and for the other 5 the notes say what to change:

| Presentation | Plays completely as first written | After one answer to the report | What does not work, and why |
| --- | --- | --- | --- |
| Simple Harmonic Motion (p1), 傅里叶级数 (p2), Bayes and Medical Testing (p3): single Reveal.js files | No | Not sent back | Their own `controls` class collides with Reveal.js's; the notes say so |
| The Water Cycle (n5), The French Revolution (n6) | Yes | | |
| Sorting Algorithms (n7): Mermaid and Chart.js from a CDN | No, it starts with basic settings | Not sent back | Libraries from the internet are left out (a documented limit); the notes say so |
| Photosynthesis (n8): Font Awesome and a missing picture | No | Not sent back | The assistant's file; the notes say so |
| Solving Linear Inequalities (q1), La ley de Ohm (q2), Projectile Motion (q3) | Yes | | |
| The normal distribution (s1): a Slidev build of 118 files | Yes, converted | | |
| Comparing Fractions (m1), Climate Data (m2) | No (1 problem; 8 notes) | Yes | |
| The Pythagorean Theorem (m3) | Yes | | Its Print button does not print (a documented limit, with a notice) |
| The Time-Independent Schrödinger Equation (k1) | Yes | | |
| Chemical Equilibrium (k2) | No (2 notes) | Yes | |
| Newton's Second Law (t1) | Yes | | |
| The Quadratic Formula (t2): a form and a Print button | Yes | | Print does not print (a documented limit, with a notice) |
| The Water Cycle (u1): a quiz and a "Print handout" button | Yes, since the closing fixes | | Printing itself (a documented limit, with a notice); before, the button hid the slides |
| Quantum Harmonic Oscillator (u2): MathJax with numbered equations | Yes, since the closing fixes | | `multline` and `flalign` are laid out like `gather` and `align` (a documented limit); before, the numbers and references were wrong |

All 20 were written by Claude models. No presentation from ChatGPT, Gemini or Copilot was tested.

### The research report's baseline, replayed on the last tree

The first nine rows of the table in section 3 of [the research report](research/presentation-platform/README.md) ("Baseline: what the site does today"), with the same files:

| What the user opens | Before | On the last tree |
| --- | --- | --- |
| Single Reveal.js `.html` file | Could not be chosen | Plays |
| The same file inside a ZIP | Refused as not a Markdown document | Plays |
| Standard Reveal.js project ZIP (`index.html` + `dist/`) | Refused as a website build | Plays |
| Reveal.js project ZIP that also contains a `README.md` | Opened the README as a lesson | Plays |
| Slidev source project ZIP | Refused | Explained: it has to be built first, and how |
| Ordinary `slidev build` output ZIP | Refused as a website build | Converted and plays |
| ZIP with Slidev source and build together | Refused as Slidev source | Plays the build |
| A lone Slidev `slides.md` | Opened as a document without a word; Check lesson reported success | Opens as a document with a notice that it has to be built first; Check lesson says the same |
| Package made with `tools/slidev/pack.mjs` | Played | Plays |

### Automated checks on the last tree

A clean clone of the commit that adds this record, on 2026-11-27, with the steps of the repository's Check workflow (`npm ci`, the checks below, and `npm ci` for the Slidev tooling) and the Chromium already on the machine in place of the workflow's browser download:

| Check | Result |
| --- | --- |
| `npm run check` | Passed: 155 files, 0 errors, 0 warnings, 0 hints |
| `npm test` | Passed: 857 tests in 104 suites; 855 passed, 2 skipped (`QFT_SLIDEV_BUILDS` and `QFT_SLIDEV_MONACO_BUILD` unset), 0 failures |
| `npm test --prefix tools/slidev` | Passed: 11 tests |
| `npm run build` | Passed: 6 pages. Vite still reports its large-chunk advisory |
| `npm run test:browser` | Passed: 12 of 12 suites, 145 checks, 1 skipped (`QFT_SLIDEV_MONACO_BUILD` unset), in full Chromium |

New unit tests since the closing fixes cover the room KaTeX gets for the added equation numbers (a 90-row environment, the plugin forms, `tex2chtml`, a macro that calls itself), the classes the stand-in never typesets and Reveal.js's text copy for screen readers (`deck-linker-mathjax-numbers`), the time the Slidev test takes on long lines (`slidev-source`), the ZIP-name rule in four two-byte code pages and the rule for a part of the ZIP on its own (`deck-zip-code-pages`), the print sentence between the two print events (`presentation-runtime`), and the advice for a single HTML file (`deck-report`, `docs-quotes`). New browser steps cover the long environment with repeated typesetting and the text copy (`deck-linker`), a ZIP refused while it is read and a large file opened over an open presentation (`deck-editing`), and the width of the long notice at 320 px (`decks`).

The browser suites now take about four and a half minutes on four cores, so the commit that adds this record raises the time limit of the Check workflow from 15 to 30 minutes. The workflow first ran when the pull request was opened (next section).

### The pull request: the Check workflow and an automated review

The Check workflow ran on GitHub for the first time when the pull request was opened, for the commit that adds this record. Every step passed except the browser checks: 11 of the 12 suites passed, and `slides` failed after all five of its steps had passed, with one request reported as aborted (`net::ERR_ABORTED`) for a KaTeX font file. The whole job took under six minutes.

The first explanation was wrong. That font is requested once in the suite, by the HTML export, which waits for all its font files and embeds them, in a step that closes its page as soon as the download is saved. So the abort was taken to be reported when the page closed, and the harness was changed to set such reports aside. The next run failed in the same place, now for three fonts. The harness had also begun to record where each failed request came from, and that record showed that the three were reported during the export itself, before the page was closed. The rule for closing pages was removed again.

What is established: on GitHub's runner the browser reports some of the export's 20 font fetches as aborted, the first one in the first run and the first three in the second, while the export goes on and writes a file that holds every font. The runner uses Chromium 151, the build that the repository's Playwright version downloads. The development machine has Chromium 158, on which everything in this record was run, and there no such report appears, also in 100 repetitions of the export, 60 of them with the machine under load. Why Chromium 151 reports these fetches as aborted is not known.

The step now proves what matters: every font file that the export fetched is in the exported file, byte for byte. Only with that proof does it set the browser's report aside. The reports are listed in the results file (`deliveredDespiteAbort`) with the status and length of each response, and any other failed request still fails the suite. Four unit tests pin the rule (`browser-harness`).

An automated review of the pull request reported one finding, which was confirmed: the scanner that finds a script's imports took the slash in `n++ / 2` for the start of a regular expression, read the script as cut off, and the linker then left a module script out whole, with the note for unsupported imports, although it imported nothing. A slash after a postfix `++` or `--` is now read as a division. Of 171 scripts at hand (the test fixtures, the bundled Reveal.js and KaTeX, the site's own scripts and the AI-made presentations) one is read differently, and now correctly: a component of Slidev's own build.

With these changes the unit tests number 863, of which 861 pass and 2 are skipped; `npm run check` and the 12 browser suites pass on the development machine. The result of the workflow for the commit with these changes is on the pull request.

### Not verified

- **Browsers.** Only full Chromium ran the suites and the verifiers' scripts: Chromium 158 on the development machine, and Chromium 151 in the Check workflow on GitHub. Firefox and Safari were not tested.
- **Phones, touch and screen readers.** Phone widths were emulated in Chromium; no phone, tablet, touch input or screen reader was used. What a screen reader reads from Reveal.js's text copy, which is no longer typeset, was not checked.
- **Presentations from other assistants.** The 20 test presentations were written by Claude models.
- **Drag and drop by hand.** Drops were simulated with a drop event in the page, never made from the desktop, and no file over 40 MB was dropped.
- **Some forms and builds.** Reveal's plugin form `RevealMath.MathJax4` was not run (MathJax 4 loaded by itself was). The two unit tests and the browser check that build Slidev projects were skipped, as the tables say.
- **ZIP names.** Only Chromium's decoders were used. Names of rare characters (GB2312 level 2, Big5) can still keep the garbled name of an unused picture, and so can a ZIP that mixes parts in an old code page with UTF-8 parts; one such case was built by hand, and Big5 and Shift_JIS level-2 names were not enumerated.
- **The browser-level side channels** named above, on purpose.
- **The deployed site.** These changes were not deployed; nothing was checked on the live host.
- **Not built, so not verified:** editing Slidev source in the browser, a served mode for files loaded while playing, a speaker view, PDF export of imported presentations, dropped folders and pasted HTML.

## Fixes after an independent review — 2026-11-26

Seven reviewers examined the presentation-library work (commits a73456b..9109318) independently of its authors, each with their own scripts and test presentations. None of them found a way out of the sandbox or markup injected into the app page; they found two ways to lose saved edits and one way to lose files with non-ASCII names (all fixed below). They reported 58 findings, nearly all demonstrated with a file or script. Every fix below started with a test that failed on the reviewed code.

### What the review did

- **A defensive trust-boundary review.** The sandbox attributes, the `allow` list, the three Content Security Policies, the token and nonce checks and the message limits were compared with the previous release and found unchanged. A hostile presentation (markup, quotes and right-to-left overrides in its title, file names and error texts; requests to other hosts) was played in every view while the app page was searched for injected elements, event attributes and dialogs; none appeared. The ZIP reader, the scanners and the report for AI were attacked with crafted input. Found: two regular expressions that froze the page for 15 and 37 seconds on small crafted files, ZIP names decoded in the wrong encoding, a file named `__proto__` that broke the edited download, presentation paths outside the report's untrusted-text fence, and direction-changing characters shown in file names.
- **Differential testing against ordinary HTTP serving.** Generated Reveal.js presentations (Reveal.js 3 to 6 from jsDelivr, unpkg, cdnjs and local copies, ES modules, MathJax, plugins, `noscript`, async stylesheets, `image-set()`, sprites, links, caption tracks, cookies, `alert()`), ordinary web pages and Slidev builds (a feature-rich Slidev 53.1.0 build, the router and base-path variants, damaged builds) were played in the built site and, for reference, served over plain HTTP with network access in the same Chromium. Slide text at every step, fragments, highlighting, math, fonts, pictures and demo behaviour were compared. Libraries and Slidev features matched; the differences became findings (for example noscript fallbacks that refused the presentation, dead links, cookies and `alert()` that stopped or silenced scripts, MathJax-only commands).
- **An upgrade test with real stored data.** The previous release, in a persistent browser profile, saved the site's Slidev example, imported the starter ZIP and saved a Markdown draft. The new release on the same origin listed and played both presentations and kept the draft. A tab still running the old release got a misleading message (now "This page was updated in another tab. Reload the page to continue."). Edit-loss scenarios found two ways to lose saved edits: reopening the original file of a presentation fixed by edits, and editing in two tabs.
- **Seven presentations written by AI assistants on the spot.** Three Claude models wrote one presentation each from the site's own Reveal.js prompt, and four more from casual requests without it (single HTML files and ZIPs, one with Mermaid and Chart.js from a CDN). Each went through the teacher's whole path: open, read the notes, play every slide and demo, Present, Restart, Stop, copy the report, edit and Apply, reload, reopen, the three downloads, the standalone HTML from `file://` with the network blocked, and re-import. This found the `class="controls"` collision with Reveal.js's own controls in two of the three prompt-made presentations, a raw `<` in TeX that hid text, a blank white stage labelled "Playing locally" when a left-out library stopped the start-up script, and "same slide" promised for a plain page.
- **Documentation, wording and licences.** Every limit and privacy statement was checked against the code; the standalone HTML download of an imported presentation was found to lack the licence notices of the bundled code.

### What changed

The player now keeps tolerant presentations going where the sandbox used to stop or silence them (cookies in memory, `crypto.randomUUID`, a message box for `alert()`, one note for pop-up questions and new windows, no false caption-track warning), starts a Reveal.js presentation whose start-up script failed with basic settings or says on the stage that it did not start, counts problems in the status line and opens the notes for start-up problems, and offers links to websites behind a confirmation. Saved edits are never replaced silently. Scanning is linear in the file size, ZIP names keep their UTF-8 spelling, the report fences every text from the presentation, and the linker keeps or explains more (noscript, async stylesheets, `image-set()`, sprites, left-out plugins and libraries, links, files loaded while playing, Reveal.js class names, `<` in formulas, MathJax-only commands). The Slidev prompt asks for an ordinary project with its build, the converter has a time limit and a plain error, the standalone HTML download carries third-party notices, and the wording says "presentation" with a next step after every error. The details are in [ARCHITECTURE.md](ARCHITECTURE.md) and the README. Two linker differences were kept on purpose and are documented in `deck-linker.ts`: deferred scripts run during parsing, and `<picture>` art direction is dropped.

### Automated checks on the final tree

| Check | Result |
| --- | --- |
| `npm run check` | Passed: 139 files, 0 errors, 0 warnings, 1 hint (ts(2570) in `tests/browser/deck-problems.browser.mjs`, fixed in the second fix round; this table first said 0 hints) |
| `npm test` | Passed: 637 tests in 71 suites; 635 passed, 2 skipped (`QFT_SLIDEV_BUILDS` and `QFT_SLIDEV_MONACO_BUILD` unset), 0 failures |
| `npm run build` | Passed: 6 pages. Vite still reports its large-chunk advisory |
| `npm run test:browser` | Passed: 9 of 9 suites, 95 checks, 1 skipped (`QFT_SLIDEV_MONACO_BUILD` unset), in full Chromium |

Two new browser suites cover the rescue start and its strip (also in Present), the problem box when the slides do not start, the link strip and its button in the library, in Present and in the standalone download, and the wording after Apply on a plain page (`deck-problems`); and a presentation fixed by an edit, reopening its original, Apply and Escape in the editor, two tabs editing one presentation, a direction override in a file name, several problems on the stage at 1280×800 and 390×844, focus after closing at 320 px, the notice for a large file, and Original for a single HTML import (`library-edits`). The `player` suite adds cookies, `randomUUID`, the message box, `confirm`/`prompt`, the S key and `noscript`; `deck-linker` adds left-out plugins, MathJax-only commands and `<` in formulas. `tests/deck-pathological.test.ts` times the scanners on crafted input. The two AI-made research presentations now come from `docs/research/presentation-platform/prototypes.zip` and run in every environment, CI included; the larger research Slidev builds are optional through `QFT_SLIDEV_BUILDS` and `QFT_SLIDEV_MONACO_BUILD` (see the README). The browser runner serves this checkout's `dist/` itself on a free port. The starter ZIP's `source/` files are checked against `tools/slidev`.

### Automated checks after the second fix round

The tree after the second round of fixes (the findings of an independent verification of the first round's fixes; see ARCHITECTURE.md and the README for the behaviour) gave:

| Check | Result |
| --- | --- |
| `npm run check` | Passed: 147 files, 0 errors, 0 warnings, 0 hints |
| `npm test` | Passed: 721 tests in 87 suites; 719 passed, 2 skipped (`QFT_SLIDEV_BUILDS` and `QFT_SLIDEV_MONACO_BUILD` unset), 0 failures |
| `npm run build` | Passed: 6 pages. Vite still reports its large-chunk advisory |
| `npm run test:browser` | Passed: 11 of 11 suites, 118 checks, 1 skipped (`QFT_SLIDEV_MONACO_BUILD` unset), in full Chromium |

The new browser suites are `deck-notices` (the notices over the slides at 1280×800, 390×844 and 320×568) and `library-phone` (the dialog at phone width, and the library after a new release). The exact sandbox and policy strings of the interactive demo frame, `public/demo-sandbox.html` and the document and slide exports are now pinned by unit tests, as the presentation player's already were.

### Automated checks after the third fix round

The tree after the third round of fixes (the findings of the verification of the second round; see ARCHITECTURE.md and the README for the behaviour) gave, run on 2026-11-27 in full Chromium against this tree's own build:

| Check | Result |
| --- | --- |
| `npm run check` | Passed: 151 files, 0 errors, 0 warnings, 0 hints |
| `npm test` | Passed: 791 tests in 95 suites; 789 passed, 2 skipped (`QFT_SLIDEV_BUILDS` and `QFT_SLIDEV_MONACO_BUILD` unset), 0 failures |
| `npm run build` | Passed: 6 pages. Vite still reports its large-chunk advisory |
| `npm run test:browser` | Passed: 12 of 12 suites, 133 checks, 1 skipped (`QFT_SLIDEV_MONACO_BUILD` unset), in full Chromium |

The new browser suite is `player-actions` (a quiz form that answers on a click and on Enter, a required empty field, `requestSubmit()` and implicit submission, a form that no handler stops; `window.open` of a website after a click and links the presentation cancels; an error thrown with an empty value; a button that sends the presentation to a website). New unit test files cover the `onload` and `onerror` code of replaced scripts (`deck-linker-events`), the rewrite of literal page-address changes (`deck-linker-navigation`) and the report lines for the linker's and the player's new notes (`deck-report-merge`); `interactive-exports` now checks that the exports declare `no-referrer` exactly once in their own head, before any embedded runtime.

### Automated checks after the last fix round

The tree after the fourth and last round of fixes (the findings of the verification of the third round; see ARCHITECTURE.md and the README for the behaviour) gave, run on 2026-11-27 in full Chromium against this tree's own build:

| Check | Result |
| --- | --- |
| `npm run check` | Passed: 152 files, 0 errors, 0 warnings, 0 hints |
| `npm test` | Passed: 810 tests in 95 suites; 808 passed, 2 skipped (`QFT_SLIDEV_BUILDS` and `QFT_SLIDEV_MONACO_BUILD` unset), 0 failures |
| `npm run build` | Passed: 6 pages. Vite still reports its large-chunk advisory |
| `npm run test:browser` | Passed: 12 of 12 suites, 138 checks, 1 skipped (`QFT_SLIDEV_MONACO_BUILD` unset), in full Chromium |

New browser steps cover a presentation file dropped on the open dialog with unapplied typing and Escape without a close event (`deck-editing`), a Print button's sentence over the slides, also in Present (`deck-notices`), a presentation that leaves by itself being stopped at once with the notes closed and Start presentation in view (`deck-problems`), a cancelled submit click, `form.submit()` from a timer, Enter in a form with two fields and `top.location.href` after a click (`player-actions`), and the Reload button on the stage (`library-phone`); new unit tests cover the runner's own activation in its `left` message, the names of a single HTML file in the notes and the report, the ZIP's own name and names valid as UTF-8 (`deck-zip-code-pages`), the `async` and stylesheet `onload` code, `multline` and `flalign`, `//host` and `window.top` rewrites, and the documentation's quotations of the form, print, rules and reply sentences (`docs-quotes`).

### Not verified in this round

- **The review's own tools on the fixed tree.** The fixes rest on the regression tests above, each of which reproduced its finding first. The reviewers' scripts and the seven AI-made presentations were not run again for this record of 2026-11-26; the independent verification at the top of this page did so afterwards.
- **Browsers.** Only full Chromium ran the suites. Firefox and Safari were not tested; neither was the message box, the link strip or `navigator.userActivation` in them (where that property is missing, the link and fullscreen checks let the request through, and opening a link still needs the button).
- **Phones and touch.** Several problems on the stage were checked in Chromium at 1280×800 and 390×844; the strips' compact phone layout and their place beside Exit fullscreen were not checked in a suite, and no phone, tablet or touch input was used.
- **Screen readers.** Roles, labels and live regions were checked in code and in the suites; no screen reader was used.
- **The deployed site.** These changes were not deployed; the converter's time limit and GitHub Pages compression of `esbuild.wasm` were not checked on the live host.

### Automated checks after the closing fixes

The tree after the closing fixes (equation numbers in MathJax presentations, the player's stand-in for printing, the dropped file, the basic-settings notice, the advice for a single HTML file, ZIP names, the lone Slidev file and this documentation) gave, run on 2026-11-27 in full Chromium against this tree's own build:

| Check | Result |
| --- | --- |
| `npm run check` | Passed: 155 files, 0 errors, 0 warnings, 0 hints |
| `npm test` | Passed: 846 tests in 101 suites; 844 passed, 2 skipped (`QFT_SLIDEV_BUILDS` and `QFT_SLIDEV_MONACO_BUILD` unset), 0 failures |
| `npm run build` | Passed: 6 pages. Vite still reports its large-chunk advisory |
| `npm run test:browser` | Passed: 12 of 12 suites, 143 checks, 1 skipped (`QFT_SLIDEV_MONACO_BUILD` unset), in full Chromium |

New unit tests cover equation numbers, `\label`, `\eqref` and `\ref` in both MathJax stand-ins (`deck-linker-mathjax-numbers`), the order of `beforeprint`, the print limit and `afterprint` with a throwing handler and a nested `print()` (`presentation-runtime`), the advice for a single HTML file checked with the real check (`deck-report`), the per-part rule and the default picture names of a two-byte code page (`deck-zip-code-pages`), the lone Slidev file and the two Check lesson warnings (`slidev-source`, `lesson-check`), and the quotation of the single-file advice (`docs-quotes`); new browser steps cover the numbered and unnumbered MathJax presentations (`deck-linker`), a Print button that hides its slides and the basic-settings notice during `print()` (`deck-notices`), a lesson ZIP dropped on unapplied typing (`deck-editing`), the name of an empty single file in the problem box (`deck-problems`) and a lone Slidev `slides.md` opened as a document (`decks`).

## Presentations from AI tools — 2026-11-26

This iteration lets the presentation library open Reveal.js decks (a single HTML file or a ZIP), other web pages, and ordinary Slidev builds, play them offline in the existing sandbox, edit the source of Reveal.js decks and web pages, and report what the check found to the AI that made the deck. It also repairs the defects confirmed by the research in [docs/research/presentation-platform](research/presentation-platform/README.md), section 9: keyboard focus after Start and Present, attribution of deck error text, the privacy wording, the page query in the slide preview, Save PDF on the site's own example, the lesson prompt's placeholder `projectId`, and the Slidev Node version.

### Automated checks on the final tree

| Check | Result |
| --- | --- |
| `npm run check` | Passed: 127 files, 0 errors, 0 warnings, 0 hints |
| `npm test` | Passed: 520 tests in 51 suites, 0 failures |
| `npm run build` | Passed: 6 pages. Vite still reports its large-chunk advisory |
| `npm run test:browser` | Passed: 7 of 7 suites, 69 checks, in full Chromium |

The browser suites run against the production preview in full Chromium (`QFT_BROWSER_EXECUTABLE=/opt/pw-browsers/chromium`), press keys without clicking into the deck first, and fail if any request leaves the local server. They cover: the Markdown slide preview and its PDF checks (`slides`); the portable Slidev package, its standalone export with networking disabled, and attribution of deck errors (`presentations`); both player profiles, History guards, fullscreen requests, warnings, and replay at a slide (`player`); linked test decks (`deck-linker`); opening every kind of deck from each entry point, the two AI-made research decks with their simulations, duplicates, Slidev source, Markdown and lesson ZIPs, and a library saved by the previous version (`decks`); editing, Apply, Discard, Restore original, the edited and original downloads, and leaving with unapplied changes (`deck-editing`); and converting, saving, replaying, and exporting an ordinary Slidev 53.1.0 build, refusing a Monaco build, and loading the converter only when needed (`slidev-builds`).

Unit tests also run, when the research files are on the machine, ten research Slidev builds (router and base-path variants, a Mermaid deck, a Slidev 52.11.5 build) and the official template build with Monaco. The naive-AI corpus from the research was rechecked in Node through `openDeck` and `buildPlayable`: both complete Reveal.js decks link with no errors or warnings (one note: Reveal.js 5.2.1 from jsDelivr is replaced by the bundled 6.0.2); the third agent's output has no HTML page and is correctly not treated as a deck; the fourth is empty.

### First load

The workspace (`/`) loads, before any action: JavaScript 1,296.3 KiB before this iteration (commit 974fa5e) and 1,321.3 KiB after (425.6 and 432.3 KiB gzip, +1.6%); CSS 171.8 and 181.3 KiB (35.4 and 37.0 KiB gzip); HTML 135.4 and 139.3 KiB. Almost all of the JavaScript growth is the presentation library's own script (8.8 to 15.1 KiB gzip), which carries the tolerant player bootstrap and the new library controls. The guide, FAQ, and About pages load the same 0.8 KiB of JavaScript as before; the About page's HTML grows from 85.0 to 114.9 KiB because it embeds the longer third-party notices.

Everything new is a separate lazy chunk: deck reading, detection, linking, and storage; each bundled Reveal.js and KaTeX file; the source editor; and the Slidev converter Worker with `esbuild.wasm` (13.3 MB, 3.6 MB gzip), which is requested only when a Slidev build is opened. The built `dist/_astro` grows from 3.3 MB to 21.4 MB on disk, mostly `esbuild.wasm` and the Reveal.js themes.

### Not verified in this iteration

- **Browsers.** Only full Chromium ran the automated suites. Firefox was used only during the research, in Playwright's headless build ([Appendix C](research/presentation-platform/README.md#appendix-c--firefox-pass)); in that pass a deck with an endless loop froze the Firefox tab. Safari and WebKit were not run. Whether Firefox gives the page user activation after a key press inside a sandboxed deck (needed for a deck's own fullscreen key) was not checked.
- **Devices and input.** Phones, tablets, and touch input were not tested beyond the existing narrow-layout screenshot.
- **Assistive technology.** Keyboard reachability, focus order, and `aria-live` announcements were checked in code and in the browser suites; no screen reader was used.
- **Decks.** Results rest on the test fixtures, two AI-made research decks, and the research Slidev builds. Rendering MathJax decks with KaTeX is covered by unit tests, not by a sample of real MathJax decks. Slidev conversion depends on minified build output and was checked on Slidev 53.1.0 and 52.11.5 only.
- **Deployment.** These changes were not deployed; GitHub Pages compression of `esbuild.wasm` and the Worker's policy on the live host follow from the research, not from a check of the deployed site.

## Header exports and removal of the title row — 2026-10-31

Download and Save PDF now live in the workspace's site header. The document title row is removed; the sidebar toggle precedes Paste, and Settings sits immediately before the Editor/Split/Preview group. The current document's rename control and autosave status are in the sidebar.

- Production build passed; Astro check covered 40 files with no errors, warnings, or hints.
- All 74 automated tests passed, including a regression for header export events, menu focus, Markdown download, PDF setup, and explicit association with the correct workspace.
- Browser checks of the production build confirmed the Download menu, Save PDF setup, Settings, sidebar toggling, and the rename dialog. The math example remained fully rendered.
- The desktop header remains 56 px; the document-tools row remains 48 px, with no separate title row.
- Layout checks at 320, 375, 640, and 850 px found no horizontal page overflow. The header remains 52 px at the smaller widths and 56 px at 850 px. The tools wrap at 320 px and stay on one 48 px row at the other checked widths. At 320 px the open Download menu stays within the viewport.

## Compact toolbars and public discovery — 2026-10-31

The title/actions row is 64 px on desktop and at least 60 px on mobile. The document-tools row has a 48 px minimum height and can wrap when needed. Duplicate is a labeled document tool between Paste and Clean up, with one unchanged controller hook. The existing compact site-header heights remain unchanged.

Local verification for this revision:

- Astro check: 39 files, no errors, warnings, or hints.
- Automated tests: 73 passed. New coverage checks sitemap and robots URLs under a custom domain and a project path, structured-data identities, FAQ fidelity, safe JSON-LD/XML serialization, and the blank workspace title after initialization.
- Both production builds passed for `https://md.qft.org/` and `https://reuse-example.github.io/reuse-check/`.
- Each built output passed an audit of six HTML pages, five canonical sitemap entries, 98 internal links/assets, matching canonical/social/schema URLs, valid FAQ data, the 404 noindex policy, and the 1200 × 630 sharing image.
- The executable-script CSP was preserved. JSON-LD is an inert data block; private draft content is not included in build-time metadata.

Deployment and CI results are recorded in GitHub Actions. Search indexing, search rankings, rich results, and citations by AI assistants are external outcomes and are not established by these checks. See [SEO.md](SEO.md) for webmaster-tool setup and reuse details.

## Earlier document workflow verification — 2026-10-30

This record covers the paste, organization, document-style, and PDF-setup revision. It distinguishes source/build checks from browser and native PDF checks.

### Deployment of the document-workflow revision

Feature commit [`4f10e027412b582d2bf47a3bd5f02ca6f126c2e7`](https://github.com/renphysics/md.qft.org/commit/4f10e027412b582d2bf47a3bd5f02ca6f126c2e7) is deployed at **[https://md.qft.org/](https://md.qft.org/)**. The GitHub **Check** and **Deploy to GitHub Pages** workflows both succeeded for this commit. The custom domain is serving the upgraded application over HTTPS; GitHub Pages setup is complete.

Deployment success establishes that the built application was published. Interaction, downloaded-file, and native PDF verification are recorded separately below.

## Automated and source checks

| Check | Result |
| --- | --- |
| `npm run check` | Passed: 33 files, 0 errors, 0 warnings, 0 hints |
| `npm test` | Passed: 67 tests, 0 failures |
| Production build for `https://md.qft.org/` | Passed: 5 static pages |
| Production build for a GitHub project path | Passed for `https://reuse-example.github.io/reuse-check/` |
| Built links and fonts | Both builds passed: 80 HTML links/assets and 86 font references in linked stylesheets |
| CSP, canonical URLs, and internal URLs | Passed for domain-root and project-path builds |
| Dependencies and licenses | `package.json`, lockfile, MIT license, and third-party notices are unchanged |

New regression coverage includes conservative cleanup of complete Markdown wrappers, protected mathematical/code content, heading promotion, CRLF handling in structural helpers, whole-section movement, escaping appended headings, presentation allowlists, title reuse, table-of-contents anchors, original-draft preservation, stale append/cleanup targets, queued PDF actions, and duplicate print activation. The prior rendering, draft-conflict, autosave, and deployment tests continue to pass.

Source review also addressed short-screen welcome and PDF-panel layouts, preview anchor collisions, failed-image diagnostics, title-length bounds during duplication, and presentation settings for conflict-recovered drafts. Vite still reports its existing large-editor-bundle advisory; builds succeed.

## Current browser verification

The deployed application was exercised in Chrome at `https://md.qft.org/`. Verified:

- A previously saved draft loaded after the deployment; creating a blank document showed the new welcome panel.
- The paste dialog accepted a document containing an outer Markdown fence, nested code, a table, and all four mathematical delimiter styles.
- Cleanup showed the original and proposed source, removed the enclosing wrapper, promoted headings, and created a separate formatted draft while keeping the original.
- The formatted document rendered all four equations, its table, and its inner code block.
- The organizer moved a complete section and Undo restored the original order.
- Document search matched text inside drafts as well as document titles.
- PDF setup changed the selected style, paper size, orientation, font size, margins, author, and table of contents. The preview reused the source title once and rendered its equations.
- The preview had no duplicate DOM IDs or horizontal overflow. Its table-of-contents links scrolled inside the preview.
- The active formatted draft and its rendered content survived a page reload.

These checks cover the document workflow and typography preview. Reopened HTML downloads and an actual PDF saved through the native print dialog were not verified in this session. Mobile interaction checks were not repeated for this revision.

## PDF behavior and remaining checks

Save PDF prepares a clean HTML/text print document with the selected style and opens the browser's print dialog. The in-app preview shows typography at the selected paper width; final pagination is determined by the browser. It is not a direct PDF downloader or an exact paginated preview.

Native PDF checks should verify A4/Letter dimensions, portrait/landscape, margins, selectable/searchable prose, mathematical glyphs, long tables/code, internal links, and mixed-language text. A print-dialog action alone is not evidence that a PDF was saved successfully. Standalone HTML should also be downloaded and reopened independently to confirm its embedded fonts and images.

---

## Earlier deployment revision record

The following is the historical verification record for the GitHub Pages migration at commit [`dab9687e636929a9b01cd1babeedd84babec3e2e`](https://github.com/renphysics/md.qft.org/commit/dab9687e636929a9b01cd1babeedd84babec3e2e), recorded on 2026-10-29. At that stage, the checks below were local and repository/domain setup remained to be completed. That setup was subsequently completed; the current deployment status is recorded above. These older browser checks are not claims about the new document-workflow interface.

### Earlier automated checks

| Check | Result |
| --- | --- |
| Clean `npm ci` installation | Passed with Node 24.22.1 and npm 11.9.0 |
| `npm run check` | Passed: 0 errors, 0 warnings, 0 hints |
| `npm test` | Passed: 38 tests, 0 failures |
| Production build for `https://md.qft.org/` | Passed: 5 static pages |
| Production build for `https://reuse-example.github.io/reuse-check/` | Passed: 5 static pages |
| Built navigation and assets | Both URL layouts passed: 78 HTML links/asset references and 86 font references in the stylesheets used by the pages |
| Pages workflow configuration | YAML parsed; main-branch guard, build/deploy dependency, permissions, metadata-derived URL, and immutable action pins checked |
| License preservation | Original MIT license and all preserved dependency license texts are unchanged |

The tests cover mathematical delimiters, malformed formula recovery, source-line diagnostics, literal code, escaped HTML, unsafe links, optional images, macro isolation and expansion limits, unique heading IDs, footnotes, task lists, example documents, exact source persistence, atomic competing saves, deleted-document conflicts, unavailable storage, and autosave races. New checks cover deployment URL parsing, separate project-path storage names, and continued access to the original root-domain draft database.

The built-output audit checked canonical URLs, internal navigation, example links, favicon, scripts, styles, and font files for both a domain root and a project path. It also checked that each page includes its CSP and no-referrer meta tags, no inline executable scripts, and no obsolete hosting configuration or previous-site references. Source-code and MIT-license links are visible in the workspace and supporting pages.

Vite still reports a bundle-size advisory because the editor, Markdown parser, and math renderer run in the browser. Both production builds complete successfully. This revision does not suppress the advisory.

### Earlier browser checks

The built production files were served in the available Chrome environment, with the production CSP active. Verified:

- Root deployment opens the editor and still shows previously saved local drafts.
- The `/reuse-check/` project deployment uses its own draft list and correctly prefixed navigation.
- A new project-path draft renders all four mathematical delimiter styles and a task list.
- The new draft's exact source survives autosave and a page reload.
- About and license navigation works at both deployment paths.
- The About page explains MIT reuse, provides the source link, displays the original license, and preserves dependency notices.
- Standalone HTML export at the project path completes font collection and document generation, reaching its download-ready state.
- No application CSP violations or application errors appeared in the inspected browser logs. Browser-extension diagnostics were unrelated to the app.

The initial release's browser checks also covered Markdown file import, document renaming and switching, the outline, light/dark themes, and 320 px/390 px layouts. Those broader checks were not all repeated for this deployment-focused revision.

### Earlier verification limits

The generated HTML download was not reopened independently during this revision, and native print/PDF dialogs were not exercised. The earlier download-event interface timed out, so a successful export-generation message is not treated as proof that a downloaded file was reopened successfully. Follow the download/reopen and native print checks in [DEPLOYMENT.md](DEPLOYMENT.md) in the browsers you intend to support.

The local production preview at that time did not establish live deployment, DNS, or HTTPS status. Those deployment checks have since been completed, as recorded in the current deployment section. GitHub Pages delivers the documented CSP and referrer policies through the HTML rather than configurable response headers.

Drafts are scoped to the browser, origin, and application base path. Notes on a project hostname/path do not automatically transfer to a custom domain. Export Markdown before changing addresses and import it at the new address.
