// ESLint 9 flat config. "error" = fails the build, "warn" = report only.
const pluginSecurity = require('eslint-plugin-security');

module.exports = [
  { ignores: ['node_modules/**'] },
  pluginSecurity.configs.recommended,
  {
    languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs' },
    rules: {
      'security/detect-child-process': 'error',
      'security/detect-non-literal-fs-filename': 'error',
      'security/detect-eval-with-expression': 'error',
      'security/detect-object-injection': 'warn',
    },
  },
];
