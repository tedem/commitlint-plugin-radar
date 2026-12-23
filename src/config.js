// The rules of the plugin over `@commitlint/config-conventional`, each a switch of its own: `[2]`
// is an error, `[1]` a warning and `[0]` off. The rules at the end are matters of house style, so
// they start off; the strict preset turns them on.
import plugin from './index.js';

export default {
  extends: ['@commitlint/config-conventional'],
  plugins: [plugin],
  rules: {
    'type-fits-files': [2, 'always'],
    'subject-starts-with-verb': [2, 'always'],
    'names-spelled-by-makers': [2, 'always'],
    'code-in-backticks': [2, 'always'],
    'no-change-origin': [2, 'always'],
    'breaking-change-footer': [2, 'always'],
    'subject-no-articles': [2, 'always'],
    'american-english': [2, 'always'],

    'packages-in-backticks': [0],
    'writing-style': [0],
    'serial-comma': [0],
    'numbers-in-words': [0],
    'header-length': [0],
    'issue-footer': [0],
    'breaking-change-capital': [0],
    'first-commit': [0],
    'release-type': [0],
    'release-matches-version': [0],
    'version-verb': [0],
    'plain-version': [0],
    'type-fits-verb': [0],
    'one-change': [0],
    'revert-names-commit': [0],
    'no-agent-credit': [0],
  },
};
