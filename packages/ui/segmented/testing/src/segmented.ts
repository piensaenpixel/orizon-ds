import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters, type TestKey } from '@angular/cdk/testing';
import type { OporSegmentedSize } from '@opor/ui/segmented';
import { oporDescribeFilters } from '@opor/ui/internal';

export interface OporSegmentHarnessFilters extends BaseHarnessFilters {
  /** The segment's visible text, as a string or a pattern. */
  text?: string | RegExp;
  /** The `label` of an icon-only segment, as a string or a pattern. */
  label?: string | RegExp;
  selected?: boolean;
  disabled?: boolean;
}

export interface OporSegmentedHarnessFilters extends BaseHarnessFilters {
  /** The group's `label`, as a string or a pattern. */
  label?: string | RegExp;
}

/** Test harness for `button[opor-segment]`. */
export class OporSegmentHarness extends ComponentHarness {
  static hostSelector = 'button[opor-segment]';

  private readonly text = this.locatorFor('.text');

  static with(options: OporSegmentHarnessFilters = {}): HarnessPredicate<OporSegmentHarness> {
    return new HarnessPredicate(OporSegmentHarness, options)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text))
      .addOption('label', options.label, (harness, label) => HarnessPredicate.stringMatches(harness.getLabel(), label))
      .addOption('selected', options.selected, async (harness, selected) => (await harness.isSelected()) === selected)
      .addOption('disabled', options.disabled, async (harness, disabled) => (await harness.isDisabled()) === disabled);
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }

  /** Presses a key on the segment (`TestKey.RIGHT_ARROW`…), as a keyboard user would. */
  async press(key: TestKey | string): Promise<void> {
    return (await this.host()).sendKeys(key);
  }

  /** The visible text, without the icon. */
  async getText(): Promise<string> {
    return (await this.text()).text();
  }

  /** The `label` of an icon-only segment (aria-label), or null. */
  async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  async isSelected(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-checked')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getProperty<boolean>('disabled')) === true;
  }

  /** Whether Tab reaches it: only the selected segment (or the first enabled one) does. */
  async isTabStop(): Promise<boolean> {
    const host = await this.host();
    return !(await host.getProperty<boolean>('disabled')) && (await host.getProperty<number>('tabIndex')) >= 0;
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }
}

/** Test harness for `opor-segmented`. */
export class OporSegmentedHarness extends ComponentHarness {
  static hostSelector = 'opor-segmented';

  static with(options: OporSegmentedHarnessFilters = {}): HarnessPredicate<OporSegmentedHarness> {
    return new HarnessPredicate(OporSegmentedHarness, options).addOption('label', options.label, (harness, label) =>
      HarnessPredicate.stringMatches(harness.getLabel(), label),
    );
  }

  /** The segments, optionally filtered. */
  async getOptions(filters: OporSegmentHarnessFilters = {}): Promise<OporSegmentHarness[]> {
    return this.locatorForAll(OporSegmentHarness.with(filters))();
  }

  /** The selected segment, or null. */
  async getSelected(): Promise<OporSegmentHarness | null> {
    return this.locatorForOptional(OporSegmentHarness.with({ selected: true }))();
  }

  /** Clicks the first segment that matches. */
  async select(filters: OporSegmentHarnessFilters): Promise<void> {
    const [option] = await this.getOptions(filters);
    if (!option) throw new Error(`OporSegmentedHarness: no segment matches ${oporDescribeFilters(filters)}`);
    return option.click();
  }

  /** The group's name: its `label` (aria-label). */
  async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  async getSize(): Promise<OporSegmentedSize> {
    return (await (await this.host()).getAttribute('data-size')) as OporSegmentedSize;
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-disabled')) === 'true';
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-invalid')) === 'true';
  }
}
