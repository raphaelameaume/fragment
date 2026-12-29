import { Input } from './Input';

export class Pointer extends Input {
	constructor() {
		super({
			name: 'Pointer',
			events: [
				{ name: 'onPointerDown', triggerable: true },
				{ name: 'onPointerUp', triggerable: true },
				{ name: 'onPointerMove', triggerable: true },
			],
		});
	}

	/**
	 * @param {MouseEvent} event
	 * @param {string} context
	 */
	onPointerDown(event, context) {
		this.runTriggers(event, {
			context,
			eventName: 'onPointerDown',
		});
	}

	/**
	 * @param {PointerEvent} event
	 * @param {string} context
	 */
	onPointerUp(event, context) {
		this.runTriggers(event, {
			context,
			eventName: 'onPointerUp',
		});
	}

	/**
	 * @param {PointerEvent} event
	 * @param {string} context
	 */
	onPointerMove(event, context) {
		this.runTriggers(event, {
			context,
			eventName: 'onPointerMove',
		});
	}
}

export default new Pointer();
