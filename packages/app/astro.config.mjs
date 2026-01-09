import cloudflare from '@astrojs/cloudflare';
import solidJs from '@astrojs/solid-js';
import { defineConfig } from 'astro/config';

export default defineConfig({
	output: 'server',
	adapter: cloudflare({
		platformProxy: {
			enabled: true,
		},
	}),
	integrations: [solidJs()],
	vite: {
		ssr: {
			external: ['node:async_hooks'],
		},
	},
});
