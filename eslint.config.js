import globals from 'globals';
import pluginVue from 'eslint-plugin-vue';
import pluginTypeScript from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import eslintConfigPrettier from 'eslint-config-prettier';

export default [
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
    },
  },
  ...pluginVue.configs['flat/recommended'], // Use the spread operator here
  {
    files: ['**/*.{ts,js}'],
    plugins: {
      '@typescript-eslint': pluginTypeScript,
    },
    rules: {
      // Vous pouvez ajouter des règles spécifiques ici
      'no-unused-vars': 'warn',
    },
  },
  eslintConfigPrettier,
];