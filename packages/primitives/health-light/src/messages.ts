import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    'health-light': {
      /** The verdict when everything is fine. */
      ok: string;
      /** The verdict when something needs attention. */
      warning: string;
      /** The verdict when something is broken. */
      critical: string;
      /** No verdict yet (no data). */
      unknown: string;
    };
  }
}

/** The health light's group in `OporI18n.messages()`. Imported by the directive, so registering it is never tree-shaken. */
export const OPOR_HEALTH_LIGHT_MESSAGES = oporDefineMessages('health-light', {
  en: { ok: 'Healthy', warning: 'At risk', critical: 'Critical', unknown: 'No data yet' },
  es: { ok: 'En buen estado', warning: 'En riesgo', critical: 'Crítico', unknown: 'Aún sin datos' },
});
