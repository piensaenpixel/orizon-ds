import { isDevMode } from '@angular/core';

/** A console warning in development builds only (a control without a name). Internal. */
export function oporDevWarn(message: string, element?: Element): void {
  if (isDevMode()) console.warn(`[Opor] ${message}`, element ?? '');
}
