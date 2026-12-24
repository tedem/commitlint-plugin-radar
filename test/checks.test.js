import { describe, expect, it } from 'vitest';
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
  isRelease,
  issueProblem,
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
} from '../src/index.js';

/** @param {string} path @param {string} [diff] */
const change = (path, diff = '+code') => ({ path, diff });

describe('typeProblem', () => {
  it('lets each type change its own files', () => {
    expect(typeProblem('docs', [change('README.md'), change('deploy/README.md')])).toBeNull();
    expect(
      typeProblem('test', [change('tests/Feature/SeoTest.php'), change('resources/js/lib/meta.test.ts')]),
    ).toBeNull();
    expect(
      typeProblem('build', [change('composer.json'), change('composer.lock'), change('package-lock.json')]),
    ).toBeNull();
    expect(
      typeProblem('ci', [change('deploy/nginx.conf'), change('app/Console/Commands/DeployUpdateCommand.php')]),
    ).toBeNull();
    expect(typeProblem('chore', [change('commitlint.config.js'), change('.gitignore')])).toBeNull();
    expect(typeProblem('feat', [change('app/Models/Post.php'), change('tests/Feature/PostTest.php')])).toBeNull();
    expect(typeProblem('refactor', [change('tests/Pest.php')])).toBeNull();
  });

  it('counts deploy commands, their helpers, and their tests as ci', () => {
    const deploy = [
      change('app/Console/Commands/DeployUpdateCommand.php'),
      change('app/Console/Commands/Concerns/RunsDeploySteps.php'),
      change('tests/Feature/Console/DeployCommandsTest.php'),
    ];

    expect(typeProblem('ci', deploy)).toBeNull();
    expect(typeProblem('ci', [...deploy, change('resources/views/maintenance.blade.php')])).toContain('ci is for deploy files and automation only, but this commit changes: resources/views/maintenance.blade.php (');
    expect(typeProblem('ci', [change('app/Console/Commands/SendNewsletter.php')])).toContain('SendNewsletter.php');
    expect(typeProblem('ci', [change('tests/Feature/Console/SendNewsletterTest.php')])).toContain(
      'SendNewsletterTest.php',
    );
  });

  it('counts pictures of README as docs', () => {
    const picture = change('.github/assets/banner.png');

    expect(typeProblem('docs', [change('README.md'), picture])).toBeNull();
    expect(typeProblem('docs', [picture])).toBeNull();
    expect(typeProblem('feat', [picture])).toContain('(these fit: docs, chore)');
    expect(typeProblem('docs', [change('public/images/banner.png')])).toContain('public/images/banner.png');
  });

  it('lets CSS that is only reordered or reindented be style', () => {
    expect(typeProblem('style', [change('resources/css/app.css')])).toBeNull();
    expect(pairProblem('style', 'reorder CSS rules')).toBeNull();
    expect(verbProblem('reorder CSS rules')).toBeNull();
    expect(verbProblem('indent CSS rules')).toBeNull();
    expect(verbProblem('reindent CSS rules')).toBeNull();
  });

  it('keeps server config out of docs', () => {
    expect(typeProblem('docs', [change('deploy/nginx.conf'), change('deploy/php-fpm.conf')])).toContain(
      'deploy/nginx.conf',
    );
    expect(typeProblem('docs', [change('deploy/.env.production.example')])).toContain('deploy/.env.production.example');
  });

  it("doesn't take a file without a diff for comments", () => {
    expect(typeProblem('docs', [change('deploy/nginx.conf', '')])).toContain('deploy/nginx.conf');
    expect(typeProblem('docs', [change('app/Support/Sitemap.php', '')])).toContain('app/Support/Sitemap.php');
    expect(typeProblem('docs', [change('deploy/README.md', '')])).toBeNull();
  });

  it('counts test runner config as tests', () => {
    for (const path of ['phpunit.xml', 'phpunit.xml.dist', 'vitest.config.ts', 'playwright.config.ts', 'jest.config.js']) {
      expect(typeProblem('test', [change(path)])).toBeNull();
      expect(typeProblem('chore', [change(path)])).toContain(path);
    }
  });

  it('lets code change along with the build files, unless told not to', () => {
    const files = [change('composer.json'), change('app/Models/Post.php')];

    expect(typeProblem('build', files)).toBeNull();
    expect(typeProblem('build', files, { codeInBuild: false })).toContain('app/Models/Post.php');
    expect(typeProblem('build', [change('Dockerfile'), change('docker/php/Dockerfile.dev')])).toBeNull();
    expect(typeProblem('build', [change('webpack.config.js')])).toBeNull();
  });

  it('counts a fix to the server as a fix', () => {
    expect(typeProblem('fix', [change('deploy/php-fpm.conf'), change('deploy/README.md')])).toBeNull();
  });

  it('counts comments in code as documentation', () => {
    const comment =
      '--- a/app/Support/Sitemap.php\n+++ b/app/Support/Sitemap.php\n-    // Old note.\n+    // New note.\n+\n';

    expect(typeProblem('docs', [change('app/Support/Sitemap.php', comment)])).toBeNull();
    expect(typeProblem('docs', [change('app/Support/Sitemap.php', '+        return [];')])).toContain(
      'app/Support/Sitemap.php',
    );
  });

  it("names the files a type can't change", () => {
    expect(typeProblem('chore', [change('config/database.php')])).toContain('config/database.php');
    expect(typeProblem('docs', [change('resources/js/lib/changelog.ts')])).toContain('resources/js/lib/changelog.ts');
    expect(
      typeProblem('test', [change('tests/Feature/SeoAuditTest.php'), change('app/Support/Sitemap.php')]),
    ).toContain('app/Support/Sitemap.php');
    expect(typeProblem('build', [change('resources/js/app.tsx')])).toContain('resources/js/app.tsx');
    expect(typeProblem('ci', [change('app/Http/Kernel.php')])).toContain('app/Http/Kernel.php');
  });

  it('names at most three files', () => {
    const files = ['a.php', 'b.php', 'c.php', 'd.php'].map((path) => change(path));

    expect(typeProblem('build', files)).toContain('build is for dependencies and build tooling only, but this commit changes: a.php, b.php, c.php, ... (');
  });

  it('keeps feat, fix, and perf to what the app does', () => {
    expect(typeProblem('fix', [change('README.md')])).toContain('these fit: ');
    expect(typeProblem('refactor', [change('commitlint.config.js')])).toContain('these fit: ');
  });

  it('says nothing without files to judge, or for unknown types', () => {
    expect(typeProblem('docs', [])).toBeNull();
    expect(typeProblem('style', [change('app/Models/Post.php')])).toBeNull();
    expect(typeProblem('revert', [change('README.md')])).toBeNull();
  });

  describe('options', () => {
    // A TypeScript library has its code in `src/` and its tests beside it.
    /** @type {import('../types/index.js').TypeFitsFilesOptions} */
    const library = {
      app: ['src/**', '!src/**/*.test.ts'],
      tests: ['src/**/*.test.ts'],
      build: ['package.json', 'package-lock.json', 'tsup.config.ts'],
      ci: ['.github/**'],
      server: false,
    };

    it('replaces the files of a kind', () => {
      expect(typeProblem('feat', [change('src/parse.ts')], library)).toBeNull();
      expect(typeProblem('test', [change('src/parse.test.ts')], library)).toBeNull();
      expect(typeProblem('refactor', [change('src/parse.test.ts')], library)).toBeNull();
      expect(typeProblem('build', [change('tsup.config.ts')], library)).toBeNull();
      expect(typeProblem('ci', [change('.github/workflows/test.yml')], library)).toBeNull();
      expect(typeProblem('chore', [change('src/parse.ts')], library)).toContain('src/parse.ts');
      expect(typeProblem('test', [change('src/parse.ts')], library)).toContain('src/parse.ts');
      expect(typeProblem('feat', [change('app/Models/Post.php')], library)).toContain('these fit: ');
    });

    it('excludes paths with a leading "!"', () => {
      expect(typeProblem('feat', [change('src/parse.test.ts')], library)).toContain('these fit: ');
    });

    it('takes regular expressions', () => {
      expect(typeProblem('build', [change('Makefile')], { build: [/^Makefile$/] })).toBeNull();
    });

    it('adds to the defaults', () => {
      const options = { add: { build: ['rector.php'] } };

      expect(typeProblem('build', [change('composer.json'), change('rector.php')], options)).toBeNull();
    });

    it('stops checking a kind set to false', () => {
      expect(typeProblem('ci', [change('app/Http/Kernel.php')], { ci: false })).toBeNull();
      expect(typeProblem('chore', [change('tests/Unit/PostTest.php')], { tests: false })).toBeNull();
      expect(typeProblem('fix', [change('README.md')], { app: false, server: false })).toBeNull();
    });

    it('takes another comment syntax', () => {
      const lua = '+-- A note.';

      expect(typeProblem('docs', [change('app/init.lua', lua)])).toContain('app/init.lua');
      expect(typeProblem('docs', [change('app/init.lua', lua)], { comment: /^(--|$)/ })).toBeNull();
    });
  });
});

