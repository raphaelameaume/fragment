import { Input } from './Input';

export class Touch extends Input {
	constructor() {
		super({
			name: 'Touch',
			events: [
				{ name: 'onTouchStart', triggerable: true },
				{ name: 'onTouchEnd', triggerable: true },
				{ name: 'onTouchMove', triggerable: true },
			],
		});
	}

	/**
	 * @param {TouchEvent} event
	 * @param {string} context
	 */
	onTouchStart(event, context) {
		this.runTriggers(event, {
			context,
			eventName: 'onTouchStart',
		});
	}

	/**
	 * @param {TouchEvent} event
	 * @param {string} context
	 */
	onTouchEnd(event, context) {
		this.runTriggers(event, {
			context,
			eventName: 'onTouchEnd',
		});
	}

	/**
	 * @param {TouchEvent} event
	 * @param {string} context
	 */
	onTouchMove(event, context) {
		this.runTriggers(event, {
			context,
			eventName: 'onTouchMove',
		});
	}
}

export default new Touch();
