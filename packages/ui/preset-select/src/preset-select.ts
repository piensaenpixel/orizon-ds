import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { OporFieldPrimitive } from '@opor/primitives/field';
import { OporInput } from '@opor/ui/input';
import { OporPresetSelectPrimitive } from '@opor/primitives/preset-select';
import { OporSelect } from '@opor/ui/select';

/** Height 24, 28, 32 (default) or 36px: the field sizes, as Select and Input. */
export type OporPresetSelectSize = 'xs' | 'sm' | 'md' | 'lg';
/** `default`: a field (the free field opens under it). `inline`: a value inside a sentence (the free field beside it). */
export type OporPresetSelectVariant = 'default' | 'inline';

/**
 * PresetSelect: the usual values of a setting plus "Custom…", which opens a free field ("unused in the last
 * [30 ▾] days"). It builds on Select (the list is an `opor-select`); behaviour in OporPresetSelectPrimitive.
 *
 * - `presets`: the usual values (numbers are formatted for the language). The value is a preset or what is typed in
 *   the free field (a number when the presets are numbers). Without `presets` it is only the free field.
 * - A form control: `[(value)]`, `formControlName` or `ngModel`. `[(isOpen)]` is the state of the list.
 * - Name it: inside a Field the label names it; elsewhere `label` ("Days"). The free field is named "Custom" plus that
 *   name.
 * - `variant="inline"` inside a sentence; `size` as Select (`md` by default). Values are monospace.
 *
 * ```html
 * Indexes unused in the last <opor-preset-select variant="inline" label="Days" [presets]="[7, 30, 90]" [(value)]="days" /> days
 * ```
 */
@Component({
  selector: 'opor-preset-select',
  exportAs: 'oporPresetSelect',
  imports: [OporSelect, OporInput],
  // The Field around it names the list and the free field through this component: they must not register with it
  viewProviders: [{ provide: OporFieldPrimitive, useValue: null }],
  hostDirectives: [
    {
      directive: OporPresetSelectPrimitive,
      inputs: ['presets', 'value', 'compareWith', 'disabled', 'label', 'labelledBy', 'isRequired', 'isInvalid', 'id', 'describedBy', 'isOpen'],
      outputs: ['valueChange', 'isOpenChange'],
    },
  ],
  template: `
    @if (preset.presets()) {
      <opor-select
        [isMono]="isMono()"
        [id]="preset.controlId()"
        [label]="preset.ariaLabel()"
        [labelledBy]="preset.ariaLabelledBy()"
        [describedBy]="preset.ariaDescribedBy() ?? undefined"
        [isInvalid]="preset.isMarkedInvalid()"
        [isRequired]="!!preset.ariaRequired()"
        [variant]="variant()"
        [size]="variant() === 'inline' ? 'xs' : size()"
        [disabled]="preset.isInactive()"
        [options]="preset.choices()"
        [value]="preset.listValue()"
        [isOpen]="preset.isShown()"
        (isOpenChange)="preset.setOpen($event)"
        (valueChange)="preset.pick($event)"
      />
      <span hidden [id]="preset.customId" [attr.lang]="preset.langAttribute()">{{ preset.messages().customName }}</span>
    }
    @if (preset.isCustom() || !preset.presets()) {
      <label class="free-box">
        <input
          #free
          class="free"
          opor-input
          [variant]="variant() === 'inline' ? 'inline' : 'default'"
          [size]="size()"
          [isMono]="isMono()"
          [id]="preset.freeId()"
          [isInvalid]="preset.isMarkedInvalid()"
          [isRequired]="!!preset.ariaRequired()"
          [describedBy]="preset.ariaDescribedBy() ?? undefined"
          [attr.aria-label]="preset.freeLabel()"
          [attr.aria-labelledby]="preset.freeLabelledBy()"
          [value]="preset.freeText()"
          [disabled]="preset.isInactive()"
          [style.width.ch]="variant() === 'inline' ? width() : null"
          (input)="preset.typed($any($event.target).value)"
        />
      </label>
    }
  `,
  styleUrl: './preset-select.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-preset-select',
    '[attr.data-size]': 'size()',
    '[attr.data-variant]': 'variant()',
    '[attr.data-mono]': 'isMono() ? "" : null',
  },
})
export class OporPresetSelect<T extends string | number = number> {
  readonly size = input<OporPresetSelectSize>('md');
  readonly variant = input<OporPresetSelectVariant>('default');
  /** Monospace values (the default): numbers, identifiers. */
  readonly isMono = input(true, { transform: booleanAttribute });

  protected readonly preset = inject<OporPresetSelectPrimitive<T>>(OporPresetSelectPrimitive);
  private readonly selectEl = viewChild(OporSelect, { read: ElementRef });
  private readonly free = viewChild('free', { read: ElementRef<HTMLInputElement> });

  constructor() {
    afterRenderEffect(() => this.preset.register(this.selectEl()?.nativeElement ?? null, this.free()?.nativeElement ?? null));
  }

  /** The width of the inline free field, in characters: what is typed, at least three. */
  protected width(): number {
    return Math.max(this.preset.freeText().length, 3) + 2;
  }
}
