// The checks behind the rules, as plain functions. Each returns what is wrong with a message, or
// null when nothing is.
import * as defaults from './defaults.js';
import { matcher } from './files.js';

/** @typedef {import('../types/index.js').ChangedFile} ChangedFile */
/** @typedef {import('../types/index.js').FileKind} FileKind */
/** @typedef {import('../types/index.js').Pattern} Pattern */

/**
 * Builds a list from its defaults and the options of a rule: `replace` takes the place of the
 * defaults, `add` adds to the list, and `remove` takes items out of it.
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
 * Joins what an `ignore` option names into the source of one regular expression. A string matches
 * as whole words.
 *
 * @param {Pattern[]} ignore
 */
const left = (ignore) =>
  ignore.map((item) => (item instanceof RegExp ? `(?:${item.source})` : `(?<!\\w)${escape(item)}(?!\\w)`)).join('|');

/**
 * Tells whether a text contains something that an `ignore` option names.
 *
 * @param {string} text
 * @param {Pattern[]} [ignore]
 */
const ignored = (text, ignore = []) => ignore.length > 0 && new RegExp(left(ignore), 'i').test(text);

/** Finds an address on the web, or only its start: "https://". */
const LINK = String.raw`\b[a-z][\w+.-]*://[^\s<>\`]*`;

/**
 * Returns a message without the text that the prose rules don't check: code in backticks, and what
 * the option `ignore` names.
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

/** The types that `type-fits-files` judges, in the order it suggests them. */
const JUDGED = ['feat', 'fix', 'refactor', 'perf', 'docs', 'test', 'build', 'ci', 'chore'];

/**
 * Returns why the type doesn't fit the files the commit changes, together with the types that do,
 * or null when it fits.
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

  return `${problem} (${fitting.length > 0 ? `these fit: ${fitting.join(', ')}` : 'no type fits them all: Split the commit'})`;
}

/**
 * Returns why the type doesn't fit the files the commit changes, or null when it fits.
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
   * Tells whether every line that a file changes is a comment, or blank. An empty diff shows
   * nothing, so it doesn't count as comments. A renamed file has one, and so does a file that is
   * named in `COMMIT_FILES` but has no change in the working tree.
   *
   * @param {string} diff The file's diff.
   */
  const onlyComments = (diff) => {
    const changed = diff.split('\n').filter((line) => /^[+-]/.test(line) && !/^(\+\+\+|---) /.test(line));

    return changed.length > 0 && changed.every((line) => comment.test(line.slice(1).trim()));
  };

  const paths = files.map((file) => file.path);
  /** @param {(path: string) => boolean} allowed */
  const outside = (allowed) => paths.filter((path) => !allowed(path));
  /** @param {string[]} found */
  const named = (found) => found.slice(0, 3).join(', ') + (found.length > 3 ? ', ...' : '');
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
    // A new version of a package may need changes in the code, so other files may come along with
    // the build files, unless `codeInBuild` is off.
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
    // These types change what the app does, through its code or the server it runs on. Correcting a
    // wrong limit of the server is a `fix`: The type follows the effect, not the file.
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
 * Returns the imperative of a verb written another way ("added", "adding", "adds", or "Add"), or
 * null when the list doesn't have the verb.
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
 * Returns why the subject doesn't start with a verb in the imperative, or null when it does.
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
    : `start with "${verb}", not "${first}": The subject begins with a verb in the imperative, in lowercase`;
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
  // Words joined by a slash are one name when one of them isn't on the list (`shadcn/ui`), and its
  // own maker decides how to spell it. A pair of known names (`HTML/CSS`) is read as two names.
  const words =
    prose(text.replace(new RegExp(LINK, 'gi'), ' '), options.ignore)
      .replace(/[\w+-]+(?:\/[\w+-]+)+/g, (compound) =>
        compound.split('/').every((part) => known(part)) ? compound.replaceAll('/', ' ') : ' ',
      )
      .match(/\b[\w+]+\b/g) ?? [];

  for (const word of words) {
    const name = spelling.get(word.toLowerCase()) ?? aliases.get(word.toLowerCase());

    if (name !== undefined && word !== name) {
      return `write "${name}", not "${word}": Names keep their makers' spelling`;
    }
  }

  return null;
}

