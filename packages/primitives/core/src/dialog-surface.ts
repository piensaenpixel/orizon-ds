import {
  DOCUMENT,
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  type Signal,
  type TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { OporI18n } from '@opor/primitives/i18n';
import type { OporOpenState } from './anchored';
import { oporDevWarn } from './dev';
import { type OporDialogOpenConfig, oporDialog } from './dialog';
import { oporId } from './id';
import { OPOR_OVERLAY_MESSAGES } from './messages';
import { oporTwoWay } from './two-way';

/** What the UI gives a surface so it can open: its template, and how to place it each time it opens. */
export interface OporSurfaceRender {
  /** The template of the surface, rendered in the CDK container. */
  template: () => TemplateRef<unknown> | undefined;
  /** Position, size and classes; the id, the name and the description are the surface's own. */
  config: () => Omit<OporDialogOpenConfig, 'id' | 'ariaLabel' | 'ariaLabelledBy' | 'ariaDescribedBy'>;
  /** How long its exit plays (ms); default, the shared exit. */
  exitMs?: () => number | undefined;
  /** Runs once the surface is in the page; returns its cleanup, run when it closes. */
  opened?: (container: HTMLElement) => (() => void) | void;
}

/**
 * The base of the modal surfaces (Modal, SidePanel, CommandPalette), on `oporDialog`:
 *
 * - `isOpen` + `isOpenChange` (`[(isOpen)]`, `oporTwoWay`). Escape, the backdrop, the close button, a swipe down on a
 *   sheet and a pick (CommandPalette) close it as the person did: `isOpenChange(false)`. Binding the input never emits.
 * - `target` is its `OporOpenState`: `isShown()` is what is on screen and `panelId` the id of the dialog element, so a
 *   trigger can point `aria-controls` at it.
 * - `label` names the dialog when nothing visible does (`aria-label`).
 * - The UI calls `render()` once with its template; the surface opens and closes it as `isShown()` changes.
 *
 * The base of `@opor/primitives/modal`, `side-panel` and `command-palette`; an app uses those components.
 */
@Directive()
export abstract class OporDialogSurface {
  readonly isOpen = input(false, { transform: booleanAttribute });
  readonly isOpenChange = output<boolean>();
  /** Names the dialog when it has no visible title (`aria-label`). */
  readonly label = input<string | null | undefined>(undefined);

  protected readonly i18n = inject(OporI18n);
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly openState = oporTwoWay(this.isOpen, this.isOpenChange);
  /** Open as the person sees it: the input, until the person closes or opens it. */
  readonly isShown: Signal<boolean> = this.openState.value;
  /** The id of the dialog element (the CDK container) while it is open. */
  readonly panelId = oporId('opor-dialog');
  /** What a control that opens it points at (`[controls]` of a SearchTrigger). */
  readonly target: OporOpenState = { isShown: this.isShown, panelId: this.panelId };
  /** The dialog. Internal: the UI reads `leaving()` and `container()`. */
  readonly dialog = oporDialog({ dismiss: () => this.close() });
  /** `lang` for the library's strings, only when they differ from the page's. */
  readonly langAttribute = this.i18n.langAttribute;

  /** Whether it opens as a dialog at all (an inline SidePanel does not). */
  protected readonly isModal: Signal<boolean> = signal(true);
  /** The accessible name: `aria-labelledby` (an id) or `aria-label`. */
  protected abstract readonly ariaLabelledBy: Signal<string | null>;
  protected abstract readonly ariaLabel: Signal<string | null>;
  /** `aria-describedby` of the dialog, or null. */
  protected readonly ariaDescribedBy: Signal<string | null> = signal(null);

  private renderer: OporSurfaceRender | null = null;
  private cleanup: (() => void) | void = undefined;

  constructor() {
    effect(() => {
      const open = this.isShown() && this.isModal();
      untracked(() => (open ? this.attach() : this.detach()));
    });
    // The name and the description follow their inputs while it is open
    effect(() => {
      const label = this.ariaLabel();
      const describedBy = this.ariaDescribedBy();
      const labelledBy = this.ariaLabelledBy();
      if (!this.dialog.attached()) return;
      untracked(() => {
        const box = this.dialog.container();
        if (!box) return;
        setOrRemove(box, 'aria-label', label);
        setOrRemove(box, 'aria-labelledby', labelledBy);
        setOrRemove(box, 'aria-describedby', describedBy);
      });
    });
    afterNextRender(() => {
      if (!this.ariaLabelledBy() && !this.ariaLabel()) oporDevWarn('A dialog has no name: give it a title or a label.', this.host);
    });
    inject(DestroyRef).onDestroy(() => this.runCleanup());
  }

  /** The UI's template and placement. Call it once, in the constructor. */
  render(renderer: OporSurfaceRender): void {
    this.renderer = renderer;
  }

  /** Opens it as the person did (emits `isOpenChange(true)`). */
  show(): void {
    this.openState.set(true);
  }

  /** Closes it as the person did (emits `isOpenChange(false)`). Focus goes back to what opened it. */
  close(): void {
    this.openState.set(false);
  }

  private attach(): void {
    const r = this.renderer;
    const template = r?.template();
    if (!r || !template) {
      // The template is a view child: on a surface open from the start it exists after the first render
      afterNextRender(() => this.isShown() && this.isModal() && !this.dialog.attached() && this.attach(), { injector: this.injector });
      return;
    }
    this.dialog.open(template, {
      ...r.config(),
      id: this.panelId,
      ariaLabelledBy: this.ariaLabelledBy(),
      ariaLabel: this.ariaLabel(),
      ariaDescribedBy: this.ariaDescribedBy(),
    });
    afterNextRender(
      () => {
        const box = this.dialog.container();
        if (!box) return;
        this.runCleanup();
        this.cleanup = r.opened?.(box);
      },
      { injector: this.injector },
    );
  }

  private detach(): void {
    // Always, even when the dialog is already gone: what `opened` set up (a sheet's drag listeners) must not stay
    this.runCleanup();
    if (!this.dialog.attached()) return;
    this.dialog.close(this.renderer?.exitMs?.());
  }

  private runCleanup(): void {
    const done = this.cleanup;
    this.cleanup = undefined;
    done?.();
  }
}

/**
 * A surface with a heading (Modal, SidePanel):
 *
 * - `title` is its heading, an `h2` with `titleId` that names the dialog (`aria-labelledby`); `description` is a
 *   line under it that describes the dialog (`aria-describedby` to `descriptionId`). Without a title, `label` names it.
 * - `hasClose` (true by default): the UI draws a close button named `closeName()` ("Close", in the language of
 *   OporI18n).
 * - It gives the sections inside heading level 3 (`level`; `OPOR_SECTION_LEVEL`).
 */
@Directive()
export abstract class OporTitledSurface extends OporDialogSurface {
  readonly title = input<string | null | undefined>(undefined);
  readonly description = input<string | null | undefined>(undefined);
  readonly hasClose = input(true, { transform: booleanAttribute });

  readonly titleId = oporId('opor-dialog-title');
  readonly descriptionId = oporId('opor-dialog-description');
  /** The close button's name. */
  readonly closeName = computed(() => this.i18n.messages()[OPOR_OVERLAY_MESSAGES].close);
  /** The heading level of the sections inside (`OPOR_SECTION_LEVEL`). */
  readonly level: Signal<number | undefined> = signal(3);
  /** It has a visible title. */
  readonly hasTitle = computed(() => !!this.title()?.trim());
  /** It has a description. */
  readonly hasDescription = computed(() => !!this.description()?.trim());

  protected readonly ariaLabelledBy = computed(() => (this.hasTitle() ? this.titleId : null));
  protected readonly ariaLabel = computed(() => (this.hasTitle() ? null : this.label()?.trim() || null));
  protected override readonly ariaDescribedBy = computed(() => (this.hasDescription() ? this.descriptionId : null));
}

function setOrRemove(el: HTMLElement, name: string, value: string | null): void {
  if (value) el.setAttribute(name, value);
  else el.removeAttribute(name);
}
