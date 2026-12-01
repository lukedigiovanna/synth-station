/// <reference types="vite/client" />

import sineWorkletUrl from './sine-worklet.ts?worker&url';

const playButton = document.querySelector<HTMLButtonElement>('#play');
const frequency = document.querySelector<HTMLInputElement>('#frequency');
const frequencyValue =
  document.querySelector<HTMLOutputElement>('#frequency-value');
const status = document.querySelector<HTMLParagraphElement>('#status');

if (!playButton || !frequency || !frequencyValue || !status) {
  throw new Error('Missing playback controls.');
}

let audioContext: AudioContext | undefined;
let oscillator: AudioWorkletNode | undefined;
let playing = false;

frequency.addEventListener('input', () => {
  frequencyValue.value = `${frequency.value} Hz`;
  if (oscillator && audioContext) {
    oscillator.parameters
      .get('frequency')!
      .setTargetAtTime(frequency.valueAsNumber, audioContext.currentTime, 0.01);
  }
});

playButton.addEventListener('click', async () => {
  playButton.disabled = true;

  try {
    audioContext ??= new AudioContext();
    if (!playing) {
      await audioContext.resume();
    }

    if (!oscillator) {
      await audioContext.audioWorklet.addModule(sineWorkletUrl);
      const node = new AudioWorkletNode(audioContext, 'sine-oscillator', {
        numberOfInputs: 0,
        outputChannelCount: [1],
        parameterData: { frequency: frequency.valueAsNumber },
      });
      node.connect(audioContext.destination);
      oscillator = node;
    }

    const gain = oscillator.parameters.get('gain')!;
    const now = audioContext.currentTime;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(playing ? 0 : 0.1, now, 0.005);
    if (playing) {
      gain.setValueAtTime(0, now + 0.08);
    }

    playing = !playing;
    playButton.textContent = playing ? 'Stop' : 'Start';
    status.textContent = playing ? 'Playing' : '';
  } catch (error) {
    console.error(error);
    status.textContent = 'Could not change playback. Try again.';
  } finally {
    playButton.disabled = false;
  }
});
