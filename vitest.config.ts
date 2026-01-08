import { defineConfig } from 'vitest/config'

export default defineConfig({
	test: {
		// Exclude e2e package - Playwright tests run via pnpm test:e2e
		exclude: [
			'**/node_modules/**',
			'**/dist/**',
			'packages/e2e/**',
		],
	},
})
