import Audio, { FREQUENCY_BANDS } from '../inputs/Audio';
import { resolveArgs } from './shared.js';

/**
 * Callback fired when the keyboard event occurs.
 * @typedef {import('../triggers/Trigger.js').TriggerCallback} AudioTriggerCallback
 * @typedef {import('../triggers/Trigger.js').Trigger} AudioTrigger
 */

/**
 * @typedef {Object} FFTOptions
 * @property {[number, number]} [range]
 * @property {number} [gain]
 * @property {[number, number]} [domain]
 */

/**
 * Register a callback to run when audio fft changes
 * @param {AudioTriggerCallback | FFTOptions} cb
 * @param {FFTOptions} [opts]
 * @returns {AudioTrigger}
 */
export const onFFT = (cb, opts) => {
	const { fn, options } = resolveArgs(cb, opts);
	const {
		range = FREQUENCY_BANDS['all'],
		gain = 1,
		domain = [0, 1],
	} = options ?? {};

	return Audio.createTrigger(fn, {
		eventName: 'onFFT',
		params: {
			range,
			gain,
			domain,
		},
	});
};

/**
 * @typedef {Object} BPMOptions
 * @property {number} [repetition] Fraction of the measure's beats the trigger fires on (default 1).
 * @property {number} [offset] Beat offset within the measure (default 0).
 */

/**
 * @typedef {BPMOptions & { direction?: number, domain?: [number, number] }} BPMProgressOptions
 */

/**
 * Register a callback to run on canvas Audiodown
 * @param {AudioTriggerCallback | BPMOptions} cb
 * @param {BPMOptions} [opts]
 * @returns {AudioTrigger}
 */
export const onBPM = (cb, opts) => {
	const { fn, options } = resolveArgs(cb, opts);
	const { repetition = 4 / 4, offset = 0 } = options ?? {};

	return Audio.createTrigger(fn, {
		eventName: 'onBPM',
		params: {
			repetition,
			offset,
		},
	});
};

/**
 * Register a callback to run on canvas Audiodown
 * @param {AudioTriggerCallback | BPMProgressOptions} cb
 * @param {BPMProgressOptions} [opts]
 * @returns {AudioTrigger}
 */
export const onBPMProgress = (cb, opts) => {
	const { fn, options } = resolveArgs(cb, opts);
	const {
		repetition = 4 / 4,
		offset = 0,
		direction = 1,
		domain = [0, 1],
	} = options ?? {};

	return Audio.createTrigger(fn, {
		eventName: 'onBPMProgress',
		params: {
			repetition,
			offset,
			direction,
			domain,
		},
	});
};
