<script>
	import Module from '../ui/Module.svelte';
	import Field from '../ui/Field.svelte';
	import OutputParams from '../ui/ParamsOutput.svelte';
	import ModuleHeaderAction from '../ui/ModuleHeaderAction.svelte';
	import { rendering } from '../state/rendering.svelte.js';
	import { layout } from '../state/layout.svelte';
	import FieldGroup from '../ui/FieldGroup.svelte';
	import { sketchesManager } from '../state/sketches.svelte';
	import { parseFolder } from '../utils/fields.utils';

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

	let sketchPropsGroups = $derived(sketch?.propsGroups ?? []);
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

	let sketchPropsTree = $derived.by(() => {
		/** @type {(import("@fragment/state/Sketch.svelte.js").SketchPropFolder | { type: 'field', key: string })[]} */
		const tree = [];

		Object.keys(sketchProps).forEach((key) => {
			const { folder, group } = sketchProps[key];

			if (!sketchPropGroup || group === sketchPropGroup) {
				if (folder) {
					const parsed = parseFolder(folder);
					const current = parsed.find((m) => m.isCurrent);

					const fieldgroup =
						current &&
						sketch?.propsFolders.find((f) => f.id === current.id);

					if (fieldgroup) {
						const { depth, rootId } = fieldgroup;
						const root =
							rootId &&
							sketch?.propsFolders.find((f) => f.id === rootId);

						if (depth === 0 && !tree.includes(fieldgroup)) {
							tree.push(fieldgroup);
						} else if (
							root &&
							!tree.some(
								(fieldgroup) =>
									fieldgroup.type === 'fieldgroup' &&
									fieldgroup.id === rootId,
							)
						) {
							tree.push(root);
						}
					} else {
						console.warn(
							'Prop cannot be render in undefined fielgroup',
						);
					}
				} else {
					tree.push({
						type: 'field',
						key,
					});
				}
			}
		});

		return tree;
	});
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
		{#if typeof sketchProps === 'object'}
			{#snippet sketchField(index, key, prop)}
				{#if prop}
					{@const {
						hidden,
						displayName,
						value,
						type,
						disabled,
						__initialValue: initialValue,
					} = prop}
					{#if !hidden}
						<Field
							context={sketch.key}
							{key}
							{displayName}
							{value}
							{initialValue}
							{type}
							{index}
							{disabled}
							bind:params={sketchProps[key].params}
							bind:triggers={prop.triggers}
							trackChanges
							onclick={() => {
								sketch.version++;
							}}
							onchange={(v) => {
								if (v?.currentTarget && v?.type === 'change') {
									v = v.currentTarget.value;
								}
								sketch.updateProp(key, v);
							}}
							triggersCollapsed={sketchProps[key]
								.triggersCollapsed}
							onToggleTriggers={(triggersCollapsed) => {
								sketchProps[key].triggersCollapsed =
									triggersCollapsed;
							}}
							onChangeTriggers={(triggers) => {
								triggers.forEach((trigger) => {
									if (!trigger.fn) {
										trigger.fn =
											sketch.createOnTriggerCallback(
												prop,
												key,
											);
									}
								});
							}}
						/>
					{/if}
				{/if}
			{/snippet}
			{#snippet sketchPropItem(index, item)}
				{#if item.type === 'field'}
					{@render sketchField(
						index,
						item.key,
						sketchProps[item.key],
					)}
				{:else if item.type === 'fieldgroup'}
					{#if !item.hidden}
						<FieldGroup
							name={item.displayName}
							collapsed={item.collapsed}
							onchange={(collapsed) => {
								sketch.updateFolder(item, collapsed);
							}}
						>
							{#if item.children.length > 0}
								{#each item.children as child, childIndex}
									{@render sketchPropItem(childIndex, child)}
								{/each}
							{/if}
						</FieldGroup>
					{/if}
				{/if}
			{/snippet}
			{#key key}
				{#each sketchPropsTree as sketchPropsTreeItem, index}
					{@render sketchPropItem(index, sketchPropsTreeItem)}
				{/each}
			{/key}
		{/if}
	{/if}
</Module>
