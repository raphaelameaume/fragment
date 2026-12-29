declare module '@fragment/hooks' {
	type Parameters = {
		exportDir: string | undefined;
		params: Record<string, any>;
	};
	type CaptureParameters = Parameters & {
		encoding: string;
		quality: number;
		count: number;
		/** Undefined when capturing a single image */
		index?: number;
		pixelsPerInch: number;
	};
	type AfterCaptureParameters = CaptureParameters & {
		/** Filename without extension */
		name: string;
	};
	type RecordParameters = Parameters & {
		/** Filename without extension */
		name: string;
		format: string;
		framerate: number;
		duration: number | undefined;
		quality: number;
		codec: string;
		imageEncoding: string;
	};

	type Listener<P extends Parameters> = (parameters: P) => Function | void;
	type CaptureListener = Listener<CaptureParameters>;
	type AfterCaptureListener = Listener<AfterCaptureParameters>;
	type RecordListener = Listener<RecordParameters>;

	function onBeforeCapture(listener: CaptureListener, context?: string): void;
	function onAfterCapture(
		listener: AfterCaptureListener,
		context?: string,
	): void;
	function onBeforeRecord(listener: RecordListener, context?: string): void;
	function onAfterRecord(listener: RecordListener, context?: string): void;
}
