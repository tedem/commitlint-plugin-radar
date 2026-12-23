// The whole house style: every rule of the plugin, plus the form of the message. A warning for a
// scope, a header of at most 50 characters, and a body wrapped like Git's own messages.
import config from './config.js';

export default {
  ...config,
  rules: {
    ...config.rules,
    'packages-in-backticks': [2, 'always'],
    'writing-style': [2, 'always'],
    // A guess from the words alone, so it only warns.
    'serial-comma': [1, 'always'],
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
    'header-max-length': [2, 'always', 50],
    'body-leading-blank': [2, 'always'],
    'footer-leading-blank': [2, 'always'],
    'body-max-line-length': [2, 'always', 72],
  },
};
