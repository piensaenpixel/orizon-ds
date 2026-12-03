import { Overlay } from '@angular/cdk/overlay';
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  TemplateRef,
  ViewEncapsulation,
  afterRenderEffect,
  contentChild,
  effect,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core';
import { OporCommandPalettePrimitive, type OporCommandItem } from '@opor/primitives/command-palette';
import type { OporOpenState } from '@opor/primitives/core';
import { OporIcon } from '@opor/ui/internal';
import { OporKbd } from '@opor/ui/kbd';

/** Where the palette opens over the search field it came from, in window pixels. */
export interface OporCommandPaletteAnchor {
  top: number;
  left: number;
  width: number;
}

/** The context of an icon template: the result it draws. */
export interface OporCommandPaletteIconContext {
  $implicit: OporCommandItem;
}

/**
 * The icon of each result: `<ng-template oporCommandPaletteIcon let-item><svg [lucideIcon]="icons[item.id]"></svg></ng-template>`
 * inside the palette. It is decoration: the label names the result.
 */
@Directive({ selector: 'ng-template[oporCommandPaletteIcon]' })
export class OporCommandPaletteIcon {
  readonly template = inject<TemplateRef<OporCommandPaletteIconContext>>(TemplateRef);

  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Angular reads this signature for template type checking.
  static ngTemplateContextGuard(_dir: OporCommandPaletteIcon, ctx: unknown): ctx is OporCommandPaletteIconContext {
    return true;
  }
}

/**
 * CommandPalette: the ⌘K search over everything. A modal dialog on CDK Dialog with a field (a combobox) over the
 * results in groups (a listbox). `[(isOpen)]`, `[(query)]`.
 *
 * - Filter `groups` yourself as `query` changes. Up and Down move the active result (`aria-activedescendant`; focus
 *   stays in the field), Enter or a click picks it: `itemSelect` gives the item and the palette closes. Escape and
 *   the backdrop close it; focus goes back to what opened it.
 * - `label` names it ("Search"), `placeholder` fills the empty field ("Search…"); both from OporI18n by default.
 * - An icon per result with `<ng-template oporCommandPaletteIcon let-item>`.
 * - `anchor` ({ top, left, width } in window pixels) opens it over the search field it came from: its own field sits
 *   there, the list drops below and the backdrop is clear.
 * - The number of results is announced once typing pauses. The foot shows the keys (decoration).
 * - It implements `OporOpenState`: `<button opor-search-trigger [controls]="palette">`.
 * It scales in over a fading backdrop and fades out faster.
 *
 * ```html
 * <opor-command-palette #palette [(isOpen)]="open" [(query)]="query" [groups]="results()" (itemSelect)="go($event)" />
 * ```
 */
