import { Input } from '../inputs/Input';
import { getContext } from './shared';

let ID = 0;

/**
 * A generic callback used by a trigger.
 * @typedef {(...args: any[]) => void} TriggerCallback
 */

/**
 * @typedef {object} TriggerOptions
 * @property {Input} [input]
 * @property {string} [eventName]
 * @property {TriggerCallback} [fn]
 * @property {string} [context]
 * @property {Record<string, any>} [params]
 * @property {boolean} [enabled]
 * @property {boolean} [collapsed]
 * @property {boolean} [hot]
 */

/**
 * @typedef {object} TriggerJSON
 * @property {{ name: string }|undefined} input
 * @property {string|undefined} eventName
 * @property {boolean} enabled
 * @property {boolean} collapsed
 * @property {boolean} hot
 * @property {Record<string, any>} params
 * @property {string} context
 */

export class Trigger {
	/**
	 * @param {TriggerOptions} opts
	 */
	constructor({
		input,
		eventName,
		fn,
		context = getContext(),
		params = {},
		enabled = true,
		collapsed = false,
		hot = true,
	}) {
		/** @type {number} */
		this.id = ID++;
		/** @type {Input|undefined} */
		this.input = input;
		/** @type {string|undefined} */
		this.eventName = eventName;
		/** @type {TriggerCallback|undefined} */
		this.fn = fn;
		/** @type {string} */
		this.context = context;
		/** @type {Record<string, any>} */
		this.params = params;
		/** @type {boolean} */
		this.enabled = enabled;
		/** @type {boolean} */
		this.collapsed = collapsed;
		/** @type {boolean} */
		this.hot = hot;

		if (this.input) {
			this.input.add(this);
		}
	}

	/**
	 * @param {Input|undefined} value
	 */
	setInput(value) {
		if (this.input) {
			this.input.remove(this);
		}

		this.input = value;

		if (this.input) {
			this.input.add(this);
		}
	}

	/**
	 * Assign the callback that runs when the trigger fires.
	 * @param {TriggerCallback|undefined} fn
	 * @returns {void}
	 */
	assign(fn) {
		this.fn = fn;
	}

	enable() {
		this.enabled = true;
	}

	disable() {
		this.enabled = false;
	}

	/**
	 * Run the callback if the trigger is enabled.
	 * @param {...any} args
	 * @returns {void}
	 */
	run(...args) {
		if (this.enabled) {
			this.fn?.(...args);
		}
	}

	dispose() {
		if (this.input) {
			this.input.remove(this);
		}
	}

	/**
	 * Creates a shallow copy that keeps the same id and input.
	 * @returns {Trigger}
	 */
	clone() {
		const copy = new Trigger({
			input: this.input,
			eventName: this.eventName,
			fn: this.fn,
			context: this.context,
			params: this.params,
			enabled: this.enabled,
			collapsed: this.collapsed,
			hot: this.hot,
		});
		ID--;
		copy.id = this.id;
		return copy;
	}

	/**
	 * @returns {TriggerJSON}
	 */
	toJSON() {
		return {
			input: this.input
				? {
						name: this.input.name,
					}
				: undefined,
			eventName: this.eventName,
			enabled: this.enabled,
			hot: this.hot,
			params: this.params,
			context: this.context,
			collapsed: this.collapsed,
		};
	}
}
