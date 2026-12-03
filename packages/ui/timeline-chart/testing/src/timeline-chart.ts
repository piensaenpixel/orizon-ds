import { HarnessPredicate, type BaseHarnessFilters } from '@angular/cdk/testing';
import { OporPlotHarness } from '@opor/ui/chart/testing';

export interface OporTimelineChartHarnessFilters extends BaseHarnessFilters {
  /** The chart's label, exactly (`getLabel()`), as a string or a pattern. */
  label?: string | RegExp;
}

/** An event flag: its text, whether it is a button and its tone. */
export interface OporTimelineFlag {
  text: string;
  isAction: boolean;
  tone: string;
}

/** Test harness for `opor-timeline-chart`. */
export class OporTimelineChartHarness extends OporPlotHarness {
  static hostSelector = 'opor-timeline-chart';

  static with(options: OporTimelineChartHarnessFilters = {}): HarnessPredicate<OporTimelineChartHarness> {
    return new HarnessPredicate(OporTimelineChartHarness, options).addOption('label', options.label, (h, label) => HarnessPredicate.stringMatches(h.getLabel(), label));
  }

  /** Every flag, in the order of the events. */
  async getFlags(): Promise<OporTimelineFlag[]> {
    const flags = await this.locatorForAll('.flag')();
    return Promise.all(
      flags.map(async (f) => ({
        text: (await f.text()).trim(),
        isAction: (await f.getProperty<string>('tagName')) === 'BUTTON',
        tone: (await f.getAttribute('data-tone')) ?? 'violet',
      })),
    );
  }

  /** Clicks the flag with this text (it must be an action). */
  async clickFlag(text: string): Promise<void> {
    const flags = await this.locatorForAll('button.flag')();
    for (const f of flags) {
      if ((await f.text()).trim() === text) return f.click();
    }
    throw new Error(`No action flag with the text "${text}".`);
  }
}
