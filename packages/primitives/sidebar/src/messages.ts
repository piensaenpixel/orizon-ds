import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    sidebar: {
      /** The name of the side menu's navigation landmark. */
      label: string;
      /** The button that collapses the menu to icons (a toggle: aria-pressed). */
      collapse: string;
      /** The label of the workspace selector. */
      workspace: string;
    };
  }
}

/** The side menu's group in `OporI18n.messages()`. Imported by the directive, so registering it is never tree-shaken. */
export const OPOR_SIDEBAR_MESSAGES = oporDefineMessages('sidebar', {
  en: { label: 'Main', collapse: 'Collapse menu', workspace: 'Workspace' },
  es: { label: 'Principal', collapse: 'Contraer menú', workspace: 'Espacio de trabajo' },
});
