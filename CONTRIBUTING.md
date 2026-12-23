# Contributing

The [shared contributing rules](https://github.com/tedem/.github/blob/main/CONTRIBUTING.md) hold here: signing, commit messages, writing style, types, branches, pull requests, and releases. This file adds only what this package needs.

## Setup

```bash
npm install
```

Run both before each commit:

- `npm test`: the tests, with Vitest
- `npm run types:check`: the type check of the JSDoc in `src/` and the types in `types/`

A new rule or option comes with tests in `test/`, its types in `types/`, and its section in `README.md`. A new rule is also listed in `src/config.js`, switched off there if it's a matter of house style, and on in `src/config-strict.js`.

## Commit messages

This package checks messages with its own rules: `commitlint.config.js` extends the strict preset and tells `type-fits-files` where this repository keeps its files. There is no Git hook yet, so check each message by hand before the commit. Name the files of the commit:

```bash
echo "fix: keep dotfiles in file names" | COMMIT_FILES="src/checks.js test/checks.test.js" npx commitlint
```

### Choosing the type

The shared rules decide. Here, "whoever uses the project" is someone whose commits the rules check:

- A new rule, option, or word in a default list (a verb, a name, or a British spelling) is `feat`: A rule accepts or refuses something it didn't before.
- A rule that passed a message it should refuse, or refused one it should pass, is `fix`. So is a default that was wrong.
- A removed or renamed rule or option is breaking, since a config has to change for it.

A verb missing from the list in `src/defaults.js` is added in the commit that first needs it.

## Releases

The release commit changes only the `version` in `package.json` and `package-lock.json`. The package on npm is published by the owner from the tagged commit; `prepublishOnly` runs the type check and the tests first:

```bash
npm publish
```
