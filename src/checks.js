// The checks behind each rule, as plain functions: each says what is wrong, or null.
import * as defaults from './defaults.js';
import { matcher } from './files.js';

/** @typedef {import('../types/index.js').ChangedFile} ChangedFile */
/** @typedef {import('../types/index.js').FileKind} FileKind */
/** @typedef {import('../types/index.js').Pattern} Pattern */

/**
 * A list built from its defaults and a rule's options: replaced, then added to and taken from.
 *
 * @template T
 * @param {T[]} fallback
 * @param {T[] | undefined} replace
 * @param {T[] | undefined} [add]
 * @param {T[] | undefined} [remove]
 * @returns {T[]}
 */
const list = (fallback, replace, add = [], remove = []) =>
  [...(replace ?? fallback), ...add].filter((item) => !remove.includes(item));

/** @param {string} text */
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * What an `ignore` option leaves out, as one regular expression without flags of its own: a
 * string matches as whole words.
 *
 * @param {Pattern[]} ignore
 */
const left = (ignore) =>
  ignore.map((item) => (item instanceof RegExp ? `(?:${item.source})` : `(?<!\\w)${escape(item)}(?!\\w)`)).join('|');

/**
 * Whether a text has something in it that an `ignore` option names.
 *
 * @param {string} text
 * @param {Pattern[]} [ignore]
 */
const ignored = (text, ignore = []) => ignore.length > 0 && new RegExp(left(ignore), 'i').test(text);

/** Finds an address on the web, or only its start: "https://". */
const LINK = String.raw`\b[a-z][\w+.-]*://[^\s<>\`]*`;

/**
 * A message without what the prose rules do not check: text in backticks, which is code, and
 * what the option `ignore` names.
 *
 * @param {string} text
 * @param {Pattern[]} [ignore]
 */