describe('verbProblem', () => {
  it('accepts a subject in the imperative', () => {
    expect(verbProblem('add gear stats and profile numbers')).toBeNull();
    expect(verbProblem('initial commit')).toBeNull();
    expect(verbProblem('init')).toBeNull();
    expect(verbProblem('init project')).toContain('"init"');
    expect(verbProblem('downgrade `vite` to 6.3.0')).toBeNull();
  });

  it('knows common commit verbs', () => {
    expect(verbProblem('inject theme before paint')).toBeNull();
    expect(verbProblem('rate limit registration and password resets')).toBeNull();
    expect(verbProblem('slim down public page payload')).toBeNull();
    expect(verbProblem('declutter admin sidebar')).toBeNull();
    expect(verbProblem('say when sync fails')).toBeNull();
    expect(verbProblem('lead with summary on home page')).toBeNull();
    expect(verbProblem('debounce search input')).toBeNull();
    expect(verbProblem('widen content column')).toBeNull();
  });

  it("rejects a subject that doesn't start with a verb", () => {
    expect(verbProblem('members pages in their own language')).toContain('"members"');
    expect(verbProblem('spoken label of result copy button')).toContain('"spoken"');
    expect(verbProblem('added post transfers')).toContain('"added"');
  });

  it('adds, removes, and replaces verbs', () => {
    expect(verbProblem('reword old route')).toContain('"reword"');
    expect(verbProblem('reword old route', { add: ['reword'] })).toBeNull();
    expect(verbProblem('tidy routes', { remove: ['tidy'] })).toContain('"tidy"');
    expect(verbProblem('add route', { verbs: ['fix'] })).toContain('"add"');
    expect(verbProblem('fix route', { verbs: ['fix'] })).toBeNull();
  });

  it('takes other whole subjects', () => {
    expect(verbProblem('initial commit', { subjects: [] })).toContain('"initial"');
    expect(verbProblem('version 2.0.0')).toContain('"version"');
    expect(verbProblem('version 2.0.0', { subjects: ['version 2.0.0'] })).toBeNull();
  });
});

describe('nameProblem', () => {
  it('accepts names as their makers write them', () => {
    expect(nameProblem('feat: move data to PostgreSQL, serve SSR on nginx with npm')).toBeNull();
  });

  it('names the right spelling', () => {
    expect(nameProblem('feat: add database transfer to postgres')).toContain('"PostgreSQL"');
    expect(nameProblem('fix: show Github stars')).toContain('"GitHub"');
    expect(nameProblem('build: update Npm dependencies')).toContain('"npm"');
  });

  it('leaves code and common words alone', () => {
    expect(nameProblem('build: bump `laravel/fortify` to ^1.45.0')).toBeNull();
    expect(nameProblem('feat: resend email when visitors react')).toBeNull();
  });

  it('takes slash-joined names as their makers write them', () => {
    expect(nameProblem('refactor: replace shadcn/ui with own components')).toBeNull();
    expect(nameProblem('build: drop laravel/fortify and @inertiajs/react')).toBeNull();
    expect(nameProblem('docs: explain UI/UX and HTML/CSS choices', { add: ['UX'] })).toBeNull();
    expect(nameProblem('fix: split html/CSS output')).toContain('"HTML"');
    expect(nameProblem('fix: show ui for shadcn/ui')).toContain('"UI"');
  });

  it('adds, removes, and replaces names', () => {
    expect(nameProblem('fix: show Valorant crosshairs')).toBeNull();
    expect(nameProblem('fix: show Valorant crosshairs', { add: ['VALORANT'] })).toContain('"VALORANT"');
    expect(nameProblem('fix: spell VALORANT as Riot does', { add: ['VALORANT'] })).toBeNull();
    expect(nameProblem('build: update Vite', { remove: ['Vite'] })).toBeNull();
    expect(nameProblem('build: update vite', { remove: ['Vite'] })).toBeNull();
    expect(nameProblem('feat: add github login', { names: ['Django'] })).toBeNull();
    expect(nameProblem('feat: add django admin', { names: ['Django'] })).toContain('"Django"');
  });

  it('takes other aliases', () => {
    expect(nameProblem('fix: keep postgres pool', { aliases: {} })).toBeNull();
    expect(nameProblem('feat: add k8s probes', { aliases: { k8s: 'Kubernetes' } })).toContain('"Kubernetes"');
  });
});

describe('codeProblem', () => {
  it('asks for code in backticks', () => {
    expect(codeProblem('serve llms.txt per language', '')).toContain('"llms.txt"');
    expect(codeProblem('run site:check after deploy', '')).toContain('"site:check"');
    expect(codeProblem('call flush() after saving', '')).toContain('"flush()"');
    expect(codeProblem('keep files', 'Set MAIL_FROM in .env first.')).toContain('".env"');
    expect(codeProblem('add --force to report', '')).toContain('"--force"');
    expect(codeProblem('cache Post::query results', '')).toContain('"Post::query"');
    expect(codeProblem('rename $post in view', '')).toContain('"$post"');
  });

  it('accepts code in backticks, and prose that only looks close', () => {
    expect(codeProblem('serve `llms.txt` and run `site:check`', '')).toBeNull();
    expect(codeProblem('serve HTTP/3 from nginx', '')).toBeNull();
    expect(codeProblem('add 2.1 to notes', '')).toBeNull();
    expect(codeProblem('show HTML/CSS, and/or 24/7 help', '')).toBeNull();
    expect(codeProblem('keep layout', 'Why: wide tables overflowed. See https://example.com/a')).toBeNull();
  });

  it('takes other extensions and dotfiles', () => {
    expect(codeProblem('fix main.py import', '')).toBeNull();
    expect(codeProblem('fix main.py import', '', { extensions: ['py'] })).toContain('"main.py"');
    expect(codeProblem('serve llms.txt', '', { extensions: [] })).toBeNull();
    expect(codeProblem('read .npmrc', '', { dotfiles: ['npmrc'] })).toContain('".npmrc"');
  });

  it('turns each kind of code off by itself', () => {
    const kinds = {
      files: 'serve llms.txt and read .env',
      commands: 'run site:check',
      calls: 'call flush()',
      members: 'cache Post::query',
      variables: 'rename $post',
      flags: 'add --force',
      paths: 'move src/ to /admin',
      names: 'update readme',
    };

    for (const [kind, subject] of Object.entries(kinds)) {
      expect(codeProblem(subject, '')).toContain('in backticks');
      expect(codeProblem(subject, '', { [kind]: false })).toBeNull();
      expect(codeProblem(`${subject}, then add robots.txt and --all`, '', { [kind]: false })).not.toBeNull();
    }
  });

  it('replaces and adds code patterns', () => {
    expect(codeProblem('run site:check', '', { patterns: [] })).toBeNull();
    expect(codeProblem('read SITE_URL', '', { add: [/\b[A-Z]+_[A-Z_]+\b/] })).toContain('"SITE_URL"');
  });
});

