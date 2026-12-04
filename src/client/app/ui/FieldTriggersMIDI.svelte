<script>
	import MIDI, { notes } from '@fragment/inputs/MIDI';
	import Field from './Field.svelte';

	/** @typedef {import('../triggers/Trigger.js').Trigger} Trigger  */

	/**
	 * @typedef {Object} Props
	 * @property {Trigger} trigger
	 * @property {(trigger: Trigger) => void} [onchange]
	 * @property {boolean} controllable
	 */

	/** @type {Props} */
	let { trigger = $bindable(), onchange, controllable } = $props();

	let eventName = $derived(trigger.eventName);
	let keys = $derived((trigger.params.key ?? []).join(','));
	let eventOptions = $derived(
		controllable
			? [
					{
						value: undefined,
						label: '-',
						disabled: true,
					},
					...MIDI.events
						.filter((e) => e.controllable)
						.map((event) => ({
							value: event.name,
						})),
				]
			: [
					{
						value: undefined,
						label: '-',
						disabled: true,
					},
					...MIDI.events
						.filter((e) => e.triggerable)
						.map((event) => ({
							value: event.name,
						})),
				],
	);
</script>

<Field
	key="event"
	value={eventName}
	disabled={trigger.hot}
	params={{
		options: eventOptions,
	}}
	onchange={(value) => {
		const newEventName = /** @type {string} */ (value);
		const shouldResetKey =
			eventName &&
			((eventName.includes('Note') && newEventName.includes('Number')) ||
				(eventName.includes('Number') &&
					newEventName.includes('Note')));

		if (shouldResetKey) {
			// reset key
			trigger.params.key = [];
		}

		eventName = newEventName;
		trigger.eventName = eventName;
		onchange?.(trigger);
	}}
/>

{#if eventName !== undefined}
	{#if ['onNoteOn', 'onNoteOff'].includes(eventName)}
		<Field
			key="note"
			value={keys}
			disabled={trigger.hot}
			params={{
				options: [
					{
						value: undefined,
						label: '*',
					},
					...notes.map((note) => ({
						value: note,
					})),
				],
			}}
			onchange={(value) => {
				trigger.params.key = /** @type {string} */ (value)
					.trim()
					.split(',')
					.map((v) => v.trim());

				onchange?.(trigger);
			}}
		/>
	{/if}

	{#if ['onNumberOn', 'onNumberOff', 'onControlChange'].includes(eventName)}
		<Field
			key="number"
			value={keys}
			disabled={trigger.hot}
			onchange={(event) => {
				if (!trigger.params.key) {
					trigger.params = { key: [] };
				}

				trigger.params.key = /** @type {string} */ (
					event.currentTarget.value
				)
					.trim()
					.split(',')
					.map((v) => v.trim());

				onchange?.(trigger);
			}}
		/>
	{/if}
{/if}
