import { Overlay } from '@angular/cdk/overlay';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  type EmbeddedViewRef,
  type TemplateRef,
  ViewContainerRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core';
import { OPOR_BASE_MS, type OporOpenState, oporIsSheet, oporScrollStop, oporSheetDrag } from '@opor/primitives/core';
import { OporSidePanelPrimitive } from '@opor/primitives/side-panel';
import { OporIconButton } from '@opor/ui/icon-button';
import { OporIcon } from '@opor/ui/internal';

/** md (560px, the default) or lg (800px). */
export type OporSidePanelSize = 'md' | 'lg';

/**
 * SidePanel: opens on one side to look at one item without leaving the list; its actions sit in the footer. A modal
 * dialog on CDK Dialog. `[(isOpen)]`.
 *
 * - `title` is its heading (an `h2` that names it), `description` a line under it; `[slot=tags]` holds badges above
 *   the title, `[slot=footer]` the actions under a line (wrap the ones at the end in a `<div>`).
 * - Focus moves in and stays inside; Escape, the close button and the backdrop close it (`isOpenChange(false)`) and
 *   focus goes back to what opened it. `hasClose=false` hides the close button, except on a phone, where it always
 *   shows: a swipe is not a way everyone can close it.
 * - `side="start"` docks it on the start side (the navigation drawer on narrow screens); `size` md (560px) or lg.
 * - `isInline`: drawn in place as a region named by its title (a preview in a page), not a dialog.
 * - `isFlush`: the body has no padding and does not scroll; its one child (a chat log) does. Otherwise a body that
 *   scrolls with nothing focusable inside takes a Tab stop.
 * - The sections inside get heading level 3.
 * Motion: it slides in from its side over a fading backdrop and back out faster. On a phone (640px or less) the end
 * side panel is a bottom sheet: drag its header down (or the body once scrolled to the top) to close it.
 *
 * ```html
 * <opor-side-panel title="Full scan on CUENTAS" description="No clear cause" [(isOpen)]="open">
 *   <opor-badge slot="tags" tone="amber">Needs analysis</opor-badge>
 *   …
 *   <button opor-button slot="footer" variant="primary">New workflow</button>
 * </opor-side-panel>
 * ```
 */
@Component({
  selector: 'opor-side-panel',
  exportAs: 'oporSidePanel',
  imports: [OporIconButton, OporIcon],
  hostDirectives: [
    {
      directive: OporSidePanelPrimitive,
      inputs: ['isOpen', 'title', 'description', 'label', 'hasClose', 'side', 'isInline'],
      outputs: ['isOpenChange'],
    },
  ],
  template: `
    <ng-template #surface>
      <div
        class="surface"
        [attr.data-size]="size()"
        [attr.data-left]="panel.isOnLeft() && !panel.isInline() ? '' : null"
        [attr.data-inline]="panel.isInline() ? '' : null"
        [attr.data-sheet]="isSheet() ? '' : null"
        [attr.data-opor-leaving]="panel.dialog.leaving() ? '' : null"
        [attr.inert]="panel.dialog.leaving() ? '' : null"
        [attr.role]="panel.isInline() ? 'region' : null"
        [attr.aria-labelledby]="panel.isInline() && panel.hasTitle() ? panel.titleId : null"
        [attr.aria-label]="panel.isInline() && !panel.hasTitle() ? panel.label() : null"
        [attr.aria-describedby]="panel.isInline() && panel.hasDescription() ? panel.descriptionId : null"
      >
        <div class="head" [attr.data-opor-sheet-handle]="canSheet() ? '' : null">
          <div class="titles">
            <div class="tags"><ng-content select="[slot=tags]" /></div>
            @if (panel.hasTitle()) {
              <h2 class="title" [id]="panel.titleId" tabindex="-1" data-opor-dialog-title>{{ panel.title() }}</h2>
            }
            @if (panel.hasDescription()) {
              <p class="description" [id]="panel.descriptionId">{{ panel.description() }}</p>
            }
          </div>
          @if (!panel.isInline() && (panel.hasClose() || isSheet())) {
            <button opor-icon-button class="close" data-opor-own [label]="panel.closeName()" [attr.lang]="panel.langAttribute()" (click)="panel.close()">
              <svg slot="icon" opor-icon name="x"></svg>
            </button>
          }
        </div>
        <div
          #body
          class="body"
          [attr.data-flush]="isFlush() ? '' : null"
          data-opor-sheet-body
          [attr.tabindex]="bodyStop() ? 0 : null"
          [attr.role]="bodyStop() ? 'group' : null"
          [attr.aria-labelledby]="bodyStop() && panel.hasTitle() ? panel.titleId : null"
          [attr.aria-label]="bodyStop() && !panel.hasTitle() ? panel.label() : null"
        >
          <ng-content />
        </div>
        <div class="foot"><ng-content select="[slot=footer]" /></div>
      </div>
    </ng-template>
    <ng-container #inline />
  `,
  styleUrl: './side-panel.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-side-panel',
    // `title` is the panel's heading, not a native tooltip
    '[attr.title]': 'null',
    '[attr.data-inline]': 'panel.isInline() ? "" : null',
    '[attr.data-side]': 'panel.side()',
    // The harness finds the dialog by this id (it renders at the end of the page)
    '[attr.data-opor-dialog-id]': 'panelId',
  },
})
export class OporSidePanel implements OporOpenState {
  readonly size = input<OporSidePanelSize>('md');
  /** The body has no padding and does not scroll: its one child (a chat log) does. */
  readonly isFlush = input(false, { transform: booleanAttribute });

