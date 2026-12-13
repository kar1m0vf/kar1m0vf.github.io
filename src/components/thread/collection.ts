import { Box3, Group, Vector3 } from 'three';
import { createKit, disposeSculptures } from './sculptureKit';
import { createFormA } from './formsA';
import { createFormB } from './formsB';
import { selectedWork } from '../../data/work';

export function createCollection() {
  const kit = createKit();
  const root = new Group();
  const forms = selectedWork.map((_, i) => {
    const form = i < 3 ? createFormA(i, kit) : createFormB(i, kit);
    const bounds = new Box3().setFromObject(form);
    const size = bounds.getSize(new Vector3());
    const pivot = new Group();
    pivot.add(form);
    form.position.sub(bounds.getCenter(new Vector3()));
    const mount = new Group();
    mount.add(pivot);
    pivot.scale.setScalar(4 / Math.max(size.x, size.y, size.z));
    root.add(mount);
    return mount;
  });
  let current = 0;
  let requested = 0;
  let direction = 1;
  let turn = 1;

  return {
    root,
    select(index: number, instant: boolean) {
      if (instant) { current = requested = index; turn = 1; return; }
      if (index === requested) return;
      direction = ((index - current + forms.length) % forms.length) > forms.length / 2 ? -1 : 1;
      requested = index;
      turn = requested === current ? 1 : 0;
    },
    update(dt: number, elapsed: number, x: number, y: number, approach: number) {
      turn = Math.min(1, turn + dt * 1.52);
      if (turn === 1) current = requested;
      const progress = turn * turn * (3 - 2 * turn);
      forms.forEach((form, index) => {
        form.visible = index === requested || index === current;
        if (!form.visible) return;
        const offset = (index === requested ? 1 - progress : -progress) * direction;
        const weight = 1 - Math.abs(offset);
        form.position.set(offset * 1.55, .064 * Math.sin(elapsed * .78) - offset * .55, -3 * Math.abs(offset));
        form.rotation.set(-.045 + .045 * Math.cos(elapsed * .56) + y * .21, x * .38 + Math.sin(elapsed * .46) * .23 + offset * 2.5 + approach, -.055 * Math.cos(elapsed * .47) - offset * .2);
        form.scale.setScalar(.0001 + weight ** .77);
      });
    },
    dispose: () => disposeSculptures(root, kit),
  };
}
