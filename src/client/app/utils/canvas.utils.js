/*
https://github.com/mattdesl/canvas-sketch/blob/24f6bb2bbdfdfd72a698a0b8a0962ad843fb7688/lib/save.js
*/

import { VIDEO_FORMATS } from '../state/exports.svelte';
import { GIFRecorder } from '../lib/canvas-recorder/GIFRecorder';
import { FrameRecorder } from '../lib/canvas-recorder/FrameRecorder';
import { MediaBunnyRecorder } from '../lib/canvas-recorder/MediaBunnyRecorder';
import { exportCanvas } from '../lib/canvas-recorder/utils';
import { map } from './math.utils';
import { createDataURLFromBlob, saveFiles } from './file.utils';

/**
 * @typedef {Object} ScreenshotOptions
 * @property {number} [index] - Optional frame index
 * @property {string} [name='Screenshot'] - Filename without extension
 * @property {string} [exportDir] - Export directory path
 * @property {Record<string, any>} [params={}] - Additional parameters
 * @property {string} [encoding='png'] - Image encoding format
 * @property {number} [quality=100] - Image quality (1-100)
 * @property {number} [pixelsPerInch=72] - Image DPI
 */

/**
 * @typedef {Object} RecordCanvasOptions
 * @property {import('../state/exports.svelte.js').VideoFormat} [format='mp4'] - Output format
 * @property {number} [framerate=25] - Frames per second
 * @property {number} [duration=Infinity] - Recording duration in seconds
 * @property {number} [quality=100] - Recording quality (1-100)
 * @property {boolean} [realtime=true]
 * @property {string} [name='Record'] - Filename without extension
 * @property {import('../lib/canvas-recorder/MediaBunnyRecorder').VideoCodec} [codec] - Video codec
 * @property {string} [exportDir] - Export directory path
 * @property {string} [imageEncoding] - Image encoding for frame exports
 * @property {import('../lib/canvas-recorder/CanvasRecorder').CanvasRecorderStartCallback} [onStart] - Callback when recording starts
 * @property {import('../lib/canvas-recorder/CanvasRecorder').CanvasRecorderTickCallback} [onTick] - Callback on each frame
 * @property {import('../lib/canvas-recorder/CanvasRecorder').CanvasRecorderCompleteCallback} [onComplete] - Callback when recording completes
 * @property {Record<string, any>} [params={}] - Additional parameters
 */

/**
 * Capture and save a screenshot of a canvas
 * @param {HTMLCanvasElement} canvas - The canvas to capture
 * @param {ScreenshotOptions} [options={}] - Screenshot options
 * @returns {{ filename: string, exportDir: string | undefined, data: string, encoding: string }}
 */
export function screenshotCanvas(
	canvas,
	{
		index,
		encoding = 'png',
		quality = 100,
		pixelsPerInch = 72,
		name = 'Screenshot',
		exportDir,
		params = {},
	} = {},
) {
	let { extension, dataURL } = exportCanvas(canvas, {
		encoding: `image/${encoding}`,
		encodingQuality: map(quality, 1, 100, 0, 1),
		pixelsPerInch,
	});

	return {
		filename: `${name}${extension}`,
		exportDir,
		data: dataURL,
		encoding: 'base64',
	};
}

/**
 * Record video using MediaBunny recorder
 * @param {HTMLCanvasElement} canvas - The canvas to record
 * @param {import('../lib/canvas-recorder/MediaBunnyRecorder').MediaBunnyRecorderOptions} options - Recording options
 * @returns {MediaBunnyRecorder}
 */
function record(canvas, options) {
	let recorder = new MediaBunnyRecorder(canvas, options);
	recorder.start();

	return recorder;
}

/**
 * Record GIF animation
 * @param {HTMLCanvasElement} canvas - The canvas to record
 * @param {import('../lib/canvas-recorder/CanvasRecorder').CanvasRecorderOptions} options - Recording options
 * @returns {GIFRecorder}
 */
function recordGIF(canvas, options) {
	let recorder = new GIFRecorder(canvas, options);
	recorder.start();

	return recorder;
}

/**
 * Record individual frames
 * @param {HTMLCanvasElement} canvas - The canvas to record
 * @param {import('../lib/canvas-recorder/FrameRecorder').FrameRecorderOptions} options - Recording options
 * @returns {FrameRecorder}
 */
function recordFrames(canvas, options) {
	let recorder = new FrameRecorder(canvas, options);
	recorder.start();

	return recorder;
}

/**
 * Start recording canvas output
 * @param {HTMLCanvasElement} canvas - The canvas to record
 * @param {RecordCanvasOptions} [options={}] - Recording options
 * @returns {MediaBunnyRecorder | GIFRecorder | FrameRecorder | undefined}
 */
export function recordCanvas(
	canvas,
	{
		format = 'mp4',
		framerate = 25,
		duration = Infinity,
		quality = 100,
		realtime = true,
		codec = 'avc',
		imageEncoding,
		name = 'Record',
		exportDir,
		params = {},
		onStart = () => {},
		onTick = () => {},
		onComplete = () => {},
	} = {},
) {
	/**
	 * Handle recording completion
	 * @param {Blob | Blob[] | null} result - Recording result (blob or array of blobs)
	 * @returns {Promise<void>}
	 */
	async function complete(result) {
		const files = [];

		if (Array.isArray(result)) {
			const frmt =
				format === VIDEO_FORMATS.FRAMES ? imageEncoding : format;

			for (let i = 0; i < result.length; i++) {
				const index = `${i}`.padStart(`${result.length}`.length, '0');
				const filename = `${name}-${index}.${frmt}`;
				const blob = result[i];
				const data = await createDataURLFromBlob(blob);

				files.push({
					filename,
					data,
					blob,
					exportDir,
					encoding: 'base64',
				});
			}
		} else if (result) {
			const blob = result;
			const data = await createDataURLFromBlob(blob);

			files.push({
				filename: `${name}.${format}`,
				data,
				blob,
				encoding: 'base64',
				exportDir,
			});
		}

		await saveFiles(files);
		onComplete(result);
	}

	const options = {
		framerate,
		format,
		duration,
		quality,
		realtime,
		onStart,
		onTick,
		onComplete: complete,
	};

	let recorder;

	if (
		[
			VIDEO_FORMATS.MKV,
			VIDEO_FORMATS.MOV,
			VIDEO_FORMATS.MP4,
			VIDEO_FORMATS.WEBM,
		].includes(format)
	) {
		recorder = record(canvas, {
			...options,
			codec,
		});
	} else if (format === VIDEO_FORMATS.GIF) {
		recorder = recordGIF(canvas, options);
	} else if (format === VIDEO_FORMATS.FRAMES) {
		recorder = recordFrames(canvas, {
			...options,
			imageEncoding,
		});
	}

	if (!recorder) {
		console.error(`Cannot find matching recorder`);
	}

	return recorder;
}
