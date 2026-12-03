import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    'preset-select': {
      /** The last option of the list, which opens a free field. */
      custom: string;
      /** Read before the name of the free field ("Custom days"). */
      customName: string;
    };
  }
}

/** PresetSelect's group in `OporI18n.messages()`. Imported by the directive, so registering it is never tree-shaken. */
export const OPOR_PRESET_SELECT_MESSAGES = oporDefineMessages('preset-select', {
  en: { custom: 'Custom…', customName: 'Custom' },
  es: { custom: 'Personalizado…', customName: 'Personalizado' },
});
