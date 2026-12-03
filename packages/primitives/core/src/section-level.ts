import { Directive, InjectionToken, type Signal, computed, forwardRef, inject, input } from '@angular/core';
import { oporOptionalNumber } from './coerce';

/** The heading level a surface gives the sections inside it. */
export interface OporSectionLevelContext {
  readonly level: Signal<number | undefined>;
}

/**
 * The heading level of the sections inside a surface (SectionTitle, CollapsibleSection): Modal and SidePanel provide 3
 * (their title is an h2), the settings Modal 4 (its section heading is an h3), Card one below its own title. Without a
 * provider it is 2.
 */
export const OPOR_SECTION_LEVEL = new InjectionToken<OporSectionLevelContext>('OPOR_SECTION_LEVEL');

/** A heading level kept between 2 and 6 (1 is the page's own title). */
export const oporClampLevel = (n: number): number => Math.min(6, Math.max(2, Math.round(n)));

/** The heading level for a section: `own` when given, else the surface's, else 2. Call it in an injection context. */
export function oporSectionLevel(own: () => number | undefined): Signal<number> {
  const ctx = inject(OPOR_SECTION_LEVEL, { optional: true });
  return computed(() => oporClampLevel(own() ?? ctx?.level() ?? 2));
}

/**
 * Sets the heading level of the sections inside a block of your own: `<div [oporSectionLevel]="3">`. SectionTitle and
 * CollapsibleSection inside it use that level unless they pass `level`. An empty `oporSectionLevel` keeps the level of the
 * surface around it. The look does not change.
 */
@Directive({
  selector: '[oporSectionLevel]',
  providers: [{ provide: OPOR_SECTION_LEVEL, useExisting: forwardRef(() => OporSectionLevelPrimitive) }],
})
export class OporSectionLevelPrimitive implements OporSectionLevelContext {
  readonly own = input<number | undefined, unknown>(undefined, { alias: 'oporSectionLevel', transform: oporOptionalNumber });
  private readonly parent = inject(OPOR_SECTION_LEVEL, { optional: true, skipSelf: true });
  readonly level = computed(() => this.own() ?? this.parent?.level());
}
