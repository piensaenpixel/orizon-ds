import { Overlay } from '@angular/cdk/overlay';
import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  ElementRef,
  type TemplateRef,
  ViewEncapsulation,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core';
import { OPOR_BASE_MS, type OporOpenState, oporFocusables, oporIsSheet, oporScrollStop, oporSheetDrag } from '@opor/primitives/core';
import { OporModalNavPrimitive, OporModalPrimitive } from '@opor/primitives/modal';
import { OporIconButton } from '@opor/ui/icon-button';
import { OporIcon } from '@opor/ui/internal';

/** md (560px, the default) or lg (1040px, a large form or a table). The settings Modal has its own size. */
export type OporModalSize = 'md' | 'lg';

/**
 * Modal: a dialog that asks for something short (rename, confirm), on CDK Dialog. `[(isOpen)]`.
 *
 * - `title` is its heading (an `h2` that names it); `description` a line under it (it describes the dialog). Without a
 *   visible title give it a `label`.
 * - Focus moves in (to an element with `autofocus` or `data-autofocus`, else the title, else the dialog), Tab stays
 *   inside, and focus goes back to what opened it. Escape, the close button and a click on the backdrop close it
 *   (`isOpenChange(false)`). `hasClose=false` hides the close button.
 * - `[slot=footer]`: the actions under a line, spread to both ends (Cancel at the start, Save at the end; wrap the
 *   ones at the end in a `<div>`). `size="lg"` for a large dialog. A body that scrolls with nothing focusable inside
 *   takes a Tab stop.
 * - With an `opor-modal-nav` inside it is the settings dialog: fixed size, the sections on the start side on the page
 *   tone, the content in a pane that scrolls. On a phone (640px or less) it is a full-screen sheet with the sections as
 *   a row, and a swipe down on its header closes it.
 * - The sections inside get heading level 3 (4 under a settings section heading).
 * It scales in and fades out faster; reduced motion turns that off.
 *
 * ```html
 * <opor-modal title="Rename workflow" [(isOpen)]="renaming">
 *   …
 *   <button opor-button slot="footer" (click)="renaming.set(false)">Cancel</button>
 *   <button opor-button slot="footer" variant="primary">Rename</button>
 * </opor-modal>
 * ```
 */
@Component({
  selector: 'opor-modal',
  exportAs: 'oporModal',
  imports: [OporIconButton, OporIcon],
  hostDirectives: [
    {
      directive: OporModalPrimitive,
      inputs: ['isOpen', 'title', 'description', 'label', 'hasClose'],
      outputs: ['isOpenChange'],
    },
  ],
  template: `
    <ng-template #surface>
      <div
        class="surface"
        [attr.data-size]="modal.nav() ? null : size()"
        [attr.data-settings]="modal.nav() ? '' : null"
        [attr.data-sheet]="isSettingsSheet() ? '' : null"
        [attr.data-opor-leaving]="modal.dialog.leaving() ? '' : null"
        [attr.inert]="modal.dialog.leaving() ? '' : null"
      >
        @if (modal.nav()) {
          <div class="side" [attr.data-opor-sheet-handle]="isSettingsSheet() ? '' : null">
            @if (modal.hasTitle()) {
              <h2 class="title" [id]="modal.titleId" tabindex="-1" data-opor-dialog-title>{{ modal.title() }}</h2>
            }
            @if (modal.hasDescription()) {
              <p class="description" [id]="modal.descriptionId">{{ modal.description() }}</p>
            }
            <ng-content select="opor-modal-nav" />
          </div>
        }
        <div class="main">
          @if (!modal.nav()) {
            <div class="head">
              <div class="titles">
                @if (modal.hasTitle()) {
                  <h2 class="title" [id]="modal.titleId" tabindex="-1" data-opor-dialog-title>{{ modal.title() }}</h2>
                }
                @if (modal.hasDescription()) {
                  <p class="description" [id]="modal.descriptionId">{{ modal.description() }}</p>
                }
              </div>
              @if (modal.hasClose()) {
                <button opor-icon-button class="close" data-opor-own [label]="modal.closeName()" [attr.lang]="modal.langAttribute()" (click)="modal.close()">
                  <svg slot="icon" opor-icon name="x"></svg>
                </button>
              }
            </div>
          } @else if (modal.hasClose() || isSettingsSheet()) {
            <div class="corner" data-opor-own>
              <button opor-icon-button class="close" data-opor-own [label]="modal.closeName()" [attr.lang]="modal.langAttribute()" (click)="modal.close()">
                <svg slot="icon" opor-icon name="x"></svg>
              </button>
            </div>
          }
          <div
            #body
            class="body"
            data-opor-sheet-body
            [attr.tabindex]="bodyStop() ? 0 : null"
            [attr.role]="bodyStop() ? 'group' : null"
            [attr.aria-labelledby]="bodyStop() && modal.hasTitle() ? modal.titleId : null"
            [attr.aria-label]="bodyStop() && !modal.hasTitle() ? modal.label() : null"
          >
            <div class="content">
              @if (modal.nav()?.headingText(); as heading) {
                <h3 class="heading">{{ heading }}</h3>
              }
              <ng-content />
            </div>
          </div>
          @if (!modal.nav()) {
            <div class="foot"><ng-content select="[slot=footer]" /></div>
          }
        </div>
      </div>
    </ng-template>
  `,
  styleUrl: './modal.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-modal',
    // `title` is the dialog's heading, not a native tooltip
    '[attr.title]': 'null',
    // The harness finds the dialog by this id (it renders at the end of the page)
    '[attr.data-opor-dialog-id]': 'panelId',
  },
})
export class OporModal implements OporOpenState {
  readonly size = input<OporModalSize>('md');

