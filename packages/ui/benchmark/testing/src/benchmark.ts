import { ComponentHarness } from '@angular/cdk/testing';
import { oporHarnessLabel } from '@opor/ui/internal';

/** Test harness for `opor-peer-compare`. */
export class OporPeerCompareHarness extends ComponentHarness {
  static hostSelector = 'opor-peer-compare';

  private readonly line = this.locatorFor('.line');

  /** The visible comparison ("26% better than peers"), without the hidden sentence. */
  async getText(): Promise<string> {
    return (await this.line()).text({ exclude: '.opor-visually-hidden' }).then((t) => t.trim());
  }

  /** Everything a screen reader reads: the comparison and the hidden sentence with both numbers. */
  async getSpokenText(): Promise<string> {
    return (await (await this.line()).text()).replace(/\s+/g, ' ').trim();
  }

  /** green (better), amber (worse) or neutral. */
  async getTone(): Promise<string | null> {
    return (await this.line()).getAttribute('data-tone');
  }

  /** Whether the line takes focus for its "Peers: <group>" tooltip. */
  async isFocusable(): Promise<boolean> {
    return (await (await this.line()).getAttribute('tabindex')) === '0';
  }

  /** Whether the small track is drawn. */
  async hasBar(): Promise<boolean> {
    return !!(await this.locatorForOptional('.track')());
  }
}

/** Test harness for `opor-benchmark-rule`. */
export class OporBenchmarkRuleHarness extends ComponentHarness {
  static hostSelector = 'opor-benchmark-rule';

  /** The Info button's name ("Peers avg 42 ms"), or null for a bare line. */
  async getLabel(): Promise<string | null> {
    const button = await this.locatorForOptional('button')();
    return button ? oporHarnessLabel(this.documentRootLocatorFactory(), button) : null;
  }
}

/** Test harness for `opor-benchmark-key` and `opor-peer-note`. */
export class OporBenchmarkKeyHarness extends ComponentHarness {
  static hostSelector = 'opor-benchmark-key, opor-peer-note';

  async getText(): Promise<string> {
    return (await (await this.host()).text()).trim();
  }

  /** Hidden from screen readers (`isDecorative`). */
  async isDecorative(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-hidden')) === 'true';
  }
}
