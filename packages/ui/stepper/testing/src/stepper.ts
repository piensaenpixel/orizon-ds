import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import type { OporStepperOrientation } from '@opor/ui/stepper';

export interface OporStepHarnessFilters extends BaseHarnessFilters {
  /** The visible name of the step, as a string or a pattern. */
  text?: string | RegExp;
  isCurrent?: boolean;
  isDone?: boolean;
}

/** Test harness for one step of an `opor-stepper`. */
export class OporStepHarness extends ComponentHarness {
  static hostSelector = '.opor-stepper .step';

  static with(options: OporStepHarnessFilters = {}): HarnessPredicate<OporStepHarness> {
    return new HarnessPredicate(OporStepHarness, options)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text))
      .addOption('isCurrent', options.isCurrent, async (harness, current) => (await harness.isCurrent()) === current)
      .addOption('isDone', options.isDone, async (harness, done) => (await harness.isDone()) === done);
  }

  /** The visible name, without the marker and the hidden ", done". */
  async getText(): Promise<string> {
    return (await (await this.host()).text({ exclude: '.marker, .opor-visually-hidden' })).trim();
  }

  /** The text a screen reader reads, including the hidden ", done". */
  async getAccessibleText(): Promise<string> {
    return (await (await this.host()).text({ exclude: '.marker' })).replace(/\s+/g, ' ').trim();
  }

  /** The step on screen (`aria-current="step"`). */
  async isCurrent(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-current')) === 'step';
  }

  async isDone(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-done')) !== null;
  }

  /** A step after `reached`: natively disabled. */
  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getProperty<boolean>('disabled')) === true;
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }
}

export interface OporStepperHarnessFilters extends BaseHarnessFilters {
  /** The name of the navigation (its heading, or its label), as a string or a pattern. */
  label?: string | RegExp;
}

/** Test harness for `opor-stepper`. */
export class OporStepperHarness extends ComponentHarness {
  static hostSelector = 'opor-stepper';

  private readonly heading = this.locatorForOptional('.heading');

  static with(options: OporStepperHarnessFilters = {}): HarnessPredicate<OporStepperHarness> {
    return new HarnessPredicate(OporStepperHarness, options).addOption('label', options.label, (harness, label) =>
      HarnessPredicate.stringMatches(harness.getLabel(), label),
    );
  }

  /** The steps, in order, optionally filtered. */
  async getSteps(filters: OporStepHarnessFilters = {}): Promise<OporStepHarness[]> {
    return this.locatorForAll(OporStepHarness.with(filters))();
  }

  /** The step on screen, or null. */
  async getCurrent(): Promise<OporStepHarness | null> {
    return this.locatorForOptional(OporStepHarness.with({ isCurrent: true }))();
  }

  async getOrientation(): Promise<OporStepperOrientation> {
    return (await (await this.host()).getAttribute('data-orientation')) as OporStepperOrientation;
  }

  /** The heading over the vertical list, or null. */
  async getHeading(): Promise<string | null> {
    const heading = await this.heading();
    return heading ? heading.text() : null;
  }

  /** The name of the navigation: the heading when it has one, else its label. */
  async getLabel(): Promise<string | null> {
    return (await this.getHeading()) ?? (await this.host()).getAttribute('aria-label');
  }
}
