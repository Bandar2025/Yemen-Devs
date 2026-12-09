import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['node_modules/**', 'dist/**', '.aistudio/**', 'api/index.js'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      globals: {
        window: 'readonly',
        document: 'readonly',
        console: 'readonly',
        localStorage: 'readonly',
        URL: 'readonly',
        Event: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        setInterval: 'readonly',
        clearInterval: 'readonly',
        fetch: 'readonly',
        HTMLElement: 'readonly',
        HTMLSelectElement: 'readonly',
        HTMLInputElement: 'readonly',
        HTMLTextAreaElement: 'readonly',
        MouseEvent: 'readonly',
        KeyboardEvent: 'readonly',
        EventTarget: 'readonly',
        NodeJS: 'readonly',
        process: 'readonly',
        Buffer: 'readonly',
        FormData: 'readonly',
        Blob: 'readonly',
        Response: 'readonly',
        File: 'readonly',
        URLSearchParams: 'readonly',
        TextEncoder: 'readonly',
      },
    },
  },
  {
    files: ['src/layers/07-application/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/13-persistence', '**/06-auth-boundary', '**/13-persistence/*', '**/06-auth-boundary/*'],
              message: '07-application must not depend on 13-persistence or 06-auth-boundary.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/layers/08-domain/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react',
              message: '08-domain must be pure TypeScript and not import React.',
            },
            {
              name: 'react-dom',
              message: '08-domain must not import react-dom.',
            },
          ],
          patterns: [
            {
              group: ['react', 'react/*'],
              message: '08-domain must not import React.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/layers/**/*.ts', 'src/layers/**/*.tsx'],
    ignores: ['src/layers/13-persistence/**/*', 'src/layers/01-device-platform/**/*'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Identifier[name="localStorage"], MemberExpression[property.name="localStorage"]',
          message: 'Direct usage of localStorage is strictly restricted to 13-persistence and 01-device-platform.',
        },
      ],
    },
  },
  {
    files: ['src/layers/02-presentation/**/*.tsx', 'src/layers/03-design-system/**/*.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/\\b(ml-|mr-|pl-|pr-|left-|right-)/]',
          message: 'Physical margin/padding/position classes (ml-, mr-, pl-, pr-, left-, right-) are banned in 02-presentation and 03-design-system. Use logical properties.',
        },
      ],
    },
  },
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],
    },
  },
);
