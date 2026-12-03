import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    breadcrumb: {
      /** The name of the breadcrumb navigation landmark. */
      label: string;
    };
  }
}

/** The breadcrumb's group in `OporI18n.messages()`. Imported by the directive, so registering it is never tree-shaken. */
export const OPOR_BREADCRUMB_MESSAGES = oporDefineMessages('breadcrumb', {
  en: { label: 'Breadcrumb' },
  es: { label: 'Ruta de navegación' },
});