describe('originProblem', () => {
  it('rejects hashes and cherry-picks', () => {
    expect(originProblem('fix: keep redirects from 3c9959a')).toContain('"3c9959a"');
    expect(originProblem('fix: keep cherry-picked guard')).toContain('"cherry-picked"');
  });

  it('rejects upstream as a source only when asked to', () => {
    const upstream = { upstream: true };

    expect(originProblem('chore: sync with starter kit')).toBeNull();
    expect(originProblem('fix: take upstream redirect fix')).toBeNull();
    expect(originProblem('chore: sync with starter kit', upstream)).toContain('"sync with"');
    expect(originProblem('fix: take upstream redirect fix', upstream)).toContain('"take upstream"');
    expect(originProblem('fix: keep guard from upstream', upstream)).toContain('"from upstream"');
    expect(originProblem('fix: match upstream redirects', upstream)).toContain('"match upstream"');
    expect(originProblem('fix: apply upstream security patch', upstream)).toContain('"apply upstream"');
    expect(originProblem('fix: keep upstream fix for redirects', upstream)).toContain('"upstream fix"');
    expect(originProblem('fix: keep upstream redirect patch', upstream)).toContain('"upstream redirect patch"');
    expect(originProblem("fix: use upstream's guard", upstream)).toContain('"upstream\'s"');
  });

  it("accepts numbers and words that aren't hashes", () => {
    expect(originProblem('feat: add HLTV ranks 73 to 162 to rosters')).toBeNull();
    expect(originProblem('refactor: use `deadbeef` as sample')).toBeNull();
    expect(originProblem('fix: decade of settings')).toBeNull();
  });

  it('accepts upstream as a topic', () => {
    expect(originProblem('docs: add naming and upstream rules for commits')).toBeNull();
    expect(originProblem('docs: explain upstream remote', { upstream: true })).toBeNull();
    expect(originProblem('feat: add upstream timeout to proxy')).toBeNull();
  });

  it('takes other phrases, and lets hashes pass', () => {
    expect(originProblem('fix: port guard from main', { add: ['from main'] })).toContain('"from main"');
    expect(originProblem('fix: port guard', { add: [/\bport(ed)?\b/i] })).toContain('"port"');
    expect(originProblem('fix: keep cherry-picked fix', { phrases: [] })).toBeNull();
    expect(originProblem('fix: keep redirects from 3c9959a', { hashes: false })).toBeNull();
  });
});

describe('articleProblem', () => {
  it('rejects articles in prose, not in code', () => {
    expect(articleProblem('show the toasts')).toContain('"the"');
    expect(articleProblem('add A record')).toContain('"A"');
    expect(articleProblem('show toasts')).toBeNull();
    expect(articleProblem('rename `the` helper')).toBeNull();
    expect(articleProblem('add theme switch')).toBeNull();
  });

  it('takes other articles', () => {
    expect(articleProblem('add das Feld', { articles: ['der', 'die', 'das'] })).toContain('"das"');
    expect(articleProblem('show the toasts', { articles: [] })).toBeNull();
  });
});

describe('britishProblem', () => {
  it('rejects British spellings in prose, not in code', () => {
    expect(britishProblem('fix: use ring colour')).toContain('"colour"');
    expect(britishProblem('fix: center grid\n\nThe grey border went.')).toContain('"grey"');
    expect(britishProblem('refactor: organise routes')).toContain('"organise"');
    expect(britishProblem('fix: keep cancelled orders')).toContain('"cancelled"');
    expect(britishProblem('fix: use ring color and `colour` key')).toBeNull();
  });

  it('allows words, and takes other spellings', () => {
    expect(britishProblem('feat: add Colourful theme', { ignore: ['Colourful'] })).toBeNull();
    expect(britishProblem('fix: warn on colour and grey', { ignore: ['colour'] })).toContain('"grey"');
    expect(britishProblem('fix: rename jewellery page', { add: [/\bjewellery\b/] })).toContain('"jewellery"');
    expect(britishProblem('fix: use colour', { patterns: [] })).toBeNull();
  });
});

describe('breakingProblem', () => {
  const footer = '\n\nBREAKING CHANGE: use /admin instead.';

  it('wants a footer, and leaves "!" open', () => {
    expect(breakingProblem('feat: move admin', 'feat: move admin')).toBeNull();
    expect(breakingProblem('feat: move admin', `feat: move admin${footer}`)).toBeNull();
    expect(breakingProblem('feat!: move admin', `feat!: move admin${footer}`)).toBeNull();
    expect(breakingProblem('feat!: move admin', 'feat!: move admin')).toContain('`BREAKING CHANGE:` footer');
    expect(breakingProblem('feat(ui)!: move admin', 'feat(ui)!: move admin')).toContain('footer');
  });

  it('asks for "!" or refuses it', () => {
    expect(breakingProblem('feat: move admin', `feat: move admin${footer}`, { mark: 'required' })).toContain('"!"');
    expect(breakingProblem('feat!: move admin', `feat!: move admin${footer}`, { mark: 'required' })).toBeNull();
    expect(breakingProblem('feat!: move admin', `feat!: move admin${footer}`, { mark: 'never' })).toContain(
      'leave out "!"',
    );
    expect(breakingProblem('feat: move admin', `feat: move admin${footer}`, { mark: 'never' })).toBeNull();
  });
});

describe('releaseProblem', () => {
  it('wants the type of a release commit', () => {
    expect(releaseProblem('chore', 'release 1.4.0')).toBeNull();
    expect(releaseProblem('build', 'release 1.4.0')).toContain('"chore: release 1.4.0"');
    expect(releaseProblem('build', 'release 1.5.0-beta.1')).toContain('chore');
    expect(releaseProblem('fix', 'release lock after timeout')).toBeNull();
    expect(releaseProblem('docs', 'release 2.0 notes')).toBeNull();
    expect(releaseProblem('build', 'release 1.4.0', { type: 'build' })).toBeNull();
  });
});

describe('versionProblem', () => {
  it('wants "bump" for a new version', () => {
    expect(versionProblem('build', 'bump `vite` to 7.1.0')).toBeNull();
    expect(versionProblem('build', 'update `vite` to 7.1.0')).toContain('"bump", not "update"');
    expect(versionProblem('build', 'upgrade Laravel to v13')).toContain('"bump", not "upgrade"');
    expect(versionProblem('build', 'update npm packages')).toContain('"bump"');
    expect(versionProblem('build', 'update dependencies')).toContain('"bump"');
  });

  it('leaves everything else alone', () => {
    expect(versionProblem('build', 'downgrade `vite` to 6.3.0')).toBeNull();
    expect(versionProblem('build', 'update `tsconfig.json`')).toBeNull();
    expect(versionProblem('feat', 'update limit to 30 days')).toBeNull();
  });

  it('takes another verb', () => {
    const options = { verb: 'update', instead: ['bump'] };

    expect(versionProblem('build', 'bump `vite` to 7.1.0', options)).toContain('"update", not "bump"');
    expect(versionProblem('build', 'update `vite` to 7.1.0', options)).toBeNull();
  });
});

