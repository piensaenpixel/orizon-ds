import { DestroyRef, Directive, ElementRef, afterNextRender, booleanAttribute, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { OporAnnouncer, oporDevWarn, oporInDocumentOrder } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_STEP_LIST_MESSAGES } from './messages';

/** Where a step is: not reached yet, running, done, done with something to look at, failed, skipped or not available. */
export type OporStepStatus = 'pending' | 'running' | 'done' | 'warning' | 'error' | 'skipped' | 'locked';

/** What matters most when several steps change at once: a failure first, a step back to pending last. */
const PRIORITY: Record<OporStepStatus, number> = { error: 6, warning: 5, done: 4, running: 3, locked: 2, skipped: 1, pending: 0 };

/**
 * Headless list of the steps of a run or a checklist (the checks of a source, a load): no template, no styles. Its
 * items are `oporStepListItemPrimitive`.
 *
 * - A list (`role="list"` unless it is an `<ol>` or `<ul>`), named by `label` (aria-label) or a static
 *   `aria-labelledby`. It warns in development without a name.
 * - `isLive`: announces each step that changes status ("Network: done") in the library's polite live region
 *   (`OporAnnouncer`), in the language of `OporI18n`. When several change at once they are said in one message, the
 *   most important first (failed, warning, done, running…); steps that go back to pending or skipped are left out
 *   when something more important changed. Leave it off when the page already announces the outcome.
 *
 * ```html
 * <ol oporStepListPrimitive label="Connection checks" isLive>
 *   <li oporStepListItemPrimitive status="done">Network</li>
 * </ol>
 * ```
 */
@Directive({
  selector: '[oporStepListPrimitive]',
  exportAs: 'oporStepListPrimitive',
  host: {
    '[attr.role]': 'isNativeList ? null : "list"',
    '[attr.aria-label]': 'label() || null',
  },
})
export class OporStepListPrimitive {
  /** Names the list ("Connection checks"). */
  readonly label = input<string | null | undefined>(undefined);
  /** Announces each step that changes status. */
  readonly isLive = input(false, { transform: booleanAttribute });

  private readonly i18n = inject(OporI18n);
  private readonly announcer = inject(OporAnnouncer);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** An `<ol>` or `<ul>` is a list already. */
  protected readonly isNativeList = this.host.tagName === 'OL' || this.host.tagName === 'UL';

  /** The step list's strings in the current language. */
  readonly messages = computed(() => this.i18n.messages()[OPOR_STEP_LIST_MESSAGES]);
  /** `lang` for its hidden text, only when it differs from the document's. */
  readonly langAttribute = this.i18n.langAttribute;

  private readonly items = signal<readonly OporStepListItemPrimitive[]>([]);
  /** The steps, in document order. */
  readonly steps = computed(() => oporInDocumentOrder(this.items()));

  constructor() {
    // The status each step had the last time: the steps that change are announced in one message, most important first
    // (nothing until the first render is done: the inputs of the steps arrive after they register)
    let before = new Map<OporStepListItemPrimitive, OporStepStatus>();
    const rendered = signal(false);
    afterNextRender(() => rendered.set(true));
    effect(() => {
      const now = new Map(this.steps().map((s) => [s, s.status()] as const));
      const live = this.isLive() && rendered();
      untracked(() => {
        const changed = live ? [...now].filter(([step, status]) => before.has(step) && before.get(step) !== status) : [];
        before = now;
        if (!changed.length) return;
        const ranked = changed.sort(([, a], [, b]) => PRIORITY[b] - PRIORITY[a]);
        const top = PRIORITY[ranked[0][1]];
        const said = ranked.filter(([, status]) => PRIORITY[status] > PRIORITY.skipped || top <= PRIORITY.skipped);
        this.announcer.announce(said.map(([step]) => `${step.name()}: ${step.statusText()}`).join('. '), this.langAttribute(), this.host);
      });
    });

    afterNextRender(() => {
      if (!this.label()?.trim() && !this.host.getAttribute('aria-labelledby')?.trim()) {
        oporDevWarn('A StepList needs a name: give it a label or aria-labelledby.', this.host);
      }
    });
  }

  /** @internal Called by each step. */
  register(item: OporStepListItemPrimitive): void {
    this.items.update((list) => [...list, item]);
  }

  /** @internal */
  unregister(item: OporStepListItemPrimitive): void {
    this.items.update((list) => list.filter((i) => i !== item));
  }
}

/**
 * One step of an `OporStepListPrimitive` (`role="listitem"` unless it is an `<li>`).
 *
 * - `status`: `pending` (default), `running`, `done`, `warning`, `error`, `skipped` or `locked`. A running step carries
 *   `aria-current="step"`.
 * - `statusText()` is what it says for its status, in words ("done", "failed"), to put after its title as hidden text:
 *   the status is never said only by colour or icon. `statusLabel` replaces those words ("3 of 5 tables").
 * - `index()` is its position (from 0); `name()` its title for announcements (set with `useTitle`, else "Step n").
 *
 * `data-status` carries the status for styles and test harnesses.
 */
@Directive({
  selector: '[oporStepListItemPrimitive]',
  exportAs: 'oporStepListItemPrimitive',
  host: {
    '[attr.role]': 'isNativeItem ? null : "listitem"',
    '[attr.aria-current]': 'status() === "running" ? "step" : null',
    '[attr.data-status]': 'status()',
  },
})
export class OporStepListItemPrimitive {
  readonly status = input<OporStepStatus>('pending');
  /** Replaces the words said for the status ("3 of 5 tables"). */
  readonly statusLabel = input<string | null | undefined>(undefined);

  /** The list it belongs to. */
  readonly list = inject(OporStepListPrimitive, { optional: true });
  /** @internal */
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly isNativeItem = this.element.tagName === 'LI';

  private readonly title = signal<() => string>(() => '');
  /** Its position in the list, from 0. */
  readonly index = computed(() => this.list?.steps().indexOf(this) ?? 0);
  /** The status in words: `statusLabel`, else the words for `status` in the language of OporI18n. */
  readonly statusText = computed(() => this.statusLabel()?.trim() || this.list?.messages()[this.status()] || this.status());

  /** Its title for announcements (read when it is announced), else "Step n". */
  name(): string {
    return this.title()().trim() || `${this.list?.messages().step ?? 'Step'} ${this.index() + 1}`;
  }

  constructor() {
    const list = this.list;
    if (list) {
      list.register(this);
      inject(DestroyRef).onDestroy(() => list.unregister(this));
    }
    afterNextRender(() => {
      if (!list) oporDevWarn('A step (oporStepListItemPrimitive) must be inside an oporStepListPrimitive.', this.element);
    });
  }

  /** @internal The UI gives its title's text, for announcements. */
  useTitle(text: () => string): void {
    this.title.set(text);
  }
}
