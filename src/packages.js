// The packages a project depends on, and its version, read from the files of its package managers.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { MANIFESTS } from './defaults.js';
import { commitRef } from './files.js';

/**
 * Every first group a pattern finds in a text.
 *
 * @param {string} text
 * @param {RegExp} pattern With the flag `g`.
 */
const all = (text, pattern) => [...text.matchAll(pattern)].map((match) => match[1] ?? '');

/**
 * The names under the keys of a JSON manifest, and the name of the project itself.
 *
 * @param {string[]} keys
 * @returns {(text: string) => string[]}
 */
const json = (keys) => (text) => {
  const manifest = JSON.parse(text);

  return [manifest.name, ...keys.flatMap((key) => Object.keys(manifest[key] ?? {}))].filter(
    (name) => typeof name === 'string',
  );
};

/**
 * The tables of a TOML file: each header and the lines under it.
 *
 * @param {string} text
 */
const tables = (text) =>
  `\n${text}`
    .split(/\n(?=\s*\[\[?[^\n=]+\]\]?\s*(?:#.*)?(?:\n|$))/)
    .map((part) => ({ name: part.match(/^\s*\[\[?([^\]\n]+)\]/)?.[1]?.trim() ?? '', body: part }));

/** A key at the start of a line of TOML. */
const KEY = /^\s*["']?([\w.-]+)["']?\s*=/gm;

/** A Python requirement in quotes: its name, before any extra, version or marker. */
const REQUIREMENT = /["']([A-Za-z][\w.-]*)\s*(?:\[[^\]"']*\])?\s*(?:[<>=!~;@ ][^"'\n]*)?["']/g;

/**
 * How to find the packages in each manifest, by the name of the file.
 *
 * @type {[RegExp, (text: string) => string[]][]}
 */
const READERS = [
  // npm, pnpm, Yarn and Bun.
  [/^package\.json$/, json(['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'])],
  // Composer. PHP itself is no package.
  [/^composer\.json$/, (text) => json(['require', 'require-dev'])(text).filter((name) => name !== 'php')],
  // pip.
  [/requirements.*\.txt$/, (text) => all(text, /^([A-Za-z][\w.-]*)/gm)],
  // uv, Poetry, PDM and other Python tools.
  [
    /^pyproject\.toml$/,
    (text) =>
      tables(text).flatMap(({ name, body }) => {
        if (/^tool\.poetry\.(.+\.)?dependencies$/.test(name)) {
          return all(body, KEY).filter((key) => key !== 'python');
        }

        if (name === 'dependency-groups' || name === 'project.optional-dependencies') {
          return all(body.replace(/#.*$/gm, ''), REQUIREMENT);
        }

        const list = name === 'project' ? body.match(/^dependencies\s*=\s*\[([\s\S]*?)^\s*\]|^dependencies\s*=\s*\[(.*)\]/m) : null;

        return list ? all((list[1] ?? list[2] ?? '').replace(/#.*$/gm, ''), REQUIREMENT) : [];
      }),
  ],
  // Cargo.
  [
    /^Cargo\.toml$/,
    (text) =>
      tables(text).flatMap(({ name, body }) => {
        const single = name.match(/(?:^|\.)(?:dev-|build-)?dependencies\.["']?([\w-]+)["']?$/)?.[1];

        return single ? [single] : /(?:^|\.)(?:dev-|build-)?dependencies$/.test(name) ? all(body, KEY) : [];
      }),
  ],
  // Bundler.
  [/^Gemfile$/, (text) => all(text, /^\s*gem\s*\(?\s*["']([\w.-]+)["']/gm)],
  // Go modules.
  [/^go\.mod$/, (text) => all(text, /^\s*(?:require\s+)?([\w-]+(?:\.[\w-]+)+(?:\/[\w.~-]+)*)\s+v\d/gm)],
  // Dart and Flutter.
  [
    /^pubspec\.ya?ml$/,
    (text) =>
      all(text, /^(?:dev_)?dependencies:[^\S\n]*((?:\n(?:[^\S\n]+.*|[^\S\n]*))*)/gm).flatMap((block) =>
        all(block, /^ {2}([\w]+):/gm),
      ),
  ],
  // Mix.
  [/^mix\.exs$/, (text) => all(text, /\{:(\w+),\s*(?:"|~|git|path|github|in_umbrella|>)/g)],
];

/**
 * The packages named in one manifest: none when its kind is not known, or it cannot be read.
 *
 * @param {string} path
 * @param {string} text
 * @returns {string[]}
 */
export function packagesIn(path, text) {
  try {
    return READERS.find(([file]) => file.test(basename(path)))?.[1](text) ?? [];
  } catch {
    // Not valid yet, in the middle of an edit: nothing to learn from it.
    return [];
  }
}

/**
 * Git and the files of a repository, where what is missing is null.
 *
 * @param {string} cwd
 */
function reader(cwd) {
  /** @param {string[]} args */
  const git = (...args) => {
    try {
      return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    } catch {
      return null;
    }
  };
  /** @param {string} path */
  const read = (path) => {
    try {
      return readFileSync(path, 'utf8');
    } catch {
      return null;
    }
  };

  return { git, read, root: git('rev-parse', '--show-toplevel')?.trim() || cwd };
}

/**
 * How to find the version of the project in each manifest, by the name of the file.
 *
 * @type {[RegExp, (text: string) => string | undefined][]}
 */
const VERSIONS = [
  [/^(package|composer)\.json$/, (text) => JSON.parse(text).version],
  [
    /^(pyproject|Cargo)\.toml$/,
    (text) =>
      tables(text)
        .filter(({ name }) => ['project', 'tool.poetry', 'package', 'workspace.package'].includes(name))
        .map(({ body }) => body.match(/^version\s*=\s*["']([^"']+)["']/m)?.[1])
        .find(Boolean),
  ],
  // What follows "+" counts the builds, and is no part of the version.
  [/^pubspec\.ya?ml$/, (text) => text.match(/^version:\s*["']?([^\s"'+]+)/m)?.[1]],
  [/^mix\.exs$/, (text) => text.match(/\bversion:\s*"([^"]+)"/)?.[1]],
];

/**
 * The version of the project in one manifest, or null when it has none.
 *
 * @param {string} path
 * @param {string} text
 * @returns {string | null}
 */
export function versionIn(path, text) {
  try {
    const version = VERSIONS.find(([file]) => file.test(basename(path)))?.[1](text);

    return typeof version === 'string' ? version : null;
  } catch {
    return null;
  }
}

/**
 * The versions of the project as the commit leaves them: in the commit named in `COMMIT_REF`;
 * else in what is staged, or, before anything is staged, in the working tree.
 *
 * @param {string[]} [manifests] Paths from the repository root.
 * @param {string} [cwd] The repository; the current directory by default.
 * @returns {string[]}
 */
export function projectVersions(manifests = MANIFESTS, cwd = process.cwd()) {
  const { git, read, root } = reader(cwd);
  const ref = commitRef(cwd);
  const staged = ref === null && (git('-C', root, 'diff', '--cached', '--name-only') ?? '') !== '';

  return manifests.flatMap((path) => {
    const text =
      ref !== null || staged ? git('-C', root, 'show', `${ref ?? ''}:${path}`) : read(join(root, path));

    return (text === null ? null : versionIn(path, text)) ?? [];
  });
}

/**
 * The packages the project depends on, before and after the change, so that a removed one is
 * still known. With `COMMIT_REF`, those of that commit and the one before it.
 *
 * @param {string[]} [manifests] Paths from the repository root.
 * @param {string} [cwd] The repository; the current directory by default.
 * @returns {string[]}
 */
export function packageNames(manifests = MANIFESTS, cwd = process.cwd()) {
  const { git, read, root } = reader(cwd);
  const ref = commitRef(cwd);
  const commits = ref === null ? ['HEAD'] : [ref, `${ref}^`];
  // One call that lists the manifests each commit has, so that only those are read.
  const found = commits.flatMap((commit) =>
    (git('-C', root, 'ls-tree', '--name-only', commit, '--', ...manifests)?.split('\n') ?? [])
      .filter(Boolean)
      .map((path) => ({ path, text: git('-C', root, 'show', `${commit}:${path}`) })),
  );
  const present = ref === null ? manifests.map((path) => ({ path, text: read(join(root, path)) })) : [];

  return [...new Set([...found, ...present].flatMap(({ path, text }) => (text === null ? [] : packagesIn(path, text))))];
}
