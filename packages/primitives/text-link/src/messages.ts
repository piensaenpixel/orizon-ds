import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    'text-link': {
      /** Hidden text read after the name of a link that opens in a new tab (`isExternal`). */
      newTab: string;
    };
  }
}

/** The text link's group in `OporI18n.messages()`. Imported by the directive, so registering it is never tree-shaken. */
export const OPOR_TEXT_LINK_MESSAGES = oporDefineMessages('text-link', {
  en: { newTab: '(opens in a new tab)' },
  es: { newTab: '(se abre en una pestaña nueva)' },
});
