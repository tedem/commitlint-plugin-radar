// The commitlint plugin. Its rules check what the message alone, or the message and the changed
// files, can show. The README explains each rule and its options.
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
 * Turns what a check found into the outcome of a rule.
 *
 * @param {string | null} problem
 * @returns {RuleOutcome}
 */
const outcome = (problem) => [problem === null, problem ?? ''];

/**
 * Returns the header and the body, the text that the prose rules read. The footer is left out, so a
 * name in `Co-authored-by` or a hash in `Refs` isn't judged as prose.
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
  // The first commit of a repository adds everything, so no type fits its files, and it isn't
  // judged. A release isn't either: The version may be written in the code, and `release-type`
  // checks its type.
  'type-fits-files': ({ type, subject }, _when, options) =>
    outcome(
      type && !isRelease(subject ?? '') && !isFirstCommit() ? typeProblem(type, changedFiles(), options) : null,
    ),
  // The first commit often has a name of its own without a verb. `first-commit` checks it.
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
  // A scope names one of several packages, and its version is in a file of its own.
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
 * Tells whether `COMMIT_SKIP` names the rule, or all of them. It lets one message pass that a rule
 * is wrong about. An unknown name throws an error, so that a typo doesn't go unseen.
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
