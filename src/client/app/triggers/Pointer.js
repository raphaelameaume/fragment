import Pointer from '../inputs/Pointer.js';

/**
 * Callback fired when the keyboard event occurs.
 * @typedef {import('./Trigger.js').TriggerCallback} PointerTriggerCallback
 * @typedef {import('./Trigger.js').Trigger} PointerTrigger
 */

/**
 * Register a callback to run on canvas mousedown
 * @param {PointerTriggerCallback} fn
 * @returns {PointerTrigger}
 */
export const onPointerDown = (fn) => {
	return Pointer.createTrigger(fn, {
		eventName: 'onPointerDown',
	});
};

/**
 * Register a callback to run on canvas mouseup
 * @param {PointerTriggerCallback} fn
 * @returns {PointerTrigger}
 */
export const onPointerUp = (fn) => {
	return Pointer.createTrigger(fn, {
		eventName: 'onPointerUp',
	});
};

/**
 * Register a callback to run on canvas mousemove
 * @param {PointerTriggerCallback} fn
 * @returns {PointerTrigger}
 */
export const onPointerMove = (fn) => {
	return Pointer.createTrigger(fn, {
		eventName: 'onPointerMove',
	});
};
