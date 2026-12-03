import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, ViewEncapsulation, afterNextRender, afterRenderEffect, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { oporDevWarn } from '@opor/primitives/core';
import { OporCopyInlinePrimitive } from '@opor/primitives/copy-inline';
import { OporIconButton } from '@opor/ui/icon-button';
import { OPOR_FIELD_BUTTON_SIZE, OporIcon } from '@opor/ui/internal';

/** Height 24, 28, 32 (default) or 36px: the field sizes (--opor-size-field-*), beside an Input of the same size. */
export type OporCopyInlineSize = 'xs' | 'sm' | 'md' | 'lg';

/**
 * CopyInline: a value on one line (a connection string, a SQL_ID, an API key) with a button to copy it. Read only: for
 * a value someone types, use an Input.
 *
 * - `text` is the value, shown in mono and copied as is. A long one is cut with an ellipsis (the whole value shows as a
 *   native tooltip, `title`); the copy has all of it.
 * - `label` names the button ("Copy connection string"; default "Copy", and it warns in development without one); `describedBy` takes the ids of text that says
 *   more ("Copy the key now: you won't see it again").
 * - Only a copy that worked turns the icon into a check and announces "Copied"; one that failed shows a red toast that
 *   says to copy by hand. `(copied)` gives the text after a copy that worked.
 * - Inside a Field it is a group named by the Field's label.
 * - `size`: `md` by default (32px, like an Input); `xs`, `sm`, `lg`.
 *
 * ```html
 * <opor-copy-inline label="Copy connection string" text="db01.example.com:1521/ORCL" />
 * ```
 */
@Component({
  selector: 'opor-copy-inline',
  exportAs: 'oporCopyInline',
  imports: [OporIconButton, OporCopyInlinePrimitive, OporIcon],
  // [label] reaches both the IconButton (its name and tooltip) and the primitive
  template: `
    <span #value class="value" [attr.title]="isCut() ? text() : null">{{ text() }}</span>
    <button
      opor-icon-button
      data-opor-own
      oporCopyInlinePrimitive
      #copy="oporCopyInlinePrimitive"
      [size]="buttonSize()"
      [text]="text()"
      [label]="label() || copy.messages().copy"
      [describedBy]="describedBy()"
      (copied)="copied.emit($event)"
    >
      <span slot="icon" class="swap" [class.is-on]="copy.isCopied()">
        <svg class="from" opor-icon name="copy"></svg>
        <svg class="to" opor-icon name="check"></svg>
      </span>
    </button>
  `,
  styleUrl: './copy-inline.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-copy-inline',
    '[attr.data-size]': 'size()',
  },
})
export class OporCopyInline {
  /** The value to show and copy. */
  readonly text = input.required<string>();
  /** The name of the copy button ("Copy connection string"). Default: "Copy". */
  readonly label = input<string | null | undefined>(undefined);
  /** Ids of text that describes the copy (aria-describedby on the button). */
  readonly describedBy = input<string | null | undefined>(undefined);
  readonly size = input<OporCopyInlineSize>('md');
  /** The text, after a copy that worked. */
  readonly copied = output<string>();

  protected readonly buttonSize = computed(() => OPOR_FIELD_BUTTON_SIZE[this.size()]);
  private readonly valueEl = viewChild.required<ElementRef<HTMLElement>>('value');
  /** The value does not fit and shows an ellipsis. */
  protected readonly isCut = signal(false);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const measure = () => {
      const el = this.valueEl().nativeElement;
      this.isCut.set(el.scrollWidth > el.clientWidth);
    };
    // A new value, or a container that changes width, may cut it or let it fit
    afterRenderEffect(() => {
      this.text();
      measure();
    });
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => measure());
    afterNextRender(() => {
      observer?.observe(this.valueEl().nativeElement);
      if (!this.label()?.trim()) oporDevWarn('A CopyInline needs a label that says what it copies ("Copy connection string").', host);
    });
    inject(DestroyRef).onDestroy(() => observer?.disconnect());
  }
}
