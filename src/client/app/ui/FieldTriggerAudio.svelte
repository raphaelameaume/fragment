<script>
	import Field from './/Field.svelte';

	/** @typedef {import('../triggers/Trigger.js').Trigger} Trigger  */

	/**
	 * @typedef {Object} Props
	 * @property {Trigger} trigger
	 * @property {(trigger: Trigger) => void} [onchange]
	 * @property {boolean} controllable
	 */

	/** @type {Props} */
	let { trigger = $bindable(), controllable, onchange } = $props();

	/**
	 * @typedef {Object} EventOption
	 * @property {string} value
	 * @property {string} [label]
	 */

	/** @type {string|undefined} */
	let eventName = $derived(trigger.eventName);

	/** @type {number} */
	let repetition = $derived(trigger.params.repetition ?? 1);

	/** @type {number} */
	let direction = $derived(trigger.params.direction ?? 1);

	/** @type {number} */
	let offset = $derived(trigger.params.offset ?? 0);

	/** @type {[number, number]} */
	let domain = $derived(trigger.params.domain ?? [0, 1]);

	/** @type {[number, number]} */
	let fftRange = $derived(trigger.params.fftRange ?? [0, 128]);

	/** @type {number} */
	let fftGain = $derived(trigger.params.fftGain ?? 1);

	/** @type {EventOption[]} */
	let eventOptions = $derived([
		{
			value: 'undefined',
			label: '-',
		},
		...(controllable
			? [{ value: 'onFFT' }, { value: 'onBPMProgress' }]
			: [
					{
						value: 'onBPM',
					},
				]),
	]);
</script>

<Field
	key="event"
	value={eventName}
	params={{
		options: eventOptions,
	}}
	onchange={(value) => {
		eventName = /** @type {string} */ (value);
		trigger.eventName = eventName;
		onchange?.(trigger);
	}}
/>

{#if eventName === 'onBPM' || eventName === 'onBPMProgress'}
	<Field
		key="repetition"
		value={repetition}
		params={{
			options: [
				{
					value: 1,
					label: '4/4',
				},
				{
					value: 0.75,
					label: '3/4',
				},
				{
					value: 0.5,
					label: '2/4',
				},
				{
					value: 0.25,
					label: '1/4',
				},
				{
					value: -1,
					label: '1/2',
				},
			],
		}}
		onchange={(value) => {
			trigger.params.repetition = value;
			onchange?.(trigger);
		}}
	/>
{/if}

{#if eventName === 'onBPMProgress'}
	<Field
		key="direction"
		value={direction}
		params={{
			options: [1, -1],
		}}
		onchange={(value) => {
			trigger.params.direction = value;
			onchange?.(trigger);
		}}
	/>
{/if}

{#if repetition !== 1}
	<Field
		key="offset"
		value={offset}
		params={{
			options: [0, 1, 2, 3],
		}}
		onchange={(value) => {
			trigger.params.offset = value;
			onchange?.(trigger);
		}}
	/>
{/if}

{#if eventName === 'onFFT'}
	<Field
		key="range"
		value={fftRange}
		params={{
			min: 0,
			max: 128,
		}}
		onchange={(value) => {
			if (!trigger.params.fftRange) {
				trigger.params.fftRange = [];
			}

			trigger.params.fftRange[0] = value[0];
			trigger.params.fftRange[1] = value[1];
			onchange?.(trigger);
		}}
	/>
	<Field
		key="gain"
		value={fftGain}
		params={{
			min: 0,
			max: 10,
			step: 0.001,
		}}
		onchange={(value) => {
			trigger.params.fftGain = value;
			onchange?.(trigger);
		}}
	/>
{/if}

{#if eventName && ['onBPMProgress', 'onFFT'].includes(eventName)}
	<Field
		key="domain"
		value={domain}
		params={{
			min: 0,
			max: 1,
			step: 0.01,
		}}
		onchange={(value) => {
			trigger.params.domain = value;
			onchange?.(trigger);
		}}
	/>
{/if}
