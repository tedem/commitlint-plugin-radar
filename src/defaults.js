// The default lists of every rule, fit for a Laravel app with an Inertia or Blade front end.
// Each rule takes options that replace or extend them; the README shows how to adapt them.

/**
 * Where each kind of file lives, as globs (a leading `!` excludes) or regular expressions,
 * matched against paths relative to the repository root.
 *
 * @type {import('../types/index.js').FilePatterns}
 */
export const FILES = {
  // The app's own code: what someone using it gets.
  app: ['{app,bootstrap,config,database,lang,resources,routes}/**'],
  // Any test: the app's, the unit tests beside its scripts, and the test runners' config.
  tests: [
    'tests/**',
    '**/*.test.{js,jsx,ts,tsx,mjs,cjs}',
    'phpunit.xml{,.dist}',
    '{vitest,playwright,jest}.config.{js,ts,mjs,mts,cjs,cts}',
    'vitest.workspace.{js,ts,mjs,mts,json}',
  ],
  // Documentation: Markdown anywhere, and the pictures it shows.
  docs: ['**/*.md', '.github/assets/**'],
  // How the app is built, and its dependencies.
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
  // How the app reaches the server: the server's files, its deploy guide, and the deploy
  // commands with their tests.
  ci: [
    'deploy/**',
    'public/.htaccess',
    '.github/workflows/**',
    'app/Console/Commands/**/*Deploy*.php',
    'tests/**/*Deploy*Test.php',
  ],
  // The server the app runs on: its configs (the guide beside them is docs) and the redirects
  // of the web server. A wrong value here is a fix to what the app does.
  server: ['deploy/**', '!deploy/**/*.md', 'public/.htaccess'],
};

/**
 * A changed line that is only a comment, or blank: a `docs` change to code.
 */
export const COMMENT = /^(\/\/|\/\*|\*|\*\/|#|\{\/\*|<!--|$)/;

/**
 * Verbs a subject starts with, in the imperative.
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
  reformat refresh regenerate register reject relax release reload relocate remind remove rename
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
 * Whole subjects that pass without a verb: the usual names of a first commit.
 */
export const SUBJECTS = ['initial commit', 'init'];

/**
 * The headers the first commit of a repository may have.
 */
export const FIRST_COMMIT = ['chore: init'];

/**
 * Names written the way their makers write them. Names that are also common English words
 * (React, Pint, Pest, Resend, Rector) are left out: "react to" and "resend email" are not names.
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
 * File extensions that make a word a file name (`llms.txt`, `deploy.sh`).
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
 * Files named by their extension alone.
 */
export const DOTFILES = ['env', 'gitignore', 'htaccess', 'editorconfig'];

/**
 * Other code in prose, by kind: an Artisan or npm script command (`site:check`), a call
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
 * The patterns of every kind of code.
 */
export const CODE = Object.values(CODE_KINDS);

/**
 * The files of package managers that name the packages a project depends on: npm (and pnpm, Yarn
 * and Bun), Composer, pip, uv, Poetry, Cargo, Bundler, Go, Dart and Mix.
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
 * Files people name without their extension, and what they are called. The case counts: a
 * "changelog" is a word, and `CHANGELOG` a file.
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
 * Phrases that name an upstream project as the source of a change, looked for with the option
 * `upstream`. "Upstream" alone can be the topic ("add upstream remote"), so it counts only where
 * it names a source: taken from it, matched to it, or its fix or patch.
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
 * Verbs a new version of a dependency does not start with, and the one it does.
 */
export const VERSION_VERBS = { verb: 'bump', instead: ['update', 'upgrade'] };

/**
 * The type a first verb asks for, whatever the change: "fix" is a `fix`. Left out are verbs that
 * go with many types.
 *
 * @type {Record<string, string>}
 */
export const VERB_TYPES = { fix: 'fix', refactor: 'refactor', bump: 'build', document: 'docs' };

/**
 * The types whose commits may start with those verbs too: a mistake in a test is fixed in a
 * `test` commit.
 */
export const FREE_TYPES = ['test', 'docs', 'style', 'build', 'ci', 'chore', 'revert'];

/**
 * Verbs that start a second change when they follow "and". Left out are verbs that are also
 * common nouns ("search and filter").
 */
export const SECOND_VERBS = `add allow bump change clean convert correct create delete disable drop enable
  ensure fix hide implement improve introduce keep make move prevent refactor remove rename replace
  show simplify split update upgrade use`.split(/\s+/);

/**
 * AI agents as they sign a commit: the name and email of a `Co-authored-by` line, or what
 * follows "Generated with". "Claude" alone is also a person's name, so it counts only with the
 * name of a model or product, or with the address the agent uses.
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

/** The number, with its decimals or thousands, that a percentage or a range is made of. */
const NUMBER = String.raw`\d+(?:[.,:]\d+)*`;

/** A month, whole or shortened, with or without a period. "May" is short already. */
const MONTH = String.raw`(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\b\.?`;

/**
 * What `writing-style` looks for, by kind: a pattern, and how to write what it finds. A pattern may
 * also find text that is right already, which `write` then gives back as it is.
 *
 * @type {Record<import('../types/index.js').StyleKind, { pattern: RegExp, write: (found: string) => string }>}
 */
export const STYLE = {
  times: {
    pattern: /(?<![\w.:])\d{1,2}(?::\d{2})?\s?(?:[ap]\.\s?m\b\.?|[ap]m\b)/gi,
    write: (found) => found.replace(/\s?([ap])\.?\s?m\.?$/i, (_, half) => ` ${half.toUpperCase()}M`),
  },
  // A month without a day stays whole: "since September 2026".
  dates: {
    pattern: new RegExp(String.raw`\b${MONTH}\s\d{1,2}\b|\b\d{1,2}\s${MONTH}(?!\w)`, 'g'),
    write: (found) => found.replace(/([A-Z][a-z]{2})[a-z]*\.?/, '$1'),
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
  ok: {
    pattern: /(?<![\w./-])(?:okay|ok)(?![\w/-]|\.\w)/gi,
    write: () => 'OK',
  },
  // In capitals, as in "MUST NOT" or "DO NOT", the word is stressed on purpose. "Must not" stays
  // too, since "mustn't" is unusual, and "it is", since it cannot always be shortened ("as it is").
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

/**
 * Words that open a sentence with a phrase of its own, so the comma behind it is no list: "after
 * login, menu and header stay".
 */
export const OPENERS = `after although as at because before besides by during except for from if in inside instead
  like now on once otherwise outside since so then though to under unless until when whenever where while
  with within without`.split(/\s+/);

/**
 * Words that go on with the sentence behind a comma, so what follows is no item of a list: "menu,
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
 * Past forms that do not end in "ed", and their imperative.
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