export const prose = (text, ignore = []) => {
  const plain = text.replace(/`[^`]*`/g, '');

  return ignore.length > 0 ? plain.replace(new RegExp(left(ignore), 'gi'), '') : plain;
};

/** The number GitHub adds to the header on a squash merge. */
const MERGED = / \(#\d+\)$/;

/**
 * Returns a header or subject as it was written, without the "(#12)" of a squash merge.
 *
 * @param {string} text
 */
const written = (text) => text.replace(MERGED, '');

/** The types `type-fits-files` judges, in the order it suggests them. */
const JUDGED = ['feat', 'fix', 'refactor', 'perf', 'docs', 'test', 'build', 'ci', 'chore'];

/**
 * Why the type does not fit the files the commit changes, with the types that do, or null when it
 * fits.
 *
 * @param {string} type The commit's type.
 * @param {ChangedFile[]} all The changed files and their diffs.
 * @param {import('../types/index.js').TypeFitsFilesOptions} [options]
 * @returns {string | null}
 */
export function typeProblem(type, all, options = {}) {
  const skip = matcher(options.ignore ?? []);
  const files = all.filter((file) => !skip(file.path));
  const problem = misfit(type, files, options);

  if (problem === null) {
    return null;
  }

  const fitting = JUDGED.filter((other) => misfit(other, files, options) === null);

  return `${problem} (${fitting.length > 0 ? `these fit: ${fitting.join(', ')}` : 'no type fits them all: split the commit'})`;
}

/**
 * Why the type does not fit the files the commit changes, or null when it does.
 *
 * @param {string} type The commit's type.
 * @param {ChangedFile[]} files The changed files and their diffs.
 * @param {import('../types/index.js').TypeFitsFilesOptions} [options]
 * @returns {string | null}
 */
function misfit(type, files, options = {}) {
  if (files.length === 0) {
    return null;
  }

  /** @param {FileKind} kind */
  const kind = (kind) => {
    const patterns = options[kind];

    return patterns === false ? null : matcher([...(patterns ?? defaults.FILES[kind]), ...(options.add?.[kind] ?? [])]);
  };
  const app = kind('app');
  const tests = kind('tests');
  const docs = kind('docs');
  const build = kind('build');
  const ci = kind('ci');
  const server = kind('server');
  const comment = options.comment ?? defaults.COMMENT;

  /**
   * @param {string} diff The file's diff: it changes lines, and every one is a comment, or blank.
   *   An empty diff shows nothing, so it is not taken for comments: a file named in
   *   `COMMIT_FILES` that has no change in the working tree, or a renamed file.
   */
  const onlyComments = (diff) => {
    const changed = diff.split('\n').filter((line) => /^[+-]/.test(line) && !/^(\+\+\+|---) /.test(line));

    return changed.length > 0 && changed.every((line) => comment.test(line.slice(1).trim()));
  };

  const paths = files.map((file) => file.path);
  /** @param {(path: string) => boolean} allowed */
  const outside = (allowed) => paths.filter((path) => !allowed(path));
  /** @param {string[]} found */
  const named = (found) => found.slice(0, 3).join(', ') + (found.length > 3 ? ', …' : '');
  /** @param {string[]} found @param {string} why */
  const say = (found, why) => (found.length === 0 ? null : `${type} ${why}: ${named(found)}`);
  /** @param {((path: string) => boolean) | null} test */
  const any = (test) => (test === null ? () => false : test);

  switch (type) {
    case 'docs':
      return docs === null
        ? null
        : say(
            files.filter((file) => !docs(file.path) && !onlyComments(file.diff)).map((file) => file.path),
            'is for documentation only (Markdown, comments), but this commit changes',
          );
    case 'test':
      return tests === null ? null : say(outside(tests), 'is for tests only, but this commit changes');
    // A new version may need the code changed with it, so other files may come along with the
    // build files, unless `codeInBuild` is off.
    case 'build':
      return build === null || (options.codeInBuild !== false && paths.some(build))
        ? null
        : say(outside(build), 'is for dependencies and build tooling only, but this commit changes');
    case 'ci':
      return ci === null ? null : say(outside(ci), 'is for deploy files and automation only, but this commit changes');
    case 'chore':
      return say(
        paths.filter((path) => any(app)(path) || any(tests)(path)),
        "is for work outside the app's code and its tests, but this commit changes",
      );
    // What the app does: its code, or the server it runs on. A server limit that was wrong is a
    // fix: the type follows the effect, not the file.
    case 'feat':
    case 'fix':
    case 'perf':
      return app === null && server === null
        ? null
        : paths.some((path) => any(app)(path) || any(server)(path))
          ? null
          : `${type} is for a change in what the app does, but this commit changes neither its code nor its server`;
    case 'refactor':
      return app === null && tests === null
        ? null
        : paths.some((path) => any(app)(path) || any(tests)(path))
          ? null
          : "refactor is for the app's code or tests, but this commit changes neither";
    default:
      return null;
  }
}

/**
 * The imperative of a verb written another way ("added", "adding", "adds", "Add"), or null when
 * the list has none.
 *
 * @param {string} word
 * @param {Set<string>} verbs
 */
function imperative(word, verbs) {
  const lower = word.toLowerCase();
  const stem = lower.replace(/(ed|ing|es|s)$/, '');
  const candidates = [
    lower,
    defaults.PAST[lower] ?? '',
    lower.replace(/(d|s)$/, ''),
    stem,
    `${stem}e`,
    stem.replace(/(.)\1$/, '$1'),
    lower.replace(/(ied|ies)$/, 'y'),
  ];

  return candidates.find((candidate) => verbs.has(candidate)) ?? null;
}

/**
 * Why the subject does not start with a verb in the imperative, or null when it does.
 *
 * @param {string} subject
 * @param {import('../types/index.js').SubjectStartsWithVerbOptions} [options]
 * @returns {string | null}
 */
export function verbProblem(subject, options = {}) {
  const subjects = options.subjects ?? defaults.SUBJECTS;

  if (subjects.includes(subject) || subjects.includes(written(subject)) || ignored(subject, options.ignore)) {
    return null;
  }

  const verbs = new Set(list(defaults.VERBS, options.verbs, options.add, options.remove));
  const first = subject.split(/\s+/)[0] ?? '';

  if (verbs.has(first)) {
    return null;
  }

  const verb = imperative(first, verbs);

  return verb === null
    ? `start with a verb in the imperative ("add", "fix", "show"), not "${first}"; a verb missing from the list is added with the rule's "add" option`
    : `start with "${verb}", not "${first}": the subject begins with a verb in the imperative, in lowercase`;
}

/**
 * Returns which name of a product or tool isn't spelled the way its maker spells it, or null. An
 * address on the web isn't read: "https://github.com" is right as it is.
 *
 * @param {string} text Header and body.
 * @param {import('../types/index.js').NamesSpelledByMakersOptions} [options]
 * @returns {string | null}
 */