/**
 * Returns what a pattern found, without the space or parenthesis before it.
 *
 * @param {string} found
 */
const bare = (found) => found.trim().replace(/^\(/, '');

/** @param {string} found */
const ticked = (found) => `\`${bare(found)}\``;

/**
 * Returns which name of a package isn't in backticks, or null. A name that doesn't look like an
 * ordinary word (`laravel/framework`, `date-fns`) is found anywhere. A plain one (`vite`, `serde`)
 * may also be a word or a product, so it counts only where the subject changes its version: after
 * "bump", "downgrade", "install", or "uninstall".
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

  return found === undefined ? null : `put package names in backticks: Write ${ticked(found)}, not "${found}"`;
}

/**
 * Returns which piece of code isn't in backticks, or null.
 *
 * @param {string} subject The subject without the type, which isn't code.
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
  const more = /** @type {import('../types/index.js').MoreCodeKind[]} */ (Object.keys(defaults.MORE_CODE_KINDS))
    .filter((kind) => options[kind] ?? options.more ?? false)
    .map((kind) => defaults.MORE_CODE_KINDS[kind]);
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
        return `put code in backticks: Write ${ticked(found[0])}, not "${bare(found[0])}"`;
      }
    }

    // This finds a file named without its extension: "update readme".
    const file = plain.match(/(?<![\w./-])[A-Za-z_]+(?![\w/-]|\.\w)/g)?.find((word) => Object.hasOwn(names, word) && names[word]);

    if (file !== undefined) {
      return `call a file by its name, in backticks: Write \`${names[file]}\`, not "${file}"`;
    }

    // This finds one in backticks that still has no extension: "update `README`".
    const code = [...text.matchAll(/`([^`]*)`/g)]
      .map((match) => match[1] ?? '')
      .find((name) => Object.hasOwn(names, name) && names[name] && names[name] !== name && !ignored(name, options.ignore));

    if (code !== undefined) {
      return `call a file by its whole name: Write \`${names[code]}\`, not \`${code}\``;
    }

    // A quotation may be an error message. The code in it is written as on the screen, so it isn't
    // read.
    const strict = masked(text, options.ignore);

    for (const pattern of more) {
      const match = strict.match(pattern);

      if (match?.index !== undefined) {
        const found = text.slice(match.index, match.index + match[0].length);

        return `put code in backticks: Write \`${found}\`, not "${found}"`;
      }
    }
  }

  return null;
}

/**
 * Returns why the message says where the change came from instead of what it does, or null.
 *
 * @param {string} text Header and body.
 * @param {import('../types/index.js').NoChangeOriginOptions} [options]
 * @returns {string | null}
 */
export function originProblem(text, options = {}) {
  const plain = prose(text, options.ignore);
  // A commit hash has seven or more hexadecimal digits, with a letter and a figure among them.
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
 * Returns which article the subject has in it, or null.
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

  // The suggestion is the subject without its articles. Code in backticks and ignored text stay as
  // they are.
  const kept = ['`[^`]*`', ...(options.ignore?.length ? [left(options.ignore)] : [])].join('|');
  const words = new RegExp(`(?<kept>${kept})|\\b(?:${articles.map(escape).join('|')})\\b\\s*`, 'gi');
  const without = subject.replace(words, (...match) => match.at(-1).kept ?? '').trim();

  return `leave out articles (${articles.join(', ')}), here "${found[0]}": "${without}"`;
}

