import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    progress: {
      /** The value said and shown when there is no `valueText`: `{value}` is the rounded percentage. */
      percent: string;
    };
  }
}

/** The progress group in `OporI18n.messages()`. Imported by the directives, so registering it is never tree-shaken. */
export const OPOR_PROGRESS_MESSAGES = oporDefineMessages('progress', {
  en: { percent: '{value}%' },
  es: { percent: '{value} %' },
});
