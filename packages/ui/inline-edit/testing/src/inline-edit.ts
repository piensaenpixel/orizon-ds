import { ComponentHarness, HarnessPredicate, TestKey, type BaseHarnessFilters } from '@angular/cdk/testing';

export interface OporInlineEditHarnessFilters extends BaseHarnessFilters {
  /** The name shown, as a string or a pattern. */
  value?: string | RegExp;
  /** The field's label (`label`), as a string or a pattern. */
  label?: string | RegExp;
}

/** Test harness for `opor-inline-edit`. */
export class OporInlineEditHarness extends ComponentHarness {
  static hostSelector = 'opor-inline-edit';

  private readonly nameEl = this.locatorFor('.name');
  private readonly textEl = this.locatorForOptional('.text');
  private readonly field = this.locatorForOptional('input.field');
  private readonly renameButton = this.locatorForOptional('.rename');
  private readonly errorEl = this.locatorForOptional('.error');

  static with(options: OporInlineEditHarnessFilters = {}): HarnessPredicate<OporInlineEditHarness> {
    return new HarnessPredicate(OporInlineEditHarness, options)
      .addOption('value', options.value, (harness, value) => HarnessPredicate.stringMatches(harness.getValue(), value))
      .addOption('label', options.label, (harness, label) => HarnessPredicate.stringMatches(harness.getLabel(), label));
  }

  /** The field's label (`label`), read or editing. */
  async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('data-opor-label');
  }

  /** The name shown while reading (empty while editing). */
  async getValue(): Promise<string> {
    const el = await this.textEl();
    return el ? (await el.text()).trim() : '';
  }

  /** The heading level of the name (1 to 6), or null when it is plain text. */
  async getLevel(): Promise<number | null> {
    const tag = await (await this.nameEl()).getProperty<string>('tagName');
    return /^H[1-6]$/.test(tag) ? Number(tag.slice(1)) : null;
  }

  async isEditing(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-editing')) !== null;
  }

  /** The Rename button's name, or null when it is read-only (or editing). */
  async getRenameLabel(): Promise<string | null> {
    const button = await this.renameButton();
    return button ? button.getAttribute('aria-label') : null;
  }

  /** Opens the field with the Rename button. */
  async startEditing(): Promise<void> {
    const button = await this.renameButton();
    if (!button) throw new Error('This InlineEdit has no Rename button (it is read-only or already editing).');
    await button.click();
  }

  /** The text in the field. Throws when it is not editing. */
  async getDraft(): Promise<string> {
    return (await this.requireField()).getProperty<string>('value');
  }

  /** Replaces the text in the field. */
  async setDraft(text: string): Promise<void> {
    const field = await this.requireField();
    await field.clear();
    if (text) await field.sendKeys(text);
  }

  /** Presses Enter in the field: saves, or shows why the name is refused. */
  async save(): Promise<void> {
    await (await this.requireField()).sendKeys(TestKey.ENTER);
  }

  /** Presses Escape in the field. */
  async cancel(): Promise<void> {
    await (await this.requireField()).sendKeys(TestKey.ESCAPE);
  }

  /** Renames: opens the field, types the name and presses Enter. */
  async rename(text: string): Promise<void> {
    await this.startEditing();
    await this.setDraft(text);
    await this.save();
  }

  /** Why the name was refused, or null. */
  async getError(): Promise<string | null> {
    const el = await this.errorEl();
    return el ? (await el.text()).trim() : null;
  }

  /** The Rename button has focus. */
  async isRenameFocused(): Promise<boolean> {
    const button = await this.renameButton();
    return button ? button.isFocused() : false;
  }

  private async requireField() {
    const field = await this.field();
    if (!field) throw new Error('This InlineEdit is not editing: call startEditing() first.');
    return field;
  }
}