  protected readonly modal = inject(OporModalPrimitive);
  /** Open as the person sees it (`OporOpenState`): a trigger points at it with `[controls]`. */
  readonly isShown = this.modal.isShown;
  /** The id of the dialog element while it is open (`OporOpenState`). */
  readonly panelId = this.modal.panelId;

  private readonly overlay = inject(Overlay);
  private readonly doc = inject(DOCUMENT);
  private readonly template = viewChild<TemplateRef<unknown>>('surface');
  private readonly body = viewChild<ElementRef<HTMLElement>>('body');
  private readonly isSheet = oporIsSheet();
  protected readonly isSettingsSheet = computed(() => !!this.modal.nav() && this.isSheet());
  protected readonly bodyStop = oporScrollStop(() => this.body()?.nativeElement);

  constructor() {
    this.modal.render({
      template: () => this.template(),
      config: () => ({ position: this.position(this.isSettingsSheet()), ...this.paneSize(this.isSettingsSheet()) }),
      exitMs: () => (this.isSettingsSheet() ? OPOR_BASE_MS : undefined),
      opened: (box) => {
        const surface = box.querySelector<HTMLElement>('.surface');
        return surface && this.modal.nav() ? oporSheetDrag(surface, () => this.modal.close(), () => this.isSettingsSheet()) : undefined;
      },
    });
    // A phone turned into a tablet (or back) while it is open: full screen or centred
    effect(() => {
      const sheet = this.isSettingsSheet();
      untracked(() => this.modal.dialog.updatePosition(this.position(sheet), this.paneSize(sheet)));
    });
    // A new section: the body goes back to the top, the section shown stays in view in the phone's row of sections,
    // and focus that fell out with the old content goes to the new one
    afterRenderEffect(() => {
      const section = this.modal.nav()?.section();
      if (section === undefined || !this.modal.dialog.attached()) return;
      const box = this.modal.dialog.container();
      const body = this.body()?.nativeElement;
      if (!box || !body) return;
      body.scrollTop = 0;
      const row = box.querySelector<HTMLElement>('.side nav');
      const current = row?.querySelector<HTMLElement>('[aria-current="page"]');
      if (row && current && row.scrollWidth > row.clientWidth) {
        const r = row.getBoundingClientRect();
        const c = current.getBoundingClientRect();
        row.scrollTo?.({ left: row.scrollLeft + c.left - r.left - (r.width - c.width) / 2 });
      }
      const active = this.doc.activeElement;
      if (!active || active === this.doc.body || !active.isConnected) (oporFocusables(body)[0] ?? box).focus();
    });
  }

  private position(sheet: boolean) {
    const p = this.overlay.position().global();
    return sheet ? p.top('0').left('0') : p.centerHorizontally().centerVertically();
  }

  private paneSize(sheet: boolean) {
    return sheet ? { width: '100vw', height: '100dvh', maxWidth: '100vw' } : { width: '', height: '', maxWidth: '100vw' };
  }
}

/**
 * The sections of a settings Modal: put it inside `opor-modal` with a NavGroup per group of sections and a NavItem per
 * section, and `[slot=footer]` for what goes under them (the person signed in: a UserItem).
 *
 * - `section` is the key of the section shown: when it changes the content goes back to the top.
 * - `heading` heads the content with the section's name (an `h3`; the sections inside are then `h4`).
 * - Mark the section shown with `isCurrent` on its NavItem (filled, `aria-current="page"`), never a bar on the side.
 * - The nav is named "{title} sections" (or `label`). On a phone the sections are a row that scrolls sideways and the
 *   footer is hidden.
 *
 * ```html
 * <opor-modal-nav [section]="section()" [heading]="sectionLabel()">
 *   <opor-nav-group label="Account">
 *     <button opor-nav-item label="Profile" [isCurrent]="section() === 'profile'" (click)="section.set('profile')"></button>
 *   </opor-nav-group>
 *   <opor-user-item slot="footer" … />
 * </opor-modal-nav>
 * ```
 */
@Component({
  selector: 'opor-modal-nav',
  exportAs: 'oporModalNav',
  hostDirectives: [{ directive: OporModalNavPrimitive, inputs: ['section', 'heading', 'label'] }],
  template: `
    <span class="opor-visually-hidden" data-opor-own [id]="nav.labelId" [attr.lang]="nav.navLang()">{{ nav.navName() }}</span>
    <nav class="sections" [attr.aria-labelledby]="nav.labelId"><ng-content /></nav>
    <div class="foot"><ng-content select="[slot=footer]" /></div>
  `,
  styleUrl: './modal-nav.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-modal-nav' },
})
export class OporModalNav {
  protected readonly nav = inject(OporModalNavPrimitive);
}
