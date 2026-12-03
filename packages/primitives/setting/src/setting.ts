import { Directive, booleanAttribute, computed, contentChildren, forwardRef, inject, input, output } from '@angular/core';
import {
  OPOR_FIELD_CONTROL,
  OPOR_SECTION_LEVEL,
  type OporSectionLevelContext,
  oporId,
  oporOptionalBoolean,
  oporOptionalNumber,
  oporClampLevel,
  oporTwoWay,
} from '@opor/primitives/core';
import { OporFieldPrimitive } from '@opor/primitives/field';

/** The heading level of a SettingGroup's title. */
export type OporSettingGroupLevel = 2 | 3 | 4 | 5 | 6;

/**
 * Headless group of settings: its `title` is a real heading whose level comes from the surface around it
 * (`oporSectionLevel`: h3 in a Modal or a SidePanel, h2 with nothing around it) or from `level`, and the sections
 * inside it sit one level below. The heading already structures the page; `isRegion` (with a title) also makes the
 * host a `region` landmark named by it, for a group worth jumping to (not every group of a settings Modal).
 *
 * ```html
 * <div oporSettingGroupPrimitive #group="oporSettingGroupPrimitive" title="Notifications">
 *   <h2 [id]="group.titleId">Notifications</h2>
 * </div>
 * ```
 */
@Directive({
  selector: '[oporSettingGroupPrimitive]',
  exportAs: 'oporSettingGroupPrimitive',
  providers: [
    {
      provide: OPOR_SECTION_LEVEL,
      useFactory: (): OporSectionLevelContext => {
        const group = inject(OporSettingGroupPrimitive);
        const parent = inject(OPOR_SECTION_LEVEL, { optional: true, skipSelf: true });
        return { level: computed(() => (group.title() ? group.headingLevel() + 1 : parent?.level())) };
      },
    },
  ],
  host: {
    // `title` is the heading, not a native tooltip
    '[attr.title]': 'null',
    '[attr.role]': 'isLandmark() ? "region" : null',
    '[attr.aria-labelledby]': 'isLandmark() ? titleId : null',
  },
})
export class OporSettingGroupPrimitive {
  /** The heading of the group. */
  readonly title = input<string | null | undefined>(undefined);
  /** The heading level, 2 to 6; by default the surface's (`oporSectionLevel`). */
  readonly level = input<OporSettingGroupLevel | undefined, unknown>(undefined, {
    transform: (value: unknown) => oporOptionalNumber(value) as OporSettingGroupLevel | undefined,
  });
  /** Makes the group a `region` landmark named by its title (ignored without a title). */
  readonly isRegion = input(false, { transform: booleanAttribute });
  /** The host is a region: `isRegion` and a title. */
  readonly isLandmark = computed(() => this.isRegion() && !!this.title());

  /** The heading's id. */
  readonly titleId = oporId('opor-setting-group-title');
  // oporSectionLevel, read from the surface around the group: the group itself provides the level of what is inside it
  private readonly surface = inject(OPOR_SECTION_LEVEL, { optional: true, skipSelf: true });
  /** The level the heading renders at, 2 to 6. */
  readonly headingLevel = computed(() => oporClampLevel(this.level() ?? this.surface?.level() ?? 2));
}

/**
 * Headless setting row: a Field (`OporFieldPrimitive`, which it provides) whose label is the setting's title and
 * whose hint is its description, so any control that works in a Field (Input, Select, Toggle, Segmented…) is named
 * and described in a row, with no DOM sniffing.
 *
 * - One field control in its content: the title names it (`labelFor()` for a `<label for>`, `labelledBy()` for a
 *   control that points at the label) and the description describes it.
 * - `isChecked` (left out: no Toggle) means the row brings its own Toggle: `toggleId` is its id, so the title is a
 *   `<label for>` on it; `[(isChecked)]` with `setChecked()` (the person) and `checked` (what is shown).
 * - Several controls, or none (a button keeps its own name): the title names none of them; the host is a `group`
 *   named by the title and described by the description. Name those controls yourself with `labelId` and `hintId`.
 *
 * ```html
 * <div oporSettingRowPrimitive #row="oporSettingRowPrimitive" label="Webhook URL" hint="Called on every alert">
 *   <label [for]="row.labelFor()" [id]="row.labelId">Webhook URL</label> <span [id]="row.hintId">Called on every alert</span>
 *   <input oporInputPrimitive />
 * </div>
 * ```
 */
@Directive({
  selector: '[oporSettingRowPrimitive]',
  exportAs: 'oporSettingRowPrimitive',
  providers: [{ provide: OporFieldPrimitive, useExisting: forwardRef(() => OporSettingRowPrimitive) }],
})
export class OporSettingRowPrimitive extends OporFieldPrimitive {
  /** The row's own Toggle, on or off; left out, the row has no Toggle (its control is its content). */
  readonly isChecked = input<boolean | undefined, unknown>(undefined, { transform: oporOptionalBoolean });
  readonly isCheckedChange = output<boolean>();
  /** Disables the row's own Toggle. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** The field controls in the row's content. */
  readonly controls = contentChildren(OPOR_FIELD_CONTROL, { descendants: true });
  /** The id of the row's own Toggle. */
  readonly toggleId = oporId('opor-setting-toggle');

  private readonly twoWay = oporTwoWay(
    computed(() => !!this.isChecked()),
    this.isCheckedChange,
  );
  /** What the row's Toggle shows. */
  readonly checked = this.twoWay.value;
  /** The row brings its own Toggle. */
  readonly hasToggle = computed(() => this.isChecked() !== undefined);
  /** The one control the title names: the Toggle, or the only field control in the content. */
  private readonly only = computed(() => {
    const controls = this.controls();
    return !this.hasToggle() && controls.length === 1 ? controls[0] : null;
  });

  override readonly labelFor = computed(() => {
    if (this.hasToggle()) return this.toggleId;
    const only = this.only();
    return only?.fieldLabelling() === 'for' ? only.controlId() : null;
  });
  override readonly labelledBy = computed(() => (this.label() && this.only()?.fieldLabelling() === 'labelledby' ? this.labelId : null));
  override readonly names = computed(() => !!this.label() && (this.hasToggle() || !!this.only()));
  override readonly isGroup = computed(() => !!this.label() && !this.hasToggle() && !this.only());

  /** The person flipped the row's Toggle. */
  setChecked(value: boolean): void {
    this.twoWay.set(value);
  }
}
