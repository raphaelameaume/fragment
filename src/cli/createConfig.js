import path from 'node:path';
import fs from 'node:fs';
import url from 'node:url';
import { createRequire } from 'node:module';
import { mergeConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

import checkDependencies from './plugins/check-dependencies.js';
import { __dirname, file } from './utils.js';
import { log } from './log.js';
import sketches from './plugins/sketches.js';

/** @type import('../types/config.js').Config */
export const DEFAULT_CONFIG = {
	port: 3000,
	// left undefined to not override `vite.server.open`
	open: undefined,
	exportDir: undefined,
	create: {
		template: '2d',
		typescript: undefined,
	},
	build: {
		outDir: undefined,
		emptyOutDir: true,
		base: undefined,
		prompts: true,
	},
	// left undefined to fall back to `port` and `open`
	preview: {
		port: undefined,
		open: undefined,
	},
	vite: {},
};

/**
 *
 * @param {{ cwd: string, filepath: string | undefined }} params
 * @returns {Promise<import('../types/config.js').Config>}
 */
export async function loadConfig({ cwd, filepath }) {
	try {
		let configRoot = cwd;
		let filenames = [`fragment.config.js`, `fragment.config.ts`];

		if (filepath) {
			filenames = [filepath, ...filenames];
		}

		let filepaths = filenames.map((filename) => {
			return path.resolve(configRoot, filename);
		});

		let resolvedIndex = filepaths.findIndex((filepath) =>
			fs.existsSync(filepath),
		);
		/** @type {string|undefined} */
		let resolvedPath = filepaths[resolvedIndex];

		if (filepath && resolvedIndex !== 0) {
			log.error(`Config file not found: ${filepath}`);
		}

		if (!resolvedPath) {
			return DEFAULT_CONFIG;
		}

		let configFile = path.relative(cwd, resolvedPath);

		log.info(`Loading configuration from ${configFile}`);

		const config = (
			await import(
				`${url.pathToFileURL(configFile).href}?ts=${Date.now()}`
			)
		).default;

		return mergeConfig(DEFAULT_CONFIG, config, false);
	} catch (error) {
		log.error(error instanceof Error ? error.message : String(error));
		return DEFAULT_CONFIG;
	}
}

/**
 * Create Vite config from entries
 * @param {string[]} entries
 * @param {object} [options]
 * @param {boolean} [options.dev=false]
 * @param {boolean} [options.build=false]
 * @param {import('vite').UserConfig} [config]
 * @param {string} [cwd=process.cwd()]
 * @returns {Promise<import('vite').UserConfig>}
 */
export async function createConfig(
	entries,
	{ dev = false, build = false } = {},
	config = {},
	cwd = process.cwd(),
) {
	const entriesPaths = entries.map((entry) => path.join(cwd, entry));
	const root = file('../client');
	const publicDir = path.join(cwd, 'public');
	const app = path.join(root, 'app');

	log.info(`Creating Vite configuration...`);

	const requireFromCwd = createRequire(path.join(cwd, 'package.json'));

	/** @param {string} id */
	const resolveEntry = (id) => {
		try {
			return requireFromCwd.resolve(id);
		} catch {
			return undefined;
		}
	};

	const p5Path = resolveEntry('p5');

	/** @type {import('vite').InlineConfig} */
	const defaults = {
		configFile: false,
		root,
		logLevel: dev ? 'info' : 'silent',
		publicDir,
		resolve: {
			alias: {
				'@fragment/types': path.join(__dirname, 'src/types'),
				'@fragment': path.join(__dirname, 'src/client/app'),
				three: path.join(cwd, 'node_modules/three'),
				ogl: path.join(cwd, 'node_modules/ogl'),
				p5: p5Path ?? path.join(cwd, 'node_modules/p5'),
			},
		},
		plugins: [
			svelte({
				configFile: false,
				onwarn: (warning, handler) => {
					if (dev) {
						handler(warning);
					} else {
						return;
					}
				},
			}),
			checkDependencies({
				cwd,
				app,
				entriesPaths,
				build,
			}),
			sketches({ cwd, entries }),
		],
		define: {
			__CWD__: `${JSON.stringify(cwd)}`,
			__FRAGMENT_PORT__: undefined,
			__START_TIME__: Date.now(),
			__SEED__: Date.now(),
			__BUILD__: build,
			__DEV__: !build,
		},
		optimizeDeps: {
			include: ['convert-length', 'changedpi', 'gifenc', 'mediabunny'],
		},
	};

	return mergeConfig(defaults, config);
}