describe('revertProblem', () => {
  it('wants the commit in a footer', () => {
    expect(revertProblem('revert', 'revert: add header\n\nRefs: 76a0823')).toBeNull();
    expect(revertProblem('revert', 'revert: add header\n\nRefs: 76a0823, aacb485')).toBeNull();
    expect(revertProblem('revert', 'revert: add header')).toContain('"Refs: <commit-hash>"');
    expect(revertProblem('revert', 'revert: add header\n\nRefs: #12')).toContain('Refs');
    expect(revertProblem('feat', 'feat: add header')).toBeNull();
    expect(revertProblem('revert', 'revert: add header\n\nReverts: 76a0823', { token: 'Reverts' })).toBeNull();
  });
});

describe('creditProblem', () => {
  /** @param {string} line */
  const credit = (line, options = {}) => creditProblem(`feat: add header\n\n${line}`, options);

  it('finds the credit of an AI agent', () => {
    for (const line of [
      'Co-Authored-By: Claude <noreply@anthropic.com>',
      'Co-authored-by: Claude Opus 5.5 <noreply@example.com>',
      '🤖 Generated with [Claude Code](https://claude.com/claude-code)',
      'Co-authored-by: Copilot <198982749+Copilot@users.noreply.github.com>',
      'Co-authored-by: Cursor <cursoragent@cursor.com>',
      'Co-authored-by: Codex <noreply@openai.com>',
      'Assisted-by: ChatGPT',
    ]) {
      expect(credit(line)).toContain('leave out the credit');
    }
  });

  it('lets people be credited, and agents be the subject', () => {
    expect(credit('Co-authored-by: Ada Lovelace <ada@example.com>')).toBeNull();
    expect(credit('Co-authored-by: Claude Monet <claude@example.com>')).toBeNull();
    expect(credit('Co-authored-by: dependabot[bot] <support@github.com>')).toBeNull();
    expect(credit('Copilot reads the file by itself.')).toBeNull();
    expect(creditProblem('feat: add Claude Code hook')).toBeNull();
  });

  it('takes other agents', () => {
    const line = 'Co-authored-by: Robo <robo@example.com>';

    expect(credit(line)).toBeNull();
    expect(credit(line, { add: ['robo'] })).toContain('Robo');
    expect(credit('Co-authored-by: Codex <codex@example.com>', { agents: [] })).toBeNull();
  });
});

describe('firstProblem', () => {
  it('names the first commit', () => {
    expect(firstProblem('chore: init')).toBeNull();
    expect(firstProblem('chore: initial commit')).toContain('"chore: init", not "chore: initial commit"');
  });

  it('takes other names', () => {
    const headers = ['feat: first light', 'chore: hello world'];

    expect(firstProblem('feat: first light', { headers })).toBeNull();
    expect(firstProblem('chore: init', { headers })).toContain('"feat: first light" or "chore: hello world"');
    expect(firstProblem('chore: anything', { headers: [] })).toBeNull();
  });
});

describe('packageProblem', () => {
  const packages = ['laravel/framework', '@types/node', 'date-fns', 'vite', 'react'];

  it('finds names no ordinary word looks like, anywhere', () => {
    expect(packageProblem('drop date-fns from bundle', '', packages)).toContain('Write `date-fns`');
    expect(packageProblem('keep build', 'It needs laravel/framework, and (@types/node).', packages)).toContain(
      '`laravel/framework`',
    );
    expect(packageProblem('drop `date-fns` from bundle', '', packages)).toBeNull();
    expect(packageProblem('drop day-js from bundle', '', packages)).toBeNull();
  });

  it('finds plain names only where their version changes', () => {
    expect(packageProblem('bump vite to 7.1.0', '', packages)).toContain('Write `vite`, not "vite"');
    expect(packageProblem('downgrade vite and react', '', packages)).toContain('`vite`');
    expect(packageProblem('react to clicks on map', '', packages)).toBeNull();
    expect(packageProblem('bump Vite to 7.1.0', '', packages)).toBeNull();
    expect(packageProblem('bump npm packages', '', packages)).toBeNull();
    expect(packageProblem('bump `vite` to 7.1.0', '', packages)).toBeNull();
  });

  it('takes other packages', () => {
    expect(packageProblem('drop date-fns', '', packages, { ignore: ['date-fns'] })).toBeNull();
    expect(packageProblem('drop day-js', '', packages, { add: ['day-js'] })).toContain('`day-js`');
    expect(packageProblem('drop date-fns', '', [], { packages: ['date-fns'] })).toContain('`date-fns`');
  });
});

describe('web addresses in nameProblem', () => {
  it('are left alone, and the words around them are not', () => {
    for (const text of [
      'See https://github.com/tedem/php for more.',
      'See http://example.com, (https://example.com/api), and `https://example.com/api`.',
      'Send http:// to https://.',
    ]) {
      expect(nameProblem(text), text).toBeNull();
      expect(nameProblem(text, { add: ['Bluesky'] }), text).toBeNull();
    }

    expect(nameProblem('Use https here.')).toContain('"HTTPS"');
    expect(nameProblem('See https://github.com on github.')).toContain('"GitHub"');
    expect(nameProblem('See `https://example.com` on github.')).toContain('"GitHub"');
  });
});

describe('the number of a pull request behind the header', () => {
  it('changes nothing for a release', () => {
    for (const version of ['1.4.0', 'v1.4.0', '1.5.0-beta.1']) {
      expect(isRelease(`release ${version} (#12)`), version).toBe(true);
    }

    for (const subject of ['release lock (#12)', 'release 1.4.0 #12', 'release 1.4.0 (12)', 'release 1.4.0 (#12) now']) {
      expect(isRelease(subject), subject).toBe(false);
    }

    expect(releaseProblem('build', 'release 1.4.0 (#12)')).toContain('"chore: release 1.4.0 (#12)"');
    expect(matchProblem('release 1.5.0-beta.1 (#12)', ['1.5.0-beta.1'])).toBeNull();
    expect(matchProblem('release 1.4.0 (#12)', ['1.3.0'])).toContain('releases 1.4.0, but');
    expect(plainProblem('release v1.4.0 (#12)')).toContain('"1.4.0", not "v1.4.0"');
  });

  it('changes nothing for the other rules', () => {
    expect(versionProblem('build', 'update dependencies (#12)')).toContain('"build: bump dependencies (#12)"');
    expect(versionProblem('build', 'bump dependencies (#12)')).toBeNull();
    expect(firstProblem('chore: init (#12)')).toBeNull();
    expect(verbProblem('initial commit (#12)')).toBeNull();
    expect(verbProblem('dark theme (#12)')).not.toBeNull();
    expect(revertProblem('revert', 'revert: add header (#12)\n\nRefs: 76a0823')).toBeNull();
    expect(pairProblem('fix', 'fix login (#12)')).toBeNull();
    expect(pairProblem('feat', 'fix login (#12)')).not.toBeNull();
  });
});