  protected readonly panel = inject(OporSidePanelPrimitive);
  /** Open as the person sees it (`OporOpenState`). */
  readonly isShown = this.panel.isShown;
  /** The id of the dialog element while it is open (`OporOpenState`). */
  readonly panelId = this.panel.panelId;

  private readonly overlay = inject(Overlay);
  private readonly template = viewChild<TemplateRef<unknown>>('surface');
  private readonly inlineSlot = viewChild('inline', { read: ViewContainerRef });
  private readonly body = viewChild<ElementRef<HTMLElement>>('body');
  private readonly phone = oporIsSheet();
  protected readonly canSheet = computed(() => !this.panel.isInline() && this.panel.side() === 'end');
  protected readonly isSheet = computed(() => this.canSheet() && this.phone());
  protected readonly bodyStop = oporScrollStop(() => (this.isFlush() ? null : this.body()?.nativeElement));

  constructor() {
    this.panel.render({
      template: () => this.template(),
      config: () => this.place(this.isSheet()),
      exitMs: () => (this.isSheet() ? OPOR_BASE_MS : undefined),
      opened: (box) => {
        const surface = box.querySelector<HTMLElement>('.surface');
        return surface && this.canSheet() ? oporSheetDrag(surface, () => this.panel.close(), () => this.isSheet()) : undefined;
      },
    });
    effect(() => {
      const sheet = this.isSheet();
      untracked(() => {
        const { position, ...size } = this.place(sheet);
        this.panel.dialog.updatePosition(position, size);
      });
    });
    // Inline: the same surface, drawn in place
    let view: EmbeddedViewRef<unknown> | null = null;
    effect(() => {
      const inline = this.panel.isInline();
      const slot = this.inlineSlot();
      const template = this.template();
      untracked(() => {
        if (inline && slot && template && !view) view = slot.createEmbeddedView(template);
        else if (!inline && view) {
          view.destroy();
          view = null;
        }
      });
    });
  }

  private place(sheet: boolean) {
    const p = this.overlay.position().global();
    if (sheet) return { position: p.bottom('0').left('0'), width: '100vw', height: '', maxWidth: '100vw' };
    return { position: this.panel.side() === 'start' ? p.top('0').start('0') : p.top('0').end('0'), width: '', height: '100%', maxWidth: '100vw' };
  }
}
