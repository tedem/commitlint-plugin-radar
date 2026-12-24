/** A glob (a leading `!` excludes) or a regular expression, matched against a path from the repository root. */
export type Pattern = string | RegExp;

/** The kinds of files `type-fits-files` tells apart. */
export type FileKind = 'app' | 'tests' | 'docs' | 'build' | 'ci' | 'server';

/** Where each kind of file lives. */
export type FilePatterns = Record<FileKind, Pattern[]>;

/** A file the commit changes, and its diff as `git diff` prints it. */
export interface ChangedFile {
  path: string;
  diff: string;
}

export interface TypeFitsFilesOptions extends Partial<Record<FileKind, Pattern[] | false>> {
  /** Files the rule doesn't judge. */
  ignore?: Pattern[];
  /** Patterns added to the defaults of each kind. */
  add?: Partial<Record<FileKind, Pattern[]>>;
  /**
   * Finds a changed line that is only a comment, or blank. A `docs` commit may change such lines of
   * code.
   */
  comment?: RegExp;
  /** Whether a `build` commit that changes a `build` file may change others with it. Default: `true`. */
  codeInBuild?: boolean;
}

export interface SubjectStartsWithVerbOptions {
  /** Subjects with this text in them pass. */
  ignore?: Pattern[];
  /** Replaces the default verbs. */
  verbs?: string[];
  /** Verbs added to the list. */
  add?: string[];
  /** Verbs taken out of the list. */
  remove?: string[];
  /** Whole subjects that pass without a verb. Default: `['initial commit', 'init']`. */
  subjects?: string[];
}

export interface NamesSpelledByMakersOptions {
  /** Text the rule doesn't read. */
  ignore?: Pattern[];
  /** Replaces the default names. */
  names?: string[];
  /** Names added to the list. */
  add?: string[];
  /** Names taken out of the list. */
  remove?: string[];
  /** Other ways people write a name, and the name they mean. Default: `{ postgres: 'PostgreSQL' }`. */
  aliases?: Record<string, string>;
}

/** The kinds of code `code-in-backticks` looks for, besides file names. */
export type CodeKind = 'commands' | 'calls' | 'members' | 'variables' | 'flags' | 'paths';

/** More kinds of code, each looked for only when it, or `more`, is `true`. */
export type MoreCodeKind =
  | 'constants'
  | 'snakeCase'
  | 'camelCase'
  | 'html'
  | 'operators'
  | 'scopedPackages'
  | 'shortFlags'
  | 'addresses'
  | 'tools';

/** `false` for a kind of code stops looking for it. */
export interface CodeInBackticksOptions extends Partial<Record<CodeKind | MoreCodeKind, boolean>> {
  /**
   * Whether to look for every kind of `MoreCodeKind`, except those that are `false`. Default:
   * `false`.
   */
  more?: boolean;
  /** Text the rule doesn't read. */
  ignore?: Pattern[];
  /** `false` stops looking for file names with an extension. */
  files?: boolean;
  /**
   * Files people name without their extension, and what they are called, added to the list; `false`
   * in place of a file takes a name out, and `names: false` stops looking for them.
   */
  names?: Record<string, string | false> | false;
  /** Extensions that make a word a file name; `[]` stops looking for file names. */
  extensions?: string[];
  /** Files named by their extension alone (`env` for `.env`). */
  dotfiles?: string[];
  /**
   * Replaces the patterns of every other kind (commands, calls, static members, variables, flags,
   * and paths).
   */
  patterns?: RegExp[];
  /** Patterns added to them. */
  add?: RegExp[];
}

export interface PackagesInBackticksOptions {
  /** The files that name the packages, as paths from the repository root; replaces the defaults. */
  manifests?: string[];
  /** Replaces the packages read from those files. */
  packages?: string[];
  /** Packages added to them. */
  add?: string[];
  /** Text the rule doesn't read, such as a package that passes without backticks. */
  ignore?: Pattern[];
}

export interface NoChangeOriginOptions {
  /** Text the rule doesn't read. */
  ignore?: Pattern[];
  /** Replaces the default phrases; a string matches as whole words, ignoring case. */
  phrases?: Pattern[];
  /** Phrases added to the list. */
  add?: Pattern[];
  /** Whether commit hashes are rejected. Default: `true`. */
  hashes?: boolean;
  /** Whether phrases that name an upstream project as the source are rejected too. Default: `false`. */
  upstream?: boolean;
}

export interface SubjectNoArticlesOptions {
  /** Text the rule doesn't read. */
  ignore?: Pattern[];
  /** The words to leave out. Default: `['a', 'an', 'the']`. */
  articles?: string[];
}

export interface AmericanEnglishOptions {
  /** Replaces the default British spellings. */
  patterns?: RegExp[];
  /** Spellings added to them. */
  add?: RegExp[];
  /** Text the rule doesn't read, such as a product named with a British spelling. */
  ignore?: Pattern[];
}

