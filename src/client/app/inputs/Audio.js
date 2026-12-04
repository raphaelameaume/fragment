import { hydrate, persist } from '../state/utils.svelte.js';
import { Input } from './Input';

/**
 * @typedef {Uint8Array} AudioData
 */

/**
 * @typedef {Object} AudioEvent
 * @property {number} bar
 * @property {number} measure
 * @property {number} playhead
 * @property {number} value
 */

/**
 * @callback AudioListener
 * @param {AudioData} data
 * @returns {void}
 */

class Audio extends Input {
	static LOCAL_STORAGE_KEY_REQUEST = 'audio.requested';

	constructor() {
		super({
			name: 'Audio',
			events: [
				{ name: 'onFFT', controllable: true },
				{ name: 'onBPMProgress', controllable: true },
				{ name: 'onBPM', triggerable: true },
			],
		});

		/** @type {MediaStream | null} */
		this.stream = null;

		/** @type {Promise<MediaStream|null> | null} */
		this.pendingStream = null;

		/** @type {boolean} */
		this.enabled = true;

		/** @type {AudioContext} */
		this.context = new AudioContext();

		this.requesting = false;
		this.requested = false;

		/** @type {AnalyserNode} */
		this.analyser = this.context.createAnalyser();

		this.analyser.fftSize = 256;
		this.bufferLength = this.analyser.frequencyBinCount;
		this.data = new Uint8Array(this.bufferLength);

		this.master = this.context.createGain();
		this.master.connect(this.analyser);

		/** @type {AudioListener[]} */
		this.listeners = [];

		/** @type {MediaDeviceInfo[]} */
		this.devices = [];

		/** @type {number[]} */
		this.taps = [];

		this.bpm = 120;
		this.time = 0;
		this.elapsed = 0;
		this.lastTap = performance.now();
		this.beatsPerMeasure = 4;
		this.bar = 0;
		this.measure = 0;

		const unlock = () => {
			if (
				this.context.state === 'suspended' ||
				this.context.state === 'interrupted'
			) {
				this.context.resume();

				document.removeEventListener('touchend', unlock, true);
				document.removeEventListener('mousedown', unlock, true);
				document.removeEventListener('click', unlock, true);
			}
		};

		document.addEventListener('touchend', unlock, true);
		document.addEventListener('mousedown', unlock, true);
		document.addEventListener('click', unlock, true);

		document.addEventListener('touchend', unlock, true);
		document.addEventListener('mousedown', unlock, true);
		document.addEventListener('click', unlock, true);

		if (hydrate(Audio.LOCAL_STORAGE_KEY_REQUEST) === 'true') {
			this.request();
		}
	}

	start() {
		let lastTime = performance.now();

		/**
		 *
		 * @param {DOMHighResTimeStamp} time
		 */
		const run = (time) => {
			let dt = time - lastTime;
			lastTime = time;

			this.update(time, dt);
			this._raf = requestAnimationFrame(run);
		};

		this._raf = requestAnimationFrame(run);
	}

	/**
	 *
	 * @param {import('../triggers/Trigger.js').Trigger} trigger
	 */
	add(trigger) {
		super.add(trigger);

		if (this.stream === null && this.pendingStream === null) {
			this.request();
		}
	}

	stop() {
		if (this._raf) {
			cancelAnimationFrame(this._raf);
			this._raf = null;
		}

		if (this.stream) {
			this.stream.getTracks().forEach((track) => {
				track.stop();
			});
		}

		this.requested = false;
	}

	/**
	 *
	 * @param {import('../triggers/Trigger.js').Trigger} trigger
	 */
	isTriggerValid(trigger) {
		const { beatsPerMeasure } = this;
		const barIndices = Array.from({ length: beatsPerMeasure }).map(
			(_, index) => index,
		);
		const { repetition = 1, offset = 0 } = trigger.params;

		let validBarIndices = [...barIndices];

		if (repetition !== 1) {
			// the more the repetition, the more indices
			const r = (1 - repetition) * beatsPerMeasure;

			validBarIndices = validBarIndices.slice(
				0,
				validBarIndices.length - r,
			);

			// handle 2 / 4 without affecting others

			if (repetition === -1) {
				validBarIndices = [0, 2];
			}

			// handle offset
			validBarIndices = validBarIndices.map(
				(index) => (index + offset) % beatsPerMeasure,
			);
		}

		return validBarIndices.includes(this.bar);
	}

