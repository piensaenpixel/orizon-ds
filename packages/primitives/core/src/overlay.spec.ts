import { oporConnectedPositions } from './overlay';

describe('oporConnectedPositions', () => {
  it('opens below and aligned to the start by default, flipping above when there is no room', () => {
    const [main, flip] = oporConnectedPositions();
    expect(main).toMatchObject({ originY: 'bottom', overlayY: 'top', originX: 'start', overlayX: 'start', offsetY: 4 });
    expect(flip).toMatchObject({ originY: 'top', overlayY: 'bottom', offsetY: -4 });
  });

  it('places a layer at the end side, centred', () => {
    const [main] = oporConnectedPositions('end', 'center', 8);
    expect(main).toMatchObject({ originX: 'end', overlayX: 'start', originY: 'center', overlayY: 'center', offsetX: 8 });
  });
});
