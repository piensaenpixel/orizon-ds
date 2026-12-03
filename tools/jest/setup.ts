// Shared Jest setup of the opor libraries: zoneless TestBed (the components run on signals only) and an axe matcher.
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import axe from 'axe-core';

setupZonelessTestEnv();

// jsdom has no canvas and logs an error when asked for one. axe asks (label-content-name-mismatch measures text on a
// canvas when a control is named by aria-labelledby); without a context it skips that measurement.
Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { configurable: true, writable: true, value: () => null });

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace jest {
    interface Matchers<R> {
      /** Runs axe on the element (attached to the document). jsdom cannot compute colour contrast: Storybook checks it. */
      toHaveNoAxeViolations(): Promise<R>;
    }
  }
}

expect.extend({
  async toHaveNoAxeViolations(element: Element) {
    const { violations } = await axe.run(element, { rules: { 'color-contrast': { enabled: false } } });
    const pass = violations.length === 0;
    const list = violations.map((v) => `- ${v.id}: ${v.help}\n${v.nodes.map((n) => `    ${n.html}`).join('\n')}`).join('\n');
    return { pass, message: () => (pass ? 'Expected axe violations, found none' : `axe found ${violations.length} violation(s):\n${list}`) };
  },
});
