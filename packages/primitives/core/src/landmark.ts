import { ElementRef, computed, inject, type Signal } from '@angular/core';

export interface OporLandmark {
  /** `"navigation"` unless the host is a `<nav>` (which has the role already). */
  readonly role: string | null;
  /** The landmark's name: the label, else the fallback (an i18n string). */
  readonly label: Signal<string>;
}

/**
 * A navigation landmark on the host (Breadcrumb, Stepper): the role when the element does not carry it, and a name, so
 * two navigations on a page can be told apart. Call it in an injection context; bind `[attr.role]="landmark.role"` and
 * `[attr.aria-label]="landmark.label()"`.
 */
export function oporLandmark(label: () => string | null | undefined, fallback: () => string): OporLandmark {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  return {
    role: host.localName === 'nav' ? null : 'navigation',
    label: computed(() => label()?.trim() || fallback()),
  };
}
