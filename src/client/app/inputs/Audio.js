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

export const MIN_BPM = 1;
export const MAX_BPM = 300;

/** @typedef {'all' | 'low' | 'mid' | 'high'} BandName */

/** @type {Record<BandName, [number, number]>} */
export const FREQUENCY_BANDS = {
	all: [20, 20000],
	low: [20, 250],
	mid: [250, 4000],
	high: [4000, 20000],
};

class Audio extends Input {
	constructor() {
		super({
			name: 'Audio',
			events: [
				{ name: 'onFFT', controllable: true },
				{ name: 'onBPMProgress', controllable: true },
				{ name: 'onBPM', triggerable: true },
			],
		});

		this.measures = 4;

		/** @type {MediaStream | null} */
		this.stream = null;

		/** @type {number} */
		this.connectionId = 0;

		/** @type {boolean} */
		this.enabled = true;

		/** @type {AudioContext} */
		this.context = new AudioContext();

		/** @type {MediaStreamAudioSourceNode | undefined} */
		this.source = undefined;

		/** @type {AnalyserNode} */
		this.analyser = this.context.createAnalyser();

		this.analyser.fftSize = 2048;
		this.bufferLength = this.analyser.frequencyBinCount;
		this.data = new Uint8Array(this.bufferLength);

		/** @type {Record<BandName, number>} */
		this.bands = { all: 0, low: 0, mid: 0, high: 0 };

		this.master = this.context.createGain();
		this.master.connect(this.analyser);

		this.running = false;
		this._raf = null;

		/** @type {AudioListener[]} */
		this.listeners = [];

		/** @type {MediaDeviceInfo[]} */
		this.devices = [];

		/** @type {number[]} */
		this.taps = [];

		this.time = 0;
		this.elapsed = 0;
		this.lastTap = performance.now();
		this._bpm = 120;
		this._beatsPerMeasure = 4;
		this.bar = 0;
		this.measure = 0;
		this.playhead = 0;

		const events = ['touchend', 'mousedown', 'click'];

		const cleanup = () => {
			events.forEach((e) =>
				document.removeEventListener(e, unlock, true),
			);
		};

		const unlock = () => {
			if (this.context.state === 'running') {
				cleanup();
				return;
			}

			if (
				this.context.state === 'suspended' ||
				this.context.state === 'interrupted'
			) {
				this.context.resume().then(() => {
					if (this.context.state === 'running') {
						cleanup();
					}
				});
			}
		};

		events.forEach((e) => document.addEventListener(e, unlock, true));
	}

	/**
	 *
	 * @param {string} deviceId
	 * @returns {Promise<MediaStream|null>}
	 */
	async connect(deviceId = 'default') {
		this.disconnect();

		const id = ++this.connectionId;

		try {
			const stream = await navigator.mediaDevices.getUserMedia({
				audio: {
					deviceId,
					echoCancellation: false,
					noiseSuppression: false,
				},
				video: false,
			});

			if (id !== this.connectionId) {
				stream.getTracks().forEach((track) => track.stop());
				return null;
			}

			this.stream = stream;

			this.source = this.context.createMediaStreamSource(this.stream);
			this.source.connect(this.master);

			return stream;
		} catch (error) {
			if (id === this.connectionId) {
				console.error(error);
			}

			return null;
		}
	}

	disconnect() {
		this.connectionId++;

		if (this.source) {
			this.source.disconnect();
			this.source = undefined;
		}

		if (this.stream) {
			this.stream.getTracks().forEach((track) => track.stop());
			this.stream = null;
		}
	}

	start() {
		if (this.running) return;

		let lastTime = performance.now();

		/**
		 *
		 * @param {DOMHighResTimeStamp} time
		 */
		const run = (time) => {
			if (!this.running) return;

			const dt = time - lastTime;
			lastTime = time;

			this.update(time, dt);
			this._raf = requestAnimationFrame(run);
		};

		this.running = true;

		this._raf = requestAnimationFrame(run);
	}

	stop() {
		this.running = false;

		if (this._raf) {
			cancelAnimationFrame(this._raf);
			this._raf = null;
		}
	}