export interface BreakingChangeFooterOptions {
  /** Headers with this text in them pass. */
  ignore?: Pattern[];
  /** Whether "!" goes after the type as well. Default: `'optional'`. */
  mark?: 'optional' | 'required' | 'never';
}

export interface BreakingChangeCapitalOptions {
  /** Footers with this text in their first line pass. */
  ignore?: Pattern[];
  /** Replaces the names that may open a sentence in lowercase. */
  names?: string[];
  /** Names added to them. */
  add?: string[];
  /** Names taken out of them. */
  remove?: string[];
}

/** The kinds of text `writing-style` looks for. */
export type StyleKind =
  | 'timeRanges'
  | 'noon'
  | 'minutes'
  | 'days'
  | 'months'
  | 'years'
  | 'decades'
  | 'ordinals'
  | 'millions'
  | 'explanations'
  | 'unusualContractions'
  | 'quotes'
  | 'emphasis'
  | 'times'
  | 'dates'
  | 'percentages'
  | 'abbreviations'
  | 'examples'
  | 'ok'
  | 'contractions'
  | 'dashes'
  | 'ranges'
  | 'ellipses';

/** `false` for a kind of text stops looking for it. */
export interface WritingStyleOptions extends Partial<Record<StyleKind, boolean>> {
  /** Text the rule doesn't read. */
  ignore?: Pattern[];
}

export interface SerialCommaOptions {
  /** Lists with this text in their last two items pass. */
  ignore?: Pattern[];
}

export interface NumbersInWordsOptions {
  /** Text the rule doesn't read. */
  ignore?: Pattern[];
  /** `false` lets zero through nine be in figures. */
  words?: boolean;
  /** `false` lets 10 and above be in words. */
  figures?: boolean;
  /** Replaces the things that are counted, in the plural. */
  things?: string[];
  /** Things added to them. */
  add?: string[];
  /** Things taken out of them. */
  remove?: string[];
}

export interface HeaderLengthOptions {
  /** Headers with this text in them pass. */
  ignore?: Pattern[];
  /** The most characters a header may have. Default: `50`. */
  max?: number;
  /** Whether the "(#12)" that GitHub adds on a squash merge counts too. Default: `false`. */
  number?: boolean;
}

export interface IssueFooterOptions {
  /** Lines with this text in them pass. */
  ignore?: Pattern[];
  /** The word that closes an issue; `false` stops looking for it. Default: `'Closes'`. */
  closes?: string | false;
  /** The word that only points to one; `false` stops looking for it. Default: `'Refs'`. */
  refs?: string | false;
}

export interface FirstCommitOptions {
  /** Headers with this text in them pass. */
  ignore?: Pattern[];
  /** The headers the first commit may have. Default: `['chore: init']`. */
  headers?: string[];
}

export interface ReleaseTypeOptions {
  /** Subjects with this text in them pass. */
  ignore?: Pattern[];
  /** The type of a release commit. Default: `'chore'`. */
  type?: string;
}

export interface ReleaseMatchesVersionOptions {
  /** Subjects with this text in them pass. */
  ignore?: Pattern[];
  /** The files that have the version, as paths from the repository root; replaces the defaults. */
  manifests?: string[];
}

export interface PlainVersionOptions {
  /** Subjects with this text in them pass. */
  ignore?: Pattern[];
  /** Whether a version may be in backticks. Default: `false`. */
  backticks?: boolean;
  /** Whether the old version may be named too: "from 6.3.0 to 7.1.0". Default: `false`. */
  old?: boolean;
}

export interface TypeFitsVerbOptions {
  /** Subjects with this text in them pass. */
  ignore?: Pattern[];
  /** Replaces the verbs, each with the type it asks for. */
  verbs?: Record<string, string>;
  /** Verbs added to them. */
  add?: Record<string, string>;
  /**
   * Types that may go with any verb. Default: every type but `feat`, `fix`, `perf`, and `refactor`.
   */
  free?: string[];
}

export interface OneChangeOptions {
  /** Text the rule doesn't read. */
  ignore?: Pattern[];
  /** Replaces the verbs that start a second change after "and". */
  verbs?: string[];
  /** Verbs added to them. */
  add?: string[];
  /** Verbs taken out of them. */
  remove?: string[];
}

export interface VersionVerbOptions {
  /** Subjects with this text in them pass. */
  ignore?: Pattern[];
  /** The verb a new version starts with. Default: `'bump'`. */
  verb?: string;
  /** The verbs refused in its place. Default: `['update', 'upgrade']`. */
  instead?: string[];
}

export interface RevertNamesCommitOptions {
  /** Messages with this text in them pass. */
  ignore?: Pattern[];
  /** The footer that names the commit. Default: `'Refs'`. */
  token?: string;
}

export interface NoAgentCreditOptions {
  /** Lines with this text in them pass. */
  ignore?: Pattern[];
  /** Replaces the default agents; a string matches as a whole name, ignoring case. */
  agents?: Pattern[];
  /** Agents added to the list. */
  add?: Pattern[];
}

