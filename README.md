# @tedem/commitlint-plugin-radar

![radar catches what is off in a commit message: a green radar screen with one orange blip, and a label that turns "fixed" into "fix"](.github/assets/social-preview.png)

**radar reads your commit message before Git saves it, and tells you what is off.** It looks at the words, and it also looks at the files you changed: A message that says `docs` while the code changes doesn't get through.

```text
fix: fixed the colour of github button

✖   start with "fix", not "fixed": The subject begins with a verb in the imperative, in lowercase
✖   write "GitHub", not "github": Names keep their makers' spelling
✖   leave out articles (a, an, the), here "the": "fixed colour of github button"
✖   write American English: "color", not "colour"
```

It never changes your message. Each problem comes with a way to fix it, and the fix is yours.

- **Every rule is a switch.** Turn on what suits your project, and leave the rest off.
- **Every list is an option.** Your own verbs, names, words, and folders fit in.
- **Every rule can be skipped,** for one commit or for certain words, when it gets something wrong.
- **It's a plugin for [commitlint](https://commitlint.js.org/),** the tool that checks commit messages, so it works beside the rules you already have.

A commit message has up to three parts, and the rules below use these names:

```text
feat: add dark theme              ← header: the type "feat" and the subject "add dark theme"

Follows the setting of the system ← body: more about the change, if needed

Closes: #12                       ← footer: a word, a colon, and a value
```

## Install

```bash
npm install --save-dev @commitlint/cli @commitlint/config-conventional @tedem/commitlint-plugin-radar
```

It needs Node.js 22.12 or newer and commitlint 19 or newer, and it's ESM only.

## Use

