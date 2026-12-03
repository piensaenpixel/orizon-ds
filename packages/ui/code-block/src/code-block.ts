import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject, input, numberAttribute } from '@angular/core';
import { oporClampLevel } from '@opor/primitives/core';
import { OporCodeBlockPrimitive } from '@opor/primitives/code-block';
import { OporButton } from '@opor/ui/button';
import { type OporCodeLanguage, oporCssLength, oporHighlight, OporIcon } from '@opor/ui/internal';

/** The heading level of the block's title, to fit the page outline. */
export type OporCodeBlockLevel = 2 | 3 | 4 | 5 | 6;

/**
 * CodeBlock: a titled block of code on the dark code surface (both themes), with Copy, and Download when `filename`
 * names the file. For the SQL and shell scripts of an onboarding.
 *
 * - `title` names the block ("install.sh"); it also describes Copy and Download (aria-describedby), so two blocks on a
 *   page are told apart ("Copy, install.sh"). Give it a `level` (2 to 6) to make it a heading of the page outline;
 *   without one it is plain text (a block inside a step that already has its own heading).
 * - `language` colours it: `shell` (the default: scripts and commands), `sql` or `plain`, with the `color.code.*` tokens.
 * - Copy says "Copied" (its icon swaps to a check, and the library's live region tells screen readers) only once the
 *   copy worked; its name is the text it shows. A copy that fails shows a red toast that says to copy by hand. `(copied)` fires with the text, for a step that is done once its script is copied.
 * - `maxHeight` (a number is px) keeps long lines whole and scrolls instead of wrapping; the code then takes a Tab
 *   stop, named by the title, so the keyboard can scroll it.
 *
 * ```html
 * <opor-code-block title="install.sh" [code]="script" filename="install.sh" />
 * <opor-code-block title="Grants" language="sql" [code]="grants" />
 * ```
 */
@Component({
  selector: 'opor-code-block',
  exportAs: 'oporCodeBlock',
  imports: [OporButton, OporIcon],
  hostDirectives: [{ directive: OporCodeBlockPrimitive, inputs: ['title', 'code', 'filename'], outputs: ['copied'] }],
  template: `
    <div class="head" data-opor-own>
      @switch (level()) {
        @case (2) { <h2 class="title" [id]="block.titleId">{{ block.title() }}</h2> }
        @case (3) { <h3 class="title" [id]="block.titleId">{{ block.title() }}</h3> }
        @case (4) { <h4 class="title" [id]="block.titleId">{{ block.title() }}</h4> }
        @case (5) { <h5 class="title" [id]="block.titleId">{{ block.title() }}</h5> }
        @case (6) { <h6 class="title" [id]="block.titleId">{{ block.title() }}</h6> }
        @default { <span class="title" [id]="block.titleId">{{ block.title() }}</span> }
      }
      <span class="actions">
        <button opor-button variant="ghost" size="sm" surface="inverse" class="copy" [class.is-copied]="block.isCopied()" [attr.lang]="block.langAttribute()" [attr.aria-describedby]="block.titleId" (click)="block.copy()">
          <span slot="icon-start" class="swap" [class.is-on]="block.isCopied()">
            <svg class="from" opor-icon name="copy"></svg>
            <svg class="to" opor-icon name="check"></svg>
          </span>
          {{ block.isCopied() ? block.messages().copied : block.messages().copy }}
        </button>
        @if (block.hasDownload()) {
          <button opor-button variant="ghost" size="sm" surface="inverse" class="download" [attr.lang]="block.langAttribute()" [attr.aria-describedby]="block.titleId" (click)="block.download()">
            <svg slot="icon-start" opor-icon name="download"></svg>
            {{ block.messages().download }}
          </button>
        }
      </span>
    </div>
    <pre
      class="code"
      [attr.data-scroll]="isScrollable() ? '' : null"
      [style.max-height]="maxHeightCss()"
      [attr.tabindex]="isScrollable() ? 0 : null"
      [attr.role]="isScrollable() ? 'region' : null"
      [attr.aria-labelledby]="isScrollable() ? block.titleId : null"
      [innerHTML]="html()"
    ></pre>
  `,
  styleUrl: './code-block.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-code-block', '[attr.data-language]': 'language()' },
})
export class OporCodeBlock {
  readonly language = input<OporCodeLanguage>('shell');
  /** Scrolls past this height (a number is px) and keeps long lines whole. */
  readonly maxHeight = input<string | number | null | undefined>(undefined);
  /** Makes the title a heading of this level, 2 to 6. Unset: plain text. */
  readonly level = input<OporCodeBlockLevel | null, unknown>(null, {
    transform: (value: unknown) =>
      value === null || value === undefined || value === ''
        ? null
        : (oporClampLevel(numberAttribute(value, 3)) as OporCodeBlockLevel),
  });

  protected readonly block = inject(OporCodeBlockPrimitive);
  protected readonly html = computed(() => oporHighlight(this.block.code() ?? '', this.language()));
  protected readonly maxHeightCss = computed(() => oporCssLength(this.maxHeight()));
  protected readonly isScrollable = computed(() => this.maxHeightCss() !== null);
}
