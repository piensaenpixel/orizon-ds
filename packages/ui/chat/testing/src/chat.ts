import { ComponentHarness, HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import type { OporChatFrom } from '@opor/ui/chat';

export interface OporChatMessageHarnessFilters extends BaseHarnessFilters {
  /** Who said it. */
  from?: OporChatFrom;
  /** The visible text, as a string or a pattern. */
  text?: string | RegExp;
}

export interface OporChatLogHarnessFilters extends BaseHarnessFilters {
  /** The log's accessible name, as a string or a pattern. */
  label?: string | RegExp;
}

/** Test harness for `opor-chat-message`. */
export class OporChatMessageHarness extends ComponentHarness {
  static hostSelector = 'opor-chat-message';

  private readonly textEl = this.locatorForOptional('.text');
  private readonly whoEl = this.locatorFor('.opor-visually-hidden');
  private readonly tagEl = this.locatorForOptional('.tag');

  static with(options: OporChatMessageHarnessFilters = {}): HarnessPredicate<OporChatMessageHarness> {
    return new HarnessPredicate(OporChatMessageHarness, options)
      .addOption('from', options.from, async (harness, from) => (await harness.getFrom()) === from)
      .addOption('text', options.text, (harness, text) => HarnessPredicate.stringMatches(harness.getText(), text));
  }

  async getFrom(): Promise<OporChatFrom> {
    return (await (await this.host()).getAttribute('data-from')) as OporChatFrom;
  }

  /** Who a screen reader hears first: "Assistant", "You" or the author. */
  async getAuthor(): Promise<string> {
    return (await (await this.whoEl()).text()).replace(/:\s*$/, '').trim();
  }

  /** The visible text (the default slot), without the tag and the code. */
  async getText(): Promise<string> {
    const text = await this.textEl();
    return text ? (await text.text({ exclude: '[data-opor-own], .opor-visually-hidden' })).trim() : '';
  }

  /** The text of `[slot=tag]`. */
  async getTag(): Promise<string> {
    const tag = await this.tagEl();
    return tag ? (await tag.text()).trim() : '';
  }

  /** The assistant's dots are shown. */
  async isThinking(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-thinking')) !== null;
  }

  /** The code under the text: `inline` (a CopyInline), `block` (a CodeBlock) or null. */
  async getCodeKind(): Promise<'inline' | 'block' | null> {
    if (await this.locatorForOptional('opor-code-block')()) return 'block';
    if (await this.locatorForOptional('opor-copy-inline')()) return 'inline';
    return null;
  }
}

/** Test harness for `opor-chat-log`. */
export class OporChatLogHarness extends ComponentHarness {
  static hostSelector = 'opor-chat-log';

  private readonly log = this.locatorFor('[role="log"]');

  static with(options: OporChatLogHarnessFilters = {}): HarnessPredicate<OporChatLogHarness> {
    return new HarnessPredicate(OporChatLogHarness, options).addOption('label', options.label, (harness, label) =>
      HarnessPredicate.stringMatches(harness.getLabel(), label),
    );
  }

  /**
   * The conversation's accessible name (`label`): on the log, or on the scroller while it is a Tab stop. Null when it is
   * named by `labelledBy` or not at all.
   */
  async getLabel(): Promise<string | null> {
    return (await (await this.log()).getAttribute('aria-label')) || (await (await this.host()).getAttribute('aria-label')) || null;
  }

  /** The messages in the log, in order (the dots included while thinking). */
  async getMessages(filters: OporChatMessageHarnessFilters = {}): Promise<OporChatMessageHarness[]> {
    return this.locatorForAll(OporChatMessageHarness.with({ ...filters, selector: '[role="log"] > opor-chat-message' }))();
  }

  /** The assistant's dots are at the end of the log. */
  async isThinking(): Promise<boolean> {
    return !!(await this.locatorForOptional('[role="log"] > opor-chat-message[data-thinking]')());
  }

  /** It takes a Tab stop (it scrolls with nothing focusable). */
  async isScrollStop(): Promise<boolean> {
    return (await (await this.host()).getAttribute('tabindex')) === '0';
  }
}
