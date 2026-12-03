import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    callout: {
      /** Names the dismiss button when there is no `dismissLabel`. */
      dismiss: string;
      /** Hidden words before the text, so the tone is not said by colour and icon alone. */
      info: string;
      warning: string;
      success: string;
      danger: string;
    };
  }
}

/** The callout's group in `OporI18n.messages()`. Imported by the directive, so registering it is never tree-shaken. */
export const OPOR_CALLOUT_MESSAGES = oporDefineMessages('callout', {
  en: { dismiss: 'Dismiss', info: 'Info', warning: 'Warning', success: 'Success', danger: 'Error' },
  es: { dismiss: 'Descartar', info: 'Información', warning: 'Aviso', success: 'Correcto', danger: 'Error' },
});
