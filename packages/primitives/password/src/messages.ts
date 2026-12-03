import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    password: {
      /** The name of the toggle button that shows what was typed (aria-pressed says whether it is shown). */
      show: string;
    };
  }
}

/** The password's group in `OporI18n.messages()`. Imported by the directive, so registering it is never tree-shaken. */
export const OPOR_PASSWORD_MESSAGES = oporDefineMessages('password', {
  en: { show: 'Show password' },
  es: { show: 'Mostrar contraseña' },
});
