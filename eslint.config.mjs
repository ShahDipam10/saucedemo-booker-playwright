import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import playwright from 'eslint-plugin-playwright';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'node_modules/**',
      'test-results/**',
      'playwright-report/**',
      '.auth/**',
      // Verbatim copy of the assignment's broken tests, kept as evidence. Deliberately not linted.
      'tests/legacy/legacy-original.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // Catches un-awaited Playwright calls - the exact bug in the legacy 'login works' test.
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
      // Response bodies are untyped JSON by nature; schemas (zod) are used where structure matters.
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
    },
  },
  {
    files: ['tests/**/*.ts', 'src/fixtures/**/*.ts'],
    ...playwright.configs['flat/recommended'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-force-option': 'error',
      'playwright/prefer-web-first-assertions': 'error',
      'playwright/no-conditional-in-test': 'error',
      // Tags in data-driven tests are computed from variables, which this rule cannot verify
      // statically. Playwright itself validates tags at runtime (see `npx playwright test --list`).
      'playwright/valid-test-tags': 'off',
      'playwright/expect-expect': 'off', // helper-based assertions are used in places
      // test.fail() is the assignment's own suggested technique for known defects.
      'playwright/no-skipped-test': 'off',
      // Fixture `use` callbacks and fixture-less api tests trigger false positives.
      'playwright/no-standalone-expect': 'off',
    },
  },
  {
    files: ['**/*.mjs', '**/*.js'],
    ...tseslint.configs.disableTypeChecked,
  },
  prettier,
);
