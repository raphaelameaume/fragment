<script>
	import Field from './Field.svelte';
	import FieldGroup from './FieldGroup.svelte';
	import { parseFolder } from '../utils/fields.utils';

	/**
	 * @typedef {import('../state/Sketch.svelte.js').SketchProp} SketchProp
	 * @typedef {import('../state/Sketch.svelte.js').SketchPropFolder} SketchPropFolder
	 */

	/**
	 * @typedef {Object} Props
	 * @property {import('../state/Sketch.svelte.js').default} sketch
	 * @property {string} [group] - Only display props from this group
	 * @property {'params'|'exports'} [module] - Module the props are displayed in
	 */

	/** @type {Props} */
	let { sketch, group, module = 'params' } = $props();

	let sketchProps = $derived(sketch.props);

	/**
	 * @param {SketchProp} prop
	 * @returns {boolean}
	 */
	function isInModule(prop) {
		return (prop.module === 'exports') === (module === 'exports');
	}

	/**
	 * A folder can have props displayed in different modules
	 * @param {SketchPropFolder} folder
	 * @returns {boolean}
	 */
	function hasVisibleFields(folder) {
		return folder.children.some((child) => {
			if (child.type === 'fieldgroup') return hasVisibleFields(child);

			const prop = sketchProps[child.key];

			return prop && !prop.hidden && isInModule(prop);
		});
	}

	let sketchPropsTree = $derived.by(() => {
		/** @type {(import("@fragment/state/Sketch.svelte.js").SketchPropFolder | { type: 'field', key: string })[]} */
		const tree = [];

		Object.keys(sketchProps).forEach((key) => {
			const { folder, group: propGroup } = sketchProps[key];

			if (
				isInModule(sketchProps[key]) &&
				(!group || propGroup === group)
			) {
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

{#snippet sketchField(index, key, prop)}
	{#if prop && isInModule(prop)}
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
				triggersCollapsed={sketchProps[key].triggersCollapsed}
				onToggleTriggers={(triggersCollapsed) => {
					sketchProps[key].triggersCollapsed = triggersCollapsed;
				}}
				onChangeTriggers={(triggers) => {
					triggers.forEach((trigger) => {
						if (!trigger.fn) {
							trigger.fn = sketch.createOnTriggerCallback(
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
		{@render sketchField(index, item.key, sketchProps[item.key])}
	{:else if item.type === 'fieldgroup'}
		{#if !item.hidden && hasVisibleFields(item)}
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
{#key sketch.key}
	{#each sketchPropsTree as sketchPropsTreeItem, index}
		{@render sketchPropItem(index, sketchPropsTreeItem)}
	{/each}
{/key}
