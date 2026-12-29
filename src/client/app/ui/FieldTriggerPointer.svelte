<script>
	import Pointer from '../inputs/Pointer.js';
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

	let eventOptions = [
		{
			value: undefined,
			label: '-',
		},
		...Pointer.events.map((e) => ({ value: e.name })),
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
		trigger.eventName = /** @type {string} */ (value);
		trigger.enabled = true;
		onchange?.(trigger);
	}}
/>
