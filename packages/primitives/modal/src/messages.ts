import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    modal: {
      /** The name of the sections of a settings Modal: `{title}` is the Modal's title. */
      navLabel: string;
      /** The same, for a settings Modal with no title. */
      navLabelUntitled: string;
    };
  }
}

/** The Modal's group in `OporI18n.messages()`. Imported by the directives, so registering it is never tree-shaken. */
export const OPOR_MODAL_MESSAGES = oporDefineMessages('modal', {
  en: { navLabel: '{title} sections', navLabelUntitled: 'Sections' },
  es: { navLabel: 'Secciones de {title}', navLabelUntitled: 'Secciones' },
});
