import tseslint from 'typescript-eslint';
export default tseslint.config({ ignores: ['**/dist/**','**/node_modules/**','legacy/**'] }, ...tseslint.configs.recommended);