	/**
	 *
	 * @param {number} time
	 * @param {number} deltaTime
	 */
	update(time, deltaTime) {
		this.time = time;
		this.elapsed += deltaTime;

		const period = (60 / this.bpm) * 1000;

		if (this.elapsed > period) {
			this.elapsed = 0;
			this.playhead = 0;

			this.bar = this.bar < this.beatsPerMeasure - 1 ? this.bar + 1 : 0;
			this.measure =
				(this.bar === 0 ? this.measure + 1 : this.measure) %
				this.beatsPerMeasure;

			this.runTriggers(
				{
					bar: this.bar,
					measure: this.measure,
					playhead: this.playhead,
					beatsPerMeasure: this.beatsPerMeasure,
				},
				{
					eventName: 'onBPM',
					filter: (trigger) => this.isTriggerValid(trigger),
				},
			);
		}

		this.playhead = this.elapsed / period;

		if (this.elapsed + deltaTime > period) {
			this.playhead = 1;
		}

		/** @type {AudioEvent} */
		const event = {
			bar: this.bar,
			measure: this.measure,
			playhead: this.playhead,
			value: this.playhead,
		};

		this.runTriggers(event, {
			eventName: 'onBPMProgress',
			filter: (trigger) => this.isTriggerValid(trigger),
			onRun: (trigger, event) => {
				let value =
					trigger.params.direction < 0
						? 1 - event.value
						: event.value;

				if (
					trigger.params.domain &&
					(trigger.params.domain[0] !== 0 ||
						trigger.params.domain[1] !== 1)
				) {
					value =
						trigger.params.domain[0] +
						(trigger.params.domain[1] - trigger.params.domain[0]) *
							value;
				}

				return {
					...event,
					value,
				};
			},
		});

		this.analyser.getByteFrequencyData(this.data);

		const fftMean = this.getMean(this.data);

		this.runTriggers(
			{
				value: fftMean,
			},
			{
				eventName: 'onFFT',
				onRun: (trigger, event) => {
					let value = event.value;

					value *= trigger.params.fftGain ?? 1;

					if (
						trigger.params.domain &&
						(trigger.params.domain[0] !== 0 ||
							trigger.params.domain[1] !== 1)
					) {
						value =
							trigger.params.domain[0] +
							(trigger.params.domain[1] -
								trigger.params.domain[0]) *
								value;
					}

					return {
						value,
					};
				},
			},
		);

		this.listeners.forEach((listener) => {
			listener(this.data);
		});
	}

	/**
	 *
	 * @param {Uint8Array} data
	 * @param {number} start
	 * @param {number} end
	 * @returns {number}
	 */
	getMean(data, start = 0, end = data.length) {
		const cols = data.slice(start, end);

		return (
			data.reduce((sum, freq) => {
				sum += freq / this.analyser.fftSize;

				return sum;
			}, 0) / cols.length
		);
	}

	/**
	 *
	 * @param {AudioListener} listener
	 */
	onUpdate(listener) {
		this.listeners.push(listener);
	}

	async listDevices() {
		this.devices = await navigator.mediaDevices.enumerateDevices();
		this.devices = this.devices.filter(
			(device) =>
				device.kind === 'audioinput' && device.deviceId !== 'default',
		);

		return this.devices;
	}

	/**
	 *
	 * @param {string} deviceId
	 * @returns {Promise<MediaStream|null>}
	 */
	async request(deviceId = 'default') {
		if (this.stream) {
			return this.stream;
		}

		if (this.pendingStream) {
			return this.pendingStream;
		}

		this.pendingStream = navigator.mediaDevices
			.getUserMedia({
				audio: {
					deviceId,
					echoCancellation: false,
					noiseSuppression: false,
				},
				video: false,
			})
			.then((stream) => {
				this.stream = stream;
				persist(Audio.LOCAL_STORAGE_KEY_REQUEST, 'true');

				if (this.source) {
					this.source.disconnect(this.master);
				}

				this.source = this.context.createMediaStreamSource(this.stream);
				this.source.connect(this.master);

				this.start();

				return stream;
			})
			.catch((error) => {
				persist(Audio.LOCAL_STORAGE_KEY_REQUEST, null);
				console.error(error);

				return null;
			})
			.finally(() => {
				this.pendingStream = null;
			});

		return this.pendingStream;
	}

	resync() {
		this.measure = 0;
		this.bar = 0;
		this.elapsed = 0;
	}

	tap() {
		let now = performance.now();
		let deltaTap = now - this.lastTap;

		if (deltaTap < 2000) {
			this.taps.push(deltaTap);

			let deltaAverage =
				this.taps.reduce((acc, c) => acc + c, 0) / this.taps.length;
			let bpm = Math.round((60 / deltaAverage) * 1000);

			this.bpm = bpm;

			this.resync();
		} else {
			this.taps = [];
		}

		this.lastTap = now;
	}
}

export default new Audio();
