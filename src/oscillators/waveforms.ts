import { TAU } from '../synthesis-constants';

function pulse(dutyCycle: number) {
  const threshold = TAU * dutyCycle;
  return (phase: number) => (phase < threshold ? 1 : -1);
}

export const waveforms = [
  { label: 'Sine', sample: Math.sin },
  { label: 'Square', sample: pulse(0.5) },
  {
    label: 'Triangle',
    sample: (phase: number) => 1 - 4 * Math.abs(phase / TAU - 0.5),
  },
  { label: 'Sawtooth', sample: (phase: number) => (2 * phase) / TAU - 1 },
  { label: 'Pulse (25%)', sample: pulse(0.25) },
];
