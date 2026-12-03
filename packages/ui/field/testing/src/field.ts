import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';

export interface OporFieldHarnessFilters extends BaseHarnessFilters {
  /** The label, as a string or a pattern. */
  label?: string | RegExp;
}

/** Test harness for `opor-field`. Get the control inside with the field's own loader (`getChildLoader`). */
export class OporFieldHarness extends ComponentHarness {
  static hostSelector = 'opor-field';

  private readonly labelEl = this.locatorForOptional('.label');
  private readonly hintEl = this.locatorForOptional('.hint');
  private readonly errorEl = this.locatorForOptional('.error');
  private readonly alertEl = this.locatorFor('[role="alert"]');
  private readonly requiredEl = this.locatorForOptional('.required');

  static with(options: OporFieldHarnessFilters = {}): HarnessPredicate<OporFieldHarness> {
    return new HarnessPredicate(OporFieldHarness, options).addOption('label', options.label, (harness, label) =>
      HarnessPredicate.stringMatches(harness.getLabel(), label),
    );
  }

  async getLabel(): Promise<string | null> {
    return (await (await this.labelEl())?.text())?.trim() || null;
  }

  /** The id of the label (what a control labelled by aria-labelledby points at). */
  async getLabelId(): Promise<string | null> {
    return (await (await this.labelEl())?.getAttribute('id')) ?? null;
  }

  /** The id the `<label for>` points at, or null when the label is plain text. */
  async getLabelFor(): Promise<string | null> {
    return (await (await this.labelEl())?.getAttribute('for')) ?? null;
  }

  async getHint(): Promise<string> {
    return (await (await this.hintEl())?.text()) ?? '';
  }

  async getHintId(): Promise<string | null> {
    return (await (await this.hintEl())?.getAttribute('id')) ?? null;
  }

  async getError(): Promise<string> {
    return (await (await this.errorEl())?.text()) ?? '';
  }

  async getErrorId(): Promise<string | null> {
    return (await (await this.errorEl())?.getAttribute('id')) ?? null;
  }

  /** What the live region says (an error that appeared after the first render). */
  async getAnnouncement(): Promise<string> {
    return (await this.alertEl()).text();
  }

  /** The asterisk is shown (`isRequired`). */
  async isRequired(): Promise<boolean> {
    return !!(await this.requiredEl());
  }

  /** The field is a `role="group"`: nothing inside can be labelled. */
  async isGroup(): Promise<boolean> {
    return (await (await this.host()).getAttribute('role')) === 'group';
  }
}
