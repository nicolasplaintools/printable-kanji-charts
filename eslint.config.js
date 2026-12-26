import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import sonarjs from 'eslint-plugin-sonarjs';

// A module that imports many others is usually doing many jobs: the import count is a cheap proxy for that.
const maxImports = {
  meta: { type: 'suggestion', schema: [{ type: 'object', properties: { max: { type: 'integer' } } }],
    messages: { many: 'This module imports {{count}} others (max {{max}}); it probably does too many jobs.' } },
  create(context) {
    const max = context.options[0]?.max ?? 15;
    const sources = new Set();
    return {
      ImportDeclaration(node) {
        sources.add(node.source.value);
      },
      'Program:exit'(node) {
        if (sources.size > max) {
          context.report({ node, messageId: 'many', data: { count: sources.size, max } });
        }
      },
    };
  },
};

// the words kept as constants (src/assets/words.js), and the property names they are stored under
const WORDS_FILE = 'src/assets/words.js';
const WORD_PROPS = 'layout|paper|part|group';
const WORDS = ['grid', 'table', 'a4', 'letter', 'all', 'jlpt', 'joyo', 'grade'];
const wordRules = () => {
  const value = `Literal[value=/^(${WORDS.join('|')})$/]`;
  const message = `Use the constant from ${WORDS_FILE}.`;
  return [
    { selector: `BinaryExpression[operator=/^[!=]==$/] > ${value}`, message },
    { selector: `Property[key.name=/^(${WORD_PROPS})$/] > ${value}`, message },
  ];
};

export default tseslint.config(
  { ignores: ['dist/', 'data/', 'node_modules/', '.dependency-cruiser.cjs'] },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  sonarjs.configs.recommended,
  {
    // every sonarjs finding fails the build
    rules: Object.fromEntries(Object.entries(sonarjs.configs.recommended.rules ?? {})
      .filter(([, level]) => level !== 'off' && level !== 0)
      .map(([r]) => [r, 'error'])),
  },
  {
    plugins: { local: { rules: { 'max-imports': maxImports } } },
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      // code lines: blank lines and comments do not count, and one-statement-per-line braces make files longer
      'max-lines': ['error', { max: 400, skipBlankLines: true, skipComments: true }],
      'max-len': ['error', { code: 120, ignoreUrls: true }],
      'max-classes-per-file': ['error', 1],
      curly: ['error', 'all'], // a branch body always has braces
      indent: ['error', 2, { SwitchCase: 1, ignoredNodes: ['TemplateLiteral *'] }],
      'no-trailing-spaces': 'error',
      'brace-style': ['error', 'stroustrup'], // a block's statements always sit on their own indented lines
      // code-smell checks all fail the build
      complexity: ['error', 10],
      'max-depth': ['error', 3],
      'max-params': ['error', 4],
      'max-lines-per-function': ['error', { max: 50, skipBlankLines: true, skipComments: true }],
      '@typescript-eslint/no-unnecessary-condition': 'error',
      '@typescript-eslint/no-deprecated': 'error',
      '@typescript-eslint/no-dynamic-delete': 'error',
      'sonarjs/no-nested-conditional': 'off', // too stylistic for this code base
      'sonarjs/deprecation': 'off', // same check as @typescript-eslint/no-deprecated
      'no-undef': 'off', // TypeScript (checkJs) already reports unknown names
      'local/max-imports': ['error', { max: 15 }],
    },
  },
  {
    // option and list words are compared and stored through the constants of src/assets/words.js
    files: ['src/**/*.js', 'scripts/**/*.js'],
    ignores: ['src/assets/sheets.js'],
    rules: { 'no-restricted-syntax': ['error', ...wordRules()] },
  },
  {
    // named constants instead of bare numbers (0, 1, 2 and -1 are allowed); tests keep their literals
    files: ['src/**/*.js', 'scripts/**/*.js', 'site.config.js'],
    ignores: ['src/assets/sheets.js'],
    rules: {
      '@typescript-eslint/no-magic-numbers': ['error', {
        ignore: [-1, 0, 1, 2], ignoreArrayIndexes: true, ignoreDefaultValues: true, ignoreEnums: true,
      }],
    },
  },
  {
    // the page templates are HTML in template literals; wrapping a line would change the page
    files: ['src/templates/**/*.js'],
    rules: { 'max-len': ['error', { code: 120, ignoreUrls: true, ignoreTemplateLiterals: true }] },
  },
  {
    // node:test's test() returns a promise that the runner itself awaits
    files: ['tests/**/*.js'],
    rules: { '@typescript-eslint/no-floating-promises': 'off' },
  },
  { files: ['eslint.config.js'], ...tseslint.configs.disableTypeChecked },
);
