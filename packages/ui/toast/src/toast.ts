import { ChangeDetectionStrategy, Component, ElementRef, ViewEncapsulation, afterNextRender, inject, viewChild } from '@angular/core';
import { OporToasterPrimitive } from '@opor/primitives/toast';
import { OporButton } from '@opor/ui/button';
import { OporIconButton } from '@opor/ui/icon-button';
import { OporIcon } from '@opor/ui/internal';

/**
 * Toaster: where toasts show. Mount it once at the root of the app; show them with
 * `inject(OporToastService).show('Link copied')` (`@opor/ui/toast`).
 *
 * - Tones: `green` (done, a check: the default), `amber` (needs attention), `red` (broken: it stays until dismissed)
 *   and `neutral` (information, not a success), on the dark capsule of the `color.toast.*` tokens.
 * - One action (`action: { label: 'Undo', run }`): a real button, reached with Tab or with Alt+Shift+T from anywhere
 *   (the toast says so to screen readers), except while a modal dialog is open. A toast with an action, or a red one, never times out (WCAG 2.2.1) and has
 *   a Dismiss button; Escape closes it from inside. Plain toasts time out and wait while hovered or focused.
 * - Plain toasts stay 5 s (`OPOR_TOAST_MS`). The message is read from live regions that are always there, outside
 *   the toast's buttons: polite (role="status"), or an alert (role="alert") for a red toast. The toast rises in and
 *   fades out faster (reduced motion turns that off). While an `aria-modal` dialog is open the dialog owns the region
 *   (`aria-owns`), so it is read; the region lives at the end of `<body>` with `aria-live`, so the dialog does not
 *   make it inert. Alt+Shift+T does nothing while a modal dialog is open (focus stays in the dialog) and the hint is
 *   not read then.
 * - It sits at the bottom of the window, `--opor-toast-offset` from the edge: a page with a bar pinned at the bottom
 *   raises that token.
 * - Only the first Toaster mounted renders; when it goes, the next takes over.
 *
 * ```html
 * <opor-toaster />
 * ```
 */
@Component({
  selector: 'opor-toaster',
  exportAs: 'oporToaster',
  imports: [OporButton, OporIconButton, OporIcon],
  hostDirectives: [OporToasterPrimitive],
  template: `
    <div #region class="region" data-opor-own [id]="toaster.regionId" [attr.data-in-modal]="toaster.isInModal() ? '' : null">
      <!-- What is read: the message (and the action hint), never the buttons' names -->
      <span class="opor-visually-hidden" role="status">
        @if (toaster.said(); as s) {
          @if (!s.isAlert) {
            {{ s.message }}
            @if (s.hasHint) {
              <span [attr.lang]="toaster.langAttribute()">{{ toaster.actionHint() }}</span>
            }
          }
        }
      </span>
      <span class="opor-visually-hidden" role="alert">
        @if (toaster.said(); as s) {
          @if (s.isAlert) {
            {{ s.message }}
            @if (s.hasHint) {
              <span [attr.lang]="toaster.langAttribute()">{{ toaster.actionHint() }}</span>
            }
          }
        }
      </span>
      @if (toaster.isActive()) {
        @for (t of toaster.shown(); track t.id) {
          <!-- A container: its handlers catch what bubbles from the action and Dismiss buttons -->
          <!-- eslint-disable-next-line @angular-eslint/template/interactive-supports-focus -->
          <div
            class="notice"
            [attr.data-opor-toast]="t.id"
            [attr.data-tone]="t.tone"
            [attr.data-persistent]="t.isPersistent ? '' : null"
            [attr.data-opor-leaving]="toaster.isLeaving(t) ? '' : null"
            [attr.inert]="toaster.isLeaving(t) ? '' : null"
            (mouseenter)="toaster.pointerEnter()"
            (mouseleave)="toaster.pointerLeave()"
            (focusin)="toaster.focusIn($event)"
            (focusout)="toaster.focusOut($event)"
            (keydown)="toaster.keydown($event, t)"
          >
            <svg class="icon" opor-icon [name]="t.tone === 'amber' ? 'warning' : t.tone === 'red' ? 'circle-x' : t.tone === 'neutral' ? 'info' : 'check'"></svg>
            <span class="message" [id]="toaster.regionId + '-' + t.id">{{ t.message }}</span>
            @if (t.action; as a) {
              <button opor-button variant="ghost" size="xs" surface="inverse" class="action" [attr.aria-describedby]="toaster.regionId + '-' + t.id" (click)="toaster.act()">{{ a.label }}</button>
            }
            @if (t.isPersistent) {
              <button opor-icon-button class="dismiss" data-opor-own size="sm" surface="inverse" [label]="toaster.dismissName()" [attr.lang]="toaster.dismissLang()" [hasTooltip]="false" (click)="toaster.dismiss()">
                <svg slot="icon" opor-icon name="x"></svg>
              </button>
            }
          </div>
        }
      }
    </div>
  `,
  styleUrl: './toast.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-toaster', '[attr.data-opor-region]': 'toaster.regionId' },
})
export class OporToaster {
  protected readonly toaster = inject(OporToasterPrimitive);
  private readonly region = viewChild.required<ElementRef<HTMLElement>>('region');

  constructor() {
    afterNextRender(() => this.toaster.attach(this.region().nativeElement));
  }
}
