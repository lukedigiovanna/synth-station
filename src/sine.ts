export function fillSine(
  samples: Float32Array,
  sampleRate: number,
  frequency: number,
  gain: number,
): void {
  for (let index = 0; index < samples.length; index++) {
    samples[index] = Math.random() * 2 - 1;
  }

  // const radiansPerSample = (2 * Math.PI * frequency) / sampleRate;
  // const fadeSamples = Math.max(1, Math.round(sampleRate * 0.2));
  // const lastSample = samples.length - 1;

  // for (let index = 0; index < samples.length; index++) {
  //   const fade = Math.min(
  //     1,
  //     index / fadeSamples,
  //     (lastSample - index) / fadeSamples,
  //   );
  //   samples[index] = Math.sin(index * radiansPerSample) * gain * fade;
  // }
}
