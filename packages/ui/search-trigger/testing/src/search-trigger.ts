import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import type { OporSearchTriggerSize } from '@opor/ui/search-trigger';

export interface OporSearchTriggerHarnessFilters extends BaseHarnessFilters {
  /** The text it shows. */
  text?: string | RegExp;
}

/** Test harness for `button[opor-search-trigger]`. */
export class OporSearchTriggerHarness extends ComponentHarness {
  static hostSelector = 'button.opor-search-trigger';

  private readonly textEl = this.locatorFor('.text');
  private readonly keyEls = this.locatorForAll('.keys opor-kbd');

  static with(options: OporSearchTriggerHarnessFilters = {}): HarnessPredicate<OporSearchTriggerHarness> {
    return new HarnessPredicate(OporSearchTriggerHarness, options).addOption('text', options.text, (harness, text) =>
      HarnessPredicate.stringMatches(harness.getText(), text),
    );
  }

  /** The text it shows (its placeholder). */
  async getText(): Promise<string> {
    return (await this.textEl()).text();
  }

  /** Its aria-label (`label`), or null when the text names it. */
  async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  /** The shortcut keys it draws (["⌘", "K"]). */
  async getShortcutKeys(): Promise<string[]> {
    return Promise.all((await this.keyEls()).map((k) => k.text()));
  }

  async getKeyShortcuts(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-keyshortcuts');
  }

  /** null when it does not say what it controls; else whether that is open. */
  async isExpanded(): Promise<boolean | null> {
    const value = await (await this.host()).getAttribute('aria-expanded');
    return value === null ? null : value === 'true';
  }

  async getControls(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-controls');
  }

  async getSize(): Promise<OporSearchTriggerSize> {
    return (await (await this.host()).getAttribute('data-size')) as OporSearchTriggerSize;
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }
}
