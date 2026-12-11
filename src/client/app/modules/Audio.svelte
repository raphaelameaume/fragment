<script>
	import { onMount } from 'svelte';

	import { resize } from '../attachments/resize.js';
	import AudioInput, { MIN_BPM, MAX_BPM } from '../inputs/Audio.js';
	import AudioState from '../state/audio.svelte.js';
	import Module from '../ui/Module.svelte';
	import Field from '../ui/Field.svelte';
	import FieldGroup from '../ui/FieldGroup.svelte';
	import FieldInputRow from '../ui/fields/FieldInputRow.svelte';
	import FieldSpace from '../ui/FieldSpace.svelte';

	let { id, headless = false, ...restProps } = $props();

	/** @type {HTMLDivElement|undefined} */
	let containerFFT;
	/** @type {HTMLCanvasElement|undefined} */
	let canvasFFT;
	/** @type {CanvasRenderingContext2D | null} */
	let contextFFT = null;
	/** @type {HTMLDivElement|undefined} */
	let containerBPM;
	/** @type {HTMLCanvasElement|undefined} */
	let canvasBPM;
	/** @type {CanvasRenderingContext2D | null} */
	let contextBPM = null;
	/** @type {number} */
	let pixelRatio;
	/** @type {(() => void) | undefined} */
	let offUpdate;

	/**
	 *
	 * @param {HTMLDivElement} container
	 * @param {HTMLCanvasElement} canvas
	 */
	function resizeCanvas(container, canvas) {
		canvas.width = 1;
		canvas.height = 0;

		const { offsetWidth, offsetHeight } = container;
		canvas.width = offsetWidth * pixelRatio;
		canvas.height = offsetHeight * pixelRatio;
	}

	onMount(() => {
		pixelRatio = window.devicePixelRatio;

		if (canvasFFT) {
			contextFFT = canvasFFT.getContext('2d');
		}

		if (canvasBPM) {
			contextBPM = canvasBPM.getContext('2d');
		}

		onresize();

		offUpdate = AudioInput.onUpdate(() => {
			drawFFT();
		});

		return () => {
			if (offUpdate) {
				offUpdate();
			}
		};
	});

	function drawBPM() {
		drawBackground();
		drawBar();
	}

	const drawBackground = () => {
		const { beatsPerMeasure } = AudioState;

		if (!canvasBPM || !contextBPM) return;

		const { width, height } = canvasBPM;

		contextBPM.clearRect(0, 0, width, height);

		const barCount = beatsPerMeasure * 4;

		for (let i = 1; i < barCount; i++) {
			let x = i * (width / barCount);

			if (i % beatsPerMeasure === 0) {
				x -= 1;
				contextBPM.lineWidth = 2 * pixelRatio;
				contextBPM.strokeStyle = 'black';
			} else {
				contextBPM.lineWidth = 1 * pixelRatio;
				contextBPM.strokeStyle = '#101010';
			}

			contextBPM.beginPath();
			contextBPM.moveTo(x, 0);
			contextBPM.lineTo(x, height);
			contextBPM.stroke();
		}
	};

	const drawBar = () => {
		const { bar, measure, beatsPerMeasure } = AudioState;

		if (!canvasBPM || !contextBPM) return;

		const barWidth =
			canvasBPM.width / (beatsPerMeasure * AudioInput.measures);
		const barHeight = canvasBPM.height;

		const fillWidth = Math.round(barWidth - 8 * pixelRatio);
		const fillHeight = Math.round(barHeight - 8 * pixelRatio);

		const t = bar + measure * beatsPerMeasure;

		const x = Math.round(t * barWidth + barWidth * 0.5 - fillWidth * 0.5);
		const y = Math.round(canvasBPM.height * 0.5 - fillHeight * 0.5);

		contextBPM.fillStyle = '#177bd0';
		contextBPM.beginPath();
		contextBPM.roundRect(x, y, fillWidth, fillHeight, 3);
		contextBPM.fill();
	};

	const barsCount = 128;
	const bars = new Array(barsCount);

	const drawFFT = () => {
		if (!canvasFFT || !contextFFT) return;

		AudioInput.getLogSpectrum(barsCount, {
			out: bars,
		});

		const { width, height } = canvasFFT;

		contextFFT.clearRect(0, 0, width, height);

		const slot = width / barsCount;
		const gap = Math.round(1 * pixelRatio);
		const barWidth = Math.max(1, Math.floor(slot - gap));

		for (let i = 0; i < barsCount; i++) {
			const barHeight = bars[i] * height;
			const l = 60 * (i / barsCount) + 20;

			contextFFT.fillStyle = `hsl(208deg 80% ${l}%)`;
			contextFFT.fillRect(
				i * slot,
				height - barHeight,
				barWidth,
				barHeight,
			);
		}
	};

	$effect(() => {
		drawBPM();
	});

	function onresize() {
		pixelRatio = window.devicePixelRatio || 1;

		if (canvasFFT && containerFFT) {
			resizeCanvas(containerFFT, canvasFFT);
		}

		if (canvasBPM && containerBPM) {
			resizeCanvas(containerBPM, canvasBPM);
		}

		drawBPM();
		drawFFT();
	}
