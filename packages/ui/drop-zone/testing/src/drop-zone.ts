import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';

export interface OporDropZoneHarnessFilters extends BaseHarnessFilters {
  /** The label (what to drop), as a string or a pattern. */
  label?: string | RegExp;
}

/** Test harness for `opor-drop-zone`. */
export class OporDropZoneHarness extends ComponentHarness {
  static hostSelector = 'opor-drop-zone';

  private readonly button = this.locatorFor('button.zone');
  private readonly labelEl = this.locatorFor('.label');
  private readonly hintEl = this.locatorForOptional('.hint');
  private readonly fileInput = this.locatorFor('input[type="file"]');

  static with(options: OporDropZoneHarnessFilters = {}): HarnessPredicate<OporDropZoneHarness> {
    return new HarnessPredicate(OporDropZoneHarness, options).addOption('label', options.label, (harness, label) =>
      HarnessPredicate.stringMatches(harness.getLabel(), label),
    );
  }

  /** The label: the button's text and name. */
  async getLabel(): Promise<string | null> {
    return (await (await this.labelEl()).text()).trim() || null;
  }

  /** The hint under the label, or null. */
  async getHint(): Promise<string | null> {
    const hint = await this.hintEl();
    return hint ? (await hint.text()).trim() || null : null;
  }

  /** The ids in the button's aria-describedby. */
  async getDescribedBy(): Promise<string[]> {
    return ((await (await this.button()).getAttribute('aria-describedby')) ?? '').split(' ').filter(Boolean);
  }

  /** The `accept` of the file picker, or null. */
  async getAccept(): Promise<string | null> {
    return (await this.fileInput()).getAttribute('accept');
  }

  async isMultiple(): Promise<boolean> {
    return (await this.fileInput()).getProperty<boolean>('multiple');
  }

  /** Clicks the zone, as a person would (opens the picker unless `hasPicker` is false). */
  async click(): Promise<void> {
    return (await this.button()).click();
  }

  async isDisabled(): Promise<boolean> {
    return (await this.button()).getProperty<boolean>('disabled');
  }

  /** Files are being dragged over it. */
  async isOver(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-over')) !== null;
  }

  async focus(): Promise<void> {
    return (await this.button()).focus();
  }

  async isFocused(): Promise<boolean> {
    return (await this.button()).isFocused();
  }
}
