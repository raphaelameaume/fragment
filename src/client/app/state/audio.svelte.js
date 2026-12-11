import { hydrate, persist } from '@fragment/state/utils.svelte';
import AudioInput from '../inputs/Audio.js';

class Audio {
	/** @type {string|undefined} */
	deviceId = $state(undefined);
	/** @type {number} */
	#bpm = $state(120);
	/** @type {boolean} */
	running = $state(false);
	/** @type {number} */
	beatsPerMeasure = $state(4);
	/** @type {number} */
	gain = $state(1);
	/** @type {Uint8Array} */
	fft = $state(new Uint8Array());
	/** @type {number} */
	bar = $state(0);
	/** @type {number} */
	measure = $state(0);
	/** @type {number} */
	minDecibels = $state(-100);
	/** @type {number} */
	maxDecibels = $state(-30);
	/** @type {number} */
	smoothing = $state(0.8);
	/** @type {MediaDeviceInfo[]} */
	devices = $state.raw([]);
	/** @type {import('../triggers/Audio.js').AudioTrigger[]} */
	triggersTap = $state([]);
	/** @type {import('../triggers/Audio.js').AudioTrigger[]} */
	triggersGain = $state([]);
	/** @type {import('../triggers/Audio.js').AudioTrigger[]} */
	triggersSync = $state([]);
	/** @type {import('../triggers/Audio.js').AudioTrigger[]} */
	triggersBPM = $state([]);

	constructor() {
		this.key = `audio`;

		$effect.root(() => {
			$effect(() => {
				if (!__BUILD__) {
					persist(this.key, {
						deviceId: this.deviceId,
						bpm: this.bpm,
						beatsPerMeasure: this.beatsPerMeasure,
						gain: this.gain,
						minDecibels: this.minDecibels,
						maxDecibels: this.maxDecibels,
						smoothing: this.smoothing,
						running: this.running,
						triggersTap: this.triggersTap,
						triggersGain: this.triggersGain,
						triggersSync: this.triggersSync,
						triggersBPM: this.triggersBPM,
					});
				}
			});

			$effect(() => {
				const deviceId = this.deviceId;

				if (!deviceId) {
					AudioInput.disconnect();
					return;
				}

				AudioInput.connect(deviceId).then((stream) => {
					if (stream) {
						this.refreshDevices();
					} else if (!stream && this.deviceId === deviceId) {
						this.deviceId = undefined;
					}
				});

				return () => AudioInput.disconnect();
			});

			$effect(() => {
				if (this.running) {
					AudioInput.start();
				} else {
					AudioInput.stop();
				}

				return () => AudioInput.stop();
			});

			$effect(() => {
				AudioInput.master.gain.value = this.gain;
			});

			$effect(() => {
				AudioInput.beatsPerMeasure = this.beatsPerMeasure;
			});

			$effect(() => {
				AudioInput.smoothing = this.smoothing;
			});

			$effect(() => {
				AudioInput.setDecibelRange(this.minDecibels, this.maxDecibels);
			});

			const off = AudioInput.onUpdate((data) => {
				this.fft = data;
				this.bar = AudioInput.bar;
				this.measure = AudioInput.measure;

				if (AudioInput.bpm !== this.#bpm) {
					this.#bpm = AudioInput.bpm;
				}
			});

			const onDeviceChange = () => this.refreshDevices();

			navigator.mediaDevices?.addEventListener(
				'devicechange',
				onDeviceChange,
			);
			this.refreshDevices();

			return () => {
				off();
				navigator.mediaDevices?.removeEventListener(
					'devicechange',
					onDeviceChange,
				);
			};
		});

		hydrate(this.key, this);
	}

	get bpm() {
		return this.#bpm;
	}

	/** The input is the clamp authority (1-300, ignores NaN/Infinity). */
	set bpm(value) {
		AudioInput.bpm = value;
		this.#bpm = AudioInput.bpm;
	}

	tap() {
		AudioInput.tap();
		this.#sync();
	}

	resync() {
		AudioInput.resync();
		this.#sync();
	}

	/** @param {number} delta */
	nudge(delta) {
		AudioInput.nudge(delta);
		this.#sync();
	}

	/**
	 * @param {number} measure
	 * @param {number} bar
	 */
	seek(measure, bar) {
		AudioInput.seek(measure, bar);
		this.#sync();
	}

	async refreshDevices() {
		try {
			this.devices = await AudioInput.listDevices();
		} catch (error) {
			console.error(error);
		}
	}

	#sync() {
		this.#bpm = AudioInput.bpm;
		this.bar = AudioInput.bar;
		this.measure = AudioInput.measure;
	}

	/**
	 * @param {number} min
	 * @param {number} max
	 */
	setDecibelRange(min, max) {
		if (!Number.isFinite(min) || !Number.isFinite(max) || min >= max)
			return;

		this.minDecibels = min;
		this.maxDecibels = max;
	}
}

export default new Audio();
