import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { OporAnnouncer, oporClampLevel, oporOptionalNumber } from '@opor/primitives/core';

/** `md`: centred, with the icon. `sm`: a small list inside a panel or a card, aligned to the start, no icon. */
export type OporEmptyStateSize = 'md' | 'sm';

/**
 * EmptyState: what a list or a page shows when it has nothing to show. Static: no strings of its own.
 *
 * - `title` says what is missing; the default slot explains why or what to do; `[slot=actions]` holds the action (a
 *   Button); `[slot=icon]` an icon above the title (decoration, not drawn at `size="sm"`).
 * - Bare inside a Card or a Table; `isFramed` puts it in a dashed frame when it fills a page or a section on its own.
 * - `size="sm"`: a small list inside a panel or a card, aligned to the start, with little padding.
 * - `level` (2 to 6) makes the title a heading, to fit the outline of the page; without it the title is strong text.
 * - `isShown` (true by default) hides it without removing it. With `isLive`, showing it is announced (a search that
 *   finds nothing): it says one stable text, `liveText` or else the title, never the query, so typing does not read it
 *   again.
 *
 * ```html
 * <opor-empty-state title="No findings yet">They appear after the first run of a workflow.
 *   <button opor-button variant="primary" slot="actions">New workflow</button>
 * </opor-empty-state>
 * ```
 */
@Component({
  selector: 'opor-empty-state',
  exportAs: 'oporEmptyState',
  template: `
    <span class="icon" data-opor-own aria-hidden="true"><ng-content select="[slot=icon]" /></span>
    @switch (headingLevel()) {
      @case (2) { <h2 class="title">{{ title() }}</h2> }
      @case (3) { <h3 class="title">{{ title() }}</h3> }
      @case (4) { <h4 class="title">{{ title() }}</h4> }
      @case (5) { <h5 class="title">{{ title() }}</h5> }
      @case (6) { <h6 class="title">{{ title() }}</h6> }
      @default { <strong class="title">{{ title() }}</strong> }
    }
    <p class="text"><ng-content /></p>
    <span class="actions"><ng-content select="[slot=actions]" /></span>
  `,
  styleUrl: './empty-state.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-empty-state',
    // `title` is the heading, not a native tooltip
    '[attr.title]': 'null',
    '[attr.hidden]': 'isShown() ? null : ""',
    '[attr.data-size]': 'size()',
    '[attr.data-framed]': 'isFramed() ? "" : null',
  },
})
export class OporEmptyState {
  /** What is missing ("No findings yet"). */
  readonly title = input.required<string>();
  /** Makes the title a heading of this level (2 to 6). Without it the title is strong text. */
  readonly level = input<number | undefined, unknown>(undefined, { transform: oporOptionalNumber });
  readonly size = input<OporEmptyStateSize>('md');
  /** A dashed frame, when it fills a page or a section on its own. */
  readonly isFramed = input(false, { transform: booleanAttribute });
  /** Shown (true by default). Hidden, it stays in the page, so `isLive` can announce it when it shows. */
  readonly isShown = input(true, { transform: booleanAttribute });
  /** Announce it when it shows. */
  readonly isLive = input(false, { transform: booleanAttribute });
  /** What `isLive` says. Default: the title. */
  readonly liveText = input<string | null | undefined>(undefined);

  protected readonly headingLevel = computed(() => {
    const level = this.level();
    return level === undefined || Number.isNaN(level) ? null : oporClampLevel(level);
  });

  constructor() {
    const announcer = inject(OporAnnouncer);
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // Announced when it turns shown (not on the first render: a list that starts empty is read with the page)
    let wasShown: boolean | null = null;
    effect(() => {
      const shown = this.isShown();
      const live = this.isLive();
      untracked(() => {
        if (live && shown && wasShown === false) announcer.announce(this.liveText()?.trim() || this.title(), null, host);
        wasShown = shown;
      });
    });
  }
}
