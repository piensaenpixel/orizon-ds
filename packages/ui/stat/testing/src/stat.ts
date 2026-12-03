import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import type { OporStatVariant, OporValueTone } from '@opor/ui/stat';

export interface OporStatHarnessFilters extends BaseHarnessFilters {
  /** What the value counts, as a string or a pattern. */
  label?: string | RegExp;
  tone?: OporValueTone;
}

/** Test harness for `opor-stat`. */
export class OporStatHarness extends ComponentHarness {
  static hostSelector = 'opor-stat';

  private readonly valueEl = this.locatorFor('.value');
  private readonly labelEl = this.locatorFor('.label');
  private readonly totalEl = this.locatorForOptional('.total');
  private readonly toneLabelEl = this.locatorForOptional('.value .opor-visually-hidden');
  private readonly subEls = this.locatorForAll('.sub');

  static with(options: OporStatHarnessFilters = {}): HarnessPredicate<OporStatHarness> {
    return new HarnessPredicate(OporStatHarness, options)
      .addOption('label', options.label, (harness, label) => HarnessPredicate.stringMatches(harness.getLabel(), label))
      .addOption('tone', options.tone, async (harness, tone) => (await harness.getTone()) === tone);
  }

  /** The value as shown (formatted), without the total or the tone label. */
  async getValue(): Promise<string> {
    return (await (await this.valueEl()).text({ exclude: '[data-opor-own], .opor-visually-hidden' })).trim();
  }

  /** The total after the value ("40"), or null. */
  async getTotal(): Promise<string | null> {
    const el = await this.totalEl();
    return el ? (await el.text()).replace('/', '').trim() : null;
  }

  async getLabel(): Promise<string | null> {
    return (await (await this.labelEl()).text()).trim() || null;
  }

  /** The sub line (`sub` or `[slot=sub]`), or an empty string. */
  async getSub(): Promise<string> {
    const texts = await Promise.all((await this.subEls()).map((el) => el.text()));
    return texts.join(' ').trim();
  }

  async getTone(): Promise<OporValueTone> {
    return ((await (await this.valueEl()).getAttribute('data-tone')) ?? 'neutral') as OporValueTone;
  }

  /** The meaning of the tone read after the value, or null. */
  async getToneLabel(): Promise<string | null> {
    const el = await this.toneLabelEl();
    return el ? (await el.text()).replace(/^,\s*/, '').trim() : null;
  }

  async getVariant(): Promise<OporStatVariant> {
    return (await (await this.host()).getAttribute('data-variant')) as OporStatVariant;
  }

  async isText(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-text')) !== null;
  }
}

/** Test harness for `opor-stat-group`. */
export class OporStatGroupHarness extends ComponentHarness {
  static hostSelector = 'opor-stat-group';

  /** The Stats inside it, filtered. */
  async getStats(filters: OporStatHarnessFilters = {}): Promise<OporStatHarness[]> {
    return this.locatorForAll(OporStatHarness.with(filters))();
  }

  /** The columns per row on screen now. */
  async getColumns(): Promise<number> {
    const style = (await (await this.host()).getAttribute('style')) ?? '';
    return Number(/--_cols:\s*(\d+)/.exec(style)?.[1] ?? 4);
  }
}
