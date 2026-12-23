// This package checks its own commits with its own rules. CONTRIBUTING.md explains them.
export default {
  extends: ['./src/config-strict.js'],
  rules: {
    // This is a JavaScript library, so its files aren't where the defaults expect those of a
    // Laravel app.
    'type-fits-files': [
      2,
      'always',
      {
        app: ['src/**', 'types/**'],
        tests: ['test/**'],
        build: ['package.json', 'package-lock.json', 'tsconfig.json'],
        ci: ['.github/workflows/**'],
        server: false,
      },
    ],
    'names-spelled-by-makers': [2, 'always', { add: ['commitlint', 'Vitest', 'Node.js'] }],
  },
};