/**
 * Returns the American spelling of a British word, or null when none is known.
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
 * Returns which British spelling the message has in it, or null.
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
 * Finds a footer with a hyphen in its name, such as `Co-authored-by`, in case it's part of the
 * text.
 */
const CREDIT = String.raw`(?<=^|\n)\w+(?:-\w+)+: [^\n]*`;

/** Finds text in typographic quotation marks: `“so”`, `„so“`, `„so”`, or `«so»`. */
const QUOTATION = '„[^“”]*[“”]|“[^”]*”|«[^»]*»';

/**
 * Returns each place where one of the patterns finds something, as a start and an end.
 *
 * @param {string} text
 * @param {string[]} sources
 */
const places = (text, sources) =>
  sources.flatMap((source) =>
    [...text.matchAll(new RegExp(source, 'gi'))].map(
      (match) => /** @type {[number, number]} */ ([match.index, match.index + match[0].length]),
    ),
  );

/**
 * Returns where a message has text that is exact and has to stay as it is: code in backticks, text
 * in quotation marks, web addresses, footers such as `Co-authored-by`, and what the option `ignore`
 * names. Each place is a start and an end.
 *
 * @param {string} text
 * @param {Pattern[]} [ignore]
 * @param {boolean} [marks] `false` leaves out the typographic marks around a quotation, so that they
 *   can be read themselves.
 * @returns {[number, number][]}
 */
const exact = (text, ignore = [], marks = true) => [
  ...places(text, ['`[^`]*`', '"(?:[^"\\n]|\\n(?!\\n))*"', LINK, CREDIT, ...(ignore.length > 0 ? [left(ignore)] : [])]),
  ...places(text, [QUOTATION]).map(
    ([from, to]) => /** @type {[number, number]} */ (marks ? [from, to] : [from + 1, to - 1]),
  ),
];

/**
 * Replaces each character of the exact text with an "x", so that no rule reads it and everything
 * else keeps its place.
 *
 * @param {string} text
 * @param {Pattern[]} [ignore]
 */
const masked = (text, ignore = []) =>
  exact(text, ignore).reduce(
    (plain, [from, to]) => plain.slice(0, from) + plain.slice(from, to).replace(/\S/g, 'x') + plain.slice(to),
    text,
  );

/**
 * Returns what in the message isn't written in the house style, or null. `STYLE` in `defaults.js`
 * has everything it looks for, such as times, dates, abbreviations, and dashes.
 *
 * @param {string} text Header and body.
 * @param {import('../types/index.js').WritingStyleOptions} [options]
 * @returns {string | null}
 */
export function styleProblem(text, options = {}) {
  const kept = exact(text, options.ignore);
  const quoted = exact(text, options.ignore, false);
  const kinds = /** @type {import('../types/index.js').StyleKind[]} */ (Object.keys(defaults.STYLE));

  for (const kind of kinds.filter((kind) => options[kind] !== false)) {
    const { pattern, write } = defaults.STYLE[kind];

    for (const match of text.matchAll(pattern)) {
      const end = match.index + match[0].length;
      // The lines of a body are wrapped, so what is found may go on in the next line.
      const found = match[0].replace(/\s+/g, ' ');
      const right = write(found, options);

      // A dash may touch code or a quotation. Everything else has to stand outside of them.
      const inside = (kind === 'quotes' ? quoted : kept).some(([from, to]) =>
        kind === 'dashes'
          ? from <= match.index + match[0].indexOf('—') && match.index + match[0].indexOf('—') < to
          : from < end && match.index < to,
      );

      if (right !== found && !inside) {
        if (kind !== 'quotes') {
          return `write "${right}", not "${found}"`;
        }

        // A mark alone is hard to find in the message, so the word around it is shown too.
        const word = (text.slice(0, end).match(/\S+$/)?.[0] ?? '') + (text.slice(end).match(/^\S+/)?.[0] ?? '');

        return `write ${right} (${right === "'" ? 'U+0027' : 'U+0022'}), not ${found}: ${word}`;
      }
    }
  }

  return null;
}

