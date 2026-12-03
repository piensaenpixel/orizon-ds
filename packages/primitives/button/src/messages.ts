import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    button: {
      /** Announced when a button starts working (`loading` turns on). */
      loading: string;
      /** Announced when it is done (`loading` turns off). */
      done: string;
    };
  }
}

/** The button's group in `OporI18n.messages()`. Imported by the directive, so registering it is never tree-shaken. */
export const OPOR_BUTTON_MESSAGES = oporDefineMessages('button', {
  en: { loading: 'Working…', done: 'Done' },
  es: { loading: 'Procesando…', done: 'Listo' },
});
