import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    'drop-zone': {
      /** Announced when a file is dragged over the zone. */
      dropToAdd: string;
      /** Dropped files left out because `accept` does not take them: `{name}` (one) or `{count}`. */
      notAcceptedOne: string;
      notAcceptedOther: string;
      /** Files left out of a drop on a zone that takes one file: `{count}`. */
      extraOne: string;
      extraOther: string;
    };
  }
}

/** The drop zone's group in `OporI18n.messages()`. Imported by the directive, so registering it is never tree-shaken. */
export const OPOR_DROP_ZONE_MESSAGES = oporDefineMessages('drop-zone', {
  en: {
    dropToAdd: 'Drop to add',
    notAcceptedOne: '{name} not added: this file type is not accepted',
    notAcceptedOther: '{count} files not added: their file type is not accepted',
    extraOne: '1 more file left out: one file at a time',
    extraOther: '{count} more files left out: one file at a time',
  },
  es: {
    dropToAdd: 'Suelta para añadir',
    notAcceptedOne: '{name} no se ha añadido: este tipo de archivo no se admite',
    notAcceptedOther: '{count} archivos no se han añadido: su tipo de archivo no se admite',
    extraOne: '1 archivo más descartado: solo uno cada vez',
    extraOther: '{count} archivos más descartados: solo uno cada vez',
  },
});
