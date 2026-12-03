import { ChangeDetectionStrategy, Component, ElementRef, ViewEncapsulation, booleanAttribute, inject, input, viewChild } from '@angular/core';
import { OporSettingGroupPrimitive, OporSettingRowPrimitive, type OporSettingGroupLevel } from '@opor/primitives/setting';
import { oporHasContent } from '@opor/ui/internal';
import { OporToggle } from '@opor/ui/toggle';

export type { OporSettingGroupLevel };

/**
 * SettingGroup: a section of settings, as in a settings Modal. A heading (with a `description` under it and
 * `[slot=actions]` on the end side: a Badge or a Button) over one card whose rows are split by hairlines.
 *
 * - The title is a real heading: h2 with nothing around it, h3 in a Modal or a SidePanel (`oporSectionLevel`), or
 *   `level`. The look does not change. `isRegion` also makes it a region landmark named by the title: only for a
 *   group worth jumping to, as six landmarks in one Modal are noise.
 * - Its content: SettingRows (which never draw a card of their own here), SettingBlocks, SettingBars or anything else
 *   (a Table, a chart), at the full width of the card; give plain text a SettingBlock for its padding.
 *
 * ```html
 * <opor-setting-group title="Notifications" description="Where alerts go.">
 *   <opor-badge slot="actions" tone="green">On</opor-badge>
 *   <opor-setting-row title="Email me" description="One email per new finding." [(isChecked)]="email" />
 * </opor-setting-group>
 * ```
 */
@Component({
  selector: 'opor-setting-group',
  exportAs: 'oporSettingGroup',
  hostDirectives: [{ directive: OporSettingGroupPrimitive, inputs: ['title', 'level', 'isRegion'] }],
  template: `
    <!-- One slot for the actions, always rendered: Angular projects into the first ng-content that matches -->
    <div class="head" [attr.data-shown]="group.title() || hasActions() ? '' : null">
      <div class="heading">
        @if (group.title()) {
          @switch (group.headingLevel()) {
            @case (3) { <h3 class="title" [id]="group.titleId">{{ group.title() }}</h3> }
            @case (4) { <h4 class="title" [id]="group.titleId">{{ group.title() }}</h4> }
            @case (5) { <h5 class="title" [id]="group.titleId">{{ group.title() }}</h5> }
            @case (6) { <h6 class="title" [id]="group.titleId">{{ group.title() }}</h6> }
            @default { <h2 class="title" [id]="group.titleId">{{ group.title() }}</h2> }
          }
        }
        @if (description()) {
          <p class="description">{{ description() }}</p>
        }
      </div>
      <div #actions class="actions"><ng-content select="[slot=actions]" /></div>
    </div>
    <div class="surface"><ng-content /></div>
  `,
  styleUrl: './setting-group.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-setting-group' },
})
export class OporSettingGroup {
  /** A line under the heading that explains the group. */
  readonly description = input<string | null | undefined>(undefined);

  protected readonly group = inject(OporSettingGroupPrimitive);
  private readonly actionsEl = viewChild.required<ElementRef<HTMLElement>>('actions');
  protected readonly hasActions = oporHasContent(() => this.actionsEl().nativeElement);
}

/**
 * SettingRow: one setting, its `title`, a `description` that explains it and its control on the end side. It names
 * its control the way a Field does (`OporSettingRowPrimitive` provides `OporFieldPrimitive`):
 *
 * - `[(isChecked)]` brings its own Toggle, named by the title (a `<label for>`) and described by the description.
 * - One control that works in a Field (Input, Select, Toggle, Segmented, PresetSelect…) as its content is named by
 *   the title and described by the description.
 * - Anything else (a Button, an InlineEdit, several controls) is not named by the title: the row is a group named by
 *   the title and described by the description, once. Each control keeps its own name (an aria-label, a Button's
 *   text, InlineEdit's `label`); `titleId` (`#row="oporSettingRow"`) is there to name one by the title. Do not point
 *   them at the description too: the group already says it.
 * - `hasCard` frames it on its own; ignored inside a SettingGroup, which draws the card. `disabled` disables the
 *   row's own Toggle.
 *
 * ```html
 * <opor-setting-row title="Retention" description="How long findings are kept."><opor-select [options]="days" /></opor-setting-row>
 * ```
 */
@Component({
  selector: 'opor-setting-row',
  exportAs: 'oporSettingRow',
  imports: [OporToggle],
  hostDirectives: [
    {
      directive: OporSettingRowPrimitive,
      inputs: ['label: title', 'hint: description', 'isChecked', 'disabled'],
      outputs: ['isCheckedChange'],
    },
  ],
  template: `
    <div class="text">
      @if (row.labelFor(); as id) {
        <label class="title" [for]="id" [id]="row.labelId">{{ row.label() }}</label>
      } @else {
        <!-- A control that points at the title by id: a click on it focuses the control, as a <label for> would -->
        <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
        <span class="title" [id]="row.labelId" (click)="row.focusControl()">{{ row.label() }}</span>
      }
      @if (row.hint()) {
        <span class="description" [id]="row.hintId">{{ row.hint() }}</span>
      }
    </div>
    @if (row.hasToggle()) {
      <!-- eslint-disable-next-line @angular-eslint/template/elements-content -- named by the title, a <label for> -->
      <button
        opor-toggle
        class="toggle"
        [id]="row.toggleId"
        [isChecked]="row.checked()"
        [disabled]="row.disabled()"
        (isCheckedChange)="row.setChecked($event)"
      ></button>
    }
    <div class="control"><ng-content /></div>
  `,
  styleUrl: './setting-row.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-setting-row',
    // `title` is the setting's name, not a native tooltip
    '[attr.title]': 'null',
    '[attr.data-card]': 'hasCard() && !group ? "" : null',
    '[attr.data-in-group]': 'group ? "" : null',
  },
})
export class OporSettingRow {
  /** Frames the row on its own (ignored inside a SettingGroup, which draws the card). */
  readonly hasCard = input(false, { transform: booleanAttribute });

  protected readonly row = inject(OporSettingRowPrimitive);
  protected readonly group = inject(OporSettingGroup, { optional: true });
  /** The title's id, to name a control of your own (aria-labelledby). */
  readonly titleId = this.row.labelId;
}

/**
 * SettingBlock: free content inside a SettingGroup's card (a meter, a notice, a confirm form), with a row's padding.
 * Static.
 */
@Component({
  selector: 'opor-setting-block',
  exportAs: 'oporSettingBlock',
  template: '<ng-content />',
  styleUrl: './setting-block.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-setting-block' },
})
export class OporSettingBlock {}

/**
 * SettingBar: a row of controls inside a SettingGroup's card (filters over a table, an inline form). It wraps and
 * keeps a gap; Inputs and Selects take their natural width, a SearchInput grows into the room left. Name each control
 * yourself (a label or aria-label). On a `<form opor-setting-bar>` the bar is the form itself (an inline invite, a new
 * key): Enter in a field submits it through its `type="submit"` button. Never nest a form inside the bar.
 */
@Component({
  selector: 'opor-setting-bar, form[opor-setting-bar]',
  exportAs: 'oporSettingBar',
  template: '<div class="items"><ng-content /></div>',
  styleUrl: './setting-bar.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opor-setting-bar' },
})
export class OporSettingBar {}
