/// <reference types="vite/client" />

import { mountKeyboard } from './keyboard';
import oscillatorWorkletUrl from './oscillators/oscillator-worklet.ts?worker&url';
import { waveforms } from './oscillators/waveforms';
import { A4_FREQUENCY_HZ } from './synthesis-constants';
import { mountWaveformViews } from './waveform-views';
import './styles/layout.css';

const playButton = document.querySelector<HTMLButtonElement>('#play');
const waveform = document.querySelector<HTMLSelectElement>('#waveform');
const frequency = document.querySelector<HTMLInputElement>('#frequency');
const frequencyValue =
  document.querySelector<HTMLOutputElement>('#frequency-value');
const status = document.querySelector<HTMLParagraphElement>('#status');
const keyboard = document.querySelector<HTMLDivElement>('#keyboard');
const keyboardStatus =
  document.querySelector<HTMLParagraphElement>('#keyboard-status');

if (
  !playButton ||
  !waveform ||
  !frequency ||
  !frequencyValue ||
  !status ||
  !keyboard ||
  !keyboardStatus
) {
  throw new Error('Missing playback controls.');
}

let audioContext: AudioContext | undefined;
let output: AnalyserNode | undefined;
let workletReady: Promise<void> | undefined;
let demoOscillator: AudioWorkletNode | undefined;
let playing = false;
const oscillators = new Set<AudioWorkletNode>();

const { drawPreview, monitorOutput } = mountWaveformViews();

for (const { label } of waveforms) {
  waveform.add(new Option(label));
}
drawPreview(waveforms[waveform.selectedIndex]);

waveform.addEventListener('change', () => {
  const index = waveform.selectedIndex;
  for (const oscillator of oscillators) {
    oscillator.parameters.get('waveform')!.value = index;
  }
  drawPreview(waveforms[index]);
});

async function prepareAudio() {
  const context = (audioContext ??= new AudioContext());
  const resume = context.resume();
  workletReady ??= context.audioWorklet
    .addModule(oscillatorWorkletUrl)
    .catch((error) => {
      workletReady = undefined;
      throw error;
    });
  await Promise.all([resume, workletReady]);
  if (!output) {
    output = context.createAnalyser();
    output.connect(context.destination);
    monitorOutput(output, context.sampleRate);
  }
  return context;
}

function createOscillator(context: AudioContext, pitch: number) {
  const node = new AudioWorkletNode(context, 'oscillator', {
    numberOfInputs: 0,
    outputChannelCount: [1],
    parameterData: { frequency: pitch, waveform: waveform!.selectedIndex },
  });
  node.connect(output ?? context.destination);
  oscillators.add(node);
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
