const dragDistance = 220;
const minimumAngle = -135;
const maximumAngle = 135;

export function mountKnob(input: HTMLInputElement, unit: string): void {
  const knob = input.parentElement;
  if (!knob) return;

  const min = Number(input.min);
  const max = Number(input.max);
  let drag:
    { pointerId: number; startY: number; startValue: number } | undefined;

  function updateIndicator() {
    const position = (input.valueAsNumber - min) / (max - min);
    const angle = minimumAngle + position * (maximumAngle - minimumAngle);
    knob!.style.setProperty('--knob-angle', `${angle}deg`);
    input.setAttribute('aria-valuetext', `${input.value} ${unit}`);
  }

  input.addEventListener('input', updateIndicator);
  updateIndicator();

  knob.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || drag) return;
    event.preventDefault();
    input.focus({ preventScroll: true });
    knob.setPointerCapture(event.pointerId);
    drag = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startValue: input.valueAsNumber,
    };
  });

  knob.addEventListener('pointermove', (event) => {
    if (drag?.pointerId !== event.pointerId) return;
    const delta = ((drag.startY - event.clientY) / dragDistance) * (max - min);
    const next = Math.min(
      max,
      Math.max(min, Math.round(drag.startValue + delta)),
    );
    if (next === input.valueAsNumber) return;
    input.valueAsNumber = next;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });

  knob.addEventListener('lostpointercapture', (event) => {
    if (drag?.pointerId === event.pointerId) drag = undefined;
  });
}
