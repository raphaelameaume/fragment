import Audio from '../inputs/Audio';

/**
 * Callback fired when the keyboard event occurs.
 * @typedef {import('../triggers/Trigger.js').TriggerCallback} AudioTriggerCallback
 * @typedef {import('../triggers/Trigger.js').Trigger} AudioTrigger
 */

/**
 * Register a callback to run when audio fft changes
 * @param {AudioTriggerCallback} fn
 * @returns {AudioTrigger}
 */
export const onFFT = (
	fn,
	{ fftRange = [0, Audio.bufferLength], gain = 1 } = {},
) => {
	return Audio.createTrigger(fn, {
		eventName: 'onFFT',
		params: {
			fftRange,
			gain,
		},
	});
};

/**
 * Register a callback to run on canvas Audiodown
 * @param {AudioTriggerCallback} fn
 * @returns {AudioTrigger}
 */
export const onBPM = (fn, { repetition = 4 / 4, offset = 0 } = {}) => {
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
 * @param {AudioTriggerCallback} fn
 * @returns {AudioTrigger}
 */
export const onBPMProgress = (
	fn,
	{ repetition = 4 / 4, offset = 0, direction = 1 } = {},
) => {
	return Audio.createTrigger(fn, {
		eventName: 'onBPMProgress',
		params: {
			repetition,
			offset,
			direction,
		},
	});
};
