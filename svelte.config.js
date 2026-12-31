import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	compilerOptions: {
		// Panels read starting values from their engine once, on purpose: a mounted
		// panel keeps the same engine for life
		warningFilter: (w) =>
			!(w.code === 'state_referenced_locally' && w.message.includes('`engine`'))
	},
	kit: {
		adapter: adapter({
			fallback: 'index.html'
		})
	}
};

export default config;
