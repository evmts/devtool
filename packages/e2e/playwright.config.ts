import { defineConfig, devices } from '@playwright/test';

const ci = process.env['CI'];

export default defineConfig({
	testDir: './tests',
	fullyParallel: true,
	forbidOnly: !!ci,
	retries: ci ? 2 : 0,
	workers: ci ? 1 : undefined,
	reporter: 'html',
	use: {
		baseURL: 'http://localhost:4321',
		trace: 'on-first-retry',
	},
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'] },
		},
	],
});
