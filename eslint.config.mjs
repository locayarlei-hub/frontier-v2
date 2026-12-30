import js from '@eslint/js';
import globals from 'globals';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
  globalIgnores([
    '.agents/skills/',
    '.playwright/',
    'coverage/',
    'playwright-report/',
    'test-results/',
  ]),
  js.configs.recommended,
  {
    // As funções passadas ao Playwright também executam no navegador.
    files: ['tests/preservados/**/*.cjs'],
    languageOptions: { globals: { window: 'readonly', document: 'readonly', Option: 'readonly' } },
  },
  {
    files: ['js/**/*.js', 'tests/preservados/supabase-simulado.js'],
    languageOptions: { sourceType: 'script', globals: globals.browser },
  },
  {
    files: ['service-worker.js'],
    languageOptions: { sourceType: 'script', globals: globals.serviceworker },
  },
  {
    files: ['**/*.cjs', '**/*.mjs'],
    languageOptions: { globals: globals.node },
  },
]);
