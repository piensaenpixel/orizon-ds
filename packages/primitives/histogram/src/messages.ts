import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    histogram: {
      /** A bucket at or over the threshold, in the hidden table: `{label}` is the threshold's label. */
      over: string;
      /** The threshold in the caption: `{label}` is its label, else its value. */
      threshold: string;
    };
  }
}

/** The histogram group in `OporI18n.messages()`. Imported by the primitive, so it is never tree-shaken. */
export const OPOR_HISTOGRAM_MESSAGES = oporDefineMessages('histogram', {
  en: { over: 'over {label}', threshold: 'Threshold {label}' },
  es: { over: 'por encima de {label}', threshold: 'Umbral {label}' },
});
