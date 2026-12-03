import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import { OporSelectHarness, type OporSelectOptionHarness, type OporSelectOptionHarnessFilters } from '@opor/ui/select/testing';

export interface OporPresetSelectHarnessFilters extends BaseHarnessFilters {
  /** The text the list shows (a preset, or "Custom…"). */
  valueText?: string | RegExp;
}

/** Test harness for `opor-preset-select`: its list is an `opor-select`, its custom value a free field. */
export class OporPresetSelectHarness extends ComponentHarness {
  static hostSelector = 'opor-preset-select';

  private readonly list = this.locatorForOptional(OporSelectHarness);
  private readonly freeEl = this.locatorForOptional('input');

  static with(options: OporPresetSelectHarnessFilters = {}): HarnessPredicate<OporPresetSelectHarness> {
    return new HarnessPredicate(OporPresetSelectHarness, options).addOption('valueText', options.valueText, (harness, text) =>
      HarnessPredicate.stringMatches(harness.getValueText(), text),
    );
  }

  /** The text the list shows: the preset's label, or "Custom…" ('' without presets). */
  async getValueText(): Promise<string> {
    return (await (await this.list())?.getValueText()) ?? '';
  }

  async isOpen(): Promise<boolean> {
    return (await (await this.list())?.isOpen()) ?? false;
  }

  async open(): Promise<void> {
    await (await this.listOrThrow()).open();
  }

  async close(): Promise<void> {
    await (await this.list())?.close();
  }

  /** The list button has focus. */
  async isTriggerFocused(): Promise<boolean> {
    return (await (await this.list())?.isTriggerFocused()) ?? false;
  }

  /** The name of the open list, or null while it is closed. */
  async getPanelLabel(): Promise<string | null> {
    return (await (await this.list())?.getPanelLabel()) ?? null;
  }

  /** The options of the open list (the presets and "Custom…"). */
  async getOptions(filters: OporSelectOptionHarnessFilters = {}): Promise<OporSelectOptionHarness[]> {
    return (await this.listOrThrow()).getOptions(filters);
  }

  /** Opens the list and picks the first option that matches (`{ text: 'Custom…' }` opens the free field). */
  async select(filters: OporSelectOptionHarnessFilters): Promise<void> {
    await (await this.listOrThrow()).select(filters);
  }

  /** Whether the free field is shown. */
  async isCustom(): Promise<boolean> {
    return !!(await this.freeEl());
  }

  /** The text of the free field ('' when it is not shown). */
  async getCustomValue(): Promise<string> {
    return (await (await this.freeEl())?.getProperty<string>('value')) ?? '';
  }

  /** Types `text` in the free field (pick "Custom…" first when there are presets). */
  async setCustomValue(text: string): Promise<void> {
    const free = await this.freeEl();
    if (!free) throw new Error('OporPresetSelectHarness: the free field is not shown (pick "Custom…" first)');
    await free.clear();
    await free.sendKeys(text);
  }

  /** The free field's accessible name source. */
  async getCustomName(): Promise<{ labelledBy: string | null; label: string | null }> {
    const free = await this.freeEl();
    return { labelledBy: (await free?.getAttribute('aria-labelledby')) ?? null, label: (await free?.getAttribute('aria-label')) ?? null };
  }

  async isCustomFocused(): Promise<boolean> {
    return (await (await this.freeEl())?.isFocused()) ?? false;
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-disabled')) !== null;
  }

  private async listOrThrow(): Promise<OporSelectHarness> {
    const list = await this.list();
    if (!list) throw new Error('OporPresetSelectHarness: it has no presets');
    return list;
  }
}
