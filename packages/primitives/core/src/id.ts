import { APP_ID, Injectable, inject } from '@angular/core';

/** Hands out ids unique within this app; several apps on one page differ by their APP_ID. Internal: use `oporId`. */
@Injectable({ providedIn: 'root' })
export class OporIdGenerator {
  private readonly appId = inject(APP_ID);
  private count = 0;

  next(prefix: string): string {
    // APP_ID is 'ng' unless the app sets it: leave it out then, the ids stay short
    const app = this.appId && this.appId !== 'ng' ? `${this.appId}-` : '';
    return `${prefix}-${app}${this.count++}`;
  }
}

/**
 * A unique id for this page, to link a control with its label, hint or error. Ids are handed out in creation order,
 * so a server render and the hydrated client produce the same ones. Call it in an injection context (a field
 * initializer or a constructor).
 */
export function oporId(prefix = 'opor'): string {
  return inject(OporIdGenerator).next(prefix);
}
