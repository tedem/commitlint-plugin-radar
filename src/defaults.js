// The default lists of the rules, made for a Laravel app with an Inertia or Blade front end. Each
// rule has options that replace or extend them. The README shows how.

/**
 * Where each kind of file lives, as globs (a leading `!` excludes) or regular expressions,
 * matched against paths relative to the repository root.
 *
 * @type {import('../types/index.js').FilePatterns}
 */
export const FILES = {
  // The app's own code, which is what someone using the app gets.
  app: ['{app,bootstrap,config,database,lang,resources,routes}/**'],
  // The tests of the app, the unit tests beside its scripts, and the config of the test runners.
  tests: [
    'tests/**',
    '**/*.test.{js,jsx,ts,tsx,mjs,cjs}',
    'phpunit.xml{,.dist}',
    '{vitest,playwright,jest}.config.{js,ts,mjs,mts,cjs,cts}',
    'vitest.workspace.{js,ts,mjs,mts,json}',
  ],
  // Markdown files anywhere, and the pictures they show.
  docs: ['**/*.md', '.github/assets/**'],
  // The files that say how the app is built and what it depends on.
  build: [
    'composer.{json,lock}',
    'package.json',
    '{package-lock.json,npm-shrinkwrap.json,pnpm-lock.yaml,yarn.lock,bun.lock,bun.lockb}',
    '{vite,webpack}.config.{js,ts,mjs,mts,cjs,cts}',
    'tsconfig.json',
    'tsconfig.*.json',
    '**/Dockerfile{,.*}',
    '**/*.Dockerfile',
  ],
  // What brings the app to the server: the files of the server, the deploy guide, and the deploy
  // commands with their tests.
  ci: [
    'deploy/**',
    'public/.htaccess',
    '.github/workflows/**',
    'app/Console/Commands/**/*Deploy*.php',
    'tests/**/*Deploy*Test.php',
  ],
  // The config of the server the app runs on, and the redirects of the web server. The guide beside
  // them is `docs`. Correcting a wrong value here is a `fix`, since it changes what the app does.
  server: ['deploy/**', '!deploy/**/*.md', 'public/.htaccess'],
};

/**
 * Finds a line that is only a comment, or blank. When a commit changes no other lines of code, it
 * may be `docs`.
 */