describe('the suggestions', () => {
  it('give the types that fit the files', () => {
    expect(typeProblem('docs', [change('app/Models/Post.php')])).toContain('(these fit: feat, fix, refactor, perf)');
    expect(typeProblem('feat', [change('README.md')])).toContain('(these fit: docs, chore)');
    expect(typeProblem('docs', [change('README.md'), change('tests/PostTest.php')])).toContain('these fit: refactor');
  });

  it('give the imperative of a verb', () => {
    for (const [word, verb] of Object.entries({
      added: 'add',
      adding: 'add',
      adds: 'add',
      Add: 'add',
      removed: 'remove',
      removing: 'remove',
      dropped: 'drop',
      stopping: 'stop',
      tidied: 'tidy',
      fixes: 'fix',
      used: 'use',
      caches: 'cache',
      wrote: 'write',
      built: 'build',
    })) {
      expect(verbProblem(`${word} page`)).toContain(`start with "${verb}", not "${word}"`);
    }

    expect(verbProblem('members page')).toContain('"add", "fix", "show"');
  });

  it('give the subject without its articles', () => {
    expect(articleProblem('show the toasts in the admin')).toContain('"show toasts in admin"');
    expect(articleProblem('rename `the` helper of a page')).toContain('"rename `the` helper of page"');
  });

  it('give the American spelling', () => {
    for (const [british, spelled] of Object.entries({
      colour: 'color',
      Colours: 'Colors',
      behaviour: 'behavior',
      centre: 'center',
      grey: 'gray',
      licence: 'license',
      organise: 'organize',
      organisation: 'organization',
      optimising: 'optimizing',
      analysed: 'analyzed',
      cancelled: 'canceled',
      travelling: 'traveling',
      whilst: 'while',
    })) {
      expect(britishProblem(`fix: keep ${british}`)).toContain(`"${spelled}", not "${british}"`);
    }

    expect(britishProblem('fix: keep jewellery', { add: [/\bjewellery\b/] })).toContain('"jewellery"');
  });

  it('give code in backticks, and the whole header of a new version', () => {
    expect(codeProblem('serve robots.txt', '')).toContain('Write `robots.txt`, not "robots.txt"');
    expect(codeProblem('read settings (config.php)', '')).toContain('Write `config.php`');
    expect(versionProblem('build', 'update `vite` to 7.1.0')).toContain('"build: bump `vite` to 7.1.0"');
  });
});

describe('styleProblem', () => {
  it('gives the text in the house style', () => {
    for (const [wrong, right] of [
      ['3 p.m.', '3:00 PM'],
      ['3pm', '3:00 PM'],
      ['3 PM', '3:00 PM'],
      ['3:00 p.m.', '3:00 PM'],
      ['10:00 AM-2:00 PM', '10:00 AM to 2:00 PM'],
      ['10 a.m. – 2 p.m.', '10:00 AM to 2:00 PM'],
      ['10-11 AM', '10:00 AM to 11:00 AM'],
      ['10-2 PM', '10:00 AM to 2:00 PM'],
      ['9 AM-12 PM', '9:00 AM to noon'],
      ['12:00 PM', 'noon'],
      ['12am', 'midnight'],
      ['12 noon', 'noon'],
      ['Dec 23rd', 'Dec 23'],
      ['23rd of December', 'Dec 23'],
      ['23 December 2026', 'Dec 23, 2026'],
      ['5 May 2026', 'May 5, 2026'],
      ['Sept 2026', 'September 2026'],
      ['Dec. 2026', 'December 2026'],
      ['Dec 23, 2026', 'Dec 23, 2026,'],
      ['Dec 23 2026', 'Dec 23, 2026'],
      ["1990's", '1990s'],
      ["the 90's", "the '90s"],
      ['1st', 'first'],
      ['3rd', 'third'],
      ['tenth', '10th'],
      ['twelfth', '12th'],
      ['twentieth', '20th'],
      ['twenty-first', '21st'],
      ['ninety-third', '93rd'],
      ['3,000,000', '3 million'],
      ['i.e.', 'that is'],
      ['I.e.', 'That is'],
      ["should've", 'should have'],
      ["there'd", 'there would'],
      ["mustn't", 'must not'],
      ['**never**', 'never'],
      ['*never ever*', 'never ever'],
      ['_never_', 'never'],
      ['3:30 a.m.', '3:30 AM'],
      ['Dec. 23', 'Dec 23'],
      ['December 23', 'Dec 23'],
      ['September 5', 'Sep 5'],
      ['Sept 5', 'Sep 5'],
      ['June 1', 'Jun 1'],
      ['23 December', 'Dec 23'],
      ['25 percent', '25%'],
      ['2.5 per cent', '2.5%'],
      ['25 %', '25%'],
      ['U.S.', 'US'],
      ['U.S.A.', 'USA'],
      ['e.g.', 'for example'],
      ['E.g.', 'For example'],
      ['okay', 'OK'],
      ['does not', "doesn't"],
      ['Do not', "Don't"],
      ['will not', "won't"],
      ['cannot', "can't"],
      ['one—two', 'one — two'],
      ['one— two', 'one —'],
      ['10–20', '10-20'],
      ['10% – 20', '10%-20'],
      ['…', '...'],
      ['. . .', '...'],
    ]) {
      expect(styleProblem(`fix: keep menu\n\nHere ${wrong} stands.`), wrong).toContain(`write "${right}`);
    }

    expect(styleProblem('fix: keep menu\n\nIt does\nnot close.')).toBe('write "doesn\'t", not "does not"');
    expect(styleProblem('fix: keep menu\n\nSee `a`—it closes.')).toBe('write "`a` — it", not "`a`—it"');
  });

  it('leaves text alone that is right, or looks alike', () => {
    for (const text of [
      'Open from 3:00 PM to 3:30 PM on Dec 23, 2026.',
      'It has been there since September 2026, on May 5 and on 2026-12-23.',
      'It takes 25% of 10-20 pages — for example, in the US...',
      "It doesn't close, isn't slow, and can't fail. OK.",
      'MUST NOT and DO NOT are stressed, and it must not change.',
      'Leave it as it is. It may 5 times or march 3 steps.',
      'Bump pm2, count 25 percentage points, and read ok.json.',
      'On Dec 23, 2026, it opened. It closed on Dec 24, 2026\nNext line, from noon to 2:00 PM.',
      'It is the first, the 10th, and the 21st try of the 1990s, and the 5th century was before.',
      "Read 2026's first notes, and 2020's too. It closed after 90's seconds.",
      'It stands on 5th Avenue since May 1, or the 1st and 15th day of each month.',
      'It takes a tenth of a second, at the eleventh hour.',
      'Allow 1,000 rows, 3 million pages, and 1,500,000 posts.',
      'It ran at 15:00, between 10:00-14:00, on 2026-12-10, and `10-2 PM` stays.',
      'Match src/* and test/*, **/*.js and *.ts, 2 * 3 * 4, and *args and **kwargs.',
      'Keep __init__ and snake_case_name, and\n* one point\n* another point.',
      'See https://a.example/x—y/_next_/3pm and http://b.example/okay for more.',
      'It closes.\n\nCo-authored-by: Okay Smith <okay@example.com>',
      "They'd say it should have closed.",
      'Take 10 % 3 and mark not-found pages.',
      'A line that ends in a dash —\nand goes on.',
      'Does `menu` not close?',
      'Code `does not`, `3 p.m.` and `a—b` stays.',
      'The "Okay" button says "it does not work…" and "Dec. 23".',
    ]) {
      expect(styleProblem(text), text).toBeNull();
    }
  });

  it('has a switch for each kind, and leaves out what is ignored', () => {
    expect(styleProblem('It does not close.', { contractions: false })).toBeNull();
    expect(styleProblem('It does not close at 3pm.', { contractions: false })).toContain('"3:00 PM"');
    expect(styleProblem('It closes at 3pm.', { minutes: false })).toContain('"3 PM"');
    expect(styleProblem('It closes at 3 PM.', { minutes: false })).toBeNull();
    expect(styleProblem('Open 10 AM-12 PM.', { minutes: false, noon: false })).toContain('"10 AM to 12 PM"');
    expect(styleProblem('Since 23 December.', { dates: false })).toContain('"December 23"');
    expect(styleProblem('fix: link Okay Studio', { ignore: ['okay studio'] })).toBeNull();
    expect(styleProblem('fix: link Okay Studio, okay', { ignore: ['okay studio'] })).toContain('"OK"');
  });
});

