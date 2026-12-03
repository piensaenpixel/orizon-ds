import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import type { OporStepListVariant, OporStepStatus } from '@opor/ui/step-list';

export interface OporStepListItemHarnessFilters extends BaseHarnessFilters {
  /** The step's title (its default slot), as a string or a pattern. */
  text?: string | RegExp;
  status?: OporStepStatus;
}

export interface OporStepListHarnessFilters extends BaseHarnessFilters {
  /** The list's `label`, as a string or a pattern. */
  label?: string | RegExp;
}

/** Test harness for one `opor-step-list-item`. */
export class OporStepListItemHarness extends ComponentHarness {
  static hostSelector = 'opor-step-list-item';

  private readonly title = this.locatorFor('.title');
  private readonly hidden = this.locatorFor('.title > .opor-visually-hidden');
  private readonly detail = this.locatorFor('.detail');
  private readonly meta = this.locatorFor('.meta');

  static with(options: OporStepListItemHarnessFilters = {}): HarnessPredicate<OporStepListItemHarness> {
    return new HarnessPredicate(OporStepListItemHarness, options)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text))
      .addOption('status', options.status, async (harness, status) => (await harness.getStatus()) === status);
  }

  /** The visible title, without the hidden status words. */
  async getText(): Promise<string> {
    return (await (await this.title()).text({ exclude: '.opor-visually-hidden' })).trim();
  }

  async getStatus(): Promise<OporStepStatus> {
    return (await (await this.host()).getAttribute('data-status')) as OporStepStatus;
  }

  /** The words screen readers hear for the status ("done", or its `statusLabel`). */
  async getStatusText(): Promise<string> {
    return (await (await this.hidden()).text()).replace(/^,\s*/, '');
  }

  /** What a screen reader reads for the title: "Network, done". */
  async getAccessibleText(): Promise<string> {
    return (await (await this.title()).text()).replace(/\s+/g, ' ').trim();
  }

  /** The line under the title (`[slot=detail]`), or an empty string. */
  async getDetail(): Promise<string> {
    return (await this.detail()).text();
  }

  /** The text at the end (`[slot=meta]`), or an empty string. */
  async getMeta(): Promise<string> {
    return (await this.meta()).text();
  }

  /** The running step (`aria-current="step"`). */
  async isCurrent(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-current')) === 'step';
  }
}

/** Test harness for `opor-step-list`. */
export class OporStepListHarness extends ComponentHarness {
  static hostSelector = 'opor-step-list';

  static with(options: OporStepListHarnessFilters = {}): HarnessPredicate<OporStepListHarness> {
    return new HarnessPredicate(OporStepListHarness, options).addOption('label', options.label, (harness, label) =>
      HarnessPredicate.stringMatches(harness.getLabel(), label),
    );
  }

  /** The steps, in order, optionally filtered. */
  async getSteps(filters: OporStepListItemHarnessFilters = {}): Promise<OporStepListItemHarness[]> {
    return this.locatorForAll(OporStepListItemHarness.with(filters))();
  }

  /** The running step, or null. */
  async getCurrent(): Promise<OporStepListItemHarness | null> {
    return this.locatorForOptional(OporStepListItemHarness.with({ status: 'running' }))();
  }

  /** The list's name: its `label` (aria-label). */
  async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  async getVariant(): Promise<OporStepListVariant> {
    return (await (await this.host()).getAttribute('data-variant')) as OporStepListVariant;
  }
}
