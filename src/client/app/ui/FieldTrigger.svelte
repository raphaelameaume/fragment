<script>
	import IconCross from '../components/IconCross.svelte';
	import { getInputByName, Inputs } from '../inputs/index.js';
	import { Trigger } from '../triggers/Trigger.js';

	import ButtonInput from './fields/ButtonInput.svelte';
	import FieldInputRow from './fields/FieldInputRow.svelte';
	import FieldGroup from './FieldGroup.svelte';
	import Field from './Field.svelte';
	import FieldTriggerMouse from './FieldTriggerMouse.svelte';
	import FieldTriggerKeyboard from './FieldTriggerKeyboard.svelte';
	import FieldTriggerTouch from './FieldTriggerTouch.svelte';
	import FieldTriggersMIDI from './FieldTriggersMIDI.svelte';
	import FieldTriggerPointer from './FieldTriggerPointer.svelte';
	import FieldTriggerAudio from './FieldTriggerAudio.svelte';

	/**
	 * @typedef {Object} Props
	 * @property {Trigger} trigger
	 * @property {number} index
	 * @property {(trigger: Trigger) => void} [onchange]
	 * @property {boolean} [controllable]
	 * @property {boolean} [triggerable]
	 * @property {object} [params]
	 * @property {(value: number) => void|undefined} onDelete
	 */

	/**
	 * Callback fired when the keyboard event occurs.
	 * @typedef {import('../inputs/Input.js').FragmentInputEvent} FragmentInputEvent
	 */

	/** @type {Props} */
	let {
		trigger = $bindable(),
		index = 0,
		onchange,
		controllable = false,
		triggerable = false,
		onDelete,
		params = $bindable({}),
	} = $props();

	/**
	 * @type {Record<string, { events: FragmentInputEvent[], disabled: boolean}>}
	 */
	let validInputs = $derived.by(() => {
		/**
		 * @type {Record<string, { events: FragmentInputEvent[], disabled: boolean}>}
		 */
		const initial = {};

		return Inputs.reduce((all, input) => {
			const { name, events, enabled } = input;
			const filteredEvents = events.filter((event) => {
				return (
					(event.triggerable ?? false) === triggerable &&
					(event.controllable ?? false) === controllable
				);
			});

			if (filteredEvents.length > 0) {
				all[name] = { events: filteredEvents, disabled: !enabled };
			}

			return all;
		}, initial);
	});

	let inputOptions = $derived([
		{ label: 'Select input', value: undefined, disabled: true },
		...Object.keys(validInputs).map((inputName) => ({
			value: inputName,
			disabled: validInputs[inputName].disabled,
		})),
	]);

	let enabled = $derived(trigger.enabled);
	let inputName = $derived(trigger.input?.name);
	let eventName = $derived(trigger.eventName);

	let name = $derived.by(() => {
		let name = 'Trigger';

		if (inputName) {
			name = inputName;
		}

		if (eventName) {
			name += ` — ${eventName}`;
		}

		if (trigger.params.key) {
			name += ` — ${trigger.params.key?.join(',')}`;
		}

		return name;
	});

	function handleClickDelete() {
		onDelete(index);
	}
</script>

<div class="field-trigger {inputName ? inputName.toLowerCase() : ''}">
	<FieldInputRow --grid-template-columns="var(--width-cols)">
		{#if !trigger.hot}
			<div class="delete">
				<ButtonInput
					label="delete"
					showLabel={false}
					onclick={handleClickDelete}
					--text-color="var(--fragment-color-white)"
					--background-color="var(--fragment-color-red)"
					--box-shadow-color-active="var(--fragment-color-lightred)"
				>
					<IconCross />
				</ButtonInput>
			</div>
		{/if}
		<FieldGroup
			{name}
			collapsed={trigger.collapsed}
			onchange={(collapsed) => {
				trigger.collapsed = collapsed;
			}}
		>
			<Field
				key="input"
				value={inputName}
				disabled={trigger.hot}
				params={{
					options: inputOptions,
				}}
				onchange={(value) => {
					inputName = /** @type {string} */ (value);

					const input = getInputByName(inputName);

					if (input && trigger.input !== input) {
						trigger.setInput(input);

						eventName = undefined;
						trigger.eventName = undefined;

						if (trigger.params.key) {
							trigger.params.key = [];
						}
					}

					onchange?.(trigger);
				}}
			/>

			{#if trigger instanceof Trigger}
				{#if inputName === 'Audio'}
					<FieldTriggerAudio bind:trigger {onchange} {controllable} />
				{/if}
				{#if inputName === 'Keyboard'}
					<FieldTriggerKeyboard bind:trigger {onchange} />
				{/if}
				{#if inputName === 'MIDI'}
					<FieldTriggersMIDI bind:trigger {controllable} {onchange} />
				{/if}
				{#if inputName === 'Mouse'}
					<FieldTriggerMouse bind:trigger {onchange} />
				{/if}
				{#if inputName === 'Pointer'}
					<FieldTriggerPointer bind:trigger {onchange} />
				{/if}
				{#if inputName === 'Touch'}
					<FieldTriggerTouch bind:trigger {onchange} />
				{/if}
				{#if inputName && eventName && !trigger.hot}
					<Field
						key="enabled"
						value={enabled}
						onchange={(value) => {
							trigger.enabled = /** @type {boolean} */ (value);
							onchange?.(trigger);
						}}
					/>
				{/if}
			{/if}
		</FieldGroup>
	</FieldInputRow>
</div>

<style>
	.field-trigger {
		--width-delete: var(--fragment-input-height);
		--width-input: 90px;
		--width-activity: 16px;
		--width-cols: 1fr;

		width: 100%;
	}

	.activity {
		--background-color: rgba(255, 255, 255, 0.5);

		position: relative;

		width: var(--width-activity);
		height: 100%;

		background-color: transparent;
	}

	.activity:before {
		--size: 4px;

		content: '';

		position: absolute;
		top: calc(50% - var(--size) * 0.5);
		left: calc(50% - var(--size) * 0.5);

		width: var(--size);
		height: var(--size);
		border-radius: 2px;

		background-color: var(--background-color);
	}

	.activity.valid.enabled {
		--background-color: var(--fragment-color-green);
	}

	.activity.valid.disabled {
		--background-color: var(--fragment-color-red);
	}

	.delete {
		position: absolute;
		top: 5px;
		right: calc(var(--column-gap) * 2);
		z-index: 1;
	}
</style>
