<script>
	import { assignSketchFiles } from '../triggers/shared.js';
	import { sketchesManager } from '../state/sketches.svelte.js';
	import { sketches, onSketchReload } from 'virtual:sketches';
	import { getFilename } from '../utils/file.utils.js';
	import '../utils/glslErrors.js';

	$effect(() => {
		assignSketchFiles(sketchesManager.keys);
	});

	$effect(() => {
		Object.keys(sketchesManager.sketches).forEach((key) => {
			sketchesManager.sketches[key].save();
		});
	});

	sketchesManager.loadAll(sketches);

	onSketchReload(({ sketches }) => {
		sketchesManager.loadAll(sketches);
	});

	let prefix = $derived.by(() => {
		const { keys } = sketchesManager;

		if (keys.length === 1) {
			return `${sketchesManager.sketches[keys[0]].name ?? getFilename(sketchesManager.keys[0])} | `;
		}

		return '';
	});
	let title = $derived(`${prefix}fragment`);
</script>

<svelte:head>
	<title>{title}</title>
</svelte:head>
