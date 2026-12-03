import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    'multi-select': {
      /** The option that ticks everything, and what the button shows then. */
      all: string;
      /** The description of All, read after its name: it filters nothing. */
      allDescription: string;
      /** What the options are called when no `unit` is given. */
      items: string;
      /** The name of the open panel (`{name}`: the label, else the unit). */
      choose: string;
      /** After the first ticked values on the button, how many more (`{count}`). */
      more: string;
      /** The hint of the "All" option: how many there are (`{count}`, `{unit}`). */
      count: string;
    };
  }
}

/** MultiSelect's group in `OporI18n.messages()` (its filter uses the shared `search` group). Imported by the directive, so registering it is never tree-shaken. */
export const OPOR_MULTI_SELECT_MESSAGES = oporDefineMessages('multi-select', {
  en: { all: 'All', allDescription: 'No filter', items: 'items', choose: 'Choose {name}', more: '+{count}', count: '{count} {unit}' },
  es: { all: 'Todos', allDescription: 'Sin filtro', items: 'elementos', choose: 'Elegir {name}', more: '+{count}', count: '{count} {unit}' },
});
