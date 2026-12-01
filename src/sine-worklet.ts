import { A4_FREQUENCY_HZ, TAU } from './synthesis-constants';

// The worklet runs in its own global scope. TypeScript's DOM library
// does not declare the processor-side Web Audio API.
declare const sampleRate: number;
declare abstract class AudioWorkletProcessor {}
declare function registerProcessor(
  name: string,
  processor: typeof AudioWorkletProcessor,
): void;

class SineOscillator extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'frequency', defaultValue: A4_FREQUENCY_HZ },
      { name: 'gain', defaultValue: 0 },
    ];
  }

  private phase = 0;

  process(
    _inputs: Float32Array[][],
    outputs: Float32Array[][],
    { frequency, gain }: Record<'frequency' | 'gain', Float32Array>,
  ): boolean {
    const channel = outputs[0][0];
    if (gain.length === 1 && gain[0] === 0) {
      channel.fill(0);
      return true;
    }

    for (let index = 0; index < channel.length; index++) {
      const pitch = frequency[frequency.length === 1 ? 0 : index];
      const amplitude = gain[gain.length === 1 ? 0 : index];
      channel[index] = Math.sin(this.phase) * amplitude;
      this.phase = (this.phase + (TAU * pitch) / sampleRate) % TAU;
    }

    return true;
  }
}

registerProcessor('sine-oscillator', SineOscillator);
