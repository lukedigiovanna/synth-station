import { TAU } from './synthesis-constants';
import './styles/waveforms.css';

const windowSeconds = 0.01;
const minimumScopeScale = 0.125;

function drawWaveform(
  context: CanvasRenderingContext2D,
  samples: Float32Array,
  start = 0,
  length = samples.length,
  scale = 1,
): void {
  const { width, height } = context.canvas;
  const center = height / 2;

  context.clearRect(0, 0, width, height);
  context.beginPath();
  context.strokeStyle = '#344351';
  context.lineWidth = 1;
  for (let division = 1; division < 10; division++) {
    const x = (division * width) / 10;
    context.moveTo(x, 0);
    context.lineTo(x, height);
  }
  context.moveTo(0, center);
  context.lineTo(width, center);
  context.stroke();

  context.beginPath();
  context.strokeStyle = '#e2eae9';
  context.lineWidth = 2;
  for (let index = 0; index < length; index++) {
    const x = (index * width) / (length - 1);
    const y = center - (samples[start + index] / scale) * height * 0.4;
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  }
  context.stroke();
}

export function mountWaveformViews() {
  const previewCanvas =
    document.querySelector<HTMLCanvasElement>('#waveform-preview');
  const preview = previewCanvas?.getContext('2d');
  const scope = document
    .querySelector<HTMLCanvasElement>('#oscilloscope')
    ?.getContext('2d');

  function drawPreview({
    label,
    sample,
  }: {
    label: string;
    sample: (phase: number) => number;
  }) {
    if (!preview || !previewCanvas) return;
    previewCanvas.setAttribute(
      'aria-label',
      `One cycle of a ${label.toLowerCase()} wave`,
    );
    const cycle = Float32Array.from({ length: 257 }, (_, index) =>
      sample((TAU * index) / 256),
    );
    drawWaveform(preview, cycle);
  }
  if (scope) drawWaveform(scope, new Float32Array(2));

  function monitorOutput(analyser: AnalyserNode, sampleRate: number) {
    if (!scope) return;

    const windowLength = Math.round(sampleRate * windowSeconds) + 1;
    // Keep 20 ms of history for triggering in addition to the visible window.
    const triggerHistory = Math.ceil(sampleRate * 0.02);
    analyser.fftSize = 2 ** Math.ceil(Math.log2(windowLength + triggerHistory));
    const samples = new Float32Array(analyser.fftSize);

    function render() {
      analyser.getFloatTimeDomainData(samples);
      const latestStart = samples.length - windowLength;
      let start = latestStart;

      // Align to the most recent rising zero crossing with a full window ahead.
      for (
        let index = latestStart;
        index > latestStart - triggerHistory;
        index--
      ) {
        if (samples[index - 1] <= 0 && samples[index] > 0) {
          start = index;
          break;
        }
      }

      let scale = minimumScopeScale;
      for (let index = start; index < start + windowLength; index++) {
        scale = Math.max(scale, Math.abs(samples[index]));
      }
      drawWaveform(scope!, samples, start, windowLength, scale);
      requestAnimationFrame(render);
    }

    requestAnimationFrame(render);
  }

  return { drawPreview, monitorOutput };
}