</script>

<Module {id} {headless} name="audio" {...restProps}>
	<Field
		key="pause"
		displayName={null}
		params={{
			label: AudioState.running ? 'pause' : 'resume',
			triggerable: false,
		}}
		value={() => {
			AudioState.running = !AudioState.running;
		}}
	/>
	<FieldGroup name="fft">
		<Field
			key="device"
			value={AudioState.deviceId}
			params={{
				options: [
					{ label: 'none', value: undefined },
					{ label: 'default', value: 'default' },
					...AudioState.devices.map((device) => ({
						label: device.label,
						value: device.deviceId,
					})),
				],
			}}
			onchange={(value) => {
				if (!AudioState.running) {
					AudioState.running = true;
				}

				AudioState.deviceId = value;
			}}
		/>
		<Field
			key="dB"
			value={[AudioState.minDecibels, AudioState.maxDecibels]}
			params={{ min: -120, max: 0, step: 1, suffix: 'dB' }}
			onchange={(value) => {
				AudioState.minDecibels = value[0];
				AudioState.maxDecibels = value[1];
			}}
		/>
		<Field
			key="smoothing"
			value={AudioState.smoothing}
			params={{ min: 0, max: 0.99, step: 0.01 }}
			onchange={(value) => {
				AudioState.smoothing = value;
			}}
		/>
		<Field key="fft" displayName={null} value={null}>
			<FieldSpace height={10} />
			<div
				class="container container-fft"
				bind:this={containerFFT}
				{@attach resize(onresize)}
			>
				<canvas
					class="canvas"
					bind:this={canvasFFT}
					width="1"
					height="0"
					style="width:100%; height: 100%;"
				></canvas>
			</div>
			<FieldSpace height={10} />
		</Field>

		<Field
			key="gain"
			value={AudioState.gain * 100}
			params={{ min: 0, max: 100, step: 1, suffix: '%' }}
			onchange={(value) => {
				AudioState.gain = value / 100;
			}}
		/>
	</FieldGroup>

	<FieldGroup name="bpm">
		<Field
			key="tap"
			params={{ label: 'tap' }}
			displayName={null}
			value={() => {
				AudioState.tap();
			}}
		/>
		<Field
			key="resync"
			displayName={null}
			params={{ label: 'resync' }}
			value={() => {
				AudioState.resync();
			}}
		/>

		<Field key="bpm-visualizer" displayName={null} value={null}>
			<div class="bpm-grid" style="--measures: {AudioInput.measures}">
				{#each { length: AudioInput.measures } as _, measure}
					<div
						class="bpm-measure"
						style="--beats: {AudioState.beatsPerMeasure}"
					>
						{#each { length: AudioState.beatsPerMeasure } as _, bar}
							<button
								class="cell"
								class:active={measure === AudioState.measure &&
									bar === AudioState.bar}
								onclick={() => {
									AudioState.seek(measure, bar);
								}}
							>
								<span class="visually-hidden">
									Measure {measure}; Bar {bar}
								</span>
							</button>
						{/each}
					</div>
				{/each}
			</div>
		</Field>
		<Field
			key="time"
			value={AudioState.beatsPerMeasure}
			onchange={(value) => {
				AudioState.beatsPerMeasure = value;
			}}
			params={{
				options: [
					{ label: '2/4', value: 2 },
					{ label: '3/4', value: 3 },
					{ label: '4/4', value: 4 },
				],
			}}
		/>

		<Field
			key="bpm"
			value={AudioState.bpm}
			params={{
				step: 1,
				min: MIN_BPM,
				max: MAX_BPM,
			}}
			onchange={(value) => {
				AudioState.bpm = /** @type {number} */ (value);
			}}
		/>
		<FieldInputRow --grid-template-columns="1fr 1fr 1fr 1fr 1fr 1fr">
			<Field
				params={{ label: '-', triggerable: false }}
				displayName={null}
				value={() => {
					AudioState.bpm -= 1;
				}}
			/>
			<Field
				params={{ label: '+', triggerable: false }}
				displayName={null}
				value={() => {
					AudioState.bpm += 1;
				}}
			/>
			<Field
				params={{ label: '↤', triggerable: false }}
				displayName={null}
				value={() => {
					AudioState.nudge(-1);
				}}
			/>
			<Field
				params={{ label: '↦', triggerable: false }}
				displayName={null}
				value={() => {
					AudioState.nudge(1);
				}}
			/>

			<Field
				params={{ label: '/2', triggerable: false }}
				displayName={null}
				value={() => {
					AudioState.bpm /= 2;
				}}
			/>
			<Field
				params={{ label: '*2', triggerable: false }}
				displayName={null}
				value={() => {
					AudioState.bpm *= 2;
				}}
			/>
		</FieldInputRow>
	</FieldGroup>
</Module>

<style>
	.container {
		position: relative;
		width: 100%;
	}

	.container-fft {
		aspect-ratio: 2 / 0.4;
	}

	.canvas {
		width: 100%;
		height: 100%;
		border-radius: var(--fragment-input-border-radius);
		border: 1px solid var(--fragment-input-border-color);
		background-color: var(--fragment-input-background-color);
	}

	.bpm-grid {
		display: grid;
		width: 100%;
		height: var(--fragment-input-height);
		gap: 3px; /* the gap between bars */

		grid-template-columns: repeat(var(--measures), 1fr);
	}

	.bpm-measure {
		display: grid;
		grid-template-columns: repeat(var(--beats), 1fr);
		gap: 1px;

		border-radius: var(--fragment-input-border-radius);
		border: 1px solid var(--fragment-input-border-color);
		background-color: #101010;
	}

	.cell {
		position: relative;
		z-index: 0;

		background-color: var(--fragment-input-background-color);
		/*background-color: transparent;*/

		&:first-child {
			border-radius: calc(var(--fragment-input-border-radius) - 1px) 0 0
				calc(var(--fragment-input-border-radius) - 1px);
		}

		&:last-child {
			border-radius: 0 calc(var(--fragment-input-border-radius) - 1px)
				calc(var(--fragment-input-border-radius) - 1px) 0;
		}

		&:after {
			content: '';
			position: absolute;
			inset: 3px;
			border-radius: 1px;
			opacity: 0;
			background-color: var(--fragment-accent-color);
		}
	}

	.cell.active::after {
		opacity: 1;
	}

	:global(body:not(.fragment-dragging)) .cell:not(:disabled):hover {
		z-index: 1;
		box-shadow: inset 0 0 0 1px var(--fragment-accent-color);
	}

	:global(body:not(.fragment-dragging)) .cell:not(:disabled):active,
	:global(body:not(.fragment-dragging)) .cell:not(:disabled):focus-visible {
		z-index: 2;
		box-shadow: 0 0 0 2px
			var(--box-shadow-color-active, var(--fragment-accent-color));
	}
</style>
