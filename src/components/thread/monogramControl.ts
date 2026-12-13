const revolution = Math.PI * 2;

/** Drive rotation from the existing scene clock, without a second render loop. */
export function monogramControl(button: HTMLButtonElement) {
  let angle = 0;
  let target = 0;
  let initialX = 0;
  let origin = 0;
  let width = 1;
  let pointer: number | null = null;
  let dragged = false;

  const press = (event: PointerEvent) => {
    if (event.button !== 0 || !event.isPrimary) return;
    pointer = event.pointerId;
    button.setPointerCapture(pointer);
    width = Math.max(1, button.offsetWidth);
    origin = target = angle;
    initialX = event.clientX;
    dragged = false;
  };
  const move = (event: PointerEvent) => {
    if (pointer !== event.pointerId) return;
    const dx = event.clientX - initialX;
    if (Math.abs(dx) > 4) dragged = true;
    target = origin + dx / width * revolution;
  };
  const release = (event: PointerEvent) => {
    if (pointer !== event.pointerId) return;
    pointer = null;
    target = Math.round((target + (target - angle) * .52) / revolution) * revolution;
  };
  const spin = (event: MouseEvent) => {
    if (!dragged || event.detail === 0) target += revolution;
    dragged = false;
  };
  button.addEventListener('pointerdown', press);
  button.addEventListener('pointermove', move);
  button.addEventListener('lostpointercapture', release);
  button.addEventListener('click', spin);
  return {
    update(dt: number) {
      angle += (target - angle) * (1 - Math.exp(-dt * (pointer === null ? 5 : 19)));
      return angle;
    },
    dispose() {
      button.removeEventListener('pointerdown', press);
      button.removeEventListener('pointermove', move);
      button.removeEventListener('lostpointercapture', release);
      button.removeEventListener('click', spin);
    },
  };
}
