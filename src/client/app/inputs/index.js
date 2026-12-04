import { Input } from './Input';
import Audio from './Audio';
import Keyboard from './Keyboard';
import MIDI from './MIDI';
import Mouse from './Mouse';
import Pointer from './Pointer';
import Touch from './Touch';

/** @type {Input[]} */
export const Inputs = [Audio, Mouse, Keyboard, Touch, Pointer, MIDI];

export { Audio, Mouse, Keyboard, MIDI, Pointer, Touch };

/** @param {string|undefined} name */
export const getInputByName = (name) =>
	Inputs.find((input) => input.name === name);