/**
 * Returns the singular of a word: "file" for "files".
 *
 * @param {string} things
 */
const singular = (things) =>
  things
    .replace(/ies$/, 'y')
    .replace(/(sh|ch|ss|x)es$/, '$1')
    .replace(/(?<!s)s$/, '');

/**
 * Returns which number isn't written the way it should be, or null: Zero through nine are words,
 * and 10 and above are figures. The words alone don't always show what a number belongs to, so only
 * one that counts a known thing is read, and only behind an ordinary word. A small figure is right
 * in a sentence that also has a larger one, since things of the same kind are written alike: "3 of
 * 12 files".
 *
 * @param {string} text Header and body.
 * @param {import('../types/index.js').NumbersInWordsOptions} [options]
 * @returns {string | null}
 */
export function numberProblem(text, options = {}) {
  const things = list(defaults.COUNTED, options.things, options.add, options.remove);

  if (things.length === 0) {
    return null;
  }

  const many = things.map(escape).join('|');
  const one = things.map((thing) => escape(singular(thing))).join('|');
  const before = new Set([...defaults.COUNTERS, ...defaults.VERBS.filter((verb) => !defaults.NUMBERED.includes(verb))]);
  // An age keeps its figure: "5 years old".
  const end = String.raw`(?![\w-]|\.\w|\sold\b|\sof\sage\b)`;
  const figures = new RegExp(String.raw`(?:^|(?<=(?:^|\s)([\w']+)\s))(\d)\s((?:(?<=1\s)(?:${one})|(?:${many}))${end})`, 'gi');
  const words = new RegExp(String.raw`(?<![\w-]|\b(?:and|or)\s)(${defaults.NUMBERS.slice(10).join('|')})\s((?:${many})${end})`, 'g');
  // Each paragraph and each list item becomes one line, which is then split into sentences.
  // The "(#12)" of a squash merge doesn't count as a larger figure.
  const [header = '', ...body] = text.split('\n');
  const sentences = masked([written(header), ...body].join('\n'), options.ignore)
    .replace(/\n(?!\s*(?:\n|[-*]\s))/g, ' ')
    .split(/\n|[.;:!?]\s/)
    .map((sentence) => sentence.trim().replace(/^[-*]\s+/, ''));

  for (const sentence of sentences) {
    if (options.words !== false && !/\d{2}|\d[.,:]\d|\d[-–]\d/.test(sentence)) {
      const found = [...sentence.matchAll(figures)].find(
        ([, word]) => word === undefined || before.has(word) || before.has(word.charAt(0).toLowerCase() + word.slice(1)),
      );

      if (found) {
        const number = defaults.NUMBERS[Number(found[2])] ?? '';
        const right = found.index === 0 ? number.charAt(0).toUpperCase() + number.slice(1) : number;

        return `write zero through nine in words: "${right} ${found[3]}", not "${found[2]} ${found[3]}"`;
      }
    }

    const found = options.figures === false ? null : [...sentence.matchAll(words)][0];

    if (found) {
      return `write 10 and above in figures: "${defaults.NUMBERS.indexOf(found[1] ?? '')} ${found[2]}", not "${found[0]}"`;
    }
  }

  return null;
}

/** Finds a word in a list, or code or a quotation in its place. */
const ITEM = String.raw`(?:\`[^\`]*\`|"[^"]*"|(?!(?:and|or)\b)[^\s,\`"()]+)`;

/** Finds the last two items of a list that have no comma between them: ", tables and pictures". */
const LAST_ITEMS = new RegExp(String.raw`,\s+(${ITEM}(?:\s+${ITEM}){0,2})\s+(and|or)\s+(${ITEM})`, 'gi');

