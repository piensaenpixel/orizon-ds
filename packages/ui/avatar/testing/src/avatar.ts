import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import type { OporAvatarShape, OporAvatarSize } from '@opor/ui/avatar';

export interface OporAvatarHarnessFilters extends BaseHarnessFilters {
  /** The initials, as a string or a pattern. */
  text?: string | RegExp;
  /** The `label` of an avatar that stands alone, as a string or a pattern. */
  label?: string | RegExp;
}

export interface OporUserItemHarnessFilters extends BaseHarnessFilters {
  /** The person's name, as a string or a pattern. */
  name?: string | RegExp;
}

/** Test harness for `opor-avatar`. */
export class OporAvatarHarness extends ComponentHarness {
  static hostSelector = 'opor-avatar';

  static with(options: OporAvatarHarnessFilters = {}): HarnessPredicate<OporAvatarHarness> {
    return new HarnessPredicate(OporAvatarHarness, options)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text))
      .addOption('label', options.label, (harness, label) => HarnessPredicate.stringMatches(harness.getLabel(), label));
  }

  /** The initials. */
  async getText(): Promise<string> {
    return (await (await this.host()).text()).trim();
  }

  /** The name it carries as an image, or null when it is decorative. */
  async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  async isDecorative(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-hidden')) === 'true';
  }

  async getSize(): Promise<OporAvatarSize> {
    return (await (await this.host()).getAttribute('data-size')) as OporAvatarSize;
  }

  async getShape(): Promise<OporAvatarShape> {
    return (await (await this.host()).getAttribute('data-shape')) as OporAvatarShape;
  }
}

/** Test harness for `opor-user-item`. */
export class OporUserItemHarness extends ComponentHarness {
  static hostSelector = 'opor-user-item';

  private readonly nameEl = this.locatorFor('.name');
  private readonly emailEl = this.locatorForOptional('.email');
  private readonly line = this.locatorFor('.line');

  static with(options: OporUserItemHarnessFilters = {}): HarnessPredicate<OporUserItemHarness> {
    return new HarnessPredicate(OporUserItemHarness, options).addOption('name', options.name, (harness, name) =>
      HarnessPredicate.stringMatches(harness.getName(), name),
    );
  }

  async getName(): Promise<string> {
    return (await (await this.nameEl()).text()).trim();
  }

  /** The email, or null. */
  async getEmail(): Promise<string | null> {
    const el = await this.emailEl();
    return el ? (await el.text()).trim() : null;
  }

  /** What goes after the name (a badge): the default slot. */
  async getText(): Promise<string> {
    return (await (await this.line()).text({ exclude: '.name, [data-opor-own], .opor-visually-hidden' })).trim();
  }

  async getAvatar(): Promise<OporAvatarHarness> {
    return this.locatorFor(OporAvatarHarness)();
  }

  async isBare(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-bare')) !== null;
  }
}
