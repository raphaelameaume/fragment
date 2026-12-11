<script>
	/** @typedef {Object} Props
	 * @property {import('svelte').Snippet} [children]
	 * */

	/** @type {Props} */
	let { children } = $props();
</script>

<div class="row">
	{@render children?.()}
</div>

<style>
	.row {
		position: relative;
		display: grid;
		width: 100%;
		column-gap: var(--column-gap);
		grid-template-columns: var(--grid-template-columns, 1fr);
		align-items: center;
	}
</style>
