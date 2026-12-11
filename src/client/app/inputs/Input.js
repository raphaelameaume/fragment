import { getContext, wildcard } from '../triggers/shared';
import { Trigger } from '../triggers/Trigger';

/**
 * @typedef FragmentInputEvent
 * @property {string} name
 * @property {boolean} [triggerable]
 * @property {boolean} [controllable]
 */

export class Input {
	/**
	 * @type {{ name: string, triggerable?: boolean, controllable?: boolean }[]}
	 */
	static EVENTS = [];

	/**
	 * @param {object} params
	 * @param {string} params.name
	 * @param {boolean} [params.enabled]
	 * @param {FragmentInputEvent[]} [params.events]
	 */
	constructor({ name, enabled = true, events = [] }) {
		this.name = name;
		this.enabled = enabled;
		this.events = events;

		/** @type {Trigger[]} */
		this.triggers = [];
	}

	/**
	 *
	 * @param {import('../triggers/Trigger.js').TriggerCallback | undefined} fn
	 * @param {object} opts
	 * @param {string|undefined} opts.eventName
	 * @param {string} [opts.context]
	 * @param {boolean} [opts.hot]
	 * @param {boolean} [opts.enabled]
	 * @param {{ key?: string[] } | Record<string, unknown>} [opts.params]
	 * @returns {import('../triggers/Trigger').Trigger}
	 */
	createTrigger(
		fn,
		{ eventName, context = getContext(), hot, enabled, params = {} },
	) {
		const trigger = new Trigger({
			input: this,
			eventName,
			context,
			hot,
			fn,
			enabled,
			params,
		});

		return trigger;
	}

	/**
	 * @param {Trigger} trigger
	 */
	add(trigger) {
		if (!this.triggers.includes(trigger)) {
			this.triggers.push(trigger);
		}
	}

	/**
	 * @param {Trigger} trigger
	 */
	remove(trigger) {
		const index = this.triggers.findIndex((t) => t === trigger);

		if (index >= 0) {
			this.triggers.splice(index, 1);
		}
	}

	/**
	 * @template T
	 * @param {T} event
	 * @param {object} opts
	 * @param {string} [opts.context]
	 * @param {string} [opts.eventName]
	 * @param {(trigger: Trigger, index: number) => boolean} [opts.filter]
	 * @param {(trigger: Trigger, event: T) => T} [opts.onRun]
	 * @param {{ key?: string[]}} [opts.params]
	 * @returns
	 */
	runTriggers(
		event,
		{ context, eventName, filter, params = {}, onRun = (_, e) => e },
	) {
		if (!this.enabled) return;

		const keys = params.key ?? [];

		let triggers = this.triggers.filter((trigger) => {
			if (trigger.eventName !== eventName) return false;

			if (
				context &&
				trigger.context !== context &&
				trigger.context !== wildcard
			) {
				return false;
			}

			/** @type {string[]} */
			const triggerKeys = trigger.params?.key ?? [];

			// no keys registered = match every key
			return (
				triggerKeys.length === 0 ||
				keys.some((k) => triggerKeys.includes(k))
			);
		});

		if (filter) {
			triggers = triggers.filter((trigger, i) => filter(trigger, i));
		}

		triggers.forEach((trigger) => {
			if (trigger.enabled) {
				trigger.run(onRun(trigger, event));
			}
		});
	}

	enable() {
		this.enabled = true;
	}

	disable() {
		this.enabled = false;
	}
}
