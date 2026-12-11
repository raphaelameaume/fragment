<script>
	import Audio, { FREQUENCY_BANDS } from '@fragment/inputs/Audio.js';
	import Field from './Field.svelte';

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
	let fftRange = $derived(trigger.params.range ?? FREQUENCY_BANDS['all']);

	/** @type {string} */
	let fftRangePreset = $derived.by(() => {
		const keys = Object.keys(FREQUENCY_BANDS);
		let preset = keys[0];

		for (let i = 0; i < keys.length; i++) {
			const key = keys[i];
			const range = FREQUENCY_BANDS[keys[i]];

			if (fftRange[0] === range[0] && fftRange[1] === range[1]) {
				preset = key;
				break;
			}
		}

		return preset;
	});

	/** @type {number} */
	let fftGain = $derived(trigger.params.gain ?? 1);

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
	disabled={trigger.hot}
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
		disabled={trigger.hot}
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
		disabled={trigger.hot}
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
		disabled={trigger.hot}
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
		value={fftRangePreset}
		disabled={trigger.hot}
		params={{
			options: Object.keys(FREQUENCY_BANDS).map((key) => {
				const [min, max] = FREQUENCY_BANDS[key];
				const label = `${key[0].toUpperCase() + key.slice(1)} (${min}Hz-${max}Hz)`;
				return {
					value: key,
					label,
				};
			}),
		}}
		onchange={(value) => {
			if (!Array.isArray(trigger.params.range)) {
				trigger.params.range = [];
			}

			const range = FREQUENCY_BANDS[value];

			trigger.params.range = range;
			onchange?.(trigger);
		}}
	/>
	<Field
		key="gain"
		value={fftGain * 100}
		disabled={trigger.hot}
		params={{
			min: 0,
			max: 500,
			step: 1,
			suffix: '%',
		}}
		onchange={(value) => {
			trigger.params.gain = value / 100;
			onchange?.(trigger);
		}}
	/>
{/if}

{#if eventName && ['onBPMProgress', 'onFFT'].includes(eventName)}
	<Field
		key="domain"
		value={domain}
		disabled={trigger.hot}
		params={{
			min: 0,
			max: 1,
			step: 0.01,
		}}
		onchange={(value) => {
			console.log(value);
			trigger.params.domain = value;
			onchange?.(trigger);
		}}
	/>
{/if}
