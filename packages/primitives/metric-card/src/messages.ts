import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    'metric-card': {
      /** The name of the "View details" button: `{title}` is the card's title. */
      viewDetails: string;
    };
  }
}

/** The metric-card group in `OporI18n.messages()`. Imported by the primitive, so it is never tree-shaken. */
export const OPOR_METRIC_CARD_MESSAGES = oporDefineMessages('metric-card', {
  en: { viewDetails: 'View details: {title}' },
  es: { viewDetails: 'Ver detalles: {title}' },
});
