// These tests run the rules as commitlint does: through the presets and in a real repository.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import lint from '@commitlint/lint';
import load from '@commitlint/load';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import preset from '../src/config.js';
import { changedFiles, isFirstCommit, rules } from '../src/index.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
let repo = '';
let first = '';
const cwd = process.cwd();

/** @param {string[]} args */
const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' });

/** @param {string} path @param {string} [content] */
const write = (path, content = 'content\n') => {
  mkdirSync(dirname(join(repo, path)), { recursive: true });
  writeFileSync(join(repo, path), content);
};

/**
 * Returns the names of the rules that report an error for a message.
 *
 * @param {string} message
 * @param {any} config A commitlint configuration.
 */
const errors = async (message, config) => {
  const loaded = await load(config, { cwd: repo });
  const report = await lint(message, loaded.rules, {
    plugins: loaded.plugins,
    parserOpts: /** @type {any} */ (loaded.parserPreset)?.parserOpts,
  });

  return report.errors.map((error) => error.name);
};

/**
 * Returns the names of the rules that give a warning for a message.
 *
 * @param {string} message
 * @param {any} config A commitlint configuration.
 */
const warnings = async (message, config) => {
  const loaded = await load(config, { cwd: repo });

  return (await lint(message, loaded.rules, { plugins: loaded.plugins })).warnings.map((warning) => warning.name);
};

beforeAll(() => {
  repo = mkdtempSync(join(tmpdir(), 'radar-'));
  git('init', '-q');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  git('config', 'commit.gpgsign', 'false');
  write('README.md');
  write('app/Models/Post.php');
  git('add', '.');
  git('commit', '-q', '-m', 'initial commit');
  first = git('rev-parse', 'HEAD').trim();
  process.chdir(repo);
});

afterEach(() => {
  git('reset', '-q', '--hard', first);
  git('clean', '-qfd');
  delete process.env.COMMIT_FILES;
  delete process.env.COMMIT_REF;
  delete process.env.COMMIT_SKIP;
});

/** Makes a second commit, which changes the model and adds notes. */
const commitWork = () => {
  write('app/Models/Post.php', 'changed\n');
  write('notes.txt');
  git('add', '.');
  git('commit', '-q', '-m', 'work');
};

afterAll(() => {
  process.chdir(cwd);
  rmSync(repo, { recursive: true, force: true });
});

describe('changedFiles', () => {
  it('reads the staged files first', () => {
    write('README.md', 'changed\n');
    write('app/Models/Post.php', 'changed\n');
    git('add', 'README.md');

    expect(changedFiles(repo).map((file) => file.path)).toEqual(['README.md']);
  });

  it('reads COMMIT_FILES, then the working tree, before anything is staged', () => {
    write('README.md', 'changed\n');
    write('notes.txt');

    expect(changedFiles(repo).map((file) => file.path)).toEqual(['README.md', 'notes.txt']);
    expect(changedFiles(repo).find((file) => file.path === 'notes.txt')?.diff).toBe('+new file');

    process.env.COMMIT_FILES = 'README.md';
    expect(changedFiles(repo).map((file) => file.path)).toEqual(['README.md']);
  });

  it('reads the commit named in COMMIT_REF before anything else', () => {
    commitWork();
    write('README.md', 'staged\n');
    git('add', 'README.md');
    process.env.COMMIT_FILES = 'README.md';
    process.env.COMMIT_REF = 'HEAD';

    const files = changedFiles(repo);

    expect(files.map((file) => file.path)).toEqual(['app/Models/Post.php', 'notes.txt']);
    expect(files[0]?.diff).toContain('+changed');
  });

  it('refuses a COMMIT_REF that names no commit', () => {
    process.env.COMMIT_REF = 'no-such-commit';

    expect(() => changedFiles(repo)).toThrow('COMMIT_REF names no commit: no-such-commit');
  });

  it('finds nothing outside a repository', () => {
    expect(changedFiles(tmpdir())).toEqual([]);
  });
});

describe('isFirstCommit', () => {
  it('tells a repository without commits from one with them, and from no repository', () => {
    const fresh = mkdtempSync(join(tmpdir(), 'radar-fresh-'));

    try {
      execFileSync('git', ['init', '-q'], { cwd: fresh });

      expect(isFirstCommit(fresh)).toBe(true);
      expect(isFirstCommit(repo)).toBe(false);
      expect(isFirstCommit(tmpdir())).toBe(false);

      commitWork();
      process.env.COMMIT_REF = first;
      expect(isFirstCommit(repo)).toBe(true);
      process.env.COMMIT_REF = 'HEAD';
      expect(isFirstCommit(repo)).toBe(false);
    } finally {
      rmSync(fresh, { recursive: true, force: true });
    }
  });
});