	/**
	 *
	 * @param {import('../triggers/Trigger.js').Trigger} trigger
	 */
	isTriggerValid(trigger) {
		const { repetition = 1, offset = 0 } = trigger.params;
		const { beatsPerMeasure } = this;

		const n = beatsPerMeasure;
		const index = (((this.bar - Math.round(offset)) % n) + n) % n;

		if (repetition === -1) {
			return index % 2 === 0;
		}

		const count = Math.min(n, Math.max(1, Math.round(repetition * n)));

		return index < count;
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

		if (this.elapsed >= period) {
			const beats = Math.floor(this.elapsed / period);

			this.elapsed -= beats * period;
			this.playhead = 0;

			const n = this.beatsPerMeasure;
			const total = this.bar + beats;

			this.bar = total % n;
			this.measure =
				(this.measure + Math.floor(total / n)) % this.measures;

			this.runBeatTriggers();
		}

		this.playhead = Math.min(1, this.elapsed / period);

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
		this.updateBands();

		this.runTriggers(
			{
				value: 0,
			},
			{
				eventName: 'onFFT',
				onRun: (trigger) => {
					const {
						range = [0, this.nyquist],
						gain = 1,
						domain = [0, 1],
					} = trigger.params;

					const [minHz, maxHz] = range;

					let value = this.getMeanHz(minHz, maxHz) * gain;
					value = Math.min(1, Math.max(0, value));

					if (domain[0] !== 0 || domain[1] !== 1) {
						value = domain[0] + (domain[1] - domain[0]) * value;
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

	updateBands() {
		for (const [name, [minHz, maxHz]] of Object.entries(FREQUENCY_BANDS)) {
			this.bands[/** @type {BandName} */ (name)] = this.getMeanHz(
				minHz,
				maxHz,
			);
		}
	}

	runBeatTriggers() {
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

	/**
	 *
	 * @param {Uint8Array} data
	 * @param {number} start
	 * @param {number} end
	 * @returns {number}
	 */
	getMean(data, start = 0, end = data.length) {
		const from = Math.max(0, Math.floor(start));
		const to = Math.min(data.length, Math.ceil(end));

		if (to <= from) return 0;

		let sum = 0;

		for (let i = from; i < to; i++) sum += data[i];

		return sum / (to - from) / 255;
	}

	/** @param {number} delta */
	nudge(delta) {
		const n = this.beatsPerMeasure;

		const total = n * this.measures;

		const index = this.measure * n + this.bar + delta;
		const wrapped = ((index % total) + total) % total;

		this.measure = Math.floor(wrapped / n);
		this.bar = wrapped % n;
		this.elapsed = 0;

		this.runBeatTriggers();
	}

	/**
	 * @param {number} measure
	 * @param {number} bar
	 */
	seek(measure, bar) {
		this.measure =
			((measure % this.measures) + this.measures) % this.measures;
		this.bar =
			((bar % this.beatsPerMeasure) + this.beatsPerMeasure) %
			this.beatsPerMeasure;
		this.elapsed = 0;

		this.runBeatTriggers();
	}

	/**
	 *
	 * @param {AudioListener} listener
	 * @returns {() => void}
	 */
	onUpdate(listener) {
		this.listeners.push(listener);

		return () => {
			const index = this.listeners.findIndex((l) => l === listener);

			if (index >= 0) {
				this.listeners.splice(index, 1);
			}
		};
	}

	async listDevices() {
		this.devices = await navigator.mediaDevices.enumerateDevices();
		this.devices = this.devices.filter(
			(device) =>
				device.kind === 'audioinput' && device.deviceId !== 'default',
		);

		return this.devices;
	}

	resync() {
		this.measure = 0;
		this.bar = 0;
		this.elapsed = 0;

		this.runBeatTriggers();
	}

	tap() {
		let now = performance.now();
		let deltaTap = now - this.lastTap;

		if (deltaTap < 2000) {
			this.taps.push(deltaTap);

			if (this.taps.length > 8) {
				this.taps.shift();
			}

			let deltaAverage =
				this.taps.reduce((acc, c) => acc + c, 0) / this.taps.length;
			let bpm = Math.round((60 / deltaAverage) * 1000);

			this.bpm = bpm;
		} else {
			this.taps = [];
		}

		this.resync();

		this.lastTap = now;
	}

	/**
	 * @param {number} minHz
	 * @param {number} maxHz
	 * @returns {[number, number]}
	 */
	hzToBins(minHz, maxHz) {
		const { binWidth, bufferLength } = this;

		let from = Math.ceil(minHz / binWidth);
		let to = Math.floor(maxHz / binWidth) + 1;

		from = Math.min(bufferLength - 1, Math.max(0, from));
		to = Math.min(bufferLength, Math.max(from + 1, to));

		return [from, to];
	}

	/**
	 * Mean level (0 to 1) of a frequency range in Hz.
	 *
	 * @param {number} minHz
	 * @param {number} maxHz
	 * @returns {number}
	 */
	getMeanHz(minHz, maxHz) {
		const [from, to] = this.hzToBins(minHz, maxHz);

		return this.getMean(this.data, from, to);
	}

	/**
	 * Spectrum split into `count` log-spaced bands (equal width per octave),
	 * each a 0 to 1 level. Writes into `out` if given, to avoid allocating per call.
	 *
	 * @param {number} count
	 * @param {object} params
	 * @param {number} [params.minHz]
	 * @param {number} [params.maxHz]
	 * @param {number[]} [params.out]
	 * @returns {number[]}
	 */
	getLogSpectrum(
		count,
		{ minHz = 20, maxHz = 20000, out = new Array(count) },
	) {
		const { binWidth, bufferLength } = this;
		const ratio = maxHz / minHz;

		for (let i = 0; i < count; i++) {
			const lo = minHz * ratio ** (i / count);
			const hi = minHz * ratio ** ((i + 1) / count);

			// half-open [from, to), always at least one bin
			const from = Math.min(bufferLength - 1, Math.floor(lo / binWidth));
			const to = Math.min(
				bufferLength,
				Math.max(from + 1, Math.floor(hi / binWidth)),
			);

			out[i] = this.getMean(this.data, from, to);
		}

		return out;
	}

	get bpm() {
		return this._bpm;
	}

	set bpm(value) {
		if (!Number.isFinite(value)) return;

		this._bpm = Math.min(MAX_BPM, Math.max(MIN_BPM, value));
	}

	get beatsPerMeasure() {
		return this._beatsPerMeasure;
	}

	set beatsPerMeasure(value) {
		const beats = Math.round(value);

		if (!Number.isFinite(beats) || beats < 1) return;

		this._beatsPerMeasure = beats;
		this.bar = this.bar % beats;
	}

	get binWidth() {
		return this.context.sampleRate / this.analyser.fftSize;
	}

	/** Highest representable frequency in Hz */
	get nyquist() {
		return this.context.sampleRate / 2;
	}

	get minDecibels() {
		return this.analyser.minDecibels;
	}

	set minDecibels(value) {
		this.analyser.minDecibels = Math.min(
			value,
			this.analyser.maxDecibels - 1,
		);
	}

	get maxDecibels() {
		return this.analyser.maxDecibels;
	}

	set maxDecibels(value) {
		this.analyser.maxDecibels = Math.max(
			value,
			this.analyser.minDecibels + 1,
		);
	}

	/**
	 * @param {number} min
	 * @param {number} max
	 */
	setDecibelRange(min, max) {
		if (!Number.isFinite(min) || !Number.isFinite(max) || min >= max)
			return;

		if (min >= this.analyser.maxDecibels) {
			// moving the window up: raise max first
			this.analyser.maxDecibels = max;
			this.analyser.minDecibels = min;
		} else {
			// moving down or resizing: set min first
			this.analyser.minDecibels = min;
			this.analyser.maxDecibels = max;
		}
	}

	get smoothing() {
		return this.analyser.smoothingTimeConstant;
	}

	set smoothing(value) {
		this.analyser.smoothingTimeConstant = Math.min(1, Math.max(0, value));
	}
}

export default new Audio();
