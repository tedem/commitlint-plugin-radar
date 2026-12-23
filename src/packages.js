// Reads the packages a project depends on, and its version, from the files of its package managers.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { MANIFESTS } from './defaults.js';
import { commitRef } from './files.js';

/**
 * Returns the first group of every match of a pattern in a text.
 *
 * @param {string} text
 * @param {RegExp} pattern It needs the flag `g`.
 */
const all = (text, pattern) => [...text.matchAll(pattern)].map((match) => match[1] ?? '');

/**
 * Returns a function that reads the names under some keys of a JSON file, and the name of the
 * project itself.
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
 * Splits a TOML file into its tables. Each has its name and all its lines.
 *
 * @param {string} text
 */
const tables = (text) =>
  `\n${text}`
    .split(/\n(?=\s*\[\[?[^\n=]+\]\]?\s*(?:#.*)?(?:\n|$))/)
    .map((part) => ({ name: part.match(/^\s*\[\[?([^\]\n]+)\]/)?.[1]?.trim() ?? '', body: part }));

/** Finds a key at the start of a line of TOML. */
const KEY = /^\s*["']?([\w.-]+)["']?\s*=/gm;

/** Finds the name of a Python requirement in quotes, before any extra, version, or marker. */
const REQUIREMENT = /["']([A-Za-z][\w.-]*)\s*(?:\[[^\]"']*\])?\s*(?:[<>=!~;@ ][^"'\n]*)?["']/g;

/**
 * The functions that find the packages in a manifest, each with the names of the files it reads.
 *
 * @type {[RegExp, (text: string) => string[]][]}
 */
const READERS = [
  // npm, pnpm, Yarn, and Bun.
  [/^package\.json$/, json(['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'])],
  // Composer. PHP itself isn't a package.
  [/^composer\.json$/, (text) => json(['require', 'require-dev'])(text).filter((name) => name !== 'php')],
  // pip.
  [/requirements.*\.txt$/, (text) => all(text, /^([A-Za-z][\w.-]*)/gm)],
  // uv, Poetry, PDM, and other Python tools.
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
 * Returns the packages named in one manifest. There are none when its kind isn't known or it can't
 * be read.
 *
 * @param {string} path
 * @param {string} text
 * @returns {string[]}
 */
export function packagesIn(path, text) {
  try {
    return READERS.find(([file]) => file.test(basename(path)))?.[1](text) ?? [];
  } catch {
    // A file in the middle of an edit may not be valid, so it says nothing about the packages.
    return [];
  }
}

/**
 * Returns functions that run Git and read files, and the root of the repository. What is missing is
 * null.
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
 * The functions that find the version of the project in a manifest, each with the names of the
 * files it reads.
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
  // What follows "+" is the number of the build and isn't part of the version.
  [/^pubspec\.ya?ml$/, (text) => text.match(/^version:\s*["']?([^\s"'+]+)/m)?.[1]],
  [/^mix\.exs$/, (text) => text.match(/\bversion:\s*"([^"]+)"/)?.[1]],
];

/**
 * Returns the version of the project in one manifest, or null when it has none.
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
 * Returns the versions of the project as the commit leaves them. They come from the commit named in
 * `COMMIT_REF`, or else from the staged files, or, before anything is staged, from the working
 * tree.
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
 * Returns the packages the project depends on, before and after the change, so that a removed one
 * is still known. With `COMMIT_REF`, they are those of that commit and of the one before it.
 *
 * @param {string[]} [manifests] Paths from the repository root.
 * @param {string} [cwd] The repository; the current directory by default.
 * @returns {string[]}
 */
export function packageNames(manifests = MANIFESTS, cwd = process.cwd()) {
  const { git, read, root } = reader(cwd);
  const ref = commitRef(cwd);
  const commits = ref === null ? ['HEAD'] : [ref, `${ref}^`];
  // One call lists the manifests that each commit has, so that only those are read.
  const found = commits.flatMap((commit) =>
    (git('-C', root, 'ls-tree', '--name-only', commit, '--', ...manifests)?.split('\n') ?? [])
      .filter(Boolean)
      .map((path) => ({ path, text: git('-C', root, 'show', `${commit}:${path}`) })),
  );
  const present = ref === null ? manifests.map((path) => ({ path, text: read(join(root, path)) })) : [];

  return [...new Set([...found, ...present].flatMap(({ path, text }) => (text === null ? [] : packagesIn(path, text))))];
}