describe('the presets', () => {
  const config = { extends: [join(root, 'src/config.js')] };
  const strict = { extends: [join(root, 'src/config-strict.js')] };

  it('pass any type for the first commit, which adds everything', async () => {
    const fresh = mkdtempSync(join(tmpdir(), 'radar-fresh-'));

    try {
      execFileSync('git', ['init', '-q'], { cwd: fresh });
      mkdirSync(join(fresh, 'app'));
      writeFileSync(join(fresh, 'app/Post.php'), 'content\n');
      execFileSync('git', ['add', '.'], { cwd: fresh });
      process.chdir(fresh);

      expect(await errors('chore: initial commit', config)).toEqual([]);
      expect(await errors('docs: initial commit', config)).toEqual([]);
      expect(await errors('chore: init', strict)).toEqual([]);
      expect(await errors('chore: initial commit', strict)).toEqual(['first-commit']);

      const own = { ...strict, rules: { 'first-commit': [2, 'always', { headers: ['feat: first light'] }] } };

      expect(await errors('feat: first light', own)).toEqual([]);
      expect(await errors('chore: init', own)).toEqual(['first-commit']);
    } finally {
      process.chdir(repo);
      rmSync(fresh, { recursive: true, force: true });
    }
  });

  it('pass a message that keeps every rule', async () => {
    write('app/Models/Post.php', 'changed\n');
    git('add', '.');

    expect(await errors('fix: keep `Post::query` on PostgreSQL', config)).toEqual([]);
    expect(await errors('fix: keep `Post::query` on PostgreSQL', strict)).toEqual([]);
  });

  it('report each rule by its name', async () => {
    write('README.md', 'changed\n');
    git('add', '.');

    expect(await errors('feat: add page', config)).toEqual(['type-fits-files']);
    expect(await errors('docs: the readme', config)).toEqual(
      expect.arrayContaining(['subject-starts-with-verb', 'subject-no-articles']),
    );
    expect(await errors('docs: update postgres notes', config)).toEqual(['names-spelled-by-makers']);
    expect(await errors('docs: explain README.md', config)).toEqual(['code-in-backticks']);
    expect(await errors('docs: cherry-pick notes', config)).toEqual(
      expect.arrayContaining(['subject-starts-with-verb', 'no-change-origin']),
    );
    expect(await errors('docs!: update notes', config)).toEqual(['breaking-change-footer']);
    expect(await errors('docs: update colour notes', config)).toEqual(['american-english']);
  });

  it('take options in the rule value', async () => {
    write('README.md', 'changed\n');
    git('add', '.');

    const options = {
      ...config,
      rules: {
        'subject-starts-with-verb': [2, 'always', { add: ['reword'] }],
        'type-fits-files': [2, 'always', { docs: ['**/*.txt'] }],
      },
    };

    expect(await errors('docs: reword notes', options)).toEqual(['type-fits-files']);
  });

  it('let a rule be turned off', async () => {
    expect(await errors('docs: the notes', { ...config, rules: { 'subject-no-articles': [0] } })).toEqual([
      'subject-starts-with-verb',
    ]);
  });

  it('keep the form of the message in the strict preset', async () => {
    expect(await errors('docs(readme): update notes', strict)).toEqual([]);
    expect(await warnings('docs(readme): update notes', strict)).toEqual(['scope-empty']);
    expect(await errors('docs: update notes on every single page of whole site', strict)).toEqual([
      'header-length',
    ]);
    expect(await errors(`docs: update ${'x'.repeat(38)} (#12)`, strict)).toEqual(['header-length']);
    expect(await errors(`docs: update ${'x'.repeat(37)} (#12)`, strict)).toEqual([]);
  });

  it('turn the house rules on in the strict preset only', async () => {
    write('package.json', '{"devDependencies": {"vitest": "*"}}\n');
    git('add', '.');

    for (const [message, rule] of [
      ['build: release 1.4.0', 'release-type'],
      ['build: update `vite` to 7.1.0', 'version-verb'],
      ['revert: add header', 'revert-names-commit'],
      ['build: drop old tool\n\nIt does not run.', 'writing-style'],
      ['build: bump vitest to 5.1.2', 'packages-in-backticks'],
      ['build: bump `vite` to 7.1.0\n\nCo-authored-by: Claude <noreply@anthropic.com>', 'no-agent-credit'],
    ]) {
      expect(await errors(message ?? '', config)).toEqual([]);
      expect(await errors(message ?? '', strict)).toEqual([rule]);
      expect(await errors(message ?? '', { ...strict, rules: { [rule ?? '']: [0] } })).toEqual([]);
    }

    expect(await errors('revert: add header\n\nRefs: 76a0823', strict)).toEqual([]);
    expect(await warnings('build: drop lint, test and build tools', strict)).toEqual(['serial-comma']);
    expect(await warnings('build: drop lint, test and build tools', config)).toEqual([]);
  });

  it('change nothing for the general preset with the new house rules', async () => {
    write('app/Models/Post.php', 'changed\n');
    git('add', '.');

    for (const [message, rule] of [
      ['fix: close shop at 3pm', 'writing-style'],
      ['fix: open shop 10:00 AM-2:00 PM', 'writing-style'],
      ['fix: close shop at 12:00 PM', 'writing-style'],
      ['fix: keep posts since Sept 2026', 'writing-style'],
      ['fix: close menu\n\nIt *never* closed, i.e. it stayed.', 'writing-style'],
      ['fix: close “Send” menu', 'writing-style'],
      ['fix: read APP_ENV once', 'code-in-backticks'],
      ['fix: close menu\n\nCloses #12', 'issue-footer'],
      ['fix: close menu after click on small phones in admin', 'header-length'],
    ]) {
      expect(await errors(message ?? '', config), message).toEqual([]);
      expect(await warnings(message ?? '', config), message).toEqual([]);
      expect(await errors(message ?? '', strict), message).toEqual([rule]);
    }

    expect(await warnings('fix: close menu after 3 clicks', strict)).toEqual(['numbers-in-words']);
    expect(await warnings('fix: close menu after 3 clicks', config)).toEqual([]);

    const breaking = 'feat: move admin\n\nBREAKING CHANGE: the admin has a new address.';

    expect(await errors(breaking, strict)).toEqual([]);
    expect(await warnings(breaking, strict)).toEqual(['breaking-change-capital']);
    expect(await warnings(breaking, config)).toEqual([]);
    expect(await warnings(breaking.replace('the admin', 'The admin'), strict)).toEqual([]);
  });

  it('leave web addresses alone', async () => {
    write('app/Models/Post.php', 'changed\n');
    git('add', '.');

    const own = { rules: { 'names-spelled-by-makers': [2, 'always', { add: ['Bluesky'] }] } };

    for (const preset of [config, strict, { ...config, ...own }, { ...strict, ...own }]) {
      expect(await errors('fix: close menu\n\nSee https://github.com/a and http://b.example.', preset)).toEqual([]);
      expect(await errors('fix: send visitors to https', preset)).toEqual(['names-spelled-by-makers']);
    }
  });

  it('leave the spelling of a scope alone', async () => {
    write('app/Models/Post.php', 'changed\n');
    git('add', '.');

    for (const preset of [config, strict]) {
      expect(await errors('fix(ui): close menu', preset)).toEqual([]);
      expect(await errors('fix(ui): close menu of ui', preset)).toEqual(['names-spelled-by-makers']);
    }
  });

  it('take a release with the number of its pull request for a release', async () => {
    for (const version of ['1.4.0', '1.5.0-beta.1']) {
      write('app/Models/Post.php', `${version}\n`);
      write('package.json', `{"version": "${version}"}\n`);
      git('add', '.');

      for (const preset of [config, strict]) {
        expect(await errors(`chore: release ${version} (#12)`, preset)).toEqual([]);
        expect(await errors(`chore(ui): release ${version} (#12)`, preset)).toEqual([]);
      }

      expect(await errors('chore: release 1.6.0 (#12)', strict)).toEqual(['release-matches-version']);
      expect(await errors(`build: release ${version} (#12)`, strict)).toEqual(['release-type']);
      expect(await errors(`build: release ${version} (#12)`, config)).toEqual([]);
    }

    expect(await errors('chore: rename post (#12)', config)).toEqual(['type-fits-files']);
  });

  it('let every rule of the plugin be turned off', async () => {
    const off = Object.fromEntries(Object.keys(rules).map((rule) => [rule, [0]]));
    write('README.md', 'changed\n');
    git('add', '.');

    expect(Object.keys(preset.rules).sort()).toEqual(Object.keys(rules).sort());
    expect(
      await errors('feat!: the colour of postgres in README.md, cherry-picked', { ...config, rules: off }),
    ).toEqual([]);
  });

  it('skip the rules named in COMMIT_SKIP, for one message', async () => {
    write('README.md', 'changed\n');
    git('add', '.');

    const message = 'feat: show the robots.txt';

    expect((await errors(message, config)).sort()).toEqual(['code-in-backticks', 'subject-no-articles', 'type-fits-files']);
    process.env.COMMIT_SKIP = 'code-in-backticks, type-fits-files';
    expect(await errors(message, config)).toEqual(['subject-no-articles']);
    process.env.COMMIT_SKIP = 'all';
    expect(await errors(message, config)).toEqual([]);
    process.env.COMMIT_SKIP = 'code-in-backtick';
    await expect(errors(message, config)).rejects.toThrow('COMMIT_SKIP names no rule: code-in-backtick');
  });

  it('let a release change the code that carries the version', async () => {
    write('app/Models/Post.php', 'changed\n');
    git('add', '.');

    expect(await errors('chore: release 1.4.0', strict)).toEqual([]);
    expect(await errors('chore: rename post', strict)).toEqual(['type-fits-files']);
  });

  it('check unstaged work named in COMMIT_FILES', async () => {
    write('app/Models/Post.php', 'changed\n');
    process.env.COMMIT_FILES = 'app/Models/Post.php';

    expect(await errors('docs: update notes', config)).toEqual(['type-fits-files']);
  });

  it('check a commit already made, named in COMMIT_REF', async () => {
    commitWork();
    process.env.COMMIT_REF = 'HEAD';

    expect(await errors('docs: update notes', config)).toEqual(['type-fits-files']);
    expect(await errors('feat: add notes to posts', config)).toEqual([]);

    process.env.COMMIT_REF = first;
    expect(await errors('docs: initial commit', config)).toEqual([]);
  });
});
