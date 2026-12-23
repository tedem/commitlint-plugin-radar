import { execFileSync } from 'node:child_process';
import picomatch from 'picomatch';

/** @typedef {import('../types/index.js').Pattern} Pattern */
/** @typedef {import('../types/index.js').ChangedFile} ChangedFile */

/**
 * Returns a function that tells whether a path matches a list of patterns. A pattern is a glob,
 * where a leading `!` excludes, or a regular expression.
 *
 * @param {Pattern[]} patterns
 * @returns {(path: string) => boolean}
 */
export function matcher(patterns) {
  /** @param {Pattern} pattern */
  const test = (pattern) =>
    pattern instanceof RegExp
      ? (/** @type {string} */ path) => pattern.test(path)
      : picomatch(pattern, { dot: true });
  const include = patterns.filter((pattern) => !(typeof pattern === 'string' && pattern.startsWith('!'))).map(test);
  const exclude = patterns
    .filter((pattern) => typeof pattern === 'string' && pattern.startsWith('!'))
    .map((pattern) => test(/** @type {string} */ (pattern).slice(1)));

  return (path) => include.some((match) => match(path)) && !exclude.some((match) => match(path));
}

/**
 * Returns the commit named in `COMMIT_REF`. Its own files are then judged instead of the staged
 * ones, so that the message of an earlier commit can be checked. A name that isn't a commit throws
 * an error, so that a typo doesn't go unseen.
 *
 * @param {string} [cwd] The repository; the current directory by default.
 * @returns {string | null} The commit's full hash, or null when `COMMIT_REF` isn't set.
 */
export function commitRef(cwd) {
  const ref = (process.env.COMMIT_REF ?? '').trim();

  if (ref === '') {
    return null;
  }

  try {
    return execFileSync('git', ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    throw new Error(`COMMIT_REF names no commit: ${ref}`);
  }
}

/**
 * Tells whether the commit is the first of its repository: The repository has no commit yet, or the
 * commit named in `COMMIT_REF` has no parent. The first commit adds everything, so no type fits its
 * files.
 *
 * @param {string} [cwd] The repository; the current directory by default.
 * @returns {boolean}
 */
export function isFirstCommit(cwd) {
  /** @param {string[]} args */
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });

  try {
    git('rev-parse', '--git-dir');
  } catch {
    return false;
  }

  const ref = commitRef(cwd);

  if (ref !== null) {
    try {
      git('rev-parse', '--verify', '--quiet', `${ref}^`);

      return false;
    } catch {
      return true;
    }
  }

  try {
    git('rev-parse', '--verify', '--quiet', 'HEAD');

    return false;
  } catch {
    return true;
  }
}

/**
 * Returns the files the commit changes, with their diffs. They are the first of these that exist:
 * those of the commit named in `COMMIT_REF`, the staged files, the files named in `COMMIT_FILES`
 * (separated by spaces), and every change in the working tree.
 *
 * @param {string} [cwd] The repository; the current directory by default.
 * @returns {ChangedFile[]}
 */
export function changedFiles(cwd) {
  const ref = commitRef(cwd);

  /** @param {string[]} args */
  const git = (...args) =>
    execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  /** @param {string} output */
  const lines = (output) => output.split('\n').filter(Boolean);

  try {
    if (ref !== null) {
      // A merge is judged by what it brings to its first parent. A rename counts as a deleted and
      // an added file, so both paths are judged.
      /** @param {string[]} args */
      const show = (...args) => git('show', '--format=', '--no-renames', '--diff-merges=first-parent', ...args);

      return lines(show('--name-only', ref)).map((path) => ({ path, diff: show(ref, '--', path) }));
    }

    const staged = lines(git('diff', '--cached', '--name-only'));

    if (staged.length > 0) {
      return staged.map((path) => ({ path, diff: git('diff', '--cached', '--', path) }));
    }

    const untracked = new Set(lines(git('ls-files', '--others', '--exclude-standard')));
    const named = (process.env.COMMIT_FILES ?? '').split(/\s+/).filter(Boolean);
    const paths = named.length > 0 ? named : [...lines(git('diff', 'HEAD', '--name-only')), ...untracked];

    // Git shows no diff for an untracked file. It's new, so it never counts as a change to comments
    // only.
    return paths.map((path) => ({ path, diff: untracked.has(path) ? '+new file' : git('diff', 'HEAD', '--', path) }));
  } catch {
    // Outside a repository, or before its first commit, there is nothing to compare with.
    return [];
  }
}
