// These tests read packages and versions from the files of each package manager.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { packageNames, packagesIn, projectVersions, versionIn } from '../src/index.js';

describe('packagesIn', () => {
  it('reads npm, pnpm, Yarn, and Bun', () => {
    const text = JSON.stringify({
      name: '@me/site',
      dependencies: { vite: '^7.1.0' },
      devDependencies: { '@types/node': '*' },
      peerDependencies: { react: '>=19' },
      optionalDependencies: { fsevents: '*' },
    });

    expect(packagesIn('apps/web/package.json', text)).toEqual(['@me/site', 'vite', '@types/node', 'react', 'fsevents']);
  });

  it('reads Composer, without PHP itself', () => {
    const text = '{"require": {"php": "^8.4", "laravel/framework": "^13.0"}, "require-dev": {"laravel/pint": "*"}}';

    expect(packagesIn('composer.json', text)).toEqual(['laravel/framework', 'laravel/pint']);
  });

  it('reads pip', () => {
    const text = '# web\nDjango>=5.0\npsycopg[binary]==3.2  # database\n-r base.txt\n\nscikit-learn ; python_version > "3.12"\n';

    expect(packagesIn('requirements-dev.txt', text)).toEqual(['Django', 'psycopg', 'scikit-learn']);
  });

  it('reads the Python project file', () => {
    const text = `[project]
name = "site"
keywords = ["web"]
dependencies = [
  "django>=5.0",
  "psycopg[binary]>=3.2", # "not-this"
  "httpx",
]

[project.optional-dependencies]
docs = ["mkdocs-material"]

[dependency-groups]
dev = ["pytest>=8", "ruff"]

[tool.poetry.dependencies]
python = "^3.12"
requests = "^2.32"

[tool.poetry.group.dev.dependencies]
black = "^25.0"

[tool.ruff]
line-length = 100
`;

    expect(packagesIn('pyproject.toml', text)).toEqual([
      'django',
      'psycopg',
      'httpx',
      'mkdocs-material',
      'pytest',
      'ruff',
      'requests',
      'black',
    ]);
    expect(packagesIn('pyproject.toml', '[project]\ndependencies = ["httpx", "rich"]\n')).toEqual(['httpx', 'rich']);
  });

  it('reads Cargo', () => {
    const text = `[package]
name = "tool"

[dependencies]
serde = { version = "1", features = ["derive"] }
tokio-util = "0.7"

[dev-dependencies]
insta = "1"

[target.'cfg(unix)'.dependencies]
nix = "0.30"

[dependencies.clap]
version = "4"
`;

    expect(packagesIn('Cargo.toml', text)).toEqual(['serde', 'tokio-util', 'insta', 'nix', 'clap']);
  });

  it('reads Bundler, Go, Dart, and Mix', () => {
    expect(packagesIn('Gemfile', "source 'https://rubygems.org'\ngem 'rails', '~> 8.0'\n  gem \"rspec-rails\"\n")).toEqual([
      'rails',
      'rspec-rails',
    ]);
    expect(
      packagesIn(
        'go.mod',
        'module example.com/site\n\ngo 1.25\n\nrequire github.com/a/b v1.2.3\nrequire (\n\tgolang.org/x/net v0.40.0 // indirect\n)\n',
      ),
    ).toEqual(['github.com/a/b', 'golang.org/x/net']);
    expect(
      packagesIn(
        'pubspec.yaml',
        'name: site\ndependencies:\n  flutter:\n    sdk: flutter\n  http: ^1.2.0\n\ndev_dependencies:\n  lints: ^5.0.0\nflutter:\n  uses-material-design: true\n',
      ),
    ).toEqual(['flutter', 'http', 'lints']);
    expect(packagesIn('mix.exs', '[{:phoenix, "~> 1.8"}, {:ecto, github: "elixir-ecto/ecto"}]')).toEqual([
      'phoenix',
      'ecto',
    ]);
  });

  it("finds nothing in a broken file, or one it doesn't know", () => {
    expect(packagesIn('package.json', '{"dependencies": ')).toEqual([]);
    expect(packagesIn('package.json', 'null')).toEqual([]);
    expect(packagesIn('notes.txt', 'vite')).toEqual([]);
  });
});

describe('packageNames', () => {
  let repo = '';
  /** @param {string[]} args */
  const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' });
  /** @param {string} path @param {string[]} names */
  const manifest = (path, ...names) =>
    writeFileSync(join(repo, path), JSON.stringify({ dependencies: Object.fromEntries(names.map((name) => [name, '*'])) }));
  const save = () => {
    git('add', '.');
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'work');
  };

  beforeEach(() => {
    repo = mkdtempSync(join(tmpdir(), 'radar-packages-'));
    git('init', '-q');
  });

  afterEach(() => {
    delete process.env.COMMIT_REF;
    rmSync(repo, { recursive: true, force: true });
  });

  it('knows the packages before and after the change', () => {
    manifest('package.json', 'left-pad');
    expect(packageNames(undefined, repo)).toEqual(['left-pad']);

    save();
    manifest('package.json', 'vite');
    expect(packageNames(undefined, repo).sort()).toEqual(['left-pad', 'vite']);
  });

  it('reads the commit named in COMMIT_REF, not the files of today', () => {
    manifest('package.json', 'old-one');
    save();
    manifest('package.json', 'new-one');
    save();
    manifest('package.json', 'not-yet');
    process.env.COMMIT_REF = 'HEAD';

    expect(packageNames(undefined, repo).sort()).toEqual(['new-one', 'old-one']);
  });

  it('reads the version the commit leaves', () => {
    /** @param {string} version */
    const release = (version) => writeFileSync(join(repo, 'package.json'), JSON.stringify({ version }));

    release('1.0.0');
    save();
    release('1.1.0');
    expect(projectVersions(undefined, repo)).toEqual(['1.1.0']);

    git('add', '.');
    release('1.2.0');
    expect(projectVersions(undefined, repo)).toEqual(['1.1.0']);

    process.env.COMMIT_REF = 'HEAD';
    expect(projectVersions(undefined, repo)).toEqual(['1.0.0']);
  });

  it('reads other files, also from a folder below the root', () => {
    mkdirSync(join(repo, 'apps'));
    manifest('package.json', 'root-one');
    manifest('apps/package.json', 'app-one');

    expect(packageNames(['apps/package.json'], join(repo, 'apps'))).toEqual(['app-one']);
    save();
    expect(packageNames(['apps/package.json'], join(repo, 'apps'))).toEqual(['app-one']);
  });
});

describe('versionIn', () => {
  it('reads the version of each kind of project', () => {
    expect(versionIn('package.json', '{"version": "1.4.0"}')).toBe('1.4.0');
    expect(versionIn('composer.json', '{"require": {}}')).toBeNull();
    expect(versionIn('Cargo.toml', '[package]\nname = "a"\nversion = "1.4.0"\n\n[dependencies.b]\nversion = "9"\n')).toBe('1.4.0');
    expect(versionIn('pyproject.toml', '[tool.x]\nversion = "9"\n[project]\nversion = "1.4.0"\n')).toBe('1.4.0');
    expect(versionIn('pubspec.yaml', 'name: a\nversion: 1.4.0+12\n')).toBe('1.4.0');
    expect(versionIn('mix.exs', 'project: [app: :a, version: "1.4.0"]')).toBe('1.4.0');
    expect(versionIn('package.json', '{')).toBeNull();
    expect(versionIn('go.mod', 'go 1.25')).toBeNull();
  });
});
