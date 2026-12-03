import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject, input } from '@angular/core';
import { OporHealthLightPrimitive } from '@opor/primitives/health-light';

/** md (lamps of 18px, the default) or sm (14px) for a smaller hero. */
export type OporHealthLightSize = 'sm' | 'md';

/**
 * HealthLight: the verdict of a whole thing (a database, the home) as a traffic light, for the hero of a page. For a
 * state in a list or a row use Status (ok green, warning amber, critical red, unknown neutral).
 *
 * - `state`: ok, warning, critical or unknown (the default). The lit lamp is red (top), amber or green (bottom), so its
 *   position says it too; unknown lights none.
 * - The state is always in words: by default the light is an image named by the verdict ("Healthy", "At risk",
 *   "Critical", "No data yet"; `label` changes it). `hasVisibleLabel` writes it next to the light. When the same words
 *   are already written beside it (the heading of the hero), `isDecorative` hides it from screen readers.
 * - `size="sm"` for a smaller hero.
 *
 * ```html
 * <opor-health-light state="warning" hasVisibleLabel />
 * ```
 */
@Component({
  selector: 'opor-health-light',
  exportAs: 'oporHealthLight',
  hostDirectives: [{ directive: OporHealthLightPrimitive, inputs: ['state', 'label', 'hasVisibleLabel', 'isDecorative'] }],
  template: `
    <span class="lamps" data-opor-own aria-hidden="true">
      <span class="lamp" data-lamp="critical" [attr.data-on]="light.litState() === 'critical' ? '' : null"></span>
      <span class="lamp" data-lamp="warning" [attr.data-on]="light.litState() === 'warning' ? '' : null"></span>
      <span class="lamp" data-lamp="ok" [attr.data-on]="light.litState() === 'ok' ? '' : null"></span>
    </span>
    @if (light.showsLabel()) {
      <span class="label" [attr.lang]="light.langAttribute()">{{ light.text() }}</span>
    }
  `,
  styleUrl: './health-light.scss',
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'opor-health-light',
    '[attr.data-size]': 'size()',
  },
})
export class OporHealthLight {
  readonly size = input<OporHealthLightSize>('md');

  protected readonly light = inject(OporHealthLightPrimitive);
}
