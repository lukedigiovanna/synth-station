import './styles/keyboard.css';
import { A4_FREQUENCY_HZ, SEMITONES_PER_OCTAVE } from './synthesis-constants';

type KeyboardAudio = {
  prepareAudio: () => Promise<AudioContext>;
  createOscillator: (context: AudioContext, pitch: number) => AudioWorkletNode;
  setGain: (voice: AudioWorkletNode, level: number) => void;
};

const notes = [
  'C4',
  'C♯4',
  'D4',
  'D♯4',
  'E4',
  'F4',
  'F♯4',
  'G4',
  'G♯4',
  'A4',
  'A♯4',
  'B4',
  'C5',
];

export function mountKeyboard(
  keyboard: HTMLElement,
  status: HTMLElement,
  { prepareAudio, createOscillator, setGain }: KeyboardAudio,
): void {
  const releaseKeys: (() => void)[] = [];
  let whiteKeys = 0;

  for (const [semitone, note] of notes.entries()) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'piano-key';
    button.textContent = note;
    if (note.includes('♯')) {
      button.classList.add('piano-key--sharp');
      button.style.setProperty('--key-position', `${(whiteKeys / 8) * 100}%`);
      button.setAttribute('aria-label', note.replace('♯', ' sharp '));
    } else {
      whiteKeys++;
    }

    // A4 is nine semitones above C4.
    const pitch =
      A4_FREQUENCY_HZ * 2 ** ((semitone - 9) / SEMITONES_PER_OCTAVE);
    const held = new Set<number | string>();
    let voice: AudioWorkletNode | undefined;

    async function press(input: number | string) {
      if (held.has(input)) return;
      held.add(input);
      if (held.size > 1) return;

      button.classList.add('is-held');
      status.textContent = '';

      try {
        const context = await prepareAudio();
        if (held.size === 0) return;
        voice ??= createOscillator(context, pitch);
        setGain(voice, 0.06);
      } catch (error) {
        console.error(error);
        release();
        status.textContent = 'Could not play the note. Try again.';
      }
    }

    function release(input?: number | string) {
      if (input === undefined) held.clear();
      else if (!held.delete(input)) return;

      if (held.size > 0) return;
      button.classList.remove('is-held');
      if (voice) setGain(voice, 0);
    }

    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      button.setPointerCapture(event.pointerId);
      void press(event.pointerId);
    });
    for (const eventType of [
      'pointerup',
      'pointercancel',
      'lostpointercapture',
    ] as const) {
      button.addEventListener(eventType, (event) => release(event.pointerId));
    }
    button.addEventListener('keydown', (event) => {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      event.preventDefault();
      void press(event.key);
    });
    button.addEventListener('keyup', (event) => release(event.key));
    button.addEventListener('blur', () => {
      release(' ');
      release('Enter');
    });

    releaseKeys.push(release);
    keyboard.append(button);
  }

  window.addEventListener('blur', () => {
    for (const release of releaseKeys) release();
  });
}
