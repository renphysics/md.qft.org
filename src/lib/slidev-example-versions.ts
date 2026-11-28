/**
 * The site's own Slidev example (public/slidev/interactive-physics.zip) by
 * content: the SHA-256 and byte size of the ZIP the site ships now, and of
 * every earlier version of it in the history that led to this one (a version
 * on a merged branch is listed; one on a branch that was never merged is not:
 * the site was never published from such a branch, so no visitor has it).
 * When the example is opened, a copy of an earlier version that a visitor
 * saved in the browser is replaced by the current one
 * (presentation-library.ts). A package of the visitor's own is never matched,
 * whatever its name or title: only these exact bytes are.
 *
 * After rebuilding the ZIP from tools/slidev (the header of
 * tests/slidev-starter.test.ts gives the commands), move the CURRENT entry to
 * the start of EARLIER, then enter the new ZIP's SHA-256 and size as CURRENT.
 * Otherwise visitors keep their old copy for ever. That test file prints the
 * new values, and checks that every version of the ZIP in the git history is
 * listed here, newest first. The Check workflow fetches the whole history for
 * that; in a shallow clone the test is skipped, so run npm test in a full
 * clone.
 */
export interface SlidevExampleVersion {
  /** SHA-256 of the ZIP, lowercase hexadecimal. */
  sha256: string;
  /** Size of the ZIP in bytes. */
  size: number;
}

/** The example that the site ships now. */
export const CURRENT_SLIDEV_EXAMPLE: SlidevExampleVersion = Object.freeze({
  sha256: '28295da1c0e4ef13cac70bebd2475558696d8eb31659260faba80b8bea9272a0', size: 1676314,
});

/**
 * Every earlier version, newest first. Versions that were never deployed are
 * listed too: the rule stays simple (every earlier version), and listing one
 * costs nothing.
 */
export const EARLIER_SLIDEV_EXAMPLES: readonly SlidevExampleVersion[] = Object.freeze([
  // ab612e4: the maintainers' step taken out of the starter's README, but for one sentence; never deployed.
  { sha256: '03e7fad97bda92bb7ae83a05112a45106f840c66cd19784b372a4219e8aea9c2', size: 1676373 },
  // 03b95fa: the starter's README asks for Slidev 52.14.2; never deployed.
  { sha256: '4f1267c8d6fda356349eb2da9b5123f8c9cc5c41142daef8e13d14c9b3ab86a0', size: 1676579 },
  // 6eadcb2: the starter's README first asks for a Slidev release (52) and holds the maintainers' step; never deployed.
  { sha256: '676810d3eed2f2959d37e435e3defd486f8ba5d2aa281b0afc76d9be7f2a4804', size: 1676521 },
  // e3a069d: the styles named in the ZIP's README.txt; never deployed.
  { sha256: '6dca6c89d27ca6fa1dc626e74888dfede4e917b70e634efc53db8ce66e61eadc', size: 1676251 },
  // 87a1b0c: every slide given its design; never deployed.
  { sha256: 'dd517a2022b37a7f4e1f8a89f5b75a7b3e9497d3276727a6360d35af6800aabf', size: 1676237 },
  // 7881c10: on main and deployed when this list was written (2026-11-28); three slides without their design, "In phaseAt".
  { sha256: '37dbc3e5c68a0fa4fe877c296ed75deb51b440b9a2d63e03358ca6e27279c558', size: 1675649 },
  // 9a0d7ac: never deployed.
  { sha256: 'a27875260cf23fb4cef1e2be3b04b2309c442a82427656e465695ef9c32876cd', size: 1675461 },
  // 974fa5e: the first release (pull request 1).
  { sha256: '253fc3df46cdef85f1dc7cf33fee0687793e35cf02b93ad0240990e64b907eab', size: 1674968 },
].map((version) => Object.freeze(version)));

/** The earlier versions as the library element's data-example-earlier attribute reads them: "sha256:size" separated by spaces. */
export function earlierExamplesAttribute(versions: readonly SlidevExampleVersion[] = EARLIER_SLIDEV_EXAMPLES): string {
  return versions.map((version) => `${version.sha256}:${version.size}`).join(' ');
}
