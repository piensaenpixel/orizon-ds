import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    chip: {
      /** The name of a chip's remove button: `{label}` is the chip's text (`oporFormat`). */
      remove: string;
      /** The name of the remove button of a chip without text. */
      removeUnnamed: string;
    };
  }
}

/** The chips' group in `OporI18n.messages()`. Imported by the directives, so registering it is never tree-shaken. */
export const OPOR_CHIP_MESSAGES = oporDefineMessages('chip', {
  en: { remove: 'Remove {label}', removeUnnamed: 'Remove' },
  es: { remove: 'Quitar {label}', removeUnnamed: 'Quitar' },
});
