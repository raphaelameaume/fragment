<script>
	import Keyboard from '../inputs/Keyboard.js';
	import Field from './Field.svelte';

	/** @typedef {import('../triggers/Trigger.js').Trigger} Trigger  */

	/**
	 * @typedef {Object} Props
	 * @property {Trigger} trigger
	 * @property {(trigger: Trigger) => void} [onchange]
	 */

	/** @type {Props} */
	let { trigger = $bindable(), onchange } = $props();

	let eventName = $derived(trigger.eventName);
	let keys = $derived((trigger.params.key ?? []).join(','));

	let eventOptions = [
		{
			value: undefined,
			label: '-',
			disabled: true,
		},
		...Keyboard.events.map((e) => ({ value: e.name })),
	];
</script>

<Field
	key="event"
	value={eventName}
	disabled={trigger.hot}
	params={{
		options: eventOptions,
	}}
	onchange={(value) => {
		eventName = value;
		trigger.eventName = eventName;
	}}
/>

{#if eventName}
	<Field
		key="key"
		disabled={trigger.hot}
		value={keys}
		onchange={(event) => {
			if (!trigger.params.key) {
				trigger.params.key = [];
			}

			trigger.params.key = event.currentTarget.value
				.trim()
				.split(',')
				.map((v) => v.trim());

			onchange?.(trigger);
		}}
	/>
{/if}