describe('typographic marks in styleProblem', () => {
  it('are reported with the straight form, in every language', () => {
    for (const [text, right, mark, word] of [
      ['fix: keep menu\n\nIt doesn’t close.', "' (U+0027)", '’', 'doesn’t'],
      ['fix: keep menu\n\nIt closes ‘now’ again.', "' (U+0027)", '‘', '‘now’'],
      ['fix: keep menu\n\nIt doesn´t close.', "' (U+0027)", '´', 'doesn´t'],
      ['fix: align “Send” button', '" (U+0022)', '“', '“Send”'],
      ['fix: align ”Send” button', '" (U+0022)', '”', '”Send”'],
      ['fix: align „Send“ button', '" (U+0022)', '„', '„Send“'],
      ['fix: align «Send» button', '" (U+0022)', '«', '«Send»'],
      ['fix: align Send» button', '" (U+0022)', '»', 'Send»'],
      ['İstanbul’un sayfası açılmıyor.', "' (U+0027)", '’', 'İstanbul’un'],
      ['Sayfada “Gönder” yazıyor.', '" (U+0022)', '“', '“Gönder”'],
    ]) {
      expect(styleProblem(text ?? ''), text).toBe(`write ${right}, not ${mark}: ${word}`);
    }
  });

  it('are reported around a quotation, and its words are left alone', () => {
    for (const [open, close] of ['“”', '„“', '„”', '«»']) {
      const text = `The page says ${open}it doesn’t open at 3pm…${close} there.`;

      expect(styleProblem(text), text).toContain(`not ${open}: ${open}it`);
      expect(styleProblem(text, { quotes: false }), text).toBeNull();
    }
  });

  it('are left alone in exact text', () => {
    for (const text of [
      'Replace `’`, `‘`, `´`, `“`, `”`, `„`, `«`, and `»`, and keep `it’s “so”`.',
      'The page says "it’s “so” «here»".',
      'See https://a.example/it’s for more.',
      'It closes.\n\nCo-authored-by: Pat O’Brien <pat@example.com>',
      'It\'s "so", and `so` is code.',
    ]) {
      expect(styleProblem(text), text).toBeNull();
    }

    expect(styleProblem('Link L’Atelier and “Foo”.', { ignore: ['L’Atelier', /“Foo”/] })).toBeNull();
    expect(styleProblem('Link L’Atelier, it’s new.', { ignore: ['L’Atelier'] })).toContain('it’s');
  });

  it('come after a contraction that has to go, and before a text that is only moved', () => {
    expect(styleProblem('It should’ve closed.')).toContain('"should have"');
    expect(styleProblem('It doesn’t—it stays.')).toContain("write ' (U+0027)");
  });
});

describe('the switches of `writing-style`', () => {
  it('turn off one kind and no other', () => {
    for (const [kind, text] of Object.entries({
      timeRanges: '10:00 AM-2:00 PM',
      noon: '12:00 PM',
      minutes: '3 PM',
      days: 'Dec 23rd',
      months: 'Sept 2026',
      years: 'Dec 23 2026',
      decades: "1990's",
      ordinals: '3rd',
      millions: '3,000,000',
      explanations: 'i.e.',
      unusualContractions: "should've",
      quotes: 'don’t',
      emphasis: '**never**',
    })) {
      expect(styleProblem(`Here ${text}.`), kind).not.toBeNull();
      expect(styleProblem(`Here ${text}.`, { [kind]: false }), kind).toBeNull();
      expect(styleProblem(`Here "${text}" and \`${text}\`.`), kind).toBeNull();
    }
  });
});

describe('numberProblem', () => {
  it('wants zero through nine in words, and more in figures', () => {
    expect(numberProblem('fix: close menu after 3 clicks')).toBe(
      'write zero through nine in words: "three clicks", not "3 clicks"',
    );
    expect(numberProblem('fix: close menu after 3 clicks (#12)')).toContain('"three clicks"');
    expect(numberProblem('It takes 5 minutes.')).toContain('"five minutes"');
    expect(numberProblem('It shows 0 errors.')).toContain('"zero errors"');
    expect(numberProblem('It retries after 1 second.')).toContain('"one second"');
    expect(numberProblem('It works.\n\n3 files changed.')).toContain('"Three files"');
    expect(numberProblem('feat: show twelve pages')).toContain('"12 pages"');
  });

  it('leaves everything else alone', () => {
    for (const text of [
      'It takes three clicks and 12 pages.',
      'It changes 3 of 12 files, 5 pages and 20 posts.',
      'Python 3 files, Node 5 packages, level 5 errors, step 3 of the page, and page 5.',
      'It has 5 MB, 5 ms, $5, 5%, and version 5.',
      'It is 5 years old.',
      'It takes 2.5 seconds, or a 5-minute break.',
      'Twelve files changed. It has one of the pages.',
      'The page says "after 3 clicks", and `for 3 pages` stays.',
      'fix: restore group 2 pages',
    ]) {
      expect(numberProblem(text), text).toBeNull();
    }
  });

  it('takes other things, and has two switches', () => {
    expect(numberProblem('It holds 3 ducks.')).toBeNull();
    expect(numberProblem('It holds 3 ducks.', { add: ['ducks'] })).toContain('"three ducks"');
    expect(numberProblem('It holds 3 pages.', { remove: ['pages'] })).toBeNull();
    expect(numberProblem('It holds 3 pages.', { things: ['ducks'] })).toBeNull();
    expect(numberProblem('It holds 3 pages.', { things: [] })).toBeNull();
    expect(numberProblem('It holds 3 pages.', { words: false })).toBeNull();
    expect(numberProblem('It holds twelve pages.', { figures: false })).toBeNull();
    expect(numberProblem('It holds 3 pages.', { ignore: ['3 pages'] })).toBeNull();
  });
});

describe('lengthProblem', () => {
  const header = `fix: ${'x'.repeat(45)}`;

  it('counts everything but the number of a squash merge', () => {
    expect(lengthProblem(header)).toBeNull();
    expect(lengthProblem(`${header} (#12)`)).toBeNull();
    expect(lengthProblem(`${header}x (#12)`)).toBe('shorten the header to at most 50 characters: It has 51');
    expect(lengthProblem(`${header} #12`)).toContain('54');
  });

  it('takes another length, and can count the number', () => {
    expect(lengthProblem(`${header}x`, { max: 72 })).toBeNull();
    expect(lengthProblem(`${header} (#12)`, { number: true })).toContain('56');
    expect(lengthProblem(`${header} long`, { ignore: ['long'] })).toBeNull();
  });
});

