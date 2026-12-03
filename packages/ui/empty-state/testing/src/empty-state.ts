import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import type { OporEmptyStateSize } from '@opor/ui/empty-state';

export interface OporEmptyStateHarnessFilters extends BaseHarnessFilters {
  /** The title, as a string or a pattern. */
  title?: string | RegExp;
}

/** Test harness for `opor-empty-state`. */
export class OporEmptyStateHarness extends ComponentHarness {
  static hostSelector = 'opor-empty-state';

  private readonly titleEl = this.locatorFor('.title');
  private readonly textEl = this.locatorFor('.text');

  static with(options: OporEmptyStateHarnessFilters = {}): HarnessPredicate<OporEmptyStateHarness> {
    return new HarnessPredicate(OporEmptyStateHarness, options).addOption('title', options.title, (harness, title) =>
      HarnessPredicate.stringMatches(harness.getTitle(), title),
    );
  }

  async getTitle(): Promise<string | null> {
    return (await (await this.titleEl()).text()).trim() || null;
  }

  /** The explanation: the default slot. */
  async getText(): Promise<string> {
    return (await (await this.textEl()).text({ exclude: '[data-opor-own], .opor-visually-hidden' })).trim();
  }

  /** The title's heading level, or null when it is not a heading. */
  async getLevel(): Promise<number | null> {
    const tag = await (await this.titleEl()).getProperty<string>('localName');
    return /^h[2-6]$/.test(tag) ? Number(tag.slice(1)) : null;
  }

  async getSize(): Promise<OporEmptyStateSize> {
    return (await (await this.host()).getAttribute('data-size')) as OporEmptyStateSize;
  }

  async isFramed(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-framed')) !== null;
  }

  async isShown(): Promise<boolean> {
    return !(await (await this.host()).getProperty<boolean>('hidden'));
  }
}
