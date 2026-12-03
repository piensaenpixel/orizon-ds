import { Directive, ElementRef, afterNextRender, booleanAttribute, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { OporAnnouncer, oporDevWarn, oporFormat, oporId, oporIdList, oporPlural } from '@opor/primitives/core';
import { OporI18n } from '@opor/primitives/i18n';
import { OPOR_DROP_ZONE_MESSAGES } from './messages';

/**
 * Headless drop zone: pick files or drop them. No template, no styles. Put it on the host; the UI draws a native
 * `<button>` (named by `label`, described by `hint` on `hintId`) that calls `open(fileInput)` on click, and a hidden
 * `<input type="file">` whose (change) calls `picked($event)`.
 *
 * - The keyboard uploads as the mouse does: the button opens the browser's file picker on Enter and Space, with
 *   `accept` and `isMultiple`. `hasPicker` false replaces the picker: the click only emits `(pick)` (a demo that
 *   pretends a file was chosen).
 * - Dragging files over the host sets `isOver()` and says "Drop to add" through `OporAnnouncer` (in the language of
 *   `OporI18n`); a drop emits `(files)`. A drop follows the picker's rules: only files that `accept` takes (an
 *   extension, a MIME type or `type/*`), and only the first one without `isMultiple`; what is left out is announced.
 * - While `disabled` it takes no click and no drop: dragging files over it shows the "not allowed" cursor
 *   (`dropEffect` none) and a drop does nothing, so the browser never opens the dropped file instead of the page.
 * - `(files)`: the files picked or dropped, as an array. `(pick)`: the zone was clicked, before the picker opens.
 */
@Directive({
  selector: '[oporDropZonePrimitive]',
  exportAs: 'oporDropZonePrimitive',
  host: {
    '[attr.data-over]': 'isOver() ? "" : null',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '(dragenter)': 'dragOver($event)',
    '(dragover)': 'dragOver($event)',
    '(dragleave)': 'dragLeave($event)',
    '(drop)': 'drop($event)',
  },
})
export class OporDropZonePrimitive {
  /** What to drop ("Drop an AWR report or click to pick one"): the button's text and name. */
  readonly label = input.required<string>();
  /** A second line: formats, size ("HTML or TXT, up to 20 MB"). It describes the button. */
  readonly hint = input<string | null | undefined>(undefined);
  /** The file types the picker offers (`.html,.txt`, `image/*`). */
  readonly accept = input<string | null | undefined>(undefined);
  /** The picker takes several files. */
  readonly isMultiple = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Opens the browser's file picker on click (default). False: the click only emits `(pick)`. */
  readonly hasPicker = input(true, { transform: booleanAttribute });
  /** More ids for the button's aria-describedby, after the hint. */
  readonly describedBy = input<string | null | undefined>(undefined);
  /** The files picked or dropped. */
  readonly files = output<File[]>();
  /** The zone was clicked, before the picker opens. */
  readonly pick = output<void>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly i18n = inject(OporI18n);
  private readonly announcer = inject(OporAnnouncer);
  readonly hintId = oporId('opor-drop-zone-hint');
  /** Files are being dragged over the zone. */
  readonly isOver = signal(false);
  /** The button's aria-describedby: the hint, then `describedBy`. */
  readonly ariaDescribedBy = computed(() => oporIdList(this.hint()?.trim() && this.hintId, this.describedBy()));

  constructor() {
    afterNextRender(() => {
      if (!this.label()?.trim()) oporDevWarn('A DropZone needs a label that says what to drop.', this.host);
    });
    // Said once each time files come over the zone
    effect(() => {
      if (!this.isOver()) return;
      untracked(() => this.announcer.announce(this.i18n.messages()[OPOR_DROP_ZONE_MESSAGES].dropToAdd, this.i18n.langAttribute(), this.host));
    });
  }

  /** The button was clicked (or Enter, Space): emits `(pick)` and opens the picker, unless `hasPicker` is false. */
  open(fileInput?: HTMLInputElement | null): void {
    if (this.disabled()) return;
    this.pick.emit();
    if (this.hasPicker()) fileInput?.click();
  }

  /** In the file input's (change): emits the files and clears it, so the same file can be picked again. */
  picked(event: Event): void {
    const el = event.target as HTMLInputElement;
    this.take(el.files);
    el.value = '';
  }

  protected dragOver(event: DragEvent): void {
    if (!this.hasFiles(event)) return;
    // Always prevented with files, even disabled: otherwise the browser opens the dropped file instead of the page
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = this.disabled() ? 'none' : 'copy';
    if (!this.disabled()) this.isOver.set(true);
  }

  protected dragLeave(event: DragEvent): void {
    // Moving between the zone's own children is not leaving it
    const to = event.relatedTarget as Node | null;
    if (to && this.host.contains(to)) return;
    this.isOver.set(false);
  }

  protected drop(event: DragEvent): void {
    if (!this.hasFiles(event)) return;
    event.preventDefault();
    this.isOver.set(false);
    if (this.disabled()) return;
    const all = Array.from(event.dataTransfer?.files ?? []);
    const accepted = all.filter((file) => oporAcceptsFile(file, this.accept()));
    const kept = this.isMultiple() ? accepted : accepted.slice(0, 1);
    this.sayLeftOut(all.filter((f) => !accepted.includes(f)), accepted.length - kept.length);
    this.take(kept);
  }

  /** Announces the files a drop left out: those `accept` does not take, and the extra ones on a single-file zone. */
  private sayLeftOut(rejected: readonly File[], extra: number): void {
    const m = this.i18n.messages()[OPOR_DROP_ZONE_MESSAGES];
    const lang = this.i18n.lang();
    const parts = [
      rejected.length === 1 && oporFormat(m.notAcceptedOne, { name: rejected[0].name }),
      rejected.length > 1 && oporPlural(rejected.length, m.notAcceptedOne, m.notAcceptedOther, lang),
      extra > 0 && oporPlural(extra, m.extraOne, m.extraOther, lang),
    ].filter((p): p is string => !!p);
    if (parts.length) this.announcer.announce(parts.join('. '), this.i18n.langAttribute(), this.host);
  }

  private hasFiles(event: DragEvent): boolean {
    return Array.from(event.dataTransfer?.types ?? []).includes('Files');
  }

  private take(list: FileList | ArrayLike<File> | null | undefined): void {
    const files = Array.from(list ?? []);
    if (files.length) this.files.emit(files);
  }
}

/**
 * Whether `accept` (as on `<input type="file">`: `.html,.txt`, `text/html`, `image/*`) takes `file`. Extensions and
 * MIME types compare without case; an empty `accept` takes everything. Pure.
 */
export function oporAcceptsFile(file: Pick<File, 'name' | 'type'>, accept: string | null | undefined): boolean {
  const rules = (accept ?? '')
    .split(',')
    .map((r) => r.trim().toLowerCase())
    .filter(Boolean);
  if (!rules.length) return true;
  const name = file.name.toLowerCase();
  const type = (file.type || '').toLowerCase();
  return rules.some((rule) => {
    if (rule.startsWith('.')) return name.endsWith(rule);
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
}