describe('issueProblem', () => {
  it('wants a word, a colon, and the number', () => {
    for (const [wrong, right] of [
      ['Closes #12', 'Closes: #12'],
      ['Fixes: #12', 'Closes: #12'],
      ['resolves #12, #13', 'Closes: #12, #13'],
      ['refs #12', 'Refs: #12'],
      ['Related to #12.', 'Refs: #12'],
    ]) {
      expect(issueProblem(`fix: close menu\n\n${wrong}`), wrong).toContain(`"${right}"`);
    }
  });

  it('leaves what is right, and sentences', () => {
    for (const text of ['Closes: #12', 'Refs: #12', 'Refs: 76a0823', 'It fixes #12 on phones.', 'Fixes #12 on phones.']) {
      expect(issueProblem(`fix: close menu\n\n${text}`), text).toBeNull();
    }

    expect(issueProblem('Closes #12')).toBeNull();
  });

  it('takes other words', () => {
    expect(issueProblem('fix: x\n\nFixes: #12', { closes: 'Fixes' })).toBeNull();
    expect(issueProblem('fix: x\n\nCloses #12', { closes: false })).toBeNull();
    expect(issueProblem('fix: x\n\nSee #12', { refs: false })).toBeNull();
  });
});

describe('capitalProblem', () => {
  /** @param {string} text */
  const message = (text) => `feat: move admin\n\nBREAKING CHANGE: ${text}`;

  it('wants a capital letter at the start of a sentence', () => {
    expect(capitalProblem(message('a project now starts\nwith a link.'))).toBe(
      'start a sentence after "BREAKING CHANGE:" with a capital letter: "A", not "a"',
    );
    expect(capitalProblem(message("it's gone."))).toContain(`"It's"`);
    expect(capitalProblem('feat: x\n\nBREAKING-CHANGE: use the new page.')).toContain('"Use"');
  });

  it('leaves what is right, and what keeps its spelling', () => {
    for (const text of [
      'A project now starts with a link.',
      '`/users` now returns text.',
      '"send" is now "Send".',
      '“send” is gone.',
      '3 options are gone.',
      'npm 10 is needed.',
      "commitlint's own rule is off.",
      'iPhone and macOS need an update.',
      'date-fns is gone.',
      'https://example.com moves.',
    ]) {
      expect(capitalProblem(message(text)), text).toBeNull();
    }

    expect(capitalProblem('feat: x\n\nIt has a BREAKING CHANGE: a page moves.')).toBeNull();
    expect(capitalProblem('feat: x\n\nCloses: #12')).toBeNull();
  });

  it('takes other names', () => {
    expect(capitalProblem(message('shadcn is gone.'))).toContain('"Shadcn"');
    expect(capitalProblem(message('shadcn is gone.'), { add: ['shadcn'] })).toBeNull();
    expect(capitalProblem(message('npm is gone.'), { remove: ['npm'] })).toContain('"Npm"');
    expect(capitalProblem(message('npm is gone.'), { names: [] })).toContain('"Npm"');
    expect(capitalProblem(message('old page is gone.'), { ignore: ['old page'] })).toBeNull();
  });
});

describe('more kinds of code in codeProblem', () => {
  const kinds = {
    constants: 'APP_ENV',
    snakeCase: 'created_at',
    camelCase: 'userId',
    html: '<button>',
    operators: '&&',
    scopedPackages: '@commitlint/cli',
    shortFlags: '-S',
    addresses: '127.0.0.1',
    tools: 'npm install',
  };

  it('are off until they are asked for, each by itself or all at once', () => {
    for (const [kind, code] of Object.entries(kinds)) {
      const subject = `keep ${code} in script`;

      expect(codeProblem(subject, ''), kind).toBeNull();
      expect(codeProblem(subject, '', { [kind]: true }), kind).toContain(`\`${code}\``);
      expect(codeProblem(subject, '', { more: true }), kind).toContain(`\`${code}\``);
      expect(codeProblem(subject, '', { more: true, [kind]: false }), kind).toBeNull();
      expect(codeProblem(`keep "${code}" and \`${code}\``, '', { more: true }), kind).toBeNull();
    }
  });

  it('shows the code as it stands in the text', () => {
    expect(codeProblem('close menu', 'It has <a href="/x"> in it.', { more: true, paths: false })).toContain(
      '`<a href="/x">`',
    );
  });

  it('leave names, versions, and addresses of the web alone', () => {
    for (const text of [
      'open on iPhone, iPad, macOS, tvOS, and eBay',
      'support npm, git, and Composer',
      'show A/B test & more, or R&D',
      'see https://example.com/user_id/userId?x=APP_ENV',
      'bump app to 10.0.0.1',
      'mail ada@example.com from a well-known non-S host',
      'It closes.\n\nCo-authored-by: userId <user_id@example.com>',
      'really?? yes',
    ]) {
      expect(codeProblem('close menu', text, { more: true }), text).toBeNull();
    }
  });
});

describe('commaProblem', () => {
  it('asks for the comma before the last item', () => {
    expect(commaProblem('fix: align menu, cards and footer')).toContain('Write "cards, and footer"');
    expect(commaProblem('fix: keep menu\n\nIt closed after a tap, a scroll\nor a swipe.')).toContain(
      'Write "a scroll, or a"',
    );
    expect(commaProblem('docs: explain `a`, `b` and `c`')).toContain('Write "`b`, and `c`"');
    expect(commaProblem('In admin, menus, cards and tables line up.')).toContain('"cards, and tables"');
  });

  it("leaves what isn't a list, or has its comma", () => {
    for (const text of [
      'fix: align menu, cards, and footer',
      'fix: show and hide menu',
      'After login, menu and header stay.',
      'It moves the menu, which opens and closes.',
      'It has tabs, salt and pepper, and cards.',
      'They share the journal, the profit and loss and the files.',
      'feat: refresh page, add role colors and flags',
      'Games, their names and details come from code.',
      'It holds 1,000 pages and posts.',
      'It has a menu. Cards, too. Tables and lists stay.',
      '- menu, cards\n- tables and lists',
    ]) {
      expect(commaProblem(text), text).toBeNull();
    }

    expect(commaProblem('fix: link Earth, Wind and Fire', { ignore: ['Wind and Fire'] })).toBeNull();
  });
});

describe('the option `ignore`', () => {
  const footer = '\n\nBREAKING CHANGE: use /admin instead.';

  it('leaves text out of the rules about words', () => {
    expect(codeProblem('add Chart.js page', '', { extensions: ['js'], ignore: ['Chart.js'] })).toBeNull();
    expect(codeProblem('add Chart.js page and app.js', '', { ignore: ['Chart.js'] })).toContain('`app.js`');
    expect(codeProblem('go to step:two', '', { ignore: [/\bstep:\w+/] })).toBeNull();
    expect(nameProblem('add github theme', { ignore: ['github theme'] })).toBeNull();
    expect(packageProblem('drop date-fns', '', ['date-fns'], { ignore: ['date-fns'] })).toBeNull();
    expect(originProblem('fix: add cherry-pick button', { ignore: ['cherry-pick button'] })).toBeNull();
    expect(articleProblem('open The Guardian', { ignore: ['The Guardian'] })).toBeNull();
    expect(articleProblem('open the page of The Guardian', { ignore: ['The Guardian'] })).toContain(
      '"open page of The Guardian"',
    );
    expect(britishProblem('fix: link Colour Lovers', { ignore: ['Colour Lovers'] })).toBeNull();
  });

  it('matches a string as whole words', () => {
    expect(britishProblem('fix: keep colourful theme', { ignore: ['colour'] })).toContain('colourful');
  });

  it('lets files, headers, and lines pass in the other rules', () => {
    const files = [change('README.md'), change('app/version.php')];

    expect(typeProblem('docs', files)).toContain('app/version.php');
    expect(typeProblem('docs', files, { ignore: ['app/version.php'] })).toBeNull();
    expect(verbProblem('v2 of page', { ignore: [/^v\d/] })).toBeNull();
    expect(breakingProblem('feat!: move admin', 'feat!: move admin', { ignore: ['move admin'] })).toBeNull();
    expect(breakingProblem('feat!: move user', `feat!: move user${footer}`, { mark: 'never', ignore: ['x'] })).toContain('!');
    expect(firstProblem('chore: hello', { ignore: ['hello'] })).toBeNull();
    expect(releaseProblem('build', 'release 1.4.0', { ignore: ['1.4.0'] })).toBeNull();
    expect(versionProblem('build', 'update schema to 2', { ignore: ['schema'] })).toBeNull();
    expect(revertProblem('revert', 'revert: old header', { ignore: ['old header'] })).toBeNull();

    const credits = 'feat: a\n\nCo-authored-by: Codex One <a@example.com>\nAssisted-by: ChatGPT';

    expect(creditProblem(credits, { ignore: ['Codex One'] })).toContain('ChatGPT');
    expect(creditProblem(credits, { ignore: ['Codex One', 'ChatGPT'] })).toBeNull();
  });
});

