import type { Plugin } from './index.js';

/** A commitlint configuration with a switch for each rule of this plugin. */
declare const config: {
  extends: string[];
  plugins: Plugin[];
  rules: Record<string, [0 | 1 | 2, ('always' | 'never')?, unknown?]>;
};

export default config;