export function nameProblem(text, options = {}) {
  const names = list(defaults.NAMES, options.names, options.add, options.remove);
  const spelling = new Map(names.map((name) => [name.toLowerCase(), name]));
  const aliases = new Map(
    Object.entries(options.aliases ?? defaults.ALIASES).map(([alias, name]) => [alias.toLowerCase(), name]),
  );
  const known = (/** @type {string} */ part) => spelling.has(part.toLowerCase()) || aliases.has(part.toLowerCase());
  // A slash-joined name with a part not on the list (`shadcn/ui`, `laravel/fortify`) is one
  // name, spelled the way its own maker spells it; a pair of known names (`HTML/CSS`) is not.
  const words =
    prose(text.replace(new RegExp(LINK, 'gi'), ' '), options.ignore)
      .replace(/[\w+-]+(?:\/[\w+-]+)+/g, (compound) =>
        compound.split('/').every((part) => known(part)) ? compound.replaceAll('/', ' ') : ' ',
      )
      .match(/\b[\w+]+\b/g) ?? [];

  for (const word of words) {
    const name = spelling.get(word.toLowerCase()) ?? aliases.get(word.toLowerCase());

    if (name !== undefined && word !== name) {
      return `write "${name}", not "${word}": names keep their makers' spelling`;
    }
  }

  return null;
}

/**
 * What a pattern found, without the space or bracket before it.
 *
 * @param {string} found
 */