**The general rules** suit most projects. They come on top of [`@commitlint/config-conventional`](https://www.npmjs.com/package/@commitlint/config-conventional), the usual rules of [Conventional Commits](https://www.conventionalcommits.org/):

```js
// commitlint.config.js
export default {
  extends: ['@tedem/commitlint-plugin-radar/config'],
};
```

**The strict preset** turns every rule on. It also checks the form of the message: It allows at most 50 characters in the header, not counting the `(#12)` that GitHub adds on a squash merge, and at most 72 in each line of the body. It asks for a blank line between the parts, warns about a scope (`feat(ui): ...`), and looks for [more kinds of code](#more-kinds-of-code).

```js
export default {
  extends: ['@tedem/commitlint-plugin-radar/config/strict'],
};
```

**Or pick the rules one by one:**

```js
export default {
  extends: ['@commitlint/config-conventional'],
  plugins: ['@tedem/radar'], // short for @tedem/commitlint-plugin-radar
  rules: {
    'type-fits-files': [2, 'always'],
    'subject-starts-with-verb': [2, 'always', { add: ['reword'] }],
  },
};
```

### Turn rules on and off

The number is the switch: `2` stops the commit, `1` only warns, and `0` turns the rule off. Options, where a rule has them, come third. This list has every rule; copy the lines you want to change:

```js
export default {
  extends: ['@tedem/commitlint-plugin-radar/config'],
  rules: {
    // On in both presets
    'type-fits-files': [2, 'always'],
    'subject-starts-with-verb': [2, 'always'],
    'names-spelled-by-makers': [2, 'always'],
    'code-in-backticks': [2, 'always', { flags: false }], // one part of a rule off
    'no-change-origin': [2, 'always'],
    'breaking-change-footer': [2, 'always'],
    'subject-no-articles': [0], // off
    'american-english': [1, 'always'], // only a warning

    // On in the strict preset only
    'packages-in-backticks': [2, 'always'],
    'writing-style': [2, 'always', { contractions: false }], // one part of a rule off
    'serial-comma': [1, 'always'],
    'numbers-in-words': [1, 'always'],
    'header-length': [2, 'always', { max: 50 }], // the length you want
    'issue-footer': [2, 'always'],
    'breaking-change-capital': [1, 'always'],
    'first-commit': [2, 'always', { headers: ['chore: init'] }], // the name you want
    'release-type': [2, 'always'],
    'release-matches-version': [2, 'always'],
    'version-verb': [2, 'always'],
    'plain-version': [2, 'always'],
    'type-fits-verb': [2, 'always'],
    'one-change': [1, 'always'],
    'revert-names-commit': [2, 'always'],
    'no-agent-credit': [2, 'always'],
  },
};
```

The rules read `always` only, and `never` is treated the same way.

### Skip a rule

A rule can be wrong: A word may look like a file name and be something else. There is a way around every rule, for one commit or for good.

**For one commit,** name the rule in `COMMIT_SKIP`. The name is at the end of each problem, in square brackets. Several are separated by commas, and `all` skips every rule of this plugin:

```bash
COMMIT_SKIP=code-in-backticks git commit
```

**For good,** use the option `ignore`, which every rule has. A string matches whole words, and a regular expression matches as written; neither cares about case:

```js
'code-in-backticks': [2, 'always', { ignore: ['Chart.js'] }],
```

| Rule | What `ignore` does |
| --- | --- |
| `type-fits-files` | Leaves files out, as globs or regular expressions: `{ ignore: ['CHANGELOG.md'] }` |
| `names-spelled-by-makers`, `code-in-backticks`, `packages-in-backticks`, `no-change-origin`, `subject-no-articles`, `american-english`, `writing-style`, `numbers-in-words`, `one-change` | Leaves the text out and still checks the rest of the message |
| `serial-comma` | Lets a list with the text in its last two items pass |
| `no-agent-credit`, `issue-footer`, `breaking-change-capital` | Lets a line with the text pass |
| `revert-names-commit` | Lets a message with the text pass |
| The other rules | Let a header with the text pass |

### Check each commit

To check each commit as it is written, run commitlint from a Git hook, for example with [husky](https://typicode.github.io/husky/):

```bash
npx husky init
echo 'npx --no -- commitlint --edit "$1"' > .husky/commit-msg
```

## Rules

![Five examples, each a message with its problem marked and the same message put right. Type fits files: "docs: add post drafts" becomes "feat: add post drafts", since app/Post.php is code. Verb comes first: "added" becomes "add". Names spelled right: "github" becomes "GitHub". Code in backticks: "readme" becomes "README.md" in backticks. American English: "colour" becomes "color".](.github/assets/rules.png)

These are five of the rules. The table has all of them:

| Rule | What it catches | General | Strict |
| --- | --- | --- | --- |
| [`type-fits-files`](#type-fits-files) | `docs` while the code changes | on | on |
| [`subject-starts-with-verb`](#subject-starts-with-verb) | `fix: fixed menu`, `feat: dark theme` | on | on |
| [`names-spelled-by-makers`](#names-spelled-by-makers) | `github`, `postgres` | on | on |
| [`code-in-backticks`](#code-in-backticks) | `robots.txt` or `--force` without backticks | on | on |
| [`no-change-origin`](#no-change-origin) | "cherry-pick", or the hash of another commit | on | on |
| [`breaking-change-footer`](#breaking-change-footer) | A breaking change that doesn't say what breaks | on | on |
| [`subject-no-articles`](#subject-no-articles) | _a_, _an_, and _the_ in the subject | on | on |
| [`american-english`](#american-english) | _colour_, _organise_, _cancelled_ | on | on |
| [`packages-in-backticks`](#packages-in-backticks) | The name of a package without backticks | off | on |
| [`writing-style`](#writing-style) | "3 p.m.", "25 percent", "e.g.", "does not", and more | off | on |
| [`serial-comma`](#serial-comma) | "code, tables and pictures" | off | warns |
| [`numbers-in-words`](#numbers-in-words) | "after 3 clicks", "twelve pages" | off | warns |
| [`header-length`](#header-length) | A header of more than 50 characters | off | on |
| [`issue-footer`](#issue-footer) | `Closes #12` in place of `Closes: #12` | off | on |
| [`breaking-change-capital`](#breaking-change-capital) | `BREAKING CHANGE: the page moves.` | off | warns |
| [`first-commit`](#first-commit) | A first commit that isn't `chore: init`, or the name you choose | off | on |
| [`release-type`](#release-type) | `build: release 1.4.0` in place of `chore: release 1.4.0` | off | on |
| [`release-matches-version`](#release-matches-version) | "release 1.4.0" while the project still says 1.3.0 | off | on |
| [`version-verb`](#version-verb) | _update_ or _upgrade_ in place of _bump_ | off | on |
| [`plain-version`](#plain-version) | `v7.1.0` or `^7.1.0` in place of `7.1.0` | off | on |
| [`type-fits-verb`](#type-fits-verb) | `feat: fix login` | off | on |
| [`one-change`](#one-change) | _and_ with a second change behind it | off | warns |
| [`revert-names-commit`](#revert-names-commit) | A `revert` that doesn't say which commit it takes back | off | on |
| [`no-agent-credit`](#no-agent-credit) | A line that credits an AI agent as an author | off | on |

Text in backticks is code, so the rules about words leave it alone: `` `colour` `` passes where _colour_ doesn't.

### `type-fits-files`

**Why:** The type tells readers, and tools that make changelogs, what kind of change to expect. When the type and the files don't match, one of them is wrong, often because a file was staged by accident.

| Changed file | Fails | Passes |
| --- | --- | --- |
| `app/Models/Post.php` | `docs: explain posts` | `feat: add post drafts` |
| `README.md` | `feat: add setup steps` | `docs: add setup steps` |

The rule sorts the changed files into kinds and checks each type against them. When a type doesn't fit, the message lists the types that do:

| Type                    | May change                                                                       |
| ----------------------- | -------------------------------------------------------------------------------- |
| `docs`                  | `docs` files, and lines of code that are only comments                           |
| `test`                  | `tests` files                                                                    |
| `build`                 | anything, as long as at least one file is `build`                                |
| `ci`                    | `ci` files                                                                       |
| `chore`                 | anything but `app` and `tests` files                                             |
| `feat`, `fix`, `perf`   | anything, as long as at least one file is `app` or `server`                      |
| `refactor`              | anything, as long as at least one file is `app` or `tests`                       |
| `style`, others         | not checked                                                                      |

`build` may change other files too, because a new version of a package can need the code changed with it. `codeInBuild: false` keeps it to `build` files.

`server` counts for `feat`, `fix`, and `perf` because a value that was wrong in the server's config (a php-fpm limit, an nginx header) is a fix to what the app does, even though no app code changes.

A kind is a list of globs (a leading `!` excludes) or regular expressions, matched against paths from the repository root. The defaults, for a Laravel app:

| Kind     | Default                                                                                                                 |
| -------- | ----------------------------------------------------------------------------------------------------------------------- |
| `app`    | `{app,bootstrap,config,database,lang,resources,routes}/**`                                                              |
| `tests`  | `tests/**`, `**/*.test.{js,jsx,ts,tsx,mjs,cjs}`, `phpunit.xml`, `phpunit.xml.dist`, `vitest.config.*`, `vitest.workspace.*`, `playwright.config.*`, `jest.config.*` |
| `docs`   | `**/*.md`, `.github/assets/**`                                                                                          |
| `build`  | `composer.{json,lock}`, `package.json`, the npm, pnpm, Yarn, and Bun lockfiles, `vite.config.*`, `webpack.config.*`, `tsconfig.json`, `tsconfig.*.json`, `Dockerfile` |
| `ci`     | `deploy/**`, `public/.htaccess`, `.github/workflows/**`, `app/Console/Commands/**/*Deploy*.php`, `tests/**/*Deploy*Test.php` |
| `server` | `deploy/**`, `!deploy/**/*.md`, `public/.htaccess`                                                                      |

Options:

- `app`, `tests`, `docs`, `build`, `ci`, `server`: replace the patterns of that kind. `false` stops checking the type that kind belongs to (`ci: false` lets any `ci` commit pass) and leaves the kind out of the others.
- `add`: patterns added to the defaults, by kind: `{ add: { build: ['rector.php'] } }`
- `codeInBuild`: `false` keeps `build` to `build` files alone. Default: `true`.
- `comment`: a regular expression for a changed line that is only a comment, or blank. The default knows `//`, `/*`, `*`, `#`, `{/*`, and `<!--`.

```js
'type-fits-files': [2, 'always', {
  add: { build: ['pint.json'] },
  ci: ['deploy/**', '.github/**'],
}],
```

#### Which files it reads

The rule reads the staged files (`git diff --cached`). Before anything is staged, it reads the files named in `COMMIT_FILES` (space-separated), or else every change in the working tree. So a message can be checked before staging:

```bash
echo "fix: keep crawlers off mix pages" | COMMIT_FILES="app/Http/Controllers/RobotsController.php" npx commitlint
```

To check the message of a commit already made, name the commit in `COMMIT_REF`. The rule then reads that commit's own files and diffs, before anything staged or named in `COMMIT_FILES`; a name that isn't a commit stops commitlint with an error:

```bash
git log -1 --format=%B 2564057 | COMMIT_REF=2564057 npx commitlint
```

So a whole history can be checked, one commit at a time:

```bash
for commit in $(git rev-list --reverse HEAD); do
  git log -1 --format=%B "$commit" | COMMIT_REF="$commit" npx commitlint || echo "in $commit"
done
```

A merge is judged by what it brings to its first parent, and a rename as a deleted and an added file.

The first commit of a repository passes whatever its type: It adds everything, so no type fits its files (`chore: init` and `feat: initial commit` both pass). With `COMMIT_REF`, so does a commit without a parent. A release commit (`release 1.4.0`, or `release 1.4.0 (#12)` after a squash merge) isn't judged either, since the version may be written in the code. Outside a repository, or with no changes at all, the rule passes too: There is nothing to judge. Without `COMMIT_REF`, it also passes when commitlint lints old commits (`--from`), since it judges the files staged now, not those of the commit; turn it off there if your CI lints a range, or check each commit with `COMMIT_REF` as above.

### `subject-starts-with-verb`

**Why:** A history in which every line starts with what the commit does is quick to scan. Git writes its own messages the same way ("Merge branch", "Revert").

| Fails | Passes |
| --- | --- |
| `feat: added dark theme` | `feat: add dark theme` |
| `fix: menu on small screens` | `fix: close menu on small screens` |

The first word has to be one of about 390 verbs in the imperative. The subject of the first commit isn't checked, since it often has a name of its own ([`first-commit`](#first-commit)).

Options:

- `add`: verbs added to the list: `{ add: ['reword'] }`
- `remove`: verbs taken out of it
- `verbs`: replaces the list
- `subjects`: whole subjects that pass without a verb. Default: `['initial commit', 'init']`.

### `names-spelled-by-makers`

**Why:** A name written one way everywhere is easier to search for, and it's the way its maker chose.

| Fails | Passes |
| --- | --- |
| `feat: add github login` | `feat: add GitHub login` |
| `fix: keep order in postgres` | `fix: keep order in PostgreSQL` |

The list has the names of a Laravel stack and common acronyms (JSON, URL, HTTP, SQL). Names that are also everyday words, such as React or Resend, are left out, so "react to clicks" passes. A name with a slash that isn't all on the list, such as `shadcn/ui`, is left to its own maker. Web addresses, such as `https://github.com`, aren't read, and neither is the scope: `fix(ui): close menu` passes.

Options:

- `add`: names added to the list, spelled the right way: `{ add: ['VALORANT', 'Bluesky'] }`
- `remove`: names taken out of it
- `names`: replaces the list
- `aliases`: other ways people write a name, and the name they mean. Default: `{ postgres: 'PostgreSQL' }`.

### `code-in-backticks`

**Why:** Backticks show where code starts and ends, so nobody reads a file name or a flag as an ordinary word. GitHub also shows it as code.

| Fails | Passes |
| --- | --- |
| `feat: serve robots.txt` | ``feat: serve `robots.txt` `` |
| `fix: keep --force in script` | ``fix: keep `--force` in script`` |
| `docs: add setup steps to readme` | ``docs: add setup steps to `README.md` `` |

It finds these kinds of code, and each has its own switch: `{ flags: false }` stops looking for flags.

| Switch | Finds | Example |
| --- | --- | --- |
| `files` | File names, with their folder if there is one | `robots.txt`, `.env`, `src/app.js` |
| `names` | Files named without their extension | `README`, `CHANGELOG`, `Dockerfile` |
| `paths` | Folders and paths | `src/`, `/admin` |
| `commands` | Commands with a colon | `site:check` |
| `calls` | Calls | `flush()` |
| `members` | Static members | `Post::query` |
| `variables` | Variables | `$post` |
| `flags` | Flags | `--force` |

A well-known file is written with its whole name, so `update readme` becomes ``update `README.md` ``. Backticks alone aren't enough: `` `README` `` without its extension doesn't pass either. `LICENSE` often has no extension, so it passes as it is. These are known:

| Written as | Meant |
| --- | --- |
| README, Readme, readme | `README.md` |
| CHANGELOG | `CHANGELOG.md` |
| CONTRIBUTING | `CONTRIBUTING.md` |
| SECURITY | `SECURITY.md` |
| CODE_OF_CONDUCT | `CODE_OF_CONDUCT.md` |
| AGENTS | `AGENTS.md` |
| CLAUDE | `CLAUDE.md` |
| LICENSE | `LICENSE` |
| CODEOWNERS | `CODEOWNERS` |
| Dockerfile, dockerfile | `Dockerfile` |
| Makefile, makefile | `Makefile` |
| Gemfile, Procfile, Jenkinsfile, Caddyfile | The same name |

Names that are also everyday words, such as _changelog_, _license_, and _security_, count only in capitals.

#### More kinds of code

These are off until you ask for them, and on in the strict preset. `{ more: true }` turns all of them on, and each has its own switch: `{ constants: true }` looks for one kind, and `{ more: true, camelCase: false }` for all but one.

| Switch | Finds | Example |
| --- | --- | --- |
| `constants` | Constants and environment variables | `APP_ENV` |
| `snakeCase` | Names with underscores | `created_at` |
| `camelCase` | Names with an inner capital | `userId` |
| `html` | HTML tags and ARIA attributes | `<button>`, `aria-label` |
| `operators` | Operators | `&&`, `??`, `=>` |
| `scopedPackages` | Packages with a scope | `@commitlint/cli` |
| `shortFlags` | Flags of one letter | `-S` |
| `addresses` | Local addresses | `127.0.0.1`, `localhost:8080` |
| `tools` | Commands of npm, pnpm, Yarn, Composer, Artisan, Git, and `gh` | `npm install` |

Text in quotation marks, such as an error message, and web addresses are left alone here. So are iPhone, eBay, and macOS.

A config that gives `code-in-backticks` options of its own replaces those of the strict preset, so keep `more: true` in them.

More options:

- `names`: adds to those names or changes them, and `false` takes one out: `{ names: { NEWS: 'NEWS.md', LICENSE: 'LICENSE.md', Makefile: false } }`
- `add`: regular expressions for more code: `{ add: [/\b[A-Z]+_[A-Z_]+\b/] }` finds environment variables
- `extensions`: replaces the extensions that make a word a file name
- `dotfiles`: replaces the files named by their extension alone. Default: `env`, `gitignore`, `htaccess`, `editorconfig`.
- `patterns`: replaces the regular expressions of every kind in the first table but `files` and `names`

### `packages-in-backticks`

**Why:** The name of a package is code: It's what you type to install it. In backticks, `date-fns` can't be taken for a word.

| Fails | Passes |
| --- | --- |
| `build: bump vite to 7.1.0` | ``build: bump `vite` to 7.1.0`` |
| `fix: drop date-fns from bundle` | ``fix: drop `date-fns` from bundle`` |

There is no list to keep: The rule reads the packages your project really uses, before and after the change, from the files of its package manager.

| Language | Files |
| --- | --- |
| JavaScript (npm, pnpm, Yarn, Bun) | `package.json` |
| PHP (Composer) | `composer.json` |
| Python (pip, uv, Poetry) | `requirements.txt`, `requirements-dev.txt`, `pyproject.toml` |
| Rust (Cargo) | `Cargo.toml` |
| Ruby (Bundler) | `Gemfile` |
| Go | `go.mod` |
| Dart and Flutter | `pubspec.yaml` |
| Elixir (Mix) | `mix.exs` |

A name that looks like no ordinary word (`laravel/framework`, `date-fns`) is found anywhere. A plain one (`vite`, `react`) may also be a word, so it counts only after _bump_, _downgrade_, _install_, and _uninstall_. The product, written "Vite", passes.

Options:

- `manifests`: replaces the files to read, as paths from the root of the repository: `{ manifests: ['package.json', 'apps/web/package.json'] }`
- `ignore`: packages that pass without backticks: `{ ignore: ['date-fns'] }`
- `add`: packages added to those it reads
- `packages`: a list of your own, in place of the files

### `no-change-origin`

**Why:** A message should make sense to someone who sees only this project. Where the change came from doesn't tell them what it does, and a hash stops working when history is rewritten.

| Fails | Passes |
| --- | --- |
| `fix: cherry-pick login fix` | `fix: keep page address after login` |
| `fix: restore menu from 3c9959a` | `fix: restore menu` |

The footer isn't read, so `Refs: 76a0823` passes.

Options:

- `hashes`: `false` lets commit hashes pass.
- `upstream`: `true` also refuses "sync with", and _upstream_ where it names the source ("from upstream", "upstream fix"). Default: `false`.
- `add`: more phrases to refuse, as words or regular expressions
- `phrases`: replaces the phrases. Default: `['cherry-pick', 'cherry-picked']`.

### `breaking-change-footer`

**Why:** A breaking change gives work to the people who use the project. A `!` warns them; the footer tells them what to do.

```text
feat: move admin to `/admin`

BREAKING CHANGE: Bookmarks to `/dashboard` stop working;
use `/admin` instead.
```

The same message with `feat!:` passes too. `feat!:` without the footer fails.

Options:

- `mark`: what to do about the `!`. `'optional'` leaves it to you, `'required'` asks for it beside the footer, and `'never'` refuses it. Default: `'optional'`.

### `subject-no-articles`

**Why:** The subject is short, and articles take space without adding meaning. The body is written in normal sentences.

| Fails | Passes |
| --- | --- |
| `fix: show the toasts in the admin` | `fix: show toasts in admin` |

Options:

- `articles`: the words to leave out, for example of another language: `{ articles: ['der', 'die', 'das'] }`. Default: `['a', 'an', 'the']`.

### `american-english`

**Why:** Code is mostly written in American English (`color`, `center`). With one spelling everywhere, a search finds everything.

| Fails | Passes |
| --- | --- |
| `fix: use ring colour` | `fix: use ring color` |
| `refactor: organise routes` | `refactor: organize routes` |

Options:

- `ignore`: text to leave alone, such as a product named with a British spelling: `{ ignore: ['Colour Lovers'] }`
- `add`: more spellings to refuse, as regular expressions
- `patterns`: replaces the British spellings

A project that writes British English turns this rule off. There is no British counterpart yet.

### `writing-style`

**Why:** When times, dates, and abbreviations are written one way everywhere, the history reads as if one person wrote it.

| Switch | Fails | Passes |
| --- | --- | --- |
| `times` | 3:30 p.m., 3:30pm | 3:30 PM |
| `minutes` | 3 PM | 3:00 PM |
| `timeRanges` | 10:00 AM-2:00 PM | 10:00 AM to 2:00 PM |
| `noon` | 12:00 PM, 12:00 AM | noon, midnight |
| `dates` | December 23, Dec. 23, Sept 5 | Dec 23, Sep 5 |
| `days` | 23 Dec, Dec 23rd | Dec 23 |
| `months` | Sept 2026 | September 2026 |
| `years` | On Dec 23, 2026 it opened | On Dec 23, 2026, it opened |
| `decades` | 1990's | 1990s |
| `ordinals` | 3rd, twelfth | third, 12th |
| `millions` | 3,000,000 | 3 million |
| `percentages` | 25 percent | 25% |
| `abbreviations` | U.S. | US |
| `examples` | e.g. | for example |
| `explanations` | i.e. | that is |
| `ok` | okay | OK |
| `contractions` | does not, cannot | doesn't, can't |
| `unusualContractions` | should've, there'd | should have, there would |
| `quotes` | don’t, “Send” | don't, "Send" |
| `emphasis` | \*never\*, \*\*never\*\* | never |
| `dashes` | one—two | one — two |
| `ranges` | 10–20 | 10-20 |
| `ellipses` | … | ... |

The rule reads the header and the body. Text in quotation marks is exact, like code in backticks, so `fix: align "Okay" button` passes. Web addresses and footers such as `Co-authored-by` are left alone too. A word in capitals, as in "DO NOT", is stressed on purpose and passes too. A month without a day stays whole: "since September 2026". _It is_ is left alone, since it can't always be shortened: "leave it as it is". So are ordinals that belong to a date, a century, or a name, such as "5th Avenue".

`quotes` wants the straight marks of the keyboard, `'` (U+0027) and `"` (U+0022), in every language. It refuses `’`, `‘`, `´`, `“`, `”`, `„`, `«`, and `»`. The words between two such marks are exact and stay as they are, and so does all code in backticks. The backtick itself passes, since it marks code. `{ quotes: false }` lets typographic marks pass.

A commit message is plain text, so it shows the marks of italics and bold as they are. The name of a button goes in quotation marks there: `fix: align "Send" button`.

This is the [writing style](https://github.com/tedem/.github/blob/main/CONTRIBUTING.md) the strict preset was written for. Each part has its own switch: `{ contractions: false }` lets "does not" pass, and `{ minutes: false }` lets "3 PM" pass.

### `serial-comma`

**Why:** The comma before the last _and_ shows where one item ends and the next begins.

| Fails | Passes |
| --- | --- |
| `fix: align menu, cards and footer` | `fix: align menu, cards, and footer` |

The words alone don't always show what is a list, so the strict preset only warns. A sentence that opens with a phrase, such as "after login, menu and header stay", passes, and so does "menu, which opens and closes".

### `numbers-in-words`

**Why:** Small numbers read more easily as words, and large ones as figures.

| Fails | Passes |
| --- | --- |
| `fix: close menu after 3 clicks` | `fix: close menu after three clicks` |
| `feat: show twelve pages` | `feat: show 12 pages` |

Many numbers keep their figures: measurements, ages, money, versions, steps, and names such as "Python 3". So the rule reads a number only before a thing it knows, such as _files_, _pages_, or _minutes_, and behind an ordinary word. A sentence with another figure of 10 or above passes, since things of the same kind are written alike: "3 of 12 files". It's still a guess from the words alone, so the strict preset only warns.

Options:

- `words`: `false` lets zero through nine be in figures.
- `figures`: `false` lets 10 and above be in words.
- `add`: things added to those it knows, in the plural: `{ add: ['invoices'] }`
- `remove`: things taken out of them
- `things`: replaces them

### `header-length`

**Why:** A short header fits on one line wherever Git and GitHub show it. The number that GitHub adds on a squash merge isn't part of what you wrote, so it doesn't count.

With `max: 50`:

| Header | Characters that count | Result |
| --- | --- | --- |
| ``build: bump `laravel/framework` to 12.1.0`` | 41 | Passes |
| ``build: bump `laravel/framework` to 12.1.0 (#1234)`` | 41 | Passes |
| `fix: close menu after click on small phones in admin` | 52 | Fails |

commitlint has a rule of its own, `header-max-length`, which counts the number too. The strict preset turns it off and uses this one, so set the length here: `'header-length': [2, 'always', { max: 72 }]`.

Options:

- `max`: the most characters a header may have. Default: `50`.
- `number`: `true` counts the number of the squash merge too. Default: `false`.

### `issue-footer`

**Why:** A footer is a word, a colon, and a value. When every issue is named the same way, a search finds them all.

| Fails | Passes |
| --- | --- |
| `Closes #12` | `Closes: #12` |
| `Fixes: #12` | `Closes: #12` |
| `See #12` | `Refs: #12` |

Only a line with nothing but the word and the numbers is read, so "It fixes #12 on phones" passes.

Options:

- `closes`: the word that closes an issue. `false` stops looking for it. Default: `'Closes'`.
- `refs`: the word that only points to one. `false` stops looking for it. Default: `'Refs'`.

### `breaking-change-capital`

**Why:** The footer says what breaks in a full sentence, and a full sentence after a colon starts with a capital letter.

| Fails | Passes |
| --- | --- |
| `BREAKING CHANGE: the admin moves to a new address.` | `BREAKING CHANGE: The admin moves to a new address.` |

A phrase starts in lowercase, and the words alone don't show which of the two it is, so the strict preset only warns. Text that opens with code in backticks, a quotation mark, a figure, or a name written in lowercase, such as npm, passes.

Options:

- `add`: names added to those that may open a sentence in lowercase: `{ add: ['shadcn'] }`
- `remove`: names taken out of them
- `names`: replaces them

### `first-commit`

**Why:** The first commit of a repository adds everything at once, so no description fits it. One fixed name saves the thought, and all your projects start the same way.

| Fails | Passes |
| --- | --- |
| `chore: initial commit` | `chore: init` |

Only the first commit is checked. `chore: init` is only the default. Choose your own:

```js
'first-commit': [2, 'always', { headers: ['feat: first light'] }],
```

Options:

- `headers`: the headers the first commit may have. Default: `['chore: init']`.

### `release-type`

**Why:** When every release commit looks the same, people and scripts find the releases in the history at once.

| Fails | Passes |
| --- | --- |
| `build: release 1.4.0` | `chore: release 1.4.0` |

A release commit is one whose subject is the word _release_ and a version, so `fix: release lock after timeout` is left alone. The `(#12)` that GitHub adds on a squash merge may follow it.

Options:

- `type`: the type of a release commit. Default: `'chore'`.

### `release-matches-version`

**Why:** A release commit with the wrong number, or one made before the version was changed, leads to a wrong tag and a wrong package.

With `"version": "1.4.0"` in `package.json`:

| Fails | Passes |
| --- | --- |
| `chore: release 1.5.0` | `chore: release 1.4.0` |

The version is read as the commit leaves it, from `package.json`, `composer.json`, `pyproject.toml`, `Cargo.toml`, `pubspec.yaml`, or `mix.exs`. A project without a version in them passes, and so does a release with a scope, which names one package of several.

Options:

- `manifests`: replaces the files to read, as paths from the root of the repository

### `version-verb`

**Why:** With one verb for new versions, a search for _bump_ lists every one of them, and _update_ stays free for other changes.

| Fails | Passes |
| --- | --- |
| ``build: update `vite` to 7.1.0`` | ``build: bump `vite` to 7.1.0`` |
| `build: upgrade dependencies` | `build: bump dependencies` |

Only `build` commits about a version, or about packages as a whole, are checked. ``build: update `tsconfig.json` `` passes, and so does _downgrade_.

Options:

- `verb`: the verb to use. Default: `'bump'`.
- `instead`: the verbs refused in its place. Default: `['update', 'upgrade']`.

### `plain-version`

**Why:** `^7.1.0` is a range, and `v7.1.0` is a tag. A message is about the version that was installed or released, so it has the number alone.

| Fails | Passes |
| --- | --- |
| ``build: bump `vite` to ^7.1.0`` | ``build: bump `vite` to 7.1.0`` |
| ``build: bump `vite` to `7.1.0` `` | ``build: bump `vite` to 7.1.0`` |
| ``build: bump `vite` from 6.3.0 to 7.1.0`` | ``build: bump `vite` to 7.1.0`` |
| `chore: release v1.4.0` | `chore: release 1.4.0` |

Only releases and new versions of packages are checked, so `feat: move client to v2 of API` passes.

Options:

- `backticks`: `true` lets a version be in backticks. Default: `false`.
- `old`: `true` lets the old version be named too. Default: `false`.

### `type-fits-verb`

**Why:** In `feat: fix login`, the type promises something new, and the verb repairs something old. One of them is wrong.

| Fails | Passes |
| --- | --- |
| `feat: fix login` | `fix: fix login` |
| `fix: refactor user model` | `refactor: refactor user model` |

Few verbs belong to one type, so the list is short: _fix_, _refactor_, _bump_ (`build`), and _document_ (`docs`). Only `feat`, `fix`, `perf`, and `refactor` are held to it: A mistake in a test is fixed in a `test` commit.

Options:

- `add`: verbs added to the list, each with its type: `{ add: { introduce: 'feat' } }`
- `verbs`: replaces the list
- `free`: replaces the types that may go with any verb

### `one-change`

**Why:** Two changes in one commit can't be reverted, or listed in a changelog, one without the other.

| Fails | Passes |
| --- | --- |
| `fix: close menu after click and add search` | `fix: close menu after click` |

It looks for a second verb after _and_. That's a guess from the words alone, so the strict preset only warns. Subjects such as "show and hide menu" and "add search and filter" pass.

Options:

- `add`: verbs added to those that start a second change
- `remove`: verbs taken out of them
- `verbs`: replaces them

### `revert-names-commit`

**Why:** Whoever reads a revert wants to see what was undone. The hash takes them there.

```text
revert: add header

Refs: 76a0823
```

Without the last line, it fails.

Options:

- `token`: the word before the hash. Default: `'Refs'`.

### `no-agent-credit`

**Why:** Some AI agents add themselves to a commit as an author. The person who makes the commit answers for it, and a project may want only people in that place.

| Fails | Passes |
| --- | --- |
| `Co-authored-by: Claude <noreply@anthropic.com>` | `Co-authored-by: Ada Lovelace <ada@example.com>` |
| `Generated with Claude Code` | `feat: add Copilot settings` |

Only lines that give credit are read, so a message may be about an agent. Bots such as Dependabot can be credited.

Options:

- `add`: more agents to refuse, as names or regular expressions
- `agents`: replaces the agents

## Adapting to other stacks

The `app`, `tests`, and `build` kinds are the ones most worth changing. Some starting points:

A TypeScript library, with tests beside the code:

```js
'type-fits-files': [2, 'always', {
  app: ['src/**', '!src/**/*.test.ts'],
  tests: ['src/**/*.test.ts', 'test/**'],
  build: ['package.json', 'package-lock.json', 'tsconfig*.json', 'tsup.config.ts'],
  ci: ['.github/**'],
  server: false,
}],
'code-in-backticks': [2, 'always', { dotfiles: ['env', 'gitignore', 'npmrc', 'nvmrc'] }],
'names-spelled-by-makers': [2, 'always', { remove: ['Laravel', 'PHP', 'PHPStan', 'Composer', 'Wayfinder'] }],
```

A Django app:

```js
'type-fits-files': [2, 'always', {
  app: ['*/**/*.py', 'templates/**', 'static/**', '!**/tests/**', '!**/test_*.py'],
  tests: ['**/tests/**', '**/test_*.py'],
  build: ['pyproject.toml', 'uv.lock', 'requirements*.txt', 'Dockerfile'],
  ci: ['.github/**', 'deploy/**'],
  server: ['deploy/**', '!deploy/**/*.md'],
  comment: /^(#|"""|$)/,
}],
'code-in-backticks': [2, 'always', { extensions: ['py', 'toml', 'txt', 'md', 'yml', 'cfg', 'html'] }],
'names-spelled-by-makers': [2, 'always', { names: ['Django', 'PostgreSQL', 'Python', 'GitHub', 'JSON', 'URL', 'HTTP', 'API'] }],
```

A Next.js app:

```js
'type-fits-files': [2, 'always', {
  app: ['{app,pages,components,lib,public,styles}/**', 'middleware.ts', '!**/*.test.{ts,tsx}'],
  tests: ['**/*.test.{ts,tsx}', 'e2e/**'],
  build: ['package.json', 'package-lock.json', 'next.config.*', 'tsconfig.json', 'postcss.config.*'],
  ci: ['.github/**', 'vercel.json'],
  server: ['vercel.json'],
}],
```

The defaults are exported too, so a list can be built from them in JavaScript:

```js
import { defaults } from '@tedem/commitlint-plugin-radar';

export default {
  extends: ['@tedem/commitlint-plugin-radar/config'],
  rules: {
    'type-fits-files': [2, 'always', { app: [...defaults.FILES.app, 'modules/**'] }],
  },
};
```

The checks behind the rules (`typeProblem`, `verbProblem`, `nameProblem`, and the others) are exported as plain functions, with TypeScript types for every option.

## What stays with whoever writes the message

The rules catch what the message and the changed files can show. Some choices they can't make:

- which of `feat`, `fix`, `refactor`, and `perf` fits: All four change the app's code, and only the author knows whether the change is new, a repair, the same behavior in other code, or the same behavior made faster
- whether a `style` commit is formatting only
- whether a commit that does two things should be two commits
- whether a body says something the diff can't, and whether the rest of the subject reads well

The [shared contributing rules](https://github.com/tedem/.github/blob/main/CONTRIBUTING.md) show the style the strict preset was written for.

## Related packages

Other plugins check parts of a message from other angles, and work alongside this one:

- [`commitlint-plugin-tense`](https://www.npmjs.com/package/commitlint-plugin-tense) and [`@ngx-devs/commitlint-plugin-imperative`](https://www.npmjs.com/package/@ngx-devs/commitlint-plugin-imperative) check the mood of the subject with natural language tools, instead of a verb list.
- [`commitlint-plugin-cspell`](https://www.npmjs.com/package/commitlint-plugin-cspell) checks spelling against a dictionary.

None of them checks the type against the changed files, names, code in backticks, or the origin of a change.

## License

[MIT](LICENSE)
