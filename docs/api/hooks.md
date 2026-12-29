# Hooks

Hooks provide a way to trigger functions in your sketch on specific features from `fragment`. They need to be declared in `init()` or `setup()` functions of your sketchs otherwise you might need to handle the subscriptions manually (not recommended).

## Usage

Hooks can be imported through a special alias `@fragment/hooks`.

```js
import { onAfterCapture } from '@fragment/hooks';

let seed = randomSeed();

export let init = () => {
  onAfterCapture(() => {
    seed = randomSeed();
  });
};

export let update = () => {
  random.setSeed(seed);
};
```

Fragment takes care of removing the subscriptions between each change of the sketch so you don't need to, as long as they are declared inside `init()`.

#### `onBeforeCapture`
- Type: `(callback({ encoding: string, quality: number, count: number, index?: number, pixelsPerInch: number, exportDir?: string, params: { props: SketchProps } }): function) => function`

Register a callback that will run before the canvas is captured (either through `Cmd+S` or the `Capture` button of the Exports module). Returns a function to unregister the callback.

#### `onAfterCapture`
- Type:  `(callback({ name: string, encoding: string, quality: number, count: number, index?: number, pixelsPerInch: number, exportDir?: string, params: { props: SketchProps } }): File | File[] | function) => function`

Register a callback that will run after the canvas is captured (either through `Cmd+S` or the `Capture` button of the Exports module). Returns a function to unregister the callback.

`name` is the filename of the captured image, without its extension. When capturing several images, `index` is the position of the image in the batch; it is `undefined` for a single capture.

The callback can return a file, or an array of files, to save with the image:

| name | type | description |
|---|---|---|
| `filename` | `string` | Filename with its extension |
| `data` | `string \| Blob` | Content of the file |
| `encoding` | `'base64'` | Only needed when `data` is a Data URL, such as the result of `canvas.toDataURL()` |
| `exportDir` | `string` | Defaults to the directory of the image |

```js
onAfterCapture(({ name, params }) => ({
  filename: `${name}.txt`,
  data: `seed: ${params.props.seed.value}`,
}));
```

The files are saved, and committed with `Cmd/Ctrl + K`, together with the image. The callback has to be synchronous: promises are ignored, like any other value.

#### `onBeforeRecord`
- Type: `(callback({ name: string, format: string, framerate: number, duration?: number, quality: number, codec: string, imageEncoding: string, exportDir?: string, params: { props: SketchProps } })) => function`

Register a callback that will run before the canvas is recorded (either through `Ctrl+Shift+S` or the `Record` button of the Exports module). Returns a function to unregister the callback.

#### `onAfterRecord`
- Type: `(callback({ name: string, format: string, framerate: number, duration?: number, quality: number, codec: string, imageEncoding: string, exportDir?: string, params: { props: SketchProps } })) => function`

Register a callback that will run after the canvas is recorded (either through `Ctrl+Shift+S` or the `Record` button of the Exports module). Returns a function to unregister the callback.