export const COMMENT = /^(\/\/|\/\*|\*|\*\/|#|\{\/\*|<!--|$)/;

/**
 * The verbs that a subject may start with, in the imperative.
 */
export const VERBS = `abort accelerate accept activate add adjust adopt align allow announce append apply archive ask
  assert assign attach audit authorize avoid batch bind block bring build bump bundle bypass cache
  calculate call cancel cap centralize change check clarify clean clear clone close coerce collect
  combine compare compress compute configure confirm connect consolidate construct convert copy
  correct count create customize cut date deactivate debounce declutter decode decouple decrease
  deduplicate defer define delete demote deploy deprecate derive describe destroy detach detect
  determine dim disable disallow discard disconnect dismiss display distinguish document downgrade
  download draft drain draw drop duplicate eliminate embed emit emphasize enable encode encrypt
  enforce enhance enlarge enqueue ensure escape evaluate exclude execute exit expand explain export
  expose extend extract fetch fill filter finalize find finish fix flag flatten focus follow forbid
  force format forward freeze generate give group guard handle harden hide highlight honor hydrate
  ignore implement import improve include increase indent infer inherit initialize inject inline
  insert inspect install instrument integrate introduce invalidate invert invoke isolate iterate
  join keep label launch lead leave let limit link list load localize lock log loosen lower maintain
  make manage mark mask match measure memoize mention merge migrate minify minimize mirror mock
  modernize modify move mute name nest normalize notify obtain offer omit open optimize order
  organize overhaul override overwrite parallelize parse pass pause permit persist pick pin place
  polish populate port postpone precompute prefer prefetch preload prepare preserve prevent print
  prioritize produce prompt propagate protect provide prune publish push quote raise randomize rate
  read rebuild reconnect record recover redact redesign redirect redraw reduce refactor refine
  reformat refresh regenerate register reindent reject relax release reload relocate remind remove rename
  render reorder repair replace replay reproduce require reset resize resolve respect respond
  restart restore restrict restructure resume retain retrieve retry return reuse revert review
  rework rewrite rotate round run sanitize save say scan schedule scope scroll seed select send
  separate serialize serve set share sharpen shorten show shrink shuffle sign silence simplify
  simulate skip slim sort specify speed spell split standardize start stop store strengthen strip
  stub submit subscribe substitute suggest support suppress surface swap switch sync synchronize
  throttle tidy tighten toggle tolerate track transform translate traverse treat trigger trim
  truncate try tune turn type unblock undo unify unlock unwrap update upgrade upload use validate
  verify wait warn watch welcome widen wire wrap write`
  .split(/\s+/)
  .filter(Boolean);

/**
 * Whole subjects that pass without a verb. They are the usual names of a first commit.
 */
export const SUBJECTS = ['initial commit', 'init'];

/**
 * The headers the first commit of a repository may have.
 */
export const FIRST_COMMIT = ['chore: init'];

/**
 * Names written the way their makers write them. Names that are also common English words
 * (React, Pint, Pest, Resend, and Rector) are left out, since "react to" and "resend email" have no
 * name in them.
 */
export const NAMES = [
  'PostgreSQL',
  'MySQL',
  'SQLite',
  'Composer',
  'Cloudflare',
  'GitHub',
  'Laravel',
  'Vite',
  'nginx',
  'npm',
  'Redis',
  'PHP',
  'PHPStan',
  'Wayfinder',
  'TypeScript',
  'JavaScript',
  'Tailwind',
  'OKLCH',
  'JSON',
  'URL',
  'SSR',
  'SEO',
  'SSL',
  'HTTP',
  'HTTPS',
  'CSV',
  'XML',
  'HTML',
  'CSS',
  'API',
  'UI',
  'SVG',
  'SQL',
];

/**
 * Other ways people write a name, and the name they mean.
 */
export const ALIASES = { postgres: 'PostgreSQL' };

/**
 * The extensions that make a word a file name, as in `llms.txt` and `deploy.sh`.
 */
export const EXTENSIONS = [
  'php',
  'ts',
  'tsx',
  'js',
  'jsx',
  'mjs',
  'cjs',
  'json',
  'md',
  'txt',
  'xml',
  'conf',
  'yml',
  'yaml',
  'css',
  'env',
  'sh',
  'lock',
  'service',
  'timer',
  'neon',
  'ini',
  'htaccess',
  'example',
];

/**
 * Files that are named by their extension alone, such as `.env`.
 */
export const DOTFILES = ['env', 'gitignore', 'htaccess', 'editorconfig'];

/**
 * Other kinds of code in a text: an Artisan or npm script command (`site:check`), a call
 * (`flush()`), a static member (`Post::query`), a variable (`$post`), a flag (`--force`), or a
 * folder or path (`src/`, `/admin`).
 */
export const CODE_KINDS = {
  commands: /\b[a-z]+:[a-z][\w-]*\b/,
  calls: /\b\w+\(\)/,
  members: /\b\w+::\$?\w+/,
  variables: /(^|\s)\$\w+/,
  flags: /(^|\s)--[a-z][\w-]*/,
  paths: /(^|[\s(])(?:(?:~|\.{1,2})?\/[\w.@/-]*[\w@/-]|(?:[\w.@-]+\/)+(?=$|[\s),.;:!?]))/,
};

/**
 * More kinds of code in a text, which are off until an option turns them on: a constant or
 * environment variable (`APP_ENV`), a name with underscores (`created_at`) or an inner capital
 * (`userId`), an HTML tag or ARIA attribute (`<button>`), an operator (`&&`), a package with a
 * scope (`@commitlint/cli`), a short flag (`-S`), a local address (`127.0.0.1`), or a command of a
 * well-known tool (`npm install`).
 */
export const MORE_CODE_KINDS = {
  constants: /(?<![\w./@-])[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+(?![\w/-]|\.\w)/,
  snakeCase: /(?<![\w./@$-])[a-z][a-z0-9]*(?:_[a-z0-9]+)+(?![\w/@-]|\.\w)/,
  // At least two letters stand before the capital and a small one behind it, which leaves out
  // iPhone, eBay, and macOS.
  camelCase: /(?<![\w./@$-])[a-z]{2,}[0-9]*(?:[A-Z][a-z0-9]+)*(?:[A-Z][a-z0-9]+|ID|URL)(?![\w/@-]|\.\w)/,
  html: /<\/?[a-z][a-z0-9-]*(?:\s[^<>]*)?\/?>|(?<![\w-])aria-[a-z]+\b(?!-)/,
  operators: /(?<=^|\s)(?:&&|\|\||\?\?|=>|[!=]==?)(?=$|\s)/,
  scopedPackages: /(?<=^|[\s(])@[\w.-]+\/[\w-]+(?:\.[\w-]+)*/,
  shortFlags: /(?<=^|\s)-[A-Za-z](?=$|[\s,.;:!?)])/,
  addresses: /(?<![\w.])(?:127\.\d{1,3}|192\.168)(?:\.\d{1,3}){2}(?!\w|\.\d)(?::\d+)?|(?<![\w.-])localhost:\d+/,
  tools:
    /(?<![\w/-])(?:(?:npm|pnpm|yarn) (?:install|ci|run|test|publish|audit)|npx [@\w][\w@/.-]*|php artisan(?: [a-z][\w:-]*)?|composer (?:install|update|require|dump-autoload)|git (?:add|checkout|clone|commit|diff|fetch|merge|pull|push|rebase|reset|stash|status|switch)|gh (?:api|issue|pr|release|repo))(?![\w-])/,
};

/**
 * The patterns of every kind of code.
 */
export const CODE = Object.values(CODE_KINDS);

/**
 * The files in which package managers name the packages a project depends on. They belong to npm
 * (also pnpm, Yarn, and Bun), Composer, pip, uv, Poetry, Cargo, Bundler, Go, Dart, and Mix.
 */
export const MANIFESTS = [
  'package.json',
  'composer.json',
  'requirements.txt',
  'requirements-dev.txt',
  'pyproject.toml',
  'Cargo.toml',
  'Gemfile',
  'go.mod',
  'pubspec.yaml',
  'mix.exs',
];

/**
 * Files that people name without their extension, and their whole names. The case counts:
 * "changelog" is a word, and `CHANGELOG` is a file.
 *
 * @type {Record<string, string>}
 */
export const FILE_NAMES = {
  README: 'README.md',
  Readme: 'README.md',
  readme: 'README.md',
  CHANGELOG: 'CHANGELOG.md',
  CONTRIBUTING: 'CONTRIBUTING.md',
  SECURITY: 'SECURITY.md',
  CODE_OF_CONDUCT: 'CODE_OF_CONDUCT.md',
  AGENTS: 'AGENTS.md',
  CLAUDE: 'CLAUDE.md',
  LICENSE: 'LICENSE',
  CODEOWNERS: 'CODEOWNERS',
  Dockerfile: 'Dockerfile',
  dockerfile: 'Dockerfile',
  Makefile: 'Makefile',
  makefile: 'Makefile',
  Gemfile: 'Gemfile',
  Procfile: 'Procfile',
  Jenkinsfile: 'Jenkinsfile',
  Caddyfile: 'Caddyfile',
};

/**
 * Phrases that say where a change came from instead of what it does.
 *
 * @type {import('../types/index.js').Pattern[]}
 */
export const ORIGINS = ['cherry-pick', 'cherry-picked'];

/**
 * Phrases that name an upstream project as the source of a change. The option `upstream` turns them
 * on. "Upstream" alone can be the topic ("add upstream remote"), so it counts only where it names
 * the source, as in "from upstream", "match upstream", or "upstream fix".
 *
 * @type {import('../types/index.js').Pattern[]}
 */
export const UPSTREAM = [
  'sync with',
  'synced with',
  /\b(from|with|merge[ds]?|pull(s|ed)?|take[sn]?|took|apply|applie[sd]|(back)?port(s|ed)?|follows?|followed|match(es|ed)?) upstream\b/i,
  /\bupstream('s|(\s+\w+)?\s+(fix|fixes|patch|patches))\b/i,
];

/**
 * The verb that the subject of a new version starts with, and those it doesn't start with.
 */
export const VERSION_VERBS = { verb: 'bump', instead: ['update', 'upgrade'] };

/**
 * The type that a first verb asks for, whatever the change is: "fix" belongs to a `fix`. Verbs that
 * go with many types are left out.
 *
 * @type {Record<string, string>}
 */
export const VERB_TYPES = { fix: 'fix', refactor: 'refactor', bump: 'build', document: 'docs' };

/**
 * The types whose commits may start with those verbs too. A mistake in a test, for example, is
 * fixed in a `test` commit.
 */
export const FREE_TYPES = ['test', 'docs', 'style', 'build', 'ci', 'chore', 'revert'];

/**
 * Verbs that start a second change when they follow "and". Verbs that are also common nouns, as in
 * "search and filter", are left out.
 */
export const SECOND_VERBS = `add allow bump change clean convert correct create delete disable drop enable
  ensure fix hide implement improve introduce keep make move prevent refactor remove rename replace
  show simplify split update upgrade use`.split(/\s+/);

/**
 * The names and addresses that AI agents sign a commit with, in a `Co-authored-by` line or after
 * "Generated with". "Claude" alone is also a person's name, so it counts only with the name of a
 * model or product, or with the address the agent uses.
 */
export const AGENTS = [
  /\bclaude[ -](code|opus|sonnet|haiku|fable|agent)\b/i,
  /\bnoreply@anthropic\.com\b/i,
  /\bchatgpt\b/i,
  /\bcodex\b/i,
  /\bnoreply@openai\.com\b/i,
  /\bcopilot\b/i,
  /\bcursor ?agent\b/i,
  /\bcursoragent@cursor\.com\b/i,
  /\bcursor$/i,
  /\bdevin[- ]ai\b/i,
  /\bgemini[- ](cli|code|pro|flash)\b/i,
  /\bgoogle[- ]labs[- ]jules\b/i,
  /\baider\b/i,
];

/**
 * Words that add length, not meaning.
 */
export const ARTICLES = ['a', 'an', 'the'];

/** Finds the number in a percentage or a range, with its decimals or thousands. */
const NUMBER = String.raw`\d+(?:[.,:]\d+)*`;

/**
 * Finds a month, whole or shortened, with or without a period. "May" is left out, since it's short
 * already.
 */
const MONTH = String.raw`(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\b\.?`;

/** The whole names of the months, by their first three letters. */
const MONTHS = Object.fromEntries(
  'January February March April May June July August September October November December'
    .split(' ')
    .map((month) => [month.slice(0, 3), month]),
);

/**
 * `HOUR` and `HALF` find the parts of a time such as "3:30 p.m." An hour above 12 has no AM or PM.
 */
const HOUR = String.raw`(?:1[0-2]|0?[1-9])(?::[0-5]\d)?`;
const HALF = String.raw`(?:[ap]\.\s?m\b\.?|[ap]m\b)`;

/** @param {string} time "3 PM" @returns {string} "3:00 PM" */
const minutes = (time) => time.replace(/^(\d+)(?=\s?[AP]M$)/, '$1:00');

/** @param {string} time "3p.m." @returns {string} "3 PM" */
const half = (time) => time.replace(/\s?([ap])\.?\s?m\.?$/i, (_, letter) => ` ${letter.toUpperCase()}M`);

/** @param {string} time "12:00 PM" @returns {string} "noon" */
const noon = (time) => time.replace(/^12(?::00)? (AM|PM)$/, (_, letter) => (letter === 'PM' ? 'noon' : 'midnight'));

/**
 * The ordinals in words, and the start of each of the tens: "twent" for "twentieth" and
 * "twenty-first".
 */
const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'];
const TEENS = `tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth
  nineteenth`.split(/\s+/);
const TENS = ['twent', 'thirt', 'fort', 'fift', 'sixt', 'sevent', 'eight', 'ninet'];

/** @param {number} number 21 @returns {string} "21st" */
const figure = (number) => {
  const last = number % 100 > 10 && number % 100 < 14 ? 0 : number % 10;

  return `${number}${['th', 'st', 'nd', 'rd'][last] ?? 'th'}`;
};

/** Finds the contractions that aren't common. */
const UNUSUAL = String.raw`\b(?:(?:should|could|would|might|must)['’]ve|(?:must|need|might|sha)n['’]t|(?:there|it|that)['’]d)\b`;

/**
 * What `writing-style` looks for. Each kind has a pattern that finds a text and a function `write`
 * that returns how to write it. A pattern may also find text that is right already, and `write`
 * then returns it as it is. `write` gets the options of the rule, so that no kind suggests what
 * another one refuses. The first kind that finds something is reported, so those that read more of
 * the text come first.
 *
 * @type {Record<import('../types/index.js').StyleKind, { pattern: RegExp, write: (found: string, options?: import('../types/index.js').WritingStyleOptions) => string }>}
 */
export const STYLE = {
  timeRanges: {
    pattern: new RegExp(String.raw`(?<![\w.:/$-])${HOUR}(?:\s?${HALF})?\s?[-–—]\s?${HOUR}\s?${HALF}`, 'gi'),
    write: (found, options = {}) => {
      const [start = '', end = ''] = found.split(/\s?[-–—]\s?/).map(half);
      const hour = (/** @type {string} */ time) => parseInt(time, 10) % 12;
      const last = end.slice(-2);
      // Both times of "10-11 AM" are in the morning. In "10-2 PM", the first one is, and the second
      // isn't.
      const first = hour(start) < hour(end) ? last : last === 'AM' ? 'PM' : 'AM';

      return [/M$/.test(start) ? start : `${start} ${first}`, end]
        .map((time) => (options.noon === false ? time : noon(time)))
        .map((time) => (options.minutes === false ? time : minutes(time)))
        .join(' to ');
    },
  },
  noon: {
    pattern: new RegExp(String.raw`(?<![\w.:])12(?::00)?(?:\s?${HALF}|\s(?:noon|midnight)\b)`, 'gi'),
    write: (found) => (/noon|midnight/i.test(found) ? found.replace(/^\S+\s/, '') : noon(half(found))),
  },
  times: {
    pattern: new RegExp(String.raw`(?<![\w.:])${HOUR}\s?${HALF}`, 'gi'),
    write: (found, options = {}) => (options.minutes === false ? half(found) : minutes(half(found))),
  },
  minutes: {
    pattern: /(?<![\w.:])(?:1[0-2]|0?[1-9])\s[AP]M\b/g,
    write: minutes,
  },
  // The day is a plain number behind the month. "May" is also a verb, so it counts only where the
  // rest of the text shows a date.
  days: {
    pattern: new RegExp(
      [
        String.raw`(?<![\w.:$,/-]|(?:${MONTH}|May)\s)(?:the\s)?(?:[12]\d|3[01]|[1-9])(?:(?:st|nd|rd|th)(?:\sof)?)?\s${MONTH}(?!\w)(?:,?\s\d{4}\b)?`,
        String.raw`(?<![\w.:$,/-])(?:the\s)?(?:[12]\d|3[01]|[1-9])(?:(?:st|nd|rd|th)\sof\sMay\b(?:,?\s\d{4}\b)?|\sMay,?\s\d{4}\b)`,
        String.raw`\b(?:${MONTH}|May)\s\d{1,2}(?:st|nd|rd|th)\b`,
      ].join('|'),
      'g',
    ),
    write: (found, options = {}) => {
      const month = found.match(/[A-Z][a-z]+/)?.[0] ?? '';
      const day = found.match(/\d{1,2}(?!\d)/)?.[0] ?? '';
      const year = found.match(/\d{4}$/)?.[0];

      return `${options.dates === false ? month : month.slice(0, 3)} ${day}${year ? `, ${year}` : ''}`;
    },
  },
  // A month without a day stays whole: "since September 2026".
  dates: {
    pattern: new RegExp(String.raw`\b${MONTH}\s\d{1,2}\b|\b\d{1,2}\s${MONTH}(?!\w)`, 'g'),
    write: (found) => found.replace(/([A-Z][a-z]{2})[a-z]*\.?/, '$1'),
  },
  months: {
    pattern: /(?<!\d\s|\d(?:st|nd|rd|th)\s(?:of\s)?)\b(?:Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\b\.?\s(?:19|20)\d{2}\b/g,
    write: (found) => `${MONTHS[found.slice(0, 3)]} ${found.slice(-4)}`,
  },
  // The year has a comma on both sides, but none behind it at the end of a sentence or a line of
  // its own.
  years: {
    pattern: new RegExp(
      String.raw`\b(?:${MONTH}|May)\s\d{1,2}(?:,\s\d{4}(?=[^\S\n](?!(?:and|or|to|through|until)\b)[A-Za-z\`]|\n(?!(?:and|or|to|through|until)\b)[a-z])|\s(?:19|20)\d{2}\b)`,
      'g',
    ),
    write: (found) => (found.includes(',') ? `${found},` : found.replace(/\s(?=\d{4}$)/, ', ')),
  },
  // "2026's" is the possessive of a year, and "2020's" may be one, so only earlier decades are
  // read.
  decades: {
    pattern: /(?<![\w.,$-])(?:1\d\d0|20[01]0)['’]s\b|\b(?:the|early|late)\s['’]?[2-9]0['’]s\b/gi,
    write: (found) => found.replace(/['’]s$/, 's').replace(/\s['’]?(?=\d)/, " '"),
  },
  // Some ordinals are right as they are: centuries, dates, names ("5th Avenue"), "1st" in a
  // sentence with "12th", fractions ("a tenth of"), and "eleventh hour".
  ordinals: {
    pattern: new RegExp(
      [
        String.raw`(?<![\w.,#$/-]|\b(?:${MONTH}|May)\s|\d(?:st|nd|rd|th)\b[^.!?]*)[1-9](?:st|nd|rd|th)\b(?!-?\s?(?:centur|percentile)|\s[A-Z]|\sof\s[A-Z]|[^.!?]*\d(?:st|nd|rd|th)\b)`,
        String.raw`(?<!\b(?:an?|one|per)\s|[\w-])(?:(?:${TEENS.join('|')})|(?:${TENS.join('|')})(?:ieth|y-(?:${ORDINALS.join('|')})))\b(?!\sof\b|\shour\b|-)`,
      ].join('|'),
      'g',
    ),
    write: (found) => {
      if (/^\d/.test(found)) {
        return ORDINALS[parseInt(found, 10) - 1] ?? found;
      }

      const [tens = '', ones = ''] = found.split('-');
      const teen = TEENS.indexOf(found);

      return figure(
        teen >= 0
          ? teen + 10
          : (TENS.indexOf(tens.replace(/(ieth|y)$/, '')) + 2) * 10 + ORDINALS.indexOf(ones) + 1,
      );
    },
  },
  millions: {
    pattern: /(?<![\w.,])\$?\d{1,3},000,000(?![\w,]|\.\d)/g,
    write: (found) => found.replace(',000,000', ' million'),
  },
  percentages: {
    pattern: new RegExp(String.raw`(?<![\w.])${NUMBER}(?:\sper\s?cent\b|\s%(?!\s?[\d(]))`, 'gi'),
    write: (found) => found.replace(/\s.*$/s, '%'),
  },
  abbreviations: {
    pattern: /(?<![\w.])(?:U\.\s?S\.\s?A|U\.\s?S|U\.\s?K|U\.\s?N|E\.\s?U)\b\.?/g,
    write: (found) => found.replace(/[.\s]/g, ''),
  },
  examples: {
    pattern: /(?<![\w.])e\.\s?g\b\.?/gi,
    write: (found) => (found.startsWith('E') ? 'For example' : 'for example'),
  },
  explanations: {
    pattern: /(?<![\w.])i\.\s?e\b\.?/gi,
    write: (found) => (found.startsWith('I') ? 'That is' : 'that is'),
  },
  ok: {
    pattern: /(?<![\w./-])(?:okay|ok)(?![\w/-]|\.\w)/gi,
    write: () => 'OK',
  },
  // In capitals, as in "MUST NOT" or "DO NOT", the word is stressed on purpose. "Must not" stays
  // too, since "mustn't" is unusual. So does "it is", since it can't always be shortened ("as it
  // is").
  contractions: {
    pattern: /\b(?:(?:do|does|did|is|are|was|were|has|have|had|could|would|should|will)\s+not|cannot)\b(?!-)/gi,
    write: (found) =>
      /NOT$/.test(found)
        ? found
        : found
            .replace(/^(w)ill\s+not$/i, "$1on't")
            .replace(/^(c)annot$/i, "$1an't")
            .replace(/\s+not$/i, "n't"),
  },
  unusualContractions: {
    pattern: new RegExp(UNUSUAL, 'gi'),
    write: (found) =>
      found
        .replace(/['’]ve$/i, ' have')
        .replace(/['’]d$/i, ' would')
        .replace(/^(sha)n['’]t$/i, '$1ll not')
        .replace(/n['’]t$/i, ' not'),
  },
  // Each mark is found on its own, since the words between two of them may be an exact quotation.
  // Unlike most kinds, this one holds in every language. A backtick marks code, so it isn't here.
  quotes: {
    pattern: /[’‘´“”„«»]/g,
    write: (found) => (/[’‘´]/.test(found) ? "'" : '"'),
  },
  // A commit message is plain text, so the asterisks and underscores of Markdown would stay
  // visible.
  emphasis: {
    pattern:
      /(?<![\w*\\/.])(\*{1,3})(?=[A-Za-z"])[^*`]{0,80}?[\w.!?"]\1(?![\w*/]|\.\w)|(?<![\w\\/.-])_(?=[A-Za-z"])[^_`/]{0,80}?[A-Za-z.!?"]_(?![\w/-]|\.\w)|(?<![\w\\/.-])__(?=[A-Za-z"])[^_`/]{0,80}?\s[^_`/]{0,80}?[A-Za-z.!?"]__(?![\w/-]|\.\w)/g,
    write: (found) => found.replace(/^[*_]+|[*_]+$/g, ''),
  },
  dashes: {
    pattern: /[^\s—]*(?:(?<=[\w)`"'.,!?])—|—(?=[\w(`"']))[^\s—]*/g,
    write: (found) => found.replace('—', ' — ').trim(),
  },
  ranges: {
    pattern: new RegExp(String.raw`${NUMBER}%?\s?–\s?\$?${NUMBER}`, 'g'),
    write: (found) => found.replace(/\s?–\s?/, '-'),
  },
  ellipses: {
    pattern: /…|\.\s\.\s\./g,
    write: () => '...',
  },
};

/** The numbers from zero through 19 in words, each at the place of its figure. */
export const NUMBERS = `zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen
  fifteen sixteen seventeen eighteen nineteen`.split(/\s+/);

/**
 * Things that a message counts, in the plural. `numbers-in-words` reads a number only before one of
 * them, since "Node 22", "step 3", and "5 MB" keep their figures.
 */
export const COUNTED = `answers attempts attributes blocks branches buttons cards cases categories changes
  characters checks classes clicks columns commands comments commits components days dependencies
  digits entries errors events examples features fields files folders forms functions groups headers hooks
  hours icons images issues items keys labels languages lines links lists menus messages methods
  minutes modules months options packages pages parameters parts people pictures places players posts
  presets problems projects questions records releases requests retries routes rows rules
  screenshots seconds sections sentences settings spaces switches tables tabs tags teams templates
  tests things times types users values variables versions views warnings ways weeks words years`.split(/\s+/);

/**
 * Words that may stand before a counted number, besides the verbs in `VERBS`. A number behind any
 * other word may belong to a name, as in "Python 3 files" and "level 5 errors".
 */
export const COUNTERS = `about after all and any are around as at because before besides between both but by each
  every exactly for from had has have holds if in into is just last least more most needs next only of
  on or our over past same shows takes than that the their these those to took under up was were when
  where with within without`.split(/\s+/);

/**
 * Verbs in `VERBS` that are also nouns, so that a number behind them may be a name: "group 2
 * pages".
 */
export const NUMBERED = ['build', 'group', 'label', 'list', 'order', 'rate', 'release', 'round', 'run', 'scope', 'test', 'type'];

/**
 * Names that their makers write in lowercase, also at the start of a sentence. A name with a
 * capital, a figure, or a sign in it, such as iPhone or `date-fns`, doesn't have to be listed.
 */
export const LOWERCASE_NAMES = `commitlint curl esbuild eslint git husky jq nginx npm npx nvm pip pnpm radar
  rollup systemd tmux uv vitest webpack`.split(/\s+/);

/**
 * The words with which a footer names an issue: one closes it, and one only points to it.
 */
export const ISSUE_TOKENS = { closes: 'Closes', refs: 'Refs' };

/**
 * Words that open a sentence with a phrase. The comma behind the phrase isn't that of a list:
 * "after login, menu and header stay".
 */
export const OPENERS = `after although as at because before besides by during except for from if in inside instead
  like now on once otherwise outside since so then though to under unless until when whenever where while
  with within without`.split(/\s+/);

/**
 * Words that go on with the sentence behind a comma. What follows isn't an item of a list: "menu,
 * which opens and closes".
 */
export const CONTINUERS = [
  ...OPENERS,
  ...`and between both but either he i it its neither nor not or she that their these they this those we which who
  whose yet you`.split(/\s+/),
];

/**
 * The common British spellings, as whole words.
 */
export const BRITISH = [
  /\b\w*(colour|behaviour|favour|honour|flavour|labour|neighbour|armour|rumour)\w*/,
  /\b(centre|centres|centred|theatre|metre|metres|litre|fibre|licence|licences|defence|offence|catalogue|catalogues|grey|greys|greyed|programme|programmes|whilst|amongst|learnt|spelt|tyre|tyres|cheque|aluminium|fulfil|enrol)\b/,
  /\b\w*(organi|recogni|reali|optimi|normali|initiali|customi|minimi|maximi|prioriti|summari|seriali|saniti|authori|synchroni|visuali|locali|finali|categori|standardi|memori|utili|personali|stabili|moderni|apologi|capitali|tokeni|emphasi|digiti|randomi|parametri|containeri|virtuali|internationali|centrali)s(e|es|ed|ing|ation|ations|er|ers)\b/,
  /\b(analy|paraly|cataly)s(e|es|ed|ing)\b/,
  /\b\w*(travel|cancel|label|model|level|signal|fuel|channel|tunnel|marshal)l(ed|ing|er|ers)\b/,
];

/**
 * The American spelling of the words above that no general rule covers.
 *
 * @type {Record<string, string>}
 */
export const AMERICAN = {
  centre: 'center',
  centres: 'centers',
  centred: 'centered',
  theatre: 'theater',
  metre: 'meter',
  metres: 'meters',
  litre: 'liter',
  fibre: 'fiber',
  licence: 'license',
  licences: 'licenses',
  defence: 'defense',
  offence: 'offense',
  catalogue: 'catalog',
  catalogues: 'catalogs',
  grey: 'gray',
  greys: 'grays',
  greyed: 'grayed',
  programme: 'program',
  programmes: 'programs',
  whilst: 'while',
  amongst: 'among',
  learnt: 'learned',
  spelt: 'spelled',
  tyre: 'tire',
  tyres: 'tires',
  cheque: 'check',
  aluminium: 'aluminum',
  fulfil: 'fulfill',
  enrol: 'enroll',
};

/**
 * Past forms that don't end in "ed", and their imperatives.
 *
 * @type {Record<string, string>}
 */
export const PAST = {
  built: 'build',
  drew: 'draw',
  gave: 'give',
  hid: 'hide',
  hidden: 'hide',
  kept: 'keep',
  led: 'lead',
  left: 'leave',
  made: 'make',
  ran: 'run',
  rebuilt: 'rebuild',
  rewrote: 'rewrite',
  rewritten: 'rewrite',
  said: 'say',
  sent: 'send',
  shown: 'show',
  sped: 'speed',
  withdrew: 'withdraw',
  wrote: 'write',
  written: 'write',
};