/**
 * Returns which list of three or more has no comma before its last "and" or "or", or null. The
 * words alone don't always show what is a list, so this is a guess.
 *
 * @param {string} text Header and body.
 * @param {import('../types/index.js').SerialCommaOptions} [options]
 * @returns {string | null}
 */
export function commaProblem(text, options = {}) {
  // Each paragraph and each list item becomes one line, which is then split into sentences.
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
      // In "tabs, salt and pepper, and cards", the pair is one item of a longer list.
      const pair = /^(?:[^,]*,)?\s+(?:and|or)\s/i.test(sentence.slice(match.index + found.length));

      if (
        !pair &&
        !defaults.CONTINUERS.includes(first) &&
        // In "refresh page, add colors and flags", a second change follows, not a second item.
        !defaults.SECOND_VERBS.includes(first) &&
        !(single && defaults.OPENERS.includes(opener)) &&
        !ignored(found, options.ignore)
      ) {
        const end = last.replace(/[.;:!?]+$/, '');

        return `put a comma before the last "${word}" of a list: Write "${item}, ${word} ${end}", not "${item} ${word} ${end}"`;
      }
    }
  }

  return null;
}

/**
 * Returns why the text of a `BREAKING CHANGE:` footer should start with a capital letter, or null.
 * A sentence starts with one and a phrase doesn't. The words alone don't show which of the two it
 * is, so this is a guess. Text that starts with code, a quotation, a figure, or a name with a
 * capital or a sign in it is right as it is.
 *
 * @param {string} raw The whole message.
 * @param {import('../types/index.js').BreakingChangeCapitalOptions} [options]
 * @returns {string | null}
 */