@Component({
  selector: 'opor-command-palette',
  exportAs: 'oporCommandPalette',
  imports: [NgTemplateOutlet, OporIcon, OporKbd],
  hostDirectives: [
    {
      directive: OporCommandPalettePrimitive,
      inputs: ['isOpen', 'label', 'groups', 'query', 'placeholder'],
      outputs: ['isOpenChange', 'queryChange', 'itemSelect'],
    },
  ],
  template: `
    <ng-template #surface>
      <div
        class="surface"
        [attr.data-anchored]="anchor() ? '' : null"
        [attr.data-opor-leaving]="palette.dialog.leaving() ? '' : null"
        [attr.inert]="palette.dialog.leaving() ? '' : null"
        [style.width.px]="anchor()?.width ?? null"
      >
        <div class="field">
          <svg class="search" opor-icon name="search" aria-hidden="true"></svg>
          <input
            class="input"
            data-autofocus
            type="text"
            role="combobox"
            autocomplete="off"
            spellcheck="false"
            aria-autocomplete="list"
            [attr.aria-expanded]="palette.items().length > 0"
            [attr.aria-controls]="palette.listId"
            [attr.aria-activedescendant]="palette.activeId()"
            [attr.aria-label]="palette.name()"
            [attr.lang]="palette.nameLang()"
            [placeholder]="palette.placeholderText()"
            [value]="palette.currentQuery()"
            (input)="palette.setQuery($any($event.target).value)"
            (keydown)="palette.keydown($event)"
          />
          <opor-kbd class="esc" data-opor-own aria-hidden="true">Esc</opor-kbd>
        </div>
        <div class="list" role="listbox" [id]="palette.listId" [attr.aria-label]="palette.name()">
          @for (group of palette.visibleGroups(); track $index; let gi = $index) {
            <div class="group" role="group" [attr.aria-labelledby]="palette.listId + '-g' + gi">
              <div class="group-title" role="presentation" [id]="palette.listId + '-g' + gi">{{ group.title }}</div>
              @for (item of group.items; track item.id) {
                @let i = palette.indexOf(item);
                <!-- Keyboard: the field drives the list (aria-activedescendant); the results take the pointer -->
                <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
                <div
                  class="result"
                  role="option"
                  [id]="palette.optionId(i)"
                  [attr.aria-selected]="i === palette.active()"
                  [attr.aria-disabled]="item.isDisabled ? 'true' : null"
                  [attr.data-active]="i === palette.active() ? '' : null"
                  (pointermove)="palette.hover(i)"
                  (mousedown)="$event.preventDefault()"
                  (click)="palette.pick(item)"
                >
                  @if (icon(); as icon) {
                    <span class="icon" data-opor-own aria-hidden="true"><ng-container [ngTemplateOutlet]="icon.template" [ngTemplateOutletContext]="{ $implicit: item }" /></span>
                  }
                  <span class="label">{{ item.label }}</span>
                  @if (item.meta) {
                    <span class="meta">{{ item.meta }}</span>
                  }
                  @if (i === palette.active()) {
                    <svg class="go" data-opor-own opor-icon name="chevron-right" aria-hidden="true"></svg>
                  }
                </div>
              }
            </div>
          }
        </div>
        @if (!palette.items().length) {
          <p class="empty" [attr.lang]="palette.langAttribute()">{{ palette.noResultsText() }}</p>
        }
        <div class="foot" data-opor-own aria-hidden="true" [attr.lang]="palette.langAttribute()">
          <span class="hint"><opor-kbd>↑</opor-kbd><opor-kbd>↓</opor-kbd> {{ palette.messages().move }}</span>
          <span class="hint"><opor-kbd>↵</opor-kbd> {{ palette.messages().open }}</span>
          <span class="hint"><opor-kbd>Esc</opor-kbd> {{ palette.messages().close }}</span>
        </div>
      </div>
    </ng-template>
  `,
  styleUrl: './command-palette.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-command-palette',
    // The harness finds the dialog by this id (it renders at the end of the page)
    '[attr.data-opor-dialog-id]': 'panelId',
  },
})
export class OporCommandPalette implements OporOpenState {
  /** Opens it over the search field it came from (window pixels). */
  readonly anchor = input<OporCommandPaletteAnchor | null | undefined>(undefined);

  protected readonly palette = inject(OporCommandPalettePrimitive);
  /** Open as the person sees it (`OporOpenState`). */
  readonly isShown = this.palette.isShown;
  /** The id of the dialog element while it is open (`OporOpenState`). */
  readonly panelId = this.palette.panelId;

  protected readonly icon = contentChild(OporCommandPaletteIcon);
  private readonly overlay = inject(Overlay);
  private readonly template = viewChild<TemplateRef<unknown>>('surface');

  constructor() {
    this.palette.render({
      template: () => this.template(),
      config: () => ({ position: this.position(this.anchor()), backdropClass: this.anchor() ? 'cdk-overlay-transparent-backdrop' : undefined }),
    });
    // A new anchor while it is open (the field moved): follow it
    effect(() => {
      const anchor = this.anchor();
      untracked(() => this.palette.dialog.updatePosition(this.position(anchor)));
    });
    // Keep the active result in view
    afterRenderEffect(() => {
      const id = this.palette.activeId();
      if (!id || !this.palette.dialog.attached()) return;
      this.palette.dialog.container()?.ownerDocument.getElementById(id)?.scrollIntoView?.({ block: 'nearest' });
    });
  }

  private position(anchor: OporCommandPaletteAnchor | null | undefined) {
    const p = this.overlay.position().global();
    return anchor ? p.left(`${anchor.left}px`).top(`${anchor.top}px`) : p.centerHorizontally().top('14vh');
  }
}
