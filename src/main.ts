/// <reference types="vite/client" />

import { mountKeyboard } from './keyboard';
import sineWorkletUrl from './sine-worklet.ts?worker&url';
import { A4_FREQUENCY_HZ } from './synthesis-constants';

const playButton = document.querySelector<HTMLButtonElement>('#play');
const frequency = document.querySelector<HTMLInputElement>('#frequency');
const frequencyValue =
  document.querySelector<HTMLOutputElement>('#frequency-value');
const status = document.querySelector<HTMLParagraphElement>('#status');
const keyboard = document.querySelector<HTMLDivElement>('#keyboard');
const keyboardStatus =
  document.querySelector<HTMLParagraphElement>('#keyboard-status');

if (
  !playButton ||
  !frequency ||
  !frequencyValue ||
  !status ||
  !keyboard ||
  !keyboardStatus
) {
  throw new Error('Missing playback controls.');
}

let audioContext: AudioContext | undefined;
let workletReady: Promise<void> | undefined;
let demoOscillator: AudioWorkletNode | undefined;
let playing = false;

async function prepareAudio() {
  const context = (audioContext ??= new AudioContext());
  const resume = context.resume();
  workletReady ??= context.audioWorklet
    .addModule(sineWorkletUrl)
    .catch((error) => {
      workletReady = undefined;
      throw error;
    });
  await Promise.all([resume, workletReady]);
  return context;
}

function createOscillator(context: AudioContext, pitch: number) {
  const node = new AudioWorkletNode(context, 'sine-oscillator', {
    numberOfInputs: 0,
    outputChannelCount: [1],
    parameterData: { frequency: pitch },
  });
  node.connect(context.destination);
  return node;
}

function setGain(node: AudioWorkletNode, level: number) {
  const gain = node.parameters.get('gain')!;
  const now = node.context.currentTime;
  gain.cancelScheduledValues(now);
  gain.setTargetAtTime(level, now, 0.005);
  if (level === 0) {
    gain.setValueAtTime(0, now + 0.08);
  }
}

frequency.valueAsNumber = A4_FREQUENCY_HZ;
frequencyValue.value = `${frequency.value} Hz`;

frequency.addEventListener('input', () => {
  frequencyValue.value = `${frequency.value} Hz`;
  if (demoOscillator && audioContext) {
    demoOscillator.parameters
      .get('frequency')!
      .setTargetAtTime(frequency.valueAsNumber, audioContext.currentTime, 0.01);
  }
});

playButton.addEventListener('click', async () => {
  playButton.disabled = true;

  try {
    const context = await prepareAudio();
    demoOscillator ??= createOscillator(context, frequency.valueAsNumber);

    setGain(demoOscillator, playing ? 0 : 0.1);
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

mountKeyboard(keyboard, keyboardStatus, {
  prepareAudio,
  createOscillator,
  setGain,
});
