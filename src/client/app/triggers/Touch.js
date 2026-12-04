import Touch from '../inputs/Touch.js';

/**
 * Callback fired when the keyboard event occurs.
 * @typedef {import('../triggers/Trigger.js').TriggerCallback} TouchTriggerCallback
 * @typedef {import('../triggers/Trigger.js').Trigger} TouchTrigger
 */

/**
 * Register a callback to run on canvas mousedown
 * @param {TouchTriggerCallback} fn
 * @returns {TouchTrigger}
 */
export const onTouchStart = (fn) => {
	return Touch.createTrigger(fn, {
		eventName: 'onTouchStart',
	});
};

/**
 * Register a callback to run on canvas mouseup
 * @param {TouchTriggerCallback} fn
 * @returns {TouchTrigger}
 */
export const onTouchEnd = (fn) => {
	return Touch.createTrigger(fn, {
		eventName: 'onTouchEnd',
	});
};

/**
 * Register a callback to run on canvas mousemove
 * @param {TouchTriggerCallback} fn
 * @returns {TouchTrigger}
 */
export const onTouchMove = (fn) => {
	return Touch.createTrigger(fn, {
		eventName: 'onTouchMove',
	});
};
