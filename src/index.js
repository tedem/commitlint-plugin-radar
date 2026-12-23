// A commitlint plugin: rules for a house style that the message alone, or the message and the
// files it changes, can show. The README explains each rule and its options.
import {
  articleProblem,
  breakingProblem,
  britishProblem,
  capitalProblem,
  changeProblem,
  codeProblem,
  commaProblem,
  creditProblem,
  firstProblem,
  issueProblem,
  isRelease,
  lengthProblem,
  matchProblem,
  nameProblem,
  numberProblem,
  originProblem,
  packageProblem,
  pairProblem,
  plainProblem,
  releaseProblem,
  revertProblem,
  styleProblem,
  typeProblem,
  verbProblem,
  versionProblem,
} from './checks.js';
import { changedFiles, isFirstCommit } from './files.js';
import { packageNames, projectVersions } from './packages.js';

export * from './checks.js';
export { changedFiles, commitRef, isFirstCommit, matcher } from './files.js';
export { packageNames, packagesIn, projectVersions, versionIn } from './packages.js';
export * as defaults from './defaults.js';

/** @typedef {import('../types/index.js').RuleOutcome} RuleOutcome */

/**
 * A rule's outcome from what its check found.
 *
 * @param {string | null} problem
 * @returns {RuleOutcome}
 */
const outcome = (problem) => [problem === null, problem ?? ''];

/**
 * Header and body: the text the prose rules read. The footer's `Token: value` lines are left
 * out, so a `Co-authored-by` name or a link in `Refs` is not judged as prose.
 *
 * @param {import('../types/index.js').Commit} commit
 */
const text = ({ header, body }) => `${header ?? ''}\n${body ?? ''}`;

/**
 * Returns the header and the body with an empty line between them. The rules that read sentences
 * need it, since the header is a text of its own.
 *
 * @param {import('../types/index.js').Commit} commit
 */
const paragraphs = ({ header, body }) => `${header ?? ''}\n\n${body ?? ''}`;

/** @type {import('../types/index.js').Plugin['rules']} */
const checked = {
  // The type follows what the change does, and so the files it changes. The first commit of a
  // repository adds everything, so its type is not judged, and neither is that of a release: the
  // version may be written in the code, and `release-type` reads the type.
  'type-fits-files': ({ type, subject }, _when, options) =>
    outcome(
      type && !isRelease(subject ?? '') && !isFirstCommit() ? typeProblem(type, changedFiles(), options) : null,
    ),
  // The first commit has a name of its own, often without a verb: `first-commit` reads it.
  'subject-starts-with-verb': ({ subject }, _when, options) =>
    outcome(subject && !isFirstCommit() ? verbProblem(subject, options) : null),
  // The scope is the name of a folder or package, such as `ui`, and is spelled as it is there.
  'names-spelled-by-makers': ({ header, subject, body }, _when, options) =>
    outcome(nameProblem(text({ header: subject ?? header, body }), options)),
  'code-in-backticks': ({ subject, body }, _when, options) =>
    outcome(codeProblem(subject ?? '', body ?? '', options)),
  'packages-in-backticks': ({ subject, body }, _when, options) =>
    outcome(
      packageProblem(subject ?? '', body ?? '', options?.packages ? [] : packageNames(options?.manifests), options),
    ),
  'no-change-origin': (commit, _when, options) => outcome(originProblem(text(commit), options)),
  'breaking-change-footer': ({ header, raw }, _when, options) =>
    outcome(breakingProblem(header ?? '', raw ?? '', options)),
  'breaking-change-capital': ({ raw }, _when, options) => outcome(capitalProblem(raw ?? '', options)),
  'subject-no-articles': ({ subject }, _when, options) => outcome(articleProblem(subject ?? '', options)),
  'american-english': (commit, _when, options) => outcome(britishProblem(text(commit), options)),
  'writing-style': (commit, _when, options) => outcome(styleProblem(paragraphs(commit), options)),
  'numbers-in-words': (commit, _when, options) => outcome(numberProblem(paragraphs(commit), options)),
  'serial-comma': (commit, _when, options) => outcome(commaProblem(text(commit), options)),
  'header-length': ({ header }, _when, options) => outcome(lengthProblem(header ?? '', options)),
  'issue-footer': ({ raw }, _when, options) => outcome(issueProblem(raw ?? '', options)),
  'first-commit': ({ header }, _when, options) =>
    outcome(isFirstCommit() ? firstProblem(header ?? '', options) : null),
  'release-type': ({ type, subject }, _when, options) => outcome(releaseProblem(type ?? '', subject ?? '', options)),
  // A scope names one package of several, whose version is in a file of its own.
  'release-matches-version': ({ subject, scope }, _when, options) =>
    outcome(
      isRelease(subject ?? '') && !scope
        ? matchProblem(subject ?? '', projectVersions(options?.manifests), options)
        : null,
    ),
  'plain-version': ({ subject }, _when, options) => outcome(plainProblem(subject ?? '', options)),
  'type-fits-verb': ({ type, subject }, _when, options) => outcome(pairProblem(type ?? '', subject ?? '', options)),
  'one-change': ({ subject }, _when, options) => outcome(changeProblem(subject ?? '', options)),
  'version-verb': ({ type, subject }, _when, options) => outcome(versionProblem(type ?? '', subject ?? '', options)),
  'revert-names-commit': ({ type, raw }, _when, options) => outcome(revertProblem(type ?? '', raw ?? '', options)),
  'no-agent-credit': ({ raw }, _when, options) => outcome(creditProblem(raw ?? '', options)),
};

/**
 * Whether `COMMIT_SKIP` names the rule, or all of them: to let one message pass that a rule gets
 * wrong. Throws when it names no rule, so a typo does not go unseen.
 *
 * @param {string} rule
 * @returns {boolean}
 */
export function isSkipped(rule) {
  const names = (process.env.COMMIT_SKIP ?? '').split(/[\s,]+/).filter(Boolean);
  const unknown = names.find((name) => name !== 'all' && !(name in checked));

  if (unknown !== undefined) {
    throw new Error(`COMMIT_SKIP names no rule: ${unknown}`);
  }

  return names.includes('all') || names.includes(rule);
}

/** @type {import('../types/index.js').Plugin['rules']} */
export const rules = /** @type {any} */ (
  Object.fromEntries(
    Object.entries(checked).map(([name, rule]) => [
      name,
      (/** @type {any[]} */ ...args) => (isSkipped(name) ? [true, ''] : /** @type {any} */ (rule)(...args)),
    ]),
  )
);

export default { rules };