export function capitalProblem(raw, options = {}) {
  const names = list(defaults.LOWERCASE_NAMES, options.names, options.add, options.remove);
  const footers = raw.split('\n').slice(1).join('\n').matchAll(/^BREAKING[ -]CHANGE: +(.*)$/gm);

  for (const [, text = ''] of footers) {
    const word = text.match(/^([a-z]+(?:['’][a-z]+)?)[,.;:!?]?(?=\s|$)/)?.[1];

    if (word !== undefined && !names.includes(word.replace(/['’]s$/, '')) && !ignored(text, options.ignore)) {
      return `start a sentence after "BREAKING CHANGE:" with a capital letter: "${word.charAt(0).toUpperCase()}${word.slice(1)}", not "${word}"`;
    }
  }

  return null;
}

/**
 * Returns why the header is too long, or null. Everything in it counts except the number that
 * GitHub adds on a squash merge, such as "(#12)".
 *
 * @param {string} header
 * @param {import('../types/index.js').HeaderLengthOptions} [options]
 * @returns {string | null}
 */
export function lengthProblem(header, options = {}) {
  const max = options.max ?? 50;
  const { length } = options.number ? header : written(header);

  return length <= max || ignored(header, options.ignore)
    ? null
    : `shorten the header to at most ${max} characters: It has ${length}`;
}

/** Finds a line that has only a word and the numbers of issues: "Closes #12". */
const ISSUES =
  /^(?:(close[sd]?|fix(?:e[sd])?|resolve[sd]?)|refs?|references|see|related to)(:?)\s+((?:[\w.-]+\/[\w.-]+)?#\d+(?:(?:,\s*|\s+and\s+)(?:[\w.-]+\/[\w.-]+)?#\d+)*)\.?$/i;

/**
 * Returns which footer doesn't name an issue the way it should, or null. Only a line with nothing
 * but a word and the numbers is read, so a sentence may name an issue in any way.
 *
 * @param {string} raw The whole message.
 * @param {import('../types/index.js').IssueFooterOptions} [options]
 * @returns {string | null}
 */
export function issueProblem(raw, options = {}) {
  for (const line of raw.split('\n').slice(1).map((line) => line.trim())) {
    const found = line.match(ISSUES);
    const token = found?.[1] ? (options.closes ?? defaults.ISSUE_TOKENS.closes) : (options.refs ?? defaults.ISSUE_TOKENS.refs);
    const right = `${token}: ${found?.[3]}`;

    if (found && token !== false && line !== right && !ignored(line, options.ignore)) {
      return `name an issue in a footer as "${right}", not "${line}"`;
    }
  }

  return null;
}

/**
 * Returns why a breaking change isn't marked the way it should be, or null. A footer has to say
 * what breaks and how to move on. The option `mark` says whether "!" in the header is optional,
 * required, or refused. The parser also reports "!" as a breaking change, so this looks for the
 * footer in the text itself.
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

  return bang && mark === 'never' ? 'leave out "!": The `BREAKING CHANGE:` footer marks the change' : null;
}

/**
 * Tells whether the subject is that of a release commit: "release 1.4.0", or "release 1.4.0 (#12)"
 * after a squash merge.
 *
 * @param {string} subject
 */
export const isRelease = (subject) => /^release v?\d+\.\d+(\.\d+)?([-+][\w.+-]+)?$/i.test(written(subject));

/**
 * Returns why the first commit of a repository isn't named the way it should be, or null.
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
 * Returns why a version isn't written plainly, or null. Only the subject of a release or of a new
 * version of a package is read, so "move client to v2 of API" passes.
 *
 * @param {string} subject
 * @param {import('../types/index.js').PlainVersionOptions} [options]
 * @returns {string | null}
 */
export function plainProblem(subject, options = {}) {
  if (ignored(subject, options.ignore)) {
    return null;
  }

  const found = subject.match(/^(?:release|(?:bump|downgrade|update|upgrade)\s.*?\b(?:to|from))\s+`?((?:v|\^|~|[<>=]+)\s*(\d[\w.+-]*))/i);

  if (found) {
    return `write the version alone: "${found[2]}", not "${found[1]}"`;
  }

  const ticked = options.backticks
    ? null
    : subject.match(/^(?:release|(?:bump|downgrade|update|upgrade)\s.*?\s(?:to|from))\s+(`(\d+(?:\.\d[\w+-]*)+)`)/i);

  if (ticked) {
    return `write a version without backticks: "${ticked[2]}", not "${ticked[1]}"`;
  }

  const old = options.old
    ? null
    : subject.match(/^(?:bump|downgrade|update|upgrade)\s.*?(\sfrom\s+`?v?\d[\w.+-]*`?)(?=\s+to\s+`?v?\d)/i)?.[1];

  return old ? `leave out the old version: "${subject.replace(old, '')}"` : null;
}

/**
 * Returns why a release commit names another version than the project's own files, or null.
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
 * Returns why the subject seems to hold two changes, or null. It does when a second verb follows
 * "and". Two verbs side by side ("show and hide menu") are one change.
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
    : `"and ${second}" looks like a second change: If it can stand alone, make it a commit of its own`;
}

/**
 * Returns why the type and the first verb contradict each other, or null.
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
    : `the type says "${type}", and the verb says "${verb}": Use "${wanted}", or a verb that tells what the ${type} does`;
}

/**
 * Returns why a release commit has the wrong type, or null.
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
 * Returns why the subject of a new version doesn't start with the right verb, or null. Only `build`
 * commits are read, and only when the subject names a version or the packages as a whole. "Update
 * `tsconfig.json`" isn't about a new version.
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
 * Returns why a `revert` doesn't name the commit it takes back, or null.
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
 * Returns which line of the message credits an AI agent, or null. Only lines that give credit are
 * read, such as `Co-authored-by: ...` or "Generated with ...", so a message may be about an agent.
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
    // The name and the email are split, so that a pattern can look for the end of a name.
    const parts = credit?.split(/[<>[\]()]/).map((part) => part.trim()) ?? [];

    if (parts.some((part) => agents.some((agent) => part.match(agent)))) {
      return `leave out the credit to an AI agent: "${line.trim()}"`;
    }
  }

  return null;
}