const bare = (found) => found.trim().replace(/^\(/, '');

/** @param {string} found */
const ticked = (found) => `\`${bare(found)}\``;

/**
 * Why the name of a package is not in backticks, or null. A name that no ordinary word looks like
 * (`laravel/framework`, `date-fns`) is found anywhere. A plain one (`vite`, `serde`) is also a
 * word or a product, so it counts only where the subject changes its version: after "bump",
 * "downgrade", "install" or "uninstall".
 *
 * @param {string} subject
 * @param {string} body
 * @param {string[]} packages The packages the project depends on.
 * @param {import('../types/index.js').PackagesInBackticksOptions} [options]
 * @returns {string | null}
 */
export function packageProblem(subject, body, packages, options = {}) {
  const names = list(packages, options.packages, options.add);
  const marked = new Set(names.filter((name) => /[/@._-]/.test(name)));
  const plain = new Set(names.filter((name) => !marked.has(name)));
  /** @param {string} text */
  const words = (text) =>
    prose(text, options.ignore)
      .split(/\s+/)
      .map((word) => word.replace(/^[("'\[]+|[)"'\],.;:!?]+$/g, ''));
  const changed = subject.match(/^(?:bump|downgrade|install|uninstall)\s+(.*?)(?:\s+(?:to|from)\s.*)?$/)?.[1] ?? '';
  const found =
    words(`${subject}\n${body}`).find((word) => marked.has(word)) ?? words(changed).find((word) => plain.has(word));

  return found === undefined ? null : `put package names in backticks: write ${ticked(found)}, not "${found}"`;
}

/**
 * Why a piece of code is not in backticks, or null.
 *
 * @param {string} subject The subject alone: the type before it is not code.
 * @param {string} body
 * @param {import('../types/index.js').CodeInBackticksOptions} [options]
 * @returns {string | null}
 */
export function codeProblem(subject, body, options = {}) {
  const extensions = options.files === false ? [] : (options.extensions ?? defaults.EXTENSIONS).map(escape);
  const dotfiles = options.files === false ? [] : (options.dotfiles ?? defaults.DOTFILES).map(escape);
  /** @type {Record<string, string | false>} */
  const names = options.names === false ? {} : { ...defaults.FILE_NAMES, ...options.names };
  const kinds = /** @type {import('../types/index.js').CodeKind[]} */ (Object.keys(defaults.CODE_KINDS))
    .filter((kind) => options[kind] !== false)
    .map((kind) => defaults.CODE_KINDS[kind]);
  const patterns = [
    ...(extensions.length > 0
      ? [new RegExp(`(^|[\\s(])(?:~?[\\w.@-]*/)*\\.?[\\w-]+(\\.[\\w-]+)*\\.(${extensions.join('|')})\\b`)]
      : []),
    ...(dotfiles.length > 0 ? [new RegExp(`(^|[\\s(])\\.(${dotfiles.join('|')})\\b`)] : []),
    ...(options.patterns ?? kinds),
    ...(options.add ?? []),
  ];

  for (const text of [subject, body]) {
    const plain = prose(text, options.ignore);

    for (const pattern of patterns) {
      const found = plain.match(pattern);

      if (found) {
        return `put code in backticks: write ${ticked(found[0])}, not "${bare(found[0])}"`;
      }
    }

    // A file named without its extension: "update readme".
    const file = plain.match(/(?<![\w./-])[A-Za-z_]+(?![\w/-]|\.\w)/g)?.find((word) => Object.hasOwn(names, word) && names[word]);

    if (file !== undefined) {
      return `call a file by its name, in backticks: write \`${names[file]}\`, not "${file}"`;
    }

    // The same in backticks, still without its extension: "update `README`".
    const code = [...text.matchAll(/`([^`]*)`/g)]
      .map((match) => match[1] ?? '')
      .find((name) => Object.hasOwn(names, name) && names[name] && names[name] !== name && !ignored(name, options.ignore));

    if (code !== undefined) {
      return `call a file by its whole name: write \`${names[code]}\`, not \`${code}\``;
    }
  }

  return null;
}

/**
 * Why the message names where the change came from instead of what it does, or null.
 *
 * @param {string} text Header and body.
 * @param {import('../types/index.js').NoChangeOriginOptions} [options]
 * @returns {string | null}
 */
export function originProblem(text, options = {}) {
  const plain = prose(text, options.ignore);
  // A commit hash: seven or more hex digits, with a letter and a number among them.
  const hash =
    options.hashes === false ? null : plain.match(/\b(?=[0-9a-f]*[a-f])(?=[0-9a-f]*[0-9])[0-9a-f]{7,40}\b/);
  const phrase = [
    ...list(defaults.ORIGINS, options.phrases, options.add),
    ...(options.upstream ? defaults.UPSTREAM : []),
  ]
    .map((pattern) => plain.match(pattern instanceof RegExp ? pattern : new RegExp(`\\b${escape(pattern)}\\b`, 'i')))
    .find(Boolean);
  const found = hash?.[0] ?? phrase?.[0];

  return found === undefined
    ? null
    : `say what changed, not where it came from: "${found}" (describe the change as this project's own)`;
}

/**
 * Why the subject has an article in it, or null.
 *
 * @param {string} subject
 * @param {import('../types/index.js').SubjectNoArticlesOptions} [options]
 * @returns {string | null}
 */
export function articleProblem(subject, options = {}) {
  const articles = options.articles ?? defaults.ARTICLES;

  if (articles.length === 0) {
    return null;
  }

  const found = prose(subject, options.ignore).match(new RegExp(`\\b(${articles.map(escape).join('|')})\\b`, 'i'));

  if (!found) {
    return null;
  }

  // The subject without them; code in backticks, and what is ignored, stays as it is.
  const kept = ['`[^`]*`', ...(options.ignore?.length ? [left(options.ignore)] : [])].join('|');
  const words = new RegExp(`(?<kept>${kept})|\\b(?:${articles.map(escape).join('|')})\\b\\s*`, 'gi');
  const without = subject.replace(words, (...match) => match.at(-1).kept ?? '').trim();

  return `leave out articles (${articles.join(', ')}), here "${found[0]}": "${without}"`;
}

/**
 * The American spelling of a British word, or null when none is known.
 *
 * @param {string} word
 */
function american(word) {
  const lower = word.toLowerCase();
  const spelled =
    defaults.AMERICAN[lower] ??
    lower
      .replace(/(col|behavi|fav|hon|flav|lab|neighb|arm|rum)our/, '$1or')
      .replace(/(analy|paraly|cataly)s(e|es|ed|ing)$/, '$1z$2')
      .replace(/is(e|es|ed|ing|ation|ations|er|ers)$/, 'iz$1')
      .replace(/ll(ed|ing|er|ers)$/, 'l$1');

  if (spelled === lower) {
    return null;
  }

  return /^[A-Z]/.test(word) ? spelled.charAt(0).toUpperCase() + spelled.slice(1) : spelled;
}

/**
 * Why the message has a British spelling in it, or null.
 *
 * @param {string} text Header and body.
 * @param {import('../types/index.js').AmericanEnglishOptions} [options]
 * @returns {string | null}
 */
export function britishProblem(text, options = {}) {
  const plain = prose(text, options.ignore);

  for (const pattern of list(defaults.BRITISH, options.patterns, options.add)) {
    const found = plain.match(new RegExp(pattern.source, 'i'));

    if (found) {
      const spelled = american(found[0]);

      return spelled === null
        ? `write American English: "${found[0]}" is British spelling (color, center, organize)`
        : `write American English: "${spelled}", not "${found[0]}"`;
    }
  }

  return null;
}

/**
 * Where a message has text that is written as it is on purpose: code in backticks, a text in
 * quotation marks, and what the option `ignore` names. Each is a start and an end.
 *
 * @param {string} text
 * @param {Pattern[]} [ignore]
 * @returns {[number, number][]}
 */
const exact = (text, ignore = []) =>
  ['`[^`]*`', '"(?:[^"\\n]|\\n(?!\\n))*"', '“[^”]*”', ...(ignore.length > 0 ? [left(ignore)] : [])].flatMap((source) =>
    [...text.matchAll(new RegExp(source, 'gi'))].map(
      (match) => /** @type {[number, number]} */ ([match.index, match.index + match[0].length]),
    ),
  );

/**
 * Why the message is not written in the house style, or null: how it writes times, dates,
 * percentages, abbreviations, contractions, and dashes.
 *
 * @param {string} text Header and body.
 * @param {import('../types/index.js').WritingStyleOptions} [options]
 * @returns {string | null}
 */
export function styleProblem(text, options = {}) {
  const kept = exact(text, options.ignore);
  const kinds = /** @type {import('../types/index.js').StyleKind[]} */ (Object.keys(defaults.STYLE));

  for (const kind of kinds.filter((kind) => options[kind] !== false)) {
    const { pattern, write } = defaults.STYLE[kind];

    for (const match of text.matchAll(pattern)) {
      const end = match.index + match[0].length;
      // A body is wrapped, so a line may end in the middle of what is found.
      const found = match[0].replace(/\s+/g, ' ');
      const right = write(found);

      // A dash may touch code or a quotation; everything else has to stand outside of them.
      const inside = kept.some(([from, to]) =>
        kind === 'dashes'
          ? from <= match.index + match[0].indexOf('—') && match.index + match[0].indexOf('—') < to
          : from < end && match.index < to,
      );

      if (right !== found && !inside) {
        return `write "${right}", not "${found}"`;
      }
    }
  }

  return null;
}

/** A word of a list, or a piece of code or a quotation in its place. */
const ITEM = String.raw`(?:\`[^\`]*\`|"[^"]*"|(?!(?:and|or)\b)[^\s,\`"()]+)`;

/** The last two items of a list without a comma between them: ", tables and pictures". */
const LAST_ITEMS = new RegExp(String.raw`,\s+(${ITEM}(?:\s+${ITEM}){0,2})\s+(and|or)\s+(${ITEM})`, 'gi');

/**
 * Why a list of three or more has no comma before its last "and" or "or", or null. The words
 * alone do not always show what is a list, so this is a guess.
 *
 * @param {string} text Header and body.
 * @param {import('../types/index.js').SerialCommaOptions} [options]
 * @returns {string | null}
 */
export function commaProblem(text, options = {}) {
  // One line for each paragraph and each point of a list, then one for each sentence.
  const sentences = text
    .replace(/\n(?!\s*(?:\n|[-*]\s))/g, ' ')
    .split(/\n|[.;:!?]\s|[()]/)
    .map((sentence) => sentence.trim());

  for (const sentence of sentences) {
    const opener = (sentence.match(/^[\w']+/)?.[0] ?? '').toLowerCase();

    for (const match of sentence.matchAll(LAST_ITEMS)) {
      const [found, item = '', word = '', last = ''] = match;
      const first = (item.split(/\s+/)[0] ?? '').toLowerCase();
      const single = !/,\s/.test(sentence.slice(0, match.index));
      // "Tabs, salt and pepper, and cards": the pair is one item of a longer list.
      const pair = /^(?:[^,]*,)?\s+(?:and|or)\s/i.test(sentence.slice(match.index + found.length));

      if (
        !pair &&
        !defaults.CONTINUERS.includes(first) &&
        // "Refresh page, add colors and flags": a second change, not a second item.
        !defaults.SECOND_VERBS.includes(first) &&
        !(single && defaults.OPENERS.includes(opener)) &&
        !ignored(found, options.ignore)
      ) {
        const end = last.replace(/[.;:!?]+$/, '');

        return `put a comma before the last "${word}" of a list: write "${item}, ${word} ${end}", not "${item} ${word} ${end}"`;
      }
    }
  }

  return null;
}

/**
 * Why a breaking change is not marked the way it should be, or null: a footer says what breaks
 * and how to move on, and "!" in the header is left open, asked for or refused. The parser makes
 * a note of "!" on its own, so the footer is looked for in the text.
 *
 * @param {string} header
 * @param {string} raw The whole message.
 * @param {import('../types/index.js').BreakingChangeFooterOptions} [options]
 * @returns {string | null}
 */
export function breakingProblem(header, raw, options = {}) {
  if (ignored(header, options.ignore)) {
    return null;
  }

  const mark = options.mark ?? 'optional';
  const bang = /^\w+(\([^)]*\))?!:/.test(header);
  const footer = /^BREAKING[ -]CHANGE: \S/m.test(raw.split('\n').slice(1).join('\n'));

  if (bang && !footer) {
    return 'add a `BREAKING CHANGE:` footer saying what breaks and how to move on';
  }

  if (footer && !bang && mark === 'required') {
    return 'add "!" after the type of a breaking change';
  }

  return bang && mark === 'never' ? 'leave out "!": the `BREAKING CHANGE:` footer marks the change' : null;
}

/**
 * Tells whether the subject is that of a release commit: "release 1.4.0", or "release 1.4.0 (#12)"
 * after a squash merge.
 *
 * @param {string} subject
 */
export const isRelease = (subject) => /^release v?\d+\.\d+(\.\d+)?([-+][\w.+-]+)?$/i.test(written(subject));

/**
 * Why the first commit of a repository is not named the way it should be, or null.
 *
 * @param {string} header
 * @param {import('../types/index.js').FirstCommitOptions} [options]
 * @returns {string | null}
 */
export function firstProblem(header, options = {}) {
  const headers = options.headers ?? defaults.FIRST_COMMIT;

  return headers.length === 0 ||
    headers.includes(header) ||
    headers.includes(written(header)) ||
    ignored(header, options.ignore)
    ? null
    : `name the first commit of a repository ${headers.map((name) => `"${name}"`).join(' or ')}, not "${header}"`;
}

/**
 * Why a version is not written plainly, or null. Only subjects about a version are read: a
 * release, or a new version of a package. "to v2" of an API is left alone.
 *
 * @param {string} subject
 * @param {import('../types/index.js').PlainVersionOptions} [options]
 * @returns {string | null}
 */
export function plainProblem(subject, options = {}) {
  const found = ignored(subject, options.ignore)
    ? null
    : subject.match(/^(?:release|(?:bump|downgrade|update|upgrade)\s.*?\b(?:to|from))\s+`?((?:v|\^|~|[<>=]+)\s*(\d[\w.+-]*))/i);

  return found ? `write the version alone: "${found[2]}", not "${found[1]}"` : null;
}

/**
 * Why a release commit names another version than the project's own files, or null.
 *
 * @param {string} subject
 * @param {string[]} versions The versions those files have.
 * @param {import('../types/index.js').ReleaseMatchesVersionOptions} [options]
 * @returns {string | null}
 */
export function matchProblem(subject, versions, options = {}) {
  const version = isRelease(subject) ? written(subject).replace(/^release v?/i, '') : null;

  return version === null || versions.length === 0 || versions.includes(version) || ignored(subject, options.ignore)
    ? null
    : `the message releases ${version}, but the version in the project is ${[...new Set(versions)].join(' and ')}`;
}

/**
 * Why the subject seems to hold two changes, or null: a second verb follows "and". Two verbs side
 * by side ("show and hide menu") are one change.
 *
 * @param {string} subject
 * @param {import('../types/index.js').OneChangeOptions} [options]
 * @returns {string | null}
 */
export function changeProblem(subject, options = {}) {
  const verbs = new Set(list(defaults.SECOND_VERBS, options.verbs, options.add, options.remove));
  const plain = prose(subject.replace(/`[^`]*`/g, 'code'), options.ignore);
  const second = [...plain.matchAll(/\S\s+\S+\s+(?:and|&)\s+(\w+)/gi)].find((match) => verbs.has(match[1] ?? ''))?.[1];

  return second === undefined
    ? null
    : `"and ${second}" looks like a second change: if it can stand alone, make it a commit of its own`;
}

/**
 * Why the type and the first verb say two different things, or null.
 *
 * @param {string} type
 * @param {string} subject
 * @param {import('../types/index.js').TypeFitsVerbOptions} [options]
 * @returns {string | null}
 */
export function pairProblem(type, subject, options = {}) {
  const verb = subject.split(/\s+/)[0] ?? '';
  const types = { ...(options.verbs ?? defaults.VERB_TYPES), ...options.add };
  const wanted = Object.hasOwn(types, verb) ? types[verb] : undefined;

  return wanted === undefined ||
    wanted === type ||
    (options.free ?? defaults.FREE_TYPES).includes(type) ||
    ignored(subject, options.ignore)
    ? null
    : `the type says "${type}" and the verb says "${verb}": use "${wanted}", or a verb that tells what the ${type} does`;
}

/**
 * Why a release commit has the wrong type, or null.
 *
 * @param {string} type
 * @param {string} subject
 * @param {import('../types/index.js').ReleaseTypeOptions} [options]
 * @returns {string | null}
 */
export function releaseProblem(type, subject, options = {}) {
  const wanted = options.type ?? 'chore';

  return isRelease(subject) && type !== wanted && !ignored(subject, options.ignore) ? `a release commit is "${wanted}: ${subject}", not "${type}"` : null;
}

/**
 * Why a new version of a dependency does not start with the right verb, or null. Only `build`
 * commits are read, and only where the subject names a version or the packages as a whole:
 * "update `tsconfig.json`" is no new version.
 *
 * @param {string} type
 * @param {string} subject
 * @param {import('../types/index.js').VersionVerbOptions} [options]
 * @returns {string | null}
 */
export function versionProblem(type, subject, options = {}) {
  const verb = options.verb ?? defaults.VERSION_VERBS.verb;
  const instead = options.instead ?? defaults.VERSION_VERBS.instead;
  const first = subject.split(/\s+/)[0] ?? '';
  const version = /\sto\s+`?[\^~]?v?\d/i.test(subject) || /\b(dependency|dependencies|deps|packages?)$/i.test(written(subject));

  return type === 'build' && version && first !== verb && instead.includes(first) && !ignored(subject, options.ignore)
    ? `start a new version with "${verb}", not "${first}": "${type}: ${subject.replace(first, verb)}"`
    : null;
}

/**
 * Why a `revert` does not name the commit it takes back, or null.
 *
 * @param {string} type
 * @param {string} raw The whole message.
 * @param {import('../types/index.js').RevertNamesCommitOptions} [options]
 * @returns {string | null}
 */
export function revertProblem(type, raw, options = {}) {
  const token = options.token ?? 'Refs';

  return type !== 'revert' || ignored(raw, options.ignore) || new RegExp(`^${escape(token)}: .*\\b[0-9a-f]{7,64}\\b`, 'm').test(raw)
    ? null
    : `name the commit it takes back in a footer: "${token}: <commit-hash>"`;
}

/**
 * Why the message credits an AI agent, or null. Only lines made to give credit are read, such
 * as `Co-authored-by: …` or "Generated with …", so a message may be about an agent.
 *
 * @param {string} raw The whole message.
 * @param {import('../types/index.js').NoAgentCreditOptions} [options]
 * @returns {string | null}
 */
export function creditProblem(raw, options = {}) {
  const agents = [...(options.agents ?? defaults.AGENTS), ...(options.add ?? [])].map((agent) =>
    agent instanceof RegExp ? agent : new RegExp(`(^|[^\\w])${escape(agent)}($|[^\\w])`, 'i'),
  );

  for (const line of raw.split('\n').slice(1)) {
    if (ignored(line, options.ignore)) {
      continue;
    }

    const credit = line.match(/^\s*(?:[\w-]+-by:|\W*generated (?:with|by)\b)\s*(.*)$/i)?.[1];
    // The name and the email apart, so that a pattern can ask for the end of a name.
    const parts = credit?.split(/[<>[\]()]/).map((part) => part.trim()) ?? [];

    if (parts.some((part) => agents.some((agent) => part.match(agent)))) {
      return `leave out the credit to an AI agent: "${line.trim()}"`;
    }
  }

  return null;
}
