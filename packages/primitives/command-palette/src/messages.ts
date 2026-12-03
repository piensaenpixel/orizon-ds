import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    'command-palette': {
      /** The key hints in the palette's foot (decoration: the keys are the usual ones of a combobox). */
      move: string;
      open: string;
      close: string;
    };
  }
}

/** The CommandPalette's group in `OporI18n.messages()`. Imported by the directive, so it is never tree-shaken. */
export const OPOR_COMMAND_PALETTE_MESSAGES = oporDefineMessages('command-palette', {
  en: { move: 'to move', open: 'to open', close: 'to close' },
  es: { move: 'para moverte', open: 'para abrir', close: 'para cerrar' },
});
