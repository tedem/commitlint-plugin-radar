// The whole house style: every rule of the plugin, plus the form of the message. A warning for a
// scope, a header of at most 50 characters, and a body wrapped like Git's own messages.
import config from './config.js';

export default {
  ...config,
  rules: {
    ...config.rules,
    // `more` also finds the kinds of code that the general preset leaves alone, such as `APP_ENV`.
    'code-in-backticks': [2, 'always', { more: true }],
    'packages-in-backticks': [2, 'always'],
    'writing-style': [2, 'always'],
    // A guess from the words alone, so it only warns.
    'serial-comma': [1, 'always'],
    // The words alone don't always show what a number belongs to, so this rule only warns.
    'numbers-in-words': [1, 'always'],
    'issue-footer': [2, 'always'],
    // The words alone don't show whether a sentence follows, or a phrase, which starts in
    // lowercase, so this rule only warns.
    'breaking-change-capital': [1, 'always'],
    'first-commit': [2, 'always'],
    'release-type': [2, 'always'],
    'release-matches-version': [2, 'always'],
    'version-verb': [2, 'always'],
    'plain-version': [2, 'always'],
    'type-fits-verb': [2, 'always'],
    // A guess from the words alone, so it only warns.
    'one-change': [1, 'always'],
    'revert-names-commit': [2, 'always'],
    'no-agent-credit': [2, 'always'],
    'type-enum': [
      2,
      'always',
      ['feat', 'fix', 'refactor', 'perf', 'docs', 'test', 'style', 'build', 'ci', 'chore', 'revert'],
    ],
    'scope-empty': [1, 'always'],
    // `header-length` replaces commitlint's own `header-max-length`, which would also count the
    // "(#12)" of a squash merge.
    'header-length': [2, 'always', { max: 50 }],
    'header-max-length': [0],
    'body-leading-blank': [2, 'always'],
    'footer-leading-blank': [2, 'always'],
    'body-max-line-length': [2, 'always', 72],
  },
};
