import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    'inline-edit': {
      /** The Rename button's name: "Rename: {label}" ("Rename: Dashboard name"), the label as written. */
      rename: string;
      /** The error when the name is left empty: "{label} can't be empty". */
      empty: string;
      /** Announced when a blur refuses the name and puts the old one back: "Kept {value}". */
      kept: string;
    };
  }
}

/** InlineEdit's group in `OporI18n.messages()`. Imported by the directive, so registering it is never tree-shaken. */
export const OPOR_INLINE_EDIT_MESSAGES = oporDefineMessages('inline-edit', {
  en: { rename: 'Rename: {label}', empty: "{label} can't be empty", kept: 'Kept {value}' },
  es: { rename: 'Cambiar: {label}', empty: '{label} no puede quedar vacío', kept: 'Se mantiene {value}' },
});
