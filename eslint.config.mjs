import js from '@eslint/js';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import prettier from 'eslint-config-prettier/flat';

export default [
    { ignores: ['dist/'] },
    { files: ['**/*.ts'], ...js.configs.recommended },
    ...tsPlugin.configs['flat/recommended'],
    // Last: turns off rules that would conflict with Prettier.
    prettier,
];