/** The options of every rule, by the name of the rule. */
export interface RuleOptions {
  'type-fits-files': TypeFitsFilesOptions;
  'subject-starts-with-verb': SubjectStartsWithVerbOptions;
  'names-spelled-by-makers': NamesSpelledByMakersOptions;
  'code-in-backticks': CodeInBackticksOptions;
  'packages-in-backticks': PackagesInBackticksOptions;
  'no-change-origin': NoChangeOriginOptions;
  'breaking-change-footer': BreakingChangeFooterOptions;
  'breaking-change-capital': BreakingChangeCapitalOptions;
  'subject-no-articles': SubjectNoArticlesOptions;
  'american-english': AmericanEnglishOptions;
  'writing-style': WritingStyleOptions;
  'serial-comma': SerialCommaOptions;
  'numbers-in-words': NumbersInWordsOptions;
  'header-length': HeaderLengthOptions;
  'issue-footer': IssueFooterOptions;
  'first-commit': FirstCommitOptions;
  'release-type': ReleaseTypeOptions;
  'release-matches-version': ReleaseMatchesVersionOptions;
  'version-verb': VersionVerbOptions;
  'plain-version': PlainVersionOptions;
  'type-fits-verb': TypeFitsVerbOptions;
  'one-change': OneChangeOptions;
  'revert-names-commit': RevertNamesCommitOptions;
  'no-agent-credit': NoAgentCreditOptions;
}

/** The parts of a parsed commit the rules read. */
export interface Commit {
  type?: string | null;
  scope?: string | null;
  header?: string | null;
  subject?: string | null;
  body?: string | null;
  raw?: string | null;
}

export type RuleOutcome = [boolean, string?];

export type Rule<O> = (commit: Commit, when?: 'always' | 'never', value?: O) => RuleOutcome;

export interface Plugin {
  rules: { [K in keyof RuleOptions]: Rule<RuleOptions[K]> };
}

declare const plugin: Plugin;
export default plugin;
export const rules: Plugin['rules'];

/** Whether `COMMIT_SKIP` names the rule, or all of them. */
export function isSkipped(rule: string): boolean;

export function typeProblem(type: string, files: ChangedFile[], options?: TypeFitsFilesOptions): string | null;
export function verbProblem(subject: string, options?: SubjectStartsWithVerbOptions): string | null;
export function nameProblem(text: string, options?: NamesSpelledByMakersOptions): string | null;
export function codeProblem(subject: string, body: string, options?: CodeInBackticksOptions): string | null;
export function packageProblem(
  subject: string,
  body: string,
  packages: string[],
  options?: PackagesInBackticksOptions,
): string | null;
export function packageNames(manifests?: string[], cwd?: string): string[];
export function packagesIn(path: string, text: string): string[];
export function projectVersions(manifests?: string[], cwd?: string): string[];
export function versionIn(path: string, text: string): string | null;
export function originProblem(text: string, options?: NoChangeOriginOptions): string | null;
export function articleProblem(subject: string, options?: SubjectNoArticlesOptions): string | null;
export function britishProblem(text: string, options?: AmericanEnglishOptions): string | null;
export function styleProblem(text: string, options?: WritingStyleOptions): string | null;
export function numberProblem(text: string, options?: NumbersInWordsOptions): string | null;
export function lengthProblem(header: string, options?: HeaderLengthOptions): string | null;
export function issueProblem(raw: string, options?: IssueFooterOptions): string | null;
export function commaProblem(text: string, options?: SerialCommaOptions): string | null;
export function breakingProblem(header: string, raw: string, options?: BreakingChangeFooterOptions): string | null;
export function capitalProblem(raw: string, options?: BreakingChangeCapitalOptions): string | null;
export function firstProblem(header: string, options?: FirstCommitOptions): string | null;
export function isRelease(subject: string): boolean;
export function releaseProblem(type: string, subject: string, options?: ReleaseTypeOptions): string | null;
export function matchProblem(subject: string, versions: string[], options?: ReleaseMatchesVersionOptions): string | null;
export function plainProblem(subject: string, options?: PlainVersionOptions): string | null;
export function pairProblem(type: string, subject: string, options?: TypeFitsVerbOptions): string | null;
export function changeProblem(subject: string, options?: OneChangeOptions): string | null;
export function versionProblem(type: string, subject: string, options?: VersionVerbOptions): string | null;
export function revertProblem(type: string, raw: string, options?: RevertNamesCommitOptions): string | null;
export function creditProblem(raw: string, options?: NoAgentCreditOptions): string | null;
export function changedFiles(cwd?: string): ChangedFile[];
export function commitRef(cwd?: string): string | null;
export function isFirstCommit(cwd?: string): boolean;
export function matcher(patterns: Pattern[]): (path: string) => boolean;
export function prose(text: string, ignore?: Pattern[]): string;

export * as defaults from './defaults.js';
