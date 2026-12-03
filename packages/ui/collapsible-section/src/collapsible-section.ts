import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { OporCollapsibleSectionPrimitive } from '@opor/primitives/collapsible-section';
import { OporIcon } from '@opor/ui/internal';

/**
 * CollapsibleSection: a header button that folds what is under it (a block of a side list). The button carries
 * `aria-expanded`, and a chevron that turns.
 *
 * - `title` names the section; `extra` is short text on the end side (a count). Richer end-side content goes in
 *   `[slot=extra]` (a Badge); it sits inside the button, so it must not be interactive.
 * - `[(isExpanded)]`: open by default.
 * - `isForcedOpen` keeps it open whatever the person does (a search that matches inside): the button says so with
 *   `aria-disabled` and stays focusable.
 * - The header is a heading: `level` (2 to 6), else the level of the surface around it, else 2.
 * - The default slot is the content. Folded, it stays in the page, hidden.
 *
 * ```html
 * <opor-collapsible-section title="Detections" extra="19" [(isExpanded)]="open">…</opor-collapsible-section>
 * ```
 */
@Component({
  selector: 'opor-collapsible-section',
  exportAs: 'oporCollapsibleSection',
  imports: [OporIcon],
  hostDirectives: [
    {
      directive: OporCollapsibleSectionPrimitive,
      inputs: ['isExpanded', 'isForcedOpen', 'level'],
      outputs: ['isExpandedChange'],
    },
  ],
  template: `
    <div class="heading" role="heading" [attr.aria-level]="section.headingLevel()">
      <button
        type="button"
        class="trigger"
        [id]="section.triggerId"
        [attr.aria-expanded]="section.isShown()"
        [attr.aria-controls]="section.contentId"
        [attr.aria-disabled]="section.isForcedOpen() ? 'true' : null"
        (click)="section.toggle()"
      >
        <span class="chevron" data-opor-own aria-hidden="true"><svg opor-icon name="chevron-right"></svg></span>
        <span class="title">{{ title() }}</span>
        <span class="extra">
          @if (hasExtra()) {
            {{ extra() }}
          }
          <ng-content select="[slot=extra]" />
        </span>
      </button>
    </div>
    <div class="content" [id]="section.contentId" [hidden]="!section.isShown()"><ng-content /></div>
  `,
  styleUrl: './collapsible-section.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-collapsible-section',
    // `title` names the section, not a native tooltip
    '[attr.title]': 'null',
  },
})
export class OporCollapsibleSection {
  /** The name of the section. */
  readonly title = input.required<string>();
  /** Short text on the end side of the header (a count). */
  readonly extra = input<string | number | null | undefined>(undefined);

  protected readonly section = inject(OporCollapsibleSectionPrimitive);
  protected readonly hasExtra = computed(() => {
    const extra = this.extra();
    return extra !== null && extra !== undefined && extra !== '';
  });
}