describe('files and paths in codeProblem', () => {
  it('finds files named without their extension', () => {
    expect(codeProblem('update README', '')).toContain('Write `README.md`, not "README"');
    expect(codeProblem('update readme and docs', '')).toContain('`README.md`');
    expect(codeProblem('add dates to CHANGELOG', '')).toContain('`CHANGELOG.md`');
    expect(codeProblem('slim Dockerfile', '')).toContain('`Dockerfile`');
    expect(codeProblem('update `README.md`', '')).toBeNull();
    expect(codeProblem('show license and contributing guide', '')).toBeNull();
    expect(codeProblem('update README.md', '')).toContain('Write `README.md`, not "README.md"');
    expect(codeProblem('update CONTRIBUTING', '')).toContain('`CONTRIBUTING.md`');
    expect(codeProblem('add CODE_OF_CONDUCT', '')).toContain('`CODE_OF_CONDUCT.md`');
    expect(codeProblem('add LICENSE', '')).toContain('`LICENSE`');
    expect(codeProblem('update `README`', '')).toContain('Write `README.md`, not `README`');
    expect(codeProblem('update `CHANGELOG`', '')).toContain('`CHANGELOG.md`');
    expect(codeProblem('show changelog on page', 'Changelog entries have dates.')).toBeNull();
    expect(codeProblem('update `README`', '', { ignore: ['README'] })).toBeNull();
    expect(codeProblem('update `README`', '', { names: false })).toBeNull();
    expect(codeProblem('add `LICENSE` and `LICENSE.md`', '')).toBeNull();

    const names = { NEWS: 'NEWS.md', LICENSE: 'LICENSE.md', Makefile: /** @type {const} */ (false) };

    expect(codeProblem('update NEWS', '', { names })).toContain('`NEWS.md`');
    expect(codeProblem('update LICENSE', '', { names })).toContain('`LICENSE.md`');
    expect(codeProblem('update readme', '', { names })).toContain('`README.md`');
    expect(codeProblem('update Makefile', '', { names })).toBeNull();
    expect(codeProblem('update readme', '', { ignore: ['readme'] })).toBeNull();
  });

  it('finds paths', () => {
    expect(codeProblem('move src/checks.js away', '')).toContain('`src/checks.js`');
    expect(codeProblem('clean up src/ first', '')).toContain('`src/`');
    expect(codeProblem('move admin to /admin.', '')).toContain('Write `/admin`, not "/admin"');
    expect(codeProblem('read ~/.config first', '')).toContain('`~/.config`');
    expect(codeProblem('keep layout', 'See https://example.com/a/b for more.')).toBeNull();
  });
});

describe('plainProblem', () => {
  it('wants the version alone', () => {
    expect(plainProblem('bump `vite` to v7.1.0')).toContain('"7.1.0", not "v7.1.0"');
    expect(plainProblem('bump `vite` to ^7.1.0')).toContain('"7.1.0", not "^7.1.0"');
    expect(plainProblem('downgrade `vite` to ~6.3')).toContain('"6.3"');
    expect(plainProblem('release v1.4.0')).toContain('"1.4.0", not "v1.4.0"');
    expect(plainProblem('bump `vite` to 7.1.0')).toBeNull();
    expect(plainProblem('move client to v2 of API')).toBeNull();
    expect(plainProblem('bump action to v4', { ignore: ['action'] })).toBeNull();
  });
});

describe('backticks and old versions in plainProblem', () => {
  it('wants a version without backticks, and without the old one', () => {
    expect(plainProblem('bump `vite` to `7.1.0`')).toContain('"7.1.0", not "`7.1.0`"');
    expect(plainProblem('release `1.4.0`')).toContain('"1.4.0"');
    expect(plainProblem('bump `vite` from 6.3.0 to 7.1.0')).toBe('leave out the old version: "bump `vite` to 7.1.0"');
    expect(plainProblem('set `version` to `1.0.0`')).toBeNull();
    expect(plainProblem('update login from 5 clicks to 3')).toBeNull();
    expect(plainProblem('bump `vite` to `7.1.0`', { backticks: true })).toBeNull();
    expect(plainProblem('bump `vite` from 6.3.0 to 7.1.0', { old: true })).toBeNull();
  });
});

describe('matchProblem', () => {
  it('wants the version of the project', () => {
    expect(matchProblem('release 1.4.0', ['1.4.0'])).toBeNull();
    expect(matchProblem('release v1.4.0', ['1.4.0'])).toBeNull();
    expect(matchProblem('release 1.4.0', ['1.3.0'])).toContain('releases 1.4.0, but the version in the project is 1.3.0');
    expect(matchProblem('release 1.4.0', [])).toBeNull();
    expect(matchProblem('release lock after timeout', ['1.3.0'])).toBeNull();
    expect(matchProblem('release 1.4.0', ['1.3.0'], { ignore: ['1.4.0'] })).toBeNull();
  });
});

describe('pairProblem', () => {
  it('finds a type and a verb that disagree', () => {
    expect(pairProblem('feat', 'fix login')).toContain('Use "fix"');
    expect(pairProblem('fix', 'refactor user model')).toContain('Use "refactor"');
    expect(pairProblem('feat', 'bump `vite` to 7.1.0')).toContain('Use "build"');
    expect(pairProblem('fix', 'fix login')).toBeNull();
    expect(pairProblem('fix', 'add missing guard')).toBeNull();
    expect(pairProblem('test', 'fix flaky check')).toBeNull();
    expect(pairProblem('docs', 'fix typo')).toBeNull();
  });

  it('takes other verbs and types', () => {
    expect(pairProblem('fix', 'introduce cache', { add: { introduce: 'feat' } })).toContain('Use "feat"');
    expect(pairProblem('test', 'fix check', { free: [] })).toContain('Use "fix"');
    expect(pairProblem('feat', 'fix login', { verbs: {} })).toBeNull();
    expect(pairProblem('feat', 'fix menu to top', { ignore: ['fix menu'] })).toBeNull();
  });
});

describe('changeProblem', () => {
  it('finds a second change', () => {
    expect(changeProblem('close menu after click and add search')).toContain('"and add"');
    expect(changeProblem('bump `vite` and remove `husky`')).toContain('"and remove"');
    expect(changeProblem('show and hide menu')).toBeNull();
    expect(changeProblem('add search and filter')).toBeNull();
    expect(changeProblem('show name and email')).toBeNull();
    expect(changeProblem('add "cut and move" button', { ignore: ['cut and move'] })).toBeNull();
    expect(changeProblem('close menu and add search', { remove: ['add'] })).toBeNull();
  });
});
