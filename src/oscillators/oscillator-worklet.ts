import { A4_FREQUENCY_HZ, TAU } from '../synthesis-constants';
import { waveforms } from './waveforms';

// The worklet runs in its own global scope. TypeScript's DOM library
// does not declare the processor-side Web Audio API.
declare const sampleRate: number;
declare abstract class AudioWorkletProcessor {}
declare function registerProcessor(
  name: string,
  processor: typeof AudioWorkletProcessor,
): void;

class Oscillator extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'frequency', defaultValue: A4_FREQUENCY_HZ },
      { name: 'gain', defaultValue: 0 },
      {
        name: 'waveform',
        defaultValue: 0,
        minValue: 0,
        maxValue: waveforms.length - 1,
        automationRate: 'k-rate',
      },
    ];
  }

  private phase = 0;

  process(
    _inputs: Float32Array[][],
    outputs: Float32Array[][],
    {
      frequency,
      gain,
      waveform,
    }: Record<'frequency' | 'gain' | 'waveform', Float32Array>,
  ): boolean {
    const channel = outputs[0][0];
    if (gain.length === 1 && gain[0] === 0) {
      channel.fill(0);
      return true;
    }

    const { sample } = waveforms[Math.round(waveform[0])];
    for (let index = 0; index < channel.length; index++) {
      const pitch = frequency[frequency.length === 1 ? 0 : index];
      const amplitude = gain[gain.length === 1 ? 0 : index];
      channel[index] = sample(this.phase) * amplitude;
      this.phase = (this.phase + (TAU * pitch) / sampleRate) % TAU;
    }

    return true;
  }
}

registerProcessor('oscillator', Oscillator);
