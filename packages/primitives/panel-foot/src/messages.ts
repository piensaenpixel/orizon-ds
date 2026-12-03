import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    'panel-foot': {
      /** FootForm's submit button, when `submitLabel` does not name it. */
      save: string;
      /** FootForm's cancel button, when `cancelLabel` does not name it. */
      cancel: string;
    };
  }
}

/** The footer's group in `OporI18n.messages()`. Imported by the directives, so registering it is never tree-shaken. */
export const OPOR_PANEL_FOOT_MESSAGES = oporDefineMessages('panel-foot', {
  en: { save: 'Save', cancel: 'Cancel' },
  es: { save: 'Guardar', cancel: 'Cancelar' },
});
