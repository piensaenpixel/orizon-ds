import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    table: {
      /** The name of a table's scroll box when the table has no caption or title of its own. */
      label: string;
      /** What an empty table says when the page gives nothing else. */
      empty: string;
    };
  }
}

/** The table's group in `OporI18n.messages()`. Imported by the directive, so registering it is never tree-shaken. */
export const OPOR_TABLE_MESSAGES = oporDefineMessages('table', {
  en: { label: 'Table', empty: 'Nothing to show' },
  es: { label: 'Tabla', empty: 'Nada que mostrar' },
});
