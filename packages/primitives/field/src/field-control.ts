import { ElementRef, HostAttributeToken, type Signal, afterNextRender, computed, inject, signal } from '@angular/core';
import { type OporFieldLabelling, oporDevWarn, oporId, oporIdList } from '@opor/primitives/core';
import { OporFieldPrimitive } from './field';

/** What `oporFieldControl` reads from the control, live (its inputs). */
export interface OporFieldControlConfig {
  /** The prefix of the generated id (`opor-select`). */
  prefix: string;
  /** How a Field names it: `for` (a `<label for>`) or `labelledby` (it points at the label). */
  labelling: OporFieldLabelling;
  /** What the dev warning calls it ("A Select"). */
  name: string;
  id: () => string | null | undefined;
  describedBy: () => string | null | undefined;
  isInvalid: () => boolean;
  isRequired: () => boolean;
  /** Its own name, as text (`aria-label`); ignored when something labels it by id. */
  label?: () => string | null | undefined;
  /** The ids of the elements that name it, besides the Field's label (`aria-labelledby`). */
  labelledBy?: () => string | null | undefined;
}

/** The ids and ARIA a field control binds on its host. */
export interface OporFieldControlState {
  /** The Field around it, if any. */
  readonly field: OporFieldPrimitive | null;
  readonly controlId: Signal<string>;
  readonly fieldLabelling: Signal<OporFieldLabelling>;
  /** The Field's label (when it labels by id), then its own `labelledBy` or a static `aria-labelledby`. */
  readonly ariaLabelledBy: Signal<string | null>;
  /** Its `label` (or a static `aria-label`), when nothing labels it by id. */
  readonly ariaLabel: Signal<string | null>;
  /** Its own `describedBy`, then the Field's error and hint. */
  readonly ariaDescribedBy: Signal<string | null>;
  /** Invalid by its input or by the Field's error. */
  readonly isMarkedInvalid: Signal<boolean>;
  /** `"true"` from its input or the Field's `isRequired`, else null. */
  readonly ariaRequired: Signal<'true' | null>;
}

/**
 * The part every field control shares (Input, Select, RadioGroup, OptionGroup): the Field link, the id, the name, the
 * description, invalid and required. Call it in an injection context with the control's inputs, keep the inputs on
 * the class (a function cannot declare them), and bind the result on the host:
 *
 * ```ts
 * private readonly fc = oporFieldControl({ prefix: 'opor-select', labelling: 'labelledby', name: 'A Select', id: this.id, … });
 * readonly controlId = this.fc.controlId;
 * // host: '[attr.id]': 'controlId()', '[attr.aria-labelledby]': 'fc.ariaLabelledBy()', …
 * ```
 *
 * In development it warns once rendered when nothing names the control: no Field label, `label`, `labelledBy`,
 * `aria-label`, `aria-labelledby` or `<label for>`.
 */
export function oporFieldControl(config: OporFieldControlConfig): OporFieldControlState {
  const field = inject(OporFieldPrimitive, { optional: true });
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const staticLabel = inject(new HostAttributeToken('aria-label'), { optional: true });
  const staticLabelledBy = inject(new HostAttributeToken('aria-labelledby'), { optional: true });
  const autoId = oporId(config.prefix);

  const ariaLabelledBy = computed(() => oporIdList(field?.labelledBy(), config.labelledBy?.() || staticLabelledBy));
  const ariaLabel = computed(() => (ariaLabelledBy() ? null : config.label?.()?.trim() || staticLabel || null));

  afterNextRender(() => {
    const labels = (host as HTMLInputElement).labels;
    const named = !!ariaLabel() || !!ariaLabelledBy() || !!field?.names() || !!labels?.length;
    if (!named) oporDevWarn(`${config.name} needs a name: put it in a Field, or give it a label, aria-label or aria-labelledby.`, host);
  });

  return {
    field,
    controlId: computed(() => config.id() || autoId),
    fieldLabelling: signal(config.labelling).asReadonly(),
    ariaLabelledBy,
    ariaLabel,
    ariaDescribedBy: computed(() => oporIdList(config.describedBy(), field?.describedBy())),
    isMarkedInvalid: computed(() => config.isInvalid() || !!field?.isInvalid()),
    ariaRequired: computed(() => (config.isRequired() || field?.isRequired() ? 'true' : null)),
  };
}
