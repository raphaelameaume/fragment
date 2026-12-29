<script>
	import Module from '../ui/Module.svelte';
	import Field from '../ui/Field.svelte';
	import OutputParams from '../ui/ParamsOutput.svelte';
	import ModuleHeaderAction from '../ui/ModuleHeaderAction.svelte';
	import { rendering } from '../state/rendering.svelte.js';
	import { layout } from '../state/layout.svelte';
	import SketchProps from '../ui/SketchProps.svelte';
	import { sketchesManager } from '../state/sketches.svelte';

	/**
	 * @typedef {Object} Props
	 * @property {number} [id]
	 * @property {boolean} [headless]
	 * @property {boolean} [output]
	 * @property {{ sketchPropGroup?: string }} [params]
	 */

	/** @type {Props} */
	let {
		id = layout.getID(),
		headless = false,
		output = true,
		params = $bindable({}),
	} = $props();

	let key = $derived(sketchesManager.activeKey);
	let sketch = $derived(sketchesManager.sketches[key]);
	let sketchProps = $derived(sketch?.props ?? {});

	// groups only used by props displayed in another module are left out
	let sketchPropsGroups = $derived(
		(sketch?.propsGroups ?? []).filter((group) =>
			Object.values(sketchProps).some(
				(prop) => prop.group === group && prop.module !== 'exports',
			),
		),
	);
	let framerate = $derived(
		sketch.fps !== undefined && isFinite(sketch.fps)
			? sketch.fps
			: (rendering.refreshRate ?? 'Estimating refresh rate...'),
	);

	let sketchGroupOptions = $derived(
		[
			{ value: '', label: 'all ' },
			sketchPropsGroups.length > 0 && output
				? { value: 'output', label: 'output' }
				: undefined,
			...sketchPropsGroups.map((group) => ({
				value: group,
				label: group,
			})),
		].filter((group) => group !== undefined),
	);

	let sketchPropGroup = $derived(
		params.sketchPropGroup &&
			sketchGroupOptions
				.map((opt) => opt.value)
				.includes(params.sketchPropGroup)
			? params.sketchPropGroup
			: sketchGroupOptions[0].value,
	);
</script>

<Module {id} {headless} name={`Parameters`} slug="params">
	{#snippet headerRight()}
		{#if sketchGroupOptions.length > 1}
			<ModuleHeaderAction
				value={sketchPropGroup}
				permanent
				border
				onchange={(event) => {
					params.sketchPropGroup = event.currentTarget.value;
				}}
				options={sketchGroupOptions}
			/>
		{/if}
	{/snippet}
	{#if (!sketchPropGroup || sketchPropGroup === 'output') && output}
		<OutputParams />
	{/if}

	{#if sketch}
		{#if !sketchPropGroup && output && sketch}
			<Field
				key="framerate"
				value={framerate}
				disabled
				params={{
					suffix: framerate === undefined ? undefined : ' (native)',
				}}
			/>
			{#if sketch.duration && sketch.duration > 0 && output}
				<Field
					key="duration"
					value={sketch.duration}
					params={{ suffix: 's', step: 0.1 }}
					disabled
				/>
			{/if}
		{/if}
		<SketchProps {sketch} group={sketchPropGroup} />
	{/if}
</Module>
